/**
 * animationEngine.ts — Scannability-first Canvas 2D motion & Risograph print shaders.
 *
 * Pure Canvas 2D helpers free of React/DOM imports so both main-thread live previews
 * and background Web Worker GIF exports share identical pixel-exact motion frames.
 */
import { createCanvas, type AnyCanvas } from './canvasFactory';
import type { CanvasQRConfig } from './types';
import { encodeGif89aStreaming } from './gifEncoder';
import { SILHOUETTE_SPECS, type ContourCmd } from './silhouetteData';
import { traceContourCmdsToCtx } from './silhouetteEngine';

export const ANIMATION_SPEED_MS: Record<'slow' | 'normal' | 'fast', number> = {
  slow: 80,
  normal: 50,
  fast: 30,
};

function parseHexRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || fallback[0],
      parseInt(clean[1] + clean[1], 16) || fallback[1],
      parseInt(clean[2] + clean[2], 16) || fallback[2],
    ];
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || fallback[0],
      parseInt(clean.slice(2, 4), 16) || fallback[1],
      parseInt(clean.slice(4, 6), 16) || fallback[2],
    ];
  }
  return fallback;
}

function rgbCss(rgb: [number, number, number], alpha = 1): string {
  if (alpha < 1) return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(c1: [number, number, number], c2: [number, number, number]): number {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function ensureScannableTint(
  candidate: [number, number, number],
  bg: [number, number, number],
  minRatio = 4.6
): [number, number, number] {
  if (contrastRatio(candidate, bg) >= minRatio) return candidate;
  const bgLum = relativeLuminance(bg);
  const target: [number, number, number] = bgLum >= 0.4 ? [0, 0, 0] : [255, 255, 255];
  for (let step = 1; step <= 20; step++) {
    const t = step / 20;
    const blended: [number, number, number] = [
      Math.round(candidate[0] * (1 - t) + target[0] * t),
      Math.round(candidate[1] * (1 - t) + target[1] * t),
      Math.round(candidate[2] * (1 - t) + target[2] * t),
    ];
    if (contrastRatio(blended, bg) >= minRatio) return blended;
  }
  return target;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(a[0] * (1 - t) + b[0] * t),
    Math.round(a[1] * (1 - t) + b[1] * t),
    Math.round(a[2] * (1 - t) + b[2] * t),
  ];
}

function isInkSegmentMatch(
  r: number,
  g: number,
  b: number,
  bgRgb: [number, number, number],
  fgRefs: Array<[number, number, number]>
): number {
  let bestWeight = 0;
  for (let k = 0; k < fgRefs.length; k++) {
    const ref = fgRefs[k];
    const dr = ref[0] - bgRgb[0];
    const dg = ref[1] - bgRgb[1];
    const db = ref[2] - bgRgb[2];
    const lenSq = dr * dr + dg * dg + db * db;
    if (lenSq < 100) continue;
    const pr = r - bgRgb[0];
    const pg = g - bgRgb[1];
    const pb = b - bgRgb[2];
    const tRaw = (pr * dr + pg * dg + pb * db) / lenSq;
    if (tRaw < 0.30) continue;
    const t = Math.min(1, Math.max(0, tRaw));
    const ex = bgRgb[0] + t * dr;
    const ey = bgRgb[1] + t * dg;
    const ez = bgRgb[2] + t * db;
    const distSq = (r - ex) * (r - ex) + (g - ey) * (g - ey) + (b - ez) * (b - ez);
    if (distSq <= 58 * 58) {
      const w = Math.min(1, Math.max(0, (t - 0.25) / 0.65));
      if (w > bestWeight) bestWeight = w;
    }
  }
  return bestWeight;
}

function buildColoredMaskCanvas(
  baseCanvas: AnyCanvas,
  bgRgb: [number, number, number],
  bgTransparent: boolean,
  overrideRgb?: [number, number, number],
  overrideAlpha = 255,
  preserveEdgeAlpha = false
): { fgCanvas: AnyCanvas; mask: Uint8Array } {
  const w = baseCanvas.width;
  const h = baseCanvas.height;
  const bCtx = baseCanvas.getContext('2d', { willReadFrequently: true }) as any;
  const imgData = bCtx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const outCanvas = createCanvas(w, h);
  outCanvas.width = w;
  outCanvas.height = h;
  const oCtx = outCanvas.getContext('2d') as any;
  const outImg = oCtx.createImageData(w, h);
  const out = outImg.data;
  const mask = new Uint8Array(w * h);

  const len = w * h;
  const diffThresh = preserveEdgeAlpha ? 12 : 24;
  for (let p = 0; p < len; p++) {
    const i = p * 4;
    const diff = bgTransparent
      ? data[i + 3]
      : Math.max(
          Math.abs(data[i] - bgRgb[0]),
          Math.abs(data[i + 1] - bgRgb[1]),
          Math.abs(data[i + 2] - bgRgb[2])
        );
    const isFg = bgTransparent ? diff > 20 : diff > diffThresh;

    if (isFg) {
      mask[p] = 1;
      if (overrideRgb) {
        out[i] = overrideRgb[0];
        out[i + 1] = overrideRgb[1];
        out[i + 2] = overrideRgb[2];
        out[i + 3] = overrideAlpha;
      } else {
        out[i] = data[i];
        out[i + 1] = data[i + 1];
        out[i + 2] = data[i + 2];
        out[i + 3] = preserveEdgeAlpha
          ? Math.min(255, Math.max(0, Math.round((diff - 10) * 20)))
          : 255;
      }
    }
  }
  oCtx.putImageData(outImg, 0, 0);
  return { fgCanvas: outCanvas, mask };
}

/**
 * Editorial Risograph CMYK misregistration print effect:
 * renders translucent Cyan & Magenta under-layers diagonally beneath opaque crisp QR modules.
 */
export function applyRisographEffect(
  qrCanvas: AnyCanvas,
  bgColor: string,
  boxSize: number,
  bgTransparent: boolean
): AnyCanvas {
  const w = qrCanvas.width;
  const h = qrCanvas.height;
  const dx = Math.max(2, Math.round(boxSize * 0.20));
  const dy = Math.max(2, Math.round(boxSize * 0.14));
  const bgRgb = parseHexRgb(bgColor, [255, 255, 255]);

  const { fgCanvas: cyanLayer } = buildColoredMaskCanvas(qrCanvas, bgRgb, bgTransparent, [0, 229, 255], 148);
  const { fgCanvas: magentaLayer } = buildColoredMaskCanvas(qrCanvas, bgRgb, bgTransparent, [255, 42, 133], 148);
  const { fgCanvas: fgOnly } = buildColoredMaskCanvas(qrCanvas, bgRgb, bgTransparent);

  const out = createCanvas(w, h);
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d') as any;
  if (!bgTransparent) {
    ctx.fillStyle = bgColor || '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(cyanLayer, -dx, -dy);
  ctx.drawImage(magentaLayer, dx, dy);
  ctx.drawImage(fgOnly, 0, 0);
  return out;
}

export interface AnimatedRendererCache {
  style: string;
  w: number;
  h: number;
  bgRgb: [number, number, number];
  fgRgb: [number, number, number];
  accentRgb: [number, number, number];
  hasLogo: boolean;
  logoRatio: number;
  orbitRingCanvas?: AnyCanvas;
  orbitCanvasSize?: number;
  orbitQrW?: number;
  orbitQrH?: number;
  shimmerC1?: [number, number, number];
  shimmerC2?: [number, number, number];
  shimmerWeights?: Float32Array;
  baseImageData?: ImageData;
  cyanSprite?: AnyCanvas;
  magentaSprite?: AnyCanvas;
  fgSprite?: AnyCanvas;
  flatBase?: AnyCanvas;
  silhouetteContourPaths?: readonly (readonly ContourCmd[])[];
}

function buildFlatBase(baseCanvas: AnyCanvas, bgRgb: [number, number, number]): AnyCanvas {
  const w = baseCanvas.width;
  const h = baseCanvas.height;
  const out = createCanvas(w, h);
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d') as any;
  ctx.fillStyle = rgbCss(bgRgb);
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(baseCanvas, 0, 0);
  return out;
}

function buildOrbitRingCanvas(
  canvasSize: number,
  ringRadius: number,
  labelText: string,
  fgRgb: [number, number, number],
  accentRgb: [number, number, number],
  bgRgb: [number, number, number],
  fontName: string
): AnyCanvas {
  const ring = createCanvas(canvasSize, canvasSize);
  ring.width = canvasSize;
  ring.height = canvasSize;
  const ctx = ring.getContext('2d') as any;
  const cx = canvasSize / 2;
  const cy = canvasSize / 2;
  const ringThick = Math.max(4, Math.round(canvasSize * 0.106));

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
  ctx.strokeStyle = rgbCss(fgRgb);
  ctx.lineWidth = ringThick;
  ctx.stroke();

  const rAccent = ringRadius + ringThick * 0.56 + Math.max(2, canvasSize * 0.014);
  ctx.strokeStyle = rgbCss(accentRgb, 0.85);
  ctx.lineWidth = Math.max(1.5, canvasSize * 0.01);
  ctx.beginPath();
  ctx.arc(cx, cy, rAccent, (20 * Math.PI) / 180, (160 * Math.PI) / 180);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, rAccent, (200 * Math.PI) / 180, (340 * Math.PI) / 180);
  ctx.stroke();

  const cleanText = (labelText || 'SCAN ME').trim().toUpperCase() || 'SCAN ME';
  const cleanFont = (fontName || 'Outfit').replace(/\s*\(.*?\)/, '').trim() || 'Outfit';
  const circumference = 2 * Math.PI * ringRadius;
  let fontSize = Math.max(10, Math.round(ringThick * 0.52));
  let unit = `${cleanText} • `;
  let charPitch = fontSize * 0.66;

  let repeatCount = 1;
  for (const r of [4, 3, 2, 1]) {
    if (unit.length * r * charPitch <= circumference * 0.88) {
      repeatCount = r;
      break;
    }
  }
  if (unit.length * repeatCount * charPitch > circumference * 0.88) {
    repeatCount = 1;
    const minFs = Math.max(8, Math.round(ringThick * 0.32));
    const fitted = Math.floor((circumference * 0.88) / Math.max(1, unit.length * 0.66));
    fontSize = Math.max(minFs, Math.min(fontSize, fitted));
    charPitch = fontSize * 0.66;
    const maxChars = Math.max(6, Math.floor((circumference * 0.88) / Math.max(1, charPitch)) - 3);
    if (cleanText.length > maxChars) {
      unit = `${cleanText.slice(0, maxChars).trimEnd()}… • `;
    }
  }
  const repeatStr = unit.repeat(repeatCount);

  ctx.fillStyle = rgbCss(bgRgb);
  ctx.font = `700 ${fontSize}px "${cleanFont}", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const nChars = Math.max(1, repeatStr.length);
  for (let idx = 0; idx < repeatStr.length; idx++) {
    const ch = repeatStr[idx];
    if (ch === ' ') continue;
    const ang = ((Math.PI * 2) / nChars) * idx - Math.PI / 2;
    const gx = cx + ringRadius * Math.cos(ang);
    const gy = cy + ringRadius * Math.sin(ang);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
  ctx.restore();
  return ring;
}

export function prepareAnimationCache(
  baseCanvas: AnyCanvas,
  config: CanvasQRConfig
): AnimatedRendererCache {
  const style = (config.animationStyle || 'liquid_shimmer').toLowerCase();
  const w = baseCanvas.width;
  const h = baseCanvas.height;
  const fgRgb = parseHexRgb(config.dotsColor || '#000000', [0, 0, 0]);
  let bgRgb = parseHexRgb(config.bgColor || '#ffffff', [255, 255, 255]);
  if (config.bgTransparent && contrastRatio(fgRgb, bgRgb) < 2.5) {
    bgRgb = relativeLuminance(fgRgb) >= 0.4 ? [15, 23, 42] : [255, 255, 255];
  }
  const silStyle = (config.silhouetteStyle || 'none').trim().toLowerCase();
  const silSpec = silStyle !== 'none' ? SILHOUETTE_SPECS[silStyle] : undefined;
  let silExtraRgb: [number, number, number] | null = null;
  if (silSpec) {
    const silMode = (config.silhouetteColorMode || 'match_dots').trim().toLowerCase();
    if (silMode === 'custom') {
      silExtraRgb = parseHexRgb(config.silhouetteColor || silSpec.defaultColor, fgRgb);
    } else if (silMode === 'match_frame') {
      silExtraRgb = parseHexRgb(config.frameColor || '#18181b', fgRgb);
    }
  }
  const useContourEcho = Boolean(
    silSpec &&
      (!config.shadowEffect || config.shadowEffect === 'none') &&
      (!config.textStyle || config.textStyle === 'none')
  );

  const defaultAccent: [number, number, number] =
    style === 'equalizer_pulse' ? [16, 185, 129] : [6, 182, 212];
  const rawEnd = config.dotsColorEnd || '';
  const rawEndRgb = parseHexRgb(rawEnd, fgRgb);
  let accentRgb =
    !rawEnd || rawEnd.toLowerCase() === (config.dotsColor || '').toLowerCase() || rawEnd.toLowerCase() === '#000000'
      ? (silExtraRgb &&
        (silExtraRgb[0] !== fgRgb[0] || silExtraRgb[1] !== fgRgb[1] || silExtraRgb[2] !== fgRgb[2]) &&
        contrastRatio(silExtraRgb, bgRgb) >= 2.8
          ? silExtraRgb
          : defaultAccent)
      : parseHexRgb(rawEnd, defaultAccent);
  if (contrastRatio(accentRgb, bgRgb) < 2.8) {
    accentRgb = ensureScannableTint(defaultAccent, bgRgb, 3.0);
  }

  const hasLogo = Boolean(config.logoImage);
  const logoRatio = config.logoSizeRatio || 0.18;
  const flatBase = buildFlatBase(baseCanvas, bgRgb);

  const cache: AnimatedRendererCache = {
    style,
    w,
    h,
    bgRgb,
    fgRgb,
    accentRgb,
    hasLogo,
    logoRatio,
    flatBase,
    silhouetteContourPaths: useContourEcho && silSpec ? silSpec.contourPaths : undefined,
  };

  if (style === 'orbiting_seal') {
    const baseDim = Math.max(w, h);
    const canvasSize = Math.round(baseDim * 1.48);
    const qrTarget = Math.round(baseDim * 0.72);
    cache.orbitCanvasSize = canvasSize;
    cache.orbitQrW = Math.max(1, Math.round(w * (qrTarget / baseDim)));
    cache.orbitQrH = Math.max(1, Math.round(h * (qrTarget / baseDim)));
    cache.orbitRingCanvas = buildOrbitRingCanvas(
      canvasSize,
      canvasSize * 0.415,
      config.frameText || 'SCAN ME',
      fgRgb,
      accentRgb,
      bgRgb,
      config.fontName || 'Outfit (Modern)'
    );
  } else if (style === 'liquid_shimmer') {
    cache.shimmerC1 = ensureScannableTint(fgRgb, bgRgb, 4.6);
    const seed =
      accentRgb[0] === fgRgb[0] && accentRgb[1] === fgRgb[1] && accentRgb[2] === fgRgb[2]
        ? ([14, 165, 233] as [number, number, number])
        : accentRgb;
    cache.shimmerC2 = ensureScannableTint(seed, bgRgb, 4.6);

    const fgRefs: Array<[number, number, number]> = [fgRgb];
    if (
      rawEnd &&
      (rawEndRgb[0] !== fgRgb[0] || rawEndRgb[1] !== fgRgb[1] || rawEndRgb[2] !== fgRgb[2]) &&
      contrastRatio(rawEndRgb, bgRgb) >= 1.8
    ) {
      fgRefs.push(rawEndRgb);
      fgRefs.push([
        Math.round((fgRgb[0] + rawEndRgb[0]) / 2),
        Math.round((fgRgb[1] + rawEndRgb[1]) / 2),
        Math.round((fgRgb[2] + rawEndRgb[2]) / 2),
      ]);
    }
    if (
      silExtraRgb &&
      (silExtraRgb[0] !== fgRgb[0] || silExtraRgb[1] !== fgRgb[1] || silExtraRgb[2] !== fgRgb[2]) &&
      contrastRatio(silExtraRgb, bgRgb) >= 1.8
    ) {
      fgRefs.push(silExtraRgb);
      fgRefs.push([
        Math.round((fgRgb[0] + silExtraRgb[0]) / 2),
        Math.round((fgRgb[1] + silExtraRgb[1]) / 2),
        Math.round((fgRgb[2] + silExtraRgb[2]) / 2),
      ]);
    }
    const fCtx = flatBase.getContext('2d', { willReadFrequently: true }) as any;
    const baseImg = fCtx.getImageData(0, 0, w, h);
    cache.baseImageData = baseImg;
    const px = baseImg.data;
    const weights = new Float32Array(w * h);

    const clearR = hasLogo
      ? Math.max(12, Math.min(w, h) * Math.max(0.10, Math.min(0.32, logoRatio)) * 0.72)
      : 0;
    const rSq = clearR * clearR;
    const cx = w / 2;
    const cy = h / 2;

    for (let y = 0; y < h; y++) {
      const dy = y - cy;
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (hasLogo) {
          const dx = x - cx;
          if (dx * dx + dy * dy <= rSq) continue;
        }
        const i = p * 4;
        const diff = Math.max(
          Math.abs(px[i] - bgRgb[0]),
          Math.abs(px[i + 1] - bgRgb[1]),
          Math.abs(px[i + 2] - bgRgb[2])
        );
        if (diff <= 16) continue;
        weights[p] = isInkSegmentMatch(px[i], px[i + 1], px[i + 2], bgRgb, fgRefs);
      }
    }
    cache.shimmerWeights = weights;
  } else if (style === 'cyber_glitch') {
    const echoAlpha = relativeLuminance(bgRgb) < 0.25 ? 118 : 105;
    const cyan = buildColoredMaskCanvas(baseCanvas, bgRgb, Boolean(config.bgTransparent), [0, 229, 255], echoAlpha);
    const magenta = buildColoredMaskCanvas(baseCanvas, bgRgb, Boolean(config.bgTransparent), [255, 42, 133], echoAlpha);
    const fg = buildColoredMaskCanvas(baseCanvas, bgRgb, Boolean(config.bgTransparent), undefined, 255, true);
    cache.cyanSprite = cyan.fgCanvas;
    cache.magentaSprite = magenta.fgCanvas;
    cache.fgSprite = fg.fgCanvas;
  }

  return cache;
}

/**
 * Draws a single animation frame at normalized phase [0, 1) using prepared cache.
 * Returns the target frame canvas (or reuses `reuseCanvas` when dimensions match).
 */
export function renderAnimatedFrameFromCache(
  cache: AnimatedRendererCache,
  phase: number,
  reuseCanvas?: AnyCanvas
): AnyCanvas {
  const { style, w, h, bgRgb, fgRgb, accentRgb, flatBase } = cache;
  const normPhase = ((phase % 1) + 1) % 1;

  const targetDims = (() => {
    if (style === 'equalizer_pulse') {
      const barBandH = Math.max(44, Math.round(h * 0.18));
      const topPad = Math.max(12, Math.round(w * 0.03));
      const sidePad = Math.max(12, Math.round(w * 0.03));
      return { cw: w + 2 * sidePad, ch: h + topPad + barBandH, topPad, sidePad, barBandH };
    }
    if (style === 'orbiting_seal') {
      const cs = cache.orbitCanvasSize || Math.round(Math.max(w, h) * 1.48);
      return { cw: cs, ch: cs, topPad: 0, sidePad: 0, barBandH: 0 };
    }
    if (style === 'heartbeat_pulse') {
      const pad = Math.max(20, Math.round(Math.max(w, h) * 0.10));
      return { cw: w + 2 * pad, ch: h + 2 * pad, topPad: pad, sidePad: pad, barBandH: 0 };
    }
    if (style === 'cyber_glitch') {
      const pad = Math.max(12, Math.round(Math.max(w, h) * 0.04));
      return { cw: w + 2 * pad, ch: h + 2 * pad, topPad: pad, sidePad: pad, barBandH: 0 };
    }
    return { cw: w, ch: h, topPad: 0, sidePad: 0, barBandH: 0 };
  })();

  const out = reuseCanvas ?? createCanvas(targetDims.cw, targetDims.ch);
  if (out.width !== targetDims.cw || out.height !== targetDims.ch) {
    out.width = targetDims.cw;
    out.height = targetDims.ch;
  }
  const ctx = out.getContext('2d') as any;

  if (style === 'equalizer_pulse' && flatBase) {
    const { cw, ch, topPad, sidePad, barBandH } = targetDims;
    ctx.fillStyle = rgbCss(bgRgb);
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(flatBase, sidePad, topPad);

    const ledR = Math.max(2, Math.round(topPad * 0.22));
    const ledY = Math.round(topPad / 2);
    for (let d = 0; d < 5; d++) {
      const dx = cw / 2 + (d - 2) * Math.max(10, ledR * 4);
      const pulseD = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(2 * Math.PI * normPhase - d * 0.7));
      ctx.fillStyle = rgbCss(lerpRgb(bgRgb, accentRgb, pulseD));
      ctx.beginPath();
      ctx.arc(dx, ledY, ledR, 0, Math.PI * 2);
      ctx.fill();
    }

    const numBars = 18;
    const eqX0 = sidePad + Math.round(w * 0.06);
    const eqW = w - 2 * Math.round(w * 0.06);
    const barSlot = eqW / numBars;
    const barW = Math.max(3, Math.round(barSlot * 0.62));
    const barBaseY = ch - Math.max(10, Math.round(barBandH * 0.16));
    const barMaxH = Math.max(18, barBandH - Math.max(16, Math.round(barBandH * 0.28)));

    for (let i = 0; i < numBars; i++) {
      const tWave = 0.5 + 0.5 * Math.sin(2 * Math.PI * normPhase + i * 0.52);
      const tHarm = 0.5 + 0.5 * Math.cos(4 * Math.PI * normPhase - i * 0.85);
      const lvl = 0.22 + 0.78 * (0.65 * tWave + 0.35 * tHarm);
      const bh = Math.max(4, Math.round(barMaxH * lvl));
      const bx0 = Math.round(eqX0 + i * barSlot + (barSlot - barW) / 2);
      ctx.fillStyle = rgbCss(lerpRgb(fgRgb, accentRgb, i / Math.max(1, numBars - 1)));
      ctx.beginPath();
      ctx.roundRect(bx0, barBaseY - bh, barW, bh, Math.max(1, barW / 2));
      ctx.fill();
    }
    return out;
  }

  if (style === 'orbiting_seal' && flatBase && cache.orbitRingCanvas) {
    const cs = targetDims.cw;
    const cx = cs / 2;
    const cy = cs / 2;
    const qw = cache.orbitQrW || w;
    const qh = cache.orbitQrH || h;
    ctx.fillStyle = rgbCss(bgRgb);
    ctx.fillRect(0, 0, cs, cs);

    ctx.beginPath();
    ctx.arc(cx, cy, cs * 0.356, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(flatBase, Math.floor((cs - qw) / 2), Math.floor((cs - qh) / 2), qw, qh);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(2 * Math.PI * normPhase);
    ctx.drawImage(cache.orbitRingCanvas, -cx, -cy);
    ctx.restore();
    return out;
  }

  if (style === 'liquid_shimmer' && cache.baseImageData && cache.shimmerWeights && cache.shimmerC1 && cache.shimmerC2) {
    const frameImg = ctx.createImageData(w, h);
    const dst = frameImg.data;
    dst.set(cache.baseImageData.data);
    const weights = cache.shimmerWeights;
    const c1 = cache.shimmerC1;
    const c2 = cache.shimmerC2;
    const twoPi = 2 * Math.PI;
    const invW = 1 / Math.max(1, w);
    const invH = 1 / Math.max(1, h);

    for (let y = 0; y < h; y++) {
      const yn = y * invH;
      const rowOffset = y * w;
      for (let x = 0; x < w; x++) {
        const p = rowOffset + x;
        const wk = weights[p];
        if (wk <= 0) continue;
        const diag = (x * invW + yn) * 0.5;
        const wave = 0.5 + 0.5 * Math.sin(twoPi * (normPhase - diag));
        const sr = c1[0] * (1 - wave) + c2[0] * wave;
        const sg = c1[1] * (1 - wave) + c2[1] * wave;
        const sb = c1[2] * (1 - wave) + c2[2] * wave;
        const i = p * 4;
        if (wk >= 0.99) {
          dst[i] = Math.round(sr);
          dst[i + 1] = Math.round(sg);
          dst[i + 2] = Math.round(sb);
        } else {
          dst[i] = Math.round(dst[i] * (1 - wk) + sr * wk);
          dst[i + 1] = Math.round(dst[i + 1] * (1 - wk) + sg * wk);
          dst[i + 2] = Math.round(dst[i + 2] * (1 - wk) + sb * wk);
        }
      }
    }
    ctx.putImageData(frameImg, 0, 0);
    return out;
  }

  if (style === 'heartbeat_pulse' && flatBase) {
    const { cw, ch, topPad: pad } = targetDims;
    ctx.fillStyle = rgbCss(bgRgb);
    ctx.fillRect(0, 0, cw, ch);

    const b1 = Math.exp(-Math.pow((normPhase - 0.18) / 0.08, 2)) + Math.exp(-Math.pow((normPhase - 1.18) / 0.08, 2));
    const b2 = 0.65 * (Math.exp(-Math.pow((normPhase - 0.36) / 0.08, 2)) + Math.exp(-Math.pow((normPhase - 1.36) / 0.08, 2)));
    const beat = Math.min(1, b1 + b2);

    const ringAlpha = Math.max(0, Math.sin(Math.PI * normPhase) * 0.53);
    const inset = Math.round((1 - normPhase) * (pad * 0.85));
    if (ringAlpha > 0.02) {
      ctx.save();
      ctx.strokeStyle = rgbCss(accentRgb, ringAlpha);
      ctx.lineWidth = Math.max(2, Math.round(Math.max(w, h) * 0.012));
      if (cache.silhouetteContourPaths && cache.silhouetteContourPaths.length > 0) {
        const echoScale = 1.02 + 0.14 * normPhase;
        const drawW = w * echoScale;
        const drawH = h * echoScale;
        const ox = (cw - drawW) / 2;
        const oy = (ch - drawH) / 2;
        traceContourCmdsToCtx(ctx, cache.silhouetteContourPaths, drawW, ox, oy);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(inset, inset, cw - 2 * inset, ch - 2 * inset, Math.max(8, Math.round(Math.max(w, h) * 0.06)));
        ctx.stroke();
      }
      ctx.restore();
    }

    const scale = 0.945 + 0.055 * beat;
    const sw = Math.max(1, Math.round(w * scale));
    const sh = Math.max(1, Math.round(h * scale));
    ctx.drawImage(flatBase, Math.floor((cw - sw) / 2), Math.floor((ch - sh) / 2), sw, sh);
    return out;
  }

  if (style === 'cyber_glitch' && flatBase && cache.cyanSprite && cache.magentaSprite && cache.fgSprite) {
    const { cw, ch, topPad: pad } = targetDims;
    ctx.fillStyle = rgbCss(bgRgb);
    ctx.fillRect(0, 0, cw, ch);

    const env = Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * normPhase), 2);
    const osc = Math.sin(6 * Math.PI * normPhase);
    const maxShift = Math.max(2, Math.min(7, Math.round(w * 0.011)));
    const shiftX = Math.round((0.38 + 0.62 * env) * osc * maxShift);
    const shiftY = Math.round(Math.cos(4 * Math.PI * normPhase) * Math.max(1, Math.floor(maxShift / 3)));

    ctx.drawImage(cache.cyanSprite, pad - Math.abs(shiftX) - 1, pad - shiftY);
    ctx.drawImage(cache.magentaSprite, pad + Math.abs(shiftX) + 1, pad + shiftY);
    ctx.drawImage(cache.fgSprite, pad, pad);

    const scanH = Math.max(4, Math.round(ch * 0.032));
    const syMin = Math.max(4, Math.floor(pad / 2));
    const sy = Math.round(syMin + normPhase * Math.max(1, ch - scanH - 2 * syMin));
    ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
    ctx.fillRect(0, sy, cw, scanH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(0, sy + Math.max(1, Math.floor(scanH / 3)), cw, 1);

    const tickLen = Math.max(10, Math.round(cw * 0.06));
    const tickW = Math.max(2, Math.round(cw * 0.008));
    const kParity = Math.floor(normPhase * 20) % 2 === 0 || env > 0.35;
    ctx.strokeStyle = kParity ? 'rgba(0, 229, 255, 0.86)' : 'rgba(255, 42, 133, 0.82)';
    ctx.lineWidth = tickW;
    const m = Math.max(3, Math.floor(pad / 4));
    ctx.beginPath();
    ctx.moveTo(m, m + tickLen); ctx.lineTo(m, m); ctx.lineTo(m + tickLen, m);
    ctx.moveTo(cw - m - tickLen, m); ctx.lineTo(cw - m, m); ctx.lineTo(cw - m, m + tickLen);
    ctx.moveTo(m, ch - m - tickLen); ctx.lineTo(m, ch - m); ctx.lineTo(m + tickLen, ch - m);
    ctx.moveTo(cw - m - tickLen, ch - m); ctx.lineTo(cw - m, ch - m); ctx.lineTo(cw - m, ch - m - tickLen);
    ctx.stroke();
    return out;
  }

  if (flatBase) {
    ctx.drawImage(flatBase, 0, 0);
  }
  return out;
}

/**
 * Renders `numFrames` animation frames from an already-rendered base canvas and
 * encodes them into a compact looping GIF89a Uint8Array.
 */
export function generateGifBytesFromBase(
  baseCanvas: AnyCanvas,
  config: CanvasQRConfig,
  options?: {
    numFrames?: number;
    onProgress?: (percent: number, stage: string) => void;
  }
): Uint8Array {
  const numFrames = options?.numFrames ?? 20;
  const speed = (config.animationSpeed || 'normal') as 'slow' | 'normal' | 'fast';
  const delayMs = ANIMATION_SPEED_MS[speed] ?? 50;

  const normalizedConfig: CanvasQRConfig = {
    ...config,
    animationStyle:
      config.animationStyle && config.animationStyle !== 'none'
        ? config.animationStyle
        : 'liquid_shimmer',
  };

  const cache = prepareAnimationCache(baseCanvas, normalizedConfig);
  let scratchCanvas = renderAnimatedFrameFromCache(cache, 0);
  const frameWidth = scratchCanvas.width;
  const frameHeight = scratchCanvas.height;

  const getFrameRgba = (k: number): Uint8ClampedArray => {
    scratchCanvas = renderAnimatedFrameFromCache(cache, k / numFrames, scratchCanvas);
    const fCtx = scratchCanvas.getContext('2d', { willReadFrequently: true }) as any;
    const imgData = fCtx.getImageData(0, 0, frameWidth, frameHeight);
    return imgData.data;
  };

  return encodeGif89aStreaming(
    numFrames,
    frameWidth,
    frameHeight,
    getFrameRgba,
    delayMs,
    (k, pass) => {
      if (!options?.onProgress) return;
      if (pass === 1 && (k % 5 === 0 || k === numFrames - 1)) {
        const pct = 35 + Math.round(((k + 1) / numFrames) * 15);
        options.onProgress(pct, `Analyzing GIF palette ${k + 1}/${numFrames}...`);
      } else if (pass === 2 && (k % 4 === 0 || k === numFrames - 1)) {
        const pct = 50 + Math.round(((k + 1) / numFrames) * 40);
        options.onProgress(pct, `Encoding GIF frame ${k + 1}/${numFrames}...`);
      }
    }
  );
}
