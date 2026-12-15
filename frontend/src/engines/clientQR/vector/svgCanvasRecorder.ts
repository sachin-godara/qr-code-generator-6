/**
 * Canvas 2D -> Pure Vector SVG Recording Proxy (`SvgRecorderCanvas` & `SvgRecorderContext2D`).
 *
 * Captures every 2D vector drawing primitive used across layout frames, text/commercial/realworld/
 * iconic frames, and silhouettes into clean SVG `<path>`, `<rect>`, `<circle>`, `<ellipse>`, `<text>`,
 * `<clipPath>`, `<mask>` (`destination-out`), and `<linearGradient>`/`<radialGradient>` markup —
 * zero `<image>`, zero `<filter>`, zero DOM assumptions.
 */

import { withSvgCanvasRecorder, type AnyCanvas, type AnyCanvasContext } from '../canvasFactory';
import { escapeXml, fmt, roundedRectD } from './svgGeometry';

export const QR_SLOT_TOKEN_PREFIX = '__SVG_QR_SLOT_';

export interface RecordedVectorResult {
  width: number;
  height: number;
  defsMarkup: string;
  bodyMarkup: string;
  slotToken: string | null;
  composeWithInnerQr: (innerQrMarkup: string) => { defsMarkup: string; bodyMarkup: string };
}

type Matrix2D = [number, number, number, number, number, number];

interface GradientStop {
  offset: number;
  color: string;
}

class SvgRecordedGradient {
  readonly __svgGrad = true;
  readonly kind: 'linear' | 'radial';
  readonly coords: number[];
  readonly stops: GradientStop[] = [];

  constructor(kind: 'linear' | 'radial', coords: number[]) {
    this.kind = kind;
    this.coords = coords;
  }

  addColorStop(offset: number, color: string): void {
    const o = Math.max(0, Math.min(1, Number(offset) || 0));
    this.stops.push({ offset: o, color: String(color || '#000000') });
  }
}

interface RecorderState {
  matrix: Matrix2D;
  fillStyle: string | SvgRecordedGradient;
  strokeStyle: string | SvgRecordedGradient;
  lineWidth: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  miterLimit: number;
  lineDash: number[];
  lineDashOffset: number;
  globalAlpha: number;
  globalCompositeOperation: GlobalCompositeOperation;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  scopeDepth: number;
}

const CSS_COLOR_HEX: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  yellow: '#ffff00',
  cyan: '#00ffff',
  magenta: '#ff00ff',
  silver: '#c0c0c0',
  gray: '#808080',
  grey: '#808080',
  maroon: '#800000',
  purple: '#800080',
  fuchsia: '#ff00ff',
  lime: '#00ff00',
  olive: '#808000',
  navy: '#000080',
  teal: '#008080',
  aqua: '#00ffff',
  orange: '#ffa500',
  pink: '#ffc0cb',
  indigo: '#4b0082',
  gold: '#ffd700',
};

function byteToHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
}

export function parseCssColorToSvg(raw: unknown): { hex: string; alpha: number } {
  if (typeof raw !== 'string') return { hex: '#000000', alpha: 1 };
  const s = raw.trim();
  if (!s) return { hex: '#000000', alpha: 1 };
  const low = s.toLowerCase();
  if (low === 'none' || low === 'transparent') {
    return { hex: 'none', alpha: 0 };
  }

  if (low.startsWith('#')) {
    const h = low.slice(1);
    if (h.length === 3 && /^[0-9a-f]{3}$/.test(h)) {
      return { hex: `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`, alpha: 1 };
    }
    if (h.length === 4 && /^[0-9a-f]{4}$/.test(h)) {
      const a = parseInt(h[3] + h[3], 16) / 255;
      return { hex: `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`, alpha: a };
    }
    if (h.length === 6 && /^[0-9a-f]{6}$/.test(h)) {
      return { hex: `#${h}`, alpha: 1 };
    }
    if (h.length === 8 && /^[0-9a-f]{8}$/.test(h)) {
      const a = parseInt(h.slice(6, 8), 16) / 255;
      return { hex: `#${h.slice(0, 6)}`, alpha: a };
    }
  }

  const rgbMatch = low.match(
    /^rgba?\(\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/
  );
  if (rgbMatch) {
    const comp = (tok: string) =>
      tok.endsWith('%') ? (parseFloat(tok) / 100) * 255 : parseFloat(tok);
    const r = comp(rgbMatch[1]);
    const g = comp(rgbMatch[2]);
    const b = comp(rgbMatch[3]);
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
    }
    return {
      hex: `#${byteToHex(r)}${byteToHex(g)}${byteToHex(b)}`,
      alpha: Math.max(0, Math.min(1, Number.isFinite(a) ? a : 1)),
    };
  }

  if (low in CSS_COLOR_HEX) {
    return { hex: CSS_COLOR_HEX[low], alpha: 1 };
  }
  return { hex: '#000000', alpha: 1 };
}

function mulMatrix(m1: Matrix2D, m2: Matrix2D): Matrix2D {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function isIdentityMatrix(m: Matrix2D): boolean {
  return (
    Math.abs(m[0] - 1) < 1e-6 &&
    Math.abs(m[1]) < 1e-6 &&
    Math.abs(m[2]) < 1e-6 &&
    Math.abs(m[3] - 1) < 1e-6 &&
    Math.abs(m[4]) < 1e-4 &&
    Math.abs(m[5]) < 1e-4
  );
}

function matrixAttr(m: Matrix2D): string {
  if (isIdentityMatrix(m)) return '';
  if (
    Math.abs(m[0] - 1) < 1e-6 &&
    Math.abs(m[1]) < 1e-6 &&
    Math.abs(m[2]) < 1e-6 &&
    Math.abs(m[3] - 1) < 1e-6
  ) {
    return ` transform="translate(${fmt(m[4])},${fmt(m[5])})"`;
  }
  return ` transform="matrix(${fmt(m[0])} ${fmt(m[1])} ${fmt(m[2])} ${fmt(m[3])} ${fmt(m[4])} ${fmt(m[5])})"`;
}

function transformMatrixStr(m: Matrix2D): string {
  if (isIdentityMatrix(m)) return '';
  if (
    Math.abs(m[0] - 1) < 1e-6 &&
    Math.abs(m[1]) < 1e-6 &&
    Math.abs(m[2]) < 1e-6 &&
    Math.abs(m[3] - 1) < 1e-6
  ) {
    return `translate(${fmt(m[4])},${fmt(m[5])})`;
  }
  return `matrix(${fmt(m[0])} ${fmt(m[1])} ${fmt(m[2])} ${fmt(m[3])} ${fmt(m[4])} ${fmt(m[5])})`;
}

let cachedMeasureCtx: AnyCanvasContext | null | undefined = undefined;

function getSharedMeasureCtx(): AnyCanvasContext | null {
  if (cachedMeasureCtx !== undefined) return cachedMeasureCtx;
  try {
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      cachedMeasureCtx = c.getContext('2d');
      if (cachedMeasureCtx) return cachedMeasureCtx;
    }
    if (typeof OffscreenCanvas !== 'undefined') {
      cachedMeasureCtx = new OffscreenCanvas(16, 16).getContext('2d');
      if (cachedMeasureCtx) return cachedMeasureCtx;
    }
  } catch {
    // Fallback below
  }
  cachedMeasureCtx = null;
  return null;
}

function parseCssFontString(fontRaw: string): {
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
} {
  const f = (fontRaw || '').trim();
  const sizeMatch = f.match(/(\d+(?:\.\d+)?)px\s+([\s\S]+)$/i);
  const fontSize = sizeMatch ? Math.max(1, parseFloat(sizeMatch[1])) : 16;
  const familyPart = sizeMatch ? sizeMatch[2].trim() : '"Outfit", sans-serif';
  const prefix = sizeMatch ? f.slice(0, sizeMatch.index).toLowerCase() : f.toLowerCase();

  const fontStyle = prefix.includes('italic') ? 'italic' : 'normal';
  let fontWeight = '700';
  const numWeight = prefix.match(/\b([1-9]00)\b/);
  if (numWeight) {
    fontWeight = numWeight[1];
  } else if (prefix.includes('bold')) {
    fontWeight = '700';
  } else if (prefix.includes('normal')) {
    fontWeight = '400';
  } else if (!prefix.trim()) {
    fontWeight = '400';
  }

  return {
    fontFamily: familyPart.replace(/\s+/g, ' '),
    fontSize,
    fontWeight,
    fontStyle,
  };
}

function normalizeCornerRadii(radii: unknown): [number, number, number, number] {
  const toR = (v: unknown): number => {
    if (typeof v === 'number') return Math.max(0, Number.isFinite(v) ? v : 0);
    if (v && typeof v === 'object' && 'x' in (v as any)) {
      return Math.max(0, Number((v as any).x) || 0);
    }
    return 0;
  };
  if (Array.isArray(radii)) {
    if (radii.length === 0) return [0, 0, 0, 0];
    if (radii.length === 1) {
      const r = toR(radii[0]);
      return [r, r, r, r];
    }
    if (radii.length === 2) {
      const a = toR(radii[0]);
      const b = toR(radii[1]);
      return [a, b, a, b];
    }
    if (radii.length === 3) {
      const a = toR(radii[0]);
      const b = toR(radii[1]);
      const c = toR(radii[2]);
      return [a, b, c, b];
    }
    return [toR(radii[0]), toR(radii[1]), toR(radii[2]), toR(radii[3])];
  }
  const r = toR(radii);
  return [r, r, r, r];
}

function cloneState(s: RecorderState, scopeDepth: number): RecorderState {
  return {
    matrix: [...s.matrix] as Matrix2D,
    fillStyle: s.fillStyle,
    strokeStyle: s.strokeStyle,
    lineWidth: s.lineWidth,
    lineCap: s.lineCap,
    lineJoin: s.lineJoin,
    miterLimit: s.miterLimit,
    lineDash: [...s.lineDash],
    lineDashOffset: s.lineDashOffset,
    globalAlpha: s.globalAlpha,
    globalCompositeOperation: s.globalCompositeOperation,
    font: s.font,
    textAlign: s.textAlign,
    textBaseline: s.textBaseline,
    shadowColor: s.shadowColor,
    shadowBlur: s.shadowBlur,
    shadowOffsetX: s.shadowOffsetX,
    shadowOffsetY: s.shadowOffsetY,
    scopeDepth,
  };
}

interface ScopeFrame {
  prefix: string;
  suffix: string;
  items: string[];
}

export class SvgRecorderContext2D {
  readonly canvas: SvgRecorderCanvas;
  private idSeq = 0;
  private defs: string[] = [];
  private scopeStack: ScopeFrame[] = [{ prefix: '', suffix: '', items: [] }];
  private stateStack: RecorderState[] = [];
  private pathChunks: string[] = [];
  private hasCurrentPoint = false;
  private slotTransform: Matrix2D | null = null;
  private slotToken: string | null = null;

  private state: RecorderState = {
    matrix: [1, 0, 0, 1, 0, 0],
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 10,
    lineDash: [],
    lineDashOffset: 0,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    font: '10px sans-serif',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    shadowColor: 'rgba(0, 0, 0, 0)',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    scopeDepth: 1,
  };

  constructor(canvas: SvgRecorderCanvas, private readonly idPrefix: string) {
    this.canvas = canvas;
  }

  get fillStyle(): any {
    return this.state.fillStyle;
  }
  set fillStyle(v: any) {
    if (v instanceof SvgRecordedGradient || typeof v === 'string') {
      this.state.fillStyle = v;
    }
  }

  get strokeStyle(): any {
    return this.state.strokeStyle;
  }
  set strokeStyle(v: any) {
    if (v instanceof SvgRecordedGradient || typeof v === 'string') {
      this.state.strokeStyle = v;
    }
  }

  get lineWidth(): number {
    return this.state.lineWidth;
  }
  set lineWidth(v: number) {
    if (Number.isFinite(v) && v > 0) this.state.lineWidth = v;
  }

  get lineCap(): CanvasLineCap {
    return this.state.lineCap;
  }
  set lineCap(v: CanvasLineCap) {
    this.state.lineCap = v;
  }

  get lineJoin(): CanvasLineJoin {
    return this.state.lineJoin;
  }
  set lineJoin(v: CanvasLineJoin) {
    this.state.lineJoin = v;
  }

  get miterLimit(): number {
    return this.state.miterLimit;
  }
  set miterLimit(v: number) {
    if (Number.isFinite(v) && v > 0) this.state.miterLimit = v;
  }

  get lineDashOffset(): number {
    return this.state.lineDashOffset;
  }
  set lineDashOffset(v: number) {
    if (Number.isFinite(v)) this.state.lineDashOffset = v;
  }

  get globalAlpha(): number {
    return this.state.globalAlpha;
  }
  set globalAlpha(v: number) {
    if (Number.isFinite(v)) this.state.globalAlpha = Math.max(0, Math.min(1, v));
  }

  get globalCompositeOperation(): GlobalCompositeOperation {
    return this.state.globalCompositeOperation;
  }
  set globalCompositeOperation(v: GlobalCompositeOperation) {
    this.state.globalCompositeOperation = v;
  }

  get font(): string {
    return this.state.font;
  }
  set font(v: string) {
    if (typeof v === 'string' && v.trim()) this.state.font = v;
  }

  get textAlign(): CanvasTextAlign {
    return this.state.textAlign;
  }
  set textAlign(v: CanvasTextAlign) {
    this.state.textAlign = v;
  }

  get textBaseline(): CanvasTextBaseline {
    return this.state.textBaseline;
  }
  set textBaseline(v: CanvasTextBaseline) {
    this.state.textBaseline = v;
  }

  get shadowColor(): string {
    return this.state.shadowColor;
  }
  set shadowColor(v: string) {
    this.state.shadowColor = String(v || 'rgba(0,0,0,0)');
  }

  get shadowBlur(): number {
    return this.state.shadowBlur;
  }
  set shadowBlur(v: number) {
    if (Number.isFinite(v) && v >= 0) this.state.shadowBlur = v;
  }

  get shadowOffsetX(): number {
    return this.state.shadowOffsetX;
  }
  set shadowOffsetX(v: number) {
    if (Number.isFinite(v)) this.state.shadowOffsetX = v;
  }

  get shadowOffsetY(): number {
    return this.state.shadowOffsetY;
  }
  set shadowOffsetY(v: number) {
    if (Number.isFinite(v)) this.state.shadowOffsetY = v;
  }

  setLineDash(segments: number[]): void {
    this.state.lineDash = Array.isArray(segments) ? segments.map(Number).filter((n) => Number.isFinite(n) && n >= 0) : [];
  }

  getLineDash(): number[] {
    return [...this.state.lineDash];
  }

  save(): void {
    this.stateStack.push(cloneState(this.state, this.scopeStack.length));
  }

  restore(): void {
    const prev = this.stateStack.pop();
    if (!prev) return;
    while (this.scopeStack.length > prev.scopeDepth && this.scopeStack.length > 1) {
      const closed = this.scopeStack.pop()!;
      const body = `${closed.prefix}${closed.items.join('')}${closed.suffix}`;
      this.currentScope().items.push(body);
    }
    this.state = prev;
  }

  translate(x: number, y: number): void {
    this.state.matrix = mulMatrix(this.state.matrix, [1, 0, 0, 1, x, y]);
  }

  rotate(angleRad: number): void {
    const c = Math.cos(angleRad);
    const s = Math.sin(angleRad);
    this.state.matrix = mulMatrix(this.state.matrix, [c, s, -s, c, 0, 0]);
  }

  scale(sx: number, sy: number): void {
    this.state.matrix = mulMatrix(this.state.matrix, [sx, 0, 0, sy, 0, 0]);
  }

  transform(a: number, b: number, c: number, d: number, e: number, f: number): void {
    this.state.matrix = mulMatrix(this.state.matrix, [a, b, c, d, e, f]);
  }

  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void {
    this.state.matrix = [a, b, c, d, e, f];
  }

  createLinearGradient(x0: number, y0: number, x1: number, y1: number): SvgRecordedGradient {
    return new SvgRecordedGradient('linear', [x0, y0, x1, y1]);
  }

  createRadialGradient(
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number
  ): SvgRecordedGradient {
    return new SvgRecordedGradient('radial', [x0, y0, r0, x1, y1, r1]);
  }

  beginPath(): void {
    this.pathChunks = [];
    this.hasCurrentPoint = false;
  }

  closePath(): void {
    if (this.pathChunks.length > 0) {
      this.pathChunks.push('Z');
    }
  }

  moveTo(x: number, y: number): void {
    this.pathChunks.push(`M${fmt(x)},${fmt(y)}`);
    this.hasCurrentPoint = true;
  }

  lineTo(x: number, y: number): void {
    if (!this.hasCurrentPoint) {
      this.moveTo(x, y);
      return;
    }
    this.pathChunks.push(`L${fmt(x)},${fmt(y)}`);
  }

  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void {
    if (!this.hasCurrentPoint) {
      this.moveTo(cpx, cpy);
    }
    this.pathChunks.push(`Q${fmt(cpx)},${fmt(cpy)} ${fmt(x)},${fmt(y)}`);
    this.hasCurrentPoint = true;
  }

  bezierCurveTo(
    cp1x: number,
    cp1y: number,
    cp2x: number,
    cp2y: number,
    x: number,
    y: number
  ): void {
    if (!this.hasCurrentPoint) {
      this.moveTo(cp1x, cp1y);
    }
    this.pathChunks.push(
      `C${fmt(cp1x)},${fmt(cp1y)} ${fmt(cp2x)},${fmt(cp2y)} ${fmt(x)},${fmt(y)}`
    );
    this.hasCurrentPoint = true;
  }

  rect(x: number, y: number, w: number, h: number): void {
    let rx = x;
    let ry = y;
    let rw = w;
    let rh = h;
    if (rw < 0) {
      rx += rw;
      rw = -rw;
    }
    if (rh < 0) {
      ry += rh;
      rh = -rh;
    }
    this.pathChunks.push(`M${fmt(rx)},${fmt(ry)}h${fmt(rw)}v${fmt(rh)}h${fmt(-rw)}Z`);
    this.hasCurrentPoint = true;
  }

  roundRect(x: number, y: number, w: number, h: number, radii: unknown = 0): void {
    let rx = x;
    let ry = y;
    let rw = w;
    let rh = h;
    if (rw < 0) {
      rx += rw;
      rw = -rw;
    }
    if (rh < 0) {
      ry += rh;
      rh = -rh;
    }
    if (rw <= 0 || rh <= 0) return;

    let [rTL, rTR, rBR, rBL] = normalizeCornerRadii(radii);
    const scale = Math.min(
      1,
      rTL + rTR > 0 ? rw / (rTL + rTR) : 1,
      rBL + rBR > 0 ? rw / (rBL + rBR) : 1,
      rTL + rBL > 0 ? rh / (rTL + rBL) : 1,
      rTR + rBR > 0 ? rh / (rTR + rBR) : 1
    );
    if (scale < 1) {
      rTL *= scale;
      rTR *= scale;
      rBR *= scale;
      rBL *= scale;
    }
    this.pathChunks.push(roundedRectD(rx, ry, rw, rh, rTL, rTR, rBR, rBL));
    this.hasCurrentPoint = true;
  }

  arc(
    cx: number,
    cy: number,
    r: number,
    startAngle: number,
    endAngle: number,
    anticlockwise = false
  ): void {
    this.ellipse(cx, cy, r, r, 0, startAngle, endAngle, anticlockwise);
  }

  ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rotation: number,
    startAngle: number,
    endAngle: number,
    anticlockwise = false
  ): void {
    if (rx <= 0 && ry <= 0) return;
    const arx = Math.abs(rx);
    const ary = Math.abs(ry);
    const cosR = Math.cos(rotation);
    const sinR = Math.sin(rotation);
    const rotDeg = (rotation * 180) / Math.PI;

    const ptAt = (theta: number): [number, number] => {
      const lx = arx * Math.cos(theta);
      const ly = ary * Math.sin(theta);
      return [cx + lx * cosR - ly * sinR, cy + lx * sinR + ly * cosR];
    };

    const [sx, sy] = ptAt(startAngle);
    if (this.hasCurrentPoint) {
      this.pathChunks.push(`L${fmt(sx)},${fmt(sy)}`);
    } else {
      this.pathChunks.push(`M${fmt(sx)},${fmt(sy)}`);
      this.hasCurrentPoint = true;
    }

    let delta = endAngle - startAngle;
    const twoPi = Math.PI * 2;
    if (!anticlockwise) {
      if (delta >= twoPi - 1e-6) {
        const midAngle = startAngle + Math.PI;
        const [mx, my] = ptAt(midAngle);
        const [ex, ey] = ptAt(startAngle + twoPi);
        this.pathChunks.push(
          `A${fmt(arx)},${fmt(ary)} ${fmt(rotDeg)} 0 1 ${fmt(mx)},${fmt(my)}`,
          `A${fmt(arx)},${fmt(ary)} ${fmt(rotDeg)} 0 1 ${fmt(ex)},${fmt(ey)}`
        );
        return;
      }
      delta = ((delta % twoPi) + twoPi) % twoPi;
      if (Math.abs(endAngle - startAngle) > 1e-6 && delta < 1e-6) delta = twoPi;
    } else {
      if (delta <= -twoPi + 1e-6) {
        const midAngle = startAngle - Math.PI;
        const [mx, my] = ptAt(midAngle);
        const [ex, ey] = ptAt(startAngle - twoPi);
        this.pathChunks.push(
          `A${fmt(arx)},${fmt(ary)} ${fmt(rotDeg)} 0 0 ${fmt(mx)},${fmt(my)}`,
          `A${fmt(arx)},${fmt(ary)} ${fmt(rotDeg)} 0 0 ${fmt(ex)},${fmt(ey)}`
        );
        return;
      }
      delta = -(((startAngle - endAngle) % twoPi + twoPi) % twoPi);
      if (Math.abs(endAngle - startAngle) > 1e-6 && Math.abs(delta) < 1e-6) delta = -twoPi;
    }

    if (Math.abs(delta) < 1e-6) return;

    const sweep = anticlockwise ? 0 : 1;
    if (Math.abs(delta) > Math.PI + 1e-6) {
      const half = delta * 0.5;
      const [mx, my] = ptAt(startAngle + half);
      const [ex, ey] = ptAt(startAngle + delta);
      this.pathChunks.push(
        `A${fmt(arx)},${fmt(ary)} ${fmt(rotDeg)} 0 ${sweep} ${fmt(mx)},${fmt(my)}`,
        `A${fmt(arx)},${fmt(ary)} ${fmt(rotDeg)} 0 ${sweep} ${fmt(ex)},${fmt(ey)}`
      );
    } else {
      const largeArc = Math.abs(delta) > Math.PI ? 1 : 0;
      const [ex, ey] = ptAt(startAngle + delta);
      this.pathChunks.push(
        `A${fmt(arx)},${fmt(ary)} ${fmt(rotDeg)} ${largeArc} ${sweep} ${fmt(ex)},${fmt(ey)}`
      );
    }
  }

  clip(): void {
    const d = this.pathChunks.join(' ').trim();
    if (!d) return;
    const cpId = this.nextId('cp');
    const mAttr = matrixAttr(this.state.matrix);
    this.defs.push(`<clipPath id="${cpId}"><path d="${d}"${mAttr}/></clipPath>`);
    this.scopeStack.push({
      prefix: `<g clip-path="url(#${cpId})">`,
      suffix: '</g>',
      items: [],
    });
  }

  fill(fillRule: 'nonzero' | 'evenodd' = 'nonzero'): void {
    const d = this.pathChunks.join(' ').trim();
    if (!d) return;

    if (this.state.globalCompositeOperation === 'destination-out') {
      this.applyDestinationOutMask(d, fillRule);
      return;
    }

    const { paint, alpha } = this.resolvePaint(this.state.fillStyle);
    if (paint === 'none' || alpha <= 0) return;

    const effAlpha = alpha * this.state.globalAlpha;
    if (effAlpha <= 0) return;

    const mAttr = matrixAttr(this.state.matrix);
    this.maybeEmitVectorShadow(d, fillRule, mAttr, false);

    const opAttr = effAlpha < 0.999 ? ` fill-opacity="${fmt(effAlpha)}"` : '';
    const ruleAttr = fillRule === 'evenodd' ? ' fill-rule="evenodd"' : '';
    this.currentScope().items.push(
      `<path d="${d}" fill="${escapeXml(paint)}"${opAttr}${ruleAttr}${mAttr}/>`
    );
  }

  stroke(): void {
    const d = this.pathChunks.join(' ').trim();
    if (!d) return;
    const { paint, alpha } = this.resolvePaint(this.state.strokeStyle);
    if (paint === 'none' || alpha <= 0) return;

    const effAlpha = alpha * this.state.globalAlpha;
    if (effAlpha <= 0) return;

    const mAttr = matrixAttr(this.state.matrix);
    this.maybeEmitVectorShadow(d, 'nonzero', mAttr, true);

    const opAttr = effAlpha < 0.999 ? ` stroke-opacity="${fmt(effAlpha)}"` : '';
    const capAttr = this.state.lineCap !== 'butt' ? ` stroke-linecap="${this.state.lineCap}"` : '';
    const joinAttr = this.state.lineJoin !== 'miter' ? ` stroke-linejoin="${this.state.lineJoin}"` : '';
    const dashAttr =
      this.state.lineDash.length > 0
        ? ` stroke-dasharray="${this.state.lineDash.map(fmt).join(',')}"`
        : '';
    const dashOffAttr =
      this.state.lineDashOffset !== 0 ? ` stroke-dashoffset="${fmt(this.state.lineDashOffset)}"` : '';
    this.currentScope().items.push(
      `<path d="${d}" fill="none" stroke="${escapeXml(paint)}" stroke-width="${fmt(
        this.state.lineWidth
      )}"${opAttr}${capAttr}${joinAttr}${dashAttr}${dashOffAttr}${mAttr}/>`
    );
  }

  fillRect(x: number, y: number, w: number, h: number): void {
    if (w === 0 || h === 0) return;
    this.beginPath();
    this.rect(x, y, w, h);
    this.fill();
  }

  strokeRect(x: number, y: number, w: number, h: number): void {
    if (w === 0 || h === 0) return;
    this.beginPath();
    this.rect(x, y, w, h);
    this.stroke();
  }

  clearRect(_x: number, _y: number, _w: number, _h: number): void {
    // No-op on initial transparent SVG recording buffer
  }

  measureText(text: string): { width: number } {
    const mCtx = getSharedMeasureCtx();
    if (mCtx) {
      mCtx.font = this.state.font;
      const res = mCtx.measureText(text);
      if (res && typeof res.width === 'number' && res.width > 0) {
        return { width: res.width };
      }
    }
    const { fontSize } = parseCssFontString(this.state.font);
    return { width: String(text || '').length * fontSize * 0.62 };
  }

  fillText(text: string, x: number, y: number, maxWidth?: number): void {
    const str = String(text ?? '');
    if (!str) return;
    const { paint, alpha } = this.resolvePaint(this.state.fillStyle);
    if (paint === 'none' || alpha <= 0) return;
    const effAlpha = alpha * this.state.globalAlpha;
    if (effAlpha <= 0) return;

    const { fontFamily, fontSize, fontWeight, fontStyle } = parseCssFontString(this.state.font);
    let finalSize = fontSize;
    if (typeof maxWidth === 'number' && maxWidth > 0) {
      const measured = this.measureText(str).width;
      if (measured > maxWidth && measured > 0) {
        finalSize = Math.max(4, fontSize * (maxWidth / measured));
      }
    }

    const anchorMap: Record<string, string> = {
      start: 'start',
      left: 'start',
      center: 'middle',
      end: 'end',
      right: 'end',
    };
    const baselineMap: Record<string, string> = {
      top: 'hanging',
      hanging: 'hanging',
      middle: 'central',
      alphabetic: 'alphabetic',
      ideographic: 'ideographic',
      bottom: 'text-after-edge',
    };
    const anchor = anchorMap[this.state.textAlign] || 'start';
    const baseline = baselineMap[this.state.textBaseline] || 'alphabetic';

    const mAttr = matrixAttr(this.state.matrix);
    const opAttr = effAlpha < 0.999 ? ` fill-opacity="${fmt(effAlpha)}"` : '';
    const styleAttr = fontStyle !== 'normal' ? ` font-style="${fontStyle}"` : '';

    // Vector drop shadow behind text when shadowBlur/Offset active
    if (this.hasActiveShadow()) {
      const sh = parseCssColorToSvg(this.state.shadowColor);
      if (sh.hex !== 'none' && sh.alpha > 0) {
        const shAlpha = sh.alpha * this.state.globalAlpha * 0.45;
        this.currentScope().items.push(
          `<text x="${fmt(x + this.state.shadowOffsetX)}" y="${fmt(
            y + this.state.shadowOffsetY
          )}" font-family="${escapeXml(fontFamily)}" font-weight="${fontWeight}"${styleAttr} font-size="${fmt(
            finalSize
          )}" text-anchor="${anchor}" dominant-baseline="${baseline}" fill="${escapeXml(
            sh.hex
          )}" fill-opacity="${fmt(shAlpha)}"${mAttr}>${escapeXml(str)}</text>`
        );
      }
    }

    this.currentScope().items.push(
      `<text x="${fmt(x)}" y="${fmt(y)}" font-family="${escapeXml(
        fontFamily
      )}" font-weight="${fontWeight}"${styleAttr} font-size="${fmt(
        finalSize
      )}" text-anchor="${anchor}" dominant-baseline="${baseline}" fill="${escapeXml(
        paint
      )}"${opAttr}${mAttr}>${escapeXml(str)}</text>`
    );
  }

  drawImage(source: any, dx: number, dy: number, dw?: number, dh?: number): void {
    if (!source) return;
    const srcW = Number(source.width) || 1;
    const srcH = Number(source.height) || 1;
    const drawW = typeof dw === 'number' && dw > 0 ? dw : srcW;
    const drawH = typeof dh === 'number' && dh > 0 ? dh : srcH;
    const sx = drawW / srcW;
    const sy = drawH / srcH;

    const placeM = mulMatrix(this.state.matrix, [sx, 0, 0, sy, dx, dy]);

    if (source.__svgSlotId && typeof source.__svgSlotId === 'string') {
      const token = `${QR_SLOT_TOKEN_PREFIX}${++this.idSeq}__`;
      this.slotToken = token;
      this.slotTransform = placeM;
      this.currentScope().items.push(token);
      return;
    }

    if (source instanceof SvgRecorderCanvas) {
      const child = source._finalize();
      if (child.defsMarkup) {
        this.defs.push(child.defsMarkup);
      }
      const mStr = transformMatrixStr(placeM);
      const wrap = mStr ? `<g transform="${mStr}">${child.bodyMarkup}</g>` : child.bodyMarkup;
      this.currentScope().items.push(wrap);
    }
  }

  private currentScope(): ScopeFrame {
    return this.scopeStack[this.scopeStack.length - 1];
  }

  private nextId(kind: string): string {
    this.idSeq += 1;
    return `${this.idPrefix}${kind}_${this.idSeq}`;
  }

  private resolvePaint(style: string | SvgRecordedGradient): { paint: string; alpha: number } {
    if (style instanceof SvgRecordedGradient) {
      const gid = this.nextId('grad');
      const stopsXml = [...style.stops]
        .sort((a, b) => a.offset - b.offset)
        .map((st) => {
          const parsed = parseCssColorToSvg(st.color);
          const sc = parsed.hex === 'none' ? '#000000' : parsed.hex;
          const so = parsed.alpha < 0.999 ? ` stop-opacity="${fmt(parsed.alpha)}"` : '';
          return `<stop offset="${fmt(st.offset * 100)}%" stop-color="${escapeXml(sc)}"${so}/>`;
        })
        .join('');

      if (style.kind === 'linear') {
        const [x0, y0, x1, y1] = style.coords;
        this.defs.push(
          `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${fmt(x0)}" y1="${fmt(
            y0
          )}" x2="${fmt(x1)}" y2="${fmt(y1)}">${stopsXml}</linearGradient>`
        );
      } else {
        const [x0, y0, r0, x1, y1, r1] = style.coords;
        const frAttr = r0 > 0 ? ` fr="${fmt(r0)}"` : '';
        this.defs.push(
          `<radialGradient id="${gid}" gradientUnits="userSpaceOnUse" cx="${fmt(x1)}" cy="${fmt(
            y1
          )}" r="${fmt(Math.max(0.001, r1))}" fx="${fmt(x0)}" fy="${fmt(
            y0
          )}"${frAttr}>${stopsXml}</radialGradient>`
        );
      }
      return { paint: `url(#${gid})`, alpha: 1 };
    }
    const c = parseCssColorToSvg(style);
    return { paint: c.hex, alpha: c.alpha };
  }

  private hasActiveShadow(): boolean {
    if (this.state.shadowBlur <= 0 && Math.abs(this.state.shadowOffsetX) < 0.1 && Math.abs(this.state.shadowOffsetY) < 0.1) {
      return false;
    }
    const parsed = parseCssColorToSvg(this.state.shadowColor);
    return parsed.hex !== 'none' && parsed.alpha > 0.005;
  }

  private maybeEmitVectorShadow(
    d: string,
    fillRule: 'nonzero' | 'evenodd',
    mAttr: string,
    isStroke: boolean
  ): void {
    if (!this.hasActiveShadow()) return;
    const sh = parseCssColorToSvg(this.state.shadowColor);
    const ox = this.state.shadowOffsetX;
    const oy = this.state.shadowOffsetY;
    const blur = this.state.shadowBlur;
    const rings = blur > 2 ? 4 : 1;
    const baseOpacity = sh.alpha * this.state.globalAlpha;

    for (let i = rings; i >= 1; i--) {
      const frac = i / rings;
      const spread = blur * frac * 0.45;
      const ringAlpha = baseOpacity * (isStroke ? 0.22 : 0.25) * (1 - frac * 0.65);
      if (ringAlpha <= 0.004) continue;
      const shM = mulMatrix(this.state.matrix, [1, 0, 0, 1, ox, oy]);
      const shMAttr = matrixAttr(shM);
      if (isStroke) {
        this.currentScope().items.push(
          `<path d="${d}" fill="none" stroke="${escapeXml(sh.hex)}" stroke-width="${fmt(
            this.state.lineWidth + spread * 2
          )}" stroke-opacity="${fmt(ringAlpha)}" stroke-linecap="round" stroke-linejoin="round"${shMAttr}/>`
        );
      } else {
        const ruleAttr = fillRule === 'evenodd' ? ' fill-rule="evenodd"' : '';
        if (spread > 0.25) {
          this.currentScope().items.push(
            `<path d="${d}" fill="${escapeXml(sh.hex)}" fill-opacity="${fmt(
              ringAlpha
            )}" stroke="${escapeXml(sh.hex)}" stroke-width="${fmt(
              spread * 2
            )}" stroke-opacity="${fmt(ringAlpha * 0.7)}" stroke-linejoin="round"${ruleAttr}${shMAttr}/>`
          );
        } else {
          this.currentScope().items.push(
            `<path d="${d}" fill="${escapeXml(sh.hex)}" fill-opacity="${fmt(
              ringAlpha
            )}"${ruleAttr}${shMAttr || mAttr}/>`
          );
        }
      }
    }
  }

  private applyDestinationOutMask(d: string, fillRule: 'nonzero' | 'evenodd'): void {
    const scope = this.currentScope();
    if (scope.items.length === 0) return;

    const priorContent = scope.items.join('');
    const maskId = this.nextId('mask');
    const mAttr = matrixAttr(this.state.matrix);
    const ruleAttr = fillRule === 'evenodd' ? ' fill-rule="evenodd"' : '';
    const w = Math.max(100, this.canvas.width);
    const h = Math.max(100, this.canvas.height);

    this.defs.push(
      `<mask id="${maskId}" maskUnits="userSpaceOnUse">` +
        `<rect x="${fmt(-w)}" y="${fmt(-h)}" width="${fmt(w * 3)}" height="${fmt(h * 3)}" fill="#ffffff"/>` +
        `<path d="${d}" fill="#000000"${ruleAttr}${mAttr}/>` +
      `</mask>`
    );
    scope.items = [`<g mask="url(#${maskId})">${priorContent}</g>`];
  }

  _finalize(): RecordedVectorResult {
    while (this.scopeStack.length > 1) {
      const closed = this.scopeStack.pop()!;
      this.scopeStack[this.scopeStack.length - 1].items.push(
        `${closed.prefix}${closed.items.join('')}${closed.suffix}`
      );
    }
    const defsMarkup = this.defs.join('');
    const bodyMarkup = this.scopeStack[0].items.join('');
    const slotToken = this.slotToken;
    const slotTransform = this.slotTransform;

    return {
      width: this.canvas.width,
      height: this.canvas.height,
      defsMarkup,
      bodyMarkup,
      slotToken,
      composeWithInnerQr: (innerQrMarkup: string) => {
        if (!slotToken) {
          return { defsMarkup, bodyMarkup };
        }
        const mStr = slotTransform ? transformMatrixStr(slotTransform) : '';
        const wrappedInner = mStr ? `<g transform="${mStr}">${innerQrMarkup}</g>` : innerQrMarkup;
        return {
          defsMarkup,
          bodyMarkup: bodyMarkup.replace(slotToken, wrappedInner),
        };
      },
    };
  }
}

export class SvgRecorderCanvas {
  width: number;
  height: number;
  private readonly ctx: SvgRecorderContext2D;

  constructor(width: number, height: number, idPrefix: string) {
    this.width = Math.max(1, Math.round(width));
    this.height = Math.max(1, Math.round(height));
    this.ctx = new SvgRecorderContext2D(this, idPrefix);
  }

  getContext(type: string): AnyCanvasContext | null {
    if (type !== '2d') return null;
    return this.ctx;
  }

  _finalize(): RecordedVectorResult {
    return this.ctx._finalize();
  }
}

/**
 * Captures any frame or silhouette renderer (`fn(slotCanvas)`) into vector SVG markup
 * wrapped around a virtual QR slot marker. Returns `null` if the renderer returns the
 * original slot canvas unchanged (no frame applied).
 */
export function captureVectorSlotLayer(
  slotWidth: number,
  slotHeight: number,
  idPrefix: string,
  fn: (slotCanvas: AnyCanvas) => AnyCanvas
): RecordedVectorResult | null {
  const virtualSlot: AnyCanvas = {
    width: Math.max(1, Math.round(slotWidth)),
    height: Math.max(1, Math.round(slotHeight)),
    __svgSlotId: 'qr_inner_slot',
  };

  let subCanvasCount = 0;
  const outCanvas = withSvgCanvasRecorder(
    {
      createRecorderCanvas: (w, h) => {
        subCanvasCount += 1;
        return new SvgRecorderCanvas(w, h, `${idPrefix}${subCanvasCount}_`);
      },
    },
    () => fn(virtualSlot)
  );

  if (outCanvas instanceof SvgRecorderCanvas) {
    return outCanvas._finalize();
  }
  return null;
}
