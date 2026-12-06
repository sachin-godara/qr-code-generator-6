/**
 * silhouetteData.ts — Pure mathematical contour & slot specs for Silhouette Camouflage.
 * Backed by silhouetteManifest.json (synced 1:1 with backend/assets/silhouettes_manifest.json)
 * with zero React/DOM imports so Web Workers and Vitest run identically to Python backend.
 */

import rawManifest from './silhouetteManifest.json';

export type ContourCmd =
  | readonly ['M', number, number]
  | readonly ['L', number, number]
  | readonly ['C', number, number, number, number, number, number]
  | readonly ['Z'];

export type SilhouetteCategory = 'social' | 'food' | 'retail' | 'nature' | 'places' | 'badges';

export type AccentRole = 'accent' | 'accent_dark' | 'accent_light' | 'highlight' | 'card_bg';

export interface SilhouetteAccentSpec {
  type: 'rounded_rect' | 'ellipse' | 'circle' | 'line' | 'stroke_path' | 'fill_path';
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  r?: number;
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
  angle?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  cmds?: readonly ContourCmd[];
  fill_role?: AccentRole;
  outline_role?: AccentRole;
  stroke_role?: AccentRole;
  stroke_factor?: number;
  alpha?: number;
}

export interface SilhouetteSpec {
  category: SilhouetteCategory;
  aspectRatio: number;
  qrSlot: { cx: number; cy: number; sizeRatio: number };
  ctaAnchor: { topY: number; bottomY: number };
  defaultColor: string;
  strokeFactor: number;
  outlineByDefault: boolean;
  radialFade?: boolean;
  cellMotif?: string | null;
  contourPaths: readonly (readonly ContourCmd[])[];
  accents: readonly SilhouetteAccentSpec[];
}

export function createEllipseBezierCmds(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleDeg = 0
): ContourCmd[] {
  const k = 0.5522847498;
  const rad = (angleDeg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);

  const xform = (lx: number, ly: number): [number, number] => [
    Math.round((cx + lx * cosA - ly * sinA) * 1e5) / 1e5,
    Math.round((cy + lx * sinA + ly * cosA) * 1e5) / 1e5,
  ];

  const p0 = xform(0, -ry);
  const p1 = xform(rx, 0);
  const p2 = xform(0, ry);
  const p3 = xform(-rx, 0);

  const c0a = xform(rx * k, -ry);
  const c0b = xform(rx, -ry * k);
  const c1a = xform(rx, ry * k);
  const c1b = xform(rx * k, ry);
  const c2a = xform(-rx * k, ry);
  const c2b = xform(-rx, ry * k);
  const c3a = xform(-rx, -ry * k);
  const c3b = xform(-rx * k, -ry);

  return [
    ['M', p0[0], p0[1]],
    ['C', c0a[0], c0a[1], c0b[0], c0b[1], p1[0], p1[1]],
    ['C', c1a[0], c1a[1], c1b[0], c1b[1], p2[0], p2[1]],
    ['C', c2a[0], c2a[1], c2b[0], c2b[1], p3[0], p3[1]],
    ['C', c3a[0], c3a[1], c3b[0], c3b[1], p0[0], p0[1]],
    ['Z'],
  ];
}

function buildSpecsFromManifest(manifest: Record<string, any>): Record<string, SilhouetteSpec> {
  const specs: Record<string, SilhouetteSpec> = {};
  for (const [sid, raw] of Object.entries(manifest)) {
    specs[sid] = {
      category: (raw.category || 'badges') as SilhouetteCategory,
      aspectRatio: Number(raw.aspect_ratio ?? 1.0),
      qrSlot: {
        cx: Number(raw.qr_slot?.cx ?? 0.5),
        cy: Number(raw.qr_slot?.cy ?? 0.5),
        sizeRatio: Number(raw.qr_slot?.size_ratio ?? 0.45),
      },
      ctaAnchor: {
        topY: Number(raw.cta_anchor?.top_y ?? 0.04),
        bottomY: Number(raw.cta_anchor?.bottom_y ?? Number(raw.aspect_ratio ?? 1.0) - 0.04),
      },
      defaultColor: String(raw.default_color || '#2563eb'),
      strokeFactor: Number(raw.stroke_factor ?? 0.017),
      outlineByDefault: Boolean(raw.outline_by_default ?? true),
      radialFade: Boolean(raw.radial_fade ?? false),
      cellMotif: raw.cell_motif ?? null,
      contourPaths: (raw.contour_paths || []) as ContourCmd[][],
      accents: (raw.accents || []) as SilhouetteAccentSpec[],
    };
  }
  return specs;
}

export const SILHOUETTE_SPECS: Record<string, SilhouetteSpec> = buildSpecsFromManifest(
  rawManifest as Record<string, any>
);

/**
 * Deterministic spatial hash in [0, 1) invariant to canvas scale.
 */
export function silhouetteCellHash(dr: number, dc: number, seed = 1337): number {
  let x =
    (Math.imul(dr, 374761393) ^
      Math.imul(dc, 668265263) ^
      Math.imul(seed, 1442695041)) >>>
    0;
  x = Math.imul((x ^ (x >>> 13)) >>> 0, 1274126177) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return (x & 0xffffff) / 16777216;
}
