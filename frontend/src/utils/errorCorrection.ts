import type { QRSettings } from "@/types/qr";

export type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export const EC_ORDER: readonly ErrorCorrectionLevel[] = ["H", "Q", "M", "L"];

export const EC_RECOVERY_PERCENT: Record<ErrorCorrectionLevel, number> = {
  L: 7,
  M: 15,
  Q: 25,
  H: 30,
};

/** Official ISO/IEC 18004 byte-mode capacity at Version 40 (177×177). */
export const EC_MAX_BYTES_V40: Record<ErrorCorrectionLevel, number> = {
  L: 2953,
  M: 2331,
  Q: 1663,
  H: 1273,
};

export function normalizeECLevel(
  level: string | undefined | null,
  fallback: ErrorCorrectionLevel = "M"
): ErrorCorrectionLevel {
  const upper = String(level || "").toUpperCase();
  if (upper === "L" || upper === "M" || upper === "Q" || upper === "H") {
    return upper;
  }
  return fallback;
}

export function isLogoActive(settings: Partial<QRSettings>): boolean {
  return Boolean(
    (settings.preset_logo && settings.preset_logo !== "None") ||
      settings.logo_image
  );
}

export function isHalftoneActive(settings: Partial<QRSettings>): boolean {
  const htMode = (settings.halftone_mode || "none").toLowerCase();
  const htPreset = (settings.halftone_preset || "none").toLowerCase();
  const htMaskType = (settings.halftone_mask_type || "preset").toLowerCase();
  const hasLogoMask =
    htMaskType === "logo" &&
    Boolean(settings.halftone_logo_name?.trim()) &&
    settings.halftone_logo_name !== "None";
  const hasMonogramMask =
    htMaskType === "monogram" && Boolean(settings.halftone_monogram_text?.trim());
  return htMode !== "none" || htPreset !== "none" || hasLogoMask || hasMonogramMask;
}

export function isSilhouetteActive(settings: Partial<QRSettings>): boolean {
  return Boolean(settings.silhouette_style && settings.silhouette_style !== "none");
}

export interface ECRecommendation {
  recommended: ErrorCorrectionLevel;
  minSafe: ErrorCorrectionLevel;
  reason: "standard" | "logo" | "halftone" | "silhouette";
}

export function getRecommendedErrorCorrection(
  settings: Partial<QRSettings>
): ECRecommendation {
  if (isHalftoneActive(settings)) {
    const needsMax =
      settings.halftone_emblem_clarity === "clean_cutout" ||
      (settings.halftone_mask_scale ?? 1.0) > 1.2 ||
      Boolean(settings.bg_image);
    return {
      recommended: "H",
      minSafe: needsMax ? "H" : "Q",
      reason: "halftone",
    };
  }
  if (isLogoActive(settings)) {
    const impact = estimateLogoCodewordImpact(settings, 29);
    return {
      recommended: "H",
      minSafe: impact.estimatedCodewordLossPercent > 24 ? "H" : "Q",
      reason: "logo",
    };
  }
  if (isSilhouetteActive(settings)) {
    return {
      recommended: "M",
      minSafe: "M",
      reason: "silhouette",
    };
  }
  return {
    recommended: "M",
    minSafe: "L",
    reason: "standard",
  };
}

export interface LogoImpactEstimate {
  clearedModules: number;
  dataModules: number;
  clearedAreaPercent: number;
  /** Conservative codeword damage estimate accounting for 8-module codeword clustering. */
  estimatedCodewordLossPercent: number;
}

/**
 * Estimates the fraction of non-finder data/EC modules cleared by the center logo
 * and conservatively adjusts for Reed-Solomon 8-bit codeword clustering.
 */
export function estimateLogoCodewordImpact(
  settings: Partial<QRSettings>,
  modulesCount: number = 29
): LogoImpactEstimate {
  const n = Math.max(21, modulesCount);
  const totalDataApprox = Math.max(120, n * n - 192 - 2 * Math.max(0, n - 16) - 31);
  if (!isLogoActive(settings)) {
    return {
      clearedModules: 0,
      dataModules: totalDataApprox,
      clearedAreaPercent: 0,
      estimatedCodewordLossPercent: 0,
    };
  }

  const clearMargin = settings.logo_clear_size ?? 0.5;
  if (clearMargin < 0) {
    // Overlap mode (-1) does not blank center modules explicitly, though the logo graphic still occludes them
    const qz = settings.quiet_zone ?? 4;
    const ratio = settings.logo_size_ratio ?? 0.18;
    const r = ((n + 2 * qz) * ratio) / 2;
    const area = Math.min(totalDataApprox, Math.PI * r * r);
    const pct = Math.round((area / totalDataApprox) * 100);
    return {
      clearedModules: Math.round(area),
      dataModules: totalDataApprox,
      clearedAreaPercent: pct,
      estimatedCodewordLossPercent: Math.min(100, Math.round(pct * 1.45)),
    };
  }

  const qz = settings.quiet_zone ?? 4;
  const ratio = settings.logo_size_ratio ?? 0.18;
  const logoModuleWidth = (n + 2 * qz) * ratio;
  const clearRadius = logoModuleWidth / 2 + clearMargin;
  const rSq = clearRadius * clearRadius;
  const center = (n - 1) / 2;

  let cleared = 0;
  for (let y = 0; y < n; y++) {
    const dy = y - center;
    for (let x = 0; x < n; x++) {
      if (x < 8 && y < 8) continue;
      if (x > n - 9 && y < 8) continue;
      if (x < 8 && y > n - 9) continue;
      const dx = x - center;
      if (dx * dx + dy * dy < rSq) {
        cleared++;
      }
    }
  }

  const areaPct = Math.round((cleared / totalDataApprox) * 100);
  // A localized circle partially intersects boundary codewords; 1.6x models codeword-level loss
  const codewordLoss = Math.min(100, Math.round(areaPct * 1.6));
  return {
    clearedModules: cleared,
    dataModules: totalDataApprox,
    clearedAreaPercent: areaPct,
    estimatedCodewordLossPercent: codewordLoss,
  };
}
