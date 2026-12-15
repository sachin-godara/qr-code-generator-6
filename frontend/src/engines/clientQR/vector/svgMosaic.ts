/**
 * Pure Vector SVG Emitter for Mosaic & Glass-Mosaic Halftone QR Codes.
 *
 * Mirrors backend `generate_halftone_mosaic_svg` 1:1 with zero `<image>` or `<filter>` tags:
 * artwork cell RGBs (preset / monogram / pre-rasterized emblem mask) are sampled to an N×N
 * luminance/color grid and rendered as pure `<rect>` mosaic tiles, contrast-enforced
 * alignment/timing pips, and vector finder eye frames & eyeballs.
 */

import type { QRSettings } from '@/types/qr';
import { buildCanvasQRConfig } from '../configBuilder';
import {
  classifyQRZones,
  generateQRMatrix,
  ZONE_ALIGNMENT,
  ZONE_DATA,
  ZONE_FINDER,
  ZONE_TIMING_FORMAT,
} from '../qrMatrix';
import {
  enforcePipContrast,
  parseHexRgb,
  relLuminance,
  sampleHalftoneArtworkCells,
  type HalftoneRGB,
} from '../halftone';
import { escapeXml, fmt, rgbToHex, roundedRectD, sanitizeSvgColor, circleD } from './svgGeometry';
import { emitEyeballSvg, emitEyeFrameSvg, resolveAutoAlignedEyeStyle } from './svgEyes';

export interface PureVectorMosaicResult {
  svgMarkup: string;
  svgBytes: Uint8Array;
  widthVb: number;
  heightVb: number;
  modulesCount: number;
}

export interface PureVectorMosaicOptions {
  preSampledCellRgb?: { size: number; rgb: Uint8Array } | null;
  halftoneMaskImage?: any;
}

export function isMosaicVectorEligible(settings: QRSettings): boolean {
  const htMode = (settings.halftone_mode || 'none').toLowerCase();
  const htPreset = (settings.halftone_preset || 'none').toLowerCase();
  const htMaskType = (settings.halftone_mask_type || 'preset').toLowerCase();
  const htLogoName = (settings.halftone_logo_name || '').trim();
  const htMonogramText = (settings.halftone_monogram_text || '').trim();
  const hasMaskArt =
    htPreset !== 'none' ||
    (htMaskType === 'logo' && Boolean(htLogoName) && htLogoName.toLowerCase() !== 'none') ||
    (htMaskType === 'monogram' && Boolean(htMonogramText));
  const effHtMode = htMode === 'none' && (htPreset !== 'none' || hasMaskArt) ? 'smooth' : htMode;
  return (effHtMode === 'mosaic' || effHtMode === 'glass_mosaic') && hasMaskArt && htMaskType !== 'upload';
}

function pipD(cx: number, cy: number, d: number, shape: string): string {
  const r = d * 0.5;
  if (shape === 'square') {
    return `M${fmt(cx - r)},${fmt(cy - r)}h${fmt(d)}v${fmt(d)}h${fmt(-d)}Z`;
  }
  if (shape === 'rounded') {
    const cr = Math.max(0.5, d * 0.28);
    return roundedRectD(cx - r, cy - r, d, d, cr, cr, cr, cr);
  }
  return circleD(cx, cy, r);
}

/**
 * Computes compact transferable N×N cell RGB bytes for a QR configuration on the main thread
 * (used when spawning a Web Worker for mosaic batch SVG export without OffscreenCanvas/DOM Image).
 */
export function sampleMosaicCellRgbBytes(
  settings: QRSettings,
  halftoneMaskImage: any = null
): { size: number; rgb: Uint8Array } {
  const config = buildCanvasQRConfig(settings, { halftoneMaskImage });
  const ec = config.errorCorrection || 'H';
  const { modulesCount } = generateQRMatrix(config.data, ec, config.halftoneMinVersion || 0);
  const s = Math.max(4, Math.round(config.boxSize || 10));
  const effMode =
    (config.halftoneMode || 'mosaic').toLowerCase() === 'glass_mosaic' ? 'glass_mosaic' : 'mosaic';

  const { cellRgbList } = sampleHalftoneArtworkCells(modulesCount, config, s, effMode);
  const out = new Uint8Array(modulesCount * modulesCount * 3);
  for (let i = 0; i < cellRgbList.length; i++) {
    const [r, g, b] = cellRgbList[i];
    out[i * 3] = r;
    out[i * 3 + 1] = g;
    out[i * 3 + 2] = b;
  }
  return { size: modulesCount, rgb: out };
}

export function buildPureVectorMosaicSvg(
  settings: QRSettings,
  options: PureVectorMosaicOptions = {}
): PureVectorMosaicResult {
  const config = buildCanvasQRConfig(settings, {
    halftoneMaskImage: options.halftoneMaskImage ?? null,
  });

  const ec = (config.errorCorrection as 'L' | 'M' | 'Q' | 'H') || 'H';
  const { modules, modulesCount: n } = generateQRMatrix(
    config.data,
    ec,
    config.halftoneMinVersion || 0
  );
  const s = Math.max(1, Math.round(config.boxSize || 10));
  const qz = Math.max(0, config.quietZone ?? 4);
  const ox = qz * s;
  const oy = qz * s;
  const totalPx = (n + 2 * qz) * s;

  const effMode =
    (config.halftoneMode || 'mosaic').toLowerCase() === 'glass_mosaic' ? 'glass_mosaic' : 'mosaic';

  const hasPreSampled = Boolean(
    options.preSampledCellRgb &&
      options.preSampledCellRgb.size === n &&
      options.preSampledCellRgb.rgb.length >= n * n * 3
  );

  let cellRgbList: HalftoneRGB[];
  let bgRgb: HalftoneRGB;
  let activeIsDark: boolean;
  let activeInk: HalftoneRGB;
  let inactiveInk: HalftoneRGB;

  if (hasPreSampled) {
    const buf = options.preSampledCellRgb!.rgb;
    cellRgbList = new Array<HalftoneRGB>(n * n);
    for (let i = 0; i < n * n; i++) {
      cellRgbList[i] = [buf[i * 3], buf[i * 3 + 1], buf[i * 3 + 2]];
    }
    const fgRgb = parseHexRgb(config.dotsColor, [0, 0, 0]);
    bgRgb = parseHexRgb(config.bgColor, [255, 255, 255]);
    const fgLum = relLuminance(fgRgb);
    const bgLum = relLuminance(bgRgb);
    activeIsDark = fgLum <= bgLum;
    activeInk = !activeIsDark && fgLum < 0.35 ? [255, 255, 255] : fgRgb;
    inactiveInk = bgLum > 0.65 || !activeIsDark ? bgRgb : [255, 255, 255];
  } else {
    const sampled = sampleHalftoneArtworkCells(n, config, s, effMode);
    cellRgbList = sampled.cellRgbList;
    bgRgb = sampled.bgRgb;
    activeIsDark = sampled.activeIsDark;
    activeInk = sampled.activeInk;
    inactiveInk = sampled.inactiveInk;
  }
  const bgTransparent = Boolean(config.bgTransparent);
  const bgHex = escapeXml(sanitizeSvgColor(rgbToHex(bgRgb), '#ffffff'));

  const zones = classifyQRZones(n);
  const baseCore = Math.max(0.25, Math.min(0.65, config.halftoneCoreRatio ?? 0.38));
  const rawGap = Math.max(0, Math.min(0.25, config.halftoneMosaicGap ?? 0.06));
  const effGap = effMode === 'glass_mosaic' ? Math.max(0.05, rawGap) : rawGap;
  const gapPx = Math.max(0, s * effGap * 0.5);
  const tileW = Math.max(1, s - gapPx * 2);
  const tileRad = gapPx > 0 ? s * (effMode === 'glass_mosaic' ? 0.26 : 0.22) : 0;

  const adaptive = config.halftoneAdaptive !== false;
  const protectAlignment = config.halftoneProtectAlignment !== false;
  const pipShape = config.halftonePipShape || 'circle';
  const bleedQuietZone = (config.halftoneBleedQuietZone ?? true) && !bgTransparent;

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(totalPx)} ${fmt(
      totalPx
    )}" width="100%" height="100%" style="max-width: 100%; max-height: 100vh; height: auto;">`,
  ];

  // Background + bleed quiet-zone + finder cushion boxes
  if (!bgTransparent) {
    const rawR = Number(settings.canvas_radius ?? 0) || 0;
    const rx = rawR > 0 ? totalPx * (rawR / 300) : 0;
    const rxAttr = rx > 0 ? ` rx="${fmt(rx)}" ry="${fmt(rx)}"` : '';
    if (bleedQuietZone && qz > 0) {
      const edgeRgb = cellRgbList[Math.floor(n / 2)] || bgRgb;
      const edgeHex = escapeXml(rgbToHex(edgeRgb));
      parts.push(`<rect width="${fmt(totalPx)}" height="${fmt(totalPx)}" fill="${edgeHex}"${rxAttr}/>`);
      const cRad = Math.max(2, s * 1.45);
      const boxes: Array<[number, number, number, number]> = [
        [ox - s, oy - s, ox + 8 * s, oy + 8 * s],
        [ox + (n - 8) * s, oy - s, ox + (n + 1) * s, oy + 8 * s],
        [ox - s, oy + (n - 8) * s, ox + 8 * s, oy + (n + 1) * s],
      ];
      for (const [bx0, by0, bx1, by1] of boxes) {
        const cx0 = Math.max(0, bx0);
        const cy0 = Math.max(0, by0);
        const cw = Math.min(totalPx, bx1) - cx0;
        const ch = Math.min(totalPx, by1) - cy0;
        if (cw > 0 && ch > 0) {
          parts.push(
            `<rect x="${fmt(cx0)}" y="${fmt(cy0)}" width="${fmt(cw)}" height="${fmt(ch)}" rx="${fmt(
              cRad
            )}" fill="${bgHex}"/>`
          );
        }
      }
    } else {
      parts.push(`<rect width="${fmt(totalPx)}" height="${fmt(totalPx)}" fill="${bgHex}"${rxAttr}/>`);
    }
  }

  const clearCx = (n - 1) * 0.5;
  const clearCy = (n - 1) * 0.5;
  const clarity = (config.halftoneEmblemClarity || 'textured').toLowerCase();
  const ghostRSq = clarity === 'soft_ghost' ? Math.pow(0.24 * n, 2) : -1;
  const cutoutRSq = clarity === 'clean_cutout' ? Math.pow(0.185 * n, 2) : -1;

  // Batch specular highlights & pips per (fillHex, opacity) to keep SVG lean
  const pipBuckets = new Map<string, { hex: string; op: string; d: string[] }>();
  const addPipPath = (hex: string, opStr: string, pathStr: string) => {
    const key = `${hex}|${opStr}`;
    let b = pipBuckets.get(key);
    if (!b) {
      b = { hex, op: opStr, d: [] };
      pipBuckets.set(key, b);
    }
    b.d.push(pathStr);
  };

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const zone = zones[r * n + c];
      if (zone === ZONE_FINDER) continue;

      const bit = Boolean(modules[r][c]);
      const cellRgb = cellRgbList[r * n + c];
      const lum = relLuminance(cellRgb);
      const cellHex = escapeXml(rgbToHex(cellRgb));

      if (zone === ZONE_ALIGNMENT && protectAlignment) {
        const targetRgb = bit ? activeInk : inactiveInk;
        const preferDark = bit ? activeIsDark : !activeIsDark;
        const ink = enforcePipContrast(targetRgb, cellRgb, 4.5, preferDark);
        const ax = ox + c * s;
        const ay = oy + r * s;
        const rad = pipShape !== 'square' ? s * 0.16 : 0;
        const rxAttr = rad > 0 ? ` rx="${fmt(rad)}"` : '';
        parts.push(
          `<rect x="${fmt(ax)}" y="${fmt(ay)}" width="${fmt(s)}" height="${fmt(
            s
          )}" fill="${escapeXml(rgbToHex(ink))}"${rxAttr}/>`
        );
        continue;
      }

      const tx = ox + c * s + gapPx;
      const ty = oy + r * s + gapPx;
      const rxAttr = tileRad > 0 ? ` rx="${fmt(tileRad)}"` : '';
      parts.push(
        `<rect x="${fmt(tx)}" y="${fmt(ty)}" width="${fmt(tileW)}" height="${fmt(
          tileW
        )}" fill="${cellHex}"${rxAttr}/>`
      );
      if (effMode === 'glass_mosaic') {
        const specH = Math.max(1, tileW * 0.28);
        const specR = tileRad > 0 ? Math.max(0.5, tileRad * 0.6) : 0;
        const specRx = specR > 0 ? ` rx="${fmt(specR)}"` : '';
        parts.push(
          `<rect x="${fmt(tx)}" y="${fmt(ty)}" width="${fmt(tileW)}" height="${fmt(
            specH
          )}"${specRx} fill="#ffffff" fill-opacity="0.28"/>`
        );
      }

      const dSq = (c - clearCx) * (c - clearCx) + (r - clearCy) * (r - clearCy);
      if (cutoutRSq > 0 && zone === ZONE_DATA && dSq < cutoutRSq) {
        continue;
      }

      const targetRgb = bit ? activeInk : inactiveInk;
      const preferDark = bit ? activeIsDark : !activeIsDark;
      let effRatio = baseCore;
      let opacity = 1;
      let ink: HalftoneRGB;

      if (zone === ZONE_TIMING_FORMAT) {
        effRatio = Math.max(baseCore, 0.58);
        ink = enforcePipContrast(targetRgb, cellRgb, 5.5, preferDark);
      } else {
        if (adaptive) {
          if (preferDark) {
            if (lum < 0.16) {
              effRatio = Math.max(0.24, effRatio - 0.08);
              opacity = 0.86;
            } else {
              effRatio = Math.min(0.6, effRatio + 0.1 * Math.max(0, lum - 0.35));
            }
          } else {
            if (lum > 0.84) {
              effRatio = Math.max(0.22, effRatio - 0.11);
              opacity = 0.72;
            } else {
              effRatio = Math.min(0.58, effRatio + 0.1 * Math.max(0, 0.65 - lum));
            }
          }
        }
        ink = enforcePipContrast(targetRgb, cellRgb, 4.5, preferDark);
      }

      if (ghostRSq > 0 && zone === ZONE_DATA && dSq < ghostRSq) {
        effRatio = Math.max(0.22, effRatio * 0.68);
        opacity = 0.69;
      }

      const pipSize = Math.max(1.5, s * effRatio);
      const pcx = ox + (c + 0.5) * s;
      const pcy = oy + (r + 0.5) * s;
      const opStr = opacity < 0.99 ? opacity.toFixed(2) : '';
      addPipPath(rgbToHex(ink), opStr, pipD(pcx, pcy, pipSize, pipShape));
    }
  }

  for (const bucket of pipBuckets.values()) {
    const opAttr = bucket.op ? ` fill-opacity="${bucket.op}"` : '';
    parts.push(`<path d="${bucket.d.join(' ')}" fill="${escapeXml(bucket.hex)}"${opAttr}/>`);
  }

  // Finder eyes (always crisp & vector)
  const eyeHex = escapeXml(sanitizeSvgColor(config.eyeColor, '#000000'));
  const ballHex = escapeXml(sanitizeSvgColor(config.eyeballColor, eyeHex));
  const efStyle = config.eyeFrameStyle || 'square';
  const ebStyle = config.eyeballStyle || 'square';
  const autoAlign = config.autoAlignEyes ?? true;

  const finderCorners: Array<{ id: 'tl' | 'tr' | 'bl'; ex: number; ey: number }> = [
    { id: 'tl', ex: ox, ey: oy },
    { id: 'tr', ex: ox + (n - 7) * s, ey: oy },
    { id: 'bl', ex: ox, ey: oy + (n - 7) * s },
  ];

  for (const fc of finderCorners) {
    const efRes = resolveAutoAlignedEyeStyle(efStyle, fc.id, autoAlign);
    const ebRes = resolveAutoAlignedEyeStyle(ebStyle, fc.id, autoAlign);
    parts.push(emitEyeFrameSvg(fc.ex, fc.ey, s, efRes, eyeHex, autoAlign ? fc.id : 'tl'));
    parts.push(emitEyeballSvg(fc.ex + 2 * s, fc.ey + 2 * s, s, ebRes, ballHex));
  }

  parts.push('</svg>');
  const svgMarkup = parts.join('\n');
  return {
    svgMarkup,
    svgBytes: new TextEncoder().encode(svgMarkup),
    widthVb: totalPx,
    heightVb: totalPx,
    modulesCount: n,
  };
}
