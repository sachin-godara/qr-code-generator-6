export type ClientDictionary = Record<string, any>;

/**
 * Slice only Studio-relevant keys (`nav`, `studio`, `errors`) for client generator islands.
 */
export function pickStudioDict(full: Record<string, any>): ClientDictionary {
  return {
    nav: full.nav,
    studio: full.studio,
    errors: full.errors,
  };
}

/**
 * Slice only Scanner-relevant keys (`nav`, `scanner`) for client scanner islands.
 */
export function pickScannerDict(full: Record<string, any>): ClientDictionary {
  return {
    nav: full.nav,
    scanner: full.scanner,
  };
}

