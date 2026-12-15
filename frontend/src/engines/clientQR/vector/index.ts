import type { QRSettings } from '@/types/qr';
import { isSvgDataUrl } from './svgSanitizer';

export * from './svgGeometry';
export * from './svgDots';
export * from './svgEyes';
export * from './svgSanitizer';
export * from './svgCanvasRecorder';
export * from './svgMosaic';
export * from './svgBuilder';
export * from './svgToPdf';

/**
 * Returns true when `settings` can be rendered as a 100% pure mathematical vector SVG
 * directly on the client (Phase 2 unframed core + Phase 3 layout/text frames, silhouettes,
 * and mosaic/glass-mosaic halftones). Mirrors `isVectorEligible(settings)` without DOM/React imports.
 */
export function canBuildClientPureVectorSvg(settings: QRSettings): boolean {
  if (settings.bg_image) return false;
  if (settings.effect_risograph) return false;
  if ((settings as any).effect_glow && (settings as any).effect_glow !== 'none') return false;

  const rawLogo = settings.logo_image || (settings as any).custom_logo;
  if (rawLogo && !isSvgDataUrl(rawLogo)) {
    return false;
  }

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

  if (effHtMode !== 'none' || hasMaskArt) {
    const silStyle = (settings.silhouette_style || 'none').toLowerCase();
    return (
      (effHtMode === 'mosaic' || effHtMode === 'glass_mosaic') &&
      hasMaskArt &&
      htMaskType !== 'upload' &&
      silStyle === 'none' &&
      (settings.frame_style || 'none') === 'none' &&
      (settings.text_style || 'none') === 'none' &&
      (!settings.preset_logo || settings.preset_logo === 'None') &&
      !rawLogo &&
      (settings.effect_shadow || 'none') === 'none' &&
      (settings.canvas_border_width || 0) === 0 &&
      (settings.link_eyes ?? true) &&
      (settings.eye_frame_style === 'square' || settings.eye_frame_style === 'rounded') &&
      (settings.eyeball_style === 'square' || settings.eyeball_style === 'rounded' || settings.eyeball_style === 'circle')
    );
  }

  return true;
}
