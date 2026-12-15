/**
 * Pure TypeScript self-hosted Studio font manifest (zero DOM/React imports).
 * Shared across main-thread font loader, halftone monogram rasterizer, and Web Worker export.
 */

export interface StudioFontSpec {
  family: string;
  file: string;
  path: string;
}

const FONT_ENTRIES: ReadonlyArray<{ family: string; file: string }> = [
  { family: 'Outfit', file: 'Outfit-Bold.ttf' },
  { family: 'Playfair Display', file: 'PlayfairDisplay-Bold.ttf' },
  { family: 'Courier Prime', file: 'CourierPrime-Bold.ttf' },
  { family: 'Montserrat', file: 'Montserrat-Bold.ttf' },
  { family: 'Roboto', file: 'Roboto-Bold.ttf' },
  { family: 'Lora', file: 'Lora-Bold.ttf' },
  { family: 'Poppins', file: 'Poppins-Bold.ttf' },
  { family: 'Space Grotesk', file: 'SpaceGrotesk-Bold.ttf' },
  { family: 'Cinzel', file: 'Cinzel-Bold.ttf' },
  { family: 'Dancing Script', file: 'DancingScript-Bold.ttf' },
  { family: 'Fira Code', file: 'FiraCode-Bold.ttf' },
  { family: 'Oswald', file: 'Oswald-Bold.ttf' },
];

export const STUDIO_FONT_SPECS: Record<string, StudioFontSpec> = Object.fromEntries(
  FONT_ENTRIES.map(({ family, file }) => [
    family.toLowerCase(),
    {
      family,
      file,
      path: `/fonts/studio/${file}`,
    },
  ])
);

export const STUDIO_FONT_CSS_URL = '/fonts/studio/studio-fonts.css';

/**
 * Resolves a UI font label (e.g. "Outfit (Modern)") or family name ("Outfit")
 * to its self-hosted StudioFontSpec, falling back to Outfit if unknown.
 */
export function resolveStudioFontSpec(fontName?: string): StudioFontSpec {
  const cleanName = (fontName || 'Outfit').replace(/\s*\(.*?\)/, '').trim();
  const key = cleanName.toLowerCase();
  if (STUDIO_FONT_SPECS[key]) {
    return STUDIO_FONT_SPECS[key];
  }
  return {
    family: cleanName || 'Outfit',
    file: 'Outfit-Bold.ttf',
    path: '/fonts/studio/Outfit-Bold.ttf',
  };
}
