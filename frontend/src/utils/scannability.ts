import { type QRSettings } from "@/types/qr";
import {
  EC_MAX_BYTES_V40,
  EC_RECOVERY_PERCENT,
  estimateLogoCodewordImpact,
  isHalftoneActive,
  isLogoActive,
  normalizeECLevel,
} from "@/utils/errorCorrection";

function parseColorRgb(color: string): [number, number, number] {
  const s = String(color || "").trim();
  if (s.startsWith("rgb")) {
    const m = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (m) {
      return [
        Math.max(0, Math.min(255, Math.round(Number(m[1])))),
        Math.max(0, Math.min(255, Math.round(Number(m[2])))),
        Math.max(0, Math.min(255, Math.round(Number(m[3])))),
      ];
    }
  }
  let hex = s.replace("#", "");
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (hex.length === 8) {
    hex = hex.substring(0, 6);
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return [255, 255, 255];
  }
  return [
    parseInt(hex.substring(0, 2), 16),
    parseInt(hex.substring(2, 4), 16),
    parseInt(hex.substring(4, 6), 16),
  ];
}

function rgbToHex(rgb: [number, number, number]): string {
  return (
    "#" +
    rgb
      .map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixHex(c1: string, c2: string, t: number = 0.5): string {
  const [r1, g1, b1] = parseColorRgb(c1);
  const [r2, g2, b2] = parseColorRgb(c2);
  return rgbToHex([
    r1 + (r2 - r1) * t,
    g1 + (g2 - g1) * t,
    b1 + (b2 - b1) * t,
  ]);
}

/**
 * Convert a CSS hex/rgb color to relative luminance per WCAG 2.2.
 */
export function hexToLuminance(color: string): number {
  const [r8, g8, b8] = parseColorRgb(color);
  const r = r8 / 255;
  const g = g8 / 255;
  const b = b8 / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Calculate the WCAG 2.2 luminance contrast ratio between two colors (1..21).
 */
export function getContrastRatio(color1: string, color2: string): number {
  const lum1 = hexToLuminance(color1);
  const lum2 = hexToLuminance(color2);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

export interface ScannabilityIssueItem {
  key: string;
  params?: Record<string, string | number>;
  fallback: string;
}

export interface ScannabilityResult {
  score: number;
  label: "Excellent" | "Good" | "Fair" | "Poor";
  color: string;
  contrastRatio: number | null;
  isTransparentBg: boolean;
  isInvertedPolarity: boolean;
  issues: string[];
  issueItems: ScannabilityIssueItem[];
}

export function calculateScannability(settings: QRSettings): ScannabilityResult {
  let score = 100;
  const issueItems: ScannabilityIssueItem[] = [];
  const pushIssue = (key: string, fallback: string, params?: Record<string, string | number>) => {
    issueItems.push({ key, params, fallback });
  };

  const isTransparentBg = Boolean(settings.bg_transparent);
  const inverted = Boolean(settings.invert_colors);

  const rawBg = settings.bg_color || "#ffffff";
  const rawDots1 = settings.dots_color || "#000000";
  const hasGradient = Boolean(settings.gradient_type && settings.gradient_type !== "Solid Color");
  const rawDots2 = hasGradient && settings.dots_color_end ? settings.dots_color_end : rawDots1;

  const effBg = inverted ? rawDots1 : rawBg;
  const effDots1 = inverted ? rawBg : rawDots1;
  const effDots2 =
    hasGradient && settings.dots_color_end
      ? inverted && rawDots2.toLowerCase() === rawDots1.toLowerCase()
        ? effDots1
        : rawDots2
      : effDots1;
  const effDotsMid = hasGradient ? mixHex(effDots1, effDots2, 0.5) : effDots1;

  // Collect all active module/eye ink colors against effective canvas background
  const inkColors: string[] = [effDots1, effDotsMid, effDots2];
  const rawBgLum = hexToLuminance(effBg);
  const resolveEffectiveEye = (col: string | undefined, defaultCol: string) => {
    if (!col) return defaultCol;
    const lower = col.toLowerCase();
    if (inverted && lower === rawDots1.toLowerCase()) return effDots1;
    // Mirror qr_engine.py:286 auto-fallback when eye color is default black on a dark background with light dots
    if (lower === "#000000" && effDots1.toLowerCase() !== "#000000" && rawBgLum < 0.2) return effDots1;
    return col;
  };
  const globalEye = resolveEffectiveEye(settings.eye_color, effDots1);
  const globalBall = resolveEffectiveEye(settings.eyeball_color, globalEye);
  if (settings.link_eyes === false) {
    for (const c of ["tl", "tr", "bl"] as const) {
      inkColors.push(
        resolveEffectiveEye(settings[`eye_color_${c}` as keyof QRSettings] as string | undefined, globalEye),
        resolveEffectiveEye(settings[`eyeball_color_${c}` as keyof QRSettings] as string | undefined, globalBall)
      );
    }
  } else {
    inkColors.push(globalEye, globalBall);
  }

  let contrastRatio: number | null = null;
  let minContrast = 21;
  let isInvertedPolarity = false;

  if (isTransparentBg) {
    score -= 5;
    pushIssue(
      "studio.scannability.transparentBg",
      "Transparent background enabled. Ensure the QR code is placed on a high-contrast background to remain scannable."
    );
  } else {
    const bgLum = hexToLuminance(effBg);
    const ratios = inkColors.map((ink) => getContrastRatio(effBg, ink));
    minContrast = Math.min(...ratios);
    contrastRatio = Math.round(minContrast * 10) / 10;

    // Light-on-dark polarity check (even high 21:1 ratios can trip legacy/POS infrared & fixed-threshold scanners)
    const primaryFgLum = Math.max(hexToLuminance(effDots1), hexToLuminance(effDots2));
    isInvertedPolarity = primaryFgLum > bgLum + 0.05;
    if (isInvertedPolarity) {
      score -= 12;
      pushIssue(
        "studio.scannability.invertedPolarity",
        "Light-on-dark colors detected. Modern phones scan inverted codes, but older retail or POS scanners may fail."
      );
    }

    if (minContrast < 2.5) {
      score -= 40;
      pushIssue(
        "studio.scannability.contrastCritical",
        "Contrast is too low. Ensure dots are much darker (or lighter) than the background."
      );
    } else if (minContrast < 3.5) {
      score -= 20;
      pushIssue(
        "studio.scannability.contrastLow",
        "Contrast is a bit low. Some scanners might struggle."
      );
    } else if (minContrast < 4.5) {
      score -= 10;
      pushIssue(
        "studio.scannability.contrastBelowAA",
        `Contrast (${contrastRatio.toFixed(1)}:1) is below the WCAG 4.5:1 minimum. Darken modules or lighten the background for reliable scans.`,
        { ratio: contrastRatio.toFixed(1) }
      );
    }
  }

  // CTA badge contrast guard when a text frame is active
  if (settings.text_style && settings.text_style !== "none") {
    const frameBg = settings.frame_color || "#000000";
    const frameFg = settings.frame_text_color || "#ffffff";
    if (getContrastRatio(frameFg, frameBg) < 3.0) {
      score -= 5;
      pushIssue(
        "studio.scannability.frameTextLowContrast",
        "CTA frame text contrast is low against the frame color — adjust text or frame color for readability."
      );
    }
  }

  // 2. Dot Style Penalty
  const dotStyle = settings.dots_style || "square";
  const safeDots = ["square", "rounded", "circle", "classy"];
  const moderateDots = ["diamond", "hexagon", "octagon", "gapped"];
  const riskyDots = ["star", "heart", "plus", "vertical_bars", "horizontal_bars"];
  const dotName = dotStyle.replace(/_/g, " ");

  if (!safeDots.includes(dotStyle) && !moderateDots.includes(dotStyle) && !riskyDots.includes(dotStyle)) {
    score -= 20;
    pushIssue(
      "studio.scannability.dotExperimental",
      `The '${dotName}' dot style removes a lot of QR module mass, reducing readability.`,
      { style: dotName }
    );
  } else if (riskyDots.includes(dotStyle)) {
    score -= 10;
    pushIssue(
      "studio.scannability.dotRisky",
      `The '${dotName}' dot style can be harder for older scanners to read.`,
      { style: dotName }
    );
  } else if (moderateDots.includes(dotStyle)) {
    score -= 2;
  }

  // 3. Eye Frame and Eyeball Penalty
  const frameStyle = settings.eye_frame_style || "square";
  const ballStyle = settings.eyeball_style || "square";

  const safeEyes = [
    "square",
    "rounded",
    "octagon",
    "squircle",
    "leaf",
    "shield",
    "shield_opposite",
    "left_rounded",
    "droplet_br",
    "droplet_tr",
    "droplet_bl",
  ];
  if (!safeEyes.includes(frameStyle)) {
    score -= 10;
    pushIssue(
      "studio.scannability.complexEyeFrame",
      "Complex eye frames can confuse scanners looking for standard square alignment markers."
    );
  }
  if (!safeEyes.includes(ballStyle)) {
    score -= 10;
    pushIssue(
      "studio.scannability.complexEyeball",
      "Complex eyeballs can distort alignment anchors."
    );
  }

  // 4. Logo & Error Correction Check
  const hasLogo = isLogoActive(settings);
  const isHalftone = isHalftoneActive(settings);
  const errorCorrection = normalizeECLevel(settings.error_correction, "M");

  if (hasLogo || isHalftone) {
    if (errorCorrection === "L") {
      score -= 30;
      if (isHalftone) {
        pushIssue(
          "studio.scannability.halftoneEccLow",
          "Halftone art requires Error Correction 'Q' or 'H' for reliable decoding."
        );
      } else {
        pushIssue(
          "studio.scannability.logoEccLow",
          "Adding a logo requires higher Error Correction. Level 'L' is too weak."
        );
      }
    } else if (errorCorrection === "M") {
      score -= 15;
      if (isHalftone) {
        pushIssue(
          "studio.scannability.halftoneEccMed",
          "Halftone art works best with Error Correction 'Q' or 'H'."
        );
      } else {
        pushIssue(
          "studio.scannability.logoEccMed",
          "Adding a logo normally requires Error Correction 'Q' or 'H'."
        );
      }
    }

    if (hasLogo) {
      const impact = estimateLogoCodewordImpact(settings, 29);
      const maxRecovery = EC_RECOVERY_PERCENT[errorCorrection];
      if (impact.estimatedCodewordLossPercent > maxRecovery) {
        const severe = impact.estimatedCodewordLossPercent > maxRecovery + 8;
        score -= severe ? 20 : 12;
        pushIssue(
          "studio.scannability.logoExceedsEc",
          `Logo and clearance cover ~${impact.estimatedCodewordLossPercent}% of codeword recovery capacity (exceeds ${errorCorrection}'s ${maxRecovery}% limit). Reduce logo size or clearance.`,
          {
            cleared: impact.estimatedCodewordLossPercent,
            ec: errorCorrection,
            max: maxRecovery,
          }
        );
      }
    }
  }

  // 4b. Payload Capacity / EC Overflow Check
  const payloadBytes = new TextEncoder().encode(settings.contentData || "").length;
  if (payloadBytes > EC_MAX_BYTES_V40[errorCorrection] && payloadBytes <= EC_MAX_BYTES_V40.L) {
    pushIssue(
      "studio.scannability.ecSteppedDown",
      `Payload (${payloadBytes} bytes) exceeds Error Correction '${errorCorrection}' capacity (${EC_MAX_BYTES_V40[errorCorrection]} bytes) and automatically steps down to fit.`,
      {
        bytes: payloadBytes,
        ec: errorCorrection,
        max: EC_MAX_BYTES_V40[errorCorrection],
      }
    );
  }

  // 5. Halftone-specific safety checks
  if (isHalftone) {
    const coreRatio = settings.halftone_core_ratio ?? 0.38;
    if (coreRatio < 0.33) {
      score -= 10;
      pushIssue(
        "studio.scannability.halftoneCoreLow",
        "Halftone dot core size below 33% may reduce scan reliability on detailed photos."
      );
    }
    if (settings.halftone_protect_alignment === false) {
      score -= 12;
      pushIssue(
        "studio.scannability.halftoneNoAlignProtect",
        "Disabling alignment marker protection can slow camera focus on dense codes."
      );
    }
    if (settings.halftone_emblem_clarity === "clean_cutout" && (settings.error_correction || "H") === "M") {
      score -= 8;
      pushIssue(
        "studio.scannability.halftoneCutoutEcc",
        "Clean center cutout omits center data modules — use Error Correction H for maximum resilience."
      );
    }
    if (settings.halftone_bleed_quiet_zone !== false && (settings.quiet_zone ?? 4) < 3) {
      score -= 8;
      pushIssue(
        "studio.scannability.halftoneBleedMargin",
        "Quiet-zone artwork bleed works best with a quiet zone of at least 3 modules."
      );
    }
    if ((settings.halftone_mask_scale ?? 1.0) > 1.2 && (settings.error_correction || "H") !== "H") {
      score -= 8;
      pushIssue(
        "studio.scannability.halftoneLargeMask",
        "Oversized icon/monogram masks work best with Error Correction 'H' (30% recovery)."
      );
    }
  }

  // 6. Silhouette Camouflage scannability & contrast checks
  const hasSilhouette = Boolean(settings.silhouette_style && settings.silhouette_style !== "none");
  if (hasSilhouette) {
    const qz = settings.quiet_zone ?? 4;
    if (qz < 3) {
      score -= 10;
      pushIssue(
        "studio.scannability.silQuietZone",
        "Silhouette camouflage works best with a quiet zone of at least 3 modules to isolate outer dots."
      );
    }
    const silDensity = settings.silhouette_density ?? 0.48;
    if (silDensity > 0.62 && qz < 4) {
      score -= 8;
      pushIssue(
        "studio.scannability.silHighDensity",
        "High silhouette dot density (>62%) with a tight quiet zone can crowd quiet-zone margins."
      );
    }
    if (normalizeECLevel(settings.error_correction, "M") === "L") {
      score -= 12;
      pushIssue(
        "studio.scannability.silEccLow",
        "Silhouette camouflage works best with Error Correction M, Q, or H to guard outer finder margins."
      );
    }
    if (settings.silhouette_color_mode === "custom" || settings.silhouette_color_mode === "match_frame") {
      const silHex =
        settings.silhouette_color_mode === "match_frame"
          ? settings.frame_color || "#18181b"
          : settings.silhouette_color || "#2563eb";
      if (!isTransparentBg && getContrastRatio(silHex, effBg) < 2.2) {
        score -= 10;
        pushIssue(
          "studio.scannability.silLowContrast",
          "Custom silhouette color has low contrast against the background and may appear faint."
        );
      }
    }
  }

  // 7. Kinetic GIF & Risograph contrast guard
  if (settings.animation_style && settings.animation_style !== "none" && !isTransparentBg && minContrast < 4.5) {
    score -= 10;
    pushIssue(
      "studio.scannability.animatedLowContrast",
      "Animated QR styles decode fastest when contrast exceeds 4.5:1."
    );
  }

  // 8. ISO 18004 Quiet Zone margin guard
  const qz = settings.quiet_zone ?? 4;
  const hasMarginIssue = issueItems.some(
    (item) => item.key === "studio.scannability.halftoneBleedMargin" || item.key === "studio.scannability.silQuietZone" || item.key === "studio.scannability.silHighDensity"
  );
  if (!hasMarginIssue) {
    if (qz < 2) {
      score -= 20;
      pushIssue(
        "studio.scannability.quietZoneCritical",
        "Quiet zone below 2 modules severely risks scanner detection failures (4+ recommended)."
      );
    } else if (qz < 4) {
      score -= 8;
      pushIssue(
        "studio.scannability.quietZoneTight",
        "Quiet zone below 4 modules is tighter than the ISO standard (4+ recommended)."
      );
    }
  }

  score = Math.max(0, Math.min(100, score));

  let label: ScannabilityResult["label"] = "Poor";
  let color = "text-error";

  if (score >= 90) {
    label = "Excellent";
    color = "text-emerald-500";
  } else if (score >= 70) {
    label = "Good";
    color = "text-yellow-500";
  } else if (score >= 50) {
    label = "Fair";
    color = "text-orange-500";
  }

  return {
    score,
    label,
    color,
    contrastRatio,
    isTransparentBg,
    isInvertedPolarity,
    issues: issueItems.map((i) => i.fallback),
    issueItems,
  };
}
