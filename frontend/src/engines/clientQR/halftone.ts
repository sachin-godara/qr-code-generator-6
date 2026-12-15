import { createCanvas, type AnyCanvasContext } from './canvasFactory';
import type { CanvasQRConfig } from './types';
import {
  PRESET_LOGO_BRAND_COLORS,
  resolveHalftoneMaskAccentHex,
} from '@/data/presetLogoSvgs';
import {
  ZONE_DATA,
  ZONE_ALIGNMENT,
  ZONE_FINDER,
  ZONE_TIMING_FORMAT,
  classifyQRZones,
  isModuleInLogoClearZone,
} from './qrMatrix';

export const HALFTONE_PRESETS = [
  'none',
  'wifi_waves',
  'map_pin',
  'prism_orbit',
  'heart_pulse',
  'star_burst',
  'play_crimson',
  'vinyl_groove',
  'botanical_mist',
] as const;

export type HalftoneActiveMode =
  | 'smooth'
  | 'mosaic'
  | 'variable_dots'
  | 'liquid_fluid'
  | 'glass_mosaic'
  | 'duotone_etch';

export const ACTIVE_HALFTONE_MODES: readonly HalftoneActiveMode[] = [
  'smooth',
  'mosaic',
  'variable_dots',
  'liquid_fluid',
  'glass_mosaic',
  'duotone_etch',
];

export type HalftoneRGB = [number, number, number];
type RGB = HalftoneRGB;

export function parseHexRgb(hex: string | undefined, fallback: RGB = [0, 0, 0]): RGB {
  if (!hex) return fallback;
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  if (clean.length !== 6) return fallback;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return fallback;
  return [r, g, b];
}

export function relLuminance([r, g, b]: RGB): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(l1: number, l2: number): number {
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function enforcePipContrast(
  targetRgb: RGB,
  cellRgb: RGB,
  minRatio = 4.5,
  preferDark = true
): RGB {
  const lCell = relLuminance(cellRgb);
  if (contrastRatio(relLuminance(targetRgb), lCell) >= minRatio) {
    return targetRgb;
  }

  const anchor: RGB = preferDark ? [0, 0, 0] : [255, 255, 255];
  let lo = 0;
  let hi = 1;
  let best: RGB = anchor;

  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) * 0.5;
    const cand: RGB = [
      Math.round(targetRgb[0] + (anchor[0] - targetRgb[0]) * mid),
      Math.round(targetRgb[1] + (anchor[1] - targetRgb[1]) * mid),
      Math.round(targetRgb[2] + (anchor[2] - targetRgb[2]) * mid),
    ];
    if (contrastRatio(relLuminance(cand), lCell) >= minRatio) {
      best = cand;
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return best;
}

function rgbToRgbaString([r, g, b]: RGB, alpha = 1): string {
  if (alpha >= 0.999) {
    return `rgb(${r}, ${g}, ${b})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

function blendRgb(c1: RGB, c2: RGB, t: number): RGB {
  const clamped = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * clamped),
    Math.round(c1[1] + (c2[1] - c1[1]) * clamped),
    Math.round(c1[2] + (c2[2] - c1[2]) * clamped),
  ];
}

export type HalftoneMaskStyle =
  | 'soft_card'
  | 'bold_badge'
  | 'clean_glyph'
  | 'contour_echo'
  | 'sticker_pop'
  | 'silhouette_glow'
  | 'etched_aura';

export const SILHOUETTE_MASK_STYLES: ReadonlySet<HalftoneMaskStyle> = new Set([
  'contour_echo',
  'sticker_pop',
  'silhouette_glow',
  'etched_aura',
]);

const SILHOUETTE_GLYPH_RATIOS: Record<string, number> = {
  contour_echo: 0.54,
  sticker_pop: 0.56,
  silhouette_glow: 0.58,
  etched_aura: 0.55,
};

export interface HalftoneMaskPalette {
  style: HalftoneMaskStyle;
  accentRgb: RGB;
  accentHex: string;
  fgRgb: RGB;
  fgHex: string;
  secondaryHex: string;
  centerRgb: RGB;
  edgeRgb: RGB;
  baseLight: RGB;
  ringRgba: string | null;
  glyphRatio: number;
}

/**
 * Resolves unified foreground and backdrop palette for halftone logo & monogram masks.
 */
export function resolveHalftoneMaskPalette(options: {
  maskType: 'logo' | 'monogram';
  logoName?: string;
  style?: string;
  colorMode?: string;
  customColor?: string;
  dotsColor?: string;
  backColor?: string;
  maskScale?: number;
}): HalftoneMaskPalette {
  const mMode = (options.colorMode || 'brand') as 'brand' | 'custom' | 'match_dots';
  const scaleVal = Math.max(0.4, Math.min(1.4, options.maskScale ?? 1.0));
  const scaleRatio = (base: number) => Math.max(0.24, Math.min(0.84, base * scaleVal));
  const rawStyle = (options.style || 'soft_card').toLowerCase();
  const style: HalftoneMaskStyle =
    rawStyle === 'bold_badge' ||
    rawStyle === 'clean_glyph' ||
    rawStyle === 'contour_echo' ||
    rawStyle === 'sticker_pop' ||
    rawStyle === 'silhouette_glow' ||
    rawStyle === 'etched_aura'
      ? rawStyle
      : 'soft_card';

  const logoName = (options.logoName || '').trim();
  const accentHex = resolveHalftoneMaskAccentHex({
    maskType: options.maskType,
    logoName,
    colorMode: mMode,
    customColor: options.customColor,
    dotsColor: options.dotsColor,
  });
  const accentRgb = parseHexRgb(
    mMode === 'brand' && options.maskType === 'logo'
      ? PRESET_LOGO_BRAND_COLORS[logoName] || accentHex
      : accentHex,
    [99, 102, 241]
  );

  const backRgb = parseHexRgb(options.backColor, [255, 255, 255]);
  const baseLight: RGB = relLuminance(backRgb) > 0.65 ? backRgb : [255, 255, 255];

  const isAmazon = options.maskType === 'logo' && logoName.toLowerCase() === 'amazon';
  const isSnapchat = options.maskType === 'logo' && logoName.toLowerCase() === 'snapchat';

  if (style === 'bold_badge') {
    const centerRgb = blendRgb(accentRgb, baseLight, 0.72);
    const edgeRgb = baseLight;
    let fgRgb: RGB;
    if (relLuminance(accentRgb) > 0.68 && !isSnapchat) {
      fgRgb = blendRgb(accentRgb, [24, 24, 27], 0.48);
    } else if (isAmazon && mMode === 'brand') {
      fgRgb = [17, 24, 39];
    } else {
      fgRgb = blendRgb(accentRgb, [0, 0, 0], 0.14);
    }
    const fgHex = `#${fgRgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    const secondaryHex = isAmazon && mMode === 'brand' ? '#FF9900' : fgHex;
    return {
      style,
      accentRgb,
      accentHex,
      fgRgb,
      fgHex,
      secondaryHex,
      centerRgb,
      edgeRgb,
      baseLight,
      ringRgba: null,
      glyphRatio: scaleRatio(0.62),
    };
  }

  if (style === 'clean_glyph') {
    const centerRgb = baseLight;
    const edgeRgb = baseLight;
    let fgRgb: RGB = accentRgb;
    if (relLuminance(accentRgb) > 0.78 && !isSnapchat) {
      fgRgb = blendRgb(accentRgb, [30, 41, 59], 0.45);
    } else if (isAmazon && mMode === 'brand') {
      fgRgb = [17, 24, 39];
    }
    const fgHex = `#${fgRgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    return {
      style,
      accentRgb,
      accentHex,
      fgRgb,
      fgHex,
      secondaryHex: isAmazon && mMode === 'brand' ? '#FF9900' : fgHex,
      centerRgb,
      edgeRgb,
      baseLight,
      ringRgba: null,
      glyphRatio: scaleRatio(0.68),
    };
  }

  if (SILHOUETTE_MASK_STYLES.has(style)) {
    const centerRgb = blendRgb(accentRgb, baseLight, 0.70);
    const edgeRgb = baseLight;
    let fgRgb: RGB;
    if (relLuminance(accentRgb) > 0.72 && !isSnapchat) {
      fgRgb = blendRgb(accentRgb, [24, 24, 27], 0.48);
    } else if (isAmazon && mMode === 'brand') {
      fgRgb = [17, 24, 39];
    } else {
      fgRgb = blendRgb(accentRgb, [15, 23, 42], 0.08);
    }
    const fgHex = `#${fgRgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    return {
      style,
      accentRgb,
      accentHex,
      fgRgb,
      fgHex,
      secondaryHex: isAmazon && mMode === 'brand' ? '#FF9900' : fgHex,
      centerRgb,
      edgeRgb,
      baseLight,
      ringRgba: null,
      glyphRatio: scaleRatio(SILHOUETTE_GLYPH_RATIOS[style] ?? 0.54),
    };
  }

  // soft_card (default): ultra-subtle center mist fading to white before finder corners
  let centerRgb: RGB;
  let fgRgb: RGB;
  if (isSnapchat && mMode === 'brand') {
    centerRgb = [254, 249, 195];
    fgRgb = accentRgb;
  } else {
    centerRgb = blendRgb(accentRgb, baseLight, 0.85);
    if (relLuminance(accentRgb) > 0.78) {
      fgRgb = blendRgb(accentRgb, [30, 41, 59], 0.45);
    } else if (isAmazon && mMode === 'brand') {
      fgRgb = [17, 24, 39];
    } else {
      fgRgb = accentRgb;
    }
  }
  const fgHex = `#${fgRgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  return {
    style,
    accentRgb,
    accentHex,
    fgRgb,
    fgHex,
    secondaryHex: isAmazon && mMode === 'brand' ? '#FF9900' : fgHex,
    centerRgb,
    edgeRgb: baseLight,
    baseLight,
    ringRgba: null,
    glyphRatio: scaleRatio(0.62),
  };
}

function drawPolygonPath(ctx: AnyCanvasContext, pts: Array<[number, number]>): void {
  ctx.beginPath();
  pts.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

/**
 * Draws a ring-free, finder-friendly backdrop onto the artwork canvas.
 */
export function drawHalftoneMaskBackdropToCtx(
  ctx: AnyCanvasContext,
  size: number,
  palette: HalftoneMaskPalette
): void {
  const half = size * 0.5;
  ctx.save();
  ctx.fillStyle = rgbToRgbaString(palette.baseLight);
  ctx.fillRect(0, 0, size, size);

  if (palette.style === 'clean_glyph') {
    ctx.restore();
    return;
  }

  const outerR = size * (palette.style === 'bold_badge' ? 0.43 : 0.40);
  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(half, half, 0, half, half, outerR);
    grad.addColorStop(0, rgbToRgbaString(palette.centerRgb));
    grad.addColorStop(0.56, rgbToRgbaString(blendRgb(palette.centerRgb, palette.edgeRgb, 0.35)));
    grad.addColorStop(1, rgbToRgbaString(palette.edgeRgb));
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = rgbToRgbaString(palette.centerRgb);
  }
  ctx.beginPath();
  ctx.arc(half, half, outerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function computeChamferDistanceNorm(
  alphaSource: Uint8ClampedArray,
  dim: number,
  dx = 0,
  dy = 0
): Float32Array {
  const nPx = dim * dim;
  const dist = new Float32Array(nPx);
  for (let y = 0; y < dim; y++) {
    const sy = y - dy;
    const row = y * dim;
    for (let x = 0; x < dim; x++) {
      const sx = x - dx;
      const inBounds = sx >= 0 && sx < dim && sy >= 0 && sy < dim;
      const alpha = inBounds ? alphaSource[(sy * dim + sx) * 4 + 3] : 0;
      dist[row + x] = alpha >= 48 ? 0 : 1e6;
    }
  }

  const diag = Math.SQRT2;
  for (let y = 0; y < dim; y++) {
    const row = y * dim;
    for (let x = 0; x < dim; x++) {
      const idx = row + x;
      let d = dist[idx];
      if (d === 0) continue;
      if (x > 0 && dist[idx - 1] + 1 < d) d = dist[idx - 1] + 1;
      if (y > 0) {
        const up = idx - dim;
        if (dist[up] + 1 < d) d = dist[up] + 1;
        if (x > 0 && dist[up - 1] + diag < d) d = dist[up - 1] + diag;
        if (x + 1 < dim && dist[up + 1] + diag < d) d = dist[up + 1] + diag;
      }
      dist[idx] = d;
    }
  }
  for (let y = dim - 1; y >= 0; y--) {
    const row = y * dim;
    for (let x = dim - 1; x >= 0; x--) {
      const idx = row + x;
      let d = dist[idx];
      if (d === 0) continue;
      if (x + 1 < dim && dist[idx + 1] + 1 < d) d = dist[idx + 1] + 1;
      if (y + 1 < dim) {
        const dn = idx + dim;
        if (dist[dn] + 1 < d) d = dist[dn] + 1;
        if (x + 1 < dim && dist[dn + 1] + diag < d) d = dist[dn + 1] + diag;
        if (x > 0 && dist[dn - 1] + diag < d) d = dist[dn - 1] + diag;
      }
      dist[idx] = d;
    }
  }

  const invDim = 1 / dim;
  for (let i = 0; i < nPx; i++) {
    dist[i] *= invDim;
  }
  return dist;
}

export function renderSilhouetteBackdropFromCanvas(
  dstCtx: AnyCanvasContext,
  glyphCanvas: any,
  size: number,
  palette: HalftoneMaskPalette,
  brandInstagram = false
): void {
  const dim = Math.min(256, Math.max(64, Math.round(size)));
  const workCanvas = createCanvas(dim, dim);
  workCanvas.width = dim;
  workCanvas.height = dim;
  const workCtx = workCanvas.getContext('2d', { willReadFrequently: true }) as AnyCanvasContext | null;

  if (
    !workCtx ||
    typeof workCtx.getImageData !== 'function' ||
    typeof workCtx.putImageData !== 'function'
  ) {
    drawHalftoneMaskBackdropToCtx(dstCtx, size, palette);
    dstCtx.drawImage(glyphCanvas, 0, 0, size, size);
    return;
  }

  workCtx.clearRect(0, 0, dim, dim);
  workCtx.drawImage(glyphCanvas, 0, 0, dim, dim);
  const imgData = workCtx.getImageData(0, 0, dim, dim);
  if (!imgData || !imgData.data) {
    drawHalftoneMaskBackdropToCtx(dstCtx, size, palette);
    dstCtx.drawImage(glyphCanvas, 0, 0, size, size);
    return;
  }

  const data = imgData.data;
  const distNormArr = computeChamferDistanceNorm(data, dim);
  const isSticker = palette.style === 'sticker_pop';
  const distShiftArr = isSticker
    ? computeChamferDistanceNorm(data, dim, Math.max(2, Math.round(dim * 0.038)), Math.max(2, Math.round(dim * 0.044)))
    : null;

  const [bR, bG, bB] = palette.baseLight;
  const [aR, aG, aB] = palette.accentRgb;
  const half = (dim - 1) * 0.5;
  const edgeAa = Math.max(0.0035, 1.5 / dim);
  const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const period = Math.max(5.0, dim / 42.0);
  const hatchFreq = (Math.PI * 2) / period;

  for (let y = 0; y < dim; y++) {
    const dy = y - half;
    for (let x = 0; x < dim; x++) {
      const idx = y * dim + x;
      const distNorm = distNormArr[idx];
      const radNorm = Math.hypot(x - half, dy) / dim;
      const safeMask = clamp01((0.44 - radNorm) / 0.06);

      let acR = aR;
      let acG = aG;
      let acB = aB;
      if (brandInstagram) {
        const gt = clamp01((x / Math.max(1, dim - 1) + y / Math.max(1, dim - 1)) * 0.5);
        if (gt <= 0.5) {
          const tLo = gt * 2;
          acR = 131 * (1 - tLo) + 225 * tLo;
          acG = 58 * (1 - tLo) + 48 * tLo;
          acB = 180 * (1 - tLo) + 108 * tLo;
        } else {
          const tHi = (gt - 0.5) * 2;
          acR = 225 * (1 - tHi) + 245 * tHi;
          acG = 48 * (1 - tHi) + 96 * tHi;
          acB = 108 * (1 - tHi) + 64 * tHi;
        }
      }

      let outR = bR;
      let outG = bG;
      let outB = bB;

      if (isSticker && distShiftArr) {
        const dShift = distShiftArr[idx];
        const shadowW = clamp01((0.028 - dShift) / edgeAa) * safeMask;
        const skirtW = clamp01((0.032 - distNorm) / edgeAa) * safeMask;
        const rimW = clamp01((distNorm - 0.026) / edgeAa) * clamp01((0.034 - distNorm) / edgeAa) * safeMask;

        const ambW = 0.5 * safeMask;
        const ambR = acR * 0.04 + bR * 0.96;
        const ambG = acG * 0.04 + bG * 0.96;
        const ambB = acB * 0.04 + bB * 0.96;
        const shR = acR * 0.36 + bR * 0.64;
        const shG = acG * 0.36 + bG * 0.64;
        const shB = acB * 0.36 + bB * 0.64;
        const rimR = acR * 0.45 + bR * 0.55;
        const rimG = acG * 0.45 + bG * 0.55;
        const rimB = acB * 0.45 + bB * 0.55;

        outR = bR * (1 - ambW) + ambR * ambW;
        outG = bG * (1 - ambW) + ambG * ambW;
        outB = bB * (1 - ambW) + ambB * ambW;
        outR = outR * (1 - shadowW) + shR * shadowW;
        outG = outG * (1 - shadowW) + shG * shadowW;
        outB = outB * (1 - shadowW) + shB * shadowW;
        outR = outR * (1 - skirtW) + bR * skirtW;
        outG = outG * (1 - skirtW) + bG * skirtW;
        outB = outB * (1 - skirtW) + bB * skirtW;
        outR = outR * (1 - rimW) + rimR * rimW;
        outG = outG * (1 - rimW) + rimG * rimW;
        outB = outB * (1 - rimW) + rimB * rimW;
      } else if (palette.style === 'silhouette_glow') {
        const rIn = distNorm / 0.036;
        const rOut = distNorm / 0.115;
        const glowW = Math.min(0.72, Math.exp(-(rIn * rIn)) * 0.52 + Math.exp(-(rOut * rOut)) * 0.24) * safeMask;
        const gR = acR * 0.62 + bR * 0.38;
        const gG = acG * 0.62 + bG * 0.38;
        const gB = acB * 0.62 + bB * 0.38;
        outR = bR * (1 - glowW) + gR * glowW;
        outG = bG * (1 - glowW) + gG * glowW;
        outB = bB * (1 - glowW) + gB * glowW;
      } else if (palette.style === 'etched_aura') {
        const moat = clamp01((distNorm - 0.016) / edgeAa);
        const envT = clamp01((distNorm - 0.020) / 0.120);
        const fadeOut = 1 - envT * envT * (3 - 2 * envT);
        const env = moat * fadeOut * safeMask;
        const wave = 0.5 + 0.5 * Math.cos(hatchFreq * (x + y));
        const hatch = clamp01((wave - 0.60) / 0.18);

        const wR = acR * 0.07 + bR * 0.93;
        const wG = acG * 0.07 + bG * 0.93;
        const wB = acB * 0.07 + bB * 0.93;
        const iR = acR * 0.36 + bR * 0.64;
        const iG = acG * 0.36 + bG * 0.64;
        const iB = acB * 0.36 + bB * 0.64;

        const bgMix = 0.65 * env;
        const lineW = env * hatch;
        outR = bR * (1 - bgMix) + wR * bgMix;
        outG = bG * (1 - bgMix) + wG * bgMix;
        outB = bB * (1 - bgMix) + wB * bgMix;
        outR = outR * (1 - lineW) + iR * lineW;
        outG = outG * (1 - lineW) + iG * lineW;
        outB = outB * (1 - lineW) + iB * lineW;
      } else {
        const band1 = clamp01((distNorm - 0.018) / edgeAa) * clamp01((0.056 - distNorm) / edgeAa);
        const band2 = clamp01((distNorm - 0.072) / edgeAa) * clamp01((0.106 - distNorm) / edgeAa);
        const ambR = acR * 0.05 + bR * 0.95;
        const ambG = acG * 0.05 + bG * 0.95;
        const ambB = acB * 0.05 + bB * 0.95;
        const r2R = acR * 0.18 + bR * 0.82;
        const r2G = acG * 0.18 + bG * 0.82;
        const r2B = acB * 0.18 + bB * 0.82;
        const r1R = acR * 0.34 + bR * 0.66;
        const r1G = acG * 0.34 + bG * 0.66;
        const r1B = acB * 0.34 + bB * 0.66;

        const ambW = 0.55 * safeMask;
        const b2W = band2 * safeMask;
        const b1W = band1 * safeMask;

        outR = bR * (1 - ambW) + ambR * ambW;
        outG = bG * (1 - ambW) + ambG * ambW;
        outB = bB * (1 - ambW) + ambB * ambW;
        outR = outR * (1 - b2W) + r2R * b2W;
        outG = outG * (1 - b2W) + r2G * b2W;
        outB = outB * (1 - b2W) + r2B * b2W;
        outR = outR * (1 - b1W) + r1R * b1W;
        outG = outG * (1 - b1W) + r1G * b1W;
        outB = outB * (1 - b1W) + r1B * b1W;
      }

      const p = idx * 4;
      data[p] = Math.max(0, Math.min(255, Math.round(outR)));
      data[p + 1] = Math.max(0, Math.min(255, Math.round(outG)));
      data[p + 2] = Math.max(0, Math.min(255, Math.round(outB)));
      data[p + 3] = 255;
    }
  }

  workCtx.putImageData(imgData, 0, 0);
  dstCtx.fillStyle = rgbToRgbaString(palette.baseLight);
  dstCtx.fillRect(0, 0, size, size);
  dstCtx.drawImage(workCanvas as any, 0, 0, size, size);
  dstCtx.drawImage(glyphCanvas, 0, 0, size, size);
}

export const renderContourEchoBackdropFromCanvas = renderSilhouetteBackdropFromCanvas;

/**
 * Renders 1-4 character initials/monogram artwork directly to Canvas 2D (Worker-safe).
 */
export function renderMonogramMaskToCtx(
  ctx: AnyCanvasContext,
  size: number,
  config: CanvasQRConfig
): void {
  const text = (config.halftoneMonogramText || '').trim().slice(0, 4);
  if (!text) return;

  const palette = resolveHalftoneMaskPalette({
    maskType: 'monogram',
    style: config.halftoneMaskStyle,
    colorMode: config.halftoneMaskColorMode,
    customColor: config.halftoneMaskColor,
    dotsColor: config.dotsColor,
    backColor: config.bgColor,
    maskScale: config.halftoneMaskScale,
  });

  ctx.save();
  const fontName = config.halftoneMonogramFont || 'Outfit (Modern)';
  const cleanFont = fontName.replace(/\s*\(.*?\)/, '').trim() || 'Outfit';
  const ratio = palette.glyphRatio;
  const scaleVal = Math.max(0.4, Math.min(1.4, config.halftoneMaskScale ?? 1.0));
  const maxW = size * Math.min(0.86, ratio + 0.04 * scaleVal);
  const maxH = size * Math.min(0.82, ratio * 0.88);

  let fontSize = Math.max(14, Math.round(size * Math.min(0.84, 0.68 * Math.max(1.0, scaleVal))));
  while (fontSize >= 12) {
    ctx.font = `bold ${fontSize}px "${cleanFont}", "Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const m = ctx.measureText(text);
    const measuredW = m.width;
    const ascent = m.actualBoundingBoxAscent ?? fontSize * 0.72;
    const descent = m.actualBoundingBoxDescent ?? fontSize * 0.14;
    const measuredH = ascent + descent;
    if (measuredW <= maxW && measuredH <= maxH) {
      break;
    }
    const step = Math.max(2, Math.round(fontSize * 0.06));
    fontSize -= step;
  }

  const resolvedFont = `bold ${fontSize}px "${cleanFont}", "Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.font = resolvedFont;
  const metrics = ctx.measureText(text);
  const ascent = metrics.actualBoundingBoxAscent ?? fontSize * 0.72;
  const descent = metrics.actualBoundingBoxDescent ?? fontSize * 0.14;
  const cx = size * 0.5;
  const cy = size * 0.5 + (ascent - descent) * 0.5;

  if (SILHOUETTE_MASK_STYLES.has(palette.style)) {
    const fgCanvas = createCanvas(size, size);
    fgCanvas.width = size;
    fgCanvas.height = size;
    const fgCtx = fgCanvas.getContext('2d') as AnyCanvasContext | null;
    if (fgCtx) {
      fgCtx.font = resolvedFont;
      fgCtx.textAlign = 'center';
      fgCtx.textBaseline = 'alphabetic';
      fgCtx.fillStyle = palette.fgHex;
      fgCtx.fillText(text, cx, cy);
      renderSilhouetteBackdropFromCanvas(ctx, fgCanvas, size, palette, false);
      ctx.restore();
      return;
    }
  }

  drawHalftoneMaskBackdropToCtx(ctx, size, palette);
  ctx.font = resolvedFont;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.fgHex;
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

/**
 * Draws one of the 6 built-in procedural Halftone presets onto an artwork canvas context.
 */
export function renderHalftonePresetToCtx(
  ctx: AnyCanvasContext,
  size: number,
  preset: string
): void {
  const key = (preset || 'none').toLowerCase();
  ctx.save();

  if (key === 'wifi_waves') {
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.76;
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.58, 0, Math.PI * 2);
    ctx.fill();

    const arcs: Array<[number, string]> = [
      [size * 0.25, '#b45309'],
      [size * 0.43, '#d97706'],
      [size * 0.61, '#f59e0b'],
    ];
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(4, size * 0.105);
    const startRad = (224 * Math.PI) / 180;
    const endRad = (316 * Math.PI) / 180;
    for (const [rad, col] of arcs) {
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, startRad, endRad);
      ctx.stroke();
    }

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(4, size * 0.088), 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'map_pin') {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(0, 0, size * 0.42, size * 0.44);
    ctx.fillStyle = '#dbeafe';
    ctx.fillRect(size * 0.56, size * 0.54, size * 0.44, size * 0.46);

    const roadW = Math.max(4, size * 0.09);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = roadW;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.54);
    ctx.lineTo(size, size * 0.40);
    ctx.moveTo(size * 0.46, 0);
    ctx.lineTo(size * 0.56, size);
    ctx.stroke();

    const cx = size * 0.5;
    const cy = size * 0.39;
    const headR = size * 0.26;
    const tipY = size * 0.85;
    const angleOffset = 0.42;

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(cx - headR * Math.cos(angleOffset), cy + headR * Math.sin(angleOffset));
    ctx.lineTo(cx + headR * Math.cos(angleOffset), cy + headR * Math.sin(angleOffset));
    ctx.lineTo(cx, tipY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, headR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(cx, cy, headR * 0.44, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'prism_orbit') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.5;
    const outerR = size * 0.345;
    const ringW = Math.max(4, size * 0.145);
    const deg = (d: number) => (d * Math.PI) / 180;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.clip();

    const slices: Array<[number, number, string]> = [
      [216, 318, '#ea4335'],
      [142, 216, '#fbbc05'],
      [40, 142, '#34a853'],
      [0, 40, '#4285f4'],
    ];
    for (const [a0, a1, col] of slices) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outerR, deg(a0), deg(a1));
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2, outerR - ringW), 0, Math.PI * 2);
    ctx.fill();

    const barH = Math.max(2, ringW * 0.88);
    ctx.fillStyle = '#4285f4';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(cx - outerR * 0.02, cy - barH * 0.5, outerR * 1.07, barH, Math.max(1, barH * 0.14));
    } else {
      ctx.rect(cx - outerR * 0.02, cy - barH * 0.5, outerR * 1.07, barH);
    }
    ctx.fill();
    ctx.restore();
  } else if (key === 'heart_pulse') {
    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.52;
    const layers: Array<[number, string]> = [
      [0.42, '#fecdd3'],
      [0.34, '#fb7185'],
      [0.25, '#e11d48'],
    ];
    for (const [scale, col] of layers) {
      ctx.fillStyle = col;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const px = cx + (hx / 17) * size * scale;
        const py = cy + (hy / 17) * size * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else if (key === 'star_burst') {
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.52;
    const numRays = 12;
    const rayR = size * 0.78;
    ctx.fillStyle = '#fef3c7';
    for (let i = 0; i < numRays; i++) {
      const a1 = (i * 2 * Math.PI) / numRays;
      const a2 = a1 + (Math.PI / numRays) * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + rayR * Math.cos(a1), cy + rayR * Math.sin(a1));
      ctx.lineTo(cx + rayR * Math.cos(a2), cy + rayR * Math.sin(a2));
      ctx.closePath();
      ctx.fill();
    }

    const starLayers: Array<[number, string]> = [
      [0.42, '#f59e0b'],
      [0.28, '#fbbf24'],
    ];
    for (const [scale, col] of starLayers) {
      const outerR = size * scale;
      const innerR = outerR * 0.44;
      ctx.fillStyle = col;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + i * (Math.PI / 5);
        const r = i % 2 === 0 ? outerR : innerR;
        const px = cx + r * Math.cos(angle);
        const py = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else if (key === 'play_crimson') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#fee2e2';
    ctx.beginPath();
    ctx.moveTo(0, size * 0.18);
    ctx.lineTo(size * 0.82, size);
    ctx.lineTo(size, size);
    ctx.lineTo(size, size * 0.82);
    ctx.lineTo(size * 0.18, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    const cx = size * 0.5;
    const cy = size * 0.5;
    const bw = size * 0.68;
    const bh = size * 0.50;
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(cx - bw * 0.5, cy - bh * 0.5, bw, bh, Math.max(4, size * 0.11));
    } else {
      ctx.rect(cx - bw * 0.5, cy - bh * 0.5, bw, bh);
    }
    ctx.fill();

    const triR = size * 0.17;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - triR * 0.52, cy - triR * 0.85);
    ctx.lineTo(cx - triR * 0.52, cy + triR * 0.85);
    ctx.lineTo(cx + triR * 0.98, cy);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'vinyl_groove') {
    ctx.fillStyle = '#ecfdf5';
    ctx.fillRect(0, 0, size, size);
    const cx = size * 0.5;
    const cy = size * 0.5;
    const rings: Array<[number, string]> = [
      [0.46, '#d1fae5'],
      [0.39, '#a7f3d0'],
      [0.32, '#1e293b'],
      [0.28, '#334155'],
      [0.23, '#1e293b'],
      [0.16, '#10b981'],
      [0.06, '#f8fafc'],
    ];
    for (const [frac, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, size * frac, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'botanical_mist') {
    ctx.fillStyle = '#f7fef9';
    ctx.fillRect(0, 0, size, size);
    const cx = size * 0.5;
    const cy = size * 0.52;
    const archW = size * 0.68;
    const archH = size * 0.72;
    ctx.fillStyle = '#dcfce7';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(cx - archW * 0.5, cy - archH * 0.48, archW, archH, archW * 0.5);
    } else {
      ctx.rect(cx - archW * 0.5, cy - archH * 0.48, archW, archH);
    }
    ctx.fill();

    // Minimalist twin eucalyptus leaves (pure polygon path for Worker/Node mock parity)
    const drawLeaf = (x0: number, y0: number, x1: number, y1: number, bulge: number, col: string) => {
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const pts: Array<[number, number]> = [];
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const w = Math.sin(t * Math.PI) * bulge * len;
        pts.push([x0 + dx * t + nx * w, y0 + dy * t + ny * w]);
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const w = Math.sin(t * Math.PI) * bulge * 0.45 * len;
        pts.push([x0 + dx * t - nx * w, y0 + dy * t - ny * w]);
      }
      ctx.fillStyle = col;
      drawPolygonPath(ctx, pts);
      ctx.fill();
      void mx;
      void my;
    };

    drawLeaf(cx - size * 0.01, cy + size * 0.05, cx - size * 0.22, cy - size * 0.19, 0.38, '#16a34a');
    drawLeaf(cx + size * 0.01, cy + size * 0.12, cx + size * 0.22, cy - size * 0.09, 0.36, '#15803d');

    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = Math.max(3, size * 0.025);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - size * 0.16);
    ctx.lineTo(cx, cy + size * 0.26);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPip(
  ctx: AnyCanvasContext,
  cx: number,
  cy: number,
  d: number,
  shape: string,
  fillStyle: string
): void {
  const half = d * 0.5;
  ctx.fillStyle = fillStyle;
  if (shape === 'square') {
    ctx.fillRect(cx - half, cy - half, d, d);
  } else if (shape === 'rounded') {
    const rad = Math.max(1, d * 0.28);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(cx - half, cy - half, d, d, rad);
    } else {
      ctx.rect(cx - half, cy - half, d, d);
    }
    ctx.fill();
  } else if (shape === 'diamond') {
    drawPolygonPath(ctx, [
      [cx, cy - half],
      [cx + half, cy],
      [cx, cy + half],
      [cx - half, cy],
    ]);
    ctx.fill();
  } else if (shape === 'plus') {
    const arm = Math.max(1, half * 0.42);
    ctx.fillRect(cx - half, cy - arm, d, arm * 2);
    ctx.fillRect(cx - arm, cy - half, arm * 2, d);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, half, 0, Math.PI * 2);
    ctx.fill();
  }
}

function applyArtworkAdjustmentsToCtx(
  artCanvas: any,
  artCtx: AnyCanvasContext,
  matrixPx: number,
  config: CanvasQRConfig,
  effectiveMode: HalftoneActiveMode,
  bgRgb: RGB
): void {
  const rawBlur = Math.max(0, Math.min(10, config.halftoneArtBlur ?? 0));
  const effBlur = effectiveMode === 'variable_dots' && rawBlur <= 0 ? 0.75 : rawBlur;
  if (effBlur > 0 && 'filter' in artCtx) {
    const scaledR = Math.max(0.5, effBlur * (matrixPx / 370));
    const copyCanvas = createCanvas(matrixPx, matrixPx);
    copyCanvas.width = matrixPx;
    copyCanvas.height = matrixPx;
    const copyCtx = copyCanvas.getContext('2d') as AnyCanvasContext | null;
    if (copyCtx) {
      copyCtx.drawImage(artCanvas, 0, 0, matrixPx, matrixPx);
      artCtx.save();
      (artCtx as any).filter = `blur(${scaledR.toFixed(2)}px)`;
      artCtx.clearRect(0, 0, matrixPx, matrixPx);
      artCtx.drawImage(copyCanvas as any, 0, 0, matrixPx, matrixPx);
      artCtx.restore();
    }
  }

  const contrastPct = Math.max(50, Math.min(150, config.halftoneArtContrast ?? 100));
  const needsContrast = Math.abs(contrastPct - 100) >= 1;
  const isDuotone = effectiveMode === 'duotone_etch';
  if (
    (needsContrast || isDuotone) &&
    typeof artCtx.getImageData === 'function' &&
    typeof artCtx.putImageData === 'function'
  ) {
    const imgData = artCtx.getImageData(0, 0, matrixPx, matrixPx);
    if (imgData && imgData.data) {
      const data = imgData.data;
      const factor = contrastPct / 100;
      const toneHex =
        (config.halftoneMaskColorMode || 'brand').toLowerCase() === 'custom'
          ? config.halftoneMaskColor
          : config.dotsColor;
      const toneRgb = parseHexRgb(toneHex, [79, 70, 229]);
      const shadowRgb: RGB = [
        Math.round(toneRgb[0] * 0.62 + bgRgb[0] * 0.38),
        Math.round(toneRgb[1] * 0.62 + bgRgb[1] * 0.38),
        Math.round(toneRgb[2] * 0.62 + bgRgb[2] * 0.38),
      ];
      const hiRgb: RGB = [
        Math.round(toneRgb[0] * 0.08 + bgRgb[0] * 0.92),
        Math.round(toneRgb[1] * 0.08 + bgRgb[1] * 0.92),
        Math.round(toneRgb[2] * 0.08 + bgRgb[2] * 0.92),
      ];

      for (let i = 0; i < data.length; i += 4) {
        let r = data[i];
        let g = data[i + 1];
        let b = data[i + 2];
        if (needsContrast) {
          r = Math.max(0, Math.min(255, Math.round((r - 128) * factor + 128)));
          g = Math.max(0, Math.min(255, Math.round((g - 128) * factor + 128)));
          b = Math.max(0, Math.min(255, Math.round((b - 128) * factor + 128)));
        }
        if (isDuotone) {
          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          const t = Math.max(0, Math.min(1, lum));
          r = Math.round(shadowRgb[0] * (1 - t) + hiRgb[0] * t);
          g = Math.round(shadowRgb[1] * (1 - t) + hiRgb[1] * t);
          b = Math.round(shadowRgb[2] * (1 - t) + hiRgb[2] * t);
        }
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
      artCtx.putImageData(imgData, 0, 0);
    }
  }

  const vigPct = Math.max(0, Math.min(100, config.halftoneVignette ?? 0));
  if (vigPct > 0) {
    const half = matrixPx * 0.5;
    const vGrad = artCtx.createRadialGradient(
      half,
      half,
      matrixPx * 0.34,
      half,
      half,
      matrixPx * 0.58
    );
    vGrad.addColorStop(0, rgbToRgbaString(bgRgb, 0));
    vGrad.addColorStop(1, rgbToRgbaString(bgRgb, vigPct / 100));
    artCtx.fillStyle = vGrad;
    artCtx.fillRect(0, 0, matrixPx, matrixPx);
  }
}

function drawEdgeBleedToCtx(
  ctx: AnyCanvasContext,
  artCanvas: any,
  matrixPx: number,
  ox: number,
  oy: number,
  totalPx: number
): void {
  const rightW = Math.max(0, totalPx - ox - matrixPx);
  const botH = Math.max(0, totalPx - oy - matrixPx);
  // 1px border strips stretched across quiet-zone edges (1:1 with numpy edge padding)
  if (oy > 0) {
    ctx.drawImage(artCanvas, 0, 0, matrixPx, 1, ox, 0, matrixPx, oy);
  }
  if (botH > 0) {
    ctx.drawImage(artCanvas, 0, Math.max(0, matrixPx - 1), matrixPx, 1, ox, oy + matrixPx, matrixPx, botH);
  }
  if (ox > 0) {
    ctx.drawImage(artCanvas, 0, 0, 1, matrixPx, 0, oy, ox, matrixPx);
  }
  if (rightW > 0) {
    ctx.drawImage(artCanvas, Math.max(0, matrixPx - 1), 0, 1, matrixPx, ox + matrixPx, oy, rightW, matrixPx);
  }
  if (ox > 0 && oy > 0) ctx.drawImage(artCanvas, 0, 0, 1, 1, 0, 0, ox, oy);
  if (rightW > 0 && oy > 0) ctx.drawImage(artCanvas, Math.max(0, matrixPx - 1), 0, 1, 1, ox + matrixPx, 0, rightW, oy);
  if (ox > 0 && botH > 0) ctx.drawImage(artCanvas, 0, Math.max(0, matrixPx - 1), 1, 1, 0, oy + matrixPx, ox, botH);
  if (rightW > 0 && botH > 0) ctx.drawImage(artCanvas, Math.max(0, matrixPx - 1), Math.max(0, matrixPx - 1), 1, 1, ox + matrixPx, oy + matrixPx, rightW, botH);
}

export function sampleHalftoneArtworkCells(
  modulesCount: number,
  config: CanvasQRConfig,
  s: number,
  effectiveMode: HalftoneActiveMode
): {
  artCanvas: any;
  artCtx: AnyCanvasContext;
  cellRgbList: RGB[];
  bgRgb: RGB;
  activeIsDark: boolean;
  activeInk: RGB;
  inactiveInk: RGB;
} {
  const n = modulesCount;
  const matrixPx = n * s;

  const fgRgb = parseHexRgb(config.dotsColor, [0, 0, 0]);
  const bgRgb = parseHexRgb(config.bgColor, [255, 255, 255]);
  const fgLum = relLuminance(fgRgb);
  const bgLum = relLuminance(bgRgb);
  const activeIsDark = fgLum <= bgLum;
  let activeInk: RGB = fgRgb;
  const inactiveInk: RGB = bgLum > 0.65 || !activeIsDark ? bgRgb : [255, 255, 255];
  if (!activeIsDark && fgLum < 0.35) {
    activeInk = [255, 255, 255];
  }

  const artCanvas = createCanvas(matrixPx, matrixPx);
  artCanvas.width = matrixPx;
  artCanvas.height = matrixPx;
  const artCtx = artCanvas.getContext('2d', { willReadFrequently: true }) as AnyCanvasContext;

  if (artCtx) {
    try {
      artCtx.fillStyle = rgbToRgbaString(bgRgb);
    artCtx.fillRect(0, 0, matrixPx, matrixPx);

    const opacity = Math.max(0, Math.min(1, (config.bgImageOpacity ?? 100) / 100));
    artCtx.save();
    artCtx.globalAlpha = opacity;

    const maskType = config.halftoneMaskType || 'preset';
    if (maskType === 'logo' && config.halftoneMaskImage) {
      const maskImg = config.halftoneMaskImage as any;
      const imgW = maskImg.width || maskImg.naturalWidth || 0;
      const imgH = maskImg.height || maskImg.naturalHeight || 0;
      if (imgW > 0 && imgH > 0) {
        const scale = Math.max(matrixPx / imgW, matrixPx / imgH);
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const dx = (matrixPx - drawW) / 2;
        const dy = (matrixPx - drawH) / 2;
        artCtx.drawImage(maskImg, dx, dy, drawW, drawH);
      }
    } else if (maskType === 'monogram' && (config.halftoneMonogramText || '').trim().length > 0) {
      const renderDim = Math.max(320, matrixPx);
      if (renderDim === matrixPx) {
        renderMonogramMaskToCtx(artCtx, matrixPx, config);
      } else {
        const hiCanvas = createCanvas(renderDim, renderDim);
        hiCanvas.width = renderDim;
        hiCanvas.height = renderDim;
        const hiCtx = hiCanvas.getContext('2d') as AnyCanvasContext;
        if (hiCtx) {
          renderMonogramMaskToCtx(hiCtx, renderDim, config);
          artCtx.drawImage(hiCanvas as any, 0, 0, matrixPx, matrixPx);
        }
      }
    } else if (config.bgImage) {
      const bgImg = config.bgImage as any;
      const imgW = bgImg.width || bgImg.naturalWidth || 0;
      const imgH = bgImg.height || bgImg.naturalHeight || 0;
      if (imgW > 0 && imgH > 0) {
        const scale = Math.max(matrixPx / imgW, matrixPx / imgH);
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const dx = (matrixPx - drawW) / 2;
        const dy = (matrixPx - drawH) / 2;
        artCtx.drawImage(bgImg, dx, dy, drawW, drawH);
      }
    } else if (config.halftonePreset && config.halftonePreset !== 'none') {
      const renderDim = Math.max(256, matrixPx);
      if (renderDim === matrixPx) {
        renderHalftonePresetToCtx(artCtx, matrixPx, config.halftonePreset);
      } else {
        const hiCanvas = createCanvas(renderDim, renderDim);
        hiCanvas.width = renderDim;
        hiCanvas.height = renderDim;
        const hiCtx = hiCanvas.getContext('2d') as AnyCanvasContext;
        if (hiCtx) {
          renderHalftonePresetToCtx(hiCtx, renderDim, config.halftonePreset);
          artCtx.drawImage(hiCanvas as any, 0, 0, matrixPx, matrixPx);
        }
      }
    }
      artCtx.restore();
      applyArtworkAdjustmentsToCtx(artCanvas, artCtx, matrixPx, config, effectiveMode, bgRgb);
    } catch {
      // Fallback gracefully on stripped headless canvas mocks
    }
  }

  const cellRgbList: RGB[] = new Array(n * n);
  let sampledOk = false;
  if (artCtx) {
    const sampleCanvas = createCanvas(n, n);
    sampleCanvas.width = n;
    sampleCanvas.height = n;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true }) as AnyCanvasContext;
    if (sCtx && typeof sCtx.getImageData === 'function') {
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = 'medium';
      sCtx.drawImage(artCanvas as any, 0, 0, n, n);
      const imgData = sCtx.getImageData(0, 0, n, n)?.data;
      if (imgData && imgData.length >= n * n * 4) {
        for (let i = 0; i < n * n; i++) {
          const idx = i * 4;
          cellRgbList[i] = [imgData[idx], imgData[idx + 1], imgData[idx + 2]];
        }
        sampledOk = true;
      }
    }
  }
  if (!sampledOk) {
    for (let i = 0; i < n * n; i++) {
      cellRgbList[i] = bgRgb;
    }
  }

  return { artCanvas, artCtx, cellRgbList, bgRgb, activeIsDark, activeInk, inactiveInk };
}

/**
 * Renders the Halftone QR matrix (6 art rendering styles) onto the primary QR canvas.
 */
export function renderHalftoneMatrix(
  ctx: AnyCanvasContext,
  modules: boolean[][],
  modulesCount: number,
  config: CanvasQRConfig,
  s: number,
  qz: number,
  effectiveMode: HalftoneActiveMode
): void {
  const n = modulesCount;
  const matrixPx = n * s;
  const ox = qz * s;
  const oy = qz * s;

  const {
    artCanvas,
    artCtx,
    cellRgbList,
    bgRgb,
    activeIsDark,
    activeInk,
    inactiveInk,
  } = sampleHalftoneArtworkCells(modulesCount, config, s, effectiveMode);

  const zones = classifyQRZones(n);
  const mosaicGap = Math.max(0, Math.min(0.25, config.halftoneMosaicGap ?? 0.06));
  const baseCore = Math.max(0.25, Math.min(0.65, config.halftoneCoreRatio ?? 0.38));
  const pipShape = config.halftonePipShape || 'circle';
  const adaptive = config.halftoneAdaptive !== false;
  const protectAlignment = config.halftoneProtectAlignment !== false;
  const effectiveBleed = config.halftoneBleedQuietZone !== false && !config.bgTransparent;

  if (effectiveBleed && qz > 0 && artCtx) {
    drawEdgeBleedToCtx(ctx, artCanvas, matrixPx, ox, oy, (n + 2 * qz) * s);
  }

  // 3. Draw Backdrop (Pixel Mosaic / Glass Mosaic / Continuous Photo)
  if (effectiveMode === 'mosaic' || effectiveMode === 'glass_mosaic') {
    const effGap = effectiveMode === 'glass_mosaic' ? Math.max(0.05, mosaicGap) : mosaicGap;
    const gapPx = s * effGap * 0.5;
    const tileW = Math.max(1, s - gapPx * 2);
    const tileRad =
      gapPx > 0 ? Math.max(1, s * (effectiveMode === 'glass_mosaic' ? 0.26 : 0.22)) : 0;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (zones[r * n + c] === ZONE_FINDER) continue;
        const rgb = cellRgbList[r * n + c];
        const bit = Boolean(modules[r][c]);
        const tx = ox + c * s + gapPx;
        const ty = oy + r * s + gapPx;

        if (effectiveMode === 'glass_mosaic') {
          ctx.fillStyle = rgbToRgbaString(
            [Math.max(0, rgb[0] - 28), Math.max(0, rgb[1] - 28), Math.max(0, rgb[2] - 28)],
            90 / 255
          );
          if (tileRad > 0 && typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(tx, ty + Math.max(1, s * 0.05), tileW, tileW, tileRad);
            ctx.fill();
          } else {
            ctx.fillRect(tx, ty + Math.max(1, s * 0.05), tileW, tileW);
          }

          const tileCol: RGB = !bit
            ? [
                Math.min(255, Math.round(rgb[0] * 0.92 + 255 * 0.08)),
                Math.min(255, Math.round(rgb[1] * 0.92 + 255 * 0.08)),
                Math.min(255, Math.round(rgb[2] * 0.92 + 255 * 0.08)),
              ]
            : [
                Math.max(0, Math.round(rgb[0] * 0.94)),
                Math.max(0, Math.round(rgb[1] * 0.94)),
                Math.max(0, Math.round(rgb[2] * 0.94)),
              ];
          ctx.fillStyle = rgbToRgbaString(tileCol);
          if (tileRad > 0 && typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(tx, ty, tileW, tileW, tileRad);
            ctx.fill();
          } else {
            ctx.fillRect(tx, ty, tileW, tileW);
          }

          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          const specH = Math.max(1, tileW * 0.28);
          if (tileRad > 0 && typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(tx + 0.5, ty + 0.5, Math.max(1, tileW - 1), specH, Math.max(1, tileRad * 0.6));
            ctx.fill();
          } else {
            ctx.fillRect(tx + 0.5, ty + 0.5, Math.max(1, tileW - 1), specH);
          }
        } else {
          ctx.fillStyle = rgbToRgbaString(rgb);
          if (tileRad > 0 && typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(tx, ty, tileW, tileW, tileRad);
            ctx.fill();
          } else {
            ctx.fillRect(tx, ty, tileW, tileW);
          }
        }
      }
    }
  } else {
    ctx.drawImage(artCanvas as any, ox, oy, matrixPx, matrixPx);
    if (!effectiveBleed) {
      // Clean 8x8 finder corners so 1-module separator remains crisp
      const clearCorner = (cx: number, cy: number) => {
        if (config.bgTransparent) {
          ctx.clearRect(cx, cy, 8 * s, 8 * s);
        } else {
          ctx.fillStyle = rgbToRgbaString(bgRgb);
          ctx.fillRect(cx, cy, 8 * s, 8 * s);
        }
      };
      clearCorner(ox, oy);
      clearCorner(ox + (n - 8) * s, oy);
      clearCorner(ox, oy + (n - 8) * s);
    }
  }

  if (effectiveBleed) {
    const totalPx = (n + 2 * qz) * s;
    const cushRad = Math.max(2, s * 1.45);
    const boxes: Array<[number, number, number, number]> = [
      [ox - s, oy - s, ox + 8 * s, oy + 8 * s],
      [ox + (n - 8) * s, oy - s, ox + (n + 1) * s, oy + 8 * s],
      [ox - s, oy + (n - 8) * s, ox + 8 * s, oy + (n + 1) * s],
    ];
    ctx.fillStyle = rgbToRgbaString(bgRgb);
    for (const [bx0, by0, bx1, by1] of boxes) {
      const cx0 = Math.max(0, bx0);
      const cy0 = Math.max(0, by0);
      const cw = Math.min(totalPx, bx1) - cx0;
      const ch = Math.min(totalPx, by1) - cy0;
      if (cw <= 0 || ch <= 0) continue;
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(cx0, cy0, cw, ch, cushRad);
        ctx.fill();
      } else {
        ctx.fillRect(cx0, cy0, cw, ch);
      }
    }
  }

  // 4. Draw Halftone Pips, Liquid Capsules & Protected Alignment Patterns
  const hasLogo = Boolean(config.logoImage);
  const logoSizeRatio = config.logoSizeRatio || 0.18;
  const logoClearSize = config.logoClearSize ?? 0.5;
  const clearCx = (n - 1) * 0.5;
  const clearCy = (n - 1) * 0.5;
  const clarity = (config.halftoneEmblemClarity || 'textured').toLowerCase();
  const ghostRSq = clarity === 'soft_ghost' ? Math.pow(0.24 * n, 2) : -1;
  const cutoutRSq = clarity === 'clean_cutout' ? Math.pow(0.185 * n, 2) : -1;

  const isInCutoutOrLogo = (rr: number, cc: number, zoneVal: number) => {
    if (hasLogo && isModuleInLogoClearZone(rr, cc, n, logoSizeRatio, logoClearSize, config.quietZone ?? 4)) return true;
    if (cutoutRSq > 0 && zoneVal === ZONE_DATA) {
      const dsq = (cc - clearCx) * (cc - clearCx) + (rr - clearCy) * (rr - clearCy);
      if (dsq < cutoutRSq) return true;
    }
    return false;
  };

  if (effectiveMode === 'liquid_fluid') {
    const fluidRatio = Math.max(0.42, Math.min(0.66, baseCore * 1.26));
    const fluidD = s * fluidRatio;
    const isFluidActive = (rr: number, cc: number) => {
      if (rr < 0 || rr >= n || cc < 0 || cc >= n) return false;
      const zv = zones[rr * n + cc];
      if (zv === ZONE_FINDER || zv === ZONE_ALIGNMENT) return false;
      if (isInCutoutOrLogo(rr, cc, zv)) return false;
      return Boolean(modules[rr][cc]);
    };

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const zone = zones[r * n + c];
        if (zone === ZONE_FINDER || isInCutoutOrLogo(r, c, zone)) continue;

        const bit = Boolean(modules[r][c]);
        const cellRgb = cellRgbList[r * n + c];
        const lum = relLuminance(cellRgb);

        if (zone === ZONE_ALIGNMENT && protectAlignment) {
          const targetRgb = bit ? activeInk : inactiveInk;
          const preferDark = bit ? activeIsDark : !activeIsDark;
          const ink = enforcePipContrast(targetRgb, cellRgb, 4.5, preferDark);
          ctx.fillStyle = rgbToRgbaString(ink);
          const px = ox + c * s;
          const py = oy + r * s;
          if (typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(px, py, s, s, Math.max(1, s * 0.16));
            ctx.fill();
          } else {
            ctx.fillRect(px, py, s, s);
          }
          continue;
        }

        if (bit) {
          let effD = zone === ZONE_TIMING_FORMAT ? s * Math.max(fluidRatio, 0.56) : fluidD;
          const dsq = (c - clearCx) * (c - clearCx) + (r - clearCy) * (r - clearCy);
          const inGhost = ghostRSq > 0 && zone === ZONE_DATA && dsq < ghostRSq;
          const alpha = inGhost ? 185 / 255 : 1;
          if (inGhost) effD *= 0.72;
          const minC = zone === ZONE_TIMING_FORMAT ? 5.5 : 4.5;
          const ink = enforcePipContrast(activeInk, cellRgb, minC, activeIsDark);
          const cx = ox + (c + 0.5) * s;
          const cy = oy + (r + 0.5) * s;
          const halfD = effD * 0.5;
          ctx.fillStyle = rgbToRgbaString(ink, alpha);
          ctx.beginPath();
          ctx.arc(cx, cy, halfD, 0, Math.PI * 2);
          ctx.fill();
          if (!inGhost && zone !== ZONE_ALIGNMENT) {
            if (isFluidActive(r, c + 1)) {
              ctx.fillRect(cx, cy - halfD, s, effD);
            }
            if (isFluidActive(r + 1, c)) {
              ctx.fillRect(cx - halfD, cy, effD, s);
            }
          }
        } else if (zone === ZONE_TIMING_FORMAT || (activeIsDark && lum < 0.7) || (!activeIsDark && lum > 0.3)) {
          const minC = zone === ZONE_TIMING_FORMAT ? 5.5 : 4.5;
          const ink = enforcePipContrast(inactiveInk, cellRgb, minC, !activeIsDark);
          const subD = s * (zone === ZONE_TIMING_FORMAT ? 0.54 : 0.34);
          const cx = ox + (c + 0.5) * s;
          const cy = oy + (r + 0.5) * s;
          drawPip(ctx, cx, cy, subD, 'circle', rgbToRgbaString(ink, 235 / 255));
        }
      }
    }
    return;
  }

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const zone = zones[r * n + c];
      if (zone === ZONE_FINDER || isInCutoutOrLogo(r, c, zone)) {
        continue;
      }

      const bit = Boolean(modules[r][c]);
      const cellRgb = cellRgbList[r * n + c];
      const lum = relLuminance(cellRgb);

      if (zone === ZONE_ALIGNMENT && protectAlignment) {
        const targetRgb = bit ? activeInk : inactiveInk;
        const preferDark = bit ? activeIsDark : !activeIsDark;
        const ink = enforcePipContrast(targetRgb, cellRgb, 4.5, preferDark);
        ctx.fillStyle = rgbToRgbaString(ink);
        const px = ox + c * s;
        const py = oy + r * s;
        if (pipShape !== 'square' && typeof ctx.roundRect === 'function') {
          ctx.beginPath();
          ctx.roundRect(px, py, s, s, Math.max(1, s * 0.16));
          ctx.fill();
        } else {
          ctx.fillRect(px, py, s, s);
        }
        continue;
      }

      const targetRgb = bit ? activeInk : inactiveInk;
      const preferDark = bit ? activeIsDark : !activeIsDark;

      let effRatio = effectiveMode === 'duotone_etch' ? Math.max(0.4, baseCore) : baseCore;
      let alpha = 1;
      let ink: RGB;

      if (zone === ZONE_TIMING_FORMAT) {
        effRatio = Math.max(baseCore, 0.58);
        ink = enforcePipContrast(targetRgb, cellRgb, 5.5, preferDark);
      } else if (effectiveMode === 'variable_dots') {
        if (bit) {
          const scaleBoost = baseCore / 0.38;
          effRatio = Math.max(0.42, Math.min(0.80, (0.46 + 0.30 * (1 - lum)) * scaleBoost));
        } else {
          if (activeIsDark && lum > 0.74) {
            effRatio = 0.18;
            alpha = 90 / 255;
          } else {
            effRatio = Math.max(0.28, Math.min(0.44, baseCore * (1.08 - 0.35 * lum)));
            alpha = 240 / 255;
          }
        }
        ink = enforcePipContrast(targetRgb, cellRgb, 4.5, preferDark);
      } else {
        if (adaptive) {
          if (preferDark) {
            if (lum < 0.16) {
              effRatio = Math.max(0.24, effRatio - 0.08);
              alpha = 215 / 255;
            } else {
              effRatio = Math.min(0.58, effRatio + 0.09 * Math.max(0, lum - 0.35));
            }
          } else {
            if (lum > 0.84) {
              effRatio = Math.max(0.22, effRatio - 0.12);
              alpha = 180 / 255;
            } else {
              effRatio = Math.max(0.28, Math.min(0.38, effRatio - 0.03 + 0.03 * Math.max(0, 0.5 - lum)));
              alpha = 225 / 255;
            }
          }
        }
        ink = enforcePipContrast(targetRgb, cellRgb, 4.5, preferDark);
      }

      if (ghostRSq > 0 && zone === ZONE_DATA) {
        const dsq = (c - clearCx) * (c - clearCx) + (r - clearCy) * (r - clearCy);
        if (dsq < ghostRSq) {
          effRatio = Math.max(0.22, effRatio * 0.68);
          alpha = Math.min(alpha, 175 / 255);
        }
      }

      const pipD = Math.max(1.5, s * effRatio);
      const cx = ox + (c + 0.5) * s;
      const cy = oy + (r + 0.5) * s;
      drawPip(ctx, cx, cy, pipD, pipShape, rgbToRgbaString(ink, alpha));
    }
  }
}
