/**
 * Community moderation page (src/views/AdminView.astro). Reads shares through the administrators' RLS policy and
 * decides with public.review_community_prompt(); every check is repeated by the database.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { hasStoredSession, supabaseConfig } from '../lib/auth-config';
import { sanitizeDraft } from '../lib/lab-compiler';
import { assembleLabPrompt } from '../lib/prompt-lab';
import type { PromptSectionLabels } from '../lib/prompt';
import type tr from '../i18n/tr/community';

type Strings = (typeof tr)['admin'];
type Status = 'pending' | 'approved' | 'rejected';

interface Row {
  id: string;
  author: string;
  title: string;
  draft: unknown;
  target: string;
  status: Status;
  review_note: string | null;
  submitted_at: string;
  reviewed_at: string | null;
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

  async function decide(row: Row, decision: Exclude<Status, 'pending'>, note: string) {
    const { error } = await client.rpc('review_community_prompt', { p_id: row.id, p_decision: decision, p_note: note || null });
    if (error) return say(s.error, true);
    say(fill(decision === 'approved' ? s.approved : s.rejected, { title: row.title }));
    await load();
  }

  function card(row: Row) {
    const text = assembleLabPrompt(sanitizeDraft(row.draft), labels);
    const noteId = `admin-note-${row.id}`;
    const note = el('textarea', { class: 'input' });
    note.id = noteId;
    note.rows = 2;
    note.maxLength = 500;
    note.value = row.review_note ?? '';
    const noteLabel = el('label', { class: 'field__label', text: s.noteLabel });
    noteLabel.htmlFor = noteId;
    const button = (text: string, cls: string, run: () => void) => {
      const b = el('button', { class: `btn ${cls} btn--sm`, text });
      b.type = 'button';
      b.addEventListener('click', () => {
        b.disabled = true;
        run();
      });
      return b;
    };
    const actions = el('div', { class: 'admin-card__actions' });
    if (row.status !== 'approved') actions.append(button(s.approve, 'btn--primary', () => void decide(row, 'approved', '')));
    if (row.status !== 'rejected') actions.append(button(row.status === 'approved' ? s.unpublish : s.reject, 'btn--secondary', () => void decide(row, 'rejected', note.value.trim())));
    return el(
      'li',
      { class: 'admin-card' },
      el('h2', { text: row.title }),
      el(
        'ul',
        { class: 'admin-card__meta' },
        el('li', { text: fill(s.author, { author: row.author }) }),
        el('li', { text: fill(s.target, { target: targets[row.target] ?? row.target }) }),
        el('li', { text: fill(s.submitted, { date: fmtDate(row.submitted_at) }) }),
        ...(row.reviewed_at ? [el('li', { text: fill(s.reviewed, { date: fmtDate(row.reviewed_at) }) })] : []),
      ),
      el('pre', { text }),
      el('div', { class: 'field' }, noteLabel, note),
      actions,
    );
  }

  async function load() {
    list.replaceChildren(el('li', { text: s.loading }));
    const { data, error } = await client
      .from('community_prompts')
      .select('id, author, title, draft, target, status, review_note, submitted_at, reviewed_at')
      .eq('status', filter.value)
      .order(filter.value === 'pending' ? 'submitted_at' : 'reviewed_at', { ascending: filter.value === 'pending' })
      .limit(200);
    if (error) {
      list.replaceChildren();
      return say(s.error, true);
    }
    const rows = (data ?? []) as Row[];
    list.replaceChildren(...(rows.length ? rows.map(card) : [el('li', { text: s.empty })]));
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
