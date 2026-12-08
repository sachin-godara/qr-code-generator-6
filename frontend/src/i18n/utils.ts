import { defaultLocale, type Locale } from './config';
import en from './locales/en.json';
import es from './locales/es.json';
import pt from './locales/pt.json';
import de from './locales/de.json';
import tr from './locales/tr.json';

import enSeo from './seo/en.json';
import esSeo from './seo/es.json';
import ptSeo from './seo/pt.json';
import deSeo from './seo/de.json';
import trSeo from './seo/tr.json';
import { translateFromDict } from './translateCore';

export {
  getLocaleFromUrl,
  getCleanPathname,
  getLocalizedUrl,
  getAllLocaleUrls,
} from './urlUtils';

export const dictionaries: Record<Locale, typeof en> = {
  en,
  es,
  pt,
  de,
  tr,
};

export const seoDictionaries: Record<Locale, typeof enSeo> = {
  en: enSeo,
  es: esSeo,
  pt: ptSeo,
  de: deSeo,
  tr: trSeo,
};

/**
 * Nested key lookup helper for typed or string keys.
 * E.g. t(locale, 'nav.generator') -> 'Generador'
 */
export function t(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>,
  fallback?: string
): string {
  const dict = dictionaries[locale] || dictionaries[defaultLocale];
  const fallbackDict = locale !== defaultLocale ? dictionaries[defaultLocale] : undefined;
  return translateFromDict(dict, key, params, fallback, fallbackDict);
}

/**
 * Get SEO metadata for a specific page and locale
 */
export function getPageSeo(locale: Locale, pageKey: keyof typeof enSeo) {
  const seoDict = seoDictionaries[locale] || seoDictionaries[defaultLocale];
  return (seoDict[pageKey] || seoDictionaries[defaultLocale][pageKey]) as any;
}
