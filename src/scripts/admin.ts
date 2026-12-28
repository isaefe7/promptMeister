import { enhanceFields } from './text-fields';
/**
 * Community moderation page (src/views/AdminView.astro). Reads shares and their versions through the administrators'
 * RLS policies; reviews waiting versions with public.review_community_version() and takes prompts down or puts them
 * back with public.review_community_prompt(). Every check is repeated by the database.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { hasStoredSession, supabaseConfig } from '../lib/auth-config';
import { sanitizeDraft } from '../lib/lab-compiler';
import { communityAddress, tagName } from '../lib/community-tags';
import { assembleLabPrompt } from '../lib/prompt-lab';
import type { PromptSectionLabels } from '../lib/prompt';
import type tr from '../i18n/tr/community';

type Strings = (typeof tr)['admin'];
type Status = 'pending' | 'approved' | 'rejected';
type Filter = 'pending' | 'approved' | 'down' | 'rejected';

/** A published prompt (public.community_prompts). */
interface Pkg {
  id: string;
  author: string;
  slug: string;
  title: string;
  draft: unknown;
  target: string;
  tags: string[];
  version: number;
  status: Status;
  review_note: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

/** A version waiting for review or rejected (public.community_prompt_versions), with its prompt. */
interface Version {
  id: string;
  title: string;
  draft: unknown;
  target: string;
  tags: string[];
  status: Status;
  review_note: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  community_prompts: Pick<Pkg, 'id' | 'author' | 'slug' | 'title' | 'draft' | 'version' | 'status'> | null;
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: { class?: string; text?: string } = {}, ...children: (Node | string)[]) {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.text !== undefined) node.textContent = props.text;
  node.append(...children);
  return node;
}

async function setup(root: HTMLElement) {
  let s: Strings;
  let labels: PromptSectionLabels;
  let targets: Record<string, string>;
  try {
    s = JSON.parse(root.dataset.strings ?? '') as Strings;
    labels = JSON.parse(root.dataset.labels ?? '') as PromptSectionLabels;
    targets = JSON.parse(root.dataset.targets ?? '{}') as Record<string, string>;
  } catch {
    return;
  }
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const checking = q('[data-admin-checking]');
  const dateLocale = root.dataset.dateLocale ?? 'tr-TR';
  const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleString(dateLocale, { dateStyle: 'medium', timeStyle: 'short' }) : '');

  // Without a stored session the SDK is not loaded (CLAUDE.md).
  if (!supabaseConfig || root.dataset.configured !== 'on' || !hasStoredSession()) {
    checking.hidden = true;
    q('[data-admin-signed-out]').hidden = false;
    return;
  }
  const { getSupabase } = await import('../lib/supabase');
  const client = getSupabase() as SupabaseClient;
  const { data: session } = await client.auth.getSession();
  if (!session.session) {
    checking.hidden = true;
    q('[data-admin-signed-out]').hidden = false;
    return;
  }
  const { data: isAdmin, error: adminError } = await client.rpc('is_admin');
  checking.hidden = true;
  if (adminError || isAdmin !== true) {
    q('[data-admin-denied]').hidden = false;
    return;
  }
  q('[data-admin-body]').hidden = false;

  const filter = q<HTMLSelectElement>('[data-admin-filter]');
  const status = q('[data-admin-status]');
  const list = q('[data-admin-list]');
  const say = (text: string, error = false) => {
    status.textContent = text;
    status.classList.toggle('is-error', error);
  };

  const locale = root.dataset.locale === 'en' ? 'en' : 'tr';
  const tagsText = (tags: string[]) => (tags.length ? fill(s.tags, { tags: tags.map((t) => tagName(t, locale)).join(', ') }) : s.noTags);

  async function call(fn: string, args: Record<string, unknown>, done: string) {
    const { error } = await client.rpc(fn, args);
    if (error) return say(s.error, true);
    say(done);
    await load();
  }

  const button = (text: string, cls: string, run: () => void) => {
    const b = el('button', { class: `btn ${cls} btn--sm`, text });
    b.type = 'button';
    b.addEventListener('click', () => {
      b.disabled = true;
      run();
    });
    return b;
  };

  function noteField(id: string, value: string | null) {
    const note = el('textarea', { class: 'input' });
    note.id = `admin-note-${id}`;
    note.rows = 2;
    note.maxLength = 500;
    note.value = value ?? '';
    const label = el('label', { class: 'field__label', text: s.noteLabel });
    label.htmlFor = note.id;
    return { note, field: el('div', { class: 'field' }, label, note) };
  }

  function card(title: string, meta: string[], text: string, ...rest: Node[]) {
    return el(
      'li',
      { class: 'admin-card' },
      el('h2', { text: title }),
      el('ul', { class: 'admin-card__meta' }, ...meta.filter(Boolean).map((m) => el('li', { text: m }))),
      el('pre', { text }),
      ...rest,
    );
  }

  function versionCard(v: Version) {
    const pkg = v.community_prompts;
    const text = assembleLabPrompt(sanitizeDraft(v.draft), labels);
    const isUpdate = !!pkg && pkg.version > 0;
    const meta = [
      v.status === 'pending' ? (isUpdate ? fill(s.newVersion, { version: pkg!.version }) : s.newPrompt) : '',
      pkg ? fill(s.author, { author: pkg.author }) : '',
      pkg ? fill(s.address, { address: communityAddress(pkg.author, pkg.slug) }) : '',
      fill(s.target, { target: targets[v.target] ?? v.target }),
      tagsText(v.tags),
      fill(s.submitted, { date: fmtDate(v.submitted_at) }),
      v.reviewed_at ? fill(s.reviewed, { date: fmtDate(v.reviewed_at) }) : '',
    ];
    const extra: Node[] = [];
    if (isUpdate && pkg) {
      extra.push(el('details', {}, el('summary', { text: s.showLive }), el('pre', { text: assembleLabPrompt(sanitizeDraft(pkg.draft), labels) })));
    }
    if (v.status === 'pending') {
      const { note, field } = noteField(v.id, v.review_note);
      extra.push(
        field,
        el(
          'div',
          { class: 'admin-card__actions' },
          button(s.approve, 'btn--primary', () => void call('review_community_version', { p_version: v.id, p_decision: 'approved' }, fill(s.approved, { title: v.title }))),
          button(s.reject, 'btn--secondary', () =>
            void call('review_community_version', { p_version: v.id, p_decision: 'rejected', p_note: note.value.trim() || null }, fill(s.rejected, { title: v.title })),
          ),
        ),
      );
    } else if (v.review_note) {
      extra.push(el('p', { text: fill(s.rejectedNote, { note: v.review_note }) }));
    }
    return card(v.title, meta, text, ...extra);
  }

  function pkgCard(p: Pkg) {
    const text = assembleLabPrompt(sanitizeDraft(p.draft), labels);
    const meta = [
      fill(s.live, { version: p.version }),
      fill(s.author, { author: p.author }),
      fill(s.address, { address: communityAddress(p.author, p.slug) }),
      fill(s.target, { target: targets[p.target] ?? p.target }),
      tagsText(p.tags),
      p.reviewed_at ? fill(s.reviewed, { date: fmtDate(p.reviewed_at) }) : '',
    ];
    if (p.status === 'approved') {
      const { note, field } = noteField(p.id, null);
      return card(
        p.title,
        meta,
        text,
        field,
        el(
          'div',
          { class: 'admin-card__actions' },
          button(s.unpublish, 'btn--secondary', () =>
            void call('review_community_prompt', { p_id: p.id, p_decision: 'rejected', p_note: note.value.trim() || null }, fill(s.unpublished, { title: p.title })),
          ),
        ),
      );
    }
    return card(
      p.title,
      meta,
      text,
      ...(p.review_note ? [el('p', { text: fill(s.rejectedNote, { note: p.review_note }) })] : []),
      el(
        'div',
        { class: 'admin-card__actions' },
        button(s.republish, 'btn--primary', () => void call('review_community_prompt', { p_id: p.id, p_decision: 'approved' }, fill(s.republished, { title: p.title }))),
      ),
    );
  }

  async function load() {
    list.replaceChildren(el('li', { text: s.loading }));
    const which = filter.value as Filter;
    let nodes: HTMLElement[];
    if (which === 'pending' || which === 'rejected') {
      const { data, error } = await client
        .from('community_prompt_versions')
        .select('id, title, draft, target, tags, status, review_note, submitted_at, reviewed_at, community_prompts(id, author, slug, title, draft, version, status)')
        .eq('status', which)
        .order(which === 'pending' ? 'submitted_at' : 'reviewed_at', { ascending: which === 'pending' })
        .limit(200);
      if (error) {
        list.replaceChildren();
        return say(s.error, true);
      }
      nodes = ((data ?? []) as unknown as Version[]).map(versionCard);
    } else {
      let query = client
        .from('community_prompts')
        .select('id, author, slug, title, draft, target, tags, version, status, review_note, submitted_at, reviewed_at')
        .eq('status', which === 'approved' ? 'approved' : 'rejected');
      if (which === 'down') query = query.gt('version', 0);
      const { data, error } = await query.order('reviewed_at', { ascending: false }).limit(200);
      if (error) {
        list.replaceChildren();
        return say(s.error, true);
      }
      nodes = ((data ?? []) as Pkg[]).map(pkgCard);
    }
    list.replaceChildren(...(nodes.length ? nodes : [el('li', { text: s.empty })]));
    enhanceFields(list);
  }

  filter.addEventListener('change', () => {
    say('');
    void load();
  });
  await load();
}

export function initAdmin() {
  document.querySelectorAll<HTMLElement>('[data-admin]').forEach((root) => void setup(root));
}
