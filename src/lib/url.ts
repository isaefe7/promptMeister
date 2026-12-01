/** Prefixes a site-relative path with the configured base, so links work under a sub-path too. */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  const relative = path.startsWith('/') ? path.slice(1) : path;
  return `${prefix}${relative}`;
}
