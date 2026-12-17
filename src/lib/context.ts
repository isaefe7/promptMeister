import {parseWorkflow,type Workflow} from './workflow';

export const fields = ['goal', 'next', 'rules', 'decisions', 'done', 'questions', 'notes'] as const;
export type Field = typeof fields[number];
export type Summary = Record<Field, string>;
export const emptySummary = (): Summary => ({ goal: '', next: '', rules: '', decisions: '', done: '', questions: '', notes: '' });
export const limit = 200_000;
export const maxVersions = 10;
export type Version = { at: string; title: string; summary: Summary };
export type Session = { workflow?:Workflow; plan?: boolean; format: 'prompt-meister/context-1'; current: Version; versions: Version[]; budget: number; style: 'text' | 'markdown' };
export const size = (s: Summary) => fields.reduce((sum, key) => sum + s[key].length, 0);

function record(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}
function version(v: unknown): Version {
  if (!record(v) || typeof v.title !== 'string' || v.title.length > 120 || typeof v.at !== 'string' ||
      !Number.isFinite(Date.parse(v.at)) || !record(v.summary)) throw Error('version');
  const summary = emptySummary();
  for (const key of fields) {
    const value = v.summary[key];
    if (typeof value !== 'string') throw Error('summary');
    summary[key] = value;
  }
  if (size(summary) > limit) throw Error('length');
  return { title: v.title, at: new Date(v.at).toISOString(), summary };
}

export function parseSession(data: unknown): Session {
  if (!record(data) || data.format !== 'prompt-meister/context-1' || !Array.isArray(data.versions) ||
      data.versions.length > maxVersions || typeof data.budget !== 'number' || !Number.isInteger(data.budget) ||
      data.budget < 64 || data.budget > 100000 || (data.style !== 'text' && data.style !== 'markdown')) throw Error('session');
  if (data.plan !== undefined && typeof data.plan !== 'boolean') throw Error('plan');
  return { ...(data.workflow===undefined ? {} : {workflow:parseWorkflow(data.workflow)}), ...(data.plan === undefined ? {} : {plan:data.plan}), format: data.format, current: version(data.current), versions: data.versions.map(version), budget: data.budget, style: data.style };
}

function message(raw: unknown) {
  if (!record(raw)) return '';
  const role = record(raw.author) ? raw.author.role : raw.role ?? raw.sender;
  if (typeof role !== 'string' || !['human', 'user', 'assistant', 'ai', 'model'].includes(role)) return '';
  const content = raw.text || raw.content || raw.parts;
  const parts = record(content) ? content.parts : content;
  const text = Array.isArray(parts)
    ? parts.map(p => typeof p === 'string' ? p : record(p) && typeof p.text === 'string' ? p.text : '').join('\n')
    : typeof parts === 'string' ? parts : '';
  return text.trim() ? role + ': ' + text : '';
}

// Traverse only the currently selected branch. Regenerated replies must not mix with old ones.
function conversation(data: unknown) {
  let items: unknown[] = [];
  if (Array.isArray(data)) items = data;
  else if (record(data)) {
    if (record(data.mapping) && typeof data.current_node === 'string') {
      let id: unknown = data.current_node;
      const seen = new Set<string>();
      while (typeof id === 'string') {
        if (seen.has(id)) throw Error('cycle');
        seen.add(id);
        const node: unknown = data.mapping[id];
        if (!record(node)) throw Error('node');
        items.push(node.message);
        id = node.parent;
      }
      items.reverse();
    } else {
      const list = data.messages ?? data.chat_messages ?? data.contents;
      if (Array.isArray(list)) items = list;
    }
  }
  return { title: record(data) && typeof data.title === 'string' ? data.title.slice(0,120) : '',
    text: items.map(message).filter(Boolean).join('\n') };
}

export function conversations(data: unknown) {
  const batch = Array.isArray(data) && data.some(item => record(item) && ('messages' in item || 'mapping' in item || 'chat_messages' in item || 'contents' in item));
  const chats = (batch ? data : [data]).map(conversation).filter(item => item.text);
  if (!chats.length) throw Error('messages');
  return chats;
}

const labels: Record<Field, RegExp> = {
  goal: /^(amaç|hedef|proje hedefi|goal|objective|purpose|project goal)$/u,
  decisions: /^(karar(lar)?|alınan kararlar|decision(s)?|decided|agreed)$/u,
  rules: /^(kısıt(lar)?|kural(lar)?|gereksinimler|constraints?|rules?|requirements?|must)$/u,
  done: /^(tamamlandı|tamamlanan( işler|lar)?|bitti|yapılanlar|done|completed( tasks)?|finished)$/u,
  next: /^(sırada(ki( adım| görev)?)?|sonraki( adım(lar)?| görev)?|yapılacak(lar)?|devam eden( görev)?|next( steps?| tasks?)?|to-?do|pending|in progress)$/u,
  questions: /^(açık soru(lar)?|engel(ler)?|belirsiz|soru(lar)?|open questions?|questions?|blockers?|blocked)$/u,
  notes: /^(not(lar)?|bağlam|context|notes?|background)$/u,
};

export function extract(source: string) {
  const grouped = new Map(fields.map(key => [key, new Map<string,string>()] as const));
  let section: Field | undefined;
  let fence = '';
  let skipped = 0;
  let lastUser = '';
  let lastLine = '';
  for (const raw of source.split(/\r?\n/)) {
    let line = raw.trim().replace(/^\*{2}([^*]+)\*{2}/, '$1');
    const speaker = line.match(/^(user|human|kullanıcı|ben|assistant|chatgpt|gemini|claude|model|asistan|ai)\s*:\s*/iu);
    if (speaker) { section = undefined; fence = ''; line = line.slice(speaker[0].length); }
    const marker = line.match(/^(\x60{3,}|~{3,})/)?.[1];
    if (fence || marker) {
      if (!fence) fence = marker!;
      else if (marker?.startsWith(fence) && line === marker) fence = '';
      skipped++;
      continue;
    }
    if (/^#/.test(line)) section = undefined;
    const bullet = /^(?:[-+*]|\d+[.)])\s+/.test(line);
    line = line.replace(/^(?:#{1,6}|[-+*]|\d+[.)])\s+/, '').replace(/^\*\*([^*]+)\*\*/, '$1').trim();
    if (!line) { section = undefined; continue; }
    if (speaker && /^(user|human|kullanıcı|ben)$/iu.test(speaker[1]!)) lastUser = line;
    lastLine = line;
    const match = line.match(/^([^:：]{1,38})[:：]\s*(.*)$/);
    const key = (match?.[1] ?? line).trim().toLowerCase().replaceAll('i\u0307','i');
    let field = fields.find(f => labels[f].test(key));
    if (field) {
      if (!match?.[2]) { section = field; continue; }
      line = match[2];
      section = undefined;
    } else if (bullet || (section && !speaker)) field = section;
    else section = undefined;
    const lower = line.toLowerCase().replaceAll('i\u0307','i');
    if (/^\[x\]\s|^✅/u.test(lower)) field = 'done';
    else if (/^\[ \]\s|^⏳/u.test(lower) || /\b(?:not yet|not done|not finished|not complete|unfinished)\b|tamamlanmadı|bitmedi|henüz yapılmadı/u.test(lower)) field = 'next';
    else if (line.endsWith('?')) field = 'questions';
    else if (!field) {
      if (/karar verdik|kararlaştırıldı|we (?:decided|agreed) to/u.test(lower)) field = 'decisions';
      else if (/tamamlandı|bitirildi|testler geçti|^(?:i |we )?(?:implemented|finished|completed|fixed) |tests passed/u.test(lower)) field = 'done';
      else if (/^(?:lütfen |please |şimdi |we need to |let's |sonra |bir sonraki )|yapılacak|eklenecek/u.test(lower)) field = 'next';
      else if (/^(?:asla |must |never |do not |yalnızca |sadece )/u.test(lower)) field = 'rules';
      else if (/istiyorum|hedefimiz |amacımız |i want to |our goal is /u.test(lower)) field = 'goal';
    }
    line = line.replace(/^(?:\[[ xX]\]|✅|⏳)\s*/u,'').trim();
    if (line && field) grouped.get(field)!.set(line, line);
    else skipped++;
  }
  const summary = emptySummary();
  for (const field of fields) summary[field] = [...grouped.get(field)!.values()].join('\n');
  if (skipped && !size(summary) && (lastUser || lastLine)) {
    summary.notes = lastUser || lastLine;
    skipped = Math.max(0, skipped - 1);
  }
  return { summary, skipped };
}

export type Captions = { numbered?:boolean; intro: string; final: string; fields: Record<Field, string> };
export function continuation(summary: Summary, title: string, labels: Captions, style: Session['style'], budget: number, count: (text: string) => number) {
  const header = (s: string) => style === 'markdown' ? '## ' + s : s + ':';
  const intro = [title.trim() && (style === 'markdown' ? '# ' : '') + title.trim(), labels.intro].filter(Boolean).join('\n\n');
  const sections = fields.map(key => ({ key, lines: [...new Set(summary[key].split(/\r?\n/).map(x=>x.trim()).filter(Boolean))] }));
  const render = (blocks: string[]) => [intro, ...blocks, labels.final].join('\n\n');
  const block = (key: Field, lines: string[]) => header(labels.fields[key]) + '\n' +
    (labels.numbered && key === 'next' ? lines.map((line,i) => (i+1) + '. ' + line).join('\n') : '- ' + lines.join('\n- '));
  const full = render(sections.filter(s => s.lines.length).map(s => block(s.key, s.lines)));
  const total = count(full);
  if (total <= budget) return { text: full, total, tokens: total, omitted: [] as string[] };
  const kept: string[] = [];
  const omitted: string[] = [];
  for (const {key, lines} of sections) {
    let lo = 0, hi = lines.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (count(render([...kept, block(key, lines.slice(0, mid))])) <= budget) lo = mid;
      else hi = mid - 1;
    }
    if (lo) kept.push(block(key, lines.slice(0, lo)));
    for (const line of lines.slice(lo)) omitted.push(labels.fields[key] + ' · ' + line);
  }
  const text = kept.length ? render(kept) : '';
  return { text, tokens: text ? count(text) : 0, total, omitted };
}
