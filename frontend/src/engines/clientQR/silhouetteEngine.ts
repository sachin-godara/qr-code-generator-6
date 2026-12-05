import { createCanvas, type AnyCanvas, type AnyCanvasContext } from './canvasFactory';
import { DOT_DRAWER_REGISTRY, type ModuleNeighbors } from './drawerRegistry';
import { hexToRgb, shadeHex } from './frameEngine';
import {
  createEllipseBezierCmds,
  SILHOUETTE_SPECS,
  silhouetteCellHash,
  type ContourCmd,
} from './silhouetteData';
import type { CanvasQRConfig } from './types';

type Pt = [number, number];

function flattenContourCmds(cmds: readonly ContourCmd[], width: number, curveSteps = 20): Pt[] {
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

function traceContourCmdsToCtx(
  ctx: AnyCanvasContext,
  contours: readonly (readonly ContourCmd[])[],
  width: number
): void {
  ctx.beginPath();
  for (const cmds of contours) {
    for (const cmd of cmds) {
      if (cmd[0] === 'M') {
        ctx.moveTo(cmd[1] * width, cmd[2] * width);
      } else if (cmd[0] === 'L') {
        ctx.lineTo(cmd[1] * width, cmd[2] * width);
      } else if (cmd[0] === 'C') {
        ctx.bezierCurveTo(
          cmd[1] * width,
          cmd[2] * width,
          cmd[3] * width,
          cmd[4] * width,
          cmd[5] * width,
          cmd[6] * width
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

function drawSilhouetteAccentsToCtx(
  ctx: AnyCanvasContext,
  style: string,
  width: number,
  accentHex: string,
  cardBgHex: string
): void {
  const w = width;
  const accentDark = shadeHex(accentHex, -28);
  ctx.save();

  if (style === 'coffee_cup') {
    // Sip tab
    ctx.fillStyle = accentDark;
    ctx.beginPath();
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(w * 0.24, w * 0.082, w * 0.13, w * 0.053, Math.max(2, w * 0.015));
    } else {
      ctx.rect(w * 0.24, w * 0.082, w * 0.13, w * 0.053);
    }
    ctx.fill();

    // Upper lid dome
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(w * 0.145, w * 0.12, w * 0.71, w * 0.09, Math.max(2, w * 0.025));
    } else {
      ctx.rect(w * 0.145, w * 0.12, w * 0.71, w * 0.09);
    }
    ctx.fill();

    // Lower collar rim
    ctx.fillStyle = accentDark;
    ctx.strokeStyle = cardBgHex;
    ctx.lineWidth = Math.max(1, Math.round(w * 0.008));
    ctx.beginPath();
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(w * 0.095, w * 0.195, w * 0.81, w * 0.083, Math.max(2, w * 0.028));
    } else {
      ctx.rect(w * 0.095, w * 0.195, w * 0.81, w * 0.083);
    }
    ctx.fill();
    ctx.stroke();

    // Highlight stripe on lid collar
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(w * 0.135, w * 0.215, w * 0.73, w * 0.017, Math.max(1, w * 0.008));
    } else {
      ctx.rect(w * 0.135, w * 0.215, w * 0.73, w * 0.017);
    }
    ctx.fill();

    // Floating roasted coffee beans outside cup wings
    const beans: ReadonlyArray<readonly [number, number, number, number, number]> = [
      [0.085, 0.72, 0.044, 0.03, -28],
      [0.925, 0.62, 0.042, 0.029, 25],
      [0.89, 0.86, 0.036, 0.025, -18],
    ];
    for (const [bx, by, rx, ry, ang] of beans) {
      const beanCmds = createEllipseBezierCmds(bx, by, rx, ry, ang);
      traceContourCmdsToCtx(ctx, [beanCmds], w);
      ctx.fillStyle = accentHex;
      ctx.fill();

      const rad = (ang * Math.PI) / 180;
      const sx = Math.cos(rad) * rx * 0.65 * w;
      const sy = Math.sin(rad) * rx * 0.65 * w;
      ctx.strokeStyle = cardBgHex;
      ctx.lineWidth = Math.max(1, Math.round(w * 0.009));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx * w - sx, by * w - sy);
      ctx.lineTo(bx * w + sx, by * w + sy);
      ctx.stroke();
    }
  } else if (style === 'tshirt_tag') {
    const [r, g, b] = hexToRgb(accentHex);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.90)`;
    ctx.lineWidth = Math.max(2, Math.round(w * 0.012));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.36 * w, 0.118 * w);
    ctx.bezierCurveTo(0.41 * w, 0.203 * w, 0.59 * w, 0.203 * w, 0.64 * w, 0.118 * w);
    ctx.stroke();
  } else if (style === 'home_roof') {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    if (typeof (ctx as any).roundRect === 'function') {
      (ctx as any).roundRect(w * 0.692, w * 0.105, w * 0.143, w * 0.04, Math.max(1, w * 0.01));
    } else {
      ctx.rect(w * 0.692, w * 0.105, w * 0.143, w * 0.04);
    }
    ctx.fill();
  } else if (style === 'crown_crest') {
    const gemR = Math.max(3, w * 0.025);
    const peaks: ReadonlyArray<readonly [number, number]> = [
      [0.11, 0.162],
      [0.5, 0.088],
      [0.89, 0.162],
    ];
    ctx.fillStyle = accentHex;
    ctx.strokeStyle = cardBgHex;
    ctx.lineWidth = Math.max(1, Math.round(w * 0.007));
    for (const [px, py] of peaks) {
      ctx.beginPath();
      ctx.arc(px * w, py * w, gemR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Wraps the base QR canvas inside a Silhouette Camouflage contour with grid-aligned
 * decorative faux modules, protected quiet-zone moat, and contour accents.
 */
export function applySilhouetteFrame(
  qrCanvas: AnyCanvas,
  config: CanvasQRConfig,
  modulesCount: number,
  boxSize: number
): AnyCanvas {
  const style = (config.silhouetteStyle || 'none').trim().toLowerCase();
  const spec = SILHOUETTE_SPECS[style];
  if (style === 'none' || !spec) {
    return qrCanvas;
  }

  const s = Math.max(2, Math.round(boxSize || config.boxSize || 10));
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

  const strokeW = Math.max(2, Math.round(canvasW * spec.strokeFactor));
  const insetMargin = strokeW + Math.max(2, Math.floor(s / 2));

  const polys = spec.contourPaths.map((cmds) => flattenContourCmds(cmds, canvasW, 20));
  const dataCol0 = qrCol + qz;
  const dataRow0 = qrRow + qz;
  const effectiveMoat = Math.max(3, qz);
  const moatC0 = dataCol0 - effectiveMoat;
  const moatC1 = dataCol0 + modulesCount + effectiveMoat;
  const moatR0 = dataRow0 - effectiveMoat;
  const moatR1 = dataRow0 + modulesCount + effectiveMoat;

  const density = Math.max(0.25, Math.min(0.7, config.silhouetteDensity ?? 0.48));
  const cxGrid = Math.round(cols * slot.cx);
  const cyGrid = Math.round(rows * slot.cy);
  const maxRad = Math.max(6, Math.max(cols, rows) * 0.48);

  const fauxGrid: boolean[][] = Array.from({ length: rows }, () =>
    Array<boolean>(cols).fill(false)
  );

  for (let r = 0; r < rows; r++) {
    const pyC = (r + 0.5) * s;
    for (let c = 0; c < cols; c++) {
      if (r >= moatR0 && r < moatR1 && c >= moatC0 && c < moatC1) {
        continue;
      }
      const pxC = (c + 0.5) * s;
      if (!isInsetInsideContours(pxC, pyC, insetMargin, polys)) {
        continue;
      }
      const dr = r - cyGrid;
      const dc = c - cxGrid;
      let thresh = density;
      if (spec.radialFade) {
        const distNorm = Math.hypot(dr, dc) / maxRad;
        thresh = density * Math.max(0.32, 1.05 - 0.55 * distNorm);
      }
      if (silhouetteCellHash(dr, dc) < thresh) {
        fauxGrid[r][c] = true;
      }
    }
  }

  const out = createCanvas(canvasW, canvasH);
  out.width = canvasW;
  out.height = canvasH;
  const ctx = out.getContext('2d') as AnyCanvasContext | null;
  if (!ctx) return qrCanvas;

  // Outer canvas background
  if (!config.bgTransparent) {
    ctx.fillStyle = backHex;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  // Fill silhouette card & clip faux dots inside contour
  ctx.save();
  traceContourCmdsToCtx(ctx, spec.contourPaths, canvasW);
  if (!spec.radialFade || !config.bgTransparent) {
    ctx.fillStyle = backHex;
    ctx.fill();
  }
  ctx.clip();

  const fillBrush = createGradientFill(ctx, canvasW, canvasH, fauxGrad, fauxStart, fauxEnd);
  ctx.fillStyle = fillBrush;
  ctx.strokeStyle = fillBrush;

  const drawer = DOT_DRAWER_REGISTRY[config.dotStyle] || DOT_DRAWER_REGISTRY.square;
  const [fgR, fgG, fgB] = hexToRgb(fauxStart);
  const floralCells: Array<[number, number, number]> = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!fauxGrid[r][c]) continue;
      const dr = r - cyGrid;
      const dc = c - cxGrid;
      if (style === 'wildflower_scatter') {
        const roll = silhouetteCellHash(dr, dc, 9091);
        if (roll < 0.3) {
          floralCells.push([r, c, roll]);
          continue;
        }
      }

      const px = c * s;
      const py = r * s;
      const neighbors: ModuleNeighbors = {
        n: r > 0 && fauxGrid[r - 1][c],
        s: r < rows - 1 && fauxGrid[r + 1][c],
        e: c < cols - 1 && fauxGrid[r][c + 1],
        w: c > 0 && fauxGrid[r][c - 1],
        nw: r > 0 && c > 0 && fauxGrid[r - 1][c - 1],
        ne: r > 0 && c < cols - 1 && fauxGrid[r - 1][c + 1],
        sw: r < rows - 1 && c > 0 && fauxGrid[r + 1][c - 1],
        se: r < rows - 1 && c < cols - 1 && fauxGrid[r + 1][c + 1],
      };
      drawer(ctx as CanvasRenderingContext2D, px, py, s, neighbors);
    }
  }

  // Draw botanical flower petals, mini hearts & leaves for wildflower_scatter
  if (floralCells.length > 0) {
    for (const [r, c, roll] of floralCells) {
      const cx = (c + 0.5) * s;
      const cy = (r + 0.5) * s;
      if (roll < 0.16) {
        const petalR = Math.max(2, s * 0.26);
        const ringR = Math.max(2, s * 0.3);
        ctx.fillStyle = `rgba(${fgR}, ${fgG}, ${fgB}, 0.94)`;
        for (let p = 0; p < 5; p++) {
          const ang = (p * 2 * Math.PI) / 5 - Math.PI / 2;
          ctx.beginPath();
          ctx.arc(cx + ringR * Math.cos(ang), cy + ringR * Math.sin(ang), petalR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(244, 63, 94, 0.96)';
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.2, s * 0.16), 0, Math.PI * 2);
        ctx.fill();
      } else if (roll < 0.24) {
        const hr = Math.max(1.6, s * 0.22);
        const topY = cy - s * 0.1;
        ctx.fillStyle = 'rgba(236, 72, 153, 0.92)';
        ctx.beginPath();
        ctx.arc(cx - hr, topY, hr, 0, Math.PI * 2);
        ctx.arc(cx + hr, topY, hr, 0, Math.PI * 2);
        ctx.moveTo(cx - 2 * hr, topY + 0.2 * hr);
        ctx.lineTo(cx + 2 * hr, topY + 0.2 * hr);
        ctx.lineTo(cx, cy + s * 0.4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((35 * Math.PI) / 180);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.88)';
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(1.5, s * 0.22), Math.max(2.5, s * 0.42), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  ctx.restore();

  // Paste real QR matrix cleanly inside quiet-zone pocket
  ctx.drawImage(qrCanvas as any, qrX, qrY, qrCells * s, qrCells * s);

  // Stroke crisp contour outline
  const shouldOutline = config.silhouetteOutline ?? true;
  if (shouldOutline && spec.outlineByDefault) {
    ctx.save();
    traceContourCmdsToCtx(ctx, spec.contourPaths, canvasW);
    ctx.strokeStyle = outlineHex;
    ctx.lineWidth = strokeW;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // Draw structural props (coffee lid/beans, t-shirt neckline rib, chimney cap, crown jewels)
  drawSilhouetteAccentsToCtx(ctx, style, canvasW, outlineHex, backHex);

  return out;
}
