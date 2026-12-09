/**
 * Clean 24x24 line icons for the Studio + Workspace interface.
 * Rounded terminals and smooth geometry pair with Inter and SF Pro; these are UI icons, never the brand logo.
 */
export const ICON_PATHS = {
  copy: ['M9 9h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z', 'M15 5V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h0'],
  check: ['M4.5 12.5l4.8 4.8L19.5 6.8'],
  menu: ['M4 6.5h16', 'M4 12h16', 'M4 17.5h16'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  search: ['M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z', 'M15.5 15.5L20.5 20.5'],
  mail: ['M4 5.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z', 'M3.5 6.5l8.5 6.5l8.5-6.5'],
  'arrow-right': ['M4.5 12h14', 'M13 6.5l5.5 5.5l-5.5 5.5'],
  external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
  info: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 11v5.5', 'M12 7.5v.3'],
  alert: ['M12 3.5l9.5 16.5H2.5z', 'M12 10v4.5', 'M12 17.2v.3'],
  reset: ['M4 4.5v5.5h5.5', 'M5.6 15a7.5 7.5 0 1 0 1.8-7.7L4 10'],
  user: ['M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', 'M4.5 20.5v-1.2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v1.2'],
  'chevron-down': ['M6.5 9.5l5.5 5.5l5.5-5.5'],
  'chevron-right': ['M9.5 6.5l5.5 5.5l-5.5 5.5'],
  logout: ['M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5', 'M9.5 12h10.5', 'M16 8l4 4l-4 4'],
  sun: ['M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', 'M12 2.5v2', 'M12 19.5v2', 'M5.2 5.2l1.4 1.4', 'M17.4 17.4l1.4 1.4', 'M2.5 12h2', 'M19.5 12h2', 'M5.2 18.8l1.4-1.4', 'M17.4 6.6l1.4-1.4'],
  moon: ['M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z'],
  panel: ['M4 4.5h16a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1z', 'M9 4.5v15'],
  camera: ['M4.5 7h2.7l1.8-2h6l1.8 2h2.7a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z', 'M12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z'],
  trash: ['M4.5 7h15', 'M9.5 7V4.5h5V7', 'M6.5 7l.8 12a1 1 0 0 0 1 .9h7.4a1 1 0 0 0 1-.9L17.5 7'],
  layers: ['M12 3.5L3 8.5l9 5l9-5l-9-5z', 'M3 13l9 5l9-5', 'M3 17l9 4.5l9-4.5'],
  scissors: ['M6.5 5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z', 'M6.5 14a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z', 'M20 5L8.6 15.6', 'M14.5 12l5.5 7', 'M8.6 8.4L12 11.5'],
  sliders: ['M4 6h16', 'M4 12h16', 'M4 18h16', 'M9 4v4', 'M15 10v4', 'M10 16v4'],
  gauge: ['M4.5 16.5a8 8 0 1 1 15 0', 'M12 12.5l4-3.5', 'M12 16.5h.01'],
  bookmark: ['M6.5 4h11a1 1 0 0 1 1 1v15.5l-6.5-4l-6.5 4V5a1 1 0 0 1 1-1z'],
  plus: ['M12 5v14', 'M5 12h14'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICON_PATHS;
