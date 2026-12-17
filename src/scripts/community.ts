/**
 * Community list (src/views/CommunityView.astro): approved shares from Supabase's REST API (no SDK), rendered with
 * DOM calls and textContent only. Search runs in the browser.
 */
import { normalizeForSearch } from '../lib/search';
import { supabaseConfig } from '../lib/auth-config';
import { fetchApproved, searchText, type CommunityPrompt } from '../lib/community-api';
import { assembleLabPrompt } from '../lib/prompt-lab';
import type { PromptSectionLabels } from '../lib/prompt';
import type tr from '../i18n/tr/community';

type Strings = (typeof tr)['list'];

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: { class?: string; text?: string } = {}, ...children: (Node | string)[]) {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.text !== undefined) node.textContent = props.text;
  node.append(...children);
  return node;
}

function parse<T>(raw: string | undefined): T | undefined {
  try {
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

async function setup(root: HTMLElement) {
  const s = parse<Strings>(root.dataset.strings);
  const labels = parse<PromptSectionLabels>(root.dataset.labels);
  const targets = parse<Record<string, string>>(root.dataset.targets) ?? {};
  if (!s || !labels) return;
  const status = root.querySelector<HTMLElement>('[data-community-status]')!;
  const list = root.querySelector<HTMLElement>('[data-community-list]')!;
  const count = root.querySelector<HTMLElement>('[data-community-count]')!;
  const search = root.querySelector<HTMLInputElement>('[data-community-search]')!;
  const dateLocale = root.dataset.dateLocale ?? 'tr-TR';
  const lab = root.dataset.lab ?? '/';

  if (!supabaseConfig || root.dataset.configured !== 'on') {
    status.textContent = s.notConfigured;
    return;
  }
  const retry = root.querySelector<HTMLButtonElement>('[data-community-retry]')!;
  retry.hidden = true;
  status.textContent = s.loading;
  let items: CommunityPrompt[];
  try {
    items = await fetchApproved(supabaseConfig);
  } catch {
    status.textContent = s.error;
    retry.hidden = false;
    retry.addEventListener('click', () => void setup(root), { once: true });
    return;
  }
  search.disabled = items.length === 0;
  status.textContent = items.length ? '' : s.empty;

  const card = (p: CommunityPrompt) => {
    const text = assembleLabPrompt(p.draft, labels);
    const date = p.reviewed_at ? new Date(p.reviewed_at).toLocaleDateString(dateLocale, { dateStyle: 'medium' }) : '';
    const copy = el('button', { class: 'btn btn--secondary btn--sm', text: s.copy });
    copy.type = 'button';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = s.copied;
        setTimeout(() => (copy.textContent = s.copy), 1500);
      } catch {
        // clipboard blocked: the text is visible in the card
      }
    });
    const open = el('a', { class: 'btn btn--primary btn--sm', text: s.openInLab });
    open.href = `${lab}?community=${encodeURIComponent(p.id)}#build`;
    const preview = el('pre', { text });
    preview.tabIndex = 0;
    preview.setAttribute('aria-label', p.title);
    const details = el('details', {}, el('summary', { text: s.show }), preview);
    const li = el(
      'li',
      { class: 'community-card' },
      el('h2', { text: p.title }),
      el(
        'ul',
        { class: 'community-card__meta' },
        el('li', { text: fill(s.by, { author: p.author }) }),
        ...(date ? [el('li', { text: fill(s.published, { date }) })] : []),
        el('li', { text: fill(s.target, { target: targets[p.target] ?? p.target }) }),
      ),
      details,
      el('div', { class: 'community-card__actions' }, open, copy),
    );
    li.dataset.search = searchText(p, dateLocale);
    return li;
  };

  const cards = items.map(card);
  list.replaceChildren(...cards);
  const update = () => {
    const q = normalizeForSearch(search.value, dateLocale);
    let shown = 0;
    for (const c of cards) {
      const match = !q || (c.dataset.search ?? '').includes(q);
      c.hidden = !match;
      if (match) shown++;
    }
    count.textContent = items.length ? fill(s.count, { n: shown.toLocaleString(dateLocale) }) : '';
    if (items.length) status.textContent = shown ? '' : s.noMatch;
  };
  search.addEventListener('input', update);
  update();
}

export function initCommunity() {
  document.querySelectorAll<HTMLElement>('[data-community]').forEach((root) => void setup(root));
}
