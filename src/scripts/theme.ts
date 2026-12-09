/**
 * Theme switch (src/components/layout/ThemeToggle.astro). The stored choice lives in localStorage under THEME_KEY;
 * BaseLayout's inline head script applies it before the first paint (keep the key in sync there).
 * <html data-theme> holds an explicit choice; <html data-current-theme> always holds the theme in effect,
 * so styles and the button can follow the operating system too.
 */
export const THEME_KEY = 'pm-theme';
export type Theme = 'light' | 'dark';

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

export function applyTheme(theme: Theme | undefined): Theme {
  const root = document.documentElement;
  const previous = root.dataset.currentTheme;
  if (theme) root.dataset.theme = theme;
  else delete root.dataset.theme;
  const current = theme ?? systemTheme();
  root.dataset.currentTheme = current;
  if (previous !== current) {
    document.dispatchEvent(new CustomEvent<Theme>('pm:theme-change', { detail: current }));
  }
  return current;
}

export function setThemePreference(choice: 'system' | Theme): Theme {
  const explicit: Theme | undefined = choice === 'system' ? undefined : choice;
  try {
    if (explicit) window.localStorage.setItem(THEME_KEY, explicit);
    else window.localStorage.removeItem(THEME_KEY);
  } catch {}
  const current = applyTheme(explicit);
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-label', (current === 'dark' ? b.dataset.labelLight : b.dataset.labelDark) ?? '');
  });
  return current;
}

export function initThemeToggle() {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  const label = (current: Theme) =>
    buttons.forEach((b) => b.setAttribute('aria-label', (current === 'dark' ? b.dataset.labelLight : b.dataset.labelDark) ?? ''));
  label(applyTheme(storedTheme()));

  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      const next: Theme = document.documentElement.dataset.currentTheme === 'dark' ? 'light' : 'dark';
      // Choosing the theme the system already uses removes the stored choice, so the site follows the system again.
      const choice = next === systemTheme() ? undefined : next;
      try {
        if (choice) window.localStorage.setItem(THEME_KEY, choice);
        else window.localStorage.removeItem(THEME_KEY);
      } catch {
        // storage blocked: the switch still works for this page
      }
      label(applyTheme(choice));
    }),
  );

  // Follow system changes while no explicit choice is stored.
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!storedTheme()) label(applyTheme(undefined));
  });
}
