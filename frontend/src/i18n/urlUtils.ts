import { defaultLocale, locales, localeConfig, isValidLocale, type Locale } from './config';
import { getRouteIdFromPath, getLocalizedSlug } from './routes';

/**
 * Extract locale from URL pathname.
 * E.g. /es/qr-code-scanner -> 'es'
 *      /qr-code-scanner    -> 'en'
 */
export function getLocaleFromUrl(url: URL | string): Locale {
  const pathname = typeof url === 'string' ? url : url.pathname;
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0 && isValidLocale(segments[0])) {
    return segments[0];
  }
  return defaultLocale;
}

/**
 * Strip locale prefix from path.
 * E.g. /es/how-to-use -> /how-to-use
 *      /how-to-use    -> /how-to-use
 */
export function getCleanPathname(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0 && isValidLocale(segments[0])) {
    segments.shift();
  }
  return `/${segments.join('/')}`;
}

/**
 * Generate localized URL for a target locale and clean path with canonical trailing slashes.
 */
export function getLocalizedUrl(targetLocale: Locale, pathname: string): string {
  if (!pathname || pathname === '/') {
    return targetLocale === defaultLocale ? '/' : `/${targetLocale}/`;
  }

  let hashPart = '';
  let queryPart = '';
  let cleanInput = pathname;

  if (cleanInput.includes('#')) {
    const hashIdx = cleanInput.indexOf('#');
    hashPart = cleanInput.substring(hashIdx);
    cleanInput = cleanInput.substring(0, hashIdx);
  }

  if (cleanInput.includes('?')) {
    const queryIdx = cleanInput.indexOf('?');
    queryPart = cleanInput.substring(queryIdx);
    cleanInput = cleanInput.substring(0, queryIdx);
  }

  const routeId = getRouteIdFromPath(cleanInput);
  if (routeId) {
    const targetSlug = getLocalizedSlug(routeId, targetLocale);
    const formattedPath = targetLocale === defaultLocale ? `/${targetSlug}/` : `/${targetLocale}/${targetSlug}/`;
    return `${formattedPath}${queryPart}${hashPart}`;
  }

  const cleanPath = getCleanPathname(cleanInput).replace(/^\/|\/$/g, '');
  let formattedPath = '';
  if (targetLocale === defaultLocale) {
    formattedPath = cleanPath ? `/${cleanPath}/` : '/';
  } else {
    formattedPath = cleanPath ? `/${targetLocale}/${cleanPath}/` : `/${targetLocale}/`;
  }

  return `${formattedPath}${queryPart}${hashPart}`;
}

/**
 * Return all alternate URLs for a given pathname for hreflang tag rendering.
 */
export function getAllLocaleUrls(pathname: string, siteUrl = 'https://generatecustomqr.com') {
  const cleanSite = siteUrl.replace(/\/$/, '');

  return locales.map((locale) => {
    const locPath = getLocalizedUrl(locale, pathname);
    return {
      locale,
      hreflang: localeConfig[locale].hreflang,
      url: `${cleanSite}${locPath}`,
    };
  });
}

