/**
 * Browser logic of the My account page (src/views/AccountView.astro).
 * - Without configuration or a stored session the SDK is never loaded; the page asks the visitor to log in.
 * - Changing the password re-checks the current one with signInWithPassword before updateUser.
 * - Deleting the account re-checks the password (e-mail accounts), then calls the database function
 *   public.delete_own_account, which deletes only the caller's own user (supabase/migrations/).
 * User data is written with textContent only, never as HTML.
 */
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { hasStoredSession, supabaseConfig } from '../lib/auth-config';
import { mapAuthError, type AuthErrorKey } from '../lib/auth-errors';
import { validateDeleteConfirm, validateNewPassword, validatePasswordConfirm } from '../lib/auth-validation';
import type { AccountFieldKey } from './auth-types';

/** Strings passed from the page as JSON (data-strings). */
export interface AccountStrings {
  notSet: string;
  providerNames: Record<string, string>;
  passwordSubmitting: string;
  passwordSuccess: string;
  deleteSubmitting: string;
  deleteSuccess: string;
  errors: Record<AccountFieldKey, Partial<Record<string, string>>>;
  server: Record<AuthErrorKey, string>;
}

const REDIRECT_DELAY_MS = 1500;

interface Field {
  key: AccountFieldKey;
  control: HTMLInputElement;
  error: HTMLElement;
  errorText: HTMLElement;
  /** Error code, or null when valid. */
  check: () => string | null;
}

function parseStrings(json: string | undefined): AccountStrings | undefined {
  if (!json) return undefined;
  try {
    return JSON.parse(json) as AccountStrings;
  } catch {
    return undefined;
  }
}

function toggleDescribedBy(control: HTMLElement, id: string, on: boolean) {
  const ids = new Set((control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean));
  if (on) ids.add(id);
  else ids.delete(id);
  if (ids.size > 0) control.setAttribute('aria-describedby', Array.from(ids).join(' '));
  else control.removeAttribute('aria-describedby');
}

function setFieldError(field: Field, text: string) {
  const invalid = text !== '';
  field.errorText.textContent = text;
  field.error.hidden = !invalid;
  toggleDescribedBy(field.control, field.error.id, invalid);
  if (invalid) field.control.setAttribute('aria-invalid', 'true');
  else field.control.removeAttribute('aria-invalid');
}

function focusField(field: Field) {
  const wrapper = field.control.closest<HTMLElement>('.field') ?? field.control;
  wrapper.scrollIntoView({ block: 'start' });
  field.control.focus({ preventScroll: true });
}

function setup(root: HTMLElement) {
  const strings = parseStrings(root.dataset.strings);
  const home = root.dataset.home ?? '/';
  const dateLocale = root.dataset.dateLocale ?? document.documentElement.lang;
  const checking = root.querySelector<HTMLElement>('[data-account-checking]');
  const noJs = root.querySelector<HTMLElement>('[data-account-nojs]');
  const signedOut = root.querySelector<HTMLElement>('[data-account-signed-out]');
  const content = root.querySelector<HTMLElement>('[data-account-content]');
  const alertBox = root.querySelector<HTMLElement>('[data-account-error]');
  const status = root.querySelector<HTMLElement>('[data-account-status]');
  const passwordForm = root.querySelector<HTMLFormElement>('[data-password-form]');
  const passwordOauth = root.querySelector<HTMLElement>('[data-password-oauth]');
  const deleteForm = root.querySelector<HTMLFormElement>('[data-delete-form]');
  const deletePasswordWrap = root.querySelector<HTMLElement>('[data-delete-password-field]');
  if (!strings || !signedOut || !content || !alertBox || !status || !passwordForm || !deleteForm) return;

  if (noJs) noJs.hidden = true;

  const showSignedOut = () => {
    if (checking) checking.hidden = true;
    content.hidden = true;
    signedOut.hidden = false;
  };

  const showError = (key: AuthErrorKey) => {
    const target = alertBox.querySelector<HTMLElement>('[data-panel-text]') ?? alertBox;
    // Clear first so a repeated message is announced again.
    target.textContent = '';
    alertBox.hidden = false;
    window.setTimeout(() => {
      target.textContent = strings.server[key] ?? strings.server.unknown;
    }, 50);
  };

  const clearError = () => {
    alertBox.hidden = true;
    const target = alertBox.querySelector<HTMLElement>('[data-panel-text]');
    if (target) target.textContent = '';
  };

  const announce = (text: string) => {
    status.textContent = '';
    window.setTimeout(() => {
      status.textContent = text;
    }, 50);
  };

  // No configuration or no stored session: signed out, without loading the SDK.
  if (!supabaseConfig || !hasStoredSession()) {
    showSignedOut();
    return;
  }
  if (checking) checking.hidden = false;

  let client: SupabaseClient | undefined;
  let user: User | undefined;

  const providers = (current: User): string[] => {
    const fromIdentities = (current.identities ?? []).map((identity) => identity.provider);
    const fromMeta = Array.isArray(current.app_metadata.providers) ? (current.app_metadata.providers as string[]) : [];
    return Array.from(new Set([...fromIdentities, ...fromMeta]));
  };
  const hasPassword = (current: User) => providers(current).includes('email');
  /** The reserved nickname (public.nicknames); the user metadata is only a fallback. */
  let reservedNickname = '';
  const nicknameOf = (current: User): string => {
    if (reservedNickname) return reservedNickname;
    const value: unknown = current.user_metadata.nickname;
    return typeof value === 'string' ? value : '';
  };

  const renderProfile = (current: User) => {
    const set = (name: string, text: string) => {
      const element = root.querySelector<HTMLElement>(`[data-profile="${name}"]`);
      if (element) element.textContent = text;
    };
    set('nickname', nicknameOf(current) || strings.notSet);
    set('email', current.email ?? strings.notSet);
    set(
      'providers',
      providers(current)
        .map((provider) => strings.providerNames[provider] ?? provider)
        .join(', ') || strings.notSet,
    );
    const created = current.created_at ? new Date(current.created_at) : undefined;
    set(
      'created',
      created && !Number.isNaN(created.getTime())
        ? new Intl.DateTimeFormat(dateLocale, { dateStyle: 'long' }).format(created)
        : strings.notSet,
    );
    const password = hasPassword(current);
    passwordForm.hidden = !password;
    if (passwordOauth) passwordOauth.hidden = password;
    if (deletePasswordWrap) deletePasswordWrap.hidden = !password;
  };

  // ---------- Form helpers ----------

  const message = (key: AccountFieldKey, code: string | null): string =>
    code === null ? '' : (strings.errors[key][code] ?? strings.server.unknown);

  const collect = (form: HTMLFormElement, checks: Partial<Record<AccountFieldKey, () => string | null>>): Field[] => {
    const fields: Field[] = [];
    for (const [key, check] of Object.entries(checks) as [AccountFieldKey, () => string | null][]) {
      const control = form.querySelector<HTMLInputElement>(`[data-control="${key}"]`);
      const error = form.querySelector<HTMLElement>(`[data-error="${key}"]`);
      const errorText = error?.querySelector<HTMLElement>('[data-error-text]');
      if (control && error && errorText) fields.push({ key, control, error, errorText, check });
    }
    return fields;
  };

  const value = (form: HTMLFormElement, key: AccountFieldKey) =>
    form.querySelector<HTMLInputElement>(`[data-control="${key}"]`)?.value ?? '';

  /** Validates the visible fields; shows the summary and field errors. Returns true when all are valid. */
  const validate = (form: HTMLFormElement, fields: Field[]): boolean => {
    const summary = form.querySelector<HTMLElement>('[data-error-summary]');
    const list = form.querySelector<HTMLElement>('[data-error-list]');
    const visible = fields.filter((field) => field.control.offsetParent !== null || field.control.type === 'hidden');
    const errors: { field: Field; text: string }[] = [];
    for (const field of visible) {
      const text = message(field.key, field.check());
      setFieldError(field, text);
      if (text) errors.push({ field, text });
    }
    if (summary && list) {
      list.replaceChildren(
        ...errors.map(({ field, text }) => {
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.setAttribute('href', `#${field.control.id}`);
          link.textContent = text;
          link.addEventListener('click', (event) => {
            event.preventDefault();
            focusField(field);
          });
          item.append(link);
          return item;
        }),
      );
      summary.hidden = errors.length === 0;
    }
    const first = errors[0];
    if (first) focusField(first.field);
    return errors.length === 0;
  };

  /** Field-level error set after a server answer (wrong current password). */
  const failField = (form: HTMLFormElement, field: Field | undefined, code: string) => {
    if (!field) return;
    const text = message(field.key, code);
    setFieldError(field, text);
    validateSummaryOnly(form, [{ field, text }]);
    focusField(field);
  };

  const validateSummaryOnly = (form: HTMLFormElement, errors: { field: Field; text: string }[]) => {
    const summary = form.querySelector<HTMLElement>('[data-error-summary]');
    const list = form.querySelector<HTMLElement>('[data-error-list]');
    if (!summary || !list) return;
    list.replaceChildren(
      ...errors.map(({ field, text }) => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.setAttribute('href', `#${field.control.id}`);
        link.textContent = text;
        item.append(link);
        return item;
      }),
    );
    summary.hidden = errors.length === 0;
  };

  const busyButton = (form: HTMLFormElement, on: boolean, busyLabel: string) => {
    const submit = form.querySelector<HTMLElement>('[data-submit]');
    const label = form.querySelector<HTMLElement>('[data-submit-label]');
    if (!submit || !label) return;
    if (on) {
      label.dataset.idle = label.textContent ?? '';
      label.textContent = busyLabel;
      submit.setAttribute('aria-disabled', 'true');
    } else {
      label.textContent = label.dataset.idle ?? label.textContent;
      submit.removeAttribute('aria-disabled');
    }
    form.setAttribute('aria-busy', String(on));
  };

  const hidePasswords = (form: HTMLFormElement) => {
    form.querySelectorAll<HTMLInputElement>('input[type="text"][autocomplete$="password"]').forEach((input) => {
      input.type = 'password';
    });
    form.querySelectorAll<HTMLButtonElement>('[data-password-toggle]').forEach((toggle) => {
      toggle.setAttribute('aria-pressed', 'false');
    });
  };

  // Show/hide password toggles (one toggle may control several inputs).
  root.querySelectorAll<HTMLButtonElement>('[data-password-toggle]').forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const visible = toggle.getAttribute('aria-pressed') !== 'true';
      for (const id of (toggle.getAttribute('aria-controls') ?? '').split(/\s+/).filter(Boolean)) {
        const input = document.getElementById(id);
        if (input instanceof HTMLInputElement) input.type = visible ? 'text' : 'password';
      }
      toggle.setAttribute('aria-pressed', String(visible));
    });
  });

  /** True when the password is right for this account. Re-signs in, which also refreshes the session. */
  const passwordIsRight = async (supabase: SupabaseClient, password: string): Promise<boolean> => {
    const email = user?.email;
    if (!email) return false;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) return true;
    if (mapAuthError(error) === 'invalidCredentials') return false;
    throw error;
  };

  // ---------- Change password ----------

  const passwordFields = collect(passwordForm, {
    currentPassword: () => (value(passwordForm, 'currentPassword') === '' ? 'missing' : null),
    newPassword: () => validateNewPassword(value(passwordForm, 'newPassword'), user ? nicknameOf(user) : ''),
    newPasswordConfirm: () =>
      validatePasswordConfirm(value(passwordForm, 'newPasswordConfirm'), value(passwordForm, 'newPassword')),
  });

  let passwordBusy = false;
  passwordForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (passwordBusy || !client) return;
    clearError();
    if (!validate(passwordForm, passwordFields)) return;
    const supabase = client;
    const current = value(passwordForm, 'currentPassword');
    const next = value(passwordForm, 'newPassword');
    hidePasswords(passwordForm);
    passwordBusy = true;
    busyButton(passwordForm, true, strings.passwordSubmitting);
    void (async () => {
      try {
        if (!(await passwordIsRight(supabase, current))) {
          failField(passwordForm, passwordFields.find((field) => field.key === 'currentPassword'), 'wrong');
          return;
        }
        const { error } = await supabase.auth.updateUser({ password: next });
        if (error) throw error;
        passwordForm.reset();
        announce(strings.passwordSuccess);
      } catch (error) {
        showError(mapAuthError(error));
      } finally {
        passwordBusy = false;
        busyButton(passwordForm, false, strings.passwordSubmitting);
      }
    })();
  });

  // ---------- Delete account ----------

  const deleteFields = collect(deleteForm, {
    deletePassword: () => (value(deleteForm, 'deletePassword') === '' ? 'missing' : null),
    deleteConfirm: () => validateDeleteConfirm(value(deleteForm, 'deleteConfirm'), user?.email ?? ''),
  });

  let deleteBusy = false;
  let deleted = false;
  deleteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (deleteBusy || !client || !user) return;
    clearError();
    if (!validate(deleteForm, deleteFields)) return;
    const supabase = client;
    const needsPassword = hasPassword(user);
    const password = value(deleteForm, 'deletePassword');
    hidePasswords(deleteForm);
    deleteBusy = true;
    busyButton(deleteForm, true, strings.deleteSubmitting);
    void (async () => {
      try {
        // The database function only accepts a token issued in the last 5 minutes, so get a fresh one:
        // the password sign-in does that for e-mail accounts, a session refresh for Google/GitHub accounts.
        if (needsPassword) {
          if (!(await passwordIsRight(supabase, password))) {
            failField(deleteForm, deleteFields.find((field) => field.key === 'deletePassword'), 'wrong');
            return;
          }
        } else {
          const { error: refreshError } = await supabase.auth.refreshSession();
          if (refreshError) throw refreshError;
        }
        const { error } = await supabase.rpc('delete_own_account');
        if (error) throw error;
        // The user no longer exists; drop this browser's session without asking the server.
        await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
        deleted = true;
        content.hidden = true;
        announce(strings.deleteSuccess);
        // The focused button has just been hidden; move focus to the message so it is not lost.
        status.setAttribute('tabindex', '-1');
        status.focus();
        window.setTimeout(() => window.location.assign(home), REDIRECT_DELAY_MS);
      } catch (error) {
        showError(mapAuthError(error));
      } finally {
        // After a successful deletion the form stays locked until the redirect.
        if (!deleted) {
          deleteBusy = false;
          busyButton(deleteForm, false, strings.deleteSubmitting);
        }
      }
    })();
  });

  // ---------- Load the session ----------

  void (async () => {
    try {
      const { getSupabase } = await import('../lib/supabase');
      client = getSupabase();
      if (!client) {
        showSignedOut();
        return;
      }
      // getUser asks the server, so a deleted or expired account does not show as signed in.
      const { data, error } = await client.auth.getUser();
      if (error || !data.user) {
        showSignedOut();
        return;
      }
      user = data.user;
      const { data: row } = await client.from('nicknames').select('nickname').eq('user_id', user.id).maybeSingle();
      reservedNickname = typeof row?.nickname === 'string' ? row.nickname : '';
      renderProfile(user);
      if (checking) checking.hidden = true;
      content.hidden = false;
    } catch {
      showSignedOut();
    }
  })();
}

export function initAccountPage() {
  document.querySelectorAll<HTMLElement>('[data-account]').forEach(setup);
}
