/**
 * Shared context, palette derivation, dashed/polygon primitives, and text helpers
 * for Real-World Canvas 2D frames (`realworldFrames.ts` and batch modules).
 */

import type { AnyCanvas, AnyCanvasContext } from '../canvasFactory';
import { getCanvasFont, hexToRgb, luminanceHex } from './colorAndFontUtils';

export interface RealworldTSCtx {
  baseCanvas: AnyCanvas;
  qrW: number;
  qrH: number;
  u: (val: number) => number;
  inkHex: string;
  accentHex: string;
  cardHex: string;
  textColor: string;
  cta: string;
  sublabels: string[];
  effTextSize: number;
  sidePad: number;
  cardR: number;
  strokeW: number;
  fontName: string;
  fit: (label: string, maxW: number, targetSz: number) => number;
  sublabel: (idx: number, fallback: string) => string;
}

export function resolvePalette(frameHex: string): { inkHex: string; accentHex: string } {
  const [r, g, b] = hexToRgb(frameHex);
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  const lum = luminanceHex(frameHex);
  if (chroma < 18 && lum < 120) {
    return { inkHex: frameHex, accentHex: frameHex };
  }
  return { inkHex: '#111827', accentHex: frameHex };
}

export function fillRoundedRect(
  ctx: AnyCanvasContext,
  x: number,
  y: number,
  w: number,
  h: number,
  radii: number | [number, number, number, number],
  fillStyle?: string,
  strokeStyle?: string,
  lineWidth = 1
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radii);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export function drawPolygon(
  ctx: AnyCanvasContext,
  pts: ReadonlyArray<readonly [number, number]>,
  fillStyle?: string,
  strokeStyle?: string,
  lineWidth = 1
): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export function measureTextWidth(
  ctx: AnyCanvasContext,
  label: string,
  fontSize: number,
  fontName?: string
): number {
  if (!label) return 0;
  ctx.save();
  ctx.font = getCanvasFont(fontName, fontSize);
  const w = ctx.measureText(label)?.width || 0;
  ctx.restore();
  return w;
}

export function drawCenteredText(
  ctx: AnyCanvasContext,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  label: string,
  fontSize: number,
  fontName: string | undefined,
  fillStyle: string
): void {
  if (!label) return;
  ctx.save();
  ctx.font = getCanvasFont(fontName, fontSize);
  ctx.fillStyle = fillStyle;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, (x0 + x1) * 0.5, (y0 + y1) * 0.5);
  ctx.restore();
}

export function drawLeftText(
  ctx: AnyCanvasContext,
  x: number,
  y0: number,
  y1: number,
  label: string,
  fontSize: number,
  fontName: string | undefined,
  fillStyle: string
): void {
  if (!label) return;
  ctx.save();
  ctx.font = getCanvasFont(fontName, fontSize);
  ctx.fillStyle = fillStyle;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, (y0 + y1) * 0.5);
  ctx.restore();
}

export function drawRightText(
  ctx: AnyCanvasContext,
  xRight: number,
  y0: number,
  y1: number,
  label: string,
  fontSize: number,
  fontName: string | undefined,
  fillStyle: string
): void {
  if (!label) return;
  ctx.save();
  ctx.font = getCanvasFont(fontName, fontSize);
  ctx.fillStyle = fillStyle;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, xRight, (y0 + y1) * 0.5);
  ctx.restore();
}

export function drawDashedRoundedRect(
  ctx: AnyCanvasContext,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  dash: number,
  gap: number,
  strokeStyle: string,
  lineWidth: number
): void {
  ctx.save();
  ctx.setLineDash([dash, gap]);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(1, lineWidth);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

export function roundedCornerArcPts(
  cx: number,
  cy: number,
  r: number,
  degStart: number,
  degEnd: number,
  steps = 8
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const ang = ((degStart + ((degEnd - degStart) * i) / steps) * Math.PI) / 180;
    pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
  }
  return pts;
}

export function punchTransparentCircle(
  ctx: AnyCanvasContext,
  cx: number,
  cy: number,
  r: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2, r), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
