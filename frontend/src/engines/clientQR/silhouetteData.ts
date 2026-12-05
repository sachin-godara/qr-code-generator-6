/**
 * silhouetteData.ts — Pure mathematical contour & slot specs for Silhouette Camouflage.
 * Mirrors backend/engines/frames/silhouette.py 1:1 with zero React/DOM imports
 * so Web Workers (OffscreenCanvas) and Vitest run identically to main-thread preview.
 */

export type ContourCmd =
  | readonly ['M', number, number]
  | readonly ['L', number, number]
  | readonly ['C', number, number, number, number, number, number]
  | readonly ['Z'];

export interface SilhouetteSpec {
  aspectRatio: number;
  qrSlot: { cx: number; cy: number; sizeRatio: number };
  defaultColor: string;
  strokeFactor: number;
  outlineByDefault: boolean;
  radialFade?: boolean;
  contourPaths: readonly (readonly ContourCmd[])[];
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

function createRoundedRectCmds(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): ContourCmd[] {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  const k = 0.5522847498 * rr;
  const x2 = x + w;
  const y2 = y + h;
  return [
    ['M', x + rr, y],
    ['L', x2 - rr, y],
    ['C', x2 - rr + k, y, x2, y + rr - k, x2, y + rr],
    ['L', x2, y2 - rr],
    ['C', x2, y2 - rr + k, x2 - rr + k, y2, x2 - rr, y2],
    ['L', x + rr, y2],
    ['C', x + rr - k, y2, x, y2 - rr + k, x, y2 - rr],
    ['L', x, y + rr],
    ['C', x, y + rr - k, x + rr - k, y, x + rr, y],
    ['Z'],
  ];
}

function createFloralCloudCmds(cx = 0.5, cy = 0.5): ContourCmd[] {
  const cmds: ContourCmd[] = [];
  const steps = 72;
  for (let i = 0; i < steps; i++) {
    const ang = (i / steps) * 2 * Math.PI;
    const r = 0.45 + 0.032 * Math.cos(10 * ang) + 0.015 * Math.sin(6 * ang);
    const px = Math.round((cx + r * Math.cos(ang)) * 1e5) / 1e5;
    const py = Math.round((cy + r * Math.sin(ang)) * 1e5) / 1e5;
    cmds.push(i === 0 ? ['M', px, py] : ['L', px, py]);
  }
  cmds.push(['Z']);
  return cmds;
}

export const SILHOUETTE_SPECS: Record<string, SilhouetteSpec> = {
  thumbs_up: {
    aspectRatio: 1.0,
    qrSlot: { cx: 0.605, cy: 0.62, sizeRatio: 0.43 },
    defaultColor: '#2563eb',
    strokeFactor: 0.018,
    outlineByDefault: true,
    contourPaths: [
      createRoundedRectCmds(0.055, 0.39, 0.185, 0.495, 0.048),
      [
        ['M', 0.285, 0.41],
        ['C', 0.285, 0.365, 0.34, 0.34, 0.385, 0.285],
        ['C', 0.425, 0.23, 0.45, 0.12, 0.485, 0.07],
        ['C', 0.515, 0.035, 0.59, 0.048, 0.60, 0.125],
        ['C', 0.608, 0.195, 0.585, 0.275, 0.595, 0.325],
        ['C', 0.602, 0.342, 0.635, 0.34, 0.695, 0.34],
        ['L', 0.855, 0.34],
        ['C', 0.918, 0.34, 0.955, 0.385, 0.95, 0.45],
        ['C', 0.946, 0.52, 0.948, 0.72, 0.935, 0.80],
        ['C', 0.922, 0.865, 0.872, 0.905, 0.80, 0.905],
        ['L', 0.36, 0.905],
        ['C', 0.31, 0.905, 0.285, 0.87, 0.285, 0.825],
        ['Z'],
      ],
    ],
  },
  coffee_cup: {
    aspectRatio: 1.04,
    qrSlot: { cx: 0.5, cy: 0.625, sizeRatio: 0.45 },
    defaultColor: '#78350f',
    strokeFactor: 0.017,
    outlineByDefault: true,
    contourPaths: [
      [
        ['M', 0.135, 0.275],
        ['L', 0.865, 0.275],
        ['L', 0.79, 0.95],
        ['C', 0.784, 0.985, 0.745, 1.0, 0.7, 1.0],
        ['L', 0.3, 1.0],
        ['C', 0.255, 1.0, 0.216, 0.985, 0.21, 0.95],
        ['Z'],
      ],
    ],
  },
  wildflower_scatter: {
    aspectRatio: 1.0,
    qrSlot: { cx: 0.5, cy: 0.5, sizeRatio: 0.54 },
    defaultColor: '#7c3aed',
    strokeFactor: 0.008,
    outlineByDefault: false,
    radialFade: true,
    contourPaths: [createFloralCloudCmds(0.5, 0.5)],
  },
  paw_print: {
    aspectRatio: 1.02,
    qrSlot: { cx: 0.5, cy: 0.68, sizeRatio: 0.42 },
    defaultColor: '#0f766e',
    strokeFactor: 0.016,
    outlineByDefault: true,
    contourPaths: [
      [
        ['M', 0.5, 0.395],
        ['C', 0.68, 0.395, 0.865, 0.55, 0.865, 0.73],
        ['C', 0.865, 0.898, 0.745, 0.975, 0.615, 0.96],
        ['C', 0.555, 0.952, 0.525, 0.935, 0.5, 0.935],
        ['C', 0.475, 0.935, 0.445, 0.952, 0.385, 0.96],
        ['C', 0.255, 0.975, 0.135, 0.898, 0.135, 0.73],
        ['C', 0.135, 0.55, 0.32, 0.395, 0.5, 0.395],
        ['Z'],
      ],
      createEllipseBezierCmds(0.145, 0.34, 0.098, 0.132, -22),
      createEllipseBezierCmds(0.365, 0.18, 0.102, 0.14, -8),
      createEllipseBezierCmds(0.635, 0.18, 0.102, 0.14, 8),
      createEllipseBezierCmds(0.855, 0.34, 0.098, 0.132, 22),
    ],
  },
  home_roof: {
    aspectRatio: 1.04,
    qrSlot: { cx: 0.5, cy: 0.655, sizeRatio: 0.45 },
    defaultColor: '#0369a1',
    strokeFactor: 0.017,
    outlineByDefault: true,
    contourPaths: [
      [
        ['M', 0.5, 0.06],
        ['L', 0.7, 0.22],
        ['L', 0.7, 0.115],
        ['L', 0.825, 0.115],
        ['L', 0.825, 0.315],
        ['L', 0.95, 0.415],
        ['L', 0.915, 0.465],
        ['L', 0.855, 0.465],
        ['L', 0.855, 0.945],
        ['C', 0.855, 0.975, 0.83, 0.995, 0.8, 0.995],
        ['L', 0.2, 0.995],
        ['C', 0.17, 0.995, 0.145, 0.975, 0.145, 0.945],
        ['L', 0.145, 0.465],
        ['L', 0.085, 0.465],
        ['L', 0.05, 0.415],
        ['Z'],
      ],
    ],
  },
  heart_bloom: {
    aspectRatio: 0.98,
    qrSlot: { cx: 0.5, cy: 0.455, sizeRatio: 0.43 },
    defaultColor: '#e11d48',
    strokeFactor: 0.017,
    outlineByDefault: true,
    contourPaths: [
      [
        ['M', 0.5, 0.93],
        ['C', 0.2, 0.78, 0.04, 0.56, 0.04, 0.33],
        ['C', 0.04, 0.14, 0.2, 0.04, 0.36, 0.07],
        ['C', 0.44, 0.088, 0.485, 0.145, 0.5, 0.185],
        ['C', 0.515, 0.145, 0.56, 0.088, 0.64, 0.07],
        ['C', 0.8, 0.04, 0.96, 0.14, 0.96, 0.33],
        ['C', 0.96, 0.56, 0.8, 0.78, 0.5, 0.93],
        ['Z'],
      ],
    ],
  },
  tshirt_tag: {
    aspectRatio: 0.98,
    qrSlot: { cx: 0.5, cy: 0.585, sizeRatio: 0.43 },
    defaultColor: '#4338ca',
    strokeFactor: 0.017,
    outlineByDefault: true,
    contourPaths: [
      [
        ['M', 0.36, 0.09],
        ['C', 0.41, 0.175, 0.59, 0.175, 0.64, 0.09],
        ['L', 0.8, 0.145],
        ['C', 0.84, 0.16, 0.915, 0.245, 0.965, 0.355],
        ['L', 0.875, 0.5],
        ['L', 0.785, 0.445],
        ['L', 0.785, 0.9],
        ['C', 0.785, 0.925, 0.765, 0.94, 0.74, 0.94],
        ['L', 0.26, 0.94],
        ['C', 0.235, 0.94, 0.215, 0.925, 0.215, 0.9],
        ['L', 0.215, 0.445],
        ['L', 0.125, 0.5],
        ['L', 0.035, 0.355],
        ['C', 0.085, 0.245, 0.16, 0.16, 0.2, 0.145],
        ['Z'],
      ],
    ],
  },
  crown_crest: {
    aspectRatio: 1.0,
    qrSlot: { cx: 0.5, cy: 0.6, sizeRatio: 0.435 },
    defaultColor: '#b45309',
    strokeFactor: 0.017,
    outlineByDefault: true,
    contourPaths: [
      [
        ['M', 0.16, 0.885],
        ['L', 0.07, 0.23],
        ['C', 0.068, 0.185, 0.115, 0.165, 0.145, 0.195],
        ['L', 0.305, 0.35],
        ['L', 0.47, 0.12],
        ['C', 0.488, 0.095, 0.512, 0.095, 0.53, 0.12],
        ['L', 0.695, 0.35],
        ['L', 0.855, 0.195],
        ['C', 0.885, 0.165, 0.932, 0.185, 0.93, 0.23],
        ['L', 0.84, 0.885],
        ['C', 0.7, 0.945, 0.3, 0.945, 0.16, 0.885],
        ['Z'],
      ],
    ],
  },
};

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
