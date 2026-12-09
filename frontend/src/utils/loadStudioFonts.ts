const STUDIO_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Courier+Prime:wght@400;700&family=Dancing+Script:wght@400;700&family=Fira+Code:wght@400;700&family=Geist:wght@400;600&family=Lora:wght@400;700&family=Montserrat:wght@400;700&family=Oswald:wght@400;700&family=Outfit:wght@400;700&family=Playfair+Display:wght@400;700&family=Poppins:wght@400;700&family=Roboto:wght@400;700&family=Space+Grotesk:wght@400;700&display=swap";

let studioFontsInjected = false;

/**
 * Lazily injects decorative studio Google Fonts only when the user interacts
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
  link.href = STUDIO_FONTS_URL;
  link.dataset.studioFonts = "true";
  document.head.appendChild(link);
  studioFontsInjected = true;
}
