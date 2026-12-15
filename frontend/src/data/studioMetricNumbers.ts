/**
 * Lightweight (< 300B), dependency-free mirror of STUDIO_METRICS for client bundles
 * (avoids pulling template/logo catalogs into unrelated React islands such as Scanner).
 * Verified against live catalog arrays by `audit_seo.mjs` and Vitest.
 */
export const STUDIO_METRIC_NUMBERS = {
  dotCount: 49,
  eyeFrameCount: 63,
  eyeballCount: 52,
  frameCount: 32,
  textStyleCount: 145,
  silhouetteCount: 24,
  totalFramesCount: 177,
  templateCount: 175,
  logoCount: 70,
  maxPngPx: 8192,
  contentTypeCount: 20,
} as const;
