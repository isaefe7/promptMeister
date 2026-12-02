/**
 * State of the Prompt Kütüphanesi filters. It lives only in the URL query string
 * (no cookies or storage), so filtered views can be shared and bookmarked.
 */
import { DEFAULT_SEARCH_LOCALE, matchesQuery } from './search';

export type LibrarySort = 'level' | 'title';

export interface LibraryState {
  q: string;
  technique: string;
  useCase: string;
  level: string;
  sort: LibrarySort;
}

export interface LibraryOptions {
  techniques: readonly string[];
  useCases: readonly string[];
  levels: readonly string[];
}

/** A card as seen by the filter: values read from its data-* attributes. */
export interface LibraryItem {
  title: string;
  /** Already normalized with normalizeForSearch. */
  search: string;
  techniques: string[];
  useCase: string;
  level: string;
  /** Position in the server-rendered list (sorted by level, then title). */
  order: number;
}

export const DEFAULT_LIBRARY_STATE: LibraryState = {
  q: '',
  technique: '',
  useCase: '',
  level: '',
  sort: 'level',
};

export const QUERY_MAX_LENGTH = 100;

/**
 * Query parameter names (Turkish, since they are visible in the address bar).
 * They are the same in every locale, like the option values (taxonomy ids), so a
 * filtered link keeps working when the visitor switches language.
 */
export const PARAMS = {
  q: 'q',
  technique: 'teknik',
  useCase: 'alan',
  level: 'seviye',
  sort: 'sira',
} as const;

export function parseLibraryState(params: URLSearchParams, allowed: LibraryOptions): LibraryState {
  const pick = (key: string, values: readonly string[]): string => {
    const value = params.get(key);
    return value !== null && values.includes(value) ? value : '';
  };
  return {
    q: (params.get(PARAMS.q) ?? '').trim().slice(0, QUERY_MAX_LENGTH),
    technique: pick(PARAMS.technique, allowed.techniques),
    useCase: pick(PARAMS.useCase, allowed.useCases),
    level: pick(PARAMS.level, allowed.levels),
    sort: params.get(PARAMS.sort) === 'title' ? 'title' : 'level',
  };
}

export function serializeLibraryState(state: LibraryState): string {
  const params = new URLSearchParams();
  if (state.q) params.set(PARAMS.q, state.q);
  if (state.technique) params.set(PARAMS.technique, state.technique);
  if (state.useCase) params.set(PARAMS.useCase, state.useCase);
  if (state.level) params.set(PARAMS.level, state.level);
  if (state.sort !== DEFAULT_LIBRARY_STATE.sort) params.set(PARAMS.sort, state.sort);
  return params.toString();
}

export function isDefaultState(state: LibraryState): boolean {
  return serializeLibraryState(state) === '';
}

/**
 * Filters and sorts the cards. Pass a collator for the page locale (e.g. new Intl.Collator('en-GB'));
 * its locale also drives the case conversion of the search query.
 */
export function filterAndSort(
  items: LibraryItem[],
  state: LibraryState,
  collator: Intl.Collator = new Intl.Collator(DEFAULT_SEARCH_LOCALE),
): LibraryItem[] {
  const intlLocale = collator.resolvedOptions().locale;
  const matches = items.filter(
    (item) =>
      (!state.technique || item.techniques.includes(state.technique)) &&
      (!state.useCase || item.useCase === state.useCase) &&
      (!state.level || item.level === state.level) &&
      matchesQuery(item.search, state.q, intlLocale),
  );
  return state.sort === 'title'
    ? matches.sort((a, b) => collator.compare(a.title, b.title))
    : matches.sort((a, b) => a.order - b.order);
}

/** Fills {name} placeholders, e.g. formatCount('{shown}/{total}', { shown: 1, total: 2 }). */
export function formatCount(template: string, values: Record<string, number | string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder: string, key: string) =>
    key in values ? String(values[key]) : placeholder,
  );
}
