import { createCanvas, type AnyCanvas, type AnyCanvasContext } from './canvasFactory';
import { DOT_DRAWER_REGISTRY, type ModuleNeighbors } from './drawerRegistry';
import { hexToRgb, shadeHex } from './frameEngine';
import {
  createEllipseBezierCmds,
  SILHOUETTE_SPECS,
  silhouetteCellHash,
  type AccentRole,
  type ContourCmd,
  type SilhouetteAccentSpec,
} from './silhouetteData';
import type { CanvasQRConfig } from './types';

type Pt = [number, number];
type Rgb = [number, number, number];

const OVERFLOW_DOT_STYLES = new Set([
  'isometric_3d',
  'love_gifts',
  'music_notes',
  'leaf_connect',
  'circuit_bridge',
  'shield_connect',
  'pipe_connect',
  'block_bridge',
]);

const OUTLINE_WEIGHT_MULT: Record<string, number> = {
  thin: 0.65,
  medium: 1.0,
  bold: 1.45,
};

function blendRgb(c1: Rgb, c2: Rgb, t: number): Rgb {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] * (1 - k) + c2[0] * k),
    Math.round(c1[1] * (1 - k) + c2[1] * k),
    Math.round(c1[2] * (1 - k) + c2[2] * k),
  ];
}

function rgbStr(rgb: Rgb, alpha = 1): string {
  if (alpha < 0.999) {
    return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
  }
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
    if (h < 0) h += 1;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function hsvToRgb(h: number, s: number, v: number): Rgb {
  const hh = ((h % 1) + 1) % 1;
  const ss = Math.max(0, Math.min(1, s));
  const vv = Math.max(0, Math.min(1, v));
  const i = Math.floor(hh * 6);
  const f = hh * 6 - i;
  const p = vv * (1 - ss);
  const q = vv * (1 - f * ss);
  const t = vv * (1 - (1 - f) * ss);
  let rn = vv;
  let gn = t;
  let bn = p;
  switch (i % 6) {
    case 1: rn = q; gn = vv; bn = p; break;
    case 2: rn = p; gn = vv; bn = t; break;
    case 3: rn = p; gn = q; bn = vv; break;
    case 4: rn = t; gn = p; bn = vv; break;
    case 5: rn = vv; gn = p; bn = q; break;
  }
  return [Math.round(rn * 255), Math.round(gn * 255), Math.round(bn * 255)];
}

function deriveFloralPalette(
  fgStart: Rgb,
  fgEnd: Rgb,
  backRgb: Rgb,
  colorMode: string
): [Rgb, Rgb, Rgb] {
  const bgAvg = (backRgb[0] + backRgb[1] + backRgb[2]) / 3;
  const isDefaultViolet =
    Math.abs(fgStart[0] - 124) <= 18 &&
    Math.abs(fgStart[1] - 58) <= 18 &&
    Math.abs(fgStart[2] - 237) <= 18 &&
    colorMode === 'match_dots' &&
    bgAvg > 180;

  if (isDefaultViolet) {
    return [
      [244, 63, 94],
      [236, 72, 153],
      [16, 185, 129],
    ];
  }

  const [h, s, v] = rgbToHsv(fgStart[0], fgStart[1], fgStart[2]);
  const bgLum = (0.299 * backRgb[0] + 0.587 * backRgb[1] + 0.114 * backRgb[2]) / 255;

  if (s < 0.12) {
    const targetV = bgLum < 0.45 ? 0.85 : 0.32;
    return [
      blendRgb(fgStart, fgEnd, 0.5),
      hsvToRgb(0.94, 0.45, targetV),
      hsvToRgb(0.42, 0.4, targetV),
    ];
  }

  const sameEnd = fgEnd[0] === fgStart[0] && fgEnd[1] === fgStart[1] && fgEnd[2] === fgStart[2];
  const core = sameEnd ? hsvToRgb(h + 0.08, Math.max(0.55, s), Math.max(0.55, v)) : fgEnd;
  const heart = hsvToRgb(h - 0.07, Math.max(0.55, s * 0.95), Math.min(0.92, Math.max(0.45, v)));
  const leaf = hsvToRgb(h + 0.32, Math.max(0.48, s * 0.85), Math.max(0.45, Math.min(0.85, v)));
  return [core, heart, leaf];
}

function flattenContourCmds(cmds: readonly ContourCmd[], width: number, curveSteps = 24): Pt[] {
  const pts: Pt[] = [];
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;
  const scale = width;

  for (const cmd of cmds) {
    if (cmd[0] === 'M') {
      curX = cmd[1] * scale;
      curY = cmd[2] * scale;
      startX = curX;
      startY = curY;
      pts.push([curX, curY]);
    } else if (cmd[0] === 'L') {
      curX = cmd[1] * scale;
      curY = cmd[2] * scale;
      pts.push([curX, curY]);
    } else if (cmd[0] === 'C') {
      const [, cx1N, cy1N, cx2N, cy2N, exN, eyN] = cmd;
      const cx1 = cx1N * scale;
      const cy1 = cy1N * scale;
      const cx2 = cx2N * scale;
      const cy2 = cy2N * scale;
      const ex = exN * scale;
      const ey = eyN * scale;
      const p0x = curX;
      const p0y = curY;
      for (let step = 1; step <= curveSteps; step++) {
        const t = step / curveSteps;
        const mt = 1 - t;
        const mt2 = mt * mt;
        const t2 = t * t;
        const x = mt2 * mt * p0x + 3 * mt2 * t * cx1 + 3 * mt * t2 * cx2 + t2 * t * ex;
        const y = mt2 * mt * p0y + 3 * mt2 * t * cy1 + 3 * mt * t2 * cy2 + t2 * t * ey;
        pts.push([x, y]);
      }
      curX = ex;
      curY = ey;
    } else if (cmd[0] === 'Z') {
      if (pts.length > 0 && (Math.abs(curX - startX) > 0.5 || Math.abs(curY - startY) > 0.5)) {
        pts.push([startX, startY]);
      }
    }
  }
  return pts;
}

function pointInPolygon(x: number, y: number, poly: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isInsetInsideContours(
  x: number,
  y: number,
  inset: number,
  polys: readonly Pt[][]
): boolean {
  const probes: readonly Pt[] =
    inset > 0.5
      ? [
          [x, y],
          [x - inset, y],
          [x + inset, y],
          [x, y - inset],
          [x, y + inset],
        ]
      : [[x, y]];

  return probes.every(([px, py]) => polys.some((poly) => pointInPolygon(px, py, poly)));
}

export function traceContourCmdsToCtx(
  ctx: AnyCanvasContext,
  contours: readonly (readonly ContourCmd[])[],
  width: number,
  offsetX = 0,
  offsetY = 0
): void {
  ctx.beginPath();
  for (const cmds of contours) {
    for (const cmd of cmds) {
      if (cmd[0] === 'M') {
        ctx.moveTo(offsetX + cmd[1] * width, offsetY + cmd[2] * width);
      } else if (cmd[0] === 'L') {
        ctx.lineTo(offsetX + cmd[1] * width, offsetY + cmd[2] * width);
      } else if (cmd[0] === 'C') {
        ctx.bezierCurveTo(
          offsetX + cmd[1] * width,
          offsetY + cmd[2] * width,
          offsetX + cmd[3] * width,
          offsetY + cmd[4] * width,
          offsetX + cmd[5] * width,
          offsetY + cmd[6] * width
        );
      } else if (cmd[0] === 'Z') {
        ctx.closePath();
      }
    }
  }
}

function createGradientFill(
  ctx: AnyCanvasContext,
  width: number,
  height: number,
  gradType: CanvasQRConfig['gradientType'],
  startColor: string,
  endColor: string
): string | CanvasGradient {
  if (gradType === 'solid' || startColor.toLowerCase() === endColor.toLowerCase()) {
    return startColor;
  }
  let grad: CanvasGradient;
  if (gradType === 'linear-v') {
    grad = ctx.createLinearGradient(0, 0, 0, height);
  } else if (gradType === 'linear-h') {
    grad = ctx.createLinearGradient(0, 0, width, 0);
  } else if (gradType === 'radial') {
    const cx = width / 2;
    const cy = height / 2;
    grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(cx, cy));
  } else if (gradType === 'diagonal-tr-bl') {
    grad = ctx.createLinearGradient(width, 0, 0, height);
  } else {
    grad = ctx.createLinearGradient(0, 0, width, height);
  }
  grad.addColorStop(0, startColor);
  grad.addColorStop(1, endColor);
  return grad;
}

function resolveRoleColor(
  role: AccentRole | undefined,
  accentHex: string,
  cardBgHex: string,
  alpha = 1
): string | null {
  if (!role) return null;
  if (role === 'highlight') {
    return `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
  }
  if (role === 'card_bg') {
    const rgb = hexToRgb(cardBgHex);
    return rgbStr(rgb, alpha);
  }
  if (role === 'accent_dark') {
    if (alpha < 0.999) {
      const rgb = hexToRgb(accentHex);
      return rgbStr([Math.max(0, rgb[0] - 28), Math.max(0, rgb[1] - 28), Math.max(0, rgb[2] - 28)], alpha);
    }
    return shadeHex(accentHex, -28);
  }
  if (role === 'accent_light') {
    const rgb = blendRgb(hexToRgb(accentHex), [255, 255, 255], 0.35);
    return rgbStr(rgb, alpha);
  }
  const rgb = hexToRgb(accentHex);
  return rgbStr(rgb, alpha);
}

function drawSilhouetteAccentsToCtx(
  ctx: AnyCanvasContext,
  accents: readonly SilhouetteAccentSpec[],
  width: number,
  accentHex: string,
  cardBgHex: string,
  offsetX = 0,
  offsetY = 0
): void {
  if (!accents || accents.length === 0) return;
  const w = width;
  ctx.save();
  ctx.translate(offsetX, offsetY);

  for (const acc of accents) {
    const alpha = acc.alpha ?? 1;
    const fillStyle = resolveRoleColor(acc.fill_role, accentHex, cardBgHex, alpha);
    const outlineStyle = resolveRoleColor(acc.outline_role, accentHex, cardBgHex, 1);
    const strokeStyle = resolveRoleColor(acc.stroke_role, accentHex, cardBgHex, alpha);
    const strokeW = Math.max(1, Math.round(w * (acc.stroke_factor ?? 0.008)));

    if (acc.type === 'rounded_rect') {
      const x = (acc.x ?? 0) * w;
      const y = (acc.y ?? 0) * w;
      const rw = (acc.w ?? 0) * w;
      const rh = (acc.h ?? 0) * w;
      const rr = Math.max(2, (acc.r ?? 0.015) * w);
      ctx.beginPath();
      if (typeof (ctx as any).roundRect === 'function') {
        (ctx as any).roundRect(x, y, rw, rh, rr);
      } else {
        ctx.rect(x, y, rw, rh);
      }
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (outlineStyle) {
        ctx.strokeStyle = outlineStyle;
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
    } else if (acc.type === 'ellipse') {
      const cmds = createEllipseBezierCmds(
        acc.cx ?? 0.5,
        acc.cy ?? 0.5,
        acc.rx ?? 0.04,
        acc.ry ?? 0.03,
        acc.angle ?? 0
      );
      traceContourCmdsToCtx(ctx, [cmds], w);
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (outlineStyle) {
        ctx.strokeStyle = outlineStyle;
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
    } else if (acc.type === 'circle') {
      const cx = (acc.cx ?? 0.5) * w;
      const cy = (acc.cy ?? 0.5) * w;
      const rad = Math.max(2, (acc.r ?? 0.025) * w);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (outlineStyle) {
        ctx.strokeStyle = outlineStyle;
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
    } else if (acc.type === 'line') {
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = strokeW;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo((acc.x1 ?? 0) * w, (acc.y1 ?? 0) * w);
        ctx.lineTo((acc.x2 ?? 0) * w, (acc.y2 ?? 0) * w);
        ctx.stroke();
      }
    } else if (acc.type === 'stroke_path' && acc.cmds) {
      if (strokeStyle) {
        traceContourCmdsToCtx(ctx, [acc.cmds], w);
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = strokeW;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    } else if (acc.type === 'fill_path' && acc.cmds) {
      traceContourCmdsToCtx(ctx, [acc.cmds], w);
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (outlineStyle) {
        ctx.strokeStyle = outlineStyle;
        ctx.lineWidth = strokeW;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function resolveFauxStep(modulesCount: number, fauxScale?: string): number {
  const mode = (fauxScale || 'auto').trim().toLowerCase();
  if (mode === 'bold') return 2;
  if (mode === 'fine') return 1;
  if (modulesCount >= 73) return 3;
  if (modulesCount >= 41) return 2;
  return 1;
}

function computeContourShadowPadding(
  canvasW: number,
  canvasH: number,
  shadowEffect: CanvasQRConfig['shadowEffect'],
  bgTransparent: boolean,
  outerBorderWidth: number
): { blurR: number; offY: number; marginX: number; marginY: number } {
  if (bgTransparent || outerBorderWidth > 0 || !shadowEffect || shadowEffect === 'none') {
    return { blurR: 0, offY: 0, marginX: 0, marginY: 0 };
  }
  const scale = Math.max(canvasW, canvasH) / 300;
  const rawBlur = (shadowEffect === 'soft' ? 25 : shadowEffect === 'elevated' ? 35 : 30) * scale;
  const blurR = Math.max(1, Math.min(140, Math.round(rawBlur)));
  const rawOff = (shadowEffect === 'elevated' ? 12 : shadowEffect === 'soft' ? 6 : 0) * scale;
  const offY = Math.max(0, Math.min(70, Math.round(rawOff)));
  return {
    blurR,
    offY,
    marginX: Math.round(blurR * 1.6),
    marginY: Math.round(blurR * 1.6) + offY,
  };
}

/**
 * Wraps the base QR canvas inside a Silhouette Camouflage contour with grid-aligned
 * decorative faux modules, protected quiet-zone moat, surface treatments, and contour shadows.
 */
export function applySilhouetteFrame(
  qrCanvas: AnyCanvas,
  config: CanvasQRConfig,
  modulesCount: number,
  boxSize: number,
  effectiveDotStyle?: string
): AnyCanvas {
  const style = (config.silhouetteStyle || 'none').trim().toLowerCase();
  const spec = SILHOUETTE_SPECS[style];
  if (style === 'none' || !spec) {
    return qrCanvas;
  }

  const s = Math.max(1, Math.round(boxSize || config.boxSize || 10));
  const qz = Math.max(0, config.quietZone ?? 4);
  const qrW = qrCanvas.width;
  const qrCells = Math.max(modulesCount + 2 * qz, Math.round(qrW / s));
  const slot = spec.qrSlot;

  const rawCanvasW = Math.max(qrW / slot.sizeRatio, qrW + s * 8);
  let cols = Math.max(modulesCount + 2 * qz + 8, Math.round(rawCanvasW / s));
  if ((cols - (modulesCount + 2 * qz)) % 2 !== 0 && Math.abs(slot.cx - 0.5) < 0.01) {
    cols += 1;
  }
  const rows = Math.max(cols, Math.round(cols * spec.aspectRatio));

  const canvasW = cols * s;
  const canvasH = rows * s;

  const qrCol = Math.max(2, Math.min(cols - qrCells - 2, Math.round(cols * slot.cx - qrCells / 2)));
  const qrRow = Math.max(2, Math.min(rows - qrCells - 2, Math.round(rows * slot.cy - qrCells / 2)));
  const qrX = qrCol * s;
  const qrY = qrRow * s;

  const backHex = config.bgColor || '#ffffff';
  const backRgb = hexToRgb(backHex);
  const dotsStart = config.dotsColor || '#000000';
  const dotsEnd =
    config.gradientType !== 'solid' && config.dotsColorEnd ? config.dotsColorEnd : dotsStart;
  const cMode = config.silhouetteColorMode || 'match_dots';

  let fauxStart = dotsStart;
  let fauxEnd = dotsEnd;
  let fauxGrad: CanvasQRConfig['gradientType'] = config.gradientType || 'solid';
  let outlineHex = dotsStart;

  if (cMode === 'custom') {
    const cHex = config.silhouetteColor || spec.defaultColor;
    fauxStart = cHex;
    fauxEnd = cHex;
    fauxGrad = 'solid';
    outlineHex = cHex;
  } else if (cMode === 'match_frame') {
    const fHex = config.frameColor || spec.defaultColor;
    fauxStart = fHex;
    fauxEnd = fHex;
    fauxGrad = 'solid';
    outlineHex = fHex;
  }

  const surface = (config.silhouetteSurface || 'clean').toLowerCase();
  const weightMult = OUTLINE_WEIGHT_MULT[(config.silhouetteOutlineWeight || 'medium').toLowerCase()] ?? 1.0;
  const strokeW = Math.max(2, Math.round(canvasW * spec.strokeFactor * weightMult));

  const stickerPad = surface === 'sticker' ? Math.max(4, Math.round(strokeW * 2.2)) : 0;
  const { blurR, offY: shadowOffY, marginX: shadowMX, marginY: shadowMY } = computeContourShadowPadding(
    canvasW,
    canvasH,
    config.shadowEffect,
    Boolean(config.bgTransparent),
    config.outerBorderWidth || 0
  );
  const padX = Math.max(stickerPad, shadowMX);
  const padTop = Math.max(stickerPad, shadowMY - shadowOffY);
  const padBot = Math.max(stickerPad, shadowMY);
  const totalW = canvasW + padX * 2;
  const totalH = canvasH + padTop + padBot;

  const dotStyle = effectiveDotStyle || config.dotStyle;
  const isOverflowDrawer = OVERFLOW_DOT_STYLES.has(dotStyle) || spec.cellMotif === 'floral';
  const dataCol0 = qrCol + qz;
  const dataRow0 = qrRow + qz;
  const effectiveMoat = Math.max(isOverflowDrawer || config.bgTransparent ? 4 : 3, qz);
  const moatX0 = (dataCol0 - effectiveMoat) * s;
  const moatX1 = (dataCol0 + modulesCount + effectiveMoat) * s;
  const moatY0 = (dataRow0 - effectiveMoat) * s;
  const moatY1 = (dataRow0 + modulesCount + effectiveMoat) * s;

  const fauxStep = resolveFauxStep(modulesCount, config.silhouetteFauxScale);
  const sFaux = s * fauxStep;
  const insetMargin = strokeW + Math.max(2, Math.floor(sFaux / 2));

  const polys = spec.contourPaths.map((cmds) => flattenContourCmds(cmds, canvasW, 24));
  const cOff = qrCol % fauxStep;
  const rOff = qrRow % fauxStep;
  const scols = Math.max(1, Math.floor((cols - cOff) / fauxStep));
  const srows = Math.max(1, Math.floor((rows - rOff) / fauxStep));

  const density = Math.max(0.25, Math.min(0.7, config.silhouetteDensity ?? 0.48));
  const cxSuper = Math.round((cols * slot.cx - cOff) / fauxStep);
  const cySuper = Math.round((rows * slot.cy - rOff) / fauxStep);
  const maxRad = Math.max(6, Math.max(scols, srows) * 0.48);

  const fauxGrid: boolean[][] = Array.from({ length: srows }, () =>
    Array<boolean>(scols).fill(false)
  );

  for (let sr = 0; sr < srows; sr++) {
    const py0 = rOff * s + sr * sFaux;
    const py1 = py0 + sFaux;
    const pyC = py0 + sFaux * 0.5;
    for (let sc = 0; sc < scols; sc++) {
      const px0 = cOff * s + sc * sFaux;
      const px1 = px0 + sFaux;
      if (px1 > moatX0 && px0 < moatX1 && py1 > moatY0 && py0 < moatY1) {
        continue;
      }
      const pxC = px0 + sFaux * 0.5;
      if (!isInsetInsideContours(pxC, pyC, insetMargin, polys)) {
        continue;
      }
      const dr = sr - cySuper;
      const dc = sc - cxSuper;
      let thresh = density;
      if (spec.radialFade) {
        const distNorm = Math.hypot(dr, dc) / maxRad;
        thresh = density * Math.max(0.32, 1.05 - 0.55 * distNorm);
      }
      if (silhouetteCellHash(dr, dc) < thresh) {
        fauxGrid[sr][sc] = true;
      }
    }
  }

  const out = createCanvas(totalW, totalH);
  out.width = totalW;
  out.height = totalH;
  const ctx = out.getContext('2d') as AnyCanvasContext | null;
  if (!ctx) return qrCanvas;

  // Outer canvas background
  if (!config.bgTransparent) {
    ctx.fillStyle = backHex;
    ctx.fillRect(0, 0, totalW, totalH);
  }

  const outlineRgb = hexToRgb(outlineHex);
  const bgLum = (0.299 * backRgb[0] + 0.587 * backRgb[1] + 0.114 * backRgb[2]) / 255;

  // 1. Optional contour-hugging drop shadow / neon glow
  if (blurR > 0) {
    const sAlpha = config.shadowEffect === 'soft' ? 0.41 : config.shadowEffect === 'elevated' ? 0.67 : 0.86;
    const baseShadowCol = config.shadowColor || (config.shadowEffect === 'neon' ? 'rgba(0, 102, 255, 0.85)' : 'rgba(0, 0, 0, 0.5)');
    ctx.save();
    ctx.shadowColor = baseShadowCol;
    ctx.shadowBlur = blurR;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = shadowOffY;
    ctx.fillStyle = `rgba(0, 0, 0, ${sAlpha.toFixed(2)})`;
    traceContourCmdsToCtx(ctx, spec.contourPaths, canvasW, padX, padTop);
    ctx.fill();
    if (stickerPad > 0) {
      ctx.strokeStyle = `rgba(0, 0, 0, ${sAlpha.toFixed(2)})`;
      ctx.lineWidth = stickerPad * 2;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Optional die-cut sticker halo
  if (surface === 'sticker') {
    ctx.save();
    traceContourCmdsToCtx(ctx, spec.contourPaths, canvasW, padX, padTop);
    if (!config.bgTransparent && bgLum >= 0.85) {
      ctx.strokeStyle = rgbStr(blendRgb(backRgb, outlineRgb, 0.3), 0.32);
      ctx.lineWidth = stickerPad * 2 + 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = stickerPad * 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // 3. Fill silhouette card & clip faux dots inside contour
  let cardFillHex = backHex;
  ctx.save();
  traceContourCmdsToCtx(ctx, spec.contourPaths, canvasW, padX, padTop);
  if (surface === 'tinted') {
    const tinted = blendRgb(backRgb, outlineRgb, bgLum < 0.45 ? 0.18 : 0.11);
    cardFillHex = rgbStr(tinted);
    ctx.fillStyle = cardFillHex;
    ctx.fill();
  } else if (!spec.radialFade || !config.bgTransparent) {
    ctx.fillStyle = backHex;
    ctx.fill();
  }
  ctx.clip();

  ctx.save();
  ctx.translate(padX + cOff * s, padTop + rOff * s);

  const fauxW = scols * sFaux;
  const fauxH = srows * sFaux;
  const fillBrush = createGradientFill(ctx, fauxW, fauxH, fauxGrad, fauxStart, fauxEnd);
  ctx.fillStyle = fillBrush;
  ctx.strokeStyle = fillBrush;

  const drawer = DOT_DRAWER_REGISTRY[dotStyle] || DOT_DRAWER_REGISTRY.square;
  const fgRgb = hexToRgb(fauxStart);
  const fgEndRgb = hexToRgb(fauxEnd);
  const floralCells: Array<[number, number, number]> = [];

  for (let sr = 0; sr < srows; sr++) {
    for (let sc = 0; sc < scols; sc++) {
      if (!fauxGrid[sr][sc]) continue;
      const dr = sr - cySuper;
      const dc = sc - cxSuper;
      if (spec.cellMotif === 'floral') {
        const roll = silhouetteCellHash(dr, dc, 9091);
        if (roll < 0.3) {
          floralCells.push([sr, sc, roll]);
          continue;
        }
      }

      const px = sc * sFaux;
      const py = sr * sFaux;
      const neighbors: ModuleNeighbors = {
        n: sr > 0 && fauxGrid[sr - 1][sc],
        s: sr < srows - 1 && fauxGrid[sr + 1][sc],
        e: sc < scols - 1 && fauxGrid[sr][sc + 1],
        w: sc > 0 && fauxGrid[sr][sc - 1],
        nw: sr > 0 && sc > 0 && fauxGrid[sr - 1][sc - 1],
        ne: sr > 0 && sc < scols - 1 && fauxGrid[sr - 1][sc + 1],
        sw: sr < srows - 1 && sc > 0 && fauxGrid[sr + 1][sc - 1],
        se: sr < srows - 1 && sc < scols - 1 && fauxGrid[sr + 1][sc + 1],
      };
      drawer(ctx as CanvasRenderingContext2D, px, py, sFaux, neighbors);
    }
  }

  // Palette-aware botanical petals, mini hearts & leaves for wildflower_scatter
  if (floralCells.length > 0) {
    const [coreRgb, heartRgb, leafRgb] = deriveFloralPalette(fgRgb, fgEndRgb, backRgb, cMode);
    for (const [sr, sc, roll] of floralCells) {
      const cx = (sc + 0.5) * sFaux;
      const cy = (sr + 0.5) * sFaux;
      if (roll < 0.16) {
        const petalR = Math.max(1.8, sFaux * 0.25);
        const ringR = Math.max(1.8, sFaux * 0.28);
        ctx.fillStyle = rgbStr(fgRgb, 0.94);
        for (let p = 0; p < 5; p++) {
          const ang = (p * 2 * Math.PI) / 5 - Math.PI / 2;
          ctx.beginPath();
          ctx.arc(cx + ringR * Math.cos(ang), cy + ringR * Math.sin(ang), petalR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = rgbStr(coreRgb, 0.96);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.2, sFaux * 0.16), 0, Math.PI * 2);
        ctx.fill();
      } else if (roll < 0.24) {
        const hr = Math.max(1.6, sFaux * 0.22);
        const topY = cy - sFaux * 0.1;
        ctx.fillStyle = rgbStr(heartRgb, 0.92);
        ctx.beginPath();
        ctx.arc(cx - hr, topY, hr, 0, Math.PI * 2);
        ctx.arc(cx + hr, topY, hr, 0, Math.PI * 2);
        ctx.moveTo(cx - 2 * hr, topY + 0.2 * hr);
        ctx.lineTo(cx + 2 * hr, topY + 0.2 * hr);
        ctx.lineTo(cx, cy + sFaux * 0.4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((35 * Math.PI) / 180);
        ctx.fillStyle = rgbStr(leafRgb, 0.88);
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(1.5, sFaux * 0.22), Math.max(2.5, sFaux * 0.42), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  ctx.restore();
  ctx.restore();

  // 4. Clean quiet-zone pocket for tinted surface
  if (surface === 'tinted' && !config.bgTransparent) {
    ctx.save();
    ctx.fillStyle = backHex;
    ctx.beginPath();
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(padX + qrX, padTop + qrY, qrCells * s, qrCells * s, Math.max(2, s * 0.85));
    } else {
      ctx.rect(padX + qrX, padTop + qrY, qrCells * s, qrCells * s);
    }
    ctx.fill();
    ctx.restore();
  }

  // 5. Paste real QR matrix cleanly inside quiet-zone pocket
  ctx.drawImage(qrCanvas as any, padX + qrX, padTop + qrY, qrCells * s, qrCells * s);

  // 6. Stroke crisp contour outline
  const shouldOutline = config.silhouetteOutline ?? true;
  if (shouldOutline && spec.outlineByDefault) {
    ctx.save();
    traceContourCmdsToCtx(ctx, spec.contourPaths, canvasW, padX, padTop);
    ctx.strokeStyle = outlineHex;
    ctx.lineWidth = strokeW;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // 7. Draw structural props
  drawSilhouetteAccentsToCtx(
    ctx,
    spec.accents,
    canvasW,
    outlineHex,
    surface === 'tinted' ? cardFillHex : backHex,
    padX,
    padTop
  );

  return out;
}
