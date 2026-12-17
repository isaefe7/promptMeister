import type { Locale } from '../i18n/config';
import tr from '../i18n/tr/guides';
import en from '../i18n/en/guides';

export const guides = {tr,en};
export const ids = ['study','exam','research','report','build','handover'] as const;
export const guideRoutes = ['start','workflows','upm'] as const;
export type GuideRoute = typeof guideRoutes[number];

export function catalog(locale:Locale) {
  return ids.map((id,i)=>({ id, ...guides[locale].items[i]! }));
}
