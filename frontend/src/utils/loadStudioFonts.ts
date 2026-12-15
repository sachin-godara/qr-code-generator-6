import { STUDIO_FONT_CSS_URL } from "@/data/studioFontManifest";

let studioFontsInjected = false;

/**
 * Lazily injects self-hosted decorative studio fonts only when the user interacts
 * with frame typography or applies a preset template using a custom font.
 */
export function ensureStudioFontsLoaded(): void {
  if (studioFontsInjected || typeof document === "undefined") return;
  if (document.querySelector('link[data-studio-fonts="true"]')) {
    studioFontsInjected = true;
    return;
  }
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = STUDIO_FONT_CSS_URL;
  link.dataset.studioFonts = "true";
  document.head.appendChild(link);
  studioFontsInjected = true;
}
