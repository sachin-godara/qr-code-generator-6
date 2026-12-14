import { type QRSettings } from "@/types/qr";
import { getReactLogoPngDataUrl, PRESET_LOGO_BRAND_COLORS } from "@/components/previews/SvgIcons";

export const API_BASE = import.meta.env.DEV ? "http://localhost:8000" : "https://qr-code-generator-6-shry.onrender.com";


export interface BatchItem {
  data: string;
  filename?: string;
}

export interface ResolveLogoOptions {
  preserveVectorLogo?: boolean;
}

/** Return true when settings export as 100% pure mathematical vector SVG & PDF (zero raster fallback). */
export function isVectorEligible(settings: QRSettings): boolean {
  if (settings.bg_image) return false;
  if (settings.effect_risograph) return false;
  if ((settings as any).effect_glow && (settings as any).effect_glow !== "none") return false;

  // Uploaded raster bitmaps (PNG/JPG/WebP) fall back to >= 2048px hybrid raster; uploaded SVGs stay vector
  const rawLogo = settings.logo_image || (settings as any).custom_logo;
  if (rawLogo && typeof rawLogo === "string" && !rawLogo.trim().toLowerCase().startsWith("data:image/svg+xml")) {
    return false;
  }

  const htMode = (settings.halftone_mode || "none").toLowerCase();
  const htPreset = (settings.halftone_preset || "none").toLowerCase();
  const htMaskType = (settings.halftone_mask_type || "preset").toLowerCase();
  const htLogoName = (settings.halftone_logo_name || "").trim();
  const htMonogramText = (settings.halftone_monogram_text || "").trim();
  const hasMaskArt =
    htPreset !== "none" ||
    (htMaskType === "logo" && Boolean(htLogoName) && htLogoName.toLowerCase() !== "none") ||
    (htMaskType === "monogram" && Boolean(htMonogramText));
  const effHtMode = htMode === "none" && (htPreset !== "none" || hasMaskArt) ? "smooth" : htMode;

  if (effHtMode !== "none" || hasMaskArt) {
    const silStyle = (settings.silhouette_style || "none").toLowerCase();
    return (
      (effHtMode === "mosaic" || effHtMode === "glass_mosaic") &&
      hasMaskArt &&
      htMaskType !== "upload" &&
      silStyle === "none" &&
      (settings.frame_style || "none") === "none" &&
      (settings.text_style || "none") === "none" &&
      (!settings.preset_logo || settings.preset_logo === "None") &&
      !rawLogo &&
      (settings.effect_shadow || "none") === "none" &&
      (settings.canvas_border_width || 0) === 0 &&
      (settings.link_eyes ?? true) &&
      (settings.eye_frame_style === "square" || settings.eye_frame_style === "rounded") &&
      (settings.eyeball_style === "square" || settings.eyeball_style === "rounded" || settings.eyeball_style === "circle")
    );
  }

  return true;
}

/** Resolves preset logo to base64 PNG + brand color (or preserves raw vector SVG IDs/uploads when requested) */
export async function resolveLogoPayload(settings: QRSettings, options?: ResolveLogoOptions) {
  const { contentData, ...rest } = settings;
  let finalLogo = rest.logo_image;
  const isPresetLogo = !finalLogo && rest.preset_logo && rest.preset_logo !== "None";
  const preserveVector = Boolean(options?.preserveVectorLogo);

  if (isPresetLogo && !preserveVector) {
    finalLogo = await getReactLogoPngDataUrl(
      rest.preset_logo,
      rest.logo_color_mode || "default",
      rest.logo_custom_color || "#000000",
      rest.dots_color || "#000000",
      rest.logo_icon_style || "badge",
      rest.logo_card_shape || "Rounded Square"
    );
  }

  const color = rest.logo_color_mode === "custom"
    ? (rest.logo_custom_color?.startsWith("#") ? rest.logo_custom_color : "#000000")
    : (PRESET_LOGO_BRAND_COLORS[rest.preset_logo as keyof typeof PRESET_LOGO_BRAND_COLORS] || (rest.dots_color?.startsWith("#") ? rest.dots_color : "#000000"));

  return {
    ...rest,
    data: contentData || "Your text here...",
    logo_image: finalLogo,
    preset_logo: (isPresetLogo && !preserveVector) ? "None" : rest.preset_logo,
    logo_card_shape: rest.logo_card_shape,
    preset_logo_color: color,
  };
}

/** Converts a Blob to a base64 Data URL safely in both Browser and Node/test environments */
export async function blobToDataUrl(blob: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
  const arrayBuffer = await blob.arrayBuffer();
  const base64 = typeof Buffer !== 'undefined'
    ? Buffer.from(arrayBuffer).toString('base64')
    : btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
  return `data:${blob.type || 'image/png'};base64,${base64}`;
}

/** Revoke a previously created preview blob URL (no-op for data URLs) */
export function revokePreviewUrl(url: string | undefined) {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

/** Fetch QR code preview image with optional AbortSignal */
export async function fetchQRPreview(settings: QRSettings, signal?: AbortSignal) {
  const payload = await resolveLogoPayload(settings);
  const finalPayload = { ...payload, box_size: payload.box_size ?? 10 };

  // Combine caller signal with timeout if available
  let fetchSignal: AbortSignal | undefined = signal;
  if (!fetchSignal && typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal) {
    fetchSignal = AbortSignal.timeout(15000);
  }

  const response = await fetch(`${API_BASE}/api/generator/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(finalPayload),
    signal: fetchSignal,
  });

  if (!response.ok) {
    throw new Error("Failed to generate QR code");
  }

  const blob = await response.blob();
  const url = await blobToDataUrl(blob);

  return {
    url,
    previewSize: blob.size
  };
}

/** Download as PNG/SVG/PDF with custom size */
export async function downloadQR(settings: QRSettings, format: string, size: number, noStretching: boolean) {
  const isVecFmt = format === "SVG" || format === "PDF";
  const vectorEligible = isVectorEligible(settings);
  const payload = await resolveLogoPayload(settings, { preserveVectorLogo: isVecFmt });
  const targetSize = isVecFmt
    ? (vectorEligible ? (size > 0 ? size : null) : Math.max(2048, size || 2048))
    : (size > 0 ? size : null);
  const finalPayload = { 
    ...payload, 
    box_size: payload.box_size ?? 10, 
    target_size: targetSize, 
    no_stretching: noStretching 
  };

  let endpoint = `${API_BASE}/api/generator/generate`;
  let ext = "png";
  
  if (format === "SVG") {
    endpoint = `${API_BASE}/api/generator/generate/svg`;
    ext = "svg";
  } else if (format === "PDF") {
    endpoint = `${API_BASE}/api/generator/generate/pdf`;
    ext = "pdf";
  } else if (format === "GIF") {
    endpoint = `${API_BASE}/api/generator/generate/gif`;
    ext = "gif";
    finalPayload.target_size = Math.min(1024, Math.max(320, size || 560));
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(finalPayload),
    signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined,
  });

  if (!response.ok) throw new Error(`Failed to generate ${format}`);
  
  const blob = await response.blob();
  return { blob, ext };
}

/** Copy QR to clipboard */
export async function copyQRToClipboard(settings: QRSettings, size: number, noStretching: boolean) {
  const payload = await resolveLogoPayload(settings);
  const finalPayload = { 
    ...payload, 
    box_size: payload.box_size ?? 10, 
    target_size: size > 0 ? size : null, 
    no_stretching: noStretching 
  };

  const response = await fetch(`${API_BASE}/api/generator/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(finalPayload),
  });

  if (!response.ok) throw new Error("Failed to generate PNG for clipboard");
  const blob = await response.blob();
  
  await navigator.clipboard.write([
    new ClipboardItem({
      [blob.type]: blob
    })
  ]);
  
  return blob;
}

/** Generate batch ZIP */
export async function generateBatch(settings: QRSettings, items: BatchItem[], format: string, size: number) {
  const fmtUpper = format.toUpperCase();
  const payloadSettings = await resolveLogoPayload(settings, { preserveVectorLogo: fmtUpper === "SVG" || fmtUpper === "PDF" });

  const payload = {
    items: items,
    settings: payloadSettings,
    format: format.toLowerCase(),
    target_size: size
  };

  const response = await fetch(`${API_BASE}/api/generator/generate/batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error("Batch generation failed: " + errorText);
  }
  
  return await response.blob();
}

export interface ScanMatchItem {
  rawValue: string;
  format: string;
  page?: number;
}

export interface ResolvedUrlResponse {
  finalUrl: string;
  hops: string[];
  hopCount: number;
}

/** Fallback Deep Scan via Backend (multi-code & format-aware) */
export async function scanQRImageDetailedBackend(file: File): Promise<ScanMatchItem[]> {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await fetch(`${API_BASE}/api/generator/scan`, {
      method: "POST",
      body: formData,
      signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined,
    });

    if (!response.ok) {
      let errMessage = "Backend scan failed.";
      if (response.status === 413) {
        errMessage = "File size exceeds server limit (max 10MB).";
      } else {
        try {
          const data = await response.json();
          if (data.detail) errMessage = data.detail;
        } catch {
          // Ignore
        }
      }
      throw new Error(errMessage);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error("Backend could not find a valid QR code");
    }

    if (Array.isArray(data.results) && data.results.length > 0) {
      const normalized = data.results
        .filter((r: any) => r && typeof r.text === "string" && r.text.length > 0)
        .map((r: any) => ({
          rawValue: r.text as string,
          format: typeof r.format === "string" ? r.format : "QR_CODE",
          page: typeof r.page === "number" ? r.page : undefined,
        }));
      if (normalized.length > 0) {
        return normalized;
      }
    }

    if (typeof data.text === "string" && data.text.length > 0) {
      return [{ rawValue: data.text, format: typeof data.format === "string" ? data.format : "QR_CODE" }];
    }

    throw new Error("Backend could not find a valid QR code");
  } catch (err: any) {
    if (err?.name === "TimeoutError") {
      throw new Error("Scan request timed out after 15s. Please try a clearer screenshot.");
    }
    throw err;
  }
}

/** Fallback Deep Scan via Backend (backward-compatible single string wrapper) */
export async function scanQRImageBackend(file: File): Promise<string> {
  const matches = await scanQRImageDetailedBackend(file);
  return matches[0].rawValue;
}

/** Explicit opt-in URL shortener / redirect destination checker */
export async function resolveShortUrlBackend(url: string): Promise<ResolvedUrlResponse> {
  const response = await fetch(`${API_BASE}/api/generator/resolve-url`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
    signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined,
  });

  if (!response.ok) {
    let message = "Could not inspect destination URL.";
    try {
      const errData = await response.json();
      if (errData?.detail) message = errData.detail;
    } catch {
      // Ignore
    }
    throw new Error(message);
  }

  const data = await response.json();
  if (!data?.success || !data?.final_url) {
    throw new Error("Could not resolve destination URL.");
  }

  return {
    finalUrl: data.final_url,
    hops: Array.isArray(data.hops) ? data.hops : [],
    hopCount: typeof data.hop_count === "number" ? data.hop_count : 0,
  };
}

export interface HalftoneVerifyResponse {
  decoded: boolean;
  recommended_core_ratio: number;
  contrast_ok: boolean;
  warnings: string[];
}

/** Verifies Halftone QR scannability on backend WeChat/PyZbar stack and recommends safe dot core size */
export async function verifyHalftoneScannability(settings: QRSettings): Promise<HalftoneVerifyResponse> {
  const payload = await resolveLogoPayload(settings);
  const response = await fetch(`${API_BASE}/api/generator/halftone/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, box_size: settings.box_size ?? 10 }),
    signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined,
  });

  if (!response.ok) {
    throw new Error("Halftone scannability check failed");
  }

  return (await response.json()) as HalftoneVerifyResponse;
}
