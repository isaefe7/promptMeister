import './style.css';
import { compile, listProfiles, type CompiledPrompt } from '@syntaprompt/compiler';
import { type CompressionLevel, type IRBlock, type IRModule, type Inputs } from '@syntaprompt/core';
import exampleUpm from '../../../examples/destek-talebi.upm?raw';
import { money, saving, simulate } from './budget.js';
import { analyze, upmText, type Analysis } from './pipeline.js';
import { Vault } from './vault.js';

const EXAMPLE_RAW = `Sen deneyimli bir e-ticaret pazarlamacısısın. Yeni ürünümüz {{urun}} için Instagram'da paylaşılacak 3 kısa gönderi metni yaz.

Hedef kitle 25-35 yaş arası, şehirde yaşayan, yoğun çalışan insanlar. Ürünün en güçlü yanı kurulumunun 2 dakika sürmesi.

Abartılı vaatlerde bulunma. Her gönderi 280 karakteri geçmesin. Mümkünse bir soru ile bitir.

Çıktıyı numaralı liste olarak ver.`;

const PART_NAMES: Record<string, string> = {
  role: 'Rol',
  goal: 'Görev',
  context: 'Bağlam',
  constraints: 'Kısıt',
  examples: 'Örnek',
  output: 'Çıktı biçimi',
  dropped: 'Atıldı',
};
const LEVEL_NAMES: Record<CompressionLevel, string> = { none: 'Yok', light: 'Hafif', balanced: 'Dengeli', aggressive: 'Agresif' };
const LEVELS: CompressionLevel[] = ['none', 'light', 'balanced', 'aggressive'];

// ---------- state ----------

interface Prefs {
  target: string;
  compression: CompressionLevel;
  view: 'text' | 'messages';
  contextWindow: number;
  outputTokens: number;
  requestsPerDay: number;
  prices: Record<string, { in?: number; out?: number }>;
  keepSensitive: boolean;
}

const PREFS_KEY = 'syntaprompt:prefs';
const SOURCE_KEY = 'syntaprompt:source';
const defaults: Prefs = {
  target: 'claude',
  compression: 'none',
  view: 'text',
  contextWindow: 128_000,
  outputTokens: 800,
  requestsPerDay: 100,
  prices: {},
  keepSensitive: false,
};
const prefs: Prefs = { ...defaults, ...safeJson(localStorage.getItem(PREFS_KEY)) };
const savePrefs = () => localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));

let source = localStorage.getItem(SOURCE_KEY) ?? '';
let analysis: Analysis = analyze(source);
let values: Record<string, string> = {};
let compiled: CompiledPrompt | undefined;
let tokens: typeof import('@syntaprompt/compiler/tokens') | undefined;
const vault = new Vault();

function safeJson(text: string | null): Partial<Prefs> {
  try {
    return text ? (JSON.parse(text) as Partial<Prefs>) : {};
  } catch {
    return {};
  }
}

// ---------- tiny DOM helpers ----------

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function debounce<A extends unknown[]>(fn: (...a: A) => void, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...a: A) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}
function download(name: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function flash(button: HTMLElement, text: string) {
  const old = button.textContent;
  button.textContent = text;
  setTimeout(() => (button.textContent = old), 1400);
}

// ---------- layout ----------

$('#app').innerHTML = `
<header class="masthead">
  <h1 class="wordmark" aria-label="SyntaPrompt"><span class="wm-prose">Synta</span><span class="wm-struct">Prompt</span></h1>
  <p class="tagline">Düzyazı prompt'u parçalarına ayırır, seçtiğin modelin en iyi okuduğu biçime derler. Yazdıkların bu tarayıcıdan çıkmaz.</p>
</header>
<main class="desk">
  <section class="col col-prose" aria-labelledby="h-prose">
    <div class="col-head">
      <h2 id="h-prose">Prompt</h2>
      <div class="actions">
        <button type="button" id="open-file">Dosya aç</button>
        <button type="button" id="ex-raw">Düzyazı örneği</button>
        <button type="button" id="ex-upm">Workflow örneği</button>
      </div>
    </div>
    <input type="file" id="file" accept=".upm,.md,.txt,text/plain" hidden />
    <label class="sr-only" for="source">Prompt metni veya .upm dosyası</label>
    <textarea id="source" spellcheck="false" placeholder="Prompt'unu buraya yaz ya da yapıştır. Bir .upm dosyasını buraya sürükleyebilirsin."></textarea>
    <p class="hint" id="mode-hint"></p>
  </section>

  <section class="col col-struct" aria-labelledby="h-struct">
    <div class="col-head"><h2 id="h-struct">Yapı</h2><span id="confidence" class="confidence"></span></div>
    <div id="map" class="map" aria-live="polite"></div>
    <ul id="legend" class="legend"></ul>
    <div id="diagnostics"></div>
    <div id="blocks"></div>
    <div id="vars"></div>
  </section>

  <section class="col col-out" aria-labelledby="h-out">
    <div class="col-head">
      <h2 id="h-out">Derlenmiş prompt</h2>
    </div>
    <div class="controls">
      <label>Hedef model <select id="target"></select></label>
      <label>Sıkıştırma <select id="compression"></select></label>
      <div class="seg" role="radiogroup" aria-label="Görünüm">
        <button type="button" role="radio" data-view="text">Metin</button>
        <button type="button" role="radio" data-view="messages">API mesajları</button>
      </div>
    </div>
    <p id="warnings" class="hint"></p>
    <pre id="output" class="output" tabindex="0"></pre>
    <div class="actions downloads">
      <button type="button" id="copy" class="primary">Kopyala</button>
      <button type="button" id="dl-compiled">Derlenmişi indir</button>
      <button type="button" id="dl-upm">.upm indir</button>
      <button type="button" id="dl-upload">Sohbete yükleme kopyası (.upm.md)</button>
    </div>

    <section class="budget" aria-labelledby="h-budget">
      <h3 id="h-budget">Bağlam ve maliyet</h3>
      <table class="levels"><thead><tr><th scope="col">Sıkıştırma</th><th scope="col">Token</th><th scope="col">Ham metne göre</th></tr></thead><tbody id="levels"></tbody></table>
      <p class="hint" id="token-note"></p>
      <div class="fields">
        <label>Bağlam penceresi <input id="ctx" type="number" min="1" step="1000" inputmode="numeric" /></label>
        <label>Beklenen cevap (token) <input id="outtok" type="number" min="0" step="100" inputmode="numeric" /></label>
        <label>Günlük istek <input id="rpd" type="number" min="0" step="10" inputmode="numeric" /></label>
        <label>Girdi fiyatı ($ / 1M token) <input id="pin" type="number" min="0" step="0.01" placeholder="sağlayıcının fiyatı" /></label>
        <label>Çıktı fiyatı ($ / 1M token) <input id="pout" type="number" min="0" step="0.01" placeholder="sağlayıcının fiyatı" /></label>
      </div>
      <div class="meter" aria-hidden="true"><div id="meter-fill"></div></div>
      <p id="budget-text" class="budget-text" aria-live="polite"></p>
    </section>
  </section>
</main>
<footer class="foot">
  <p>Değişken değerleri yalnızca bu tarayıcının yerel kasasında (IndexedDB) durur; sayfa hiçbir sunucuya bağlanmaz. <button type="button" id="clear-vault" class="link">Kasayı boşalt</button></p>
</footer>`;

const sourceEl = $<HTMLTextAreaElement>('#source');
const targetEl = $<HTMLSelectElement>('#target');
const compressionEl = $<HTMLSelectElement>('#compression');

targetEl.innerHTML = listProfiles()
  .map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`)
  .join('');
if (!listProfiles().some((p) => p.id === prefs.target)) prefs.target = 'generic';
targetEl.value = prefs.target;
compressionEl.innerHTML = LEVELS.map((l) => `<option value="${l}">${LEVEL_NAMES[l]}</option>`).join('');
compressionEl.value = prefs.compression;
sourceEl.value = source;

// ---------- rendering ----------

function renderStructure() {
  const a = analysis;
  $('#mode-hint').textContent = !source.trim()
    ? ''
    : a.mode === 'upm'
      ? '.upm dosyası olarak okundu.'
      : 'Düzyazı olarak okundu; cümleler aşağıda bileşenlere ayrıldı.';
  $('#confidence').textContent = a.confidence !== undefined ? `Ayrıştırma güveni %${Math.round(a.confidence * 100)}` : '';
  $('#confidence').className = `confidence${a.confidence !== undefined && a.confidence < 0.6 ? ' low' : ''}`;

  const map = $('#map');
  if (!source.trim()) {
    map.innerHTML = `<p class="empty">Sol tarafa bir prompt yazınca her cümlenin hangi bileşene gittiğini burada renkli olarak görürsün.</p>`;
  } else if (a.mode === 'raw') {
    let html = '';
    let at = 0;
    for (const h of a.highlights) {
      html += esc(source.slice(at, h.start));
      const title = `${PART_NAMES[h.target] ?? h.target}${h.level ? ` (${h.level})` : ''}, güven %${Math.round(h.confidence * 100)}`;
      html += `<mark class="part-${h.target}${h.confidence < 0.6 ? ' unsure' : ''}" title="${esc(title)}">${esc(source.slice(h.start, h.end))}</mark>`;
      at = h.end;
    }
    map.innerHTML = `<div class="prose">${html + esc(source.slice(at))}</div>`;
  } else {
    map.innerHTML = '';
  }
  map.hidden = map.innerHTML === '';
  const used = new Set(a.highlights.map((h) => h.target));
  $('#legend').innerHTML = [...used].map((t) => `<li class="part-${t}"><span class="swatch"></span>${PART_NAMES[t] ?? t}</li>`).join('');
  $('#legend').hidden = used.size === 0;

  const diags = a.diagnostics.filter((d) => d.severity === 'error' || d.code !== 'W_NO_PREAMBLE');
  $('#diagnostics').innerHTML = diags.length
    ? `<ul class="diags">${diags
        .map((d) => `<li class="${d.severity}"><strong>${d.severity === 'error' ? 'Hata' : 'Uyarı'}</strong>${d.line ? ` satır ${d.line}` : ''}: ${esc(d.message)}</li>`)
        .join('')}</ul>`
    : '';

  $('#blocks').innerHTML = a.ir ? blocksHtml(a.ir) : '';
}

function blockRows(b: IRBlock): string {
  const rows: string[] = [];
  const row = (part: string, body: string) => rows.push(`<div class="row part-${part}"><dt>${PART_NAMES[part]}</dt><dd>${body}</dd></div>`);
  if (b.role) row('role', esc(b.role));
  if (b.goal) row('goal', esc(b.goal));
  if (b.context) row('context', esc(b.context));
  for (const c of b.constraints) row('constraints', `<span class="lvl">${esc(c.level)}</span> ${esc(c.text)}`);
  for (const e of b.examples) row('examples', `<span class="io">girdi</span> ${esc(e.input)}<br><span class="io">çıktı</span> ${esc(e.output)}`);
  if (b.output) row('output', esc(b.output.text || b.output.format || ''));
  return rows.join('');
}

function blocksHtml(ir: IRModule): string {
  const shared = blockRows(ir.shared);
  if (ir.steps.length === 0) return `<dl class="block">${shared}</dl>`;
  const steps = ir.steps.map((s) => {
    const flow: string[] = [];
    if (s.needs.length) flow.push(`girdi: ${s.needs.map(esc).join(', ')}`);
    if (s.kind === 'router' && s.routes) flow.push(`yönlendirir: ${s.routes.map(esc).join(' / ')}`);
    for (const [r, l] of Object.entries(s.when ?? {})) flow.push(`yalnızca ${esc(r)} = ${esc([l].flat().join(' / '))}`);
    if (s.kind === 'critic' && s.revise) flow.push(`gerekirse ${esc(s.revise)} adımını düzelttirir`);
    return `<li class="step"><h4>${esc(s.id)}${s.final ? ' <span class="final">sonuç</span>' : ''}</h4>${
      flow.length ? `<p class="flow">${flow.join('; ')}</p>` : ''
    }<dl class="block">${blockRows(s)}</dl></li>`;
  });
  return `${shared ? `<h3 class="sub">Tüm adımlar için</h3><dl class="block">${shared}</dl>` : ''}<h3 class="sub">Adımlar</h3><ol class="steps">${steps.join('')}</ol>`;
}

function renderVars() {
  const ir = analysis.ir;
  const defs = ir ? Object.entries(ir.variables) : [];
  if (!defs.length) {
    $('#vars').innerHTML = '';
    return;
  }
  $('#vars').innerHTML = `<h3 class="sub">Değişkenler</h3>
  <p class="hint">Değerler derlenmiş prompt'a yazılır ve bu tarayıcıda hatırlanır. Hepsi dolmadan çıktıda <code>{{ad}}</code> olarak kalırlar.</p>
  <div class="fields vars">${defs
    .map(([name, d]) => {
      const id = `var-${name}`;
      const label = `<span class="vname">${esc(name)}</span>${d.description && d.description !== name ? `<small>${esc(d.description)}</small>` : ''}${d.sensitive ? '<small class="sens">hassas</small>' : ''}`;
      const value = esc(values[name] ?? '');
      const ph = d.default !== undefined ? `varsayılan: ${esc(String(d.default))}` : '';
      const input =
        d.type === 'enum' && d.enum
          ? `<select id="${id}" data-var="${esc(name)}"><option value="">${ph || 'seç'}</option>${d.enum
              .map((o) => `<option${String(o) === values[name] ? ' selected' : ''}>${esc(String(o))}</option>`)
              .join('')}</select>`
          : d.type === 'text' || d.type === 'json' || d.type === 'list'
            ? `<textarea id="${id}" data-var="${esc(name)}" rows="3" placeholder="${ph}">${value}</textarea>`
            : `<input id="${id}" data-var="${esc(name)}" value="${value}" placeholder="${ph}" ${d.sensitive ? 'type="password" autocomplete="off"' : ''}/>`;
      return `<label for="${id}">${label}${input}</label>`;
    })
    .join('')}</div>
  <label class="check"><input type="checkbox" id="keep-sensitive" ${prefs.keepSensitive ? 'checked' : ''}/> Hassas değerleri de kasada sakla</label>`;
}

function currentInputs(): Inputs | undefined {
  const ir = analysis.ir;
  if (!ir) return undefined;
  const filled = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== ''));
  const complete = Object.entries(ir.variables).every(([n, d]) => filled[n] !== undefined || d.default !== undefined || d.required === false);
  return complete ? filled : undefined;
}

function renderOutput() {
  const out = $('#output');
  const ir = analysis.ir;
  if (!ir) {
    compiled = undefined;
    out.textContent = source.trim() ? 'Önce soldaki hataları düzelt; geçerli bir modül olmadan derleme yapılamaz.' : 'Derlenmiş prompt burada görünecek.';
    out.classList.add('placeholder');
    $('#warnings').textContent = '';
    renderBudget();
    return;
  }
  const inputs = currentInputs();
  compiled = compile(ir, prefs.target, { compression: prefs.compression, ...(inputs ? { inputs } : {}) });
  out.classList.remove('placeholder');
  out.textContent = prefs.view === 'text' ? compiled.text : JSON.stringify(compiled.messages, null, 2);
  const notes = [...compiled.warnings];
  if (!inputs && Object.keys(ir.variables).length) notes.unshift('Boş değişkenler {{yer tutucu}} olarak bırakıldı.');
  $('#warnings').textContent = notes.join(' ');
  document.querySelectorAll<HTMLButtonElement>('.seg [data-view]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.view === prefs.view)));
  renderBudget();
}

async function renderBudget() {
  const ir = analysis.ir;
  const body = $('#levels');
  if (!ir) {
    body.innerHTML = '';
    $('#budget-text').textContent = '';
    $('#token-note').textContent = '';
    $('#meter-fill').style.width = '0';
    return;
  }
  tokens ??= await import('@syntaprompt/compiler/tokens');
  if (analysis.ir !== ir) return; // input changed while the tokenizer loaded
  const profile = listProfiles().find((p) => p.id === prefs.target)!;
  const inputs = currentInputs();
  const raw = analysis.mode === 'raw' ? tokens.countTokens(source, profile.family).tokens : undefined;
  const counts = LEVELS.map((l) => {
    const text = compile(ir, profile, { compression: l, ...(inputs ? { inputs } : {}) }).text;
    return { level: l, ...tokens!.countTokens(text, profile.family) };
  });
  body.innerHTML =
    (raw !== undefined ? `<tr class="raw"><th scope="row">Ham metin</th><td>${raw.toLocaleString('tr-TR')}</td><td></td></tr>` : '') +
    counts
      .map((c) => {
        const s = raw !== undefined ? saving(raw, c.tokens) : undefined;
        const mark = c.level === prefs.compression ? ' class="current"' : '';
        return `<tr${mark}><th scope="row">${LEVEL_NAMES[c.level]}</th><td>${c.tokens.toLocaleString('tr-TR')}</td><td>${
          s === undefined ? '' : s >= 0 ? `%${s.toLocaleString('tr-TR')} daha az` : `%${(-s).toLocaleString('tr-TR')} daha fazla`
        }</td></tr>`;
      })
      .join('');
  $('#token-note').textContent = counts[0]!.exact
    ? 'Token sayısı OpenAI o200k ayrıştırıcısıyla kesin.'
    : `Bu model ailesinin ayrıştırıcısı açık değil; sayılar o200k üzerinden yaklaşık.`;

  const price = prefs.prices[prefs.target] ?? {};
  const current = counts.find((c) => c.level === prefs.compression)!.tokens;
  const b = simulate({
    promptTokens: current,
    outputTokens: prefs.outputTokens,
    requestsPerDay: prefs.requestsPerDay,
    contextWindow: prefs.contextWindow,
    ...(price.in !== undefined ? { priceIn: price.in } : {}),
    ...(price.out !== undefined ? { priceOut: price.out } : {}),
  });
  const fill = $('#meter-fill');
  fill.style.width = `${Math.min(100, b.share * 100)}%`;
  fill.className = b.fits ? (b.share > 0.75 ? 'warm' : '') : 'over';
  const pct = (b.share * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const parts = [
    b.fits ? `Prompt ve cevap bağlam penceresinin %${pct} kadarını kullanıyor.` : `Prompt ve cevap bağlam penceresini aşıyor (%${pct}).`,
    prefs.compression === 'none' || b.recommended !== prefs.compression ? `Bu doluluk için önerilen sıkıştırma: ${LEVEL_NAMES[b.recommended]}.` : '',
    b.perRequest === undefined
      ? 'Maliyeti görmek için sağlayıcının güncel girdi ve çıktı fiyatlarını gir.'
      : `İstek başına ${money(b.perRequest)}, günde ${money(b.perDay)}, 30 günde ${money(b.per30Days)}.`,
  ];
  $('#budget-text').textContent = parts.filter(Boolean).join(' ');
}

function syncBudgetInputs() {
  const price = prefs.prices[prefs.target] ?? {};
  $<HTMLInputElement>('#ctx').value = String(prefs.contextWindow);
  $<HTMLInputElement>('#outtok').value = String(prefs.outputTokens);
  $<HTMLInputElement>('#rpd').value = String(prefs.requestsPerDay);
  $<HTMLInputElement>('#pin').value = price.in !== undefined ? String(price.in) : '';
  $<HTMLInputElement>('#pout').value = price.out !== undefined ? String(price.out) : '';
}

// ---------- updates ----------

async function setSource(text: string, { immediate = false } = {}) {
  source = text;
  if (sourceEl.value !== text) sourceEl.value = text;
  localStorage.setItem(SOURCE_KEY, text);
  immediate ? await reanalyze() : reanalyzeSoon();
}

let lastModule: string | undefined;
async function reanalyze() {
  analysis = analyze(source);
  const id = analysis.ir?.meta.id;
  if (id !== lastModule) {
    lastModule = id;
    values = id ? await vault.get(id).catch(() => ({})) : {};
  }
  renderStructure();
  renderVars();
  renderOutput();
}
const reanalyzeSoon = debounce(reanalyze, 180);

const persistValues = debounce(() => {
  const ir = analysis.ir;
  if (!ir) return;
  const keep = Object.fromEntries(
    Object.entries(values).filter(([n]) => ir.variables[n] && (prefs.keepSensitive || !ir.variables[n]!.sensitive)),
  );
  void vault.set(ir.meta.id, keep);
}, 400);

sourceEl.addEventListener('input', () => void setSource(sourceEl.value));
$('#ex-raw').addEventListener('click', () => void setSource(EXAMPLE_RAW, { immediate: true }));
$('#ex-upm').addEventListener('click', () => void setSource(exampleUpm, { immediate: true }));
$('#open-file').addEventListener('click', () => $<HTMLInputElement>('#file').click());
$<HTMLInputElement>('#file').addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) await setSource(await file.text(), { immediate: true });
});
sourceEl.addEventListener('dragover', (e) => {
  e.preventDefault();
  sourceEl.classList.add('drop');
});
sourceEl.addEventListener('dragleave', () => sourceEl.classList.remove('drop'));
sourceEl.addEventListener('drop', async (e) => {
  const file = e.dataTransfer?.files[0];
  sourceEl.classList.remove('drop');
  if (!file) return;
  e.preventDefault();
  await setSource(await file.text(), { immediate: true });
});

$('#vars').addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'keep-sensitive') {
    prefs.keepSensitive = el.checked;
    savePrefs();
    persistValues();
    return;
  }
  if (!el.dataset.var) return;
  values[el.dataset.var] = el.value;
  persistValues();
  renderOutputSoon();
});
const renderOutputSoon = debounce(renderOutput, 150);

targetEl.addEventListener('change', () => {
  prefs.target = targetEl.value;
  savePrefs();
  syncBudgetInputs();
  renderOutput();
});
compressionEl.addEventListener('change', () => {
  prefs.compression = compressionEl.value as CompressionLevel;
  savePrefs();
  renderOutput();
});
document.querySelectorAll<HTMLButtonElement>('.seg [data-view]').forEach((b) =>
  b.addEventListener('click', () => {
    prefs.view = b.dataset.view as Prefs['view'];
    savePrefs();
    renderOutput();
  }),
);

const num = (id: string) => {
  const v = $<HTMLInputElement>(id).value;
  return v === '' ? undefined : Number(v);
};
$('.budget .fields').addEventListener('input', () => {
  prefs.contextWindow = num('#ctx') ?? defaults.contextWindow;
  prefs.outputTokens = num('#outtok') ?? 0;
  prefs.requestsPerDay = num('#rpd') ?? 0;
  const pin = num('#pin');
  const pout = num('#pout');
  prefs.prices[prefs.target] = { ...(pin !== undefined ? { in: pin } : {}), ...(pout !== undefined ? { out: pout } : {}) };
  savePrefs();
  void renderBudget();
});

const baseName = () => analysis.ir?.meta.id ?? 'prompt';
$('#copy').addEventListener('click', async (e) => {
  if (!compiled) return;
  await navigator.clipboard.writeText(prefs.view === 'text' ? compiled.text : JSON.stringify(compiled.messages, null, 2));
  flash(e.currentTarget as HTMLElement, 'Kopyalandı');
});
$('#dl-compiled').addEventListener('click', () => {
  if (!compiled) return;
  if (prefs.view === 'text') download(`${baseName()}.${prefs.target}.txt`, compiled.text);
  else download(`${baseName()}.${prefs.target}.json`, JSON.stringify(compiled.messages, null, 2), 'application/json');
});
$('#dl-upm').addEventListener('click', () => {
  const t = upmText(analysis);
  if (t) download(`${baseName()}.upm`, t, 'text/x-upm');
});
$('#dl-upload').addEventListener('click', () => {
  const t = upmText(analysis);
  if (t) download(`${baseName()}.upm.md`, t, 'text/markdown');
});
$('#clear-vault').addEventListener('click', async (e) => {
  await vault.clear();
  values = {};
  renderVars();
  renderOutput();
  flash(e.currentTarget as HTMLElement, 'Kasa boşaltıldı');
});

syncBudgetInputs();
void reanalyze();
