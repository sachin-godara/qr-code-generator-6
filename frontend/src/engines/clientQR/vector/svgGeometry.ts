/**
 * Shared pure SVG path primitive helpers, color sanitizer, deterministic deckled-rect PRNG,
 * and 2D quad inset solver (zero DOM/React/NumPy imports; safe inside Web Workers).
 */

export type Point2D = readonly [number, number];

export type SvgPathCmd =
  | ['M', number, number]
  | ['L', number, number]
  | ['C', number, number, number, number, number, number]
  | ['Q', number, number, number, number]
  | ['Z'];

const SAFE_CSS_COLORS = new Set([
  'black',
  'white',
  'red',
  'green',
  'blue',
  'yellow',
  'orange',
  'purple',
  'gray',
  'grey',
  'transparent',
]);

export function fmt(v: number): string {
  const s = v.toFixed(3).replace(/\.?0+$/, '');
  return s === '' || s === '-0' ? '0' : s;
}

export function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function rgbToHex(rgb: readonly [number, number, number]): string {
  const toHex = (c: number) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0');
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`;
}

/**
 * Sanitizes color strings to prevent XML/SVG attribute injection.
 * Mirrors backend `qr_engine.sanitize_svg_color`.
 */
export function sanitizeSvgColor(colorStr: string | undefined | null, fallback = '#000000'): string {
  if (!colorStr || typeof colorStr !== 'string') return fallback;
  const s = colorStr.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
  if (/^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*[\d.]+\s*)?\)$/.test(s)) return s;
  if (/^[a-zA-Z]{3,20}$/.test(s) && SAFE_CSS_COLORS.has(s.toLowerCase())) return s;
  return fallback;
}

export function cmdsToSvgD(
  cmds: ReadonlyArray<SvgPathCmd>,
  scale = 1.0,
  offX = 0.0,
  offY = 0.0
): string {
  const tokens: string[] = [];
  for (const cmd of cmds) {
    const op = cmd[0];
    if (op === 'M') {
      tokens.push(`M${fmt(offX + cmd[1] * scale)},${fmt(offY + cmd[2] * scale)}`);
    } else if (op === 'L') {
      tokens.push(`L${fmt(offX + cmd[1] * scale)},${fmt(offY + cmd[2] * scale)}`);
    } else if (op === 'C') {
      tokens.push(
        `C${fmt(offX + cmd[1] * scale)},${fmt(offY + cmd[2] * scale)} ` +
          `${fmt(offX + cmd[3] * scale)},${fmt(offY + cmd[4] * scale)} ` +
          `${fmt(offX + cmd[5] * scale)},${fmt(offY + cmd[6] * scale)}`
      );
    } else if (op === 'Q') {
      tokens.push(
        `Q${fmt(offX + cmd[1] * scale)},${fmt(offY + cmd[2] * scale)} ` +
          `${fmt(offX + cmd[3] * scale)},${fmt(offY + cmd[4] * scale)}`
      );
    } else if (op === 'Z') {
      tokens.push('Z');
    }
  }
  return tokens.join(' ');
}

export function rectD(x: number, y: number, w: number, h: number, reverse = false): string {
  if (reverse) {
    return `M${fmt(x)},${fmt(y)}v${fmt(h)}h${fmt(w)}v${fmt(-h)}Z`;
  }
  return `M${fmt(x)},${fmt(y)}h${fmt(w)}v${fmt(h)}h${fmt(-w)}Z`;
}

export function roundedRectD(
  x: number,
  y: number,
  w: number,
  h: number,
  rTl: number,
  rTr: number,
  rBr: number,
  rBl: number,
  reverse = false
): string {
  const maxR = Math.min(w, h) * 0.5;
  const rtl = Math.max(0.0, Math.min(maxR, rTl));
  const rtr = Math.max(0.0, Math.min(maxR, rTr));
  const rbr = Math.max(0.0, Math.min(maxR, rBr));
  const rbl = Math.max(0.0, Math.min(maxR, rBl));
  const k = 0.5522847498;
  const x2 = x + w;
  const y2 = y + h;

  if (!reverse) {
    const pts: string[] = [`M${fmt(x + rtl)},${fmt(y)}`];
    pts.push(`L${fmt(x2 - rtr)},${fmt(y)}`);
    if (rtr > 0) {
      const c = rtr * k;
      pts.push(`C${fmt(x2 - rtr + c)},${fmt(y)} ${fmt(x2)},${fmt(y + rtr - c)} ${fmt(x2)},${fmt(y + rtr)}`);
    }
    pts.push(`L${fmt(x2)},${fmt(y2 - rbr)}`);
    if (rbr > 0) {
      const c = rbr * k;
      pts.push(`C${fmt(x2)},${fmt(y2 - rbr + c)} ${fmt(x2 - rbr + c)},${fmt(y2)} ${fmt(x2 - rbr)},${fmt(y2)}`);
    }
    pts.push(`L${fmt(x + rbl)},${fmt(y2)}`);
    if (rbl > 0) {
      const c = rbl * k;
      pts.push(`C${fmt(x + rbl - c)},${fmt(y2)} ${fmt(x)},${fmt(y2 - rbl + c)} ${fmt(x)},${fmt(y2 - rbl)}`);
    }
    pts.push(`L${fmt(x)},${fmt(y + rtl)}`);
    if (rtl > 0) {
      const c = rtl * k;
      pts.push(`C${fmt(x)},${fmt(y + rtl - c)} ${fmt(x + rtl - c)},${fmt(y)} ${fmt(x + rtl)},${fmt(y)}`);
    }
    pts.push('Z');
    return pts.join(' ');
  }

  // Counter-clockwise winding for clean fill-rule="evenodd" cutouts
  const pts: string[] = [`M${fmt(x + rtl)},${fmt(y)}`];
  if (rtl > 0) {
    const c = rtl * k;
    pts.push(`C${fmt(x + rtl - c)},${fmt(y)} ${fmt(x)},${fmt(y + rtl - c)} ${fmt(x)},${fmt(y + rtl)}`);
  }
  pts.push(`L${fmt(x)},${fmt(y2 - rbl)}`);
  if (rbl > 0) {
    const c = rbl * k;
    pts.push(`C${fmt(x)},${fmt(y2 - rbl + c)} ${fmt(x + rbl - c)},${fmt(y2)} ${fmt(x + rbl)},${fmt(y2)}`);
  }
  pts.push(`L${fmt(x2 - rbr)},${fmt(y2)}`);
  if (rbr > 0) {
    const c = rbr * k;
    pts.push(`C${fmt(x2 - rbr + c)},${fmt(y2)} ${fmt(x2)},${fmt(y2 - rbr + c)} ${fmt(x2)},${fmt(y2 - rbr)}`);
  }
  pts.push(`L${fmt(x2)},${fmt(y + rtr)}`);
  if (rtr > 0) {
    const c = rtr * k;
    pts.push(`C${fmt(x2)},${fmt(y + rtr - c)} ${fmt(x2 - rtr + c)},${fmt(y)} ${fmt(x2 - rtr)},${fmt(y)}`);
  }
  pts.push('Z');
  return pts.join(' ');
}

export function circleD(cx: number, cy: number, r: number, reverse = false): string {
  if (r <= 0) return '';
  const sweep = reverse ? '0' : '1';
  return (
    `M${fmt(cx + r)},${fmt(cy)}` +
    `A${fmt(r)},${fmt(r)} 0 1 ${sweep} ${fmt(cx - r)},${fmt(cy)}` +
    `A${fmt(r)},${fmt(r)} 0 1 ${sweep} ${fmt(cx + r)},${fmt(cy)}Z`
  );
}

export function ellipseD(cx: number, cy: number, rx: number, ry: number, reverse = false): string {
  if (rx <= 0 || ry <= 0) return '';
  const sweep = reverse ? '0' : '1';
  return (
    `M${fmt(cx + rx)},${fmt(cy)}` +
    `A${fmt(rx)},${fmt(ry)} 0 1 ${sweep} ${fmt(cx - rx)},${fmt(cy)}` +
    `A${fmt(rx)},${fmt(ry)} 0 1 ${sweep} ${fmt(cx + rx)},${fmt(cy)}Z`
  );
}

export function polyD(pts: ReadonlyArray<Point2D>): string {
  if (pts.length < 2) return '';
  const head = `M${fmt(pts[0][0])},${fmt(pts[0][1])}`;
  let rest = '';
  for (let i = 1; i < pts.length; i++) {
    rest += `L${fmt(pts[i][0])},${fmt(pts[i][1])}`;
  }
  return `${head}${rest}Z`;
}

export function squircleD(
  x: number,
  y: number,
  w: number,
  h: number,
  insetFrac = 0.04,
  ctrl = 0.05
): string {
  const padX = w * insetFrac;
  const padY = h * insetFrac;
  const x0 = x + padX;
  const y0 = y + padY;
  const x1 = x + w - padX;
  const y1 = y + h - padY;
  const xm = (x0 + x1) * 0.5;
  const ym = (y0 + y1) * 0.5;
  const cw = w * ctrl;
  const ch = h * ctrl;
  return (
    `M${fmt(xm)},${fmt(y0)} ` +
    `C${fmt(x1 - cw)},${fmt(y0)} ${fmt(x1)},${fmt(y0 + ch)} ${fmt(x1)},${fmt(ym)} ` +
    `C${fmt(x1)},${fmt(y1 - ch)} ${fmt(x1 - cw)},${fmt(y1)} ${fmt(xm)},${fmt(y1)} ` +
    `C${fmt(x0 + cw)},${fmt(y1)} ${fmt(x0)},${fmt(y1 - ch)} ${fmt(x0)},${fmt(ym)} ` +
    `C${fmt(x0)},${fmt(y0 + ch)} ${fmt(x0 + cw)},${fmt(y0)} ${fmt(xm)},${fmt(y0)}Z`
  );
}

/**
 * Pure 2D vector inset of a convex CW quad by perpendicular distance `t` on all 4 edges.
 * Zero-NumPy equivalent of `eye_frames._inset_quad`.
 */
export function insetQuad(pts: ReadonlyArray<Point2D>, t: number): Point2D[] {
  const n = pts.length;
  const lines: Array<{ px: number; py: number; dx: number; dy: number }> = [];

  for (let i = 0; i < n; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const ex = p2[0] - p1[0];
    const ey = p2[1] - p1[1];
    const len = Math.hypot(ex, ey) || 1;
    const nx = -ey / len;
    const ny = ex / len;
    lines.push({
      px: p1[0] + nx * t,
      py: p1[1] + ny * t,
      dx: ex,
      dy: ey,
    });
  }

  const res: Point2D[] = [];
  for (let i = 0; i < n; i++) {
    const l1 = lines[(i - 1 + n) % n];
    const l2 = lines[i];
    // Solve l1.p + u * l1.d = l2.p + v * l2.d
    const det = l1.dx * (-l2.dy) - l1.dy * (-l2.dx);
    if (Math.abs(det) < 1e-9) {
      res.push([l2.px, l2.py]);
      continue;
    }
    const rhsX = l2.px - l1.px;
    const rhsY = l2.py - l1.py;
    const u = (rhsX * (-l2.dy) - rhsY * (-l2.dx)) / det;
    res.push([l1.px + u * l1.dx, l1.py + u * l1.dy]);
  }
  return res;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fnv1aHash32(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function valueNoise1D(length: number, frequency: number, amplitude: number, seedOffset: number): number[] {
  const rng = mulberry32(seedOffset);
  const count = Math.floor(frequency) + 2;
  const points: number[] = [];
  for (let i = 0; i < count; i++) {
    points.push((rng() * 2 - 1) * amplitude);
  }
  const result: number[] = [];
  for (let i = 0; i < length; i++) {
    const t = (i / length) * frequency;
    const idx = Math.floor(t);
    const frac = t - idx;
    const smooth = frac * frac * (3 - 2 * frac);
    const val = idx + 1 < points.length ? points[idx] * (1 - smooth) + points[idx + 1] * smooth : points[idx];
    result.push(val);
  }
  return result;
}

function fractalNoise1D(
  length: number,
  freq1: number,
  amp1: number,
  freq2: number,
  amp2: number,
  seedOffset: number
): number[] {
  const n1 = valueNoise1D(length, freq1, amp1, seedOffset);
  const n2 = valueNoise1D(length, freq2, amp2, seedOffset + 100);
  return n1.map((a, idx) => a + n2[idx]);
}

export function generateDeckledRect(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segments: number,
  freq1: number,
  amp1: number,
  freq2: number,
  amp2: number,
  seed: number
): Point2D[] {
  const points: Point2D[] = [];
  const addEdge = (sx: number, sy: number, ex: number, ey: number, noiseArr: number[]) => {
    for (let i = 0; i < segments; i++) {
      const t = i / segments;
      const x = sx + t * (ex - sx);
      const y = sy + t * (ey - sy);
      const n = noiseArr[i];
      if (sx === ex) {
        points.push([x + (sy < ey ? n : -n), y]);
      } else {
        points.push([x, y + (sx < ex ? n : -n)]);
      }
    }
  };

  addEdge(x0, y0, x1, y0, fractalNoise1D(segments, freq1, amp1, freq2, amp2, seed));
  addEdge(x1, y0, x1, y1, fractalNoise1D(segments, freq1, amp1, freq2, amp2, seed + 1));
  addEdge(x1, y1, x0, y1, fractalNoise1D(segments, freq1, amp1, freq2, amp2, seed + 2));
  addEdge(x0, y1, x0, y0, fractalNoise1D(segments, freq1, amp1, freq2, amp2, seed + 3));
  return points;
}
