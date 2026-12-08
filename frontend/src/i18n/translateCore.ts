/**
 * Pure translation dictionary key lookup without importing locale JSON bundles.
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
  if (params) {
    Object.entries(params).forEach(([paramKey, paramValue]) => {
      result = result.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramValue));
    });
  }

  return result;
}

