/**
 * Theme, contrast, tab-size, and reduced-motion preferences.
 * Stored choices live in localStorage under `pm-theme`, `pm-contrast`, `pm-tab-size`, and `pm-motion`;
 * BaseLayout's inline head script applies them before the first paint (keep keys in sync there).
 * Signed-in accounts also sync these preferences with `public.profiles`.
 */
export const THEME_KEY = 'pm-theme';
export const CONTRAST_KEY = 'pm-contrast';
export const TAB_SIZE_KEY = 'pm-tab-size';
export const MOTION_KEY = 'pm-motion';

export type Theme = 'light' | 'dark';
export type ContrastMode = 'normal' | 'more' | 'dark' | 'light';
export type TabSize = 2 | 4 | 8;

export interface AppearanceSnapshot {
  themeChoice: 'system' | Theme;
  currentTheme: Theme;
  contrast: ContrastMode;
  tabSize: TabSize;
  reducedMotion: boolean;
}

export function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function storedTheme(): Theme | undefined {
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : undefined;
  } catch {
    return undefined;
  }
}

export function storedContrast(): ContrastMode {
  try {
    const value = window.localStorage.getItem(CONTRAST_KEY);
    return value === 'more' || value === 'dark' || value === 'light' ? value : 'normal';
  } catch {
    return 'normal';
  }
}

export function storedTabSize(): TabSize {
  try {
    const raw = Number(window.localStorage.getItem(TAB_SIZE_KEY));
    return raw === 2 || raw === 8 ? raw : 4;
  } catch {
    return 4;
  }
}

export function storedReducedMotion(): boolean {
  try {
    return window.localStorage.getItem(MOTION_KEY) === 'reduce';
  } catch {
    return false;
  }
}

export function getAppearanceSnapshot(): AppearanceSnapshot {
  const explicit = storedTheme();
  const contrast = storedContrast();
  const currentTheme: Theme =
    contrast === 'dark' ? 'dark' : contrast === 'light' ? 'light' : (explicit ?? systemTheme());
  return {
    themeChoice: explicit ?? 'system',
    currentTheme,
    contrast,
    tabSize: storedTabSize(),
    reducedMotion: storedReducedMotion(),
  };
}

function notifyAppearance() {
  document.dispatchEvent(new CustomEvent<AppearanceSnapshot>('pm:appearance-change', { detail: getAppearanceSnapshot() }));
}

export function applyTheme(theme: Theme | undefined): Theme {
  const root = document.documentElement;
  const previous = root.dataset.currentTheme;
  const contrast = storedContrast();

  if (theme) root.dataset.theme = theme;
  else delete root.dataset.theme;

  if (contrast !== 'normal') root.dataset.contrast = contrast;
  else delete root.dataset.contrast;

  const current: Theme =
    contrast === 'dark' ? 'dark' : contrast === 'light' ? 'light' : (theme ?? systemTheme());
  root.dataset.currentTheme = current;

  if (previous !== current) {
    document.dispatchEvent(new CustomEvent<Theme>('pm:theme-change', { detail: current }));
  }
  return current;
}

function syncThemeToggleLabels(current: Theme) {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-label', (current === 'dark' ? b.dataset.labelLight : b.dataset.labelDark) ?? '');
  });
}

export function setThemePreference(choice: 'system' | Theme): Theme {
  const explicit: Theme | undefined = choice === 'system' ? undefined : choice;
  try {
    if (explicit) window.localStorage.setItem(THEME_KEY, explicit);
    else window.localStorage.removeItem(THEME_KEY);

    // If a directional high-contrast mode was active, align it with an explicit opposite theme choice.
    const currentContrast = storedContrast();
    if (explicit === 'light' && currentContrast === 'dark') {
      window.localStorage.setItem(CONTRAST_KEY, 'light');
    } else if (explicit === 'dark' && currentContrast === 'light') {
      window.localStorage.setItem(CONTRAST_KEY, 'dark');
    }
  } catch {}
  const current = applyTheme(explicit);
  syncThemeToggleLabels(current);
  notifyAppearance();
  return current;
}

export function setContrastPreference(mode: ContrastMode): Theme {
  try {
    if (mode === 'normal') window.localStorage.removeItem(CONTRAST_KEY);
    else window.localStorage.setItem(CONTRAST_KEY, mode);
  } catch {}
  const current = applyTheme(storedTheme());
  syncThemeToggleLabels(current);
  notifyAppearance();
  return current;
}

export function setTabSizePreference(size: TabSize): void {
  const root = document.documentElement;
  try {
    if (size === 4) window.localStorage.removeItem(TAB_SIZE_KEY);
    else window.localStorage.setItem(TAB_SIZE_KEY, String(size));
  } catch {}
  if (size === 4) delete root.dataset.tabSize;
  else root.dataset.tabSize = String(size);
  notifyAppearance();
}

export function setReducedMotionPreference(reduce: boolean): void {
  const root = document.documentElement;
  try {
    if (reduce) window.localStorage.setItem(MOTION_KEY, 'reduce');
    else window.localStorage.removeItem(MOTION_KEY);
  } catch {}
  if (reduce) root.dataset.motion = 'reduce';
  else delete root.dataset.motion;
  notifyAppearance();
}

export function initThemeToggle() {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  syncThemeToggleLabels(applyTheme(storedTheme()));

  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      const next: Theme = document.documentElement.dataset.currentTheme === 'dark' ? 'light' : 'dark';
      const choice = next === systemTheme() ? undefined : next;
      try {
        if (choice) window.localStorage.setItem(THEME_KEY, choice);
        else window.localStorage.removeItem(THEME_KEY);
      } catch {}
      syncThemeToggleLabels(applyTheme(choice));
      notifyAppearance();
    }),
  );

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!storedTheme()) {
      syncThemeToggleLabels(applyTheme(undefined));
      notifyAppearance();
    }
  });
}
