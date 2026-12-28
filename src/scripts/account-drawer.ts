/**
 * GitHub-inspired account drawer, appearance/accessibility subpanels, and status modal
 * (src/components/layout/AuthNav.astro + SiteHeader.astro).
 *
 * - Top bar trigger is a fixed-size circular avatar button with zero text, eliminating
 *   e-mail -> @nickname flashes and header layout shifts.
 * - Without configuration or a stored session, the Supabase SDK is never loaded.
 * - Strict CSP compliant: uses textContent, hidden, and data-* attributes only (no innerHTML or inline styles).
 */
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { AUTH_STORAGE_KEY, clearStoredSession, hasStoredSession, supabaseConfig } from '../lib/auth-config';
import {
  computeStatusExpiration,
  EMPTY_USER_PROFILE,
  isStatusActive,
  profileInitials,
  sanitizeProfileRow,
  STATUS_EMOJI_MAX_LENGTH,
  STATUS_EXPIRATION_PRESETS,
  STATUS_TEXT_MAX_LENGTH,
  STATUS_VISIBILITIES,
  type StatusExpirationPreset,
  type StatusVisibility,
  type UserProfile,
} from '../lib/profile';
import { countCharacters } from './char-counter';
import {
  getAppearanceSnapshot,
  setContrastPreference,
  setReducedMotionPreference,
  setTabSizePreference,
  setThemePreference,
  type ContrastMode,
  type TabSize,
  type Theme,
} from './theme';

const DISCLOSURE_EVENT = 'pm:disclosure-open';
const NAME = 'account';
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type AuthState = 'unknown' | 'guest' | 'user';
type DrawerView = 'main' | 'appearance' | 'accessibility' | 'features';

function clampCodePoints(value: string, max: number): string {
  const chars = Array.from(value);
  return chars.length > max ? chars.slice(0, max).join('') : value;
}

export function initAccountDrawer(): void {
  const root = document.querySelector<HTMLElement>('[data-authnav]');
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-authnav-toggle]');
  if (!root || !toggle) return;

  const statusLive = document.querySelector<HTMLElement>('[data-authnav-status]');
  const loginLink = document.querySelector<HTMLAnchorElement>('[data-authnav-login]');
  const drawer = root.querySelector<HTMLElement>('[data-account-drawer]');
  const drawerBackdrop = root.querySelector<HTMLElement>('[data-account-backdrop]');
  const drawerClose = root.querySelector<HTMLButtonElement>('[data-authnav-close]');
  const switchBtn = root.querySelector<HTMLButtonElement>('[data-authnav-switch]');
  const logoutBtn = root.querySelector<HTMLButtonElement>('[data-authnav-logout]');

  // Header & drawer avatar elements
  const headerAvatarImg = toggle.querySelector<HTMLImageElement>('[data-authnav-avatar]');
  const headerInitials = toggle.querySelector<HTMLElement>('[data-authnav-initials]');
  const headerUserIcon = toggle.querySelector<HTMLElement>('[data-authnav-user-icon]');
  const headerBusyDot = toggle.querySelector<HTMLElement>('[data-authnav-busy-dot]');

  const drawerAvatarImg = root.querySelector<HTMLImageElement>('[data-drawer-avatar]');
  const drawerInitials = root.querySelector<HTMLElement>('[data-drawer-initials]');
  const drawerHandle = root.querySelector<HTMLElement>('[data-drawer-handle]');
  const drawerSubname = root.querySelector<HTMLElement>('[data-drawer-subname]');

  // Status trigger inside drawer
  const statusTrigger = root.querySelector<HTMLButtonElement>('[data-status-trigger]');
  const statusTriggerEmoji = root.querySelector<HTMLElement>('[data-status-trigger-emoji]');
  const statusTriggerIcon = root.querySelector<HTMLElement>('[data-status-trigger-icon]');
  const statusTriggerText = root.querySelector<HTMLElement>('[data-status-trigger-text]');
  const statusTriggerBusy = root.querySelector<HTMLElement>('[data-status-trigger-busy]');

  // Status modal elements
  const statusModal = root.querySelector<HTMLElement>('[data-status-modal]');
  const statusModalBackdrop = root.querySelector<HTMLElement>('[data-status-backdrop]');
  const statusModalCloses = root.querySelectorAll<HTMLButtonElement>('[data-status-close]');
  const statusEmojiBtn = root.querySelector<HTMLButtonElement>('[data-status-emoji-btn]');
  const statusEmojiCurrent = root.querySelector<HTMLElement>('[data-status-emoji-current]');
  const statusEmojiDefault = root.querySelector<HTMLElement>('[data-status-emoji-default]');
  const statusEmojiGrid = root.querySelector<HTMLElement>('[data-status-emoji-grid]');
  const statusInput = root.querySelector<HTMLInputElement>('[data-status-input]');
  const statusRemaining = root.querySelector<HTMLElement>('[data-status-remaining]');
  const statusBusyInput = root.querySelector<HTMLInputElement>('[data-status-busy]');
  const statusExpirationSelect = root.querySelector<HTMLSelectElement>('[data-status-expiration]');
  const statusVisibilitySelect = root.querySelector<HTMLSelectElement>('[data-status-visibility]');
  const statusError = root.querySelector<HTMLElement>('[data-status-error]');
  const statusClearBtn = root.querySelector<HTMLButtonElement>('[data-status-clear]');
  const statusSaveBtn = root.querySelector<HTMLButtonElement>('[data-status-save]');

  if (!drawer || !logoutBtn) return;

  const messages = {
    loggingOut: root.dataset.msgLoggingOut ?? '',
    loggedOut: root.dataset.msgLoggedOut ?? '',
    logoutFailed: root.dataset.msgLogoutFailed ?? '',
    setStatus: root.dataset.msgSetStatus ?? '',
    busyBadge: root.dataset.msgBusyBadge ?? '',
    charsRemainingTpl: root.dataset.msgCharsRemaining ?? '{n}',
    statusSaving: root.dataset.msgStatusSaving ?? '',
    statusSaved: root.dataset.msgStatusSaved ?? '',
    statusCleared: root.dataset.msgStatusCleared ?? '',
    statusError: root.dataset.msgStatusError ?? '',
    statusSaveLabel: root.dataset.msgStatusSaveLabel ?? '',
    loginPath: root.dataset.loginPath ?? '/tr/giris/',
    chooseNicknamePath: root.dataset.chooseNicknamePath ?? '',
  };

  let nicknameExempt: string[] = [];
  try {
    nicknameExempt = JSON.parse(root.dataset.nicknameExempt ?? '[]') as string[];
  } catch {
    nicknameExempt = [];
  }

  // OAuth return error banner handling
  const returnError = document.querySelector<HTMLElement>('[data-oauth-return-error]');
  const returnParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  // Capture the callback before removing error parameters from the address bar.
  const failedReturn = returnParams.has('error_description') || hashParams.has('error_description');
  if (returnError && failedReturn) {
    returnError.hidden = false;
    for (const key of ['error', 'error_code', 'error_description']) returnParams.delete(key);
    const query = returnParams.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    returnError.querySelector<HTMLButtonElement>('[data-oauth-return-dismiss]')?.addEventListener('click', () => {
      returnError.hidden = true;
    });
  }

  let client: SupabaseClient | undefined;
  let currentUser: User | null = null;
  let currentNickname = '';
  let currentProfile: UserProfile = { ...EMPTY_USER_PROFILE, interests: [] };
  let subscribed = false;
  let pendingAuthAction = false;
  let pendingStatusSave = false;
  let selectedEmoji = '';
  let announceTimer: number | undefined;

  const announce = (message: string) => {
    if (!statusLive || !message) return;
    window.clearTimeout(announceTimer);
    statusLive.textContent = '';
    announceTimer = window.setTimeout(() => {
      statusLive.textContent = message;
    }, 80);
  };

  // ---------- Modal & Drawer Isolation ----------
  const isDrawerOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const isStatusModalOpen = () => Boolean(statusModal && !statusModal.hidden);

  const syncScrollAndInert = () => {
    const anyModal = isDrawerOpen() || isStatusModalOpen();
    document.body.classList.toggle('is-scroll-locked', anyModal);
    const siblings = [
      document.getElementById('main-content'),
      document.querySelector<HTMLElement>('footer.site-footer'),
      header?.querySelector<HTMLElement>('.site-header__bar') ?? null,
    ];
    for (const el of siblings) {
      if (!el) continue;
      if (anyModal) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    }
  };

  const setDrawerView = (view: DrawerView, focusTarget = false) => {
    drawer.dataset.drawerView = view;
    root.querySelectorAll<HTMLElement>('[data-drawer-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.drawerPanel !== view;
    });
    if (focusTarget) {
      const activePanel = root.querySelector<HTMLElement>(`[data-drawer-panel="${view}"]`);
      const target =
        activePanel?.querySelector<HTMLElement>('[data-drawer-back], button, a[href], input, select') ?? drawerClose;
      target?.focus();
    }
  };

  const setDrawerOpen = (open: boolean, restoreFocus = false) => {
    if (open === isDrawerOpen()) {
      if (!open) syncScrollAndInert();
      return;
    }
    toggle.setAttribute('aria-expanded', String(open));
    root.toggleAttribute('data-open', open);
    drawer.inert = !open;
    drawer.hidden = !open;
    if (drawerBackdrop) drawerBackdrop.hidden = !open;
    if (open) {
      setDrawerView('main', false);
      syncAppearanceControls();
      document.dispatchEvent(new CustomEvent(DISCLOSURE_EVENT, { detail: NAME }));
      syncScrollAndInert();
      window.requestAnimationFrame(() => {
        if (!isDrawerOpen()) return;
        (drawerClose ?? drawer.querySelector<HTMLElement>(FOCUSABLE))?.focus();
      });
    } else {
      if (isStatusModalOpen()) closeStatusModal(false);
      syncScrollAndInert();
      if (restoreFocus) toggle.focus();
    }
  };

  // ---------- Status Modal ----------
  const syncEmojiDisplay = (emoji: string) => {
    selectedEmoji = clampCodePoints(emoji.trim(), STATUS_EMOJI_MAX_LENGTH);
    if (statusEmojiCurrent && statusEmojiDefault) {
      if (selectedEmoji) {
        statusEmojiCurrent.textContent = selectedEmoji;
        statusEmojiCurrent.hidden = false;
        statusEmojiDefault.hidden = true;
      } else {
        statusEmojiCurrent.textContent = '';
        statusEmojiCurrent.hidden = true;
        statusEmojiDefault.hidden = false;
      }
    }
    root.querySelectorAll<HTMLButtonElement>('[data-emoji-choice]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.emojiChoice === selectedEmoji));
    });
  };

  const syncRemainingCounter = () => {
    if (!statusInput || !statusRemaining) return;
    const clamped = clampCodePoints(statusInput.value, STATUS_TEXT_MAX_LENGTH);
    if (clamped !== statusInput.value) statusInput.value = clamped;
    const left = Math.max(0, STATUS_TEXT_MAX_LENGTH - countCharacters(statusInput.value));
    statusRemaining.textContent = messages.charsRemainingTpl.replace('{n}', String(left));
  };

  const openStatusModal = () => {
    if (!statusModal) return;
    const active = isStatusActive(currentProfile);
    syncEmojiDisplay(active ? currentProfile.status_emoji : '');
    if (statusInput) statusInput.value = active ? currentProfile.status_text : '';
    if (statusBusyInput) statusBusyInput.checked = active ? currentProfile.status_busy : false;
    if (statusExpirationSelect) statusExpirationSelect.value = 'never';
    if (statusVisibilitySelect) statusVisibilitySelect.value = currentProfile.status_visibility || 'everyone';
    if (statusEmojiGrid) statusEmojiGrid.hidden = true;
    if (statusEmojiBtn) statusEmojiBtn.setAttribute('aria-expanded', 'false');
    if (statusError) {
      statusError.hidden = true;
      statusError.textContent = '';
    }
    syncRemainingCounter();

    statusModal.hidden = false;
    if (statusModalBackdrop) statusModalBackdrop.hidden = false;
    drawer.setAttribute('inert', '');
    syncScrollAndInert();
    window.requestAnimationFrame(() => {
      statusInput?.focus();
    });
  };

  const closeStatusModal = (restoreFocus = true) => {
    if (!statusModal || statusModal.hidden) return;
    statusModal.hidden = true;
    if (statusModalBackdrop) statusModalBackdrop.hidden = true;
    drawer.removeAttribute('inert');
    syncScrollAndInert();
    if (restoreFocus) statusTrigger?.focus();
  };

  // ---------- Render Avatar, Identity & Status ----------
  const setState = (state: AuthState) => {
    root.dataset.authState = state;
    header?.setAttribute('data-auth-state', state);
    document.documentElement.classList.remove('auth-pending');
  };

  const applyAvatarImage = (
    img: HTMLImageElement | null,
    initialsEl: HTMLElement | null,
    iconEl: HTMLElement | null,
    avatarUrl: string,
    initials: string,
  ) => {
    if (img && avatarUrl) {
      img.src = avatarUrl;
      img.hidden = false;
      if (initialsEl) initialsEl.hidden = true;
      if (iconEl) iconEl.hidden = true;
      return;
    }
    if (img) {
      img.removeAttribute('src');
      img.hidden = true;
    }
    if (initials && initials !== '?' && initialsEl) {
      initialsEl.textContent = initials;
      initialsEl.hidden = false;
      if (iconEl) iconEl.hidden = true;
    } else {
      if (initialsEl) initialsEl.hidden = true;
      if (iconEl) iconEl.hidden = false;
    }
  };

  headerAvatarImg?.addEventListener('error', () => {
    headerAvatarImg.hidden = true;
    if (headerInitials && headerInitials.textContent && headerInitials.textContent !== '?') {
      headerInitials.hidden = false;
    } else if (headerUserIcon) {
      headerUserIcon.hidden = false;
    }
  });

  drawerAvatarImg?.addEventListener('error', () => {
    drawerAvatarImg.hidden = true;
    if (drawerInitials) drawerInitials.hidden = false;
  });

  const renderStatusTrigger = () => {
    const active = isStatusActive(currentProfile);
    if (headerBusyDot) headerBusyDot.hidden = !(active && currentProfile.status_busy);
    if (!statusTrigger || !statusTriggerText) return;

    statusTrigger.toggleAttribute('data-has-status', active);
    if (active) {
      const emoji = currentProfile.status_emoji.trim();
      if (statusTriggerEmoji && statusTriggerIcon) {
        if (emoji) {
          statusTriggerEmoji.textContent = emoji;
          statusTriggerEmoji.hidden = false;
          statusTriggerIcon.hidden = true;
        } else {
          statusTriggerEmoji.textContent = '';
          statusTriggerEmoji.hidden = true;
          statusTriggerIcon.hidden = false;
        }
      }
      statusTriggerText.textContent = currentProfile.status_text.trim() || messages.busyBadge;
      if (statusTriggerBusy) {
        statusTriggerBusy.hidden = !(currentProfile.status_busy && currentProfile.status_text.trim() !== '');
      }
    } else {
      if (statusTriggerEmoji) {
        statusTriggerEmoji.textContent = '';
        statusTriggerEmoji.hidden = true;
      }
      if (statusTriggerIcon) statusTriggerIcon.hidden = false;
      statusTriggerText.textContent = messages.setStatus;
      if (statusTriggerBusy) statusTriggerBusy.hidden = true;
    }
  };

  const renderIdentity = () => {
    const email = currentUser?.email ?? '';
    const initials = profileInitials(currentProfile.display_name, currentNickname, email);
    if (drawerInitials) drawerInitials.textContent = initials;
    if (headerInitials) headerInitials.textContent = initials;

    applyAvatarImage(headerAvatarImg, headerInitials, headerUserIcon, currentProfile.avatar_url, initials);
    applyAvatarImage(drawerAvatarImg, drawerInitials, null, currentProfile.avatar_url, initials);

    if (drawerHandle) {
      // Never flash e-mail in the top bar; inside the drawer show nickname (or display name) cleanly.
      drawerHandle.textContent = currentNickname || currentProfile.display_name || '—';
    }
    if (drawerSubname) {
      const secondary =
        currentNickname && currentProfile.display_name
          ? currentProfile.display_name
          : currentProfile.role_title || '';
      drawerSubname.textContent = secondary;
      drawerSubname.hidden = secondary === '';
    }

    renderStatusTrigger();
  };

  // ---------- Appearance & Accessibility Sync ----------
  const syncAppearanceControls = () => {
    const snap = getAppearanceSnapshot();
    root.querySelectorAll<HTMLButtonElement>('[data-pref-theme]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.prefTheme === snap.themeChoice));
    });
    root.querySelectorAll<HTMLButtonElement>('[data-pref-contrast]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.prefContrast === snap.contrast));
    });
    root.querySelectorAll<HTMLButtonElement>('[data-pref-tabsize]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.prefTabsize) === snap.tabSize));
    });
    const motionToggle = root.querySelector<HTMLInputElement>('[data-pref-motion]');
    if (motionToggle) motionToggle.checked = snap.reducedMotion;
    const a11yContrastToggle = root.querySelector<HTMLInputElement>('[data-pref-a11y-contrast]');
    if (a11yContrastToggle) a11yContrastToggle.checked = snap.contrast !== 'normal';
  };

  document.addEventListener('pm:appearance-change', syncAppearanceControls);

  const persistProfilePatch = async (patch: Record<string, unknown>): Promise<boolean> => {
    if (!currentUser) return false;
    try {
      const supabase = await loadClient();
      if (!supabase) return false;
      const { error } = await supabase
        .from('profiles')
        .upsert({ user_id: currentUser.id, ...patch }, { onConflict: 'user_id' });
      return !error;
    } catch {
      return false;
    }
  };

  root.querySelectorAll<HTMLButtonElement>('[data-pref-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = btn.dataset.prefTheme as 'system' | Theme | undefined;
      if (!choice) return;
      setThemePreference(choice);
      const dbTheme = choice === 'system' ? '' : choice;
      currentProfile.preferred_theme = dbTheme;
      void persistProfilePatch({
        preferred_theme: dbTheme,
        preferred_contrast: getAppearanceSnapshot().contrast,
      });
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-pref-contrast]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.prefContrast as ContrastMode | undefined;
      if (!mode) return;
      setContrastPreference(mode);
      currentProfile.preferred_contrast = mode;
      void persistProfilePatch({ preferred_contrast: mode });
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-pref-tabsize]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const raw = Number(btn.dataset.prefTabsize);
      const size: TabSize = raw === 2 || raw === 8 ? raw : 4;
      setTabSizePreference(size);
      currentProfile.preferred_tab_size = size;
      void persistProfilePatch({ preferred_tab_size: size });
    });
  });

  root.querySelector<HTMLInputElement>('[data-pref-motion]')?.addEventListener('change', (event) => {
    const checked = (event.currentTarget as HTMLInputElement).checked;
    setReducedMotionPreference(checked);
    currentProfile.reduced_motion = checked;
    void persistProfilePatch({ reduced_motion: checked });
  });

  root.querySelector<HTMLInputElement>('[data-pref-a11y-contrast]')?.addEventListener('change', (event) => {
    const checked = (event.currentTarget as HTMLInputElement).checked;
    const mode: ContrastMode = checked ? 'more' : 'normal';
    setContrastPreference(mode);
    currentProfile.preferred_contrast = mode;
    void persistProfilePatch({ preferred_contrast: mode });
  });

  // ---------- Drawer Subview Navigation ----------
  root.querySelectorAll<HTMLButtonElement>('[data-drawer-open-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.drawerOpenView as DrawerView | undefined;
      if (target) setDrawerView(target, true);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-drawer-back]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const from = drawer.dataset.drawerView;
      setDrawerView('main', false);
      const opener = from ? root.querySelector<HTMLButtonElement>(`[data-drawer-open-view="${from}"]`) : null;
      (opener ?? drawerClose)?.focus();
    });
  });

  drawer.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a[href]')) {
      setDrawerOpen(false, false);
    }
  });

  // ---------- Status Modal Events ----------
  statusTrigger?.addEventListener('click', () => openStatusModal());
  statusModalBackdrop?.addEventListener('click', () => closeStatusModal(true));
  statusModalCloses.forEach((btn) => btn.addEventListener('click', () => closeStatusModal(true)));

  statusEmojiBtn?.addEventListener('click', () => {
    if (!statusEmojiGrid) return;
    const nextOpen = statusEmojiGrid.hidden;
    statusEmojiGrid.hidden = !nextOpen;
    statusEmojiBtn.setAttribute('aria-expanded', String(nextOpen));
  });

  root.querySelectorAll<HTMLButtonElement>('[data-emoji-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = btn.dataset.emojiChoice ?? '';
      syncEmojiDisplay(selectedEmoji === choice ? '' : choice);
      if (statusEmojiGrid) statusEmojiGrid.hidden = true;
      statusEmojiBtn?.setAttribute('aria-expanded', 'false');
      statusInput?.focus();
    });
  });

  statusInput?.addEventListener('input', syncRemainingCounter);

  root.querySelectorAll<HTMLButtonElement>('[data-status-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emoji = btn.dataset.presetEmoji ?? '';
      const text = btn.dataset.presetText ?? '';
      syncEmojiDisplay(emoji);
      if (statusInput) statusInput.value = clampCodePoints(text, STATUS_TEXT_MAX_LENGTH);
      syncRemainingCounter();
      statusInput?.focus();
    });
  });

  const saveOrClearStatus = async (clear: boolean) => {
    if (pendingStatusSave || !currentUser) return;
    pendingStatusSave = true;
    if (statusSaveBtn) {
      statusSaveBtn.disabled = true;
      if (!clear) statusSaveBtn.textContent = messages.statusSaving;
    }
    if (statusClearBtn) statusClearBtn.disabled = true;
    if (statusError) {
      statusError.hidden = true;
      statusError.textContent = '';
    }

    const emoji = clear ? '' : selectedEmoji;
    const text = clear ? '' : clampCodePoints((statusInput?.value ?? '').trim(), STATUS_TEXT_MAX_LENGTH);
    const busy = clear ? false : Boolean(statusBusyInput?.checked);
    const rawExp = statusExpirationSelect?.value ?? 'never';
    const preset: StatusExpirationPreset = (STATUS_EXPIRATION_PRESETS as readonly string[]).includes(rawExp)
      ? (rawExp as StatusExpirationPreset)
      : 'never';
    const expiresAt = clear ? null : computeStatusExpiration(preset);
    const rawVis = statusVisibilitySelect?.value ?? 'everyone';
    const visibility: StatusVisibility = (STATUS_VISIBILITIES as readonly string[]).includes(rawVis)
      ? (rawVis as StatusVisibility)
      : 'everyone';

    const ok = await persistProfilePatch({
      status_emoji: emoji,
      status_text: text,
      status_busy: busy,
      status_expires_at: expiresAt,
      status_visibility: visibility,
    });

    pendingStatusSave = false;
    if (statusSaveBtn) {
      statusSaveBtn.disabled = false;
      statusSaveBtn.textContent = messages.statusSaveLabel;
    }
    if (statusClearBtn) statusClearBtn.disabled = false;

    if (!ok) {
      if (statusError) {
        statusError.textContent = messages.statusError;
        statusError.hidden = false;
      }
      return;
    }

    currentProfile.status_emoji = emoji;
    currentProfile.status_text = text;
    currentProfile.status_busy = busy;
    currentProfile.status_expires_at = expiresAt;
    currentProfile.status_visibility = visibility;
    renderStatusTrigger();
    closeStatusModal(true);
    announce(clear ? messages.statusCleared : messages.statusSaved);
  };

  statusSaveBtn?.addEventListener('click', () => void saveOrClearStatus(false));
  statusClearBtn?.addEventListener('click', () => void saveOrClearStatus(true));

  // ---------- Disclosure, Focus Trap & Escape Handling ----------
  toggle.addEventListener('click', () => setDrawerOpen(!isDrawerOpen(), true));
  drawerClose?.addEventListener('click', () => setDrawerOpen(false, true));
  drawerBackdrop?.addEventListener('click', () => setDrawerOpen(false, true));

  document.addEventListener(DISCLOSURE_EVENT, (event) => {
    if (event instanceof CustomEvent && event.detail !== NAME && isDrawerOpen()) {
      setDrawerOpen(false, false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (isStatusModalOpen() && statusModal) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeStatusModal(true);
        return;
      }
      if (event.key === 'Tab') {
        const items = Array.from(statusModal.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (el) => !el.closest('[hidden]') && el.offsetParent !== null,
        );
        if (items.length === 0) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (isDrawerOpen()) {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (drawer.dataset.drawerView && drawer.dataset.drawerView !== 'main') {
          const from = drawer.dataset.drawerView;
          setDrawerView('main', false);
          (root.querySelector<HTMLButtonElement>(`[data-drawer-open-view="${from}"]`) ?? drawerClose)?.focus();
        } else {
          setDrawerOpen(false, true);
        }
        return;
      }
      if (event.key === 'Tab') {
        const items = Array.from(drawer.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (el) => !el.closest('[hidden]') && el.offsetParent !== null,
        );
        if (items.length === 0) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
  });

  window.addEventListener('pagehide', () => {
    document.body.classList.remove('is-scroll-locked');
  });

  // ---------- Profile Update Broadcast from Account Page ----------
  document.addEventListener('pm:profile-updated', (event) => {
    if (!(event instanceof CustomEvent)) return;
    const detail = event.detail as { avatarUrl?: string; nickname?: string; displayName?: string } | undefined;
    if (!detail) return;
    if (typeof detail.nickname === 'string' && detail.nickname) currentNickname = detail.nickname;
    if (typeof detail.displayName === 'string') currentProfile.display_name = detail.displayName;
    if (typeof detail.avatarUrl === 'string') currentProfile.avatar_url = detail.avatarUrl;
    renderIdentity();
  });

  // ---------- Supabase Session & Profile Sync ----------
  const loadClient = async (): Promise<SupabaseClient | undefined> => {
    if (client) return client;
    const { getSupabase } = await import('../lib/supabase');
    client = getSupabase();
    if (client && !subscribed) {
      subscribed = true;
      client.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user ?? null;
        if (!currentUser) {
          currentNickname = '';
          currentProfile = { ...EMPTY_USER_PROFILE, interests: [] };
          setDrawerOpen(false, false);
          setState('guest');
          renderIdentity();
        } else {
          setState('user');
          renderIdentity();
        }
      });
    }
    return client;
  };

  const urlHasAuth = () => {
    const combined = window.location.hash + window.location.search;
    if (/(?:^|[#&?])type=signup(?:&|$)/.test(combined)) return false;
    return /(?:^|[#&?])(access_token|refresh_token|code|error_description)=/.test(combined);
  };

  const loadAccountDetails = async (supabase: SupabaseClient, user: User) => {
    const [nickRes, profileRes] = await Promise.all([
      supabase.from('nicknames').select('user_id, nickname').eq('user_id', user.id).maybeSingle(),
      supabase
        .from('profiles')
        .select(
          'display_name, role_title, avatar_url, preferred_theme, preferred_contrast, preferred_tab_size, reduced_motion, status_emoji, status_text, status_busy, status_expires_at, status_visibility',
        )
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);

    currentNickname = typeof nickRes.data?.nickname === 'string' ? nickRes.data.nickname : '';
    if (profileRes.data) {
      const clean = sanitizeProfileRow(profileRes.data);
      currentProfile = { ...currentProfile, ...clean };

      // Sync stored account visual preferences into this browser when set on the profile
      const snap = getAppearanceSnapshot();
      if (clean.preferred_theme && clean.preferred_theme !== snap.themeChoice) {
        setThemePreference(clean.preferred_theme);
      }
      if (clean.preferred_contrast !== 'normal' && clean.preferred_contrast !== snap.contrast) {
        setContrastPreference(clean.preferred_contrast);
      }
      if (clean.preferred_tab_size !== 4 && clean.preferred_tab_size !== snap.tabSize) {
        setTabSizePreference(clean.preferred_tab_size);
      }
      if (clean.reduced_motion && !snap.reducedMotion) {
        setReducedMotionPreference(true);
      }
    }
    renderIdentity();

    if (!messages.chooseNicknamePath) return;
    const here = window.location.pathname.endsWith('/') ? window.location.pathname : `${window.location.pathname}/`;
    if (nicknameExempt.includes(here)) return;
    if (nickRes.error || nickRes.data) return;
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.replace(`${messages.chooseNicknamePath}?next=${encodeURIComponent(next)}`);
  };

  const returningToAccount = (failedReturn || urlHasAuth()) && location.pathname === root.dataset.homePath;
  const sync = async () => {
    if (!supabaseConfig || (!hasStoredSession() && !urlHasAuth())) {
      currentUser = null;
      setState('guest');
      return;
    }
    try {
      const supabase = await loadClient();
      if (!supabase) {
        currentUser = null;
        setState('guest');
        return;
      }
      const { data } = await supabase.auth.getSession();
      currentUser = data.session?.user ?? null;
      if (!currentUser) {
        setState('guest');
        return;
      }
      if (returningToAccount && root.dataset.accountPath) {
        try {
          const pending = sessionStorage.getItem('pm-link-provider');
          const elapsed = Date.now() - Number(sessionStorage.getItem('pm-link-start'));
          sessionStorage.removeItem('pm-link-start');
          sessionStorage.removeItem('pm-link-provider');
          if (elapsed >= 0 && elapsed < 600_000 && (pending === 'google' || pending === 'github')) {
            sessionStorage.setItem('pm-link-result', failedReturn ? 'failed' : pending);
            location.replace(root.dataset.accountPath + '#account-connections');
            return;
          }
        } catch { /* Storage unavailable. Keep the usual sign-in destination. */ }
      }
      setState('user');
      renderIdentity();
      await loadAccountDetails(supabase, currentUser);
    } catch {
      currentUser = null;
      setState('guest');
    }
  };

  window.addEventListener('storage', (event) => {
    if (event.key === AUTH_STORAGE_KEY || event.key === null) void sync();
  });

  // ---------- Sign Out & Switch Account ----------
  const performSignOut = async (redirectToLogin: boolean) => {
    if (pendingAuthAction) return;
    pendingAuthAction = true;
    logoutBtn.setAttribute('aria-disabled', 'true');
    switchBtn?.setAttribute('aria-disabled', 'true');
    announce(messages.loggingOut);

    try {
      const supabase = await loadClient();
      if (supabase) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      }
      clearStoredSession();
      const stillSignedIn = supabase ? (await supabase.auth.getSession()).data.session !== null : false;
      if (stillSignedIn) {
        announce(messages.logoutFailed);
      } else {
        currentUser = null;
        currentNickname = '';
        currentProfile = { ...EMPTY_USER_PROFILE, interests: [] };
        setDrawerOpen(false, false);
        setState('guest');
        renderIdentity();
        if (redirectToLogin) {
          window.location.assign(messages.loginPath);
          return;
        }
        announce(messages.loggedOut);
        loginLink?.focus();
      }
    } catch {
      announce(hasStoredSession() ? messages.logoutFailed : messages.loggedOut);
      if (!hasStoredSession()) {
        currentUser = null;
        setDrawerOpen(false, false);
        setState('guest');
        if (redirectToLogin) {
          window.location.assign(messages.loginPath);
          return;
        }
      }
    } finally {
      pendingAuthAction = false;
      logoutBtn.removeAttribute('aria-disabled');
      switchBtn?.removeAttribute('aria-disabled');
    }
  };

  logoutBtn.addEventListener('click', () => void performSignOut(false));
  switchBtn?.addEventListener('click', () => void performSignOut(true));

  void sync();
}
