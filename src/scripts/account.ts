/**
 * Browser logic of the My account page (src/views/AccountView.astro).
 * - Without configuration or a stored session the SDK is never loaded; the page asks the visitor to log in.
 * - Profile photos are validated, centre-cropped to 256×256 and re-encoded on a <canvas> (stripping EXIF data)
 *   before uploading to the `avatars` Supabase Storage bucket under `<user.id>/`.
 * - Profile details and preferences live in `public.profiles` (owner-only RLS).
 * - Changing the password re-checks the current one with signInWithPassword for e-mail accounts, and also lets
 *   OAuth-only accounts set a password if they wish.
 * - Deleting the account removes the avatar file from Storage, re-authenticates, and calls `public.delete_own_account`.
 * User data is written with textContent/attributes only, never as HTML.
 */
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { connectionState } from '../lib/connections';
import { clearStoredSession, hasStoredSession, supabaseConfig } from '../lib/auth-config';
import { mapAuthError, type AuthErrorKey } from '../lib/auth-errors';
import { validateDeleteConfirm, validateNewPassword, validatePasswordConfirm } from '../lib/auth-validation';
import {
  AVATAR_DIMENSION_PX,
  AVATAR_MAX_INPUT_BYTES,
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  EMPTY_USER_PROFILE,
  LOCATION_MAX_LENGTH,
  normalizeGithubHandle,
  PREFERRED_MODELS_MAX_LENGTH,
  PROFILE_EXPERTISE_LEVELS,
  PROFILE_INTEREST_KEYS,
  PROFILE_LOCALES,
  profileInitials,
  ROLE_TITLE_MAX_LENGTH,
  sanitizeProfileRow,
  type ProfileExpertiseLevel,
  type ProfileInterestKey,
  type ProfileLocalePref,
  type UserProfile,
  validateGithubHandle,
  validateHttpUrl,
  validateMaxLength,
} from '../lib/profile';
import type { AccountFieldKey } from './auth-types';
import { initCharCounters, refreshCharCounters } from './char-counter';
import { setThemePreference, storedTheme, type Theme } from './theme';

export const PROFILE_UPDATED_EVENT = 'pm:profile-updated';

export interface ProfileUpdatedDetail {
  avatarUrl: string;
  nickname: string;
  displayName: string;
}

/** Strings passed from the page as JSON (data-strings). */
export interface AccountStrings {
  connections: typeof import('../i18n/tr/account').default.connections;
  notSet: string;
  providerNames: Record<string, string>;
  avatar: {
    upload: string;
    change: string;
    uploading: string;
    remove: string;
    removing: string;
    saved: string;
    removed: string;
    invalidType: string;
    tooLarge: string;
    failed: string;
  };
  profileSubmitting: string;
  profileSuccess: string;
  preferencesSubmitting: string;
  preferencesSuccess: string;
  passwordIntro: string;
  passwordOauthIntro: string;
  passwordSubmit: string;
  passwordOauthSubmit: string;
  passwordSubmitting: string;
  passwordSuccess: string;
  deleteSubmitting: string;
  deleteSuccess: string;
  errors: Record<AccountFieldKey, Partial<Record<string, string>>>;
  server: Record<AuthErrorKey, string>;
}

const REDIRECT_DELAY_MS = 1500;
const ALLOWED_AVATAR_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const AVATAR_PATHS = (userId: string) => [
  `${userId}/avatar.webp`,
  `${userId}/avatar.jpg`,
  `${userId}/avatar.png`,
];

type FormControl = HTMLInputElement | HTMLTextAreaElement;

interface Field {
  key: AccountFieldKey;
  control: FormControl;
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

/** Reads a File into a data: URL (allowed by CSP `img-src 'self' data:`), then crops & encodes to 256×256. */
async function cropAndEncodeAvatar(file: File): Promise<{ blob: Blob; ext: 'webp' | 'jpg' }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('read_failed')));
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('decode_failed'));
    img.src = dataUrl;
  });

  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (width < 1 || height < 1) throw new Error('empty_image');

  const side = Math.min(width, height);
  const sx = Math.floor((width - side) / 2);
  const sy = Math.floor((height - side) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_DIMENSION_PX;
  canvas.height = AVATAR_DIMENSION_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, sx, sy, side, side, 0, 0, AVATAR_DIMENSION_PX, AVATAR_DIMENSION_PX);

  const encode = (mime: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));

  const webp = await encode('image/webp', 0.86);
  if (webp && webp.type === 'image/webp' && webp.size <= 1_900_000) {
    return { blob: webp, ext: 'webp' };
  }
  const jpeg = await encode('image/jpeg', 0.88);
  if (jpeg && jpeg.size <= 1_900_000) {
    return { blob: jpeg, ext: 'jpg' };
  }
  throw new Error('encode_failed');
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
  const profileForm = root.querySelector<HTMLFormElement>('[data-profile-form]');
  const preferencesForm = root.querySelector<HTMLFormElement>('[data-preferences-form]');
  const passwordForm = root.querySelector<HTMLFormElement>('[data-password-form]');
  const passwordIntro = root.querySelector<HTMLElement>('[data-password-intro]');
  const currentPasswordWrap = root.querySelector<HTMLElement>('[data-current-password-wrap]');
  const deleteForm = root.querySelector<HTMLFormElement>('[data-delete-form]');
  const deletePasswordWrap = root.querySelector<HTMLElement>('[data-delete-password-field]');

  const avatarImg = root.querySelector<HTMLImageElement>('[data-avatar-img]');
  const avatarInitials = root.querySelector<HTMLElement>('[data-avatar-initials]');
  const avatarFile = root.querySelector<HTMLInputElement>('[data-avatar-file]');
  const avatarUploadBtn = root.querySelector<HTMLButtonElement>('[data-avatar-upload]');
  const avatarUploadLabel = root.querySelector<HTMLElement>('[data-avatar-upload-label]');
  const avatarRemoveBtn = root.querySelector<HTMLButtonElement>('[data-avatar-remove]');
  const avatarRemoveLabel = root.querySelector<HTMLElement>('[data-avatar-remove-label]');
  const avatarError = root.querySelector<HTMLElement>('[data-avatar-error]');
  const avatarErrorText = root.querySelector<HTMLElement>('[data-avatar-error-text]');

  if (
    !strings ||
    !signedOut ||
    !content ||
    !alertBox ||
    !status ||
    !profileForm ||
    !preferencesForm ||
    !passwordForm ||
    !deleteForm
  ) {
    return;
  }

  if (noJs) noJs.hidden = true;
  initCharCounters(root);

  const showSignedOut = () => {
    if (checking) checking.hidden = true;
    content.hidden = true;
    signedOut.hidden = false;
  };

  const showError = (key: AuthErrorKey) => {
    const target = alertBox.querySelector<HTMLElement>('[data-panel-text]') ?? alertBox;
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
      status.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
  let profile: UserProfile = { ...EMPTY_USER_PROFILE, interests: [] };

  const providers = (current: User): string[] => {
    const fromIdentities = (current.identities ?? []).map((identity) => identity.provider);
    if (fromIdentities.length) return Array.from(new Set(fromIdentities));
    const fromMeta = Array.isArray(current.app_metadata.providers) ? (current.app_metadata.providers as string[]) : [];
    const fromSingle = typeof current.app_metadata.provider === 'string' ? [current.app_metadata.provider] : [];
    return Array.from(new Set([...fromIdentities, ...fromMeta, ...fromSingle]));
  };
  const hasPassword = (current: User) => providers(current).includes('email');

  let reservedNickname = '';
  const nicknameOf = (current: User): string => {
    if (reservedNickname) return reservedNickname;
    const value: unknown = current.user_metadata.nickname;
    return typeof value === 'string' ? value : '';
  };

  const emitProfileUpdated = () => {
    if (!user) return;
    document.dispatchEvent(
      new CustomEvent<ProfileUpdatedDetail>(PROFILE_UPDATED_EVENT, {
        detail: {
          avatarUrl: profile.avatar_url,
          nickname: nicknameOf(user),
          displayName: profile.display_name,
        },
      }),
    );
  };

  const renderAvatar = (current: User) => {
    const url = profile.avatar_url;
    const initials = profileInitials(profile.display_name, nicknameOf(current), current.email ?? '');
    if (avatarInitials) avatarInitials.textContent = initials;

    if (avatarImg) {
      if (url) {
        avatarImg.src = url;
        avatarImg.hidden = false;
        if (avatarInitials) avatarInitials.hidden = true;
      } else {
        avatarImg.removeAttribute('src');
        avatarImg.hidden = true;
        if (avatarInitials) avatarInitials.hidden = false;
      }
    }
    if (avatarUploadLabel) {
      avatarUploadLabel.textContent = url ? strings.avatar.change : strings.avatar.upload;
    }
    if (avatarRemoveBtn) {
      avatarRemoveBtn.hidden = !url;
    }
  };

  avatarImg?.addEventListener('error', () => {
    avatarImg.hidden = true;
    if (avatarInitials) avatarInitials.hidden = false;
  });

  const renderOverview = (current: User, savedCount?: number, shareCount?: number) => {
    const set = (name: string, text: string) => {
      const element = root.querySelector<HTMLElement>(`[data-profile="${name}"]`);
      if (element) element.textContent = text;
    };
    const nick = nicknameOf(current);
    set('nickname', nick ? `@${nick}` : strings.notSet);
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
    const numberFmt = new Intl.NumberFormat(dateLocale);
    if (savedCount !== undefined) set('savedCount', numberFmt.format(savedCount));
    if (shareCount !== undefined) set('shareCount', numberFmt.format(shareCount));
    renderConnections(current);

    const password = hasPassword(current);
    if (currentPasswordWrap) currentPasswordWrap.hidden = !password;
    if (passwordIntro) passwordIntro.textContent = password ? strings.passwordIntro : strings.passwordOauthIntro;
    const pwdSubmitLabel = passwordForm.querySelector<HTMLElement>('[data-submit-label]');
    if (pwdSubmitLabel) pwdSubmitLabel.textContent = password ? strings.passwordSubmit : strings.passwordOauthSubmit;
    if (deletePasswordWrap) deletePasswordWrap.hidden = !password;
  };

  const labels = strings.connections;
  const feedback = root.querySelector<HTMLElement>('[data-connect-status]')!;
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-connect]');
  let connecting = false;
  function renderConnections(current: User) {
    const password = hasPassword(current);
    root.querySelector<HTMLElement>('[data-email-method]')!.textContent =
      password ? current.email || labels.on : labels.reminder;
    root.querySelector<HTMLElement>('[data-password-link]')!.textContent =
      password ? strings!.passwordSubmit : strings!.passwordOauthSubmit;
    for (const button of buttons) {
      const provider = button.dataset.connect!;
      const { identity, locked } = connectionState(current, provider);
      const address = identity?.identity_data?.email;
      const detail = typeof address === 'string' && address ? ' · ' + address : '';
      button.parentElement!.querySelector<HTMLElement>('[data-method]')!.textContent =
        identity ? labels.on + detail + (locked ? ' — ' + labels.last : '') : labels.off;
      button.textContent = identity ? labels.unlink : labels.link;
      button.setAttribute('aria-label', button.textContent + ' · ' + strings!.providerNames[provider]);
      button.disabled = connecting || locked || !current.identities?.length;
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', async () => {
      if (!client || !user || connecting || passwordBusy || deleteBusy) return;
      const provider = button.dataset.connect;
      if (provider !== 'google' && provider !== 'github') return;
      const { identity, locked } = connectionState(user, provider);
      if (locked || !user.identities?.length) return;
      if (identity && !window.confirm(labels.confirm.replace('{provider}', strings.providerNames[provider]!))) return;
      connecting = true;
      renderConnections(user);
      feedback.textContent = labels.waiting;
      try {
        const { data, error } = await client.auth.getUser();
        if (error || data.user?.id !== user.id) throw error;
        const fresh = connectionState(data.user, provider);
        if (fresh.locked || fresh.identity?.identity_id !== identity?.identity_id) {
          user = data.user;
          renderOverview(user);
          throw new Error('Changed identities');
        }
        if (!fresh.identity) {
          sessionStorage.setItem('pm-link-start', String(Date.now()));
          sessionStorage.setItem('pm-link-provider', provider);
          const result = await client.auth.linkIdentity({
            provider, options: { redirectTo: new URL(home, location.origin).href },
          });
          if (result.error) throw result.error;
          return;
        }
        const result = await client.auth.unlinkIdentity(fresh.identity);
        if (result.error) throw result.error;
        const updated = await client.auth.getUser();
        if (updated.error || updated.data.user?.id !== user.id) throw updated.error;
        user = updated.data.user;
        renderOverview(user);
        feedback.textContent = connectionState(user, provider).identity ? labels.failure : labels.removed;
      } catch (error) {
        try { sessionStorage.removeItem('pm-link-provider'); } catch { /* unavailable */ }
        const code = (error as { code?: string } | null)?.code;
        feedback.textContent = code === 'manual_linking_disabled' ? labels.disabled
          : code === 'identity_already_exists' ? labels.taken : labels.failure;
      } finally {
        connecting = false;
        renderConnections(user);
      }
    });
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted && feedback.textContent === labels.waiting) {
      // A user may navigate back instead of completing the provider prompt.
      location.reload();
    }
  });

  const populateProfileForms = () => {
    const setVal = (key: AccountFieldKey, val: string) => {
      const el = profileForm.querySelector<FormControl>(`[data-control="${key}"]`);
      if (el) el.value = val;
    };
    setVal('displayName', profile.display_name);
    setVal('roleTitle', profile.role_title);
    setVal('bio', profile.bio);
    setVal('location', profile.location);
    setVal('preferredModels', profile.preferred_models);
    setVal('websiteUrl', profile.website_url);
    setVal('githubHandle', profile.github_handle);
    setVal('socialUrl', profile.social_url);

    const expSelect = profileForm.querySelector<HTMLSelectElement>('[data-profile-expertise]');
    if (expSelect) expSelect.value = profile.expertise_level;

    const interestBoxes = profileForm.querySelectorAll<HTMLInputElement>('[data-profile-interest]');
    const selectedSet = new Set<string>(profile.interests);
    interestBoxes.forEach((box) => {
      box.checked = selectedSet.has(box.value);
    });

    const prefLocale = preferencesForm.querySelector<HTMLSelectElement>('[data-pref-locale]');
    if (prefLocale) prefLocale.value = profile.preferred_locale;

    const prefPublic = preferencesForm.querySelector<HTMLInputElement>('[data-pref-public]');
    if (prefPublic) prefPublic.checked = profile.public_profile;

    const currentStoredTheme = storedTheme() ?? 'system';
    preferencesForm.querySelectorAll<HTMLInputElement>('[data-pref-theme]').forEach((radio) => {
      radio.checked = radio.value === currentStoredTheme;
    });

    refreshCharCounters(profileForm);
  };

  // ---------- Form helpers ----------

  const message = (key: AccountFieldKey, code: string | null): string =>
    code === null ? '' : (strings.errors[key]?.[code] ?? strings.server.unknown);

  const collect = (form: HTMLFormElement, checks: Partial<Record<AccountFieldKey, () => string | null>>): Field[] => {
    const fields: Field[] = [];
    for (const [key, check] of Object.entries(checks) as [AccountFieldKey, () => string | null][]) {
      const control = form.querySelector<FormControl>(`[data-control="${key}"]`);
      const error = form.querySelector<HTMLElement>(`[data-error="${key}"]`);
      const errorText = error?.querySelector<HTMLElement>('[data-error-text]');
      if (control && error && errorText) fields.push({ key, control, error, errorText, check });
    }
    return fields;
  };

  const value = (form: HTMLFormElement, key: AccountFieldKey) =>
    form.querySelector<FormControl>(`[data-control="${key}"]`)?.value ?? '';

  /** Validates the visible fields; shows the summary and field errors. Returns true when all are valid. */
  const validate = (form: HTMLFormElement, fields: Field[]): boolean => {
    const summary = form.querySelector<HTMLElement>('[data-error-summary]');
    const list = form.querySelector<HTMLElement>('[data-error-list]');
    const visible = fields.filter((field) => field.control.closest('[hidden]') === null);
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
        link.addEventListener('click', (event) => {
          event.preventDefault();
          focusField(field);
        });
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

  // ---------- Avatar upload & removal ----------

  const setAvatarError = (text: string) => {
    if (!avatarError || !avatarErrorText) return;
    avatarErrorText.textContent = text;
    avatarError.hidden = text === '';
  };

  let avatarBusy = false;
  avatarUploadBtn?.addEventListener('click', () => {
    if (avatarBusy) return;
    avatarFile?.click();
  });

  avatarFile?.addEventListener('change', () => {
    const file = avatarFile.files?.[0];
    avatarFile.value = '';
    if (!file || avatarBusy || !client || !user) return;
    setAvatarError('');
    clearError();

    if (!ALLOWED_AVATAR_MIMES.has(file.type)) {
      setAvatarError(strings.avatar.invalidType);
      return;
    }
    if (file.size > AVATAR_MAX_INPUT_BYTES) {
      setAvatarError(strings.avatar.tooLarge);
      return;
    }

    const supabase = client;
    const currentUser = user;
    avatarBusy = true;
    if (avatarUploadBtn) avatarUploadBtn.disabled = true;
    if (avatarRemoveBtn) avatarRemoveBtn.disabled = true;
    if (avatarUploadLabel) avatarUploadLabel.textContent = strings.avatar.uploading;

    void (async () => {
      try {
        const { blob, ext } = await cropAndEncodeAvatar(file);
        const targetPath = `${currentUser.id}/avatar.${ext}`;
        // Clean up any older extension before/after uploading.
        const stalePaths = AVATAR_PATHS(currentUser.id).filter((p) => p !== targetPath);
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(targetPath, blob, { upsert: true, contentType: blob.type });
        if (uploadError) throw uploadError;
        if (stalePaths.length > 0) {
          await supabase.storage.from('avatars').remove(stalePaths).catch(() => undefined);
        }

        const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(targetPath);
        const versionedUrl = `${urlData.publicUrl}?v=${Date.now()}`;

        const { error: dbError } = await supabase
          .from('profiles')
          .upsert({ user_id: currentUser.id, avatar_url: versionedUrl }, { onConflict: 'user_id' });
        if (dbError) throw dbError;

        profile.avatar_url = versionedUrl;
        renderAvatar(currentUser);
        emitProfileUpdated();
        announce(strings.avatar.saved);
      } catch {
        setAvatarError(strings.avatar.failed);
      } finally {
        avatarBusy = false;
        if (avatarUploadBtn) avatarUploadBtn.disabled = false;
        if (avatarRemoveBtn) avatarRemoveBtn.disabled = false;
        renderAvatar(currentUser);
      }
    })();
  });

  avatarRemoveBtn?.addEventListener('click', () => {
    if (avatarBusy || !client || !user || !profile.avatar_url) return;
    setAvatarError('');
    clearError();
    const supabase = client;
    const currentUser = user;
    avatarBusy = true;
    if (avatarUploadBtn) avatarUploadBtn.disabled = true;
    avatarRemoveBtn.disabled = true;
    if (avatarRemoveLabel) avatarRemoveLabel.textContent = strings.avatar.removing;

    void (async () => {
      try {
        await supabase.storage.from('avatars').remove(AVATAR_PATHS(currentUser.id)).catch(() => undefined);
        const { error: dbError } = await supabase
          .from('profiles')
          .upsert({ user_id: currentUser.id, avatar_url: '' }, { onConflict: 'user_id' });
        if (dbError) throw dbError;
        profile.avatar_url = '';
        renderAvatar(currentUser);
        emitProfileUpdated();
        announce(strings.avatar.removed);
      } catch (err) {
        showError(mapAuthError(err));
      } finally {
        avatarBusy = false;
        if (avatarUploadBtn) avatarUploadBtn.disabled = false;
        avatarRemoveBtn.disabled = false;
        if (avatarRemoveLabel) avatarRemoveLabel.textContent = strings.avatar.remove;
        renderAvatar(currentUser);
      }
    })();
  });

  // ---------- Save detailed profile ----------

  const profileFields = collect(profileForm, {
    displayName: () => validateMaxLength(value(profileForm, 'displayName'), DISPLAY_NAME_MAX_LENGTH),
    roleTitle: () => validateMaxLength(value(profileForm, 'roleTitle'), ROLE_TITLE_MAX_LENGTH),
    bio: () => validateMaxLength(value(profileForm, 'bio'), BIO_MAX_LENGTH),
    location: () => validateMaxLength(value(profileForm, 'location'), LOCATION_MAX_LENGTH),
    preferredModels: () => validateMaxLength(value(profileForm, 'preferredModels'), PREFERRED_MODELS_MAX_LENGTH),
    websiteUrl: () => validateHttpUrl(value(profileForm, 'websiteUrl')),
    githubHandle: () => validateGithubHandle(value(profileForm, 'githubHandle')),
    socialUrl: () => validateHttpUrl(value(profileForm, 'socialUrl')),
  });

  let profileBusy = false;
  profileForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (profileBusy || !client || !user) return;
    clearError();
    if (!validate(profileForm, profileFields)) return;

    const supabase = client;
    const currentUser = user;
    const expRaw = profileForm.querySelector<HTMLSelectElement>('[data-profile-expertise]')?.value ?? '';
    const expertise_level: '' | ProfileExpertiseLevel = (
      PROFILE_EXPERTISE_LEVELS as readonly string[]
    ).includes(expRaw)
      ? (expRaw as ProfileExpertiseLevel)
      : '';

    const allowedInterests = new Set<string>(PROFILE_INTEREST_KEYS);
    const interests = Array.from(profileForm.querySelectorAll<HTMLInputElement>('[data-profile-interest]'))
      .filter((box) => box.checked && allowedInterests.has(box.value))
      .map((box) => box.value as ProfileInterestKey);

    const normalizedGithub = normalizeGithubHandle(value(profileForm, 'githubHandle'));
    const githubInput = profileForm.querySelector<HTMLInputElement>('[data-control="githubHandle"]');
    if (githubInput) githubInput.value = normalizedGithub;

    const payload = {
      user_id: currentUser.id,
      display_name: value(profileForm, 'displayName').trim(),
      role_title: value(profileForm, 'roleTitle').trim(),
      bio: value(profileForm, 'bio').trim(),
      location: value(profileForm, 'location').trim(),
      expertise_level,
      interests,
      preferred_models: value(profileForm, 'preferredModels').trim(),
      website_url: value(profileForm, 'websiteUrl').trim(),
      github_handle: normalizedGithub,
      social_url: value(profileForm, 'socialUrl').trim(),
    };

    profileBusy = true;
    busyButton(profileForm, true, strings.profileSubmitting);
    void (async () => {
      try {
        const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'user_id' });
        if (error) throw error;
        profile = {
          ...profile,
          display_name: payload.display_name,
          role_title: payload.role_title,
          bio: payload.bio,
          location: payload.location,
          expertise_level: payload.expertise_level,
          interests: payload.interests,
          preferred_models: payload.preferred_models,
          website_url: payload.website_url,
          github_handle: payload.github_handle,
          social_url: payload.social_url,
        };
        renderAvatar(currentUser);
        emitProfileUpdated();
        announce(strings.profileSuccess);
      } catch (err) {
        showError(mapAuthError(err));
      } finally {
        profileBusy = false;
        busyButton(profileForm, false, strings.profileSubmitting);
      }
    })();
  });

  // ---------- Save preferences & privacy ----------

  preferencesForm.querySelectorAll<HTMLInputElement>('[data-pref-theme]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const choice: 'system' | Theme =
        radio.value === 'light' || radio.value === 'dark' ? radio.value : 'system';
      setThemePreference(choice);
    });
  });

  document.addEventListener('pm:appearance-change', () => {
    const currentChoice = storedTheme() ?? 'system';
    preferencesForm.querySelectorAll<HTMLInputElement>('[data-pref-theme]').forEach((radio) => {
      radio.checked = radio.value === currentChoice;
    });
  });

  let preferencesBusy = false;
  preferencesForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (preferencesBusy || !client || !user) return;
    clearError();

    const supabase = client;
    const currentUser = user;
    const themeVal =
      preferencesForm.querySelector<HTMLInputElement>('[data-pref-theme]:checked')?.value ?? 'system';
    const preferred_theme: '' | Theme = themeVal === 'light' || themeVal === 'dark' ? themeVal : '';
    setThemePreference(preferred_theme || 'system');

    const locRaw = preferencesForm.querySelector<HTMLSelectElement>('[data-pref-locale]')?.value ?? '';
    const preferred_locale: '' | ProfileLocalePref = (PROFILE_LOCALES as readonly string[]).includes(locRaw)
      ? (locRaw as ProfileLocalePref)
      : '';
    const public_profile =
      preferencesForm.querySelector<HTMLInputElement>('[data-pref-public]')?.checked === true;

    preferencesBusy = true;
    busyButton(preferencesForm, true, strings.preferencesSubmitting);
    void (async () => {
      try {
        const { error } = await supabase
          .from('profiles')
          .upsert(
            { user_id: currentUser.id, preferred_theme, preferred_locale, public_profile },
            { onConflict: 'user_id' },
          );
        if (error) throw error;
        profile.preferred_theme = preferred_theme;
        profile.preferred_locale = preferred_locale;
        profile.public_profile = public_profile;
        announce(strings.preferencesSuccess);
      } catch (err) {
        showError(mapAuthError(err));
      } finally {
        preferencesBusy = false;
        busyButton(preferencesForm, false, strings.preferencesSubmitting);
      }
    })();
  });

  // ---------- Change or set password ----------

  /** True when the password is right for this account. Re-signs in, which also refreshes the session. */
  const passwordIsRight = async (supabase: SupabaseClient, password: string): Promise<boolean> => {
    const email = user?.email;
    if (!email) return false;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) return true;
    if (mapAuthError(error) === 'invalidCredentials') return false;
    throw error;
  };

  const passwordFields = collect(passwordForm, {
    currentPassword: () =>
      user && hasPassword(user) && value(passwordForm, 'currentPassword') === '' ? 'missing' : null,
    newPassword: () => validateNewPassword(value(passwordForm, 'newPassword'), user ? nicknameOf(user) : ''),
    newPasswordConfirm: () =>
      validatePasswordConfirm(value(passwordForm, 'newPasswordConfirm'), value(passwordForm, 'newPassword')),
  });

  let passwordBusy = false;
  passwordForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (connecting || passwordBusy || !client || !user) return;
    clearError();
    if (!validate(passwordForm, passwordFields)) return;
    const supabase = client;
    const currentUser = user;
    const needsCurrent = hasPassword(currentUser);
    const current = value(passwordForm, 'currentPassword');
    const next = value(passwordForm, 'newPassword');
    hidePasswords(passwordForm);
    passwordBusy = true;
    busyButton(passwordForm, true, strings.passwordSubmitting);
    void (async () => {
      try {
        if (needsCurrent && !(await passwordIsRight(supabase, current))) {
          failField(
            passwordForm,
            passwordFields.find((field) => field.key === 'currentPassword'),
            'wrong',
          );
          return;
        }
        const { data: updated, error } = await supabase.auth.updateUser({ password: next });
        if (error) throw error;
        if (updated.user) user = updated.user;
        passwordForm.reset();
        renderOverview(user);
        announce(strings.passwordSuccess);
      } catch (error) {
        showError(mapAuthError(error));
      } finally {
        passwordBusy = false;
        busyButton(passwordForm, false, strings.passwordSubmitting);
        const pwdSubmitLabel = passwordForm.querySelector<HTMLElement>('[data-submit-label]');
        if (pwdSubmitLabel && user) {
          pwdSubmitLabel.textContent = hasPassword(user) ? strings.passwordSubmit : strings.passwordOauthSubmit;
        }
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
    if (connecting || deleteBusy || !client || !user) return;
    clearError();
    if (!validate(deleteForm, deleteFields)) return;
    const supabase = client;
    const currentUser = user;
    const needsPassword = hasPassword(currentUser);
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
            failField(
              deleteForm,
              deleteFields.find((field) => field.key === 'deletePassword'),
              'wrong',
            );
            return;
          }
        } else {
          const { error: refreshError } = await supabase.auth.refreshSession();
          if (refreshError) throw refreshError;
        }
        // Remove any uploaded profile photo before deleting the user record.
        await supabase.storage.from('avatars').remove(AVATAR_PATHS(currentUser.id)).catch(() => undefined);
        const { error } = await supabase.rpc('delete_own_account');
        if (error) throw error;
        await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
        clearStoredSession();
        deleted = true;
        content.hidden = true;
        announce(strings.deleteSuccess);
        status.setAttribute('tabindex', '-1');
        status.focus();
        window.setTimeout(() => window.location.assign(home), REDIRECT_DELAY_MS);
      } catch (error) {
        showError(mapAuthError(error));
      } finally {
        if (!deleted) {
          deleteBusy = false;
          busyButton(deleteForm, false, strings.deleteSubmitting);
        }
      }
    })();
  });

  // ---------- Load the session & profile ----------

  void (async () => {
    try {
      const { getSupabase } = await import('../lib/supabase');
      client = getSupabase();
      if (!client) {
        showSignedOut();
        return;
      }
      const { data, error } = await client.auth.getUser();
      if (error || !data.user) {
        showSignedOut();
        return;
      }
      user = data.user;
      const [nicknameRes, profileRes, savedRes, sharesRes] = await Promise.all([
        client.from('nicknames').select('nickname').eq('user_id', user.id).maybeSingle(),
        client.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
        client.from('lab_prompts').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        client.from('community_prompts').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      ]);
      reservedNickname = typeof nicknameRes.data?.nickname === 'string' ? nicknameRes.data.nickname : '';
      profile = sanitizeProfileRow(profileRes.data);
      renderOverview(user, savedRes.count ?? 0, sharesRes.count ?? 0);
      renderAvatar(user);
      populateProfileForms();
      if (checking) checking.hidden = true;
      content.hidden = false;
      if (location.hash === '#account-connections') {
        root.querySelector('#account-connections')?.scrollIntoView();
        try {
          const provider = sessionStorage.getItem('pm-link-result');
          sessionStorage.removeItem('pm-link-result');
          sessionStorage.removeItem('pm-link-provider');
          if (provider === 'failed') {
            feedback.textContent = labels.failure;
          } else if (provider === 'google' || provider === 'github') {
            feedback.textContent = connectionState(user, provider).identity ? labels.added : labels.failure;
          }
        } catch { /* Show the actual identities even when storage is unavailable. */ }
      }
    } catch {
      showSignedOut();
    }
  })();
}

export function initAccountPage() {
  document.querySelectorAll<HTMLElement>('[data-account]').forEach(setup);
}
