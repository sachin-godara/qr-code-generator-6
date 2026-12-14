import {
  DOT_STYLES,
  EYE_FRAME_STYLES,
  EYEBALL_STYLES,
  FRAME_STYLES,
  TEXT_STYLES,
  SILHOUETTE_STYLES,
} from './options';
import { PRESET_TEMPLATES } from './templates';
import { PRESET_LOGO_BRAND_COLORS } from './presetLogoSvgs';
import { QR_CONTENT_TYPE_IDS } from './contentTypes';

/**
 * Single source of truth for studio catalog metrics displayed in UI copy,
 * landing sections, and SEO structured data.
 */
export const STUDIO_METRICS = {
  dotCount: DOT_STYLES.length,
  eyeFrameCount: EYE_FRAME_STYLES.length,
  eyeballCount: EYEBALL_STYLES.length,
  frameCount: FRAME_STYLES.filter((s) => s !== 'none').length,
  textStyleCount: TEXT_STYLES.filter((s) => s !== 'none').length,
  silhouetteCount: SILHOUETTE_STYLES.filter((s) => s !== 'none').length,
  totalFramesCount:
    FRAME_STYLES.filter((s) => s !== 'none').length +
    TEXT_STYLES.filter((s) => s !== 'none').length,
  templateCount: PRESET_TEMPLATES.length,
  logoCount: Object.keys(PRESET_LOGO_BRAND_COLORS).length,
  maxPngPx: 8192,
  contentTypeCount: QR_CONTENT_TYPE_IDS.length,
} as const;

/**
 * Replaces {metricKey} placeholders inside arbitrary strings (e.g. SEO JSON entries).
 */
export function interpolateStudioMetrics(text: string): string {
  if (!text) return text;
  let result = text;
  for (const [key, val] of Object.entries(STUDIO_METRICS)) {
    result = result.replace(new RegExp(`\\{${key}\\}`, 'g'), String(val));
  }
  return result;
}
