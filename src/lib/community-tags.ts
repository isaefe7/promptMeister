/**
 * Community tags: the fixed list seeded in supabase/migrations/20261208090000_community_registry.sql
 * (public.community_tags). A test checks both lists match; add a tag in both places.
 */
export interface CommunityTag {
  slug: string;
  tr: string;
  en: string;
}

export const MAX_TAGS = 3;

export const COMMUNITY_TAGS: readonly CommunityTag[] = [
  { slug: 'yazi', tr: 'Yazı', en: 'Writing' },
  { slug: 'e-posta', tr: 'E-posta', en: 'Email' },
  { slug: 'ozet', tr: 'Özet', en: 'Summary' },
  { slug: 'ceviri', tr: 'Çeviri', en: 'Translation' },
  { slug: 'kod', tr: 'Kod', en: 'Code' },
  { slug: 'veri', tr: 'Veri ve analiz', en: 'Data and analysis' },
  { slug: 'egitim', tr: 'Eğitim', en: 'Education' },
  { slug: 'pazarlama', tr: 'Pazarlama', en: 'Marketing' },
  { slug: 'sosyal-medya', tr: 'Sosyal medya', en: 'Social media' },
  { slug: 'is', tr: 'İş ve kariyer', en: 'Business and career' },
  { slug: 'arastirma', tr: 'Araştırma', en: 'Research' },
  { slug: 'yaratici', tr: 'Yaratıcı', en: 'Creative' },
  { slug: 'rol-yapma', tr: 'Rol yapma', en: 'Role-play' },
  { slug: 'verimlilik', tr: 'Verimlilik', en: 'Productivity' },
  { slug: 'diger', tr: 'Diğer', en: 'Other' },
];

const KNOWN = new Set(COMMUNITY_TAGS.map((t) => t.slug));

/** Known tags only, without repeats, at most MAX_TAGS. */
export const cleanTags = (raw: unknown): string[] =>
  Array.isArray(raw) ? [...new Set(raw.filter((t): t is string => typeof t === 'string' && KNOWN.has(t)))].slice(0, MAX_TAGS) : [];

export const tagName = (slug: string, locale: 'tr' | 'en'): string => COMMUNITY_TAGS.find((t) => t.slug === slug)?.[locale] ?? slug;

/** "@author/slug", the address the CLI, MCP server and extension use. */
export const communityAddress = (author: string, slug: string): string => `@${author}/${slug}`;
