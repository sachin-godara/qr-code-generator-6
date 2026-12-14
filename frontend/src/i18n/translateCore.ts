import { STUDIO_METRIC_NUMBERS } from '../data/studioMetricNumbers';

/**
 * Pure translation dictionary key lookup without importing locale JSON bundles.
 * Automatically interpolates `{metricKey}` tokens from STUDIO_METRIC_NUMBERS unless overridden by `params`.
 */
export function translateFromDict(
  dict: Record<string, any> | undefined,
  key: string,
  params?: Record<string, string | number>,
  fallback?: string,
  fallbackDict?: Record<string, any>
): string {
  const keys = key.split('.');

  const lookup = (source: Record<string, any> | undefined): any => {
    let current: any = source;
    for (const k of keys) {
      if (current && typeof current === 'object' && k in current) {
        current = current[k];
      } else {
        return undefined;
      }
    }
    return current;
  };

  let current = lookup(dict);
  if (current === undefined && fallbackDict && fallbackDict !== dict) {
    current = lookup(fallbackDict);
  }

  if (typeof current !== 'string') {
    return fallback !== undefined ? fallback : key;
  }

  let result = current;
  const mergedParams: Record<string, string | number> = params
    ? { ...STUDIO_METRIC_NUMBERS, ...params }
    : STUDIO_METRIC_NUMBERS;

  if (result.includes('{')) {
    Object.entries(mergedParams).forEach(([paramKey, paramValue]) => {
      const token = `{${paramKey}}`;
      if (result.includes(token)) {
        result = result.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramValue));
      }
    });
  }

  return result;
}

