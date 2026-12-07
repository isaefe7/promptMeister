/**
 * schema.org objects for JSON-LD (rendered by src/components/layout/HeadMeta.astro).
 * Only facts the site already states: no ratings, counts or claims that are not real (CLAUDE.md).
 */
import { getDictionary, htmlLang, locales, pathTo, type Locale } from '../i18n';
import type { LessonEntry } from './lessons';
import type { PromptEntry } from './prompts';

type Thing = Record<string, unknown>;

const orgId = (siteUrl: URL) => new URL('#organization', siteUrl).href;
const websiteId = (siteUrl: URL) => new URL('#website', siteUrl).href;

/** Publisher and site, for the home pages. */
export function siteGraph({
  siteUrl,
  locale,
  logoUrl,
}: {
  siteUrl: URL;
  locale: Locale;
  logoUrl?: string | undefined;
}): Thing[] {
  const t = getDictionary(locale);
  return [
    {
      '@type': 'Organization',
      '@id': orgId(siteUrl),
      name: t.common.site.name,
      url: new URL('/', siteUrl).href,
      email: t.common.site.email,
      ...(logoUrl ? { logo: logoUrl } : {}),
    },
    {
      '@type': 'WebSite',
      '@id': websiteId(siteUrl),
      name: t.common.site.name,
      description: t.common.site.description,
      url: new URL('/', siteUrl).href,
      inLanguage: locales.map((code) => htmlLang[code]),
      publisher: { '@id': orgId(siteUrl) },
    },
  ];
}

/** A prompt page: the prompt as a learning resource, and its breadcrumb trail. */
export function promptGraph({
  entry,
  locale,
  siteUrl,
  pageUrl,
}: {
  entry: PromptEntry;
  locale: Locale;
  siteUrl: URL;
  pageUrl: string;
}): Thing[] {
  const t = getDictionary(locale);
  const data = entry.data;
  const libraryUrl = new URL(pathTo('library', locale), siteUrl).href;
  return [
    {
      '@type': 'LearningResource',
      '@id': `${pageUrl}#prompt`,
      name: data.title,
      description: data.description ?? data.summary,
      url: pageUrl,
      inLanguage: htmlLang[locale],
      dateModified: data.updated.toISOString().slice(0, 10),
      learningResourceType: 'prompt',
      educationalLevel: t.common.taxonomy.levels[data.level].label,
      teaches: data.techniques.map((id) => t.common.taxonomy.techniques[id].label),
      about: t.common.taxonomy.useCases[data.useCase].label,
      isPartOf: { '@id': websiteId(siteUrl) },
      publisher: { '@id': orgId(siteUrl) },
    },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: t.common.nav.library,
            item: libraryUrl,
          },
          { '@type': 'ListItem', position: 2, name: data.title, item: pageUrl },
        ],
      },
    ];
  }

/** A lesson package page: the package as a learning resource, and its breadcrumb trail. */
export function lessonGraph({
  entry,
  locale,
  siteUrl,
  pageUrl,
}: {
  entry: LessonEntry;
  locale: Locale;
  siteUrl: URL;
  pageUrl: string;
}): Thing[] {
  const t = getDictionary(locale);
  const data = entry.data;
  const learnUrl = new URL(pathTo('learn', locale), siteUrl).href;
  return [
    {
      '@type': 'LearningResource',
      '@id': `${pageUrl}#lesson`,
      name: data.title,
      description: data.description ?? data.summary,
      url: pageUrl,
      inLanguage: htmlLang[locale],
      dateModified: data.updated.toISOString().slice(0, 10),
      learningResourceType: 'lesson',
      educationalLevel: t.common.taxonomy.levels[data.level].label,
      teaches: data.techniques.map((id) => t.common.taxonomy.techniques[id].label),
      isPartOf: { '@id': websiteId(siteUrl) },
      publisher: { '@id': orgId(siteUrl) },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: t.learn.title,
          item: learnUrl,
        },
        { '@type': 'ListItem', position: 2, name: data.title, item: pageUrl },
      ],
    },
  ];
}
