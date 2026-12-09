/**
 * Single source of truth for the GenerateCustomQR brand mark (B1.B Unified Leaf-Triad)
 * and pixel-snapped 16x16 favicon geometry.
 *
 * Uses pure fill-rule="evenodd" SVG paths with zero <mask> or <clipPath> IDs
 * so inline Astro/React instances never experience DOM ID collisions.
 */

export const BRAND_NAME = "GenerateCustomQR";

export const BRAND_COLORS = {
  ink: "#18181b",
  inkDark: "#fafafa",
  accent: "#2563eb",
  accentDark: "#3b82f6",
  muted: "#71717a",
} as const;

export const BRAND_MARK_VIEWBOX = "0 0 100 100";

function rrectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number]
): string {
  const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r];
  return [
    `M ${x + tl} ${y}`,
    `H ${x + w - tr}`,
    tr ? `A ${tr} ${tr} 0 0 1 ${x + w} ${y + tr}` : "",
    `V ${y + h - br}`,
    br ? `A ${br} ${br} 0 0 1 ${x + w - br} ${y + h}` : "",
    `H ${x + bl}`,
    bl ? `A ${bl} ${bl} 0 0 1 ${x} ${y + h - bl}` : "",
    `V ${y + tl}`,
    tl ? `A ${tl} ${tl} 0 0 1 ${x + tl} ${y}` : "",
    "Z",
  ]
    .filter(Boolean)
    .join(" ");
}

/** B1.B Unified Leaf-Triad geometry on a 100x100 viewBox */
export const BRAND_MARK_PATHS = {
  /** Top-Left inward-focus finder eye (40x40, 13px wall, sharp BR inward corner) */
  eyeTopLeft: `${rrectPath(8, 8, 40, 40, [13, 13, 3.5, 13])} ${rrectPath(21, 21, 14, 14, [4.5, 4.5, 1.5, 4.5])}`,
  /** Top-Right inward-focus finder eye (40x40, 13px wall, sharp BL inward corner) */
  eyeTopRight: `${rrectPath(52, 8, 40, 40, [13, 13, 13, 3.5])} ${rrectPath(65, 21, 14, 14, [4.5, 4.5, 4.5, 1.5])}`,
  /** Bottom-Left inward-focus finder eye (40x40, 13px wall, sharp TR inward corner) */
  eyeBottomLeft: `${rrectPath(8, 52, 40, 40, [13, 3.5, 13, 13])} ${rrectPath(21, 65, 14, 14, [4.5, 1.5, 4.5, 4.5])}`,
  /** Bottom-Right lead module (19x19, sharp TL inward focus) */
  brLead: rrectPath(52, 52, 19, 19, [3.5, 6.5, 6.5, 6.5]),
  /** Bottom-Right secondary accent leaf module (17x17, Studio Cobalt) */
  brAccent: rrectPath(52, 75, 17, 17, [6, 3.5, 6, 6]),
  /** Bottom-Right outer corner anchor (18x18, rx=12 outer BR) */
  brCorner: rrectPath(74, 74, 18, 18, [4, 6.5, 12, 6.5]),
} as const;

/** Pixel-snapped 16x16 favicon geometry (full 2px center gutters to prevent fusion) */
export const BRAND_FAVICON_16_VIEWBOX = "0 0 16 16";

export const BRAND_FAVICON_16_PATHS = {
  eyeTopLeft: `${rrectPath(1, 1, 6, 6, [2, 2, 0.5, 2])} M 3 3 V 5 H 5 V 3 Z`,
  eyeTopRight: `${rrectPath(9, 1, 6, 6, [2, 2, 2, 0.5])} M 11 3 V 5 H 13 V 3 Z`,
  eyeBottomLeft: `${rrectPath(1, 9, 6, 6, [2, 0.5, 2, 2])} M 3 11 V 13 H 5 V 11 Z`,
  brLead: rrectPath(9, 9, 3, 3, [0.5, 0.9, 0.9, 0.9]),
  brAccent: rrectPath(9, 13, 2, 2, [0.5, 0.3, 0.5, 0.5]),
  brCorner: rrectPath(13, 13, 2, 2, [0.4, 0.6, 1.0, 0.6]),
} as const;

export function buildBrandMarkSvgString(options?: {
  size?: number;
  inkColor?: string;
  accentColor?: string;
}): string {
  const size = options?.size ?? 100;
  const ink = options?.inkColor ?? BRAND_COLORS.ink;
  const accent = options?.accentColor ?? BRAND_COLORS.accent;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BRAND_MARK_VIEWBOX}" width="${size}" height="${size}">`,
    `  <path fill="${ink}" fill-rule="evenodd" d="${BRAND_MARK_PATHS.eyeTopLeft}"/>`,
    `  <path fill="${ink}" fill-rule="evenodd" d="${BRAND_MARK_PATHS.eyeTopRight}"/>`,
    `  <path fill="${ink}" fill-rule="evenodd" d="${BRAND_MARK_PATHS.eyeBottomLeft}"/>`,
    `  <path fill="${ink}" d="${BRAND_MARK_PATHS.brLead}"/>`,
    `  <path fill="${accent}" d="${BRAND_MARK_PATHS.brAccent}"/>`,
    `  <path fill="${ink}" d="${BRAND_MARK_PATHS.brCorner}"/>`,
    `</svg>`,
  ].join("\n");
}
