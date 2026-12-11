// Shared color math and canvas font-fitting utilities for frame renderers
export function getCanvasFont(fontName: string | undefined, size: number): string {
  if (!fontName) {
    return `bold ${size}px "Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  }
  const cleanName = fontName.replace(/\s*\(.*?\)/, '').trim();
  return `bold ${size}px "${cleanName}", "Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
}

/**
 * Fits font size dynamically to stay within maxWidth
 */
export function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  initialSize: number,
  fontName: string | undefined
): number {
  if (!text) return initialSize;
  const minFont = initialSize >= 12 ? 12 : Math.max(4, Math.floor(initialSize * 0.5));
  let size = initialSize;
  ctx.font = getCanvasFont(fontName, size);
  while (size > minFont && ctx.measureText(text).width > maxWidth) {
    size -= size > 12 ? 2 : 1;
    ctx.font = getCanvasFont(fontName, size);
  }
  return Math.max(minFont, size);
}

/**
 * Converts hex color string to [r, g, b]
 */
export function hexToRgb(hex: string): [number, number, number] {
  if (!hex || typeof hex !== 'string') return [0, 0, 0];
  let c = hex.replace('#', '').trim();
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  if (isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Converts hex to rgba string
 */
export function hexToRgbaStr(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Darkens or lightens a hex color
 */
export function shadeHex(hex: string, offset: number): string {
  const [r, g, b] = hexToRgb(hex);
  const r2 = Math.min(255, Math.max(0, r + offset));
  const g2 = Math.min(255, Math.max(0, g + offset));
  const b2 = Math.min(255, Math.max(0, b + offset));
  return `rgb(${r2}, ${g2}, ${b2})`;
}

/**
 * Mixes two hex colors with factor t in [0, 1] (0 = hexA, 1 = hexB)
 */
export function mixHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const b = Math.round(b1 + (b2 - b1) * k);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Relative perceived luminance in [0, 255]
 */
export function luminanceHex(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Ensures readable ink when drawing text on a known background color
 */
export function ensureReadableInkHex(textHex: string, bgHex: string, darkFallback = '#1e293b', lightFallback = '#ffffff'): string {
  const bgLum = luminanceHex(bgHex);
  const txtLum = luminanceHex(textHex);
  if (Math.abs(bgLum - txtLum) < 75) {
    return bgLum > 145 ? darkFallback : lightFallback;
  }
  return textHex;
}
