/**
 * Browser logic of the "Continue with Google / GitHub" buttons (src/components/auth/OAuthButtons.astro).
 * signInWithOAuth only builds the provider URL and navigates there; Supabase then sends the visitor back
 * to the locale home page, where AuthNav reads the session (or the error) from the URL.
 */
import type { Provider, SupabaseClient } from '@supabase/supabase-js';
import { setSessionPersistence, supabaseConfig } from '../lib/auth-config';

const PROVIDERS: readonly Provider[] = ['google', 'github'];

function isProvider(value: string | undefined): value is Provider {
  return value !== undefined && (PROVIDERS as readonly string[]).includes(value);
}

function setup(root: HTMLElement) {
  const data = root.dataset;
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-oauth-provider]'));
  const alert = root.querySelector<HTMLElement>('[data-oauth-error]');
  const alertText = root.querySelector<HTMLElement>('[data-oauth-error-text]');
  if (!supabaseConfig || !alert || !alertText || buttons.length === 0) return;

  // The SDK loads on first hover, focus or click of a button, not with the page.
  // A failed import (e.g. offline for a moment) is not cached, so the next attempt retries.
  let clientPromise: Promise<SupabaseClient | undefined> | undefined;
  const loadClient = (): Promise<SupabaseClient | undefined> =>
    (clientPromise ??= import('../lib/supabase')
      .then((module) => module.getSupabase())
      .catch(() => {
        clientPromise = undefined;
        return undefined;
      }));

  let busy = false;

  const setBusy = (active: HTMLButtonElement | undefined) => {
    busy = active !== undefined;
    root.setAttribute('aria-busy', String(busy));
    for (const button of buttons) {
      const label = button.querySelector<HTMLElement>('[data-oauth-label]');
      if (label && label.dataset.idleText === undefined) label.dataset.idleText = label.textContent ?? '';
      // aria-disabled instead of disabled keeps focus on the button that was pressed.
      if (busy) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
      if (label) label.textContent = button === active ? (data.redirecting ?? '') : (label.dataset.idleText ?? '');
    }
  };

  const showError = (providerName: string) => {
    alertText.textContent = (data.tplFailed ?? '').split('{provider}').join(providerName);
    alert.hidden = false;
  };

  for (const button of buttons) {
    const provider = button.dataset.oauthProvider;
    if (!isProvider(provider)) continue;
    button.addEventListener('click', async () => {
      if (busy) return;
      alert.hidden = true;
      setBusy(button);
      try {
        const remember = document.querySelector<HTMLInputElement>('[data-remember-me]');
        setSessionPersistence(!remember || remember.checked ? 'local' : 'session');
        const supabase = await loadClient();
        if (!supabase) throw new Error('Supabase client unavailable');
        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: { redirectTo: `${window.location.origin}${data.redirect ?? '/'}` },
        });
        if (error) throw error;
        // The browser is navigating to the provider; keep the loading state until the page unloads.
      } catch {
        setBusy(undefined);
        showError(button.dataset.oauthName ?? provider);
      }
    });
    for (const type of ['pointerenter', 'focus'] as const) {
      button.addEventListener(type, () => void loadClient(), { once: true });
    }
    button.hidden = false;
  }
  // Without a working script the buttons cannot start the flow, so the block stays hidden until now.
  root.hidden = false;

  // Back/forward cache: a page restored after the provider redirect must not stay in the loading state.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) setBusy(undefined);
  });
}

export function initOAuthButtons() {
  document.querySelectorAll<HTMLElement>('[data-oauth]').forEach(setup);
}
