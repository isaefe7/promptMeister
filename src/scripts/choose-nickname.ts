/**
 * Browser logic of the "Choose your nickname" page (src/views/ChooseNicknameView.astro).
 * Reserves the name with public.claim_nickname, then returns to the page the visitor came from
 * (?next=, same-site paths only). User data is written with textContent only.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { hasStoredSession, supabaseConfig } from '../lib/auth-config';
import { mapAuthError, type AuthErrorKey } from '../lib/auth-errors';
import { nicknameKey, validateNickname } from '../lib/auth-validation';

export interface ChooseNicknameStrings {
  submitting: string;
  success: string;
  errors: Record<'missing' | 'tooShort' | 'tooLong' | 'invalid' | 'taken', string>;
  server: Record<AuthErrorKey, string>;
}

const REDIRECT_DELAY_MS = 1200;

/** Only same-site paths are followed, so ?next= cannot send the visitor to another site. */
export function safeNextPath(raw: string | null, fallback: string): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return fallback;
  return raw;
}

function setup(root: HTMLElement) {
  let strings: ChooseNicknameStrings;
  try {
    strings = JSON.parse(root.dataset.strings ?? '') as ChooseNicknameStrings;
  } catch {
    return;
  }
  const home = root.dataset.home ?? '/';
  const next = safeNextPath(new URLSearchParams(window.location.search).get('next'), home);
  const form = root.querySelector<HTMLFormElement>('[data-choose-form]');
  const checking = root.querySelector<HTMLElement>('[data-choose-checking]');
  const signedOut = root.querySelector<HTMLElement>('[data-choose-signed-out]');
  const alertBox = root.querySelector<HTMLElement>('[data-choose-error]');
  const status = root.querySelector<HTMLElement>('[data-choose-status]');
  const noJs = root.querySelector<HTMLElement>('[data-choose-nojs]');
  const input = form?.querySelector<HTMLInputElement>('[data-control="nickname"]');
  const fieldError = form?.querySelector<HTMLElement>('[data-error="nickname"]');
  const fieldErrorText = fieldError?.querySelector<HTMLElement>('[data-error-text]');
  const summary = form?.querySelector<HTMLElement>('[data-error-summary]');
  const summaryList = form?.querySelector<HTMLElement>('[data-error-list]');
  const submit = form?.querySelector<HTMLElement>('[data-submit]');
  const submitLabel = form?.querySelector<HTMLElement>('[data-submit-label]');
  if (!form || !signedOut || !alertBox || !status || !input || !fieldError || !fieldErrorText || !summary || !summaryList || !submit || !submitLabel) {
    return;
  }
  if (noJs) noJs.hidden = true;

  const showSignedOut = () => {
    if (checking) checking.hidden = true;
    form.hidden = true;
    signedOut.hidden = false;
  };

  if (!supabaseConfig || !hasStoredSession()) {
    showSignedOut();
    return;
  }
  if (checking) checking.hidden = false;

  /** Key of the last name the server reported as taken; the error stays until the name changes. */
  let takenKey = '';
  const check = (): string => {
    const code = validateNickname(input.value);
    if (code) return strings.errors[code];
    return takenKey !== '' && nicknameKey(input.value) === takenKey ? strings.errors.taken : '';
  };

  const setError = (text: string) => {
    fieldErrorText.textContent = text;
    fieldError.hidden = text === '';
    const ids = new Set((input.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean));
    if (text) ids.add(fieldError.id);
    else ids.delete(fieldError.id);
    if (ids.size > 0) input.setAttribute('aria-describedby', Array.from(ids).join(' '));
    else input.removeAttribute('aria-describedby');
    if (text) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    if (text) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.setAttribute('href', `#${input.id}`);
      link.textContent = text;
      link.addEventListener('click', (event) => {
        event.preventDefault();
        input.focus();
      });
      item.append(link);
      summaryList.replaceChildren(item);
    } else {
      summaryList.replaceChildren();
    }
    summary.hidden = text === '';
  };

  const showServerError = (key: AuthErrorKey) => {
    const target = alertBox.querySelector<HTMLElement>('[data-panel-text]') ?? alertBox;
    target.textContent = '';
    alertBox.hidden = false;
    window.setTimeout(() => {
      target.textContent = strings.server[key] ?? strings.server.unknown;
    }, 50);
  };

  let submitted = false;
  input.addEventListener('blur', () => {
    if (submitted) setError(check());
  });
  input.addEventListener('input', () => {
    if (submitted && input.getAttribute('aria-invalid') === 'true' && check() === '') setError('');
  });

  let client: SupabaseClient | undefined;
  let busy = false;
  let done = false;
  const idle = submitLabel.textContent ?? '';
  const setBusy = (on: boolean) => {
    busy = on;
    submitLabel.textContent = on ? strings.submitting : idle;
    if (on) submit.setAttribute('aria-disabled', 'true');
    else submit.removeAttribute('aria-disabled');
    form.setAttribute('aria-busy', String(on));
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (busy || done || !client) return;
    submitted = true;
    alertBox.hidden = true;
    const text = check();
    setError(text);
    if (text) {
      input.focus();
      return;
    }
    const supabase = client;
    const nickname = input.value.trim().normalize('NFC');
    setBusy(true);
    void (async () => {
      try {
        const { data, error } = await supabase.rpc('claim_nickname', { p_nickname: nickname });
        if (error) throw error;
        if (data === 'ok' || data === 'exists') {
          done = true;
          form.hidden = true;
          status.textContent = strings.success;
          window.setTimeout(() => window.location.replace(next), REDIRECT_DELAY_MS);
          return;
        }
        if (data === 'unauthenticated') {
          showSignedOut();
          return;
        }
        if (data === 'taken') takenKey = nicknameKey(nickname);
        setError(data === 'taken' ? strings.errors.taken : strings.errors.invalid);
        input.focus();
      } catch (error) {
        const message = typeof error === 'object' && error !== null ? String((error as { message?: unknown }).message) : '';
        showServerError(/failed to fetch/i.test(message) ? 'network' : mapAuthError(error));
      } finally {
        if (!done) setBusy(false);
      }
    })();
  });

  void (async () => {
    try {
      const { getSupabase } = await import('../lib/supabase');
      client = getSupabase();
      if (!client) return showSignedOut();
      const { data: sessionData } = await client.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) return showSignedOut();
      // Already has a nickname: nothing to choose.
      const { data: row } = await client.from('nicknames').select('user_id').eq('user_id', user.id).maybeSingle();
      if (row) {
        window.location.replace(next);
        return;
      }
      if (checking) checking.hidden = true;
      form.hidden = false;
    } catch {
      showSignedOut();
    }
  })();
}

export function initChooseNickname() {
  document.querySelectorAll<HTMLElement>('[data-choose-nickname]').forEach(setup);
}
