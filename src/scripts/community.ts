/**
 * Community list (src/views/CommunityView.astro): public prompts from the registry functions in Supabase (no SDK),
 * rendered with DOM calls and textContent only (shared text is user content). The database searches and filters by
 * tag; a card loads its prompt text and version history when it is opened. ?q= and ?tag= keep the search in the URL.
 */
import { supabaseConfig } from '../lib/auth-config';
import { getCommunity, PAGE_SIZE, searchCommunity, type CommunityListItem, type CommunityPrompt } from '../lib/community-api';
import { cleanTags, communityAddress, tagName } from '../lib/community-tags';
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
  const strings = parse<Strings>(root.dataset.strings);
  const sectionLabels = parse<PromptSectionLabels>(root.dataset.labels);
  const targets = parse<Record<string, string>>(root.dataset.targets) ?? {};
  if (!strings || !sectionLabels) return;
  const s = strings;
  const labels = sectionLabels;
  const status = root.querySelector<HTMLElement>('[data-community-status]')!;
  const list = root.querySelector<HTMLElement>('[data-community-list]')!;
  const count = root.querySelector<HTMLElement>('[data-community-count]')!;
  const search = root.querySelector<HTMLInputElement>('[data-community-search]')!;
  const more = root.querySelector<HTMLButtonElement>('[data-community-more]')!;
  const tagButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-community-tag]')];
  const dateLocale = root.dataset.dateLocale ?? 'tr-TR';
  const locale = root.dataset.locale === 'en' ? 'en' : 'tr';
  const lab = root.dataset.lab ?? '/';
  const fmtDate = (iso: string) => (iso ? new Date(iso).toLocaleDateString(dateLocale, { dateStyle: 'medium' }) : '');

  if (!supabaseConfig || root.dataset.configured !== 'on') {
    status.textContent = s.notConfigured;
    return;
  }
  const config = supabaseConfig;
  const retry = root.querySelector<HTMLButtonElement>('[data-community-retry]')!;
  search.disabled = false;

  const url = new URL(window.location.href);
  search.value = url.searchParams.get('q') ?? '';
  let tag = cleanTags([url.searchParams.get('tag')])[0] ?? '';
  let shown = 0;
  let request = 0;

  const copyButton = (label: string, text: () => string) => {
    const b = el('button', { class: 'btn btn--secondary btn--sm', text: label });
    b.type = 'button';
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text());
        b.textContent = s.copied;
        setTimeout(() => (b.textContent = label), 1500);
      } catch {
        // clipboard blocked: the text is visible in the card
      }
    });
    return b;
  };
  const labLink = (id: string, version?: number) => `${lab}?community=${encodeURIComponent(id)}${version ? `&version=${version}` : ''}#build`;

  /** The prompt text and version list, loaded when the card is opened (and again for another version). */
  function fillDetails(box: HTMLElement, item: CommunityListItem, version?: number) {
    box.replaceChildren(el('p', { class: 'community-card__hint', text: s.promptLoading }));
    void getCommunity(config, item.author, item.slug, version)
      .then((p) => {
        if (!p) throw new Error('missing');
        renderDetails(box, item, p);
      })
      .catch(() => box.replaceChildren(el('p', { class: 'community-card__hint', text: s.promptError })));
  }

  function renderDetails(box: HTMLElement, item: CommunityListItem, p: CommunityPrompt) {
    const text = assembleLabPrompt(p.draft, labels);
    const versions = el(
      'ol',
      { class: 'community-card__versions' },
      ...p.versions.map((v) => {
        const li = el('li', {}, el('span', { text: fill(s.versionItem, { version: v.version, date: fmtDate(v.reviewed_at) }) }));
        if (v.version === p.version) li.append(el('strong', { text: `(${s.current})` }));
        else {
          const show = el('button', { class: 'btn btn--ghost btn--sm', text: s.showVersion });
          show.type = 'button';
          show.addEventListener('click', () => fillDetails(box, item, v.version));
          li.append(show);
        }
        const open = el('a', { class: 'btn btn--ghost btn--sm', text: s.openVersion });
        open.href = labLink(item.id, v.version);
        li.append(open);
        return li;
      }),
    );
    const preview = el('pre', { text });
    preview.tabIndex = 0;
    preview.setAttribute('aria-label', p.title);
    box.replaceChildren(
      preview,
      el('div', { class: 'community-card__actions' }, copyButton(s.copy, () => text)),
      ...(p.versions.length > 1 ? [el('h3', { class: 'community-card__hint', text: s.versions }), versions] : []),
    );
  }

  function card(item: CommunityListItem) {
    const address = communityAddress(item.author, item.slug);
    const box = el('div');
    let loaded = false;
    const details = el('details', {}, el('summary', { text: s.show }), box);
    details.addEventListener('toggle', () => {
      if (details.open && !loaded) {
        loaded = true;
        fillDetails(box, item);
      }
    });
    const open = el('a', { class: 'btn btn--primary btn--sm', text: s.openInLab });
    open.href = labLink(item.id);
    const date = fmtDate(item.reviewed_at);
    return el(
      'li',
      { class: 'community-card' },
      el('h2', { text: item.title }),
      el(
        'ul',
        { class: 'community-card__meta' },
        el('li', { text: fill(s.by, { author: item.author }) }),
        ...(date ? [el('li', { text: fill(s.published, { date }) })] : []),
        el('li', { text: fill(s.target, { target: targets[item.target] ?? item.target }) }),
        ...(item.version ? [el('li', { text: fill(s.version, { version: item.version }) })] : []),
      ),
      ...(item.tags.length ? [el('ul', { class: 'community-card__tags' }, ...item.tags.map((t) => el('li', { text: tagName(t, locale) })))] : []),
      el(
        'p',
        { class: 'community-card__address' },
        el('span', { text: `${s.address}:` }),
        el('code', { text: address }),
        copyButton(s.copyAddress, () => address),
      ),
      el('p', { class: 'community-card__hint', text: fill(s.cliHint, { address }) }),
      details,
      el('div', { class: 'community-card__actions' }, open),
    );
  }

  async function load(append: boolean) {
    const mine = ++request;
    if (!append) {
      shown = 0;
      status.textContent = s.loading;
    }
    more.hidden = true;
    retry.hidden = true;
    let items: CommunityListItem[];
    try {
      items = await searchCommunity(config, { query: search.value, tag, offset: shown, limit: PAGE_SIZE });
    } catch {
      if (mine !== request) return;
      status.textContent = s.error;
      retry.hidden = false;
      // A failed "load more" keeps the cards already shown; retry continues from there.
      retry.onclick = () => void load(append);
      return;
    }
    if (mine !== request) return;
    status.textContent = '';
    const cards = items.map(card);
    if (append) list.append(...cards);
    else list.replaceChildren(...cards);
    shown += items.length;
    more.hidden = items.length < PAGE_SIZE;
    const filtered = search.value.trim() !== '' || tag !== '';
    status.textContent = shown ? '' : filtered ? s.noMatch : s.empty;
    count.textContent = shown ? fill(more.hidden ? s.count : s.countMore, { n: shown.toLocaleString(dateLocale) }) : '';
  }

  const syncUrl = () => {
    const u = new URL(window.location.href);
    if (search.value.trim()) u.searchParams.set('q', search.value.trim());
    else u.searchParams.delete('q');
    if (tag) u.searchParams.set('tag', tag);
    else u.searchParams.delete('tag');
    history.replaceState(null, '', u);
  };
  const pressTags = () => {
    for (const b of tagButtons) b.setAttribute('aria-pressed', String((b.dataset.communityTag ?? '') === tag));
  };

  let timer = 0;
  search.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      syncUrl();
      void load(false);
    }, 300);
  });
  for (const b of tagButtons) {
    b.addEventListener('click', () => {
      tag = b.dataset.communityTag ?? '';
      pressTags();
      syncUrl();
      void load(false);
    });
  }
  more.addEventListener('click', () => void load(true));
  pressTags();
  await load(false);
}

export function initCommunity() {
  document.querySelectorAll<HTMLElement>('[data-community]').forEach((root) => void setup(root));
}
