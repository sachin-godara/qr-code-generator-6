/**
 * configBuilder.ts — Pure config/mapping helpers with zero React/DOM imports.
 *
 * This file is intentionally kept free of React components, DOM services,
 * and SvgIcons.tsx so that it can be safely imported by Web Workers
 * (WorkerGlobalScope has no `window`).
 */
import type { QRSettings } from '@/types/qr';
import type { CanvasQRConfig } from './types';

export const GRADIENT_MAP: Record<string, CanvasQRConfig['gradientType']> = {
  'Solid Color': 'solid',
  'Vertical Gradient': 'linear-v',
  'Horizontal Gradient': 'linear-h',
  'Radial Gradient': 'radial',
  'Diagonal (TL to BR)': 'diagonal-tl-br',
  'Diagonal (TR to BL)': 'diagonal-tr-bl',
};

export const CARD_SHAPE_MAP: Record<string, CanvasQRConfig['logoCardShape']> = {
  'None': 'none',
  'Circle': 'circle',
  'Rounded Square': 'rounded',
};

export function invertHex(hex: string): string {
  if (!hex || !hex.startsWith('#')) return hex;
  const clean = hex.slice(1);
  if (clean.length === 3) {
    const r = 255 - parseInt(clean[0] + clean[0], 16);
    const g = 255 - parseInt(clean[1] + clean[1], 16);
    const b = 255 - parseInt(clean[2] + clean[2], 16);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  } else if (clean.length === 6) {
    const r = 255 - parseInt(clean.substring(0, 2), 16);
    const g = 255 - parseInt(clean.substring(2, 4), 16);
    const b = 255 - parseInt(clean.substring(4, 6), 16);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  return hex;
}

export function buildCanvasQRConfig(
  settings: QRSettings,
  overrides?: Partial<CanvasQRConfig>
): CanvasQRConfig {
  const grad = GRADIENT_MAP[settings.gradient_type] || 'solid';
  const cardShape = CARD_SHAPE_MAP[settings.logo_card_shape] || 'none';

  let dotsColor = settings.dots_color || '#000000';
  let bgColor = settings.bg_color || '#ffffff';
  let dotsColorEnd = settings.dots_color_end || dotsColor;
  let eyeColor = settings.eye_color || dotsColor;
  let eyeballColor = settings.eyeball_color || eyeColor;

  let eyeColorTL = settings.eye_color_tl;
  let eyeColorTR = settings.eye_color_tr;
  let eyeColorBL = settings.eye_color_bl;
  let eyeballColorTL = settings.eyeball_style_tl ? (settings.eyeball_color_tl || eyeColorTL) : settings.eyeball_color_tl;
  let eyeballColorTR = settings.eyeball_style_tr ? (settings.eyeball_color_tr || eyeColorTR) : settings.eyeball_color_tr;
  let eyeballColorBL = settings.eyeball_style_bl ? (settings.eyeball_color_bl || eyeColorBL) : settings.eyeball_color_bl;

  if (settings.invert_colors) {
    const origDots = dotsColor;
    dotsColor = bgColor;
    bgColor = origDots;

    if (!settings.eye_color || settings.eye_color.toLowerCase() === origDots.toLowerCase()) {
      eyeColor = dotsColor;
    } else {
      eyeColor = invertHex(settings.eye_color);
    }

    if (!settings.eyeball_color || settings.eyeball_color.toLowerCase() === origDots.toLowerCase() || (settings.eye_color && settings.eyeball_color.toLowerCase() === settings.eye_color.toLowerCase())) {
      eyeballColor = eyeColor;
    } else {
      eyeballColor = invertHex(settings.eyeball_color);
    }

    dotsColorEnd = invertHex(dotsColorEnd);

    const invertCorner = (c?: string) => {
      if (!c) return undefined;
      return c.toLowerCase() === origDots.toLowerCase() ? dotsColor : invertHex(c);
    };

    eyeColorTL = invertCorner(eyeColorTL);
    eyeColorTR = invertCorner(eyeColorTR);
    eyeColorBL = invertCorner(eyeColorBL);
    eyeballColorTL = invertCorner(eyeballColorTL);
    eyeballColorTR = invertCorner(eyeballColorTR);
    eyeballColorBL = invertCorner(eyeballColorBL);
  }

  return {
    data: settings.contentData || 'https://example.com',
    errorCorrection: (settings.error_correction as any) || 'M',
    quietZone: settings.quiet_zone ?? 4,
    boxSize: settings.box_size ?? 10,

    // Dots
    dotStyle: settings.dots_style || 'square',
    dotsColor,
    dotsColorEnd,
    gradientType: grad,

    // Background
    bgColor,
    bgTransparent: settings.bg_transparent ?? false,
    bgImage: null,
    bgImageOpacity: settings.bg_image_opacity ?? 100,
    bgBlendMode: settings.bg_blend_mode || 'normal',
    invertColors: settings.invert_colors ?? false,

    // Halftone QR Art Engine
    halftoneMode: settings.halftone_mode || 'none',
    halftonePreset: settings.halftone_preset || 'none',
    halftoneMaskType: settings.halftone_mask_type || 'preset',
    halftoneLogoName: settings.halftone_logo_name || '',
    halftoneMonogramText: settings.halftone_monogram_text || '',
    halftoneMonogramFont: settings.halftone_monogram_font || 'Outfit (Modern)',
    halftoneMaskStyle: settings.halftone_mask_style || 'soft_card',
    halftoneMaskColorMode: settings.halftone_mask_color_mode || 'brand',
    halftoneMaskColor: settings.halftone_mask_color || '#6366f1',
    halftoneMaskImage: null,
    halftoneCoreRatio: settings.halftone_core_ratio ?? 0.38,
    halftonePipShape: settings.halftone_pip_shape || 'circle',
    halftoneAdaptive: settings.halftone_adaptive ?? true,
    halftoneProtectAlignment: settings.halftone_protect_alignment ?? true,
    halftoneMinVersion: settings.halftone_min_version ?? 0,
    halftoneMosaicGap: settings.halftone_mosaic_gap ?? 0.06,
    halftoneEmblemClarity: settings.halftone_emblem_clarity || 'textured',
    halftoneBleedQuietZone: settings.halftone_bleed_quiet_zone ?? true,
    halftoneArtBlur: settings.halftone_art_blur ?? 0,
    halftoneArtContrast: settings.halftone_art_contrast ?? 100,
    halftoneVignette: settings.halftone_vignette ?? 0,
    halftoneMaskScale: settings.halftone_mask_scale ?? 1.0,

    // Eyes
    linkEyes: settings.link_eyes ?? true,
    autoAlignEyes: settings.auto_align_eyes ?? true,
    eyeFrameStyle: settings.eye_frame_style || 'square',
    eyeColor,
    eyeballStyle: settings.eyeball_style || 'square',
    eyeballColor,

    eyeFrameStyleTL: settings.eye_frame_style_tl,
    eyeFrameStyleTR: settings.eye_frame_style_tr,
    eyeFrameStyleBL: settings.eye_frame_style_bl,
    eyeColorTL,
    eyeColorTR,
    eyeColorBL,
    eyeballStyleTL: settings.eyeball_style_tl,
    eyeballStyleTR: settings.eyeball_style_tr,
    eyeballStyleBL: settings.eyeball_style_bl,
    eyeballColorTL,
    eyeballColorTR,
    eyeballColorBL,

    // Logo
    logoSizeRatio: settings.logo_size_ratio || 0.18,
    logoClearSize: settings.logo_clear_size ?? 0.5,
    logoCardShape: cardShape,
    logoCardPadding: settings.logo_card_padding ?? 10,
    logoBgColor: settings.logo_bg_color || '#ffffff',
    removeLogoBg: Boolean(settings.remove_logo_bg && settings.logo_image),
    logoBgTolerance: settings.logo_bg_tolerance ?? 30,

    // Canvas effects
    canvasRadius: settings.canvas_radius || 0,
    outerBorderWidth: settings.canvas_border_width || 0,
    outerBorderColor: settings.canvas_border_color || '#000000',
    shadowEffect: (settings.effect_shadow as any) || 'none',
    shadowColor: settings.effect_shadow_color || 'rgba(0, 0, 0, 0.2)',
    effectRisograph: settings.effect_risograph ?? false,

    // Animation (Option D — Kinetic / GIF)
    animationStyle: settings.animation_style || 'none',
    animationSpeed: settings.animation_speed || 'normal',

    // Layout frames
    frameStyle: settings.frame_style || 'none',
    frameColor: settings.frame_color || '#18181b',
    framePadding: settings.frame_padding ?? 32,
    frameRadius: settings.frame_radius ?? 24,
    frameBorder: settings.frame_border ?? 4,

    // Silhouette Camouflage (Shape-Morph)
    silhouetteStyle: settings.silhouette_style || 'none',
    silhouetteColorMode: settings.silhouette_color_mode || 'match_dots',
    silhouetteColor: settings.invert_colors && settings.silhouette_color
      ? invertHex(settings.silhouette_color)
      : (settings.silhouette_color || '#2563eb'),
    silhouetteOutline: settings.silhouette_outline ?? true,
    silhouetteDensity: settings.silhouette_density ?? 0.48,
    silhouetteSurface: settings.silhouette_surface || 'clean',
    silhouetteFauxScale: settings.silhouette_faux_scale || 'auto',
    silhouetteOutlineWeight: settings.silhouette_outline_weight || 'medium',

    // Text frames
    textStyle: settings.text_style || 'none',
    frameText: settings.frame_text || 'SCAN ME',
    frameSublabel: settings.frame_sublabel || '',
    frameTextColor: settings.frame_text_color || '#ffffff',
    frameTextSize: settings.frame_text_size || 40,
    fontName: settings.font_name || (settings as any).frame_font || 'Outfit (Modern)',

    // Resolution & Stretching
    noStretching: overrides?.noStretching ?? (settings as any).no_stretching ?? (settings as any).noStretching ?? false,

    ...overrides
  };
}
