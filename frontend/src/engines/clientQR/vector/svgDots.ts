/**
 * Pure Vector SVG Dot Matrix Emitters covering all 49 frontend `DOT_STYLES`
 * and every backend `MODULE_DRAWER_REGISTRY` style, with neighbor-aware seam-free
 * paths and `fill-rule="evenodd"` cutouts. Zero DOM/React imports.
 */

import {
  circleD,
  cmdsToSvgD,
  fmt,
  polyD,
  rectD,
  roundedRectD,
  squircleD,
  type Point2D,
  type SvgPathCmd,
} from './svgGeometry';

function qCornerD(x: number, y: number, s: number, corner: 'se' | 'sw' | 'ne' | 'nw'): string {
  if (corner === 'se') {
    return `M${fmt(x)},${fmt(y + s)}A${fmt(s)},${fmt(s)} 0 0 1 ${fmt(x + s)},${fmt(y)}L${fmt(x + s)},${fmt(y + s)}Z`;
  }
  if (corner === 'sw') {
    return `M${fmt(x)},${fmt(y)}A${fmt(s)},${fmt(s)} 0 0 1 ${fmt(x + s)},${fmt(y + s)}L${fmt(x)},${fmt(y + s)}Z`;
  }
  if (corner === 'ne') {
    return `M${fmt(x + s)},${fmt(y + s)}A${fmt(s)},${fmt(s)} 0 0 1 ${fmt(x)},${fmt(y)}L${fmt(x + s)},${fmt(y)}Z`;
  }
  return `M${fmt(x + s)},${fmt(y)}A${fmt(s)},${fmt(s)} 0 0 1 ${fmt(x)},${fmt(y + s)}L${fmt(x)},${fmt(y)}Z`;
}

function rotateUnitPts(pts: ReadonlyArray<Point2D>, rotDeg: number): Point2D[] {
  if (rotDeg === 0) return pts.map(([px, py]) => [px, py]);
  if (rotDeg === 90) return pts.map(([px, py]) => [py, 1.0 - px]);
  if (rotDeg === 180) return pts.map(([px, py]) => [1.0 - px, 1.0 - py]);
  if (rotDeg === 270) return pts.map(([px, py]) => [1.0 - py, px]);
  const rad = (rotDeg * Math.PI) / 180;
  const ca = Math.cos(rad);
  const sa = Math.sin(rad);
  return pts.map(([px, py]) => [
    0.5 + (px - 0.5) * ca - (py - 0.5) * sa,
    0.5 + (px - 0.5) * sa + (py - 0.5) * ca,
  ]);
}

function evalLiquidMercuryCap(): Point2D[] {
  const pts: Point2D[] = [
    [0.16, 0.0],
    [0.84, 0.0],
  ];
  const cubic = (a: Point2D, b: Point2D, cPt: Point2D, dPt: Point2D) => {
    for (let k = 1; k <= 12; k++) {
      const t = k / 12.0;
      const mt = 1.0 - t;
      pts.push([
        mt ** 3 * a[0] + 3 * mt ** 2 * t * b[0] + 3 * mt * t ** 2 * cPt[0] + t ** 3 * dPt[0],
        mt ** 3 * a[1] + 3 * mt ** 2 * t * b[1] + 3 * mt * t ** 2 * cPt[1] + t ** 3 * dPt[1],
      ]);
    }
  };
  cubic([0.84, 0.0], [0.84, 0.34], [0.92, 0.52], [0.82, 0.74]);
  cubic([0.82, 0.74], [0.72, 0.94], [0.28, 0.94], [0.18, 0.74]);
  cubic([0.18, 0.74], [0.08, 0.52], [0.16, 0.34], [0.16, 0.0]);
  return pts;
}

function singleCellDotD(
  dotStyle: string,
  x: number,
  y: number,
  s: number,
  row: number,
  col: number,
  nUp: boolean,
  nDn: boolean,
  nLf: boolean,
  nRt: boolean
): { d: string; extras: string[] } {
  const extras: string[] = [];
  const style = (dotStyle || 'square').toLowerCase();
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;

  if (style === 'square') {
    return { d: rectD(x, y, s, s), extras };
  }
  if (style === 'gapped') {
    const m = s * 0.1;
    return { d: rectD(x + m, y + m, s - 2 * m, s - 2 * m), extras };
  }
  if (style === 'circle') {
    return { d: circleD(cx, cy, s * 0.49), extras };
  }
  if (style === 'minimal_dots') {
    return { d: circleD(cx, cy, s * 0.25), extras };
  }
  if (style === 'hollow_dots') {
    return { d: `${circleD(cx, cy, s * 0.375)} ${circleD(cx, cy, s * 0.255, true)}`, extras };
  }
  if (style === 'ring') {
    return { d: `${circleD(cx, cy, s * 0.49)} ${circleD(cx, cy, s * 0.25, true)}`, extras };
  }
  if (style === 'rounded') {
    const r = s * 0.44;
    return {
      d: roundedRectD(
        x,
        y,
        s,
        s,
        !nUp && !nLf ? r : 0,
        !nUp && !nRt ? r : 0,
        !nDn && !nRt ? r : 0,
        !nDn && !nLf ? r : 0
      ),
      extras,
    };
  }
  if (style === 'vertical_bars') {
    const w = s * 0.8;
    const ox = x + (s - w) * 0.5;
    const r = w * 0.5;
    return {
      d: roundedRectD(ox, y, w, s, nUp ? 0 : r, nUp ? 0 : r, nDn ? 0 : r, nDn ? 0 : r),
      extras,
    };
  }
  if (style === 'horizontal_bars') {
    const h = s * 0.8;
    const oy = y + (s - h) * 0.5;
    const r = h * 0.5;
    return {
      d: roundedRectD(x, oy, s, h, nLf ? 0 : r, nRt ? 0 : r, nRt ? 0 : r, nLf ? 0 : r),
      extras,
    };
  }
  if (style === 'vertical_slash') {
    const w = s / 3.0;
    return { d: rectD(cx - w * 0.5, y, w, s), extras };
  }
  if (style === 'horizontal_slash') {
    const h = s / 3.0;
    return { d: rectD(x, cy - h * 0.5, s, h), extras };
  }
  if (style === 'sleek_dash') {
    const h = s * 0.25;
    const r = h * 0.5;
    return { d: roundedRectD(x, cy - h * 0.5, s, h, r, r, r, r), extras };
  }
  if (style === 'diamond') {
    return { d: polyD([[cx, y], [x + s, cy], [cx, y + s], [x, cy]]), extras };
  }
  if (style === 'sheared') {
    const off = s * 0.25;
    return {
      d: polyD([[x + off, y], [x + s, y], [x + s - off, y + s], [x, y + s]]),
      extras,
    };
  }
  if (style === 'hexagon') {
    const r = s * 0.49;
    const h = r * Math.sqrt(3.0) * 0.5;
    return {
      d: polyD([
        [cx - r * 0.5, cy - h],
        [cx + r * 0.5, cy - h],
        [cx + r, cy],
        [cx + r * 0.5, cy + h],
        [cx - r * 0.5, cy + h],
        [cx - r, cy],
      ]),
      extras,
    };
  }
  if (style === 'octagon') {
    const d = s * 0.25;
    return {
      d: polyD([
        [x + d, y],
        [x + s - d, y],
        [x + s, y + d],
        [x + s, y + s - d],
        [x + s - d, y + s],
        [x + d, y + s],
        [x, y + s - d],
        [x, y + d],
      ]),
      extras,
    };
  }
  if (style === 'squircle') {
    return { d: squircleD(x, y, s, s, 0.02, 0.06), extras };
  }
  if (style === 'star') {
    const r = s * 0.48;
    const ri = s * 0.2;
    return {
      d: polyD([
        [cx, cy - r],
        [cx + ri, cy - ri],
        [cx + r, cy],
        [cx + ri, cy + ri],
        [cx, cy + r],
        [cx - ri, cy + ri],
        [cx - r, cy],
        [cx - ri, cy - ri],
      ]),
      extras,
    };
  }
  if (style === 'flower_cut') {
    const rCut = s / 6.0;
    const dTop = `M${fmt(x)},${fmt(y)}H${fmt(cx - rCut)}A${fmt(rCut)},${fmt(rCut)} 0 0 0 ${fmt(cx + rCut)},${fmt(y)}H${fmt(x + s)}`;
    const dRt = `V${fmt(cy - rCut)}A${fmt(rCut)},${fmt(rCut)} 0 0 0 ${fmt(x + s)},${fmt(cy + rCut)}V${fmt(y + s)}`;
    const dBt = `H${fmt(cx + rCut)}A${fmt(rCut)},${fmt(rCut)} 0 0 0 ${fmt(cx - rCut)},${fmt(y + s)}H${fmt(x)}`;
    const dLf = `V${fmt(cy + rCut)}A${fmt(rCut)},${fmt(rCut)} 0 0 0 ${fmt(x)},${fmt(cy - rCut)}Z`;
    return { d: dTop + dRt + dBt + dLf, extras };
  }
  if (style === 'plus') {
    const w = s / 3.0;
    const t0 = w;
    const t1 = 2.0 * w;
    return {
      d: polyD([
        [x + t0, y],
        [x + t1, y],
        [x + t1, y + t0],
        [x + s, y + t0],
        [x + s, y + t1],
        [x + t1, y + t1],
        [x + t1, y + s],
        [x + t0, y + s],
        [x + t0, y + t1],
        [x, y + t1],
        [x, y + t0],
        [x + t0, y + t0],
      ]),
      extras,
    };
  }
  if (style === 'rounded_plus') {
    const w = s / 3.0;
    const r = w * 0.5;
    return {
      d: `${roundedRectD(x, y + w, s, w, r, r, r, r)} ${roundedRectD(x + w, y, w, s, r, r, r, r)}`,
      extras,
    };
  }
  if (style === 'medical_cross') {
    const t = s * 0.4;
    const m = s * 0.15;
    const ht = t * 0.5;
    return {
      d: polyD([
        [cx - ht, y + m],
        [cx + ht, y + m],
        [cx + ht, cy - ht],
        [x + s - m, cy - ht],
        [x + s - m, cy + ht],
        [cx + ht, cy + ht],
        [cx + ht, y + s - m],
        [cx - ht, y + s - m],
        [cx - ht, cy + ht],
        [x + m, cy + ht],
        [x + m, cy - ht],
        [cx - ht, cy - ht],
      ]),
      extras,
    };
  }
  if (style === 'clover') {
    const cr = s / 6.0;
    return {
      d: [
        circleD(cx, cy - 0.225 * s, cr),
        circleD(cx, cy + 0.225 * s, cr),
        circleD(cx - 0.225 * s, cy, cr),
        circleD(cx + 0.225 * s, cy, cr),
        rectD(cx - 0.15 * s, cy - 0.15 * s, 0.3 * s, 0.3 * s),
      ].join(' '),
      extras,
    };
  }
  if (style === 'heart') {
    const r = s * 0.24;
    const yLobe = y + s * 0.14 + r;
    return {
      d:
        `M${fmt(cx)},${fmt(y + s * 0.88)}` +
        `L${fmt(cx - 2 * r)},${fmt(yLobe)}` +
        `A${fmt(r)},${fmt(r)} 0 0 1 ${fmt(cx)},${fmt(yLobe)}` +
        `A${fmt(r)},${fmt(r)} 0 0 1 ${fmt(cx + 2 * r)},${fmt(yLobe)}Z`,
      extras,
    };
  }
  if (style === 'gear_dot') {
    const rb = s * 0.41;
    const ro = s * 0.49;
    const pts: Point2D[] = [];
    for (let i = 0; i < 8; i++) {
      const ang = i * (Math.PI / 4.0);
      for (const [dr, da] of [
        [rb, -0.21],
        [ro, -0.14],
        [ro, 0.14],
        [rb, 0.21],
      ] as const) {
        pts.push([cx + dr * Math.cos(ang + da), cy + dr * Math.sin(ang + da)]);
      }
    }
    return { d: polyD(pts), extras };
  }
  if (style === 'hourglass') {
    return {
      d: polyD([
        [x + 0.06 * s, y + 0.04 * s],
        [x + 0.94 * s, y + 0.04 * s],
        [x + 0.64 * s, y + 0.5 * s],
        [x + 0.94 * s, y + 0.96 * s],
        [x + 0.06 * s, y + 0.96 * s],
        [x + 0.36 * s, y + 0.5 * s],
      ]),
      extras,
    };
  }
  if (style === 'pinwheel') {
    return {
      d: [
        polyD([[cx, cy], [cx, y], [cx - 0.25 * s, y]]),
        polyD([[cx, cy], [x + s, cy], [x + s, cy - 0.25 * s]]),
        polyD([[cx, cy], [cx, y + s], [cx + 0.25 * s, y + s]]),
        polyD([[cx, cy], [x, cy], [x, cy + 0.25 * s]]),
      ].join(' '),
      extras,
    };
  }
  if (style === 'leaf_droplet') {
    const lx = x + 0.54 * s;
    const ly = y + 0.54 * s;
    const r = 0.44 * s;
    const tx = x + 0.04 * s;
    const ty = y + 0.04 * s;
    const dx = tx - lx;
    const dy = ty - ly;
    const dist = Math.hypot(dx, dy);
    const baseAng = Math.atan2(dy, dx);
    const alpha = Math.acos(Math.min(1.0, r / Math.max(dist, 1e-6)));
    const p1: Point2D = [lx + r * Math.cos(baseAng + alpha), ly + r * Math.sin(baseAng + alpha)];
    const p2: Point2D = [lx + r * Math.cos(baseAng - alpha), ly + r * Math.sin(baseAng - alpha)];
    return {
      d: `M${fmt(tx)},${fmt(ty)}L${fmt(p2[0])},${fmt(p2[1])}A${fmt(r)},${fmt(r)} 0 1 1 ${fmt(p1[0])},${fmt(p1[1])}Z`,
      extras,
    };
  }
  if (style === 'pillow') {
    const cmds: SvgPathCmd[] = [
      ['M', 0.11, 0.11],
      ['Q', 0.5, -0.09, 0.89, 0.11],
      ['Q', 1.09, 0.5, 0.89, 0.89],
      ['Q', 0.5, 1.09, 0.11, 0.89],
      ['Q', -0.09, 0.5, 0.11, 0.11],
      ['Z'],
    ];
    return { d: cmdsToSvgD(cmds, s, x, y), extras };
  }
  if (style === 'quad_dots') {
    const r = 0.23 * s;
    const cr = 0.14 * s;
    return {
      d: [
        circleD(x + 0.28 * s, y + 0.28 * s, r),
        circleD(x + 0.72 * s, y + 0.28 * s, r),
        circleD(x + 0.28 * s, y + 0.72 * s, r),
        circleD(x + 0.72 * s, y + 0.72 * s, r),
        circleD(cx, cy, cr),
      ].join(' '),
      extras,
    };
  }
  if (style === 'tech_chevron') {
    const w = s / 3.0;
    return {
      d: polyD([[x, y], [x + s, y], [x + s, y + w], [x + w, y + w], [x + w, y + s], [x, y + s]]),
      extras,
    };
  }
  if (style === 'sparkle') {
    const r = 0.47 * s;
    return {
      d:
        `M${fmt(cx)},${fmt(y + s * 0.03)}` +
        `A${fmt(r)},${fmt(r)} 0 0 0 ${fmt(x + s * 0.97)},${fmt(cy)}` +
        `A${fmt(r)},${fmt(r)} 0 0 0 ${fmt(cx)},${fmt(y + s * 0.97)}` +
        `A${fmt(r)},${fmt(r)} 0 0 0 ${fmt(x + s * 0.03)},${fmt(cy)}` +
        `A${fmt(r)},${fmt(r)} 0 0 0 ${fmt(cx)},${fmt(y + s * 0.03)}Z`,
      extras,
    };
  }
  if (style === 'crossstitch') {
    const p = s * 0.08;
    const hw = s * 0.14 * 1.4142;
    const d1 = polyD([
      [x + p, y + p + hw],
      [x + p + hw, y + p],
      [x + s - p, y + s - p - hw],
      [x + s - p - hw, y + s - p],
    ]);
    const d2 = polyD([
      [x + s - p - hw, y + p],
      [x + s - p, y + p + hw],
      [x + p + hw, y + s - p],
      [x + p, y + s - p - hw],
    ]);
    return { d: `${d1} ${d2}`, extras };
  }
  if (style === 'pixel_art') {
    const m = s * 0.06;
    const g1 = s * 0.2;
    const g2 = s * 0.38;
    return {
      d: `${rectD(x + m, y + m, s - 2 * m, s - 2 * m)} ${rectD(x + g1, y + g1, g2 - g1, g2 - g1, true)}`,
      extras,
    };
  }
  if (style === 'diagonal_stripe') {
    const t = s * 0.3;
    return {
      d: polyD([
        [x, y + s - t],
        [x + s - t, y],
        [x + s, y],
        [x + s, y + t],
        [x + t, y + s],
        [x, y + s],
      ]),
      extras,
    };
  }
  if (style === 'triangle_mosaic') {
    const p = s * 0.04;
    if ((row + col) % 2 === 0) {
      return { d: polyD([[cx, y + p], [x + s - p, y + s - p], [x + p, y + s - p]]), extras };
    }
    return { d: polyD([[x + p, y + p], [x + s - p, y + p], [cx, y + s - p]]), extras };
  }
  if (style === 'moon_crescent') {
    const r = s / 3.0;
    return {
      d:
        `M${fmt(cx + r * 0.3)},${fmt(cy - r)}` +
        `A${fmt(r)},${fmt(r)} 0 1 0 ${fmt(cx + r * 0.3)},${fmt(cy + r)}` +
        `A${fmt(r * 0.85)},${fmt(r * 0.85)} 0 1 1 ${fmt(cx + r * 0.3)},${fmt(cy - r)}Z`,
      extras,
    };
  }
  if (style === 'liquid_drop') {
    const cyC = y + s * (2.0 / 3.0);
    const r = s / 3.0;
    return {
      d:
        `M${fmt(cx)},${fmt(y + s / 6.0)}` +
        `L${fmt(cx + r * 0.92)},${fmt(cyC - r * 0.35)}` +
        `A${fmt(r)},${fmt(r)} 0 1 1 ${fmt(cx - r * 0.92)},${fmt(cyC - r * 0.35)}Z`,
      extras,
    };
  }
  if (style === 'tilted_squares') {
    const h = Math.sin(col * 12.9898 + row * 78.233) * 43758.5453;
    const frac = h - Math.floor(h);
    const deg = Math.round((frac * 2.0 - 1.0) * 15);
    const rad = (deg * Math.PI) / 180;
    const ca = Math.cos(rad);
    const sa = Math.sin(rad);
    const half = s * 0.4;
    return {
      d: polyD(
        [
          [-half, -half],
          [half, -half],
          [half, half],
          [-half, half],
        ].map(([px, py]) => [cx + px * ca - py * sa, cy + px * sa + py * ca])
      ),
      extras,
    };
  }
  if (style === 'bevel') {
    const cw = s * 0.5;
    const nw = !nLf && !nUp;
    const ne = !nUp && !nRt;
    const se = !nRt && !nDn;
    const sw = !nDn && !nLf;
    const pts: Point2D[] = [];
    if (nw) pts.push([x, y + cw], [x + cw, y]);
    else pts.push([x, y]);
    if (ne) pts.push([x + s - cw, y], [x + s, y + cw]);
    else pts.push([x + s, y]);
    if (se) pts.push([x + s, y + s - cw], [x + s - cw, y + s]);
    else pts.push([x + s, y + s]);
    if (sw) pts.push([x + cw, y + s], [x, y + s - cw]);
    else pts.push([x, y + s]);
    return { d: polyD(pts), extras };
  }
  if (style === 'stepped') {
    const cw = s * 0.5;
    const st = cw * 0.5;
    const nw = !nLf && !nUp;
    const ne = !nUp && !nRt;
    const se = !nRt && !nDn;
    const sw = !nDn && !nLf;
    const pts: Point2D[] = [];
    if (nw) pts.push([x, y + st], [x + st, y + st], [x + st, y]);
    else pts.push([x, y]);
    if (ne) pts.push([x + s - st, y], [x + s - st, y + st], [x + s, y + st]);
    else pts.push([x + s, y]);
    if (se) pts.push([x + s, y + s - st], [x + s - st, y + s - st], [x + s - st, y + s]);
    else pts.push([x + s, y + s]);
    if (sw) pts.push([x + st, y + s], [x + st, y + s - st], [x, y + s - st]);
    else pts.push([x, y + s]);
    return { d: polyD(pts), extras };
  }
  if (style === 'fishtail') {
    const pts: Point2D[] = [];
    if (!nUp) pts.push([x, y], [cx, y + s * 0.25], [x + s, y]);
    else pts.push([x, y], [x + s, y]);
    if (!nRt) pts.push([x + s * 0.75, cy], [x + s, y + s]);
    else pts.push([x + s, y + s]);
    if (!nDn) pts.push([cx, y + s * 0.75], [x, y + s]);
    else pts.push([x, y + s]);
    if (!nLf) pts.push([x + s * 0.25, cy]);
    return { d: polyD(pts), extras };
  }
  if (style === 'swallowtail') {
    const c = s * 0.5;
    const e1 = c * 0.7;
    const e2 = c * 0.5;
    const pts: Point2D[] = [];
    if (!nLf && !nUp) pts.push([x, y + e1], [x + e2, y + e2], [x + e1, y]);
    else pts.push([x, y]);
    if (!nUp && !nRt) pts.push([x + s - e1, y], [x + s - e2, y + e2], [x + s, y + e1]);
    else pts.push([x + s, y]);
    if (!nRt && !nDn) pts.push([x + s, y + s - e1], [x + s - e2, y + s - e2], [x + s - e1, y + s]);
    else pts.push([x + s, y + s]);
    if (!nDn && !nLf) pts.push([x + e1, y + s], [x + e2, y + s - e2], [x, y + s - e1]);
    else pts.push([x, y + s]);
    return { d: polyD(pts), extras };
  }
  if (style === 'shield_connect') {
    const r = s * 0.5;
    const nw = !nLf && !nUp;
    const ne = !nUp && !nRt;
    const se = !nRt && !nDn;
    const sw = !nDn && !nLf;
    const cmds: SvgPathCmd[] = [];
    if (nw) {
      cmds.push(['M', x, y + r], ['Q', x, y, x + r, y]);
    } else {
      cmds.push(['M', x, y]);
    }
    if (ne) {
      cmds.push(['L', x + s - r, y], ['Q', x + s, y, x + s, y + r]);
    } else {
      cmds.push(['L', x + s, y]);
    }
    if (se) {
      cmds.push(['L', x + s, y + s - r], ['L', x + s - r, y + s]);
    } else {
      cmds.push(['L', x + s, y + s]);
    }
    if (sw) {
      cmds.push(['L', x + r, y + s], ['L', x, y + s - r]);
    } else {
      cmds.push(['L', x, y + s]);
    }
    cmds.push(['Z']);
    return { d: cmdsToSvgD(cmds, 1.0, 0.0, 0.0), extras };
  }
  if (style === 'leaf_connect') {
    const r = s * 0.5;
    const rSc = r * 0.9;
    const nw = !nLf && !nUp;
    const ne = !nUp && !nRt;
    const se = !nRt && !nDn;
    const sw = !nDn && !nLf;
    const parts = [nw ? `M${fmt(x)},${fmt(y + r)}` : `M${fmt(x)},${fmt(y)}`];
    if (nw) parts.push(`A${fmt(r)},${fmt(r)} 0 0 1 ${fmt(x + r)},${fmt(y)}`);
    if (ne) {
      parts.push(`L${fmt(x + s - rSc)},${fmt(y)}`);
      parts.push(`A${fmt(rSc)},${fmt(rSc)} 0 0 0 ${fmt(x + s)},${fmt(y + rSc)}`);
    } else {
      parts.push(`L${fmt(x + s)},${fmt(y)}`);
    }
    if (se) {
      parts.push(`L${fmt(x + s)},${fmt(y + s - r)}`);
      parts.push(`A${fmt(r)},${fmt(r)} 0 0 1 ${fmt(x + s - r)},${fmt(y + s)}`);
    } else {
      parts.push(`L${fmt(x + s)},${fmt(y + s)}`);
    }
    if (sw) {
      parts.push(`L${fmt(x + rSc)},${fmt(y + s)}`);
      parts.push(`A${fmt(rSc)},${fmt(rSc)} 0 0 0 ${fmt(x)},${fmt(y + s - rSc)}`);
    } else {
      parts.push(`L${fmt(x)},${fmt(y + s)}`);
    }
    parts.push('Z');
    return { d: parts.join(''), extras };
  }
  if (style === 'circuit_bridge' || style === 'block_bridge') {
    const [c0, c1, b0, b1] = style === 'circuit_bridge' ? [0.2, 0.8, 0.3, 0.7] : [0.1, 0.9, 0.2, 0.8];
    const xc0 = x + s * c0;
    const xc1 = x + s * c1;
    const yc0 = y + s * c0;
    const yc1 = y + s * c1;
    const xb0 = x + s * b0;
    const xb1 = x + s * b1;
    const yb0 = y + s * b0;
    const yb1 = y + s * b1;
    const dParts = [rectD(xc0, yc0, xc1 - xc0, yc1 - yc0)];
    if (nUp) dParts.push(rectD(xb0, y, xb1 - xb0, yc0 - y));
    if (nDn) dParts.push(rectD(xb0, yc1, xb1 - xb0, y + s - yc1));
    if (nRt) dParts.push(rectD(xc1, yb0, x + s - xc1, yb1 - yb0));
    if (nLf) dParts.push(rectD(x, yb0, xc0 - x, yb1 - yb0));
    return { d: dParts.join(' '), extras };
  }
  if (style === 'network_nodes') {
    const hw = s * 0.14;
    const nr = s * 0.39;
    const parts = [circleD(cx, cy, nr)];
    if (nUp) parts.push(rectD(cx - hw, y, 2 * hw, s * 0.5));
    if (nDn) parts.push(rectD(cx - hw, cy, 2 * hw, s * 0.5));
    if (nRt) parts.push(rectD(cx, cy - hw, s * 0.5, 2 * hw));
    if (nLf) parts.push(rectD(x, cy - hw, s * 0.5, 2 * hw));
    return { d: parts.join(' '), extras };
  }
  if (style === 'ribbon_connect') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt !== 1) return { d: rectD(x, y, s, s), extras };
    const d = s * 0.42;
    if (nDn) return { d: polyD([[x, y], [cx, y + d], [x + s, y], [x + s, y + s], [x, y + s]]), extras };
    if (nUp) return { d: polyD([[x, y], [x + s, y], [x + s, y + s], [cx, y + s - d], [x, y + s]]), extras };
    if (nRt) return { d: polyD([[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x + d, cy]]), extras };
    return { d: polyD([[x, y], [x + s, y], [x + s - d, cy], [x + s, y + s], [x, y + s]]), extras };
  }
  if (style === 'calligraphic_wave') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt === 0) return { d: circleD(cx, cy, s * 0.38), extras };
    if (cnt === 1) {
      const ptsBase: Point2D[] = [[0.0, 0.94]];
      for (let k = 0; k <= 12; k++) {
        const ang = Math.PI + Math.PI * 0.5 * (k / 12.0);
        ptsBase.push([1.0 + Math.cos(ang), 1.0 + Math.sin(ang)]);
      }
      ptsBase.push([1.0, 1.0], [0.72, 1.0]);
      for (let k = 1; k <= 12; k++) {
        const t = k / 12.0;
        const mt = 1.0 - t;
        ptsBase.push([mt * mt * 0.72 + 2 * mt * t * 0.35, mt * mt * 1.0 + 2 * mt * t * 0.85 + t * t * 0.94]);
      }
      const rot = nRt ? 0 : nDn ? 90 : nLf ? 180 : 270;
      return {
        d: polyD(rotateUnitPts(ptsBase, rot).map(([px, py]) => [x + px * s, y + py * s])),
        extras,
      };
    }
    if (cnt === 2) {
      if (nRt && nDn) return { d: qCornerD(x, y, s, 'se'), extras };
      if (nLf && nDn) return { d: qCornerD(x, y, s, 'sw'), extras };
      if (nLf && nUp) return { d: qCornerD(x, y, s, 'nw'), extras };
      if (nRt && nUp) return { d: qCornerD(x, y, s, 'ne'), extras };
    }
    return { d: rectD(x, y, s, s), extras };
  }
  if (style === 'petal_swirl') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt === 0) return { d: circleD(cx, cy, s * 0.38), extras };
    if (cnt === 1) {
      const pts: Point2D[] = [[1.0, 0.0]];
      for (let k = 1; k <= 12; k++) {
        const t = k / 12.0;
        const mt = 1.0 - t;
        pts.push([mt * mt * 1.0 + 2 * mt * t * 0.4, t * t * 0.5]);
      }
      for (let k = 1; k <= 12; k++) {
        const t = k / 12.0;
        const mt = 1.0 - t;
        pts.push([2 * mt * t * 0.4 + t * t * 1.0, mt * mt * 0.5 + 2 * mt * t * 1.0 + t * t * 1.0]);
      }
      const rot = nRt ? 0 : nDn ? 90 : nLf ? 180 : 270;
      return {
        d: polyD(rotateUnitPts(pts, rot).map(([px, py]) => [x + px * s, y + py * s])),
        extras,
      };
    }
    if (cnt === 2) {
      if (nRt && nDn) return { d: qCornerD(x, y, s, 'se'), extras };
      if (nLf && nDn) return { d: qCornerD(x, y, s, 'sw'), extras };
      if (nLf && nUp) return { d: qCornerD(x, y, s, 'nw'), extras };
      if (nRt && nUp) return { d: qCornerD(x, y, s, 'ne'), extras };
    }
    return { d: rectD(x, y, s, s), extras };
  }
  if (style === 'wave_crest') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt === 0) return { d: circleD(cx, cy, s * 0.38), extras };
    if (cnt === 1) {
      const ptsE: Point2D[] = [];
      for (let k = 0; k <= 12; k++) {
        const ang = Math.PI + Math.PI * 0.5 * (k / 12.0);
        ptsE.push([1.0 + Math.cos(ang), 1.0 + Math.sin(ang)]);
      }
      ptsE.push([1.0, 1.0], [0.85, 1.0]);
      for (let k = 1; k <= 12; k++) {
        const t = k / 12.0;
        const mt = 1.0 - t;
        ptsE.push([mt * mt * 0.85 + 2 * mt * t * 0.4, mt * mt * 1.0 + 2 * mt * t * 0.62 + t * t * 0.85]);
      }
      const rot = nRt ? 0 : nDn ? 90 : nLf ? 180 : 270;
      return {
        d: polyD(rotateUnitPts(ptsE, rot).map(([px, py]) => [x + px * s, y + py * s])),
        extras,
      };
    }
    if (cnt === 2) {
      if (nRt && nDn) return { d: qCornerD(x, y, s, 'se'), extras };
      if (nLf && nUp) return { d: qCornerD(x, y, s, 'nw'), extras };
      if (nLf && nDn) {
        const rc = s * 0.72;
        return {
          d:
            `M${fmt(x)},${fmt(y)}H${fmt(x + s - rc)}` +
            `A${fmt(rc)},${fmt(rc)} 0 0 0 ${fmt(x + s)},${fmt(y + rc)}` +
            `V${fmt(y + s)}H${fmt(x)}Z`,
          extras,
        };
      }
      if (nRt && nUp) {
        const rc = s * 0.72;
        return {
          d:
            `M${fmt(x)},${fmt(y)}H${fmt(x + s)}V${fmt(y + s)}H${fmt(x + rc)}` +
            `A${fmt(rc)},${fmt(rc)} 0 0 0 ${fmt(x)},${fmt(y + s - rc)}Z`,
          extras,
        };
      }
    }
    return { d: rectD(x, y, s, s), extras };
  }
  if (style === 'gothic_arch') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt === 0) {
      const p = 0.04 * s;
      return { d: polyD([[cx, y + p], [x + s - p, cy], [cx, y + s - p], [x + p, cy]]), extras };
    }
    if (cnt === 1) {
      const pts: Point2D[] = [[1.0, 0.0]];
      for (let k = 1; k <= 12; k++) {
        const t = k / 12.0;
        const mt = 1.0 - t;
        pts.push([mt * mt * 1.0 + 2 * mt * t * 0.18, t * t * 0.5]);
      }
      for (let k = 1; k <= 12; k++) {
        const t = k / 12.0;
        const mt = 1.0 - t;
        pts.push([2 * mt * t * 0.18 + t * t * 1.0, mt * mt * 0.5 + 2 * mt * t * 1.0 + t * t * 1.0]);
      }
      const rot = nRt ? 0 : nDn ? 90 : nLf ? 180 : 270;
      return {
        d: polyD(rotateUnitPts(pts, rot).map(([px, py]) => [x + px * s, y + py * s])),
        extras,
      };
    }
    if (cnt === 2) {
      if (nRt && nDn) return { d: qCornerD(x, y, s, 'se'), extras };
      if (nLf && nDn) return { d: qCornerD(x, y, s, 'sw'), extras };
      if (nLf && nUp) return { d: qCornerD(x, y, s, 'nw'), extras };
      if (nRt && nUp) return { d: qCornerD(x, y, s, 'ne'), extras };
    }
    return { d: rectD(x, y, s, s), extras };
  }
  if (style === 'ink_nib') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    const vw = 0.84;
    const hh = 0.5;
    if (cnt === 0) {
      const cmds: SvgPathCmd[] = [
        ['M', 0.24, 0.12],
        ['Q', 0.84, 0.08, 0.88, 0.46],
        ['Q', 0.88, 0.88, 0.44, 0.88],
        ['Q', 0.12, 0.86, 0.14, 0.42],
        ['Z'],
      ];
      return { d: cmdsToSvgD(cmds, s, x, y), extras };
    }
    if (cnt === 1) {
      let ptsU: Point2D[];
      if (nUp) ptsU = [[0.5 - vw / 2, 0], [0.5 + vw / 2, 0], [0.5 + vw / 2, 0.64], [0.5 - vw / 2, 0.94]];
      else if (nDn) ptsU = [[0.5 - vw / 2, 0.36], [0.5 + vw / 2, 0.06], [0.5 + vw / 2, 1.0], [0.5 - vw / 2, 1.0]];
      else if (nLf) ptsU = [[0, 0.5 - hh / 2], [0.94, 0.5 - hh / 2], [0.66, 0.5 + hh / 2], [0, 0.5 + hh / 2]];
      else ptsU = [[0.34, 0.5 - hh / 2], [1.0, 0.5 - hh / 2], [1.0, 0.5 + hh / 2], [0.06, 0.5 + hh / 2]];
      return { d: polyD(ptsU.map(([px, py]) => [x + px * s, y + py * s])), extras };
    }
    const r = 0.08 * s;
    const parts = [roundedRectD(x + (0.5 - vw / 2) * s, y + (0.5 - hh / 2) * s, vw * s, hh * s, r, r, r, r)];
    if (nUp) parts.push(rectD(x + (0.5 - vw / 2) * s, y, vw * s, 0.55 * s));
    if (nDn) parts.push(rectD(x + (0.5 - vw / 2) * s, y + 0.45 * s, vw * s, 0.55 * s));
    if (nLf) parts.push(rectD(x, y + (0.5 - hh / 2) * s, 0.55 * s, hh * s));
    if (nRt) parts.push(rectD(x + 0.45 * s, y + (0.5 - hh / 2) * s, 0.55 * s, hh * s));
    return { d: parts.join(' '), extras };
  }
  if (style === 'spear_connect') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt === 0) {
      const m = s * 0.08;
      const r = 0.24 * s;
      return { d: roundedRectD(x + m, y + m, s - 2 * m, s - 2 * m, r, r, r, r), extras };
    }
    if (cnt === 1) {
      const ptsE: Point2D[] = [[0.0, 0.5], [0.5, 0.0], [1.0, 0.0], [1.0, 1.0], [0.5, 1.0]];
      const rot = nRt ? 0 : nDn ? 90 : nLf ? 180 : 270;
      return {
        d: polyD(rotateUnitPts(ptsE, rot).map(([px, py]) => [x + px * s, y + py * s])),
        extras,
      };
    }
    if (cnt === 2) {
      const rc = s * 0.42;
      if (nRt && nDn) return { d: roundedRectD(x, y, s, s, rc, 0, 0, 0), extras };
      if (nLf && nDn) return { d: roundedRectD(x, y, s, s, 0, rc, 0, 0), extras };
      if (nLf && nUp) return { d: roundedRectD(x, y, s, s, 0, 0, rc, 0), extras };
      if (nRt && nUp) return { d: roundedRectD(x, y, s, s, 0, 0, 0, rc), extras };
    }
    return { d: rectD(x, y, s, s), extras };
  }
  if (style === 'pcb_trace') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    const hw = 0.24 * s;
    const pr = 0.43 * s;
    const ch = 0.14 * s;
    if (cnt <= 1) {
      const parts = [circleD(cx, cy, pr)];
      if (nUp) parts.push(rectD(cx - hw, y, 2 * hw, 0.5 * s));
      if (nDn) parts.push(rectD(cx - hw, cy, 2 * hw, 0.5 * s));
      if (nLf) parts.push(rectD(x, cy - hw, 0.5 * s, 2 * hw));
      if (nRt) parts.push(rectD(cx, cy - hw, 0.5 * s, 2 * hw));
      return { d: parts.join(' '), extras };
    }
    if (cnt === 2 && !(nUp && nDn) && !(nLf && nRt)) {
      let pts: Point2D[];
      if (nUp && nRt) {
        pts = [[cx - hw, y], [cx + hw, y], [cx + hw, cy - hw], [x + s, cy - hw], [x + s, cy + hw], [cx - hw + ch, cy + hw], [cx - hw, cy + hw - ch]];
      } else if (nRt && nDn) {
        pts = [[x + s, cy - hw], [x + s, cy + hw], [cx + hw, cy + hw], [cx + hw, y + s], [cx - hw, y + s], [cx - hw, cy - hw + ch], [cx - hw + ch, cy - hw]];
      } else if (nDn && nLf) {
        pts = [[cx + hw, y + s], [cx - hw, y + s], [cx - hw, cy + hw], [x, cy + hw], [x, cy - hw], [cx + hw - ch, cy - hw], [cx + hw, cy - hw + ch]];
      } else {
        pts = [[x, cy + hw], [x, cy - hw], [cx - hw, cy - hw], [cx - hw, y], [cx + hw, y], [cx + hw, cy + hw - ch], [cx + hw - ch, cy + hw]];
      }
      return { d: polyD(pts), extras };
    }
    const parts: string[] = [];
    if (nUp) parts.push(rectD(cx - hw, y, 2 * hw, s * 0.5 + hw * 0.1));
    if (nDn) parts.push(rectD(cx - hw, cy - hw * 0.1, 2 * hw, s * 0.5 + hw * 0.1));
    if (nLf) parts.push(rectD(x, cy - hw, s * 0.5 + hw * 0.1, 2 * hw));
    if (nRt) parts.push(rectD(cx - hw * 0.1, cy - hw, s * 0.5 + hw * 0.1, 2 * hw));
    if (cnt >= 3 || (nUp && nDn) || (nLf && nRt)) {
      parts.push(
        polyD([
          [cx - hw, cy - hw - ch * 0.5],
          [cx + hw, cy - hw - ch * 0.5],
          [cx + hw + ch * 0.5, cy - hw],
          [cx + hw + ch * 0.5, cy + hw],
          [cx + hw, cy + hw + ch * 0.5],
          [cx - hw, cy + hw + ch * 0.5],
          [cx - hw - ch * 0.5, cy + hw],
          [cx - hw - ch * 0.5, cy - hw],
        ])
      );
    }
    return { d: parts.join(' '), extras };
  }
  if (style === 'aztec_step') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt === 0) {
      return {
        d: [
          rectD(x + 0.04 * s, y + 0.32 * s, 0.92 * s, 0.36 * s),
          rectD(x + 0.32 * s, y + 0.04 * s, 0.36 * s, 0.92 * s),
          rectD(x + 0.18 * s, y + 0.18 * s, 0.64 * s, 0.64 * s),
        ].join(' '),
        extras,
      };
    }
    if (cnt === 1) {
      const ptsN: Point2D[] = [
        [0.03, 0.0],
        [0.97, 0.0],
        [0.97, 0.42],
        [0.82, 0.42],
        [0.82, 0.72],
        [0.68, 0.72],
        [0.68, 0.95],
        [0.32, 0.95],
        [0.32, 0.72],
        [0.18, 0.72],
        [0.18, 0.42],
        [0.03, 0.42],
      ];
      const rot = nUp ? 0 : nRt ? 90 : nDn ? 180 : 270;
      return {
        d: polyD(rotateUnitPts(ptsN, rot).map(([px, py]) => [x + px * s, y + py * s])),
        extras,
      };
    }
    if (cnt === 2 && !(nUp && nDn) && !(nLf && nRt)) {
      const ptsNe: Point2D[] = [
        [0.03, 0.0],
        [1.0, 0.0],
        [1.0, 0.97],
        [0.42, 0.97],
        [0.42, 0.82],
        [0.2, 0.82],
        [0.2, 0.6],
        [0.03, 0.6],
      ];
      const rot = nUp && nRt ? 0 : nRt && nDn ? 90 : nDn && nLf ? 180 : 270;
      return {
        d: polyD(rotateUnitPts(ptsNe, rot).map(([px, py]) => [x + px * s, y + py * s])),
        extras,
      };
    }
    const lx = nLf ? 0.0 : 0.03;
    const rx = nRt ? 1.0 : 0.97;
    const ty = nUp ? 0.0 : 0.03;
    const by = nDn ? 1.0 : 0.97;
    return { d: rectD(x + lx * s, y + ty * s, (rx - lx) * s, (by - ty) * s), extras };
  }
  if (style === 'bamboo_cane') {
    if (!(nUp || nRt || nDn || nLf)) {
      const deg = (row + col) % 2 === 0 ? -16 : 16;
      const rad = (deg * Math.PI) / 180;
      const ca = Math.cos(rad);
      const sa = Math.sin(rad);
      const rot = (px: number, py: number): Point2D => {
        const ux = px - 0.5;
        const uy = py - 0.5;
        return [x + (0.5 + ux * ca - uy * sa) * s, y + (0.5 + ux * sa + uy * ca) * s];
      };
      const p0 = rot(0.5, 0.07);
      const p1 = rot(0.86, 0.16);
      const p2 = rot(0.88, 0.84);
      const p3 = rot(0.5, 0.93);
      const q1 = rot(0.12, 0.84);
      const q2 = rot(0.14, 0.16);
      return {
        d:
          `M${fmt(p0[0])},${fmt(p0[1])}` +
          `C${fmt(p1[0])},${fmt(p1[1])} ${fmt(p2[0])},${fmt(p2[1])} ${fmt(p3[0])},${fmt(p3[1])}` +
          `C${fmt(q1[0])},${fmt(q1[1])} ${fmt(q2[0])},${fmt(q2[1])} ${fmt(p0[0])},${fmt(p0[1])}Z`,
        extras,
      };
    }
    const br = s * 0.42;
    const nh = s * 0.29;
    const parts = [circleD(cx, cy, br)];
    if (nUp) {
      parts.push(
        cmdsToSvgD([
          ['M', cx - nh, y],
          ['L', cx + nh, y],
          ['Q', cx + nh * 1.15, y + 0.28 * s, cx + br * 0.94, cy],
          ['L', cx - br * 0.94, cy],
          ['Q', cx - nh * 1.15, y + 0.28 * s, cx - nh, y],
          ['Z'],
        ])
      );
    }
    if (nDn) {
      parts.push(
        cmdsToSvgD([
          ['M', cx - br * 0.94, cy],
          ['L', cx + br * 0.94, cy],
          ['Q', cx + nh * 1.15, y + 0.72 * s, cx + nh, y + s],
          ['L', cx - nh, y + s],
          ['Q', cx - nh * 1.15, y + 0.72 * s, cx - br * 0.94, cy],
          ['Z'],
        ])
      );
    }
    if (nLf) {
      parts.push(
        cmdsToSvgD([
          ['M', x, cy - nh],
          ['Q', x + 0.28 * s, cy - nh * 1.15, cx, cy - br * 0.94],
          ['L', cx, cy + br * 0.94],
          ['Q', x + 0.28 * s, cy + nh * 1.15, x, cy + nh],
          ['Z'],
        ])
      );
    }
    if (nRt) {
      parts.push(
        cmdsToSvgD([
          ['M', cx, cy - br * 0.94],
          ['Q', x + 0.72 * s, cy - nh * 1.15, x + s, cy - nh],
          ['L', x + s, cy + nh],
          ['Q', x + 0.72 * s, cy + nh * 1.15, cx, cy + br * 0.94],
          ['Z'],
        ])
      );
    }
    return { d: parts.join(' '), extras };
  }
  if (style === 'hex_lock') {
    const g = s * 0.055;
    const bev = s * 0.21;
    const tab = s * 0.14;
    const parts = [
      polyD([
        [x + bev, y + g],
        [x + s - bev, y + g],
        [x + s - g, cy],
        [x + s - bev, y + s - g],
        [x + bev, y + s - g],
        [x + g, cy],
      ]),
    ];
    if (nRt) parts.push(polyD([[x + s - g, cy - tab], [x + s, cy - tab * 0.55], [x + s, cy + tab * 0.55], [x + s - g, cy + tab]]));
    if (nLf) parts.push(polyD([[x + g, cy - tab], [x, cy - tab * 0.55], [x, cy + tab * 0.55], [x + g, cy + tab]]));
    if (nUp) parts.push(polyD([[cx - tab * 1.15, y + g], [cx - tab * 0.7, y], [cx + tab * 0.7, y], [cx + tab * 1.15, y + g]]));
    if (nDn) parts.push(polyD([[cx - tab * 1.15, y + s - g], [cx - tab * 0.7, y + s], [cx + tab * 0.7, y + s], [cx + tab * 1.15, y + s - g]]));
    return { d: parts.join(' '), extras };
  }
  if (style === 'morse_pulse') {
    const bh = s * 0.7;
    const py0 = y + (s - bh) * 0.5;
    const r = bh * 0.5;
    const m = s * 0.08;
    if (!nLf && !nRt) return { d: roundedRectD(x + m, py0, s - 2 * m, bh, r, r, r, r), extras };
    if (nLf && nRt) return { d: rectD(x, py0, s, bh), extras };
    if (nRt) return { d: roundedRectD(x + m, py0, s - m, bh, r, 0, 0, r), extras };
    return { d: roundedRectD(x, py0, s - m, bh, 0, r, r, 0), extras };
  }
  if (style === 'origami_fold') {
    const g = 0.045;
    const p0 = g;
    const p1 = 1.0 - g;
    const nx = p0 + (p1 - p0) * 0.74;
    const ny = p0 + (p1 - p0) * 0.26;
    const rot = (row + col) % 2 === 0 ? 0 : 180;
    const bodyU = rotateUnitPts([[p0, p0], [p1, p0], [nx, ny], [p1, p1], [p0, p1]], rot);
    const flapU = rotateUnitPts([[p1, p0], [p1, p1], [nx, ny]], rot);
    const flapPtsStr = flapU.map(([px, py]) => `${fmt(x + px * s)},${fmt(y + py * s)}`).join(' ');
    extras.push(`<polygon points="${flapPtsStr}" fill="__QR_FG_PAINT__" fill-opacity="0.72"/>`);
    return { d: polyD(bodyU.map(([px, py]) => [x + px * s, y + py * s])), extras };
  }
  if (style === 'liquid_mercury') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt === 0) return { d: circleD(cx, cy, s * 0.42), extras };
    if (cnt === 1) {
      const rot = nUp ? 0 : nRt ? 90 : nDn ? 180 : 270;
      return {
        d: polyD(rotateUnitPts(evalLiquidMercuryCap(), rot).map(([px, py]) => [x + px * s, y + py * s])),
        extras,
      };
    }
    const hw = 0.34 * s;
    const neck = 0.28 * s;
    const parts = [circleD(cx, cy, 0.43 * s)];
    if (nUp) parts.push(cmdsToSvgD([['M', cx - hw, y], ['L', cx + hw, y], ['Q', cx + neck, y + 0.25 * s, cx + hw, cy], ['L', cx - hw, cy], ['Q', cx - neck, y + 0.25 * s, cx - hw, y], ['Z']]));
    if (nDn) parts.push(cmdsToSvgD([['M', cx - hw, cy], ['L', cx + hw, cy], ['Q', cx + neck, y + 0.75 * s, cx + hw, y + s], ['L', cx - hw, y + s], ['Q', cx - neck, y + 0.75 * s, cx - hw, cy], ['Z']]));
    if (nLf) parts.push(cmdsToSvgD([['M', x, cy - hw], ['Q', x + 0.25 * s, cy - neck, cx, cy - hw], ['L', cx, cy + hw], ['Q', x + 0.25 * s, cy + neck, x, cy + hw], ['Z']]));
    if (nRt) parts.push(cmdsToSvgD([['M', cx, cy - hw], ['Q', x + 0.75 * s, cy - neck, x + s, cy - hw], ['L', x + s, cy + hw], ['Q', x + 0.75 * s, cy + neck, cx, cy + hw], ['Z']]));
    if (nUp && nRt) parts.push(cmdsToSvgD([['M', cx + hw, y], ['Q', cx + hw, cy - hw, x + s, cy - hw], ['L', x + s, cy], ['L', cx, cy], ['L', cx, y], ['Z']]));
    if (nRt && nDn) parts.push(cmdsToSvgD([['M', x + s, cy + hw], ['Q', cx + hw, cy + hw, cx + hw, y + s], ['L', cx, y + s], ['L', cx, cy], ['L', x + s, cy], ['Z']]));
    if (nDn && nLf) parts.push(cmdsToSvgD([['M', cx - hw, y + s], ['Q', cx - hw, cy + hw, x, cy + hw], ['L', x, cy], ['L', cx, cy], ['L', cx, y + s], ['Z']]));
    if (nLf && nUp) parts.push(cmdsToSvgD([['M', x, cy - hw], ['Q', cx - hw, cy - hw, cx - hw, y], ['L', cx, y], ['L', cx, cy], ['L', x, cy], ['Z']]));
    return { d: parts.join(' '), extras };
  }
  if (style === 'deco_finial') {
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt === 0) {
      const pts: Point2D[] = [[0.34, 0.05], [0.66, 0.05], [0.95, 0.34], [0.95, 0.66], [0.66, 0.95], [0.34, 0.95], [0.05, 0.66], [0.05, 0.34]];
      return { d: polyD(pts.map(([px, py]) => [x + px * s, y + py * s])), extras };
    }
    if (cnt === 1) {
      const ptsN: Point2D[] = [[0.1, 0.0], [0.9, 0.0], [0.9, 0.34], [0.76, 0.52], [0.76, 0.68], [0.5, 0.96], [0.24, 0.68], [0.24, 0.52], [0.1, 0.34]];
      const rot = nUp ? 0 : nRt ? 90 : nDn ? 180 : 270;
      return { d: polyD(rotateUnitPts(ptsN, rot).map(([px, py]) => [x + px * s, y + py * s])), extras };
    }
    if (cnt === 2 && !(nUp && nDn) && !(nLf && nRt)) {
      const ptsNe: Point2D[] = [[0.1, 0.0], [0.9, 0.0], [0.9, 0.1], [1.0, 0.1], [1.0, 0.9], [0.46, 0.9], [0.32, 0.78], [0.22, 0.68], [0.1, 0.54]];
      const rot = nUp && nRt ? 0 : nRt && nDn ? 90 : nDn && nLf ? 180 : 270;
      return { d: polyD(rotateUnitPts(ptsNe, rot).map(([px, py]) => [x + px * s, y + py * s])), extras };
    }
    const lx = nLf ? 0.0 : 0.1;
    const rx = nRt ? 1.0 : 0.9;
    const ty = nUp ? 0.0 : 0.1;
    const by = nDn ? 1.0 : 0.9;
    return { d: rectD(x + lx * s, y + ty * s, (rx - lx) * s, (by - ty) * s), extras };
  }
  if (style === 'woven_loom') {
    const wb = s * 0.72;
    const off = (s - wb) * 0.5;
    const seam = s * 0.065;
    const cnt = Number(nUp) + Number(nDn) + Number(nRt) + Number(nLf);
    if (cnt === 0) {
      const g = s * 0.12;
      const r = s * 0.14;
      return { d: roundedRectD(x + g, y + g, s - 2 * g, s - 2 * g, r, r, r, r), extras };
    }
    const hasH = nLf || nRt;
    const hasV = nUp || nDn;
    const hx0 = nLf ? x : x + off;
    const hx1 = nRt ? x + s : x + s - off;
    const vy0 = nUp ? y : y + off;
    const vy1 = nDn ? y + s : y + s - off;
    if (hasH && !hasV) {
      const rc = nLf && nRt ? 0.0 : s * 0.1;
      return {
        d: roundedRectD(hx0, y + off, hx1 - hx0, wb, nLf ? 0 : rc, nRt ? 0 : rc, nRt ? 0 : rc, nLf ? 0 : rc),
        extras,
      };
    }
    if (hasV && !hasH) {
      const rc = nUp && nDn ? 0.0 : s * 0.1;
      return {
        d: roundedRectD(x + off, vy0, wb, vy1 - vy0, nUp ? 0 : rc, nUp ? 0 : rc, nDn ? 0 : rc, nDn ? 0 : rc),
        extras,
      };
    }
    const horizOver = (row + col) % 2 === 0;
    const parts: string[] = [];
    if (horizOver) {
      parts.push(rectD(hx0, y + off, hx1 - hx0, wb));
      if (nUp && off - seam > 0) parts.push(rectD(x + off, y, wb, off - seam));
      if (nDn && off - seam > 0) parts.push(rectD(x + off, y + s - off + seam, wb, off - seam));
    } else {
      parts.push(rectD(x + off, vy0, wb, vy1 - vy0));
      if (nLf && off - seam > 0) parts.push(rectD(x, y + off, off - seam, wb));
      if (nRt && off - seam > 0) parts.push(rectD(x + s - off + seam, y + off, off - seam, wb));
    }
    return { d: parts.join(' '), extras };
  }
  if (style === 'swiss_bridge') {
    const cr = s * 0.39;
    const hw = s * 0.2;
    const parts = [circleD(cx, cy, cr)];
    if (nUp) parts.push(polyD([[cx - hw, y], [cx + hw, y], [cx + hw * 1.18, cy], [cx - hw * 1.18, cy]]));
    if (nDn) parts.push(polyD([[cx - hw * 1.18, cy], [cx + hw * 1.18, cy], [cx + hw, y + s], [cx - hw, y + s]]));
    if (nLf) parts.push(polyD([[x, cy - hw], [cx, cy - hw * 1.18], [cx, cy + hw * 1.18], [x, cy + hw]]));
    if (nRt) parts.push(polyD([[cx, cy - hw * 1.18], [x + s, cy - hw], [x + s, cy + hw], [cx, cy + hw * 1.18]]));
    return { d: parts.join(' '), extras };
  }

  return { d: rectD(x, y, s, s), extras };
}

/**
 * Builds a single combined SVG `<path d="...">` string (suitable for `fill-rule="nonzero"`
 * and `userSpaceOnUse` gradient fills) for all active QR modules, plus optional accent layers.
 */
export function buildDotsSvgPath(
  modules: ReadonlyArray<ReadonlyArray<boolean>>,
  dotStyle: string,
  boxSize: number,
  offX: number,
  offY: number,
  options: {
    clearMask?: ReadonlyArray<ReadonlyArray<boolean>> | null;
    skipFinders?: boolean;
  } = {}
): { d: string; accents: string[] } {
  const rows = modules.length;
  const cols = rows > 0 ? modules[0].length : 0;
  const skipFinders = options.skipFinders !== false;
  const clearMask = options.clearMask || null;

  const dChunks: string[] = [];
  const accents: string[] = [];

  const isFinder = (r: number, c: number) =>
    skipFinders && ((r < 7 && c < 7) || (r < 7 && c >= cols - 7) || (r >= rows - 7 && c < 7));

  const isActive = (r: number, c: number) => {
    if (r < 0 || c < 0 || r >= rows || c >= modules[r].length) return false;
    if (clearMask && clearMask[r][c]) return false;
    return Boolean(modules[r][c]);
  };

  for (let r = 0; r < rows; r++) {
    const rowLen = modules[r].length;
    for (let c = 0; c < rowLen; c++) {
      if (isFinder(r, c) || !isActive(r, c)) continue;
      const cell = singleCellDotD(
        dotStyle,
        offX + c * boxSize,
        offY + r * boxSize,
        boxSize,
        r,
        c,
        isActive(r - 1, c),
        isActive(r + 1, c),
        isActive(r, c - 1),
        isActive(r, c + 1)
      );
      if (cell.d) dChunks.push(cell.d);
      if (cell.extras.length > 0) accents.push(...cell.extras);
    }
  }

  return { d: dChunks.join(' '), accents };
}
