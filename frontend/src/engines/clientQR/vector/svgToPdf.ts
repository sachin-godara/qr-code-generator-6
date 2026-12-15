/**
 * Client-Side Pure-Vector & High-DPI Print PDF Engine (Phase 4).
 *
 * Uses dynamic imports of `pdf-lib` + `@pdf-lib/fontkit` so PDF machinery stays in a
 * lazy-loaded chunk (+0 KB on initial page load) and runs cleanly in both main thread
 * and Web Workers (`WorkerGlobalScope`, zero DOM dependencies).
 *
 * Pure Vector PDF mode translates Phase 2 & 3 SVG markup (<path>, <rect>, <circle>,
 * <ellipse>, <polygon>, <polyline>, <line>, <clipPath>, <mask>, <linearGradient>,
 * <radialGradient>, and <text>) directly into native PDF vector operators, /Shading
 * patterns, /SMask cutouts, and subsetted TrueType typography at 300 DPI print dimensions.
 */

import type { QRSettings } from '@/types/qr';
import { resolveStudioFontSpec } from '@/data/studioFontManifest';
import { fmt } from './svgGeometry';
import { buildPureVectorQrSvg, type PureVectorSvgOptions } from './svgBuilder';

export interface PdfExportOptions extends PureVectorSvgOptions {
  /** Print DPI used to convert SVG viewBox units into physical PDF points (`pt = vb * 72 / dpi`). Default: 300. */
  dpi?: number;
  /** Pre-fetched raw TTF bytes keyed by lower-case font family name (or manifest path). */
  fontBuffers?: Record<string, ArrayBuffer>;
}

type Matrix2D = [number, number, number, number, number, number];

interface GradientStopSpec {
  offset: number;
  rgb01: [number, number, number];
  alpha: number;
}

interface GradientDefSpec {
  kind: 'linear' | 'radial';
  gradientUnits: 'userSpaceOnUse' | 'objectBoundingBox';
  coords: number[]; // linear: [x1,y1,x2,y2]; radial: [fx,fy,r0,cx,cy,r1]
  gradientTransform: Matrix2D | null;
  stops: GradientStopSpec[];
}

interface SvgXmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: SvgXmlNode[];
  textContent: string;
}

interface PdfGraphicState {
  ctm: Matrix2D;
  fill?: string;
  fillOpacity?: number;
  fillRule?: 'nonzero' | 'evenodd';
  stroke?: string;
  strokeWidth?: number;
  strokeOpacity?: number;
  strokeLinecap?: string;
  strokeLinejoin?: string;
  strokeDasharray?: number[];
  opacity?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  fontStyle?: string;
  textAnchor?: string;
  dominantBaseline?: string;
}

const IDENTITY: Matrix2D = [1, 0, 0, 1, 0, 0];

function mulMat(m1: Matrix2D, m2: Matrix2D): Matrix2D {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function unescapeXml(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function parseSvgTransform(raw: string | undefined): Matrix2D | null {
  if (!raw || !raw.trim()) return null;
  const cmdRe = /(translate|scale|rotate|skewX|skewY|matrix)\s*\(([^)]*)\)/gi;
  let cur: Matrix2D = IDENTITY;
  let matched = false;
  let m: RegExpExecArray | null;
  while ((m = cmdRe.exec(raw)) !== null) {
    matched = true;
    const op = m[1].toLowerCase();
    const nums = m[2]
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number)
      .filter(Number.isFinite);

    let next: Matrix2D = IDENTITY;
    if (op === 'translate' && nums.length >= 1) {
      next = [1, 0, 0, 1, nums[0], nums[1] ?? 0];
    } else if (op === 'scale' && nums.length >= 1) {
      const sx = nums[0];
      const sy = nums[1] ?? sx;
      next = [sx, 0, 0, sy, 0, 0];
    } else if (op === 'rotate' && nums.length >= 1) {
      const rad = (nums[0] * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      if (nums.length >= 3) {
        const cx = nums[1];
        const cy = nums[2];
        next = mulMat(mulMat([1, 0, 0, 1, cx, cy], [c, s, -s, c, 0, 0]), [1, 0, 0, 1, -cx, -cy]);
      } else {
        next = [c, s, -s, c, 0, 0];
      }
    } else if (op === 'matrix' && nums.length >= 6) {
      next = [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]];
    } else if (op === 'skewx' && nums.length >= 1) {
      next = [1, 0, Math.tan((nums[0] * Math.PI) / 180), 1, 0, 0];
    } else if (op === 'skewy' && nums.length >= 1) {
      next = [1, Math.tan((nums[0] * Math.PI) / 180), 0, 1, 0, 0];
    }
    cur = mulMat(cur, next);
  }
  return matched ? cur : null;
}

function parseColorRgb01(raw: string | undefined): { rgb01: [number, number, number] | null; alpha: number } {
  if (!raw) return { rgb01: null, alpha: 1 };
  const s = raw.trim().toLowerCase();
  if (!s || s === 'none' || s === 'transparent') return { rgb01: null, alpha: 0 };

  if (s.startsWith('#')) {
    const h = s.slice(1);
    if (h.length === 3 && /^[0-9a-f]{3}$/.test(h)) {
      return {
        rgb01: [
          parseInt(h[0] + h[0], 16) / 255,
          parseInt(h[1] + h[1], 16) / 255,
          parseInt(h[2] + h[2], 16) / 255,
        ],
        alpha: 1,
      };
    }
    if (h.length === 6 && /^[0-9a-f]{6}$/.test(h)) {
      return {
        rgb01: [
          parseInt(h.slice(0, 2), 16) / 255,
          parseInt(h.slice(2, 4), 16) / 255,
          parseInt(h.slice(4, 6), 16) / 255,
        ],
        alpha: 1,
      };
    }
    if (h.length === 8 && /^[0-9a-f]{8}$/.test(h)) {
      return {
        rgb01: [
          parseInt(h.slice(0, 2), 16) / 255,
          parseInt(h.slice(2, 4), 16) / 255,
          parseInt(h.slice(4, 6), 16) / 255,
        ],
        alpha: parseInt(h.slice(6, 8), 16) / 255,
      };
    }
  }

  const m = s.match(
    /^rgba?\(\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/
  );
  if (m) {
    const comp = (t: string) => Math.max(0, Math.min(1, t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t) / 255));
    let a = 1;
    if (m[4] !== undefined) {
      a = Math.max(0, Math.min(1, m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])));
    }
    return { rgb01: [comp(m[1]), comp(m[2]), comp(m[3])], alpha: a };
  }

  const named: Record<string, [number, number, number]> = {
    black: [0, 0, 0],
    white: [1, 1, 1],
    red: [1, 0, 0],
    green: [0, 128 / 255, 0],
    blue: [0, 0, 1],
    currentcolor: [0, 0, 0],
  };
  if (s in named) return { rgb01: named[s], alpha: 1 };
  return { rgb01: [0, 0, 0], alpha: 1 };
}

function parseXmlTree(svgMarkup: string): SvgXmlNode | null {
  const tokenRe = /<(\/?)([A-Za-z_][A-Za-z0-9_:-]*)([^>]*?)(\/?)\s*>|([^<]+)/g;
  const stack: SvgXmlNode[] = [];
  let root: SvgXmlNode | null = null;
  let tok: RegExpExecArray | null;

  const parseAttrs = (raw: string): Record<string, string> => {
    const attrs: Record<string, string> = {};
    const attrRe = /([A-Za-z_:][A-Za-z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let am: RegExpExecArray | null;
    while ((am = attrRe.exec(raw)) !== null) {
      attrs[am[1]] = unescapeXml(am[2] !== undefined ? am[2] : am[3] || '');
    }
    return attrs;
  };

  while ((tok = tokenRe.exec(svgMarkup)) !== null) {
    if (tok[5] !== undefined) {
      if (stack.length > 0) {
        stack[stack.length - 1].textContent += unescapeXml(tok[5]);
      }
      continue;
    }

    const isClose = tok[1] === '/';
    const tag = tok[2];
    const rawAttrs = tok[3] || '';
    const selfClose = tok[4] === '/';

    if (isClose) {
      while (stack.length > 0) {
        const popped = stack.pop()!;
        if (popped.tag === tag) break;
      }
      continue;
    }

    const node: SvgXmlNode = {
      tag,
      attrs: parseAttrs(rawAttrs),
      children: [],
      textContent: '',
    };
    if (stack.length > 0) {
      stack[stack.length - 1].children.push(node);
    } else if (!root) {
      root = node;
    }
    if (!selfClose) {
      stack.push(node);
    }
  }
  return root;
}

function svgArcToCubics(
  x1: number,
  y1: number,
  rxIn: number,
  ryIn: number,
  phiDeg: number,
  largeArc: boolean,
  sweep: boolean,
  x2: number,
  y2: number
): Array<[number, number, number, number, number, number]> {
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) return [];
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx < 1e-6 || ry < 1e-6) {
    return [[x1, y1, x2, y2, x2, y2]];
  }

  const phi = ((phiDeg % 360) * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx2 = (x1 - x2) * 0.5;
  const dy2 = (y1 - y2) * 0.5;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  const rxSq = rx * rx;
  const rySq = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;
  const lambda = x1pSq / rxSq + y1pSq / rySq;
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rx *= s;
    ry *= s;
  }

  const r2x = rx * rx;
  const r2y = ry * ry;
  const num = Math.max(0, r2x * r2y - r2x * y1pSq - r2y * x1pSq);
  const den = r2x * y1pSq + r2y * x1pSq;
  const factor = den > 1e-12 ? Math.sqrt(num / den) * (largeArc === sweep ? -1 : 1) : 0;

  const cxp = (factor * rx * y1p) / ry;
  const cyp = (-factor * ry * x1p) / rx;

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) * 0.5;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) * 0.5;

  const vecAngle = (ux: number, uy: number, vx: number, vy: number) => {
    const sign = ux * vy - uy * vx < 0 ? -1 : 1;
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const cos = len > 1e-12 ? Math.max(-1, Math.min(1, dot / len)) : 1;
    return sign * Math.acos(cos);
  };

  const theta1 = vecAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = vecAngle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && dTheta > 0) dTheta -= Math.PI * 2;
  if (sweep && dTheta < 0) dTheta += Math.PI * 2;

  const segments = Math.max(1, Math.ceil(Math.abs(dTheta) / (Math.PI * 0.5)));
  const segAngle = dTheta / segments;
  const alpha = (4 / 3) * Math.tan(segAngle * 0.25);

  const mapPt = (px: number, py: number): [number, number] => [
    cx + cosPhi * px - sinPhi * py,
    cy + sinPhi * px + cosPhi * py,
  ];

  const cubics: Array<[number, number, number, number, number, number]> = [];
  for (let i = 0; i < segments; i++) {
    const t1 = theta1 + i * segAngle;
    const t2 = t1 + segAngle;
    const c1 = Math.cos(t1);
    const s1 = Math.sin(t1);
    const c2 = Math.cos(t2);
    const s2 = Math.sin(t2);

    const p1x = rx * c1;
    const p1y = ry * s1;
    const p2x = rx * c2;
    const p2y = ry * s2;

    const cp1 = mapPt(p1x - alpha * rx * s1, p1y + alpha * ry * c1);
    const cp2 = mapPt(p2x + alpha * rx * s2, p2y - alpha * ry * c2);
    const end = mapPt(p2x, p2y);
    cubics.push([cp1[0], cp1[1], cp2[0], cp2[1], end[0], end[1]]);
  }
  return cubics;
}

type PathSegmentOp =
  | { type: 'M'; x: number; y: number }
  | { type: 'L'; x: number; y: number }
  | { type: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { type: 'Z' };

function parseSvgPathSegments(d: string): PathSegmentOp[] {
  const len = d.length;
  const ops: PathSegmentOp[] = [];
  let pos = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCpX = 0;
  let lastCpY = 0;
  let lastCmd = '';

  const skipSep = () => {
    while (pos < len) {
      const ch = d[pos];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === ',') pos++;
      else break;
    }
  };
  const nextNum = (): number => {
    skipSep();
    const rest = d.slice(pos);
    const m = rest.match(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
    if (!m) return 0;
    pos += m[0].length;
    return parseFloat(m[0]);
  };
  const nextFlag = (): boolean => {
    skipSep();
    if (pos < len && (d[pos] === '0' || d[pos] === '1')) {
      return d[pos++] === '1';
    }
    return nextNum() !== 0;
  };
  const hasMoreNumbers = (): boolean => {
    skipSep();
    if (pos >= len) return false;
    const ch = d[pos];
    return (ch >= '0' && ch <= '9') || ch === '.' || ch === '+' || ch === '-';
  };

  while (pos < len) {
    skipSep();
    if (pos >= len) break;
    const ch = d[pos];
    if ((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z')) {
      cmd = d[pos++];
      if (cmd === 'Z' || cmd === 'z') {
        ops.push({ type: 'Z' });
        cx = sx;
        cy = sy;
        lastCmd = cmd;
        continue;
      }
    } else if (!cmd) {
      pos++;
      continue;
    } else if (!hasMoreNumbers()) {
      pos++;
      continue;
    }

    const rel = cmd === cmd.toLowerCase();
    const uc = cmd.toUpperCase();

    if (uc === 'M') {
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      ops.push({ type: 'M', x, y });
      cx = sx = x;
      cy = sy = y;
      lastCmd = cmd;
      cmd = rel ? 'l' : 'L';
    } else if (uc === 'L') {
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      ops.push({ type: 'L', x, y });
      cx = x;
      cy = y;
      lastCmd = cmd;
    } else if (uc === 'H') {
      const x = nextNum() + (rel ? cx : 0);
      ops.push({ type: 'L', x, y: cy });
      cx = x;
      lastCmd = cmd;
    } else if (uc === 'V') {
      const y = nextNum() + (rel ? cy : 0);
      ops.push({ type: 'L', x: cx, y });
      cy = y;
      lastCmd = cmd;
    } else if (uc === 'C') {
      const x1 = nextNum() + (rel ? cx : 0);
      const y1 = nextNum() + (rel ? cy : 0);
      const x2 = nextNum() + (rel ? cx : 0);
      const y2 = nextNum() + (rel ? cy : 0);
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      ops.push({ type: 'C', x1, y1, x2, y2, x, y });
      lastCpX = x2;
      lastCpY = y2;
      cx = x;
      cy = y;
      lastCmd = cmd;
    } else if (uc === 'S') {
      const hasPrevC = lastCmd.toUpperCase() === 'C' || lastCmd.toUpperCase() === 'S';
      const x1 = hasPrevC ? 2 * cx - lastCpX : cx;
      const y1 = hasPrevC ? 2 * cy - lastCpY : cy;
      const x2 = nextNum() + (rel ? cx : 0);
      const y2 = nextNum() + (rel ? cy : 0);
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      ops.push({ type: 'C', x1, y1, x2, y2, x, y });
      lastCpX = x2;
      lastCpY = y2;
      cx = x;
      cy = y;
      lastCmd = cmd;
    } else if (uc === 'Q') {
      const qx = nextNum() + (rel ? cx : 0);
      const qy = nextNum() + (rel ? cy : 0);
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      ops.push({
        type: 'C',
        x1: cx + (2 / 3) * (qx - cx),
        y1: cy + (2 / 3) * (qy - cy),
        x2: x + (2 / 3) * (qx - x),
        y2: y + (2 / 3) * (qy - y),
        x,
        y,
      });
      lastCpX = qx;
      lastCpY = qy;
      cx = x;
      cy = y;
      lastCmd = cmd;
    } else if (uc === 'T') {
      const hasPrevQ = lastCmd.toUpperCase() === 'Q' || lastCmd.toUpperCase() === 'T';
      const qx = hasPrevQ ? 2 * cx - lastCpX : cx;
      const qy = hasPrevQ ? 2 * cy - lastCpY : cy;
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      ops.push({
        type: 'C',
        x1: cx + (2 / 3) * (qx - cx),
        y1: cy + (2 / 3) * (qy - cy),
        x2: x + (2 / 3) * (qx - x),
        y2: y + (2 / 3) * (qy - y),
        x,
        y,
      });
      lastCpX = qx;
      lastCpY = qy;
      cx = x;
      cy = y;
      lastCmd = cmd;
    } else if (uc === 'A') {
      const rx = nextNum();
      const ry = nextNum();
      const rot = nextNum();
      const large = nextFlag();
      const sweep = nextFlag();
      const x = nextNum() + (rel ? cx : 0);
      const y = nextNum() + (rel ? cy : 0);
      for (const [c1x, c1y, c2x, c2y, ex, ey] of svgArcToCubics(cx, cy, rx, ry, rot, large, sweep, x, y)) {
        ops.push({ type: 'C', x1: c1x, y1: c1y, x2: c2x, y2: c2y, x: ex, y: ey });
      }
      cx = x;
      cy = y;
      lastCmd = cmd;
    } else {
      pos += 1;
    }
  }
  return ops;
}

function computeSegsBBox(segs: PathSegmentOp[]): [number, number, number, number] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const pt = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (const s of segs) {
    if (s.type === 'M' || s.type === 'L') pt(s.x, s.y);
    else if (s.type === 'C') {
      pt(s.x1, s.y1);
      pt(s.x2, s.y2);
      pt(s.x, s.y);
    }
  }
  if (!Number.isFinite(minX)) return [0, 0, 1, 1];
  return [minX, minY, Math.max(1e-3, maxX - minX), Math.max(1e-3, maxY - minY)];
}

function shapeNodeToPathD(node: SvgXmlNode): string | null {
  const a = node.attrs;
  if (node.tag === 'path') {
    return a.d || null;
  }
  if (node.tag === 'rect') {
    const x = parseFloat(a.x || '0') || 0;
    const y = parseFloat(a.y || '0') || 0;
    const w = parseFloat(a.width || '0') || 0;
    const h = parseFloat(a.height || '0') || 0;
    if (w <= 0 || h <= 0) return null;
    let rx = parseFloat(a.rx || a.ry || '0') || 0;
    let ry = parseFloat(a.ry || a.rx || '0') || 0;
    rx = Math.min(rx, w * 0.5);
    ry = Math.min(ry, h * 0.5);
    if (rx <= 0 || ry <= 0) {
      return `M${fmt(x)},${fmt(y)}h${fmt(w)}v${fmt(h)}h${fmt(-w)}Z`;
    }
    const k = 0.5522847498307936;
    const kx = rx * k;
    const ky = ry * k;
    return [
      `M${fmt(x + rx)},${fmt(y)}`,
      `L${fmt(x + w - rx)},${fmt(y)}`,
      `C${fmt(x + w - rx + kx)},${fmt(y)} ${fmt(x + w)},${fmt(y + ry - ky)} ${fmt(x + w)},${fmt(y + ry)}`,
      `L${fmt(x + w)},${fmt(y + h - ry)}`,
      `C${fmt(x + w)},${fmt(y + h - ry + ky)} ${fmt(x + w - rx + kx)},${fmt(y + h)} ${fmt(x + w - rx)},${fmt(y + h)}`,
      `L${fmt(x + rx)},${fmt(y + h)}`,
      `C${fmt(x + rx - kx)},${fmt(y + h)} ${fmt(x)},${fmt(y + h - ry + ky)} ${fmt(x)},${fmt(y + h - ry)}`,
      `L${fmt(x)},${fmt(y + ry)}`,
      `C${fmt(x)},${fmt(y + ry - ky)} ${fmt(x + rx - kx)},${fmt(y)} ${fmt(x + rx)},${fmt(y)}`,
      'Z',
    ].join(' ');
  }
  if (node.tag === 'circle' || node.tag === 'ellipse') {
    const cx = parseFloat(a.cx || '0') || 0;
    const cy = parseFloat(a.cy || '0') || 0;
    const rx = node.tag === 'circle' ? parseFloat(a.r || '0') || 0 : parseFloat(a.rx || '0') || 0;
    const ry = node.tag === 'circle' ? rx : parseFloat(a.ry || '0') || 0;
    if (rx <= 0 || ry <= 0) return null;
    const kx = rx * 0.5522847498307936;
    const ky = ry * 0.5522847498307936;
    return [
      `M${fmt(cx + rx)},${fmt(cy)}`,
      `C${fmt(cx + rx)},${fmt(cy + ky)} ${fmt(cx + kx)},${fmt(cy + ry)} ${fmt(cx)},${fmt(cy + ry)}`,
      `C${fmt(cx - kx)},${fmt(cy + ry)} ${fmt(cx - rx)},${fmt(cy + ky)} ${fmt(cx - rx)},${fmt(cy)}`,
      `C${fmt(cx - rx)},${fmt(cy - ky)} ${fmt(cx - kx)},${fmt(cy - ry)} ${fmt(cx)},${fmt(cy - ry)}`,
      `C${fmt(cx + kx)},${fmt(cy - ry)} ${fmt(cx + rx)},${fmt(cy - ky)} ${fmt(cx + rx)},${fmt(cy)}`,
      'Z',
    ].join(' ');
  }
  if (node.tag === 'polygon' || node.tag === 'polyline') {
    const coords = (a.points || '')
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number)
      .filter(Number.isFinite);
    if (coords.length < 4) return null;
    const segs = [`M${fmt(coords[0])},${fmt(coords[1])}`];
    for (let i = 2; i + 1 < coords.length; i += 2) {
      segs.push(`L${fmt(coords[i])},${fmt(coords[i + 1])}`);
    }
    if (node.tag === 'polygon') segs.push('Z');
    return segs.join(' ');
  }
  if (node.tag === 'line') {
    const x1 = parseFloat(a.x1 || '0') || 0;
    const y1 = parseFloat(a.y1 || '0') || 0;
    const x2 = parseFloat(a.x2 || '0') || 0;
    const y2 = parseFloat(a.y2 || '0') || 0;
    return `M${fmt(x1)},${fmt(y1)} L${fmt(x2)},${fmt(y2)}`;
  }
  return null;
}

/**
 * Resolves cached TTF bytes for `<text>` font-family strings (or returns null -> Helvetica-Bold fallback).
 */
function resolveMatchedFontBuffer(
  fontFamilyRaw: string | undefined,
  fontBuffers?: Record<string, ArrayBuffer>
): { key: string; bytes: ArrayBuffer } | null {
  if (!fontBuffers || Object.keys(fontBuffers).length === 0) return null;
  if (fontFamilyRaw) {
    const candidates = fontFamilyRaw
      .split(',')
      .map((s) => s.replace(/["']/g, '').trim().toLowerCase())
      .filter(Boolean);
    for (const cand of candidates) {
      if (fontBuffers[cand]) return { key: cand, bytes: fontBuffers[cand] };
      for (const [k, buf] of Object.entries(fontBuffers)) {
        if (k.includes(cand) || cand.includes(k)) {
          return { key: k, bytes: buf };
        }
      }
    }
  }
  const firstKey = Object.keys(fontBuffers)[0];
  return firstKey ? { key: firstKey, bytes: fontBuffers[firstKey] } : null;
}

/**
 * Converts a complete pure-vector SVG document (Phase 2/3 output) directly into
 * a pure vector PDF binary using `pdf-lib` + `@pdf-lib/fontkit`.
 */
export async function convertPureVectorSvgToPdfBytes(
  svgMarkup: string,
  options: PdfExportOptions = {}
): Promise<Uint8Array> {
  const [pdfLib, fontkitMod] = await Promise.all([import('pdf-lib'), import('@pdf-lib/fontkit')]);
  const {
    PDFDocument,
    PDFName,
    PDFNumber,
    PDFArray,
    PDFDict,
    PDFOperator,
    PDFOperatorNames,
    StandardFonts,
    pushGraphicsState,
    popGraphicsState,
    concatTransformationMatrix,
    moveTo,
    lineTo,
    appendBezierCurve,
    closePath,
    clip,
    clipEvenOdd,
    endPath,
    fill,
    stroke,
    setLineWidth,
    setLineCap,
    setLineJoin,
    setDashPattern,
    setFillingRgbColor,
    setStrokingRgbColor,
    setGraphicsState,
    LineCapStyle,
    LineJoinStyle,
  } = pdfLib;
  const fontkit = (fontkitMod as any).default || fontkitMod;

  const root = parseXmlTree(svgMarkup);
  if (!root || root.tag !== 'svg') {
    throw new Error('Invalid root SVG node passed to PDF converter');
  }

  let vbW = 370;
  let vbH = 370;
  if (root.attrs.viewBox) {
    const parts = root.attrs.viewBox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && parts[2] > 0 && Number.isFinite(parts[3]) && parts[3] > 0) {
      vbW = parts[2];
      vbH = parts[3];
    }
  }

  const dpi = Math.max(72, Number(options.dpi) || 300);
  const scale = 72.0 / dpi;
  const ptW = Math.max(1, vbW * scale);
  const ptH = Math.max(1, vbH * scale);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  const page = pdfDoc.addPage([ptW, ptH]);
  page.node.normalize();
  const pageResources = page.node.Resources()!;

  // Parse <defs> lookup tables
  const gradients = new Map<string, GradientDefSpec>();
  const clipPaths = new Map<string, SvgXmlNode>();
  const masks = new Map<string, SvgXmlNode>();
  const idNodes = new Map<string, SvgXmlNode>();

  const collectDefs = (node: SvgXmlNode) => {
    if (node.attrs.id) idNodes.set(node.attrs.id, node);
    if ((node.tag === 'linearGradient' || node.tag === 'radialGradient') && node.attrs.id) {
      const stops: GradientStopSpec[] = [];
      for (const ch of node.children) {
        if (ch.tag !== 'stop') continue;
        let off = parseFloat((ch.attrs.offset || '0').replace('%', '')) || 0;
        if (ch.attrs.offset?.includes('%') || off > 1) off = off / 100;
        off = Math.max(0, Math.min(1, off));
        const col = parseColorRgb01(ch.attrs['stop-color'] || '#000000');
        const op =
          ch.attrs['stop-opacity'] !== undefined ? parseFloat(ch.attrs['stop-opacity']) : 1;
        stops.push({
          offset: off,
          rgb01: col.rgb01 || [0, 0, 0],
          alpha: Math.max(0, Math.min(1, col.alpha * (Number.isFinite(op) ? op : 1))),
        });
      }
      stops.sort((a, b) => a.offset - b.offset);
      const gUnits: 'userSpaceOnUse' | 'objectBoundingBox' =
        node.attrs.gradientUnits === 'userSpaceOnUse' ? 'userSpaceOnUse' : 'objectBoundingBox';
      const parseCoord = (raw: string | undefined, defVal: number, dimScale = 1): number => {
        if (raw === undefined) return defVal;
        const t = raw.trim();
        if (t.endsWith('%')) {
          const pct = parseFloat(t) / 100;
          return Number.isFinite(pct) ? (gUnits === 'objectBoundingBox' ? pct : pct * dimScale) : defVal;
        }
        const n = parseFloat(t);
        return Number.isFinite(n) ? n : defVal;
      };
      const gXf = parseSvgTransform(node.attrs.gradientTransform);
      if (node.tag === 'linearGradient') {
        const isObb = gUnits === 'objectBoundingBox';
        gradients.set(node.attrs.id, {
          kind: 'linear',
          gradientUnits: gUnits,
          coords: [
            parseCoord(node.attrs.x1, 0, vbW),
            parseCoord(node.attrs.y1, 0, vbH),
            parseCoord(node.attrs.x2, isObb ? 1 : vbW, vbW),
            parseCoord(node.attrs.y2, 0, vbH),
          ],
          gradientTransform: gXf,
          stops,
        });
      } else {
        const isObb = gUnits === 'objectBoundingBox';
        const cx = parseCoord(node.attrs.cx, isObb ? 0.5 : vbW * 0.5, vbW);
        const cy = parseCoord(node.attrs.cy, isObb ? 0.5 : vbH * 0.5, vbH);
        const r1 = parseCoord(node.attrs.r, isObb ? 0.5 : Math.max(vbW, vbH) * 0.5, Math.max(vbW, vbH));
        const fx = parseCoord(node.attrs.fx, cx, vbW);
        const fy = parseCoord(node.attrs.fy, cy, vbH);
        const r0 = parseCoord(node.attrs.fr, 0, Math.max(vbW, vbH));
        gradients.set(node.attrs.id, {
          kind: 'radial',
          gradientUnits: gUnits,
          coords: [fx, fy, r0, cx, cy, r1],
          gradientTransform: gXf,
          stops,
        });
      }
    } else if (node.tag === 'clipPath' && node.attrs.id) {
      clipPaths.set(node.attrs.id, node);
    } else if (node.tag === 'mask' && node.attrs.id) {
      masks.set(node.attrs.id, node);
    }
    for (const ch of node.children) collectDefs(ch);
  };
  collectDefs(root);

  // Resource helpers on active Resources dict
  let resSeq = 0;
  const gsCache = new Map<string, any>();
  const ensureExtGState = (resDict: any, ca: number, CA: number) => {
    const key = `${ca.toFixed(3)}_${CA.toFixed(3)}`;
    if (resDict === pageResources && gsCache.has(key)) return gsCache.get(key);
    const gsName = PDFName.of(`GS_${++resSeq}`);
    const gsDict = pdfDoc.context.obj({ Type: 'ExtGState', ca, CA });
    const gsRef = pdfDoc.context.register(gsDict);
    let extMap = resDict.get(PDFName.of('ExtGState'));
    if (!(extMap instanceof PDFDict)) {
      extMap = PDFDict.withContext(pdfDoc.context);
      resDict.set(PDFName.of('ExtGState'), extMap);
    }
    extMap.set(gsName, gsRef);
    if (resDict === pageResources) gsCache.set(key, gsName);
    return gsName;
  };

  const makeGradientFunctionRef = (stops: GradientStopSpec[]) => {
    const list =
      stops.length >= 2
        ? stops
        : [
            stops[0] || { offset: 0, rgb01: [0, 0, 0] as [number, number, number], alpha: 1 },
            stops[0] || { offset: 1, rgb01: [0, 0, 0] as [number, number, number], alpha: 1 },
          ];

    if (list.length === 2) {
      const fnDict = pdfDoc.context.obj({
        FunctionType: 2,
        Domain: [0, 1],
        C0: list[0].rgb01,
        C1: list[1].rgb01,
        N: 1,
      });
      return pdfDoc.context.register(fnDict);
    }

    const functions: any[] = [];
    const bounds: number[] = [];
    const encode: number[] = [];
    for (let i = 0; i < list.length - 1; i++) {
      const s0 = list[i];
      const s1 = list[i + 1];
      functions.push(
        pdfDoc.context.register(
          pdfDoc.context.obj({
            FunctionType: 2,
            Domain: [0, 1],
            C0: s0.rgb01,
            C1: s1.rgb01,
            N: 1,
          })
        )
      );
      if (i > 0) bounds.push(s0.offset);
      encode.push(0, 1);
    }
    const stitchDict = pdfDoc.context.obj({
      FunctionType: 3,
      Domain: [0, 1],
      Functions: functions,
      Bounds: bounds,
      Encode: encode,
    });
    return pdfDoc.context.register(stitchDict);
  };

  const ensureGradientPattern = (
    gradId: string,
    svgCtm: Matrix2D,
    resDict: any,
    shapeBBox?: [number, number, number, number]
  ) => {
    const grad = gradients.get(gradId);
    if (!grad) return null;

    const rootPdfMat: Matrix2D = [scale, 0, 0, -scale, 0, ptH];
    let patMat = mulMat(rootPdfMat, svgCtm);
    if (grad.gradientUnits === 'objectBoundingBox' && shapeBBox) {
      const [bx, by, bw, bh] = shapeBBox;
      patMat = mulMat(patMat, [bw, 0, 0, bh, bx, by]);
    }
    if (grad.gradientTransform) {
      patMat = mulMat(patMat, grad.gradientTransform);
    }

    const fnRef = makeGradientFunctionRef(grad.stops);
    const shadingObj =
      grad.kind === 'linear'
        ? pdfDoc.context.obj({
            ShadingType: 2,
            ColorSpace: 'DeviceRGB',
            Coords: grad.coords,
            Function: fnRef,
            Extend: [true, true],
          })
        : pdfDoc.context.obj({
            ShadingType: 3,
            ColorSpace: 'DeviceRGB',
            Coords: grad.coords,
            Function: fnRef,
            Extend: [true, true],
          });

    const patDict = pdfDoc.context.obj({
      Type: 'Pattern',
      PatternType: 2,
      Shading: pdfDoc.context.register(shadingObj),
      Matrix: patMat,
    });
    const patName = PDFName.of(`Pat_${++resSeq}`);
    const patRef = pdfDoc.context.register(patDict);
    let patMap = resDict.get(PDFName.of('Pattern'));
    if (!(patMap instanceof PDFDict)) {
      patMap = PDFDict.withContext(pdfDoc.context);
      resDict.set(PDFName.of('Pattern'), patMap);
    }
    patMap.set(patName, patRef);
    return { patName, avgAlpha: grad.stops.reduce((acc, s) => Math.max(acc, s.alpha), 1) };
  };

  // Font cache for embedded TTF / StandardFonts & dictionary alias deduplication
  const embeddedFontCache = new Map<string, any>();
  const fontAliasByRef = new Map<any, any>();
  const getFontDictName = (pdfFont: any) => {
    let fname = fontAliasByRef.get(pdfFont.ref);
    if (!fname) {
      fname = page.node.newFontDictionary('F', pdfFont.ref);
      fontAliasByRef.set(pdfFont.ref, fname);
    }
    return fname;
  };
  const resolvePdfFont = async (fontFamilyRaw: string | undefined) => {
    const matched = resolveMatchedFontBuffer(fontFamilyRaw, options.fontBuffers);
    const cacheKey = matched ? `ttf:${matched.key}` : 'std:HelveticaBold';
    if (embeddedFontCache.has(cacheKey)) {
      return embeddedFontCache.get(cacheKey);
    }
    let font: any;
    if (matched) {
      const sameRealmBytes = Uint8Array.from(
        ArrayBuffer.isView(matched.bytes)
          ? new Uint8Array(
              (matched.bytes as ArrayBufferView).buffer,
              (matched.bytes as ArrayBufferView).byteOffset,
              (matched.bytes as ArrayBufferView).byteLength
            )
          : new Uint8Array(matched.bytes)
      );
      font = await pdfDoc.embedFont(sameRealmBytes, { subset: true });
    } else {
      font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    }
    embeddedFontCache.set(cacheKey, font);
    return font;
  };

  const pushPathOps = (opsOut: any[], segs: PathSegmentOp[]) => {
    for (const s of segs) {
      if (s.type === 'M') opsOut.push(moveTo(s.x, s.y));
      else if (s.type === 'L') opsOut.push(lineTo(s.x, s.y));
      else if (s.type === 'C') opsOut.push(appendBezierCurve(s.x1, s.y1, s.x2, s.y2, s.x, s.y));
      else opsOut.push(closePath());
    }
  };

  const renderNodesToStream = async (
    children: SvgXmlNode[],
    parentState: PdfGraphicState,
    opsOut: any[],
    resDict: any,
    inMaskSubtree = false
  ): Promise<void> => {
    for (const node of children) {
      if (node.tag === 'defs') continue;

      if (node.tag === 'use') {
        const href = (node.attrs.href || node.attrs['xlink:href'] || '').replace(/^#/, '');
        const target = idNodes.get(href);
        if (target) {
          const tx = parseFloat(node.attrs.x || '0') || 0;
          const ty = parseFloat(node.attrs.y || '0') || 0;
          const xf = tx || ty ? mulMat(parentState.ctm, [1, 0, 0, 1, tx, ty]) : parentState.ctm;
          const nextSt = { ...parentState, ctm: xf };
          await renderNodesToStream([target], nextSt, opsOut, resDict, inMaskSubtree);
        }
        continue;
      }

      const localXf = parseSvgTransform(node.attrs.transform);
      const st: PdfGraphicState = {
        ...parentState,
        ctm: localXf ? mulMat(parentState.ctm, localXf) : parentState.ctm,
      };
      if (node.attrs.fill !== undefined) st.fill = node.attrs.fill;
      if (node.attrs['fill-opacity'] !== undefined) st.fillOpacity = parseFloat(node.attrs['fill-opacity']);
      if (node.attrs['fill-rule'] !== undefined) {
        st.fillRule = node.attrs['fill-rule'] === 'evenodd' ? 'evenodd' : 'nonzero';
      }
      if (node.attrs.stroke !== undefined) st.stroke = node.attrs.stroke;
      if (node.attrs['stroke-width'] !== undefined) st.strokeWidth = parseFloat(node.attrs['stroke-width']);
      if (node.attrs['stroke-opacity'] !== undefined) st.strokeOpacity = parseFloat(node.attrs['stroke-opacity']);
      if (node.attrs['stroke-linecap'] !== undefined) st.strokeLinecap = node.attrs['stroke-linecap'];
      if (node.attrs['stroke-linejoin'] !== undefined) st.strokeLinejoin = node.attrs['stroke-linejoin'];
      if (node.attrs['stroke-dasharray'] !== undefined) {
        st.strokeDasharray = node.attrs['stroke-dasharray']
          .split(/[\s,]+/)
          .map(Number)
          .filter((n) => Number.isFinite(n) && n >= 0);
      }
      if (node.attrs.opacity !== undefined) {
        st.opacity = (st.opacity ?? 1) * Math.max(0, Math.min(1, parseFloat(node.attrs.opacity) || 1));
      }
      if (node.attrs['font-family'] !== undefined) st.fontFamily = node.attrs['font-family'];
      if (node.attrs['font-size'] !== undefined) st.fontSize = parseFloat(node.attrs['font-size']);
      if (node.attrs['font-weight'] !== undefined) st.fontWeight = node.attrs['font-weight'];
      if (node.attrs['font-style'] !== undefined) st.fontStyle = node.attrs['font-style'];
      if (node.attrs['text-anchor'] !== undefined) st.textAnchor = node.attrs['text-anchor'];
      if (node.attrs['dominant-baseline'] !== undefined) st.dominantBaseline = node.attrs['dominant-baseline'];

      // Mask (<g mask="url(#m)">) -> Transparency Group Form XObject + Soft Mask ExtGState
      const maskMatch = node.attrs.mask?.match(/url\(\s*#([^)]+)\s*\)/);
      if (maskMatch && masks.has(maskMatch[1]) && !inMaskSubtree) {
        const maskNode = masks.get(maskMatch[1])!;
        const maskOps: any[] = [];
        const maskRes = PDFDict.withContext(pdfDoc.context);
        await renderNodesToStream(
          maskNode.children,
          { ctm: IDENTITY },
          maskOps,
          maskRes,
          true
        );
        const maskForm = pdfDoc.context.formXObject(maskOps, {
          BBox: pdfDoc.context.obj([0, 0, vbW, vbH]),
          Resources: maskRes,
          Group: pdfDoc.context.obj({ Type: 'Group', S: 'Transparency', CS: 'DeviceRGB' }),
        });
        const maskFormRef = pdfDoc.context.register(maskForm);

        const contentOps: any[] = [];
        const contentRes = PDFDict.withContext(pdfDoc.context);
        await renderNodesToStream(node.children, { ...st, ctm: IDENTITY }, contentOps, contentRes, false);
        const contentForm = pdfDoc.context.formXObject(contentOps, {
          BBox: pdfDoc.context.obj([0, 0, vbW, vbH]),
          Resources: contentRes,
          Group: pdfDoc.context.obj({ Type: 'Group', S: 'Transparency', CS: 'DeviceRGBA' }),
        });
        const xobjName = PDFName.of(`MGrp_${++resSeq}`);
        let xobjMap = resDict.get(PDFName.of('XObject'));
        if (!(xobjMap instanceof PDFDict)) {
          xobjMap = PDFDict.withContext(pdfDoc.context);
          resDict.set(PDFName.of('XObject'), xobjMap);
        }
        xobjMap.set(xobjName, pdfDoc.context.register(contentForm));

        const smaskGsName = PDFName.of(`SMask_${++resSeq}`);
        const smaskGsRef = pdfDoc.context.register(
          pdfDoc.context.obj({
            Type: 'ExtGState',
            SMask: pdfDoc.context.obj({
              Type: 'Mask',
              S: 'Luminosity',
              G: maskFormRef,
            }),
          })
        );
        let extMap = resDict.get(PDFName.of('ExtGState'));
        if (!(extMap instanceof PDFDict)) {
          extMap = PDFDict.withContext(pdfDoc.context);
          resDict.set(PDFName.of('ExtGState'), extMap);
        }
        extMap.set(smaskGsName, smaskGsRef);

        opsOut.push(pushGraphicsState());
        if (localXf) opsOut.push(concatTransformationMatrix(...localXf));
        opsOut.push(setGraphicsState(smaskGsName));
        opsOut.push(PDFOperator.of(PDFOperatorNames.DrawObject, [xobjName]));
        opsOut.push(popGraphicsState());
        continue;
      }

      // ClipPath (<g clip-path="url(#cp)">)
      const clipMatch = node.attrs['clip-path']?.match(/url\(\s*#([^)]+)\s*\)/);
      const hasTransformOrClip = Boolean(localXf || (clipMatch && clipPaths.has(clipMatch[1])));

      if (node.tag === 'g') {
        if (hasTransformOrClip) opsOut.push(pushGraphicsState());
        if (localXf) opsOut.push(concatTransformationMatrix(...localXf));
        if (clipMatch && clipPaths.has(clipMatch[1])) {
          const cpNode = clipPaths.get(clipMatch[1])!;
          for (const cpChild of cpNode.children) {
            const dStr = shapeNodeToPathD(cpChild);
            if (!dStr) continue;
            const segs = parseSvgPathSegments(dStr);
            if (segs.length === 0) continue;
            const cpXf = parseSvgTransform(cpChild.attrs.transform);
            if (cpXf) {
              opsOut.push(pushGraphicsState(), concatTransformationMatrix(...cpXf));
            }
            pushPathOps(opsOut, segs);
            opsOut.push(
              cpChild.attrs['clip-rule'] === 'evenodd' ? clipEvenOdd() : clip(),
              endPath()
            );
            if (cpXf) opsOut.push(popGraphicsState());
          }
        }
        await renderNodesToStream(node.children, st, opsOut, resDict, inMaskSubtree);
        if (hasTransformOrClip) opsOut.push(popGraphicsState());
        continue;
      }

      // Text element -> Native embedded TTF text drawing on PDF page
      if (node.tag === 'text') {
        const txt = node.textContent;
        if (!txt) continue;
        const fillUrlMatch = st.fill?.match(/url\(\s*#([^)]+)\s*\)/);
        const fillCol = fillUrlMatch
          ? { rgb01: gradients.get(fillUrlMatch[1])?.stops[0]?.rgb01 ?? ([0, 0, 0] as [number, number, number]), alpha: 1 }
          : parseColorRgb01(st.fill ?? '#000000');
        if (!fillCol.rgb01 || fillCol.alpha <= 0) continue;

        const fs = Math.max(1, st.fontSize ?? 16);
        const pdfFont = await resolvePdfFont(st.fontFamily);
        const tw = pdfFont.widthOfTextAtSize(txt, fs);

        const tx = parseFloat(node.attrs.x || '0') || 0;
        const ty = parseFloat(node.attrs.y || '0') || 0;

        let dx = 0;
        if (st.textAnchor === 'middle') dx = -tw * 0.5;
        else if (st.textAnchor === 'end') dx = -tw;

        let dy = 0;
        const capH =
          typeof pdfFont.heightAtSize === 'function'
            ? pdfFont.heightAtSize(fs, { descender: false })
            : fs * 0.72;
        if (st.dominantBaseline === 'hanging') dy = capH;
        else if (st.dominantBaseline === 'central' || st.dominantBaseline === 'middle') dy = capH * 0.48;
        else if (st.dominantBaseline === 'text-after-edge') dy = -fs * 0.22;

        const fontName = getFontDictName(pdfFont);
        resDict.set(PDFName.of('Font'), page.node.Resources()!.get(PDFName.of('Font')));

        const effAlpha = fillCol.alpha * (st.fillOpacity ?? 1) * (st.opacity ?? 1);
        opsOut.push(pushGraphicsState());
        if (localXf) opsOut.push(concatTransformationMatrix(...localXf));
        if (effAlpha < 0.999) {
          opsOut.push(setGraphicsState(ensureExtGState(resDict, effAlpha, effAlpha)));
        }
        opsOut.push(setFillingRgbColor(...fillCol.rgb01));
        opsOut.push(PDFOperator.of(PDFOperatorNames.BeginText));
        opsOut.push(PDFOperator.of(PDFOperatorNames.SetFontAndSize, [fontName, PDFNumber.of(fs)]));
        // Un-flip Y inside SVG top-down matrix so glyphs render upright
        opsOut.push(
          PDFOperator.of(PDFOperatorNames.SetTextMatrix, [
            PDFNumber.of(1),
            PDFNumber.of(0),
            PDFNumber.of(0),
            PDFNumber.of(-1),
            PDFNumber.of(tx + dx),
            PDFNumber.of(ty + dy),
          ])
        );
        opsOut.push(PDFOperator.of(PDFOperatorNames.ShowText, [pdfFont.encodeText(txt)]));
        opsOut.push(PDFOperator.of(PDFOperatorNames.EndText));
        opsOut.push(popGraphicsState());
        continue;
      }

      // Vector shape nodes
      const dStr = shapeNodeToPathD(node);
      if (!dStr) continue;
      const segs = parseSvgPathSegments(dStr);
      if (segs.length === 0) continue;

      const fillRaw = st.fill === undefined ? '#000000' : st.fill;
      const strokeRaw = st.stroke === undefined ? 'none' : st.stroke;

      const fillUrlM = fillRaw.match(/url\(\s*#([^)]+)\s*\)/);
      const fillParsed = fillUrlM ? null : parseColorRgb01(fillRaw);
      const hasFill = Boolean(fillUrlM) || Boolean(fillParsed?.rgb01 && fillParsed.alpha > 0);

      const strokeUrlM = strokeRaw.match(/url\(\s*#([^)]+)\s*\)/);
      const strokeParsed = strokeUrlM ? null : parseColorRgb01(strokeRaw);
      const strokeW = st.strokeWidth ?? 1;
      const hasStroke =
        strokeW > 0 && (Boolean(strokeUrlM) || Boolean(strokeParsed?.rgb01 && strokeParsed.alpha > 0));

      if (!hasFill && !hasStroke) continue;

      const baseOp = st.opacity ?? 1;
      const fillAlpha =
        (fillParsed ? fillParsed.alpha : 1) * (st.fillOpacity ?? 1) * baseOp;
      const strokeAlpha =
        (strokeParsed ? strokeParsed.alpha : 1) * (st.strokeOpacity ?? 1) * baseOp;

      opsOut.push(pushGraphicsState());
      if (localXf) opsOut.push(concatTransformationMatrix(...localXf));

      const ca = hasFill ? Math.max(0, Math.min(1, fillAlpha)) : 1;
      const CA = hasStroke ? Math.max(0, Math.min(1, strokeAlpha)) : 1;
      if (ca < 0.999 || CA < 0.999) {
        opsOut.push(setGraphicsState(ensureExtGState(resDict, ca, CA)));
      }

      if (hasFill) {
        if (fillUrlM) {
          const bbox = computeSegsBBox(segs);
          const pat = ensureGradientPattern(fillUrlM[1], st.ctm, resDict, bbox);
          if (pat) {
            opsOut.push(PDFOperator.of(PDFOperatorNames.NonStrokingColorspace, [PDFName.of('Pattern')]));
            opsOut.push(PDFOperator.of(PDFOperatorNames.NonStrokingColorN, [pat.patName]));
          } else {
            opsOut.push(setFillingRgbColor(0, 0, 0));
          }
        } else if (fillParsed?.rgb01) {
          opsOut.push(setFillingRgbColor(...fillParsed.rgb01));
        }
      }

      if (hasStroke) {
        opsOut.push(setLineWidth(strokeW));
        const cap =
          st.strokeLinecap === 'round'
            ? LineCapStyle.Round
            : st.strokeLinecap === 'square'
              ? LineCapStyle.Projecting
              : LineCapStyle.Butt;
        const join =
          st.strokeLinejoin === 'round'
            ? LineJoinStyle.Round
            : st.strokeLinejoin === 'bevel'
              ? LineJoinStyle.Bevel
              : LineJoinStyle.Miter;
        opsOut.push(setLineCap(cap), setLineJoin(join));
        if (st.strokeDasharray && st.strokeDasharray.length > 0) {
          opsOut.push(setDashPattern(st.strokeDasharray, 0));
        }
        if (strokeUrlM) {
          const bbox = computeSegsBBox(segs);
          const pat = ensureGradientPattern(strokeUrlM[1], st.ctm, resDict, bbox);
          if (pat) {
            opsOut.push(PDFOperator.of(PDFOperatorNames.StrokingColorspace, [PDFName.of('Pattern')]));
            opsOut.push(PDFOperator.of(PDFOperatorNames.StrokingColorN, [pat.patName]));
          } else {
            opsOut.push(setStrokingRgbColor(0, 0, 0));
          }
        } else if (strokeParsed?.rgb01) {
          opsOut.push(setStrokingRgbColor(...strokeParsed.rgb01));
        }
      }

      pushPathOps(opsOut, segs);
      const isEvenOdd = st.fillRule === 'evenodd';
      if (hasFill && hasStroke) {
        opsOut.push(
          PDFOperator.of(isEvenOdd ? PDFOperatorNames.FillEvenOddAndStroke : PDFOperatorNames.FillNonZeroAndStroke)
        );
      } else if (hasFill) {
        opsOut.push(
          isEvenOdd ? PDFOperator.of(PDFOperatorNames.FillEvenOdd) : fill()
        );
      } else {
        opsOut.push(stroke());
      }
      opsOut.push(popGraphicsState());
    }
  };

  const pageOps: any[] = [
    pushGraphicsState(),
    concatTransformationMatrix(scale, 0, 0, -scale, 0, ptH),
  ];
  await renderNodesToStream(root.children, { ctm: IDENTITY }, pageOps, pageResources, false);
  pageOps.push(popGraphicsState());
  page.pushOperators(...pageOps);

  return await pdfDoc.save({ useObjectStreams: false });
}

/**
 * Resolves font family URL for prefetching in main thread or worker before building vector PDFs.
 */
export function resolvePdfFontAssetPath(fontName?: string): { family: string; path: string } {
  const spec = resolveStudioFontSpec(fontName || 'Outfit (Modern)');
  return { family: spec.family.toLowerCase(), path: spec.path };
}

/**
 * Generates a pure-vector print-ready PDF directly from `QRSettings` (`0` embedded raster images).
 */
export async function buildPureVectorPdfBytes(
  settings: QRSettings,
  options: PdfExportOptions = {}
): Promise<Uint8Array> {
  const { svgMarkup } = buildPureVectorQrSvg(settings, {
    preSanitizedLogo: options.preSanitizedLogo,
    halftoneMaskImage: options.halftoneMaskImage,
    preSampledMosaicCellRgb: options.preSampledMosaicCellRgb,
  });
  return convertPureVectorSvgToPdfBytes(svgMarkup, options);
}

/**
 * Wraps a high-resolution (>=2048px) opaque-backed PNG or JPEG buffer inside a single-page
 * 300 DPI PDF document (mirrors backend hybrid PDF behavior for raster-only QR styles).
 */
export async function buildHybridRasterPdfBytes(
  imageBytes: Uint8Array,
  pxWidth: number,
  pxHeight: number,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png',
  dpi = 300
): Promise<Uint8Array> {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const scale = 72.0 / Math.max(72, dpi);
  const ptW = Math.max(1, pxWidth * scale);
  const ptH = Math.max(1, pxHeight * scale);

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([ptW, ptH]);
  page.drawRectangle({
    x: 0,
    y: 0,
    width: ptW,
    height: ptH,
    color: rgb(1, 1, 1),
  });
  const embedded =
    mimeType === 'image/jpeg'
      ? await pdfDoc.embedJpg(imageBytes)
      : await pdfDoc.embedPng(imageBytes);

  page.drawImage(embedded, {
    x: 0,
    y: 0,
    width: ptW,
    height: ptH,
  });

  return await pdfDoc.save({ useObjectStreams: false });
}
