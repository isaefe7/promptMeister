/**
 * Browser logic of the sign-up, log-in, forgot-password and reset-password forms.
 * Reads its settings from data-* attributes on [data-auth] (see src/components/auth/AuthForm.astro).
 * Server messages and user input are only ever written with textContent, never as HTML.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { mapAuthError, type AuthErrorKey } from '../lib/auth-errors';
import {
  nicknameKey,
  normalizeOtpCode,
  OTP_LENGTH,
  validateEmail,
  validateLoginPassword,
  validateNewPassword,
  validateNickname,
  validateOtpCode,
  validatePasswordConfirm,
} from '../lib/auth-validation';
import {
  clearStoredSession,
  hasStoredSession,
  setSessionPersistence,
  supabaseConfig,
} from '../lib/auth-config';
import {
  EMAIL_PLACEHOLDER,
  SECONDS_PLACEHOLDER,
  type AuthFieldKey,
  type AuthFormStrings,
  type AuthMode,
} from './auth-types';

/** How long success messages stay on screen before the redirect. */
const REDIRECT_DELAY_MS = 1500;
/** Cooldown between e-mail verification code resends (seconds). */
const OTP_RESEND_COOLDOWN_SECONDS = 60;

interface Field {
  key: AuthFieldKey;
  control: HTMLInputElement;
  error: HTMLElement;
  errorText: HTMLElement;
  validate: () => string;
}

/** The nickname (or a look-alike) belongs to someone else; shown on the nickname field. */
class NicknameTakenError extends Error {}

/**
 * Supabase answers a sign-up that the nickname trigger rejected (public.sync_nickname, unique key) with a
 * generic database error. Sign-up has no other trigger, so on that page it means the nickname is taken.
 */
function isNicknameConflict(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { message } = error as { message?: unknown };
  return typeof message === 'string' && /database error saving new user|nickname_taken/i.test(message);
}

interface FieldError {
  field: Field;
  text: string;
}

interface Values {
  nickname: string;
  email: string;
  password: string;
}

function isMode(value: string | undefined): value is AuthMode {
  return value === 'login' || value === 'signup' || value === 'forgotPassword' || value === 'resetPassword';
}

function parseStrings(json: string | undefined): AuthFormStrings | undefined {
  if (!json) return undefined;
  try {
    return JSON.parse(json) as AuthFormStrings;
  } catch {
    return undefined;
  }
}

/** Inserts the e-mail address in a single pass, so the inserted value is never re-read. */
function withEmail(template: string, email: string): string {
  return template.split(EMAIL_PLACEHOLDER).join(email);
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
  // The error joins the description only while it is shown, so an empty error is never read out.
  toggleDescribedBy(field.control, field.error.id, invalid);
  if (invalid) field.control.setAttribute('aria-invalid', 'true');
  else field.control.removeAttribute('aria-invalid');
}

function focusField(field: Field) {
  // Bring the label into view too; CSS scroll-behavior and scroll-padding apply.
  const wrapper = field.control.closest<HTMLElement>('.field') ?? field.control;
  wrapper.scrollIntoView({ block: 'start' });
  field.control.focus({ preventScroll: true });
}

function setup(root: HTMLElement) {
  const data = root.dataset;
  const mode = data.mode;
  const strings = parseStrings(data.strings);
  const form = root.querySelector<HTMLFormElement>('[data-auth-form]');
  const summary = root.querySelector<HTMLElement>('[data-error-summary]');
  const summaryList = root.querySelector<HTMLElement>('[data-error-list]');
  const serverError = root.querySelector<HTMLElement>('[data-server-error]');
  const status = root.querySelector<HTMLElement>('[data-status]');
  const submit = root.querySelector<HTMLButtonElement>('[data-submit]');
  const submitLabel = root.querySelector<HTMLElement>('[data-submit-label]');
  const noScript = root.querySelector<HTMLElement>('[data-auth-nojs]');
  if (
    !isMode(mode) ||
    !strings ||
    !form ||
    !summary ||
    !summaryList ||
    !serverError ||
    !status ||
    !submit ||
    !submitLabel
  ) {
    return;
  }

  // The script runs: the no-script note no longer applies, even while the session check is pending.
  if (noScript) noScript.hidden = true;

  const home = data.home ?? '/';
  const loginPath = data.login ?? '/tr/giris/';
  const idleLabel = submitLabel.textContent ?? '';
  const rememberCheckbox = form.querySelector<HTMLInputElement>('[data-remember-me]');
  const otpForm = root.querySelector<HTMLFormElement>('[data-otp-form]');
  const otpSentText = otpForm?.querySelector<HTMLElement>('[data-otp-sent-text]');
  const otpInput = otpForm?.querySelector<HTMLInputElement>('[data-otp-input]');
  const otpError = otpForm?.querySelector<HTMLElement>('[data-otp-error]');
  const otpErrorText = otpForm?.querySelector<HTMLElement>('[data-otp-error-text]');
  const otpSubmit = otpForm?.querySelector<HTMLButtonElement>('[data-otp-submit]');
  const otpSubmitLabel = otpForm?.querySelector<HTMLElement>('[data-otp-submit-label]');
  const otpResend = otpForm?.querySelector<HTMLButtonElement>('[data-otp-resend]');
  const otpBack = otpForm?.querySelector<HTMLButtonElement>('[data-otp-back]');
  const authCard = root.closest<HTMLElement>('.auth-card');

  if (!supabaseConfig) {
    // Built without configuration, which AuthView normally handles at build time.
    showServerError('unknown');
    return;
  }

  // The Supabase SDK (~56 KB gzipped) loads only when it is needed: at once on the reset page and on
  // the login page when a session is stored, otherwise when the visitor starts using the form, and at
  // the latest on submit.
  // A failed import (e.g. offline for a moment) is not cached, so the next attempt retries.
  let clientPromise: Promise<SupabaseClient | undefined> | undefined;
  let ephemeralPromise: Promise<SupabaseClient | undefined> | undefined;
  const loadClient = (): Promise<SupabaseClient | undefined> =>
    (clientPromise ??= import('../lib/supabase')
      .then((module) => module.getSupabase())
      .catch(() => {
        clientPromise = undefined;
        return undefined;
      }));

  /** Non-persisting client for sign-up and 6-digit OTP verification so registration never auto-logs in. */
  const loadEphemeralClient = (): Promise<SupabaseClient | undefined> =>
    (ephemeralPromise ??= import('../lib/supabase')
      .then((module) => module.getEphemeralSupabase())
      .catch(() => {
        ephemeralPromise = undefined;
        return undefined;
      }));

  const show = (selector: string, text?: string): HTMLElement | null => {
    const panel = root.querySelector<HTMLElement>(selector);
    if (!panel) return null;
    if (text !== undefined) {
      const target = panel.querySelector<HTMLElement>('[data-panel-text]');
      if (target) target.textContent = text;
    }
    panel.hidden = false;
    return panel;
  };

  const hide = (selector: string) => {
    const panel = root.querySelector<HTMLElement>(selector);
    if (panel) panel.hidden = true;
  };

  function showServerError(key: AuthErrorKey) {
    if (!serverError || !strings) return;
    const text = serverError.querySelector<HTMLElement>('[data-panel-text]') ?? serverError;
    // Clear first so the same message is announced again on a repeated attempt.
    text.textContent = '';
    serverError.hidden = false;
    window.setTimeout(() => {
      text.textContent = strings.server[key] ?? strings.server.unknown;
    }, 50);
  }

  const clearServerError = () => {
    serverError.hidden = true;
    const text = serverError.querySelector<HTMLElement>('[data-panel-text]');
    if (text) text.textContent = '';
  };

  const announce = (text: string) => {
    status.textContent = '';
    window.setTimeout(() => {
      status.textContent = text;
    }, 50);
  };

  const redirectHome = () => {
    window.setTimeout(() => window.location.assign(home), REDIRECT_DELAY_MS);
  };

  const redirectToLogin = () => {
    const separator = loginPath.includes('?') ? '&' : '?';
    window.setTimeout(() => window.location.assign(`${loginPath}${separator}registered=1`), REDIRECT_DELAY_MS);
  };

  // ---------- 6-digit e-mail OTP verification step ----------

  let pendingOtpEmail = '';
  let cooldownRemaining = 0;
  let cooldownTimer: number | undefined;
  const otpIdleLabel = otpSubmitLabel?.textContent ?? '';

  const setOtpError = (text: string) => {
    if (!otpInput || !otpError || !otpErrorText) return;
    const invalid = text !== '';
    otpErrorText.textContent = text;
    otpError.hidden = !invalid;
    toggleDescribedBy(otpInput, otpError.id, invalid);
    if (invalid) otpInput.setAttribute('aria-invalid', 'true');
    else otpInput.removeAttribute('aria-invalid');
  };

  const updateResendButton = () => {
    if (!otpResend || !strings.otp) return;
    if (cooldownRemaining > 0) {
      otpResend.disabled = true;
      otpResend.textContent = strings.otp.resendCooldownTemplate
        .split(SECONDS_PLACEHOLDER)
        .join(String(cooldownRemaining));
    } else {
      otpResend.disabled = false;
      otpResend.textContent = strings.otp.resend;
    }
  };

  const startResendCooldown = () => {
    window.clearInterval(cooldownTimer);
    cooldownRemaining = OTP_RESEND_COOLDOWN_SECONDS;
    updateResendButton();
    cooldownTimer = window.setInterval(() => {
      cooldownRemaining -= 1;
      if (cooldownRemaining <= 0) {
        cooldownRemaining = 0;
        window.clearInterval(cooldownTimer);
      }
      updateResendButton();
    }, 1000);
  };

  const openOtpStep = (email: string) => {
    if (!otpForm || !strings.otp) {
      replaceForm('[data-auth-done]', withEmail(strings.doneTemplate, email));
      return;
    }
    pendingOtpEmail = email;
    clearServerError();
    setOtpError('');
    if (otpInput) otpInput.value = '';
    if (otpSentText) otpSentText.textContent = withEmail(strings.otp.sentTemplate, email);
    form.hidden = true;
    otpForm.hidden = false;
    authCard?.setAttribute('data-otp-step', 'true');
    startResendCooldown();
    otpInput?.focus();
  };

  const closeOtpStep = () => {
    if (!otpForm) return;
    window.clearInterval(cooldownTimer);
    cooldownRemaining = 0;
    otpForm.hidden = true;
    authCard?.removeAttribute('data-otp-step');
    clearServerError();
    setOtpError('');
    form.hidden = false;
  };

  if (otpForm && otpInput && otpSubmit && otpSubmitLabel && strings.otp) {
    const otpStrings = strings.otp;
    let otpBusy = false;

    const setOtpBusy = (on: boolean) => {
      otpBusy = on;
      otpForm.setAttribute('aria-busy', String(on));
      if (on) otpSubmit.setAttribute('aria-disabled', 'true');
      else otpSubmit.removeAttribute('aria-disabled');
      otpSubmitLabel.textContent = on ? otpStrings.verifying : otpIdleLabel;
    };

    otpInput.addEventListener('input', () => {
      const digits = otpInput.value.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH);
      if (otpInput.value !== digits) otpInput.value = digits;
      if (otpInput.getAttribute('aria-invalid') === 'true' && validateOtpCode(digits) === null) {
        setOtpError('');
      }
    });

    otpForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (otpBusy || !pendingOtpEmail) return;
      clearServerError();

      const codeError = validateOtpCode(otpInput.value);
      if (codeError !== null) {
        setOtpError(message('otpCode', codeError));
        otpInput.focus();
        return;
      }
      setOtpError('');
      const token = normalizeOtpCode(otpInput.value);

      setOtpBusy(true);
      loadEphemeralClient()
        .then(async (ephemeral) => {
          if (!ephemeral) throw new TypeError('Failed to fetch the Supabase client');
          const { error } = await ephemeral.auth.verifyOtp({
            email: pendingOtpEmail,
            token,
            type: 'signup',
          });
          if (error) throw error;
          // Ensure no session is stored anywhere: the visitor always logs in explicitly on the login page.
          await ephemeral.auth.signOut({ scope: 'local' }).catch(() => undefined);
          clearStoredSession();
          window.clearInterval(cooldownTimer);
          authCard?.removeAttribute('data-otp-step');
          otpForm.hidden = true;
          if (mode === 'login') {
            const passwordControl = form.querySelector<HTMLInputElement>('[data-control="password"]');
            if (passwordControl) passwordControl.value = '';
            form.hidden = false;
            announce(strings.registeredNotice ?? otpStrings.verifiedRedirect);
            passwordControl?.focus();
          } else {
            announce(otpStrings.verifiedRedirect);
            redirectToLogin();
          }
        })
        .catch((error: unknown) => {
          const mapped = mapAuthError(error);
          if (mapped === 'otpInvalid') {
            setOtpError(strings.server.otpInvalid);
            otpInput.focus();
          } else {
            showServerError(mapped);
          }
        })
        .finally(() => {
          setOtpBusy(false);
        });
    });

    otpResend?.addEventListener('click', () => {
      if (otpBusy || cooldownRemaining > 0 || !pendingOtpEmail) return;
      clearServerError();
      otpResend.disabled = true;
      otpResend.textContent = otpStrings.resending;
      loadEphemeralClient()
        .then(async (ephemeral) => {
          if (!ephemeral) throw new TypeError('Failed to fetch the Supabase client');
          const { error } = await ephemeral.auth.resend({
            type: 'signup',
            email: pendingOtpEmail,
            options: {
              emailRedirectTo: `${window.location.origin}${loginPath}`,
            },
          });
          if (error) throw error;
          announce(otpStrings.resent);
          startResendCooldown();
        })
        .catch((error: unknown) => {
          updateResendButton();
          showServerError(mapAuthError(error));
        });
    });

    otpBack?.addEventListener('click', () => {
      if (otpBusy) return;
      closeOtpStep();
      form.querySelector<HTMLInputElement>('[data-control="email"]')?.focus();
    });
  }

  /** Replaces the form with a panel (e-mail sent, already signed in) and moves focus to it. */
  const replaceForm = (selector: string, text: string) => {
    form.hidden = true;
    const panel = show(selector, text);
    panel?.focus();
  };

  // ---------- Fields ----------

  /**
   * Nickname of the signed-in account on the reset page (from its user metadata), so a new password
   * cannot contain it either. On the sign-up page the nickname field is read instead.
   */
  let accountNickname = '';
  /** Key of the last nickname the server reported as taken; the error stays until the name changes. */
  let takenNicknameKey = '';
  const message = (key: AuthFieldKey, code: string | null): string =>
    code === null ? '' : (strings.errors[key][code] ?? strings.server.unknown);

  const fields: Field[] = [];
  const addField = (key: AuthFieldKey, validate: (value: string) => string | null) => {
    const control = form.querySelector<HTMLInputElement>(`[data-control="${key}"]`);
    const error = form.querySelector<HTMLElement>(`[data-error="${key}"]`);
    const errorText = error?.querySelector<HTMLElement>('[data-error-text]');
    if (control && error && errorText) {
      fields.push({ key, control, error, errorText, validate: () => message(key, validate(control.value)) });
    }
  };
  const valueOf = (key: AuthFieldKey): string => fields.find((field) => field.key === key)?.control.value ?? '';

  addField('nickname', (value) => {
    const formatError = validateNickname(value);
    if (formatError) return formatError;
    return takenNicknameKey !== '' && nicknameKey(value) === takenNicknameKey ? 'taken' : null;
  });
  addField('email', validateEmail);
  addField('password', (value) =>
    mode === 'login'
      ? validateLoginPassword(value)
      : validateNewPassword(value, valueOf('nickname') || accountNickname),
  );
  addField('passwordConfirm', (value) => validatePasswordConfirm(value, valueOf('password')));

  // Show/hide password: the accessible name stays the same, aria-pressed carries the state.
  const toggles = Array.from(form.querySelectorAll<HTMLButtonElement>('[data-password-toggle]'));
  // One toggle may control several inputs (new password and its confirmation): aria-controls lists their ids.
  const setPasswordVisible = (toggle: HTMLButtonElement, visible: boolean) => {
    const ids = (toggle.getAttribute('aria-controls') ?? '').split(/\s+/).filter(Boolean);
    for (const id of ids) {
      const input = document.getElementById(id);
      if (input instanceof HTMLInputElement) input.type = visible ? 'text' : 'password';
    }
    toggle.setAttribute('aria-pressed', String(visible));
  };
  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      setPasswordVisible(toggle, toggle.getAttribute('aria-pressed') !== 'true');
    });
  }
  const hidePasswords = () => toggles.forEach((toggle) => setPasswordVisible(toggle, false));

  const renderSummary = (errors: FieldError[]) => {
    const items = errors.map(({ field, text }) => {
      const item = document.createElement('li');
      item.dataset.for = field.key;
      const link = document.createElement('a');
      link.setAttribute('href', `#${field.control.id}`);
      link.textContent = text;
      link.addEventListener('click', (event) => {
        event.preventDefault();
        focusField(field);
      });
      item.append(link);
      return item;
    });
    summaryList.replaceChildren(...items);
    summary.hidden = items.length === 0;
  };

  /** After the first submit: drops fixed fields from the summary and keeps the others current. */
  const syncSummary = (field: Field, text: string) => {
    const item = summaryList.querySelector<HTMLElement>(`[data-for="${field.key}"]`);
    if (!item) return;
    if (text === '') {
      item.remove();
    } else {
      const link = item.querySelector('a');
      if (link && link.textContent !== text) link.textContent = text;
    }
    if (summaryList.children.length === 0) summary.hidden = true;
  };

  let submitted = false;

  const isInvalid = (field: Field) => field.control.getAttribute('aria-invalid') === 'true';

  /** Clears the error of every invalid field that has become valid (fields depend on each other). */
  const clearFixed = () => {
    for (const field of fields) {
      if (isInvalid(field) && field.validate() === '') {
        setFieldError(field, '');
        syncSummary(field, '');
      }
    }
  };

  for (const field of fields) {
    field.control.addEventListener('blur', () => {
      if (!submitted) return;
      const text = field.validate();
      setFieldError(field, text);
      syncSummary(field, text);
      // Fields that depend on this one (password on the nickname, confirmation on the password) keep up.
      for (const other of fields) {
        if (other === field || !isInvalid(other)) continue;
        const otherText = other.validate();
        setFieldError(other, otherText);
        syncSummary(other, otherText);
      }
    });
    // While typing, an error is only cleared once the field is valid; new errors wait for blur or submit.
    field.control.addEventListener('input', () => {
      if (submitted) clearFixed();
    });
  }

  // ---------- Requests ----------

  let busy = false;
  const setBusy = (on: boolean) => {
    busy = on;
    form.setAttribute('aria-busy', String(on));
    // aria-disabled instead of disabled keeps focus on the button while the request runs.
    if (on) submit.setAttribute('aria-disabled', 'true');
    else submit.removeAttribute('aria-disabled');
    submitLabel.textContent = on ? strings.submitting : idleLabel;
  };

  const actions: Record<AuthMode, (client: SupabaseClient, values: Values) => Promise<void>> = {
    async login(client, values) {
      setSessionPersistence(rememberCheckbox?.checked ? 'local' : 'session');
      const { error } = await client.auth.signInWithPassword({ email: values.email, password: values.password });
      if (error) {
        if (mapAuthError(error) === 'emailNotConfirmed') {
          const ephemeral = await loadEphemeralClient();
          await ephemeral?.auth
            .resend({
              type: 'signup',
              email: values.email,
              options: { emailRedirectTo: `${window.location.origin}${loginPath}` },
            })
            .catch(() => undefined);
          openOtpStep(values.email);
          return;
        }
        throw error;
      }
      form.hidden = true;
      announce(strings.success);
      redirectHome();
    },

    async signup(client, values) {
      // Ask first so the visitor gets a clear message; the database still enforces it on sign-up.
      const { data: available, error: availabilityError } = await client.rpc('nickname_available', {
        p_nickname: values.nickname,
      });
      // If the check itself fails (offline, server error), go on: the database still refuses a taken name.
      if (!availabilityError && available === false) throw new NicknameTakenError();
      const { data: result, error } = await client.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { nickname: values.nickname },
          emailRedirectTo: `${window.location.origin}${loginPath}`,
        },
      });
      if (error) throw isNicknameConflict(error) ? new NicknameTakenError() : error;
      // Supabase returns an empty identities array when an already-confirmed e-mail signs up again.
      if (result.user && Array.isArray(result.user.identities) && result.user.identities.length === 0) {
        showServerError('userAlreadyExists');
        return;
      }
      if (result.session) {
        // Even if e-mail confirmation were turned off on the server, never auto-log in: clear and send to login.
        await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
        clearStoredSession();
        form.hidden = true;
        announce(strings.success);
        redirectToLogin();
      } else {
        openOtpStep(values.email);
      }
    },

    async forgotPassword(client, values) {
      const { error } = await client.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}${data.redirect ?? ''}`,
      });
      if (error) {
        // Only errors that do not depend on the account are shown, so the page never reveals whether
        // an account exists. over_email_send_rate_limit is per account (resend window), so it is hidden;
        // over_request_rate_limit is per IP address.
        const code = (error as { code?: unknown }).code;
        if (mapAuthError(error) === 'network' || code === 'over_request_rate_limit') throw error;
      }
      replaceForm('[data-auth-done]', withEmail(strings.doneTemplate, values.email));
    },

    async resetPassword(client, values) {
      const { error } = await client.auth.updateUser({ password: values.password });
      if (error) throw error;
      form.hidden = true;
      announce(strings.success);
      redirectHome();
    },
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (busy) return;
    submitted = true;
    clearServerError();

    const errors: FieldError[] = [];
    for (const field of fields) {
      const text = field.validate();
      setFieldError(field, text);
      if (text !== '') errors.push({ field, text });
    }

    if (errors.length > 0) {
      renderSummary(errors);
      // The summary (role="alert") announces every error; focus goes to the first invalid field.
      const first = errors[0];
      if (first) focusField(first.field);
      return;
    }

    renderSummary([]);
    hidePasswords();
    const values: Values = {
      nickname: valueOf('nickname').trim().normalize('NFC'),
      email: valueOf('email').trim(),
      password: valueOf('password'),
    };

    setBusy(true);
    (mode === 'signup' ? loadEphemeralClient() : loadClient())
      .then((supabase) => {
        if (!supabase) throw new TypeError('Failed to fetch the Supabase client');
        return actions[mode](supabase, values);
      })
      .catch((error: unknown) => {
        const nickname = fields.find((field) => field.key === 'nickname');
        if (error instanceof NicknameTakenError && nickname) {
          takenNicknameKey = nicknameKey(values.nickname);
          const text = strings.errors.nickname.taken ?? strings.server.unknown;
          setFieldError(nickname, text);
          renderSummary([{ field: nickname, text }]);
          focusField(nickname);
          return;
        }
        showServerError(mapAuthError(error));
      })
      .finally(() => {
        setBusy(false);
      });
  });

  // ---------- Initial state ----------

  const revealForm = () => {
    hide('[data-auth-checking]');
    form.hidden = false;
  };

  // Start loading the SDK as soon as the visitor starts using the form.
  form.addEventListener(
    'focusin',
    () => void (mode === 'signup' ? loadEphemeralClient() : loadClient()),
    { once: true },
  );

  if (mode === 'login') {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const fromRegistration =
      searchParams.get('registered') === '1' ||
      hashParams.get('type') === 'signup' ||
      searchParams.get('type') === 'signup';
    if (fromRegistration) {
      // If an e-mail confirmation link landed here with tokens in the fragment, strip them before loading
      // the SDK so the visitor is never signed in automatically and enters their credentials to log in.
      clearStoredSession();
      searchParams.delete('registered');
      searchParams.delete('type');
      const query = searchParams.toString();
      window.history.replaceState(
        window.history.state,
        '',
        `${window.location.pathname}${query ? `?${query}` : ''}`,
      );
      revealForm();
      if (strings.registeredNotice) announce(strings.registeredNotice);
      return;
    }

    // No stored session and no sign-in link in the address: nobody is signed in, so no check (and no SDK) is needed.
    const urlHasAuth = /(?:^|[#&?])(access_token|refresh_token|code|error_description)=/.test(
      window.location.hash + window.location.search,
    );
    if (!hasStoredSession() && !urlHasAuth) {
      revealForm();
      return;
    }
    // Someone already signed in gets a link home instead of a second login form.
    // The check reads local storage, but a stored session may need a token refresh; do not wait long.
    show('[data-auth-checking]');
    let settled = false;
    const finish = (email: string | undefined) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (email !== undefined) {
        hide('[data-auth-checking]');
        show('[data-auth-signed-in]', withEmail(strings.signedInTemplate, email));
      } else {
        revealForm();
      }
    };
    const timer = window.setTimeout(() => finish(undefined), 4000);
    loadClient()
      .then(async (supabase) => {
        if (!supabase) return finish(undefined);
        const { data: sessionData } = await supabase.auth.getSession();
        const session = sessionData.session;
        finish(session ? (session.user.email ?? '') : undefined);
      })
      .catch(() => finish(undefined));
    return;
  }

  if (mode === 'resetPassword') {
    // The recovery link signs the visitor in (detectSessionInUrl); without that session the form cannot work.
    show('[data-auth-checking]');
    let ready = false;
    const markReady = (nickname: unknown) => {
      if (typeof nickname === 'string') accountNickname = nickname;
      if (ready) return;
      ready = true;
      hide('[data-auth-invalid]');
      revealForm();
    };
    const invalid = () => {
      if (ready) return;
      hide('[data-auth-checking]');
      show('[data-auth-invalid]');
    };
    loadClient()
      .then(async (supabase) => {
        if (!supabase) return invalid();
        supabase.auth.onAuthStateChange((event, session) => {
          // No awaited Supabase calls in here: the callback runs while the client holds its lock.
          if (event === 'PASSWORD_RECOVERY' && session) markReady(session.user.user_metadata.nickname);
        });
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) markReady(sessionData.session.user.user_metadata.nickname);
        else invalid();
      })
      .catch(() => {
        if (ready) return;
        hide('[data-auth-checking]');
        show('[data-auth-invalid]');
      });
    return;
  }

  revealForm();
}

export function initAuthForms() {
  document.querySelectorAll<HTMLElement>('[data-auth]').forEach(setup);
}
