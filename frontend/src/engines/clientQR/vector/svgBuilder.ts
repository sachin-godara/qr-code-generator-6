/**
 * Pure Vector SVG QR Builder (Phase 2 & 3 — Unframed, Framed, Silhouette & Mosaic Engine).
 *
 * Covers all 49 dot styles, 63+ eye frames, 52+ eyeballs, 6 gradients
 * (`gradientUnits="userSpaceOnUse"`), 70 preset SVG icons with card finishes,
 * sanitized uploaded SVGs, 32 layout frames, 57+ CTA/scene/commercial/realworld/iconic frames,
 * 24 silhouettes, Mosaic/Glass-Mosaic halftones, `invert_colors`, `bg_transparent`,
 * `canvas_radius`, `canvas_border_width`, and stacked vector `effect_shadow`
 * (zero `<filter>`, zero `<image>`).
 *
 * Pure TypeScript with zero React imports; safe to run in both main thread and Web Workers.
 */

import type { QRSettings } from '@/types/qr';
import {
  PRESET_LOGO_BRAND_COLORS,
  PRESET_LOGO_SOFT_COLORS,
  getPresetLogoSvgString,
  tintHex,
} from '@/data/presetLogoSvgs';
import { generateQRMatrix } from '../qrMatrix';
import { buildCanvasQRConfig, invertHex } from '../configBuilder';
import { applyLayoutFrame, applyTextFrame } from '../frameEngine';
import { applySilhouetteFrame } from '../silhouetteEngine';
import { hexToRgb } from '../frames/colorAndFontUtils';
import { escapeXml, fmt, rgbToHex, roundedRectD, sanitizeSvgColor } from './svgGeometry';
import { buildDotsSvgPath } from './svgDots';
import {
  emitEyeFrameSvg,
  emitEyeballSvg,
  resolveAutoAlignedEyeStyle,
  type EyeCornerId,
} from './svgEyes';
import {
  isSvgDataUrl,
  sanitizeSvgFragment,
  type SanitizedSvgFragment,
} from './svgSanitizer';
import { captureVectorSlotLayer } from './svgCanvasRecorder';
import { buildPureVectorMosaicSvg, isMosaicVectorEligible } from './svgMosaic';

export interface PureVectorSvgOptions {
  /** Pre-sanitized uploaded SVG fragment (required when running inside a Web Worker). */
  preSanitizedLogo?: SanitizedSvgFragment | null;
  /** Optional pre-sampled N×N cell RGB bytes for headless/worker mosaic halftone export. */
  preSampledMosaicCellRgb?: { size: number; rgb: Uint8Array } | null;
  /** Optional pre-decoded ImageBitmap / HTMLImageElement for halftone emblem mask sampling. */
  halftoneMaskImage?: any;
}

export interface PureVectorSvgResult {
  svgMarkup: string;
  svgBytes: Uint8Array;
  widthVb: number;
  heightVb: number;
  modulesCount: number;
}

function buildGradientDef(
  gradId: string,
  gradientType: string,
  x: number,
  y: number,
  w: number,
  h: number,
  startHex: string,
  endHex: string
): { def: string | null; paint: string } {
  if (gradientType === 'Solid Color' || startHex.toLowerCase() === endHex.toLowerCase()) {
    return { def: null, paint: startHex };
  }
  const sAttr = escapeXml(startHex);
  const eAttr = escapeXml(endHex);

  if (gradientType === 'Vertical Gradient' || gradientType === 'Linear Vertical') {
    return {
      def:
        `<linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" ` +
        `x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(x)}" y2="${fmt(y + h)}">` +
        `<stop offset="0%" stop-color="${sAttr}"/><stop offset="100%" stop-color="${eAttr}"/></linearGradient>`,
      paint: `url(#${gradId})`,
    };
  }
  if (gradientType === 'Horizontal Gradient' || gradientType === 'Linear Horizontal') {
    return {
      def:
        `<linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" ` +
        `x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(x + w)}" y2="${fmt(y)}">` +
        `<stop offset="0%" stop-color="${sAttr}"/><stop offset="100%" stop-color="${eAttr}"/></linearGradient>`,
      paint: `url(#${gradId})`,
    };
  }
  if (gradientType === 'Radial Gradient' || gradientType === 'Radial Center') {
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const r = Math.max(w, h) * 0.5;
    return {
      def:
        `<radialGradient id="${gradId}" gradientUnits="userSpaceOnUse" ` +
        `cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}">` +
        `<stop offset="0%" stop-color="${sAttr}"/><stop offset="100%" stop-color="${eAttr}"/></radialGradient>`,
      paint: `url(#${gradId})`,
    };
  }
  if (gradientType === 'Diagonal (TL to BR)' || gradientType === 'Diagonal Gradient') {
    return {
      def:
        `<linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" ` +
        `x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(x + w)}" y2="${fmt(y + h)}">` +
        `<stop offset="0%" stop-color="${sAttr}"/><stop offset="100%" stop-color="${eAttr}"/></linearGradient>`,
      paint: `url(#${gradId})`,
    };
  }
  if (gradientType === 'Diagonal (TR to BL)') {
    return {
      def:
        `<linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" ` +
        `x1="${fmt(x + w)}" y1="${fmt(y)}" x2="${fmt(x)}" y2="${fmt(y + h)}">` +
        `<stop offset="0%" stop-color="${sAttr}"/><stop offset="100%" stop-color="${eAttr}"/></linearGradient>`,
      paint: `url(#${gradId})`,
    };
  }

  return { def: null, paint: startHex };
}

function parseShadowRgb(effectShadow: string, effectShadowColor: string): [number, number, number] {
  const sColor = String(effectShadowColor || '').trim();
  if (sColor.startsWith('#')) {
    const clean = sColor.slice(1, 7);
    if (clean.length === 6 && /^[0-9a-fA-F]{6}$/.test(clean)) {
      return hexToRgb(`#${clean}`);
    }
  } else if (sColor.toLowerCase().startsWith('rgb')) {
    const open = sColor.indexOf('(');
    const close = sColor.indexOf(')', open);
    if (open !== -1 && close !== -1) {
      const parts = sColor.slice(open + 1, close).split(',');
      if (parts.length >= 3) {
        const r = Math.max(0, Math.min(255, Math.round(Number(parts[0]))));
        const g = Math.max(0, Math.min(255, Math.round(Number(parts[1]))));
        const b = Math.max(0, Math.min(255, Math.round(Number(parts[2]))));
        if ([r, g, b].every(Number.isFinite)) return [r, g, b];
      }
    }
  }
  return effectShadow === 'neon' ? [0, 102, 255] : [0, 0, 0];
}

function emitVectorShadowRings(
  innerW: number,
  innerH: number,
  borderR: number,
  effectShadow: string,
  effectShadowColor: string,
  scaleRefW: number
): { elements: string[]; fullW: number; fullH: number; offX: number; offY: number } {
  const scale = scaleRefW / 300.0;
  const rawBlur = (effectShadow === 'soft' ? 25.0 : effectShadow === 'elevated' ? 35.0 : 30.0) * scale;
  const blurR = Math.max(1, Math.min(160, Math.trunc(rawBlur)));
  const rawOffset = (effectShadow === 'elevated' ? 12.0 : effectShadow === 'soft' ? 6.0 : 0.0) * scale;
  const offsetY = Math.max(0, Math.min(80, Math.trunc(rawOffset)));
  const margin = blurR * 2;
  const fullW = innerW + margin * 2;
  const fullH = innerH + margin * 2 + offsetY;

  const sRgb = parseShadowRgb(effectShadow, effectShadowColor);
  const sHex = escapeXml(rgbToHex(sRgb));
  const baseAlpha = (effectShadow === 'soft' ? 100 : effectShadow === 'elevated' ? 170 : 220) / 255.0;

  const rings = 12;
  const maxSpread = blurR * 1.45;
  const stepAlpha = (baseAlpha * 0.65) / rings;
  const elements: string[] = [];

  for (let k = rings - 1; k >= 0; k--) {
    const t = k / Math.max(1, rings - 1);
    const spread = maxSpread * t ** 1.15;
    const sx = margin - spread;
    const sy = margin + offsetY - spread;
    const sw = innerW + spread * 2.0;
    const sh = innerH + spread * 2.0;
    const sr = borderR > 0 ? Math.max(0.0, borderR + spread) : spread * 0.5;
    const ringAlpha = Math.min(0.45, stepAlpha * (1.55 - t) * 1.25);
    const rxAttr = sr > 0 ? ` rx="${fmt(sr)}" ry="${fmt(sr)}"` : '';
    elements.push(
      `<rect x="${fmt(sx)}" y="${fmt(sy)}" width="${fmt(sw)}" height="${fmt(sh)}"${rxAttr} fill="${sHex}" fill-opacity="${ringAlpha.toFixed(4)}"/>`
    );
  }

  return { elements, fullW, fullH, offX: margin, offY: margin };
}

const PRESET_ROOT_PRESENTATION_ATTRS = new Set([
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'clip-rule',
  'opacity',
]);

function extractTrustedPresetBody(svgStr: string): { vbW: number; vbH: number; inner: string } {
  const mVb = svgStr.match(/viewBox="([^"]+)"/i);
  let vbW = 64;
  let vbH = 64;
  if (mVb) {
    const parts = mVb[1].trim().split(/\s+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      vbW = parts[2];
      vbH = parts[3];
    }
  }
  const openTagMatch = svgStr.match(/<svg([^>]*)>/i);
  const rootAttrs: string[] = [];
  if (openTagMatch?.[1]) {
    const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let m: RegExpExecArray | null;
    while ((m = attrRe.exec(openTagMatch[1])) !== null) {
      const name = m[1].toLowerCase();
      const val = (m[2] ?? m[3] ?? '').trim();
      if (PRESET_ROOT_PRESENTATION_ATTRS.has(name) && val) {
        rootAttrs.push(`${name}="${escapeXml(val)}"`);
      }
    }
  }
  const stripped = svgStr
    .replace(/^[\s\S]*?<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
    .trim();
  const inner = rootAttrs.length > 0 && stripped ? `<g ${rootAttrs.join(' ')}>${stripped}</g>` : stripped;
  return { vbW, vbH, inner };
}

function buildPresetLogoCardElements(
  qrW: number,
  qrH: number,
  settings: QRSettings,
  fillColor: string,
  backColor: string,
  modScale: number
): string[] {
  const rawName = settings.preset_logo;
  if (!rawName || rawName === 'None') return [];
  const name =
    rawName in PRESET_LOGO_BRAND_COLORS
      ? rawName
      : Object.keys(PRESET_LOGO_BRAND_COLORS).find(
          (k) => k.toLowerCase() === rawName.toLowerCase()
        ) || rawName;

  const colorMode = settings.logo_color_mode || 'default';
  const customColor = sanitizeSvgColor(settings.logo_custom_color, '#000000');
  const iconStyle = settings.logo_icon_style || 'badge';
  const cardShape = settings.logo_card_shape || 'Rounded Square';

  const isCustom = colorMode === 'custom';
  const brandOrCustomColor = isCustom
    ? customColor
    : (colorMode as string) === 'match_dots'
      ? sanitizeSvgColor(fillColor, '#000000')
      : PRESET_LOGO_BRAND_COLORS[name] || sanitizeSvgColor(fillColor, '#000000');
  const softColor = isCustom
    ? tintHex(customColor, 0.62)
    : PRESET_LOGO_SOFT_COLORS[name] || tintHex(brandOrCustomColor, 0.62);

  const isStandalone =
    iconStyle === 'glyph' ||
    iconStyle === 'sculpted' ||
    iconStyle === 'editorial' ||
    (!iconStyle && cardShape === 'None');
  const effectiveCardShape = !cardShape || cardShape === 'None' ? 'Rounded Square' : cardShape;

  let fgColor = brandOrCustomColor;
  let subColor = brandOrCustomColor;
  let amazonTextColor = '#000000';

  if (iconStyle === 'editorial' || iconStyle === 'diecut') {
    fgColor = brandOrCustomColor;
    subColor = softColor;
    amazonTextColor = '#18181b';
  } else if (iconStyle === 'swiss') {
    fgColor = '#18181b';
    subColor = brandOrCustomColor;
    amazonTextColor = '#18181b';
  } else if (iconStyle === 'sculpted') {
    amazonTextColor = '#18181b';
  } else if (iconStyle === 'badge' && !isStandalone) {
    fgColor = '#ffffff';
    subColor = '#ffffff';
    amazonTextColor = '#ffffff';
  }

  const svgVariant: 'sculpted' | 'classic' =
    iconStyle === 'badge' || iconStyle === 'duotone' || iconStyle === 'glyph' || !iconStyle
      ? 'classic'
      : 'sculpted';

  const svgStr = getPresetLogoSvgString(
    name,
    fgColor,
    amazonTextColor,
    brandOrCustomColor,
    subColor,
    svgVariant
  );
  if (!svgStr) return [];

  const { vbW, vbH, inner } = extractTrustedPresetBody(svgStr);
  const logoSizeRatio = settings.logo_size_ratio || 0.18;
  const pad = (settings.logo_card_padding ?? 10) * modScale;
  const targetBoxW = qrW * logoSizeRatio;
  const cx = qrW * 0.5;
  const cy = qrH * 0.5;
  const els: string[] = [];

  // Outer user-requested card backing when card shape is active on standalone/custom finishes
  const boxSize = targetBoxW + pad * 2.0;
  const boxX = cx - boxSize * 0.5;
  const boxY = cy - boxSize * 0.5;

  if (iconStyle === 'diecut') {
    if (effectiveCardShape === 'Circle') {
      const rOuter = boxSize * 0.5;
      const rInner = rOuter * (158 / 180);
      const sw = Math.max(1.5, boxSize * (12 / 360));
      els.push(
        `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(rOuter)}" fill="#ffffff" stroke="#18181b" stroke-width="${fmt(sw)}"/>`,
        `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(rInner)}" fill="${escapeXml(softColor)}" fill-opacity="0.28"/>`
      );
    } else {
      const rOuter = Math.max(6, boxSize * (80 / 360));
      const inset = boxSize * (18 / 360);
      const innerSize = boxSize - inset * 2;
      const rInner = Math.max(4, boxSize * (66 / 360));
      const sw = Math.max(1.5, boxSize * (12 / 360));
      els.push(
        `<rect x="${fmt(boxX)}" y="${fmt(boxY)}" width="${fmt(boxSize)}" height="${fmt(boxSize)}" rx="${fmt(rOuter)}" ry="${fmt(rOuter)}" fill="#ffffff" stroke="#18181b" stroke-width="${fmt(sw)}"/>`,
        `<rect x="${fmt(boxX + inset)}" y="${fmt(boxY + inset)}" width="${fmt(innerSize)}" height="${fmt(innerSize)}" rx="${fmt(rInner)}" ry="${fmt(rInner)}" fill="${escapeXml(softColor)}" fill-opacity="0.28"/>`
      );
    }
    const iconSize = boxSize * (256 / 360);
    const sc = iconSize / Math.max(1e-3, vbW);
    const ix = cx - iconSize * 0.5;
    const iy = cy - vbH * sc * 0.5;
    els.push(`<g transform="translate(${fmt(ix)},${fmt(iy)}) scale(${fmt(sc)})">${inner}</g>`);
    return els;
  }

  if (iconStyle === 'swiss') {
    const rOuter = Math.max(6, boxSize * (74 / 360));
    const sw = Math.max(1.5, boxSize * (12 / 360));
    const dotOff = boxSize * (38 / 360);
    const dotR = Math.max(1.2, boxSize * (9 / 360));
    els.push(
      `<rect x="${fmt(boxX)}" y="${fmt(boxY)}" width="${fmt(boxSize)}" height="${fmt(boxSize)}" rx="${fmt(rOuter)}" ry="${fmt(rOuter)}" fill="#f7f6f2" stroke="#18181b" stroke-width="${fmt(sw)}"/>`
    );
    for (const [dx, dy] of [
      [boxX + dotOff, boxY + dotOff],
      [boxX + boxSize - dotOff, boxY + dotOff],
      [boxX + dotOff, boxY + boxSize - dotOff],
      [boxX + boxSize - dotOff, boxY + boxSize - dotOff],
    ]) {
      els.push(`<circle cx="${fmt(dx)}" cy="${fmt(dy)}" r="${fmt(dotR)}" fill="${escapeXml(brandOrCustomColor)}"/>`);
    }
    const iconSize = boxSize * (260 / 360);
    const sc = iconSize / Math.max(1e-3, vbW);
    const ix = cx - iconSize * 0.5;
    const iy = cy - vbH * sc * 0.5;
    els.push(`<g transform="translate(${fmt(ix)},${fmt(iy)}) scale(${fmt(sc)})">${inner}</g>`);
    return els;
  }

  if (!isStandalone) {
    const fillOp = iconStyle === 'duotone' ? ' fill-opacity="0.18"' : '';
    if (effectiveCardShape === 'Circle') {
      els.push(
        `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(boxSize * 0.5)}" fill="${escapeXml(brandOrCustomColor)}"${fillOp}/>`
      );
    } else {
      const rOuter = Math.max(6, boxSize * (80 / 360));
      els.push(
        `<rect x="${fmt(boxX)}" y="${fmt(boxY)}" width="${fmt(boxSize)}" height="${fmt(boxSize)}" rx="${fmt(rOuter)}" ry="${fmt(rOuter)}" fill="${escapeXml(brandOrCustomColor)}"${fillOp}/>`
      );
    }
    const iconSize = boxSize * (250 / 360);
    const sc = iconSize / Math.max(1e-3, vbW);
    const ix = cx - iconSize * 0.5;
    const iy = cy - vbH * sc * 0.5;
    els.push(`<g transform="translate(${fmt(ix)},${fmt(iy)}) scale(${fmt(sc)})">${inner}</g>`);
    return els;
  }

  // Standalone icon (sculpted / glyph / editorial) with optional neutral logo_card_shape card behind
  if (cardShape !== 'None') {
    const cardHex = escapeXml(
      sanitizeSvgColor(
        settings.logo_bg_color && settings.logo_bg_color.startsWith('#')
          ? settings.logo_bg_color
          : backColor,
        backColor
      )
    );
    if (cardShape === 'Circle') {
      els.push(`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(boxSize * 0.5)}" fill="${cardHex}"/>`);
    } else {
      const rCard = Math.max(8.0, boxSize * 0.2);
      els.push(
        `<rect x="${fmt(boxX)}" y="${fmt(boxY)}" width="${fmt(boxSize)}" height="${fmt(boxSize)}" rx="${fmt(rCard)}" ry="${fmt(rCard)}" fill="${cardHex}"/>`
      );
    }
  }
  const sc = targetBoxW / Math.max(1e-3, vbW);
  const ix = cx - targetBoxW * 0.5;
  const iy = cy - vbH * sc * 0.5;
  els.push(`<g transform="translate(${fmt(ix)},${fmt(iy)}) scale(${fmt(sc)})">${inner}</g>`);
  return els;
}

function buildUploadedSvgLogoElements(
  qrW: number,
  qrH: number,
  settings: QRSettings,
  frag: SanitizedSvgFragment,
  backColor: string,
  modScale: number,
  defsOut: string[]
): string[] {
  if (frag.defsMarkup) {
    defsOut.push(frag.defsMarkup);
  }
  const logoSizeRatio = settings.logo_size_ratio || 0.18;
  const logoCardShape = settings.logo_card_shape || 'None';
  const pad = (settings.logo_card_padding ?? 10) * modScale;
  const logoBgColor = settings.logo_bg_color || '#ffffff';

  const baseW = qrW * logoSizeRatio;
  const scale = baseW / Math.max(1e-3, frag.vbW);
  const drawW = baseW;
  const drawH = frag.vbH * scale;

  const cx = qrW * 0.5;
  const cy = qrH * 0.5;
  const lx = cx - drawW * 0.5;
  const ly = cy - drawH * 0.5;

  const els: string[] = [];
  if (logoCardShape !== 'None') {
    const cardW = drawW + pad * 2.0;
    const cardH = drawH + pad * 2.0;
    const cardX = cx - cardW * 0.5;
    const cardY = cy - cardH * 0.5;
    const cardHex = escapeXml(
      sanitizeSvgColor(logoBgColor.startsWith('#') ? logoBgColor : backColor, backColor)
    );
    if (logoCardShape === 'Circle') {
      els.push(
        `<ellipse cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(cardW * 0.5)}" ry="${fmt(cardH * 0.5)}" fill="${cardHex}"/>`
      );
    } else if (logoCardShape === 'Rounded Square') {
      const cardR = Math.max(8.0, Math.min(cardW, cardH) * 0.2);
      els.push(
        `<rect x="${fmt(cardX)}" y="${fmt(cardY)}" width="${fmt(cardW)}" height="${fmt(cardH)}" rx="${fmt(cardR)}" ry="${fmt(cardR)}" fill="${cardHex}"/>`
      );
    } else {
      els.push(
        `<rect x="${fmt(cardX)}" y="${fmt(cardY)}" width="${fmt(cardW)}" height="${fmt(cardH)}" fill="${cardHex}"/>`
      );
    }
  }

  els.push(
    `<g transform="translate(${fmt(lx)},${fmt(ly)}) scale(${fmt(scale)}) translate(${fmt(-frag.vbX)},${fmt(-frag.vbY)})">${frag.innerMarkup}</g>`
  );
  return els;
}

/**
 * Generates a 100% pure vector SVG document (`<path>`/`<text>` geometry, zero `<image>`/`<filter>`)
 * for unframed, framed, silhouette, and mosaic/glass-mosaic halftone QR codes.
 */
export function buildPureVectorQrSvg(
  settings: QRSettings,
  options: PureVectorSvgOptions = {}
): PureVectorSvgResult {
  if (isMosaicVectorEligible(settings)) {
    return buildPureVectorMosaicSvg(settings, {
      preSampledCellRgb: options.preSampledMosaicCellRgb,
      halftoneMaskImage: options.halftoneMaskImage,
    });
  }

  const data = settings.contentData || 'https://example.com';
  const rawBox = settings.box_size ?? 10;
  const boxSize = Math.max(1, Math.round(Number(rawBox) > 0 ? Number(rawBox) : 10));
  const quietZone = Math.max(0, Math.round(settings.quiet_zone ?? 4));
  const modScale = boxSize / 10.0;

  let fillColor = settings.dots_color || '#000000';
  let backColor = settings.bg_color || '#ffffff';
  let fillColorEnd = settings.dots_color_end || fillColor;
  let eyeColor = settings.eye_color || fillColor;
  let eyeballColor = settings.eyeball_color || eyeColor;

  let eyeColorTL = settings.eye_color_tl;
  let eyeColorTR = settings.eye_color_tr;
  let eyeColorBL = settings.eye_color_bl;
  let eyeballColorTL = settings.eyeball_style_tl
    ? settings.eyeball_color_tl || eyeColorTL
    : settings.eyeball_color_tl;
  let eyeballColorTR = settings.eyeball_style_tr
    ? settings.eyeball_color_tr || eyeColorTR
    : settings.eyeball_color_tr;
  let eyeballColorBL = settings.eyeball_style_bl
    ? settings.eyeball_color_bl || eyeColorBL
    : settings.eyeball_color_bl;

  if (settings.invert_colors) {
    const origFill = fillColor;
    fillColor = backColor;
    backColor = origFill;

    if (!settings.dots_color_end || settings.dots_color_end.toLowerCase() === origFill.toLowerCase()) {
      fillColorEnd = fillColor;
    } else {
      fillColorEnd = invertHex(settings.dots_color_end);
    }

    if (!settings.eye_color || settings.eye_color.toLowerCase() === origFill.toLowerCase()) {
      eyeColor = fillColor;
    } else {
      eyeColor = invertHex(settings.eye_color);
    }

    if (
      !settings.eyeball_color ||
      settings.eyeball_color.toLowerCase() === origFill.toLowerCase() ||
      (settings.eye_color && settings.eyeball_color.toLowerCase() === settings.eye_color.toLowerCase())
    ) {
      eyeballColor = eyeColor;
    } else {
      eyeballColor = invertHex(settings.eyeball_color);
    }

    const invertCorner = (c?: string) => {
      if (!c) return undefined;
      return c.toLowerCase() === origFill.toLowerCase() ? fillColor : invertHex(c);
    };
    eyeColorTL = invertCorner(eyeColorTL);
    eyeColorTR = invertCorner(eyeColorTR);
    eyeColorBL = invertCorner(eyeColorBL);
    eyeballColorTL = invertCorner(eyeballColorTL);
    eyeballColorTR = invertCorner(eyeballColorTR);
    eyeballColorBL = invertCorner(eyeballColorBL);
  }

  const ec = (settings.error_correction as 'L' | 'M' | 'Q' | 'H') || 'M';
  const { modules: rawModules, modulesCount } = generateQRMatrix(data, ec, 0);
  const modules = rawModules.map((row) => [...row]);

  const rawUploaded = settings.logo_image || (settings as any).custom_logo;
  const hasUploadedSvg = Boolean(rawUploaded && isSvgDataUrl(rawUploaded));
  const hasPresetLogo = !rawUploaded && Boolean(settings.preset_logo && settings.preset_logo !== 'None');
  const hasLogo = hasUploadedSvg || hasPresetLogo;

  const logoSizeRatio = settings.logo_size_ratio || 0.18;
  const logoClearSize = settings.logo_clear_size ?? 0.5;
  if (hasLogo && logoClearSize >= 0) {
    const cxM = (modulesCount - 1) / 2.0;
    const cyM = (modulesCount - 1) / 2.0;
    const logoModW = (modulesCount + 2 * quietZone) * logoSizeRatio;
    const clearR = logoModW / 2.0 + logoClearSize;
    const clearRSq = clearR * clearR;

    for (let r = 0; r < modulesCount; r++) {
      const dy = r - cyM;
      const dySq = dy * dy;
      for (let c = 0; c < modulesCount; c++) {
        const dx = c - cxM;
        if (dx * dx + dySq < clearRSq) {
          const inTL = c < 8 && r < 8;
          const inTR = c > modulesCount - 9 && r < 8;
          const inBL = c < 8 && r > modulesCount - 9;
          if (!inTL && !inTR && !inBL) {
            modules[r][c] = false;
          }
        }
      }
    }
  }

  const qrTotalPx = (modulesCount + 2 * quietZone) * boxSize;
  const ox = quietZone * boxSize;
  const oy = quietZone * boxSize;

  const bgTransparent = Boolean(settings.bg_transparent);
  const safeBg = escapeXml(sanitizeSvgColor(backColor, '#ffffff'));
  const safeFg = escapeXml(sanitizeSvgColor(fillColor, '#000000'));

  let safeFgEnd = safeFg;
  const gradientType = settings.gradient_type || 'Solid Color';
  if (gradientType !== 'Solid Color' && fillColorEnd && fillColorEnd !== fillColor) {
    if (!(fillColorEnd === '#000000' && ['#ffffff', '#fff'].includes(fillColor.toLowerCase()))) {
      safeFgEnd = escapeXml(sanitizeSvgColor(fillColorEnd, safeFg));
    }
  }

  const defsList: string[] = [];
  const grad = buildGradientDef(
    'qr_fg_grad',
    gradientType,
    ox,
    oy,
    modulesCount * boxSize,
    modulesCount * boxSize,
    safeFg,
    safeFgEnd
  );
  if (grad.def) defsList.push(grad.def);

  const silStyle = (settings.silhouette_style || 'none').toLowerCase();
  const frameStyle = (settings.frame_style || 'none').toLowerCase();
  const textStyle = (settings.text_style || 'none').toLowerCase();
  const silActive = silStyle !== 'none';
  const hasLayoutFrame = !silActive && frameStyle !== 'none';
  const hasTextFrame = textStyle !== 'none';
  const hasAnyFrame = silActive || hasLayoutFrame || hasTextFrame;

  const coreParts: string[] = [];
  if (!bgTransparent && !silActive) {
    coreParts.push(
      `<rect x="0" y="0" width="${fmt(qrTotalPx)}" height="${fmt(qrTotalPx)}" fill="${safeBg}"/>`
    );
  }

  const dotStyle = settings.dots_style || 'square';
  const { d: dotsD, accents } = buildDotsSvgPath(modules, dotStyle, boxSize, ox, oy, {
    skipFinders: true,
  });
  if (dotsD) {
    coreParts.push(`<path d="${dotsD}" fill="${grad.paint}" fill-rule="nonzero"/>`);
  }
  for (const layer of accents) {
    coreParts.push(layer.replace(/__QR_FG_PAINT__/g, safeFg));
  }

  // Finder eyes (TL, TR, BL)
  let defEyeHex = escapeXml(sanitizeSvgColor(eyeColor, safeFg));
  let defBallHex = escapeXml(sanitizeSvgColor(eyeballColor || eyeColor, defEyeHex));
  const bgRgb = backColor.startsWith('#') ? hexToRgb(backColor) : ([255, 255, 255] as [number, number, number]);
  const fgRgb = fillColor.startsWith('#') ? hexToRgb(fillColor) : ([0, 0, 0] as [number, number, number]);
  const bgLum = bgRgb[0] * 0.299 + bgRgb[1] * 0.587 + bgRgb[2] * 0.114;
  if (
    defEyeHex.toLowerCase() === safeBg.toLowerCase() ||
    (eyeColor === '#000000' && (fgRgb[0] !== 0 || fgRgb[1] !== 0 || fgRgb[2] !== 0) && bgLum < 128)
  ) {
    defEyeHex = safeFg;
  }
  if (
    defBallHex.toLowerCase() === safeBg.toLowerCase() ||
    (eyeballColor === '#000000' && (fgRgb[0] !== 0 || fgRgb[1] !== 0 || fgRgb[2] !== 0) && bgLum < 128)
  ) {
    defBallHex = defEyeHex;
  }

  const linkEyes = settings.link_eyes ?? true;
  const autoAlign = settings.auto_align_eyes ?? true;
  const efGlobal = settings.eye_frame_style || 'square';
  const ebGlobal = settings.eyeball_style || 'square';

  const corners: ReadonlyArray<{
    id: EyeCornerId;
    ex: number;
    ey: number;
    efRaw?: string;
    ebRaw?: string;
    ecRaw?: string;
    bcRaw?: string;
  }> = [
    {
      id: 'tl',
      ex: ox,
      ey: oy,
      efRaw: settings.eye_frame_style_tl,
      ebRaw: settings.eyeball_style_tl,
      ecRaw: eyeColorTL,
      bcRaw: eyeballColorTL,
    },
    {
      id: 'tr',
      ex: ox + (modulesCount - 7) * boxSize,
      ey: oy,
      efRaw: settings.eye_frame_style_tr,
      ebRaw: settings.eyeball_style_tr,
      ecRaw: eyeColorTR,
      bcRaw: eyeballColorTR,
    },
    {
      id: 'bl',
      ex: ox,
      ey: oy + (modulesCount - 7) * boxSize,
      efRaw: settings.eye_frame_style_bl,
      ebRaw: settings.eyeball_style_bl,
      ecRaw: eyeColorBL,
      bcRaw: eyeballColorBL,
    },
  ];

  for (const corner of corners) {
    const ef = linkEyes ? efGlobal : corner.efRaw || efGlobal;
    const eb = linkEyes ? ebGlobal : corner.ebRaw || ebGlobal;
    const ecHex = linkEyes
      ? defEyeHex
      : corner.ecRaw
        ? escapeXml(sanitizeSvgColor(corner.ecRaw, defEyeHex))
        : defEyeHex;
    const bcHex = linkEyes
      ? defBallHex
      : corner.bcRaw
        ? escapeXml(sanitizeSvgColor(corner.bcRaw, ecHex))
        : ecHex;

    const efResolved = resolveAutoAlignedEyeStyle(ef, corner.id, autoAlign);
    const ebResolved = resolveAutoAlignedEyeStyle(eb, corner.id, autoAlign);
    const renderCorner: EyeCornerId = autoAlign ? corner.id : 'tl';

    const frameMarkup = emitEyeFrameSvg(corner.ex, corner.ey, boxSize, efResolved, ecHex, renderCorner);
    if (frameMarkup) coreParts.push(frameMarkup);

    const ballMarkup = emitEyeballSvg(
      corner.ex + 2.0 * boxSize,
      corner.ey + 2.0 * boxSize,
      boxSize,
      ebResolved,
      bcHex
    );
    if (ballMarkup) coreParts.push(ballMarkup);
  }

  // Vector center logo (sanitized uploaded SVG OR preset icon + card finish)
  if (hasUploadedSvg) {
    const frag =
      options.preSanitizedLogo ??
      (typeof DOMParser !== 'undefined' ? sanitizeSvgFragment(rawUploaded as string) : null);
    if (frag) {
      coreParts.push(
        ...buildUploadedSvgLogoElements(qrTotalPx, qrTotalPx, settings, frag, backColor, modScale, defsList)
      );
    }
  } else if (hasPresetLogo) {
    coreParts.push(
      ...buildPresetLogoCardElements(qrTotalPx, qrTotalPx, settings, fillColor, backColor, modScale)
    );
  }

  let baseInnerMarkup = coreParts.join('');
  let baseW = qrTotalPx;
  let baseH = qrTotalPx;

  // Compose Silhouette Camouflage, Layout Frame, and Text/Commercial/Realworld/Iconic Frames (pure vector recorder)
  if (hasAnyFrame) {
    const baseCanvasCfg = buildCanvasQRConfig(settings);
    const effectivePad = baseCanvasCfg.framePadding ?? 20;
    const effectiveRadius = baseCanvasCfg.frameRadius ?? 15;
    const effectiveBorder = baseCanvasCfg.frameBorder ?? 10;
    const effectiveTextSize = baseCanvasCfg.frameTextSize || 40;
    const frameCfg = {
      ...baseCanvasCfg,
      scaleFactor: modScale,
      boxSize,
      framePadding: Math.round(effectivePad * modScale),
      frameRadius: Math.max(0, Math.round(effectiveRadius * modScale)),
      frameBorder: effectiveBorder > 0 ? Math.max(1, Math.round(effectiveBorder * modScale)) : 0,
      frameTextSize: Math.max(4, Math.round(effectiveTextSize * modScale)),
    };

    if (silActive) {
      const recordedSil = captureVectorSlotLayer(baseW, baseH, 'sil_', (slot) =>
        applySilhouetteFrame(slot, frameCfg, modulesCount, boxSize, dotStyle)
      );
      if (recordedSil) {
        const composed = recordedSil.composeWithInnerQr(baseInnerMarkup);
        if (composed.defsMarkup) defsList.push(composed.defsMarkup);
        baseInnerMarkup = composed.bodyMarkup;
        baseW = recordedSil.width;
        baseH = recordedSil.height;
      }
    } else if (hasLayoutFrame) {
      const recordedLayout = captureVectorSlotLayer(baseW, baseH, 'lf_', (slot) =>
        applyLayoutFrame(slot, frameCfg)
      );
      if (recordedLayout) {
        const composed = recordedLayout.composeWithInnerQr(baseInnerMarkup);
        if (composed.defsMarkup) defsList.push(composed.defsMarkup);
        baseInnerMarkup = composed.bodyMarkup;
        baseW = recordedLayout.width;
        baseH = recordedLayout.height;
      }
    }

    if (hasTextFrame) {
      const recordedText = captureVectorSlotLayer(baseW, baseH, 'tf_', (slot) =>
        applyTextFrame(slot, frameCfg)
      );
      if (recordedText) {
        const composed = recordedText.composeWithInnerQr(baseInnerMarkup);
        if (composed.defsMarkup) defsList.push(composed.defsMarkup);
        baseInnerMarkup = composed.bodyMarkup;
        baseW = recordedText.width;
        baseH = recordedText.height;
      }
    }
  }

  // Canvas effects (outer border, rounded corners clip, stacked vector drop shadow — zero <filter>)
  const rawCanvasRadius = Number(settings.canvas_radius ?? 0) || 0;
  const rawBorderWidth = Number(settings.canvas_border_width ?? 0) || 0;
  const rawBorderRadius = Number(settings.canvas_border_radius ?? 16) || 16;
  const scaledBorderWidth = rawBorderWidth > 0 ? Math.max(1, Math.round(rawBorderWidth * modScale)) : 0;
  const scaledCanvasRadius = rawCanvasRadius > 0 ? Math.max(1, Math.round(rawCanvasRadius * modScale)) : 0;
  const scaledBorderRadius = Math.max(0, Math.round(rawBorderRadius * modScale));
  const canvasBorderColor = settings.canvas_border_color || '#000000';
  let effectShadow =
    bgTransparent || (silActive && scaledBorderWidth <= 0)
      ? 'none'
      : (settings.effect_shadow || 'none').toLowerCase();
  const effectShadowColor = settings.effect_shadow_color || 'rgba(0,0,0,0.15)';
  const skipSilhouetteTransparentClip = silActive && scaledBorderWidth <= 0 && bgTransparent;

  const hasEffects =
    !skipSilhouetteTransparentClip &&
    !(scaledCanvasRadius <= 0 && scaledBorderWidth <= 0 && effectShadow === 'none');
  if (hasEffects) {
    const bWidth = Math.max(0, scaledBorderWidth);
    const innerW = baseW + bWidth * 2.0;
    const innerH = baseH + bWidth * 2.0;

    const activeRadius =
      settings.canvas_radius !== undefined && settings.canvas_radius !== null
        ? scaledCanvasRadius
        : scaledBorderRadius;

    let borderR = bWidth > 0 ? activeRadius : scaledCanvasRadius;
    // Keep border radius clamped for unframed QR codes to protect quiet zones
    if (!hasAnyFrame) {
      const maxSafeUnframedR = bWidth + Math.floor(quietZone * boxSize * 3.4142);
      borderR = Math.min(borderR, maxSafeUnframedR);
    }
    borderR = Math.max(0.0, Math.min(borderR, Math.min(innerW, innerH) * 0.5));
    const innerR = Math.max(0.0, borderR - bWidth);

    let clippedBase = baseInnerMarkup;
    if (bWidth > 0 && innerR > 0) {
      const cidIn = 'qr_canvas_inner_clip';
      const dIn = roundedRectD(0.0, 0.0, baseW, baseH, innerR, innerR, innerR, innerR);
      defsList.push(`<clipPath id="${cidIn}"><path d="${dIn}"/></clipPath>`);
      clippedBase = `<g clip-path="url(#${cidIn})">${baseInnerMarkup}</g>`;
    }

    const innerParts: string[] = [];
    if (bWidth > 0) {
      const bHex = escapeXml(sanitizeSvgColor(canvasBorderColor, '#000000'));
      const rxB = borderR > 0 ? ` rx="${fmt(borderR)}" ry="${fmt(borderR)}"` : '';
      innerParts.push(
        `<rect x="0" y="0" width="${fmt(innerW)}" height="${fmt(innerH)}"${rxB} fill="${bHex}"/>`
      );
      innerParts.push(`<g transform="translate(${fmt(bWidth)},${fmt(bWidth)})">${clippedBase}</g>`);
    } else {
      innerParts.push(clippedBase);
    }

    let innerMarkup = innerParts.join('');
    if (borderR > 0) {
      const cidOut = 'qr_canvas_outer_clip';
      const dOut = roundedRectD(0.0, 0.0, innerW, innerH, borderR, borderR, borderR, borderR);
      defsList.push(`<clipPath id="${cidOut}"><path d="${dOut}"/></clipPath>`);
      innerMarkup = `<g clip-path="url(#${cidOut})">${innerMarkup}</g>`;
    }

    if (effectShadow !== 'none') {
      const shadow = emitVectorShadowRings(
        innerW,
        innerH,
        borderR,
        effectShadow,
        effectShadowColor,
        baseW
      );
      baseInnerMarkup =
        shadow.elements.join('') +
        `<g transform="translate(${fmt(shadow.offX)},${fmt(shadow.offY)})">${innerMarkup}</g>`;
      baseW = shadow.fullW;
      baseH = shadow.fullH;
    } else {
      baseInnerMarkup = innerMarkup;
      baseW = innerW;
      baseH = innerH;
    }
  }

  const vbWStr = Math.abs(baseW - Math.round(baseW)) > 1e-4 ? fmt(baseW) : String(Math.round(baseW));
  const vbHStr = Math.abs(baseH - Math.round(baseH)) > 1e-4 ? fmt(baseH) : String(Math.round(baseH));

  const svgLines: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbWStr} ${vbHStr}" width="100%" height="100%" style="max-width: 100%; max-height: 100vh; height: auto;">`,
  ];
  if (defsList.length > 0) {
    svgLines.push('  <defs>');
    for (const d of defsList) {
      svgLines.push(`    ${d}`);
    }
    svgLines.push('  </defs>');
  }
  svgLines.push(`  ${baseInnerMarkup}`);
  svgLines.push('</svg>');

  const svgMarkup = svgLines.join('\n');
  const svgBytes = new TextEncoder().encode(svgMarkup);

  return {
    svgMarkup,
    svgBytes,
    widthVb: baseW,
    heightVb: baseH,
    modulesCount,
  };
}
