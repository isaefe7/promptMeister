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
  sun: ['M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', 'M12 2v2', 'M12 20v2', 'M4.9 4.9l1.4 1.4', 'M17.7 17.7l1.4 1.4', 'M2 12h2', 'M20 12h2', 'M4.9 19.1l1.4-1.4', 'M17.7 6.3l1.4-1.4'],
  moon: ['M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z'],
  panel: ['M3 4h18v16H3z', 'M9 4v16'],
  camera: ['M4 7h3l2-2h6l2 2h3v12H4z', 'M12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICON_PATHS;
