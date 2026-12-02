/**
 * Simple line icons on a 24×24 grid. Square caps and mitred joins echo the sharp
 * geometry of the brand. These are interface icons, not the logo.
 */
export const ICON_PATHS = {
  copy: ['M9 9h11v11H9z', 'M15 5V4H4v11h1'],
  check: ['M4 12.5l5 5L20 6.5'],
  menu: ['M3 6h18', 'M3 12h18', 'M3 18h18'],
  close: ['M5 5l14 14', 'M19 5L5 19'],
  search: ['M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z', 'M15.5 15.5L21 21'],
  mail: ['M3 5h18v14H3z', 'M3 6l9 7l9-7'],
  'arrow-right': ['M4 12h15', 'M13 6l6 6l-6 6'],
  external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v6H4V6h6'],
  info: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 11v6', 'M12 7.5v.5'],
  alert: ['M12 3l10 18H2z', 'M12 10v5', 'M12 17.5v.5'],
  reset: ['M4 4v6h6', 'M5.6 15a7.5 7.5 0 1 0 1.8-7.7L4 10'],
  user: ['M12 3.5a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', 'M4.5 21v-1.5a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5V21'],
  'chevron-down': ['M6 9l6 6l6-6'],
  logout: ['M10 4H4v16h6', 'M9 12h11', 'M16 8l4 4l-4 4'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICON_PATHS;
