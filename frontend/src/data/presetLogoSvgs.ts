/**
 * presetLogoSvgs.ts — Pure TypeScript registry of preset logo brand colors and SVG markup.
 *
 * Kept free of React/DOM imports so it can be shared cleanly across UI previews,
 * halftone mask generators, and Web Worker contexts.
 */

export const PRESET_LOGO_BRAND_COLORS: Record<string, string> = {
  Link: "#6d28d9",
  Location: "#dc2626",
  WiFi: "#0f766e",
  Vcard: "#1d4ed8",
  Email: "#d97706",
  Scan: "#be185d",
  WhatsApp: "#25d366",
  Instagram: "#e1306c",
  Facebook: "#1877f2",
  YouTube: "#ff0000",
  Phone: "#10b981",
  Coffee: "#d97706",
  Shopping: "#8b5cf6",
  Music: "#06b6d4",
  Globe: "#3b82f6",
  Heart: "#f43f5e",
  Star: "#f59e0b",
  Calendar: "#0ea5e9",
  Payment: "#10b981",
  Store: "#f97316",
  Chat: "#3b82f6",
  App: "#8b5cf6",
  Discord: "#5865f2",
  Amazon: "#FF9900",
  TikTok: "#000000",
  X: "#000000",
  LinkedIn: "#0a66c2",
  Telegram: "#24a1de",
  PayPal: "#003087",
  Spotify: "#1db954",
  Pinterest: "#E60023",
  Snapchat: "#FFFC00",
  Maps: "#4285F4",
  Netflix: "#E50914",
  Twitch: "#9146FF",
  GitHub: "#181717",
  Reddit: "#FF4500",
  Play: "#3BCCFF",
  Gmail: "#EA4335",
  Forms: "#7248B9",
  ScanMe: "#ef4444",
  Vimeo: "#1AB7EA",
  WeChat: "#07C160",
  Yelp: "#FF1A1A",
  PDF: "#F40F02",
  Docs: "#4285F4",
  // New concept marks
  Dining: "#b45309",
  Cocktail: "#9333ea",
  Ticket: "#0f766e",
  RealEstate: "#0369a1",
  Gift: "#db2777",
  Podcast: "#6d28d9",
  Verified: "#059669",
  Book: "#334155",
  Download: "#4f46e5",
  TipJar: "#0d9488",
  Pizza: "#ea580c",
  Camera: "#18181b",
  Apple: "#18181b",
  Crypto: "#F7931A",
  Slack: "#4A154B",
  VideoCall: "#2563EB",
  Coupon: "#E11D48",
  Delivery: "#EA580C",
  Receipt: "#0F766E",
  Eco: "#16A34A",
  Parking: "#1D4ED8",
  Hotel: "#4338CA",
  Medical: "#DC2626",
  Education: "#7C3AED",
};

/**
 * Tonal duotone secondary accent colors for Editorial Duotone, Vinyl Die-Cut, and Swiss Seal finishes.
 */
export const PRESET_LOGO_SOFT_COLORS: Record<string, string> = {
  Link: "#c4b5fd",
  Location: "#fca5a5",
  WiFi: "#5eead4",
  Vcard: "#93c5fd",
  Email: "#fcd34d",
  Scan: "#f9a8d4",
  WhatsApp: "#86efac",
  Instagram: "#fbcfe8",
  Facebook: "#93c5fd",
  YouTube: "#fca5a5",
  Phone: "#6ee7b7",
  Coffee: "#fde68a",
  Shopping: "#ddd6fe",
  Music: "#a5f3fc",
  Globe: "#93c5fd",
  Heart: "#fda4af",
  Star: "#fde68a",
  Calendar: "#7dd3fc",
  Payment: "#6ee7b7",
  Store: "#fed7aa",
  Chat: "#93c5fd",
  App: "#c4b5fd",
  Discord: "#a5b4fc",
  Amazon: "#fed7aa",
  TikTok: "#a1a1aa",
  X: "#a1a1aa",
  LinkedIn: "#93c5fd",
  Telegram: "#7dd3fc",
  PayPal: "#93c5fd",
  Spotify: "#86efac",
  Pinterest: "#fda4af",
  Snapchat: "#fef08a",
  Maps: "#93c5fd",
  Netflix: "#fca5a5",
  Twitch: "#c4b5fd",
  GitHub: "#a1a1aa",
  Reddit: "#fdba74",
  Play: "#7dd3fc",
  Gmail: "#fca5a5",
  Forms: "#c4b5fd",
  ScanMe: "#fca5a5",
  Vimeo: "#7dd3fc",
  WeChat: "#86efac",
  Yelp: "#fca5a5",
  PDF: "#fca5a5",
  Docs: "#93c5fd",
  Dining: "#fcd34d",
  Cocktail: "#d8b4fe",
  Ticket: "#5eead4",
  RealEstate: "#7dd3fc",
  Gift: "#f9a8d4",
  Podcast: "#c4b5fd",
  Verified: "#6ee7b7",
  Book: "#94a3b8",
  Download: "#a5b4fc",
  TipJar: "#5eead4",
  Pizza: "#fdba74",
  Camera: "#a1a1aa",
  Apple: "#a1a1aa",
  Crypto: "#fed7aa",
  Slack: "#d8b4fe",
  VideoCall: "#93c5fd",
  Coupon: "#fda4af",
  Delivery: "#fed7aa",
  Receipt: "#5eead4",
  Eco: "#86efac",
  Parking: "#93c5fd",
  Hotel: "#a5b4fc",
  Medical: "#fca5a5",
  Education: "#c4b5fd",
};

/**
 * Lightens a hex color toward white by `amount` (0..1) for custom-color Editorial Duotone mode.
 */
export function tintHex(hex: string, amount: number = 0.62): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#a1a1aa";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return "#a1a1aa";
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `#${[mix(r), mix(g), mix(b)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Returns raw SVG markup for any preset icon name, substituting primary and secondary colors.
 * All sculpted & new concept marks use transparent cutouts (evenodd / non-overlapping geometry)
 * so they remain clean on any QR background, card finish, or halftone alpha mask.
 */
export function getPresetLogoSvgString(
  name: string,
  color: string,
  amazonTextColor: string = "#000000",
  brandOrCustomColor: string = color,
  subColor: string = color,
  variant: "sculpted" | "classic" = "sculpted"
): string | null {
  if (!name || name === "None") return null;

  const fg = color;
  const sub = subColor;
  const snapStroke =
    fg.toLowerCase() === "#fffc00"
      ? ' stroke="#18181b" stroke-width="2.4" stroke-linejoin="round"'
      : "";

  const iconSvgs: Record<string, string> = {
    // --- Sculpted Utility & Social Upgrades (64x64 optical grid) ---
    Store: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="13" y="13" width="38" height="4" rx="2" fill="${sub}"/><path d="M10 18 H54 L58 29 C58 32.5 55 34.5 52 34.5 C49 34.5 47 32.5 47 29.5 C47 32.5 44.5 34.5 41.5 34.5 C38.5 34.5 36.5 32.5 36.5 29.5 C36.5 32.5 34.5 34.5 32 34.5 C29.5 34.5 27.5 32.5 27.5 29.5 C27.5 32.5 25.5 34.5 22.5 34.5 C19.5 34.5 17 32.5 17 29.5 C17 32.5 15 34.5 12 34.5 C9 34.5 6 32.5 6 29 Z" fill="${fg}"/><path fill-rule="evenodd" d="M13 36.5 H51 V50 H45 V40 H33 V50 H13 Z M17 40 V47 H29 V40 Z" fill="${fg}"/><rect x="8" y="51" width="48" height="4" rx="2" fill="${sub}"/></svg>`,

    Coffee: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M23 11 C20 15 26 17 23 21" stroke="${sub}" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M33 9 C30 14 36 16 33 21" stroke="${fg}" stroke-width="3.4" stroke-linecap="round" fill="none"/><path fill-rule="evenodd" d="M13 25 H45 V36 C45 45 38 50 29 50 C20 50 13 45 13 36 Z M18.5 29 C17.5 29 16.8 29.8 16.8 30.8 C16.8 31.8 17.5 32.5 18.5 32.5 H30 C31 32.5 31.8 31.8 31.8 30.8 C31.8 29.8 31 29 30 29 Z" fill="${fg}"/><path d="M44 28 H49 C53.5 28 56 31 56 35 C56 39 53.5 42 49 42 H44" stroke="${fg}" stroke-width="4.5" stroke-linecap="round" fill="none"/><path d="M10 53.5 H48 C48 56 44 57 39 57 H19 C14 57 10 56 10 53.5 Z" fill="${sub}"/></svg>`,

    WiFi: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M10 24.5 C22.5 13 41.5 13 54 24.5" stroke="${sub}" stroke-width="6.5" stroke-linecap="round" fill="none"/><path d="M17.5 33.5 C25.5 26 38.5 26 46.5 33.5" stroke="${fg}" stroke-width="6.5" stroke-linecap="round" fill="none"/><path d="M24.5 42 C28.5 38.5 35.5 38.5 39.5 42" stroke="${fg}" stroke-width="6.5" stroke-linecap="round" fill="none"/><circle cx="32" cy="50.5" r="5" fill="${fg}"/></svg>`,

    Link: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="rotate(-45 32 32)"><path d="M24 22 H17 C12.6 22 9 25.6 9 30 C9 34.4 12.6 38 17 38 H24" fill="none" stroke="${sub}" stroke-width="6" stroke-linecap="round"/><path d="M40 26 H47 C51.4 26 55 29.6 55 34 C55 38.4 51.4 42 47 42 H40" fill="none" stroke="${fg}" stroke-width="6" stroke-linecap="round"/><line x1="22" y1="32" x2="42" y2="32" stroke="${fg}" stroke-width="6" stroke-linecap="round"/></g></svg>`,

    Location: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><ellipse cx="32" cy="54.5" rx="13" ry="3.5" fill="${sub}" opacity="0.55"/><path fill-rule="evenodd" d="M32 9 C21 9 13 17.5 13 28.5 C13 40.5 27.5 51.5 30.8 53.7 C31.5 54.2 32.5 54.2 33.2 53.7 C36.5 51.5 51 40.5 51 28.5 C51 17.5 43 9 32 9 Z M32 20 A7.5 7.5 0 1 0 32 35 A7.5 7.5 0 1 0 32 20 Z" fill="${fg}"/></svg>`,

    ScanMe: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M12 22 V15 C12 13.3 13.3 12 15 12 H22" stroke="${fg}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M42 12 H49 C50.7 12 52 13.3 52 15 V22" stroke="${fg}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M52 42 V49 C52 50.7 50.7 52 49 52 H42" stroke="${fg}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M22 52 H15 C13.3 52 12 50.7 12 49 V42" stroke="${fg}" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="20" y="19" width="9" height="9" rx="2" fill="${sub}"/><rect x="35" y="19" width="9" height="9" rx="2" fill="${sub}"/><rect x="20" y="36" width="9" height="9" rx="2" fill="${sub}"/><rect x="35" y="36" width="9" height="9" rx="2" fill="${fg}"/><rect x="9" y="30" width="46" height="4" rx="2" fill="${fg}"/></svg>`,

    Payment: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M13 17 C13 14.8 14.8 13 17 13 H47 C49.2 13 51 14.8 51 17 V18 H13 Z" fill="${sub}"/><path fill-rule="evenodd" d="M15 20 H49 C52.3 20 55 22.7 55 26 V45 C55 48.3 52.3 51 49 51 H15 C11.7 51 9 48.3 9 45 V26 C9 22.7 11.7 20 15 20 Z M17 28 C15.9 28 15 28.9 15 30 V34 C15 35.1 15.9 36 17 36 H24 C25.1 36 26 35.1 26 34 V30 C26 28.9 25.1 28 24 28 Z M16.6 42 C15.7 42 15 42.7 15 43.6 C15 44.5 15.7 45.2 16.6 45.2 H31.4 C32.3 45.2 33 44.5 33 43.6 C33 42.7 32.3 42 31.4 42 Z" fill="${fg}"/><circle cx="45" cy="43.5" r="3.4" fill="${sub}"/></svg>`,

    Vcard: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M17 12 H47 C50.9 12 54 15.1 54 19 V45 C54 48.9 50.9 52 47 52 H17 C13.1 52 10 48.9 10 45 V19 C10 15.1 13.1 12 17 12 Z M26.75 16 C25.8 16 25 16.8 25 17.75 C25 18.7 25.8 19.5 26.75 19.5 H37.25 C38.2 19.5 39 18.7 39 17.75 C39 16.8 38.2 16 37.25 16 Z M22.5 25 A5 5 0 1 0 22.5 35 A5 5 0 1 0 22.5 25 Z M14.5 44 H30.5 C30.5 39.2 27 36.5 22.5 36.5 C18 36.5 14.5 39.2 14.5 44 Z M35.75 34 C34.8 34 34 34.8 34 35.75 C34 36.7 34.8 37.5 35.75 37.5 H45.25 C46.2 37.5 47 36.7 47 35.75 C47 34.8 46.2 34 45.25 34 Z M35.75 41 C34.8 41 34 41.8 34 42.75 C34 43.7 34.8 44.5 35.75 44.5 H41.25 C42.2 44.5 43 43.7 43 42.75 C43 41.8 42.2 41 41.25 41 Z" fill="${fg}"/><rect x="34" y="27" width="13" height="3.5" rx="1.75" fill="${sub}"/></svg>`,

    Shopping: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M23 23 V18 C23 13 27 10 32 10 C37 10 41 13 41 18 V23" stroke="${sub}" stroke-width="5" stroke-linecap="round" fill="none"/><path fill-rule="evenodd" d="M13 22 H51 L54 50 C54.3 52.5 52.3 54.5 49.8 54.5 H14.2 C11.7 54.5 9.7 52.5 10 50 Z M23 27.5 A2.5 2.5 0 1 0 23 32.5 A2.5 2.5 0 1 0 23 27.5 Z M41 27.5 A2.5 2.5 0 1 0 41 32.5 A2.5 2.5 0 1 0 41 27.5 Z M24.5 35.5 C24.5 39.2 27.8 41.5 32 41.5 C36.2 41.5 39.5 39.2 39.5 35.5 H36.2 C36.2 37.4 34.3 38.5 32 38.5 C29.7 38.5 27.8 37.4 27.8 35.5 Z" fill="${fg}"/></svg>`,

    Music: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 10 A22 22 0 1 0 32 54 A22 22 0 1 0 32 10 Z M32 16.5 A15.5 15.5 0 0 1 47.5 32 H45 A13 13 0 0 0 32 19 Z M32 47.5 A15.5 15.5 0 0 1 16.5 32 H19 A13 13 0 0 0 32 45 Z M32 22.5 A9.5 9.5 0 1 0 32 41.5 A9.5 9.5 0 1 0 32 22.5 Z" fill="${fg}"/><path fill-rule="evenodd" d="M32 24.5 A7.5 7.5 0 1 0 32 39.5 A7.5 7.5 0 1 0 32 24.5 Z M32 29 A3 3 0 1 0 32 35 A3 3 0 1 0 32 29 Z" fill="${sub}"/></svg>`,

    Instagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M23 11 H41 C47.6 11 53 16.4 53 23 V41 C53 47.6 47.6 53 41 53 H23 C16.4 53 11 47.6 11 41 V23 C11 16.4 16.4 11 23 11 Z M32 20 A12 12 0 1 0 32 44 A12 12 0 1 0 32 20 Z M32 25.5 A6.5 6.5 0 1 1 32 38.5 A6.5 6.5 0 1 1 32 25.5 Z M44.5 16.3 A3.2 3.2 0 1 0 44.5 22.7 A3.2 3.2 0 1 0 44.5 16.3 Z" fill="${fg}"/><circle cx="32" cy="32" r="5" fill="${sub}"/></svg>`,

    YouTube: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M18 15 H46 C51.5 15 56 19.5 56 25 V39 C56 44.5 51.5 49 46 49 H18 C12.5 49 8 44.5 8 39 V25 C8 19.5 12.5 15 18 15 Z M27 23.5 V40.5 L43 32 Z" fill="${fg}"/><path d="M18 15 H46 C50.8 15 54.8 18.4 55.8 22.8 H8.2 C9.2 18.4 13.2 15 18 15 Z" fill="${sub}"/></svg>`,

    Email: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M12 14 H52 C53.5 14 55 15 55.5 16.5 L32 32.5 L8.5 16.5 C9 15 10.5 14 12 14 Z" fill="${sub}"/><path fill-rule="evenodd" d="M8 20.5 L32 37 L56 20.5 V43 C56 46.9 52.9 50 49 50 H15 C11.1 50 8 46.9 8 43 Z M32 28.5 A3.8 3.8 0 1 0 32 36.1 A3.8 3.8 0 1 0 32 28.5 Z" fill="${fg}"/></svg>`,

    Phone: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M48 41.5 C44.5 41.5 41 40.8 37.8 39.5 C36.5 39 35 39.4 34.1 40.3 L30.2 43.3 C25.2 40.6 21.4 36.8 18.7 31.8 L21.7 27.9 C22.6 27 23 25.5 22.5 24.2 C21.2 21 20.5 17.5 20.5 14 C20.5 11.8 18.7 10 16.5 10 H11.5 C9.3 10 7.5 11.8 7.5 14 C7.5 37.2 26.8 56.5 50 56.5 C52.2 56.5 54 54.7 54 52.5 V47.5 C54 44.2 51.3 41.5 48 41.5 Z" fill="${fg}"/><path d="M35 16 C42 16 48 22 48 29" stroke="${sub}" stroke-width="4.5" stroke-linecap="round" fill="none"/><path d="M35 8 C46.5 8 56 17.5 56 29" stroke="${fg}" stroke-width="4.5" stroke-linecap="round" fill="none"/></svg>`,

    Chat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M24 11 H51 C54.9 11 58 14.1 58 18 V35 C58 38.9 54.9 42 51 42 H45 L51 50 L48 48 V27 C48 21.5 43.5 17 38 17 H17.1 C17.6 13.6 20.5 11 24 11 Z" fill="${sub}"/><path fill-rule="evenodd" d="M12 20 H39 C42.9 20 46 23.1 46 27 V43 C46 46.9 42.9 50 39 50 H24 L13 57 L16 50 H12 C8.1 50 5 46.9 5 43 V27 C5 23.1 8.1 20 12 20 Z M17 32.2 A2.8 2.8 0 1 0 17 37.8 A2.8 2.8 0 1 0 17 32.2 Z M25.5 32.2 A2.8 2.8 0 1 0 25.5 37.8 A2.8 2.8 0 1 0 25.5 32.2 Z M34 32.2 A2.8 2.8 0 1 0 34 37.8 A2.8 2.8 0 1 0 34 32.2 Z" fill="${fg}"/></svg>`,

    App: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M15 9 H23 C26.3 9 29 11.7 29 15 V23 C29 26.3 26.3 29 23 29 H15 C11.7 29 9 26.3 9 23 V15 C9 11.7 11.7 9 15 9 Z M19 15.5 A3.5 3.5 0 1 0 19 22.5 A3.5 3.5 0 1 0 19 15.5 Z" fill="${fg}"/><rect x="9" y="35" width="20" height="20" rx="6" fill="${sub}"/><rect x="35" y="35" width="20" height="20" rx="6" fill="${fg}"/><rect x="36" y="10" width="18" height="18" rx="5" transform="rotate(45 45 19)" fill="${sub}"/></svg>`,

    Calendar: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="19" y="7" width="5.5" height="9" rx="2.75" fill="${fg}"/><rect x="39.5" y="7" width="5.5" height="9" rx="2.75" fill="${fg}"/><path d="M10 21 C10 17.5 13 14.5 16.5 14.5 H17.5 V16 C17.5 18.2 19.3 20 21.5 20 H22 C24.2 20 26 18.2 26 16 V14.5 H38 V16 C38 18.2 39.8 20 42 20 H42.5 C44.7 20 46.5 18.2 46.5 16 V14.5 H47.5 C51 14.5 54 17.5 54 21 V26 H10 Z" fill="${sub}"/><path fill-rule="evenodd" d="M10 28 H54 V48 C54 52.4 50.4 56 46 56 H18 C13.6 56 10 52.4 10 48 Z M18 32 C16.9 32 16 32.9 16 34 V38 C16 39.1 16.9 40 18 40 H23 C24.1 40 25 39.1 25 38 V34 C25 32.9 24.1 32 23 32 Z M29.5 32 C28.4 32 27.5 32.9 27.5 34 V38 C27.5 39.1 28.4 40 29.5 40 H34.5 C35.6 40 36.5 39.1 36.5 38 V34 C36.5 32.9 35.6 32 34.5 32 Z M18 43 C16.9 43 16 43.9 16 45 V49 C16 50.1 16.9 51 18 51 H23 C24.1 51 25 50.1 25 49 V45 C25 43.9 24.1 43 23 43 Z M29.5 43 C28.4 43 27.5 43.9 27.5 45 V49 C27.5 50.1 28.4 51 29.5 51 H34.5 C35.6 51 36.5 50.1 36.5 49 V45 C36.5 43.9 35.6 43 34.5 43 Z" fill="${fg}"/><rect x="39" y="32" width="9" height="8" rx="2" fill="${sub}"/></svg>`,

    Globe: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="21" fill="none" stroke="${fg}" stroke-width="4.2"/><ellipse cx="32" cy="32" rx="10" ry="21" fill="none" stroke="${fg}" stroke-width="3.6"/><line x1="11" y1="32" x2="53" y2="32" stroke="${fg}" stroke-width="3.6"/><path d="M14 22 C24 25.5 40 25.5 50 22" fill="none" stroke="${fg}" stroke-width="3"/><path d="M14 42 C24 38.5 40 38.5 50 42" fill="none" stroke="${fg}" stroke-width="3"/><circle cx="48" cy="15" r="5" fill="${sub}"/></svg>`,

    Heart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 54 C32 54 10 40.5 10 24.5 C10 16.8 16 11 23 11 C27.2 11 30.5 13.2 32 16.5 C33.5 13.2 36.8 11 41 11 C48 11 54 16.8 54 24.5 C54 40.5 32 54 32 54 Z M23 17.5 C19.8 18 17.5 20.5 17.5 24 C17.5 25 18.2 25.7 19.2 25.7 C20 25.7 20.7 25 20.8 24.1 C21.1 22.1 22.3 20.9 23.8 20.6 C24.7 20.4 25.2 19.6 25 18.7 C24.8 17.8 23.9 17.3 23 17.5 Z" fill="${fg}"/><path d="M32 16.5 C33.5 13.2 36.8 11 41 11 C48 11 54 16.8 54 24.5 C54 40.5 32 54 32 54 Z" fill="${sub}" opacity="0.45"/></svg>`,

    Star: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="32,7 39.4,22.2 56,24.6 44,36.3 46.8,53 32,45.1 17.2,53 20,36.3 8,24.6 24.6,22.2" fill="${fg}" stroke="${fg}" stroke-width="2" stroke-linejoin="round"/><polygon points="32,7 32,31.5 56,24.6 39.4,22.2" fill="${sub}"/><polygon points="32,31.5 46.8,53 44,36.3 56,24.6" fill="${sub}" opacity="0.6"/><polygon points="32,31.5 17.2,53 32,45.1" fill="${sub}" opacity="0.85"/></svg>`,

    Scan: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M10 21 V13 C10 11.3 11.3 10 13 10 H21 M43 10 H51 C52.7 10 54 11.3 54 13 V21 M54 43 V51 C54 52.7 52.7 54 51 54 H43 M21 54 H13 C11.3 54 10 52.7 10 51 V43" stroke="${fg}" stroke-width="4.5" stroke-linecap="round" fill="none"/><path fill-rule="evenodd" d="M20 17 H27 C28.7 17 30 18.3 30 20 V27 C30 28.7 28.7 30 27 30 H20 C18.3 30 17 28.7 17 27 V20 C17 18.3 18.3 17 20 17 Z M21 21 V26 H26 V21 Z" fill="${fg}"/><path fill-rule="evenodd" d="M37 17 H44 C45.7 17 47 18.3 47 20 V27 C47 28.7 45.7 30 44 30 H37 C35.3 30 34 28.7 34 27 V20 C34 18.3 35.3 17 37 17 Z M38 21 V26 H43 V21 Z" fill="${sub}"/><path fill-rule="evenodd" d="M20 34 H27 C28.7 34 30 35.3 30 37 V44 C30 45.7 28.7 47 27 47 H20 C18.3 47 17 45.7 17 44 V37 C17 35.3 18.3 34 20 34 Z M21 38 V43 H26 V38 Z" fill="${sub}"/><rect x="34" y="34" width="6" height="6" rx="1.5" fill="${fg}"/><rect x="41" y="41" width="6" height="6" rx="1.5" fill="${fg}"/></svg>`,

    PDF: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M14 8 H38 V16 C38 18.2 39.8 20 42 20 H50 V52 C50 54.2 48.2 56 46 56 H14 C11.8 56 10 54.2 10 52 V12 C10 9.8 11.8 8 14 8 Z M16 26 C14.9 26 14 26.9 14 28 V40 C14 41.1 14.9 42 16 42 H44 C45.1 42 46 41.1 46 40 V28 C46 26.9 45.1 26 44 26 Z" fill="${fg}"/><path d="M40 8 L50 18 H42 C40.9 18 40 17.1 40 16 Z" fill="${sub}"/><path d="M18 38.5 V29.5 H21.8 C23.4 29.5 24.4 30.5 24.4 32.1 C24.4 33.7 23.4 34.7 21.8 34.7 H18 M28.2 38.5 V29.5 H31.5 C33.9 29.5 35.3 31.2 35.3 34 C35.3 36.8 33.9 38.5 31.5 38.5 Z M39 38.5 V29.5 H44.2 M39 34 H43" fill="none" stroke="${fg}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><rect x="17" y="46.5" width="22" height="3.2" rx="1.6" fill="${sub}"/></svg>`,

    Docs: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M14 8 H38 V16 C38 18.2 39.8 20 42 20 H50 V52 C50 54.2 48.2 56 46 56 H14 C11.8 56 10 54.2 10 52 V12 C10 9.8 11.8 8 14 8 Z M18.9 33 C17.8 33 17 33.8 17 34.9 C17 36 17.8 36.8 18.9 36.8 H41.1 C42.2 36.8 43 36 43 34.9 C43 33.8 42.2 33 41.1 33 Z M18.9 40.5 C17.8 40.5 17 41.3 17 42.4 C17 43.5 17.8 44.3 18.9 44.3 H41.1 C42.2 44.3 43 43.5 43 42.4 C43 41.3 42.2 40.5 41.1 40.5 Z M18.9 48 C17.8 48 17 48.8 17 49.9 C17 51 17.8 51.8 18.9 51.8 H33.1 C34.2 51.8 35 51 35 49.9 C35 48.8 34.2 48 33.1 48 Z" fill="${fg}"/><path d="M40 8 L50 18 H42 C40.9 18 40 17.1 40 16 Z" fill="${sub}"/><rect x="17" y="24" width="16" height="4.5" rx="2" fill="${sub}"/></svg>`,

    Facebook: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 8 A24 24 0 1 0 32 56 A24 24 0 1 0 32 8 Z M35.8 55.6 V36.5 H42.2 L43.2 29 H35.8 V24.2 C35.8 22 36.4 20.5 39.5 20.5 H43.5 V13.8 C42.8 13.7 40.4 13.5 37.7 13.5 C31.9 13.5 28 17 28 23.5 V29 H21.5 V36.5 H28 V55.6 Z" fill="${fg}"/><path d="M13 17 A24 24 0 0 0 13 47" stroke="${sub}" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>`,

    // --- Brand-New Concept Marks (64x64 optical grid) ---
    Dining: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="17" r="4" fill="${sub}"/><path fill-rule="evenodd" d="M12 43 C12 30 21 21 32 21 C43 21 52 30 52 43 Z M18 37.2 C19.4 30.8 24 26.8 29.5 26 C30.4 25.9 31.2 26.5 31.3 27.4 C31.4 28.3 30.8 29.1 29.9 29.2 C25.7 29.8 22.2 33 21.1 37.9 C20.9 38.8 20.1 39.3 19.2 39.1 C18.3 38.9 17.8 38.1 18 37.2 Z" fill="${fg}"/><rect x="8" y="46" width="48" height="5.5" rx="2.75" fill="${sub}"/></svg>`,

    Cocktail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><line x1="20" y1="12" x2="36" y2="29" stroke="${sub}" stroke-width="3.2" stroke-linecap="round"/><circle cx="24" cy="17" r="4.2" fill="${sub}"/><polygon points="12,18 52,18 32,40" fill="${fg}"/><rect x="29.8" y="36" width="4.4" height="16" fill="${fg}"/><rect x="19" y="51" width="26" height="4.5" rx="2.25" fill="${fg}"/></svg>`,

    Ticket: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M11 17 H53 C55.2 17 57 18.8 57 21 V26 C53.7 26 51 28.7 51 32 C51 35.3 53.7 38 57 38 V43 C57 45.2 55.2 47 53 47 H11 C8.8 47 7 45.2 7 43 V38 C10.3 38 13 35.3 13 32 C13 28.7 10.3 26 7 26 V21 C7 18.8 8.8 17 11 17 Z M39 20.5 V24.5 H41.5 V20.5 Z M39 27.5 V31.5 H41.5 V27.5 Z M39 34.5 V38.5 H41.5 V34.5 Z M39 41.5 V44.5 H41.5 V41.5 Z" fill="${fg}"/><polygon points="25,24 27.2,28.8 32.5,29.5 28.6,33.2 29.6,38.4 25,35.9 20.4,38.4 21.4,33.2 17.5,29.5 22.8,28.8" fill="${sub}"/></svg>`,

    RealEstate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M22 12 L33 19 V31 L22 38 L11 31 V19 Z M22 20.5 A4.5 4.5 0 1 0 22 29.5 A4.5 4.5 0 1 0 22 20.5 Z" fill="${fg}"/><path d="M31 25 H54 V34 H48 V29 H42 V35 H36 V29 H31 Z" fill="${sub}"/></svg>`,

    Gift: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 20 C24 11 15 13 17 20 H32 Z M32 20 C40 11 49 13 47 20 H32 Z" fill="${sub}"/><rect x="10" y="21" width="19" height="9" rx="2.5" fill="${fg}"/><rect x="35" y="21" width="19" height="9" rx="2.5" fill="${fg}"/><rect x="13" y="32.5" width="16" height="21.5" rx="3.5" fill="${fg}"/><rect x="35" y="32.5" width="16" height="21.5" rx="3.5" fill="${fg}"/></svg>`,

    Podcast: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 9 C27 9 23 13 23 18 V28 C23 33 27 37 32 37 C37 37 41 33 41 28 V18 C41 13 37 9 32 9 Z M28.5 16 C27.7 16 27 16.7 27 17.5 C27 18.3 27.7 19 28.5 19 H35.5 C36.3 19 37 18.3 37 17.5 C37 16.7 36.3 16 35.5 16 Z M28.5 22 C27.7 22 27 22.7 27 23.5 C27 24.3 27.7 25 28.5 25 H35.5 C36.3 25 37 24.3 37 23.5 C37 22.7 36.3 22 35.5 22 Z" fill="${fg}"/><path d="M17 29 C17 37.3 23.7 44 32 44 C40.3 44 47 37.3 47 29" stroke="${sub}" stroke-width="4.5" stroke-linecap="round" fill="none"/><rect x="30" y="44" width="4" height="9" fill="${fg}"/><rect x="22" y="51" width="20" height="4.5" rx="2.25" fill="${fg}"/></svg>`,

    Verified: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 8 L40 12.5 L49 11.5 L52 20 L58 26.5 L54.5 35 L56.5 44 L48 48 L43.5 55.5 L34.5 53.5 L26 57 L20.5 49.5 L12 48 L12.5 39 L7.5 32 L11.5 24 L11 15 L20 13.5 Z M40.2 24.2 L29.5 35 L24.8 30.3 C23.8 29.3 22.2 29.3 21.2 30.3 C20.2 31.3 20.2 32.9 21.2 33.9 L27.7 40.4 C28.7 41.4 30.3 41.4 31.3 40.4 L43.8 27.8 C44.8 26.8 44.8 25.2 43.8 24.2 C42.8 23.2 41.2 23.2 40.2 24.2 Z" fill="${fg}"/><circle cx="32" cy="32.5" r="16.5" fill="none" stroke="${sub}" stroke-width="2.6"/></svg>`,

    Book: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M9 15 C18 12 27 14 31 19 V51 C26 47 17 45 9 48 Z M14 24.5 L25 26 V28.5 L14 27 Z M14 32 L25 33.5 V36 L14 34.5 Z M14 39.5 L23 40.7 V43.2 L14 42 Z" fill="${fg}"/><path d="M55 15 C46 12 37 14 33 19 V51 C38 47 47 45 55 48 Z" fill="${fg}"/><polygon points="39,14 47,13 47,33 43,29 39,33" fill="${sub}"/></svg>`,

    Download: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M27 10 H37 V28 H45 L32 42 L19 28 H27 Z" fill="${fg}"/><path d="M11 39 V48 C11 51.3 13.7 54 17 54 H47 C50.3 54 53 51.3 53 48 V39" stroke="${sub}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,

    TipJar: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="21" y="10" width="22" height="6" rx="3" fill="${sub}"/><path fill-rule="evenodd" d="M24 19 H40 C45 19 49 23 49 28 V45 C49 50 45 54 40 54 H24 C19 54 15 50 15 45 V28 C15 23 19 19 24 19 Z M32 43 C32 43 22 36.5 22 30.2 C22 27 24.5 24.8 27.3 24.8 C29.3 24.8 31 26 32 27.6 C33 26 34.7 24.8 36.7 24.8 C39.5 24.8 42 27 42 30.2 C42 36.5 32 43 32 43 Z" fill="${fg}"/></svg>`,

    Pizza: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M12 18 C24 11 40 11 52 18 L48 25 C38 19.5 26 19.5 16 25 Z" fill="${sub}"/><path fill-rule="evenodd" d="M16 26 C26 21 38 21 48 26 L32 55 Z M28 27.6 A3.4 3.4 0 1 0 28 34.4 A3.4 3.4 0 1 0 28 27.6 Z M37 30.8 A3.2 3.2 0 1 0 37 37.2 A3.2 3.2 0 1 0 37 30.8 Z M31.5 40 A3 3 0 1 0 31.5 46 A3 3 0 1 0 31.5 40 Z" fill="${fg}"/></svg>`,

    Camera: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="20" y="11" width="14" height="5" rx="2.5" fill="${sub}"/><path fill-rule="evenodd" d="M17 16 H47 C51.4 16 55 19.6 55 24 V42 C55 46.4 51.4 50 47 50 H17 C12.6 50 9 46.4 9 42 V24 C9 19.6 12.6 16 17 16 Z M32 22 A11 11 0 1 0 32 44 A11 11 0 1 0 32 22 Z M44.5 21 C43.7 21 43 21.7 43 22.5 V24 C43 24.8 43.7 25.5 44.5 25.5 H48.5 C49.3 25.5 50 24.8 50 24 V22.5 C50 21.7 49.3 21 48.5 21 Z" fill="${fg}"/><circle cx="32" cy="33" r="6.5" fill="${sub}"/></svg>`,

    Apple: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M38.8 14.8 C40.5 12.6 41.7 9.7 41.3 6.8 C38.8 7 35.7 8.5 34 10.7 C32.4 12.6 31 15.6 31.5 18.4 C34.3 18.6 37.1 17 38.8 14.8 Z" fill="${sub}"/><path d="M46.8 34.4 C46.7 28.6 51.5 25.8 51.7 25.6 C49 21.7 44.8 21.2 43.3 21 C39.8 20.6 36.4 23.1 34.6 23.1 C32.8 23.1 30.1 21.1 27.2 21.1 C23.4 21.2 19.9 23.4 18 26.8 C14 33.7 17 44 20.8 49.6 C22.7 52.3 24.9 55.4 27.9 55.3 C30.8 55.2 31.9 53.4 35.4 53.4 C38.9 53.4 39.9 55.3 42.9 55.2 C46 55.1 48 52.4 49.8 49.7 C52 46.5 52.9 43.4 53 43.2 C52.9 43.1 46.9 40.8 46.8 34.4 Z" fill="${fg}"/></svg>`,

    Crypto: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 8 A24 24 0 1 0 32 56 A24 24 0 1 0 32 8 Z M28.5 17 H31.5 V20 H34.5 V17 H37.5 V20.3 C41.1 21 43.5 23.1 43.5 26.5 C43.5 29.1 41.9 30.8 39.6 31.5 C42.6 32.3 44.5 34.3 44.5 37.5 C44.5 41.4 41.6 43.6 37.5 44.2 V47.5 H34.5 V44.4 H31.5 V47.5 H28.5 V44.3 H22.5 V40.5 H25.2 V23.5 H22.5 V19.7 H28.5 Z M29.8 23.8 V29.8 H34.5 C36.9 29.8 38.4 28.6 38.4 26.8 C38.4 25 36.9 23.8 34.5 23.8 Z M29.8 33.4 V40.4 H35.3 C37.9 40.4 39.4 39.1 39.4 36.9 C39.4 34.7 37.9 33.4 35.3 33.4 Z" fill="${fg}"/><circle cx="32" cy="32" r="20.5" fill="none" stroke="${sub}" stroke-width="2.6"/></svg>`,

    Slack: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="9" y="24" width="16" height="7" rx="3.5" fill="${fg}"/><path d="M19.5 10 C17.6 10 16 11.6 16 13.5 C16 15.4 17.6 17 19.5 17 H23 V13.5 C23 11.6 21.4 10 19.5 10 Z" fill="${fg}"/><rect x="25" y="9" width="7" height="16" rx="3.5" fill="${sub}"/><path d="M39 10 C37.1 10 35.5 11.6 35.5 13.5 V21.5 C35.5 23.4 37.1 25 39 25 C40.9 25 42.5 23.4 42.5 21.5 V13.5 C42.5 11.6 40.9 10 39 10 Z" fill="${sub}" opacity="0.01"/><path d="M47 19.5 C47 17.6 45.4 16 43.5 16 H39.5 V19.5 C39.5 21.4 41.1 23 43.5 23 C45.4 23 47 21.4 47 19.5 Z" fill="${sub}"/><rect x="39" y="33" width="16" height="7" rx="3.5" fill="${fg}"/><path d="M44.5 47 C46.4 47 48 45.4 48 43.5 C48 41.6 46.4 40 44.5 40 H41 V43.5 C41 45.4 42.6 47 44.5 47 Z" fill="${fg}"/><rect x="32" y="39" width="7" height="16" rx="3.5" fill="${sub}"/><path d="M17 44.5 C17 46.4 18.6 48 20.5 48 H24.5 V44.5 C24.5 42.6 22.9 41 20.5 41 C18.6 41 17 42.6 17 44.5 Z" fill="${sub}"/></svg>`,

    VideoCall: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M14 17 H36 C39.9 17 43 20.1 43 24 V40 C43 43.9 39.9 47 36 47 H14 C10.1 47 7 43.9 7 40 V24 C7 20.1 10.1 17 14 17 Z M18.5 24 A4 4 0 1 0 18.5 32 A4 4 0 1 0 18.5 24 Z" fill="${fg}"/><path d="M45 26.5 L54.2 19.8 C55.9 18.6 58 19.8 58 21.9 V42.1 C58 44.2 55.9 45.4 54.2 44.2 L45 37.5 Z" fill="${sub}"/></svg>`,

    Coupon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M12 12 H31.5 C33.1 12 34.6 12.6 35.8 13.8 L53.5 31.5 C55.8 33.8 55.8 37.6 53.5 39.9 L39.9 53.5 C37.6 55.8 33.8 55.8 31.5 53.5 L13.8 35.8 C12.6 34.6 12 33.1 12 31.5 Z M21 17.5 A3.5 3.5 0 1 0 21 24.5 A3.5 3.5 0 1 0 21 17.5 Z" fill="${fg}"/><path d="M27 39 L39 27" stroke="${sub}" stroke-width="3.8" stroke-linecap="round"/><circle cx="28.5" cy="28.5" r="2.8" fill="${sub}"/><circle cx="37.5" cy="37.5" r="2.8" fill="${sub}"/></svg>`,

    Delivery: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="32,8 54,19 32,30 10,19" fill="${sub}"/><polygon points="10,21.5 30.5,31.8 30.5,55 10,44.7" fill="${fg}"/><polygon points="54,21.5 33.5,31.8 33.5,55 54,44.7" fill="${fg}"/><polygon points="20.5,13.7 42.5,24.7 42.5,34 38,36.2 38,27 16,16" fill="${fg}"/></svg>`,

    Receipt: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M16 9 H48 C50.2 9 52 10.8 52 13 V54 L46.5 50 L41 54 L35.5 50 L32 54 L26.5 50 L21 54 L16 50 V13 C16 10.8 17.8 9 16 9 Z M21.5 27 C20.4 27 19.5 27.9 19.5 29 C19.5 30.1 20.4 31 21.5 31 H36.5 C37.6 31 38.5 30.1 38.5 29 C38.5 27.9 37.6 27 36.5 27 Z M21.5 35 C20.4 35 19.5 35.9 19.5 37 C19.5 38.1 20.4 39 21.5 39 H42.5 C43.6 39 44.5 38.1 44.5 37 C44.5 35.9 43.6 35 42.5 35 Z" fill="${fg}"/><rect x="19.5" y="16" width="25" height="6" rx="2.5" fill="${sub}"/></svg>`,

    Eco: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M51 11 C32 11 16 21 14 39 C13.6 42.5 14.5 45.8 16.2 48.5 L11.5 53.2 C10.7 54 10.7 55.3 11.5 56.1 C12.3 56.9 13.6 56.9 14.4 56.1 L19.2 51.3 C22.5 53.2 26.5 54.2 31 53.8 C46.5 52.5 54 37.5 53 13 C53 11.9 52.1 11 51 11 Z M23.5 42.5 C27 35 33.5 28.5 42.5 24 C43.4 23.5 44.5 23.9 44.9 24.8 C45.4 25.7 45 26.8 44.1 27.2 C35.9 31.3 30 37.2 26.8 44 C26.4 44.9 25.3 45.3 24.4 44.9 C23.5 44.5 23.1 43.4 23.5 42.5 Z" fill="${fg}"/><path d="M12 16 C12 24 17 30 25 30 C25 22 20 16 12 16 Z" fill="${sub}"/></svg>`,

    Parking: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M17 10 H47 C50.9 10 54 13.1 54 17 V47 C54 50.9 50.9 54 47 54 H17 C13.1 54 10 50.9 10 47 V17 C10 13.1 13.1 10 17 10 Z M23 19 V45 H29.5 V35.5 H35.5 C41.2 35.5 45 31.8 45 27.2 C45 22.6 41.2 19 35.5 19 Z M29.5 24.5 H34.8 C37.2 24.5 38.6 25.6 38.6 27.2 C38.6 28.9 37.2 30 34.8 30 H29.5 Z" fill="${fg}"/><rect x="14" y="14" width="36" height="3.2" rx="1.6" fill="${sub}" opacity="0.6"/></svg>`,

    Hotel: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="8" y="16" width="5.5" height="34" rx="2.75" fill="${fg}"/><rect x="50.5" y="29" width="5.5" height="21" rx="2.75" fill="${fg}"/><rect x="8" y="37" width="48" height="8.5" rx="2.5" fill="${fg}"/><circle cx="21" cy="27" r="4.8" fill="${sub}"/><path d="M29 24.5 H47 C51.5 24.5 55 28 55 32.5 V35 H29 Z" fill="${sub}"/></svg>`,

    Medical: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 8 L52 15.5 V31 C52 43.8 43.3 53.6 32 57 C20.7 53.6 12 43.8 12 31 V15.5 Z M28.5 21 V28 H21.5 V35 H28.5 V42 H35.5 V35 H42.5 V28 H35.5 V21 Z" fill="${fg}"/><path d="M32 11.5 L48.5 17.8 V30.5" stroke="${sub}" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`,

    Education: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="32,12 58,24 32,36 6,24" fill="${fg}"/><path d="M17 31 V43 C17 47.5 23.7 51 32 51 C40.3 51 47 47.5 47 43 V31 L32 38 Z" fill="${fg}"/><path d="M51 27.5 V42" stroke="${sub}" stroke-width="3.5" stroke-linecap="round"/><circle cx="51" cy="44.5" r="3.5" fill="${sub}"/></svg>`,

    // --- Existing Solid Brand Marks (preserved cleanly) ---
    WhatsApp: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 8 C18.7 8 8 18.2 8 30.8 C8 36 9.9 40.9 13.1 44.8 L9.5 55.5 L20.8 52 C24.2 53.6 28 54.5 32 54.5 C45.3 54.5 56 44.3 56 31.7 C56 19.1 45.3 8 32 8 Z M42.7 38.2 C42.2 39.6 40 40.8 38.8 41 C37.8 41.2 36.5 41.3 35 40.8 C34.1 40.5 33 40.1 31.5 39.5 C25.4 36.9 21.5 30.8 21.2 30.4 C20.9 30 18.7 27.1 18.7 24.1 C18.7 21.1 20.3 19.6 20.8 19 C21.4 18.4 22.1 18.2 22.5 18.2 H23.7 C24.1 18.2 24.7 18.1 25.2 19.3 C25.7 20.6 27 23.7 27.2 24 C27.4 24.3 27.5 24.7 27.2 25.2 C27 25.7 26.8 26 26.5 26.4 C26.1 26.8 25.8 27.3 25.4 27.6 C25.1 27.9 24.7 28.3 25.1 29 C25.5 29.7 26.9 32 29 33.9 C31.7 36.3 33.9 37 34.6 37.3 C35.3 37.6 35.7 37.6 36.1 37.1 C36.5 36.6 37.9 35 38.4 34.3 C38.9 33.6 39.4 33.7 40 33.9 C40.6 34.1 43.9 35.7 44.5 36 C45.1 36.3 45.6 36.5 45.7 36.8 C45.8 37.1 45.8 38.5 45.3 39.8 Z" fill="${fg}"/><path d="M16 14 C25.5 6.5 39.5 6.5 49 14.5" stroke="${sub}" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>`,
    Discord: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M47.8 16.5 C44.5 15 41 13.9 37.3 13.3 C36.8 14.1 36.3 15.2 35.9 16.1 C32 15.5 28.1 15.5 24.2 16.1 C23.8 15.2 23.3 14.1 22.8 13.3 C19.1 13.9 15.6 15 12.3 16.5 C5.7 26.4 3.9 36.1 4.8 45.6 C9.2 48.9 13.5 50.9 17.7 52.2 C18.7 50.8 19.6 49.3 20.4 47.7 C18.9 47.1 17.5 46.4 16.2 45.6 C16.6 45.3 16.9 45 17.2 44.7 C25.3 48.4 34.8 48.4 42.8 44.7 C43.1 45 43.4 45.3 43.8 45.6 C42.5 46.4 41.1 47.1 39.6 47.7 C40.4 49.3 41.3 50.8 42.3 52.2 C46.5 50.9 50.8 48.9 55.2 45.6 C56.3 34.5 53.3 24.9 47.8 16.5 Z M23.3 39.8 C20.8 39.8 18.7 37.5 18.7 34.6 C18.7 31.7 20.7 29.4 23.3 29.4 C25.9 29.4 27.9 31.7 27.9 34.6 C27.9 37.5 25.9 39.8 23.3 39.8 Z M40.7 39.8 C38.2 39.8 36.1 37.5 36.1 34.6 C36.1 31.7 38.1 29.4 40.7 29.4 C43.3 29.4 45.3 31.7 45.3 34.6 C45.3 37.5 43.3 39.8 40.7 39.8 Z" fill="${fg}" transform="translate(2, 0)"/><path d="M16 14 C26 10.5 38 10.5 48 14" stroke="${sub}" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>`,
    Amazon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="${amazonTextColor}" d="M36.4 27.4 C36.4 31.7 36.1 35.3 32.4 38.3 C30.4 39.9 27.9 40.7 25.4 40.7 C20.9 40.7 17.5 38.1 17.5 33.6 C17.5 27.7 22.7 24.3 32.3 24.3 V23.8 C32.3 22 31.2 20.6 28.9 20.6 C26.7 20.6 24.6 21.5 23.5 22.3 C23.1 22.5 22.8 22.4 22.6 22 L21.5 19.3 C21.4 18.9 21.5 18.6 21.9 18.3 C23.9 16.9 27.1 15.9 31.1 15.9 C37.1 15.9 40.7 19.2 40.7 26 V27.4 H36.4 Z M32.3 32.5 V28.9 C26 28.9 21.9 30.6 21.9 34.5 C21.9 36.8 23.6 38.2 25.9 38.2 C28.8 38.2 31 36.2 32.3 32.5 Z"/><path fill="${sub}" transform="translate(0, 2.2)" opacity="0.65" d="M51.5 46.5 C45.4 51 36.5 53.3 28.9 53.3 C18.2 53.3 8.5 49.4 1.3 42.7 C0.7 42.2 1.2 41.4 1.9 41.8 C9.7 46.6 19.7 49.5 29.8 49.5 C36.6 49.5 44.5 47.7 51.7 44.1 C52.8 43.6 53.7 44.7 52.9 46.5 Z"/><path fill="${fg === '#18181b' ? sub : fg}" d="M51.5 46.5 C45.4 51 36.5 53.3 28.9 53.3 C18.2 53.3 8.5 49.4 1.3 42.7 C0.7 42.2 1.2 41.4 1.9 41.8 C9.7 46.6 19.7 49.5 29.8 49.5 C36.6 49.5 44.5 47.7 51.7 44.1 C52.8 43.6 53.7 44.7 52.9 46.5 Z"/><path fill="${fg === '#18181b' ? sub : fg}" d="M53.6 44 C53 43.2 49.6 43.6 48.1 43.8 C47.6 43.9 47.5 43.5 48 43.2 C50.7 41.3 55.1 41.8 55.6 42.5 C56.1 43.1 55.5 47.6 53 49.7 C52.6 50 52.2 49.8 52.4 49.4 C53 47.9 54.3 44.8 53.6 44 Z"/></svg>`,
    TikTok: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M41.5 18.5 C38.8 16.9 37 14 36.8 10.7 H30.5 V40.5 C30.5 43.9 27.8 46.6 24.4 46.6 C21 46.6 18.3 43.9 18.3 40.5 C18.3 37.1 21 34.4 24.4 34.4 C25.1 34.4 25.8 34.5 26.4 34.7 V28.1 C25.7 28 25.1 27.9 24.4 27.9 C17.5 27.9 11.9 33.5 11.9 40.5 C11.9 47.5 17.5 53.1 24.4 53.1 C31.4 53.1 37 47.5 37 40.5 V25.3 C39.7 27.2 43 28.4 46.6 28.5 V22.1 C44.7 22 43 20.6 41.5 18.5 Z" transform="translate(3, 2.5)" fill="${sub}" opacity="0.72"/><path d="M41.5 18.5 C38.8 16.9 37 14 36.8 10.7 H30.5 V40.5 C30.5 43.9 27.8 46.6 24.4 46.6 C21 46.6 18.3 43.9 18.3 40.5 C18.3 37.1 21 34.4 24.4 34.4 C25.1 34.4 25.8 34.5 26.4 34.7 V28.1 C25.7 28 25.1 27.9 24.4 27.9 C17.5 27.9 11.9 33.5 11.9 40.5 C11.9 47.5 17.5 53.1 24.4 53.1 C31.4 53.1 37 47.5 37 40.5 V25.3 C39.7 27.2 43 28.4 46.6 28.5 V22.1 C44.7 22 43 20.6 41.5 18.5 Z" fill="${fg}"/></svg>`,
    X: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M46.5 10 H54 L37.6 28.7 L56.8 54 H41.7 L29.9 38.6 L16.4 54 H8.9 L26.4 34 L8 10 H23.5 L34.2 24.1 Z M43.9 49.5 H48 L21.1 14.3 H16.7 Z" fill-rule="evenodd" fill="${fg}"/><path d="M46.5 10 H54 L47 18 H39.5 Z" fill="${sub}"/></svg>`,
    LinkedIn: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M16 9 H48 C51.9 9 55 12.1 55 16 V48 C55 51.9 51.9 55 48 55 H16 C12.1 55 9 51.9 9 48 V16 C9 12.1 12.1 9 16 9 Z M19.2 15.8 A3.4 3.4 0 1 0 19.2 22.6 A3.4 3.4 0 1 0 19.2 15.8 Z M16.3 25.5 V47 H22.2 V25.5 Z M27 25.5 V47 H32.9 V36.3 C32.9 33.5 34.4 31.8 36.8 31.8 C39.1 31.8 40.3 33.4 40.3 36.3 V47 H46.2 V34.8 C46.2 28.4 42.8 25 38.2 25 C35.3 25 33.5 26.3 32.7 27.6 V25.5 Z" fill="${fg}"/><rect x="29" y="13" width="20" height="4.5" rx="2.25" fill="${sub}"/></svg>`,
    Telegram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M54.2 12.2 L8.5 29.8 C5.4 31 5.4 32.8 7.9 33.6 L19.6 37.3 L46.7 20.2 C48 19.4 49.2 19.8 48.2 20.7 L26.3 40.5 L25.5 52.5 C26.7 52.5 27.2 52 27.9 51.3 L33.6 45.8 L45.4 54.5 C47.6 55.7 49.1 55.1 49.7 52.5 L57.4 16 C58.2 12.8 56.2 11.4 54.2 12.2 Z" fill="${fg}"/><path d="M26.3 40.5 L48.2 20.7 L19.6 37.3 L25.5 52.5 Z" fill="${sub}" opacity="0.55"/></svg>`,
    PayPal: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M27.5 16 H40.5 C46.8 16 51.5 19.2 51.5 25.5 C51.5 32.7 45.7 37.8 38.8 37.8 H34.5 L32 53 H23.5 L27.5 16 Z" fill="${sub}" transform="translate(4, 3)"/><path d="M22.5 11 H36.5 C43.5 11 48.5 14.5 48.5 21.5 C48.5 29.5 42 35 34.5 35 H29.8 L27 51.5 H17.5 L22.5 11 Z M28.3 18.2 L26.5 28.8 H30.8 C34.8 28.8 38.1 26.5 38.1 22.6 C38.1 19.4 35.6 18.2 32.1 18.2 Z" fill-rule="evenodd" fill="${fg}"/></svg>`,
    Spotify: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 8 A24 24 0 1 0 32 56 A24 24 0 1 0 32 8 Z M18.5 24.8 C27.2 22.2 40.8 22.7 49 27.6 C50 28.2 50.3 29.5 49.7 30.5 C49.1 31.5 47.8 31.8 46.8 31.2 C39.5 26.8 27.2 26.4 19.6 28.7 C18.5 29 17.3 28.4 17 27.3 C16.7 26.2 17.3 25.1 18.5 24.8 Z M19.8 33.4 C27.1 31.2 38.2 31.9 45.1 36.1 C46 36.7 46.3 37.9 45.7 38.8 C45.1 39.7 43.9 40 43 39.4 C36.9 35.7 27 35.1 20.8 37 C19.9 37.3 18.9 36.8 18.6 35.8 C18.3 34.9 18.8 33.7 19.8 33.4 Z M21.2 41.3 C27.2 39.5 35.7 40.1 41.4 43.6 C42.1 44 42.4 45 41.9 45.7 C41.4 46.4 40.5 46.7 39.7 46.2 C34.8 43.2 27.3 42.7 22 44.3 C21.2 44.5 20.4 44.1 20.1 43.3 C19.9 42.5 20.4 41.6 21.2 41.3 Z" fill="${fg}"/><path d="M15 16 A24 24 0 0 1 49 16" stroke="${sub}" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>`,
    Pinterest: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 8 A24 24 0 1 0 32 56 A24 24 0 1 0 32 8 Z M26.5 47.8 L29.2 36.5 C28.6 35.3 28.2 33.8 28.2 32.1 C28.2 28.2 30.5 25.3 33.3 25.3 C35.7 25.3 36.8 27.1 36.8 29.2 C36.8 31.6 35.3 35.2 34.5 38.5 C33.8 41.2 35.9 43.4 38.6 43.4 C43.5 43.4 47.3 38.2 47.3 30.8 C47.3 24.2 42.5 19.6 35.8 19.6 C27.9 19.6 23.3 25.5 23.3 31.6 C23.3 34 24.2 36.5 25.3 37.9 C25.6 38.2 25.6 38.5 25.5 38.8 C25.3 39.6 24.8 41.5 24.7 41.9 C24.6 42.4 24.3 42.5 23.8 42.3 C20.4 40.7 18.3 35.8 18.3 31.8 C18.3 23.2 24.5 15.3 36.3 15.3 C45.8 15.3 53.1 22 53.1 31 C53.1 40.4 47.2 48 39 48 C36.2 48 33.6 46.5 32.7 44.8 L31 51.3 C30.4 53.7 28.7 56.6 27.6 58.3 L25.6 57.6 C25.5 54.6 25.8 50.8 26.5 47.8 Z" fill="${fg}"/><path d="M32 8 A24 24 0 0 1 55.2 26" stroke="${sub}" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>`,
    Snapchat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 10 C22 10 19 17.5 19 24.5 V29.5 C16.5 29.2 14.5 30.2 14.5 32 C14.5 34.2 17.5 35.2 19 35.8 C18.2 40.5 14 44.5 9.5 46.2 C8.5 46.6 8.5 48 9.7 48.5 C13.2 50 17.5 50.5 19.5 51.5 C21 52.3 21.5 54 23 54 C25 54 27 52.5 32 52.5 C37 52.5 39 54 41 54 C42.5 54 43 52.3 44.5 51.5 C46.5 50.5 50.8 50 54.3 48.5 C55.5 48 55.5 46.6 54.5 46.2 C50 44.5 45.8 40.5 45 35.8 C46.5 35.2 49.5 34.2 49.5 32 C49.5 30.2 47.5 29.2 45 29.5 V24.5 C45 17.5 42 10 32 10 Z" transform="translate(2.5, 2)" fill="${sub}" opacity="0.65"/><path d="M32 10 C22 10 19 17.5 19 24.5 V29.5 C16.5 29.2 14.5 30.2 14.5 32 C14.5 34.2 17.5 35.2 19 35.8 C18.2 40.5 14 44.5 9.5 46.2 C8.5 46.6 8.5 48 9.7 48.5 C13.2 50 17.5 50.5 19.5 51.5 C21 52.3 21.5 54 23 54 C25 54 27 52.5 32 52.5 C37 52.5 39 54 41 54 C42.5 54 43 52.3 44.5 51.5 C46.5 50.5 50.8 50 54.3 48.5 C55.5 48 55.5 46.6 54.5 46.2 C50 44.5 45.8 40.5 45 35.8 C46.5 35.2 49.5 34.2 49.5 32 C49.5 30.2 47.5 29.2 45 29.5 V24.5 C45 17.5 42 10 32 10 Z" fill="${fg}"${snapStroke}/></svg>`,
    Maps: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 9 C21 9 13 17.5 13 28.5 C13 40.5 27.5 51.5 30.8 53.7 C31.5 54.2 32.5 54.2 33.2 53.7 C36.5 51.5 51 40.5 51 28.5 C51 17.5 43 9 32 9 Z M32 20 A7.5 7.5 0 1 0 32 35 A7.5 7.5 0 1 0 32 20 Z" fill="${fg}"/><path d="M32 9 C43 9 51 17.5 51 28.5 C51 35 45 41.5 39.5 47 L22 14 C25 10.8 28.3 9 32 9 Z" fill="${sub}" opacity="0.55"/></svg>`,
    Play: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M13 10.5 C12.1 11.4 11.6 12.8 11.6 14.6 V49.4 C11.6 51.2 12.1 52.6 13 53.5 L35.5 32 Z" fill="${fg}"/><path d="M13 10.5 L35.5 32 L43 24.5 L16.2 9.4 C14.9 8.7 13.7 9.3 13 10.5 Z" fill="${sub}"/><path d="M43 24.5 L35.5 32 L43 39.5 L51.4 34.8 C53.4 33.6 53.4 30.4 51.4 29.2 Z" fill="${sub}" opacity="0.85"/><path d="M13 53.5 C13.7 54.7 14.9 55.3 16.2 54.6 L43 39.5 L35.5 32 Z" fill="${fg}" opacity="0.85"/></svg>`,
    Gmail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M8 19.5 V46.5 C8 48.7 9.8 50.5 12 50.5 H18.5 V31.5 L32 41.5 L45.5 31.5 V50.5 H52 C54.2 50.5 56 48.7 56 46.5 V19.5 C56 15.1 51 12.6 47.5 15.2 L32 26.8 L16.5 15.2 C13 12.6 8 15.1 8 19.5 Z" fill="${fg}"/><path d="M18.5 31.5 L32 41.5 L45.5 31.5 V26.8 L32 36.8 L18.5 26.8 Z" fill="${sub}"/></svg>`,
    Vimeo: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M55.5 22.3 C55.3 27.4 51.7 34.4 44.9 43.3 C37.8 52.6 31.8 57.2 26.9 57.2 C23.9 57.2 21.3 54.4 19.2 48.8 L15 33.4 C13.5 27.8 11.8 25 10 25 C9.6 25 8.3 25.8 5.9 27.5 L3.5 24.3 C6.1 22 8.7 19.7 11.1 17.5 C14.5 14.5 17.1 13 18.8 12.8 C22.8 12.4 25.3 15.2 26.2 21.1 C27.2 27.5 27.9 31.5 28.3 33.1 C29.5 38.4 30.8 41.1 32.2 41.1 C33.3 41.1 34.9 39.4 37.1 35.9 C39.3 32.4 40.4 29.8 40.6 28 C40.9 25 39.7 23.5 37.1 23.5 C35.9 23.5 34.6 23.8 33.3 24.4 C35.9 16 40.7 11.9 47.9 12.1 C53.2 12.2 55.8 15.6 55.5 22.3 Z" fill="${fg}"/><path d="M33.3 24.4 C35.9 16 40.7 11.9 47.9 12.1 C52 12.2 54.5 14.2 55.2 18.2 C51 19 46.5 20.5 40.6 28 C40.9 25 39.7 23.5 37.1 23.5 C35.9 23.5 34.6 23.8 33.3 24.4 Z" fill="${sub}" opacity="0.65"/></svg>`,
    WeChat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M24.2 12 C13.6 12 5 19.2 5 28 C5 32.8 7.5 37.1 11.5 40.1 L10.3 44.5 L15.5 41.5 C17.3 42.1 19.2 42.5 21.2 42.6 C21 37.8 24.8 32.2 31.5 28.5 C35.2 26.5 39.5 25.8 43.4 26.2 C42.2 18.2 34.1 12 24.2 12 Z M18 20.5 A2.5 2.5 0 1 0 18 25.5 A2.5 2.5 0 1 0 18 20.5 Z M30.5 20.5 A2.5 2.5 0 1 0 30.5 25.5 A2.5 2.5 0 1 0 30.5 20.5 Z" fill="${fg}"/><path fill-rule="evenodd" d="M41.5 28 C32.4 28 25 34.1 25 41.6 C25 49.1 32.4 55.2 41.5 55.2 C43.5 55.2 45.4 54.9 47.2 54.3 L51.8 56.8 L50.7 52.7 C54.1 50 56.2 46 56.2 41.6 C56.2 34.1 49.7 28 41.5 28 Z M35.5 35.5 A2.2 2.2 0 1 0 35.5 39.9 A2.2 2.2 0 1 0 35.5 35.5 Z M46.5 35.5 A2.2 2.2 0 1 0 46.5 39.9 A2.2 2.2 0 1 0 46.5 35.5 Z" fill="${sub}"/></svg>`,
    Yelp: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M29.8 28.5 L20.4 12.2 C19.5 10.6 20.4 8.5 22.3 8.1 L28.2 7 C30.1 6.7 31.8 8.2 31.8 10.1 V27.5 C31.8 29.1 30.5 29.6 29.8 28.5 Z" fill="${fg}"/><path d="M35.5 29.2 L47.2 19.6 C48.6 18.4 50.8 19 51.4 20.8 L53.2 26.2 C53.8 28 52.5 29.8 50.6 30 L36.1 31.5 C34.8 31.6 34.5 30.1 35.5 29.2 Z" fill="${sub}"/><path d="M36.3 35.2 L50.2 39.2 C52 39.7 53 41.7 52.1 43.4 L49.3 48.4 C48.3 50.1 46.1 50.4 44.8 49 L35 37.5 C34.2 36.6 35.1 34.9 36.3 35.2 Z" fill="${fg}"/><path d="M29.6 36.8 L28.2 51.3 C28 53.2 26.1 54.4 24.3 53.8 L18.9 52 C17.1 51.4 16.4 49.2 17.5 47.7 L26.9 35.9 C27.8 34.8 29.7 35.4 29.6 36.8 Z" fill="${sub}"/><path d="M26 32.8 L11.4 33.8 C9.5 33.9 8.1 32.2 8.4 30.3 L9.4 24.6 C9.7 22.7 11.7 21.7 13.4 22.5 L26.4 29.8 C27.6 30.5 27.3 32.7 26 32.8 Z" fill="${fg}"/></svg>`,
    Forms: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M14 8 H38 V16 C38 18.2 39.8 20 42 20 H50 V52 C50 54.2 48.2 56 46 56 H14 C11.8 56 10 54.2 10 52 V12 C10 9.8 11.8 8 14 8 Z M19 25 A2.5 2.5 0 1 0 19 30 A2.5 2.5 0 1 0 19 25 Z M25.5 26 C24.7 26 24 26.7 24 27.5 C24 28.3 24.7 29 25.5 29 H41.5 C42.3 29 43 28.3 43 27.5 C43 26.7 42.3 26 41.5 26 Z M19 34 A2.5 2.5 0 1 0 19 39 A2.5 2.5 0 1 0 19 34 Z M25.5 35 C24.7 35 24 35.7 24 36.5 C24 37.3 24.7 38 25.5 38 H41.5 C42.3 38 43 37.3 43 36.5 C43 35.7 42.3 35 41.5 35 Z M19 43 A2.5 2.5 0 1 0 19 48 A2.5 2.5 0 1 0 19 43 Z M25.5 44 C24.7 44 24 44.7 24 45.5 C24 46.3 24.7 47 25.5 47 H41.5 C42.3 47 43 46.3 43 45.5 C43 44.7 42.3 44 41.5 44 Z" fill="${fg}"/><path d="M40 8 L50 18 H42 C40.9 18 40 17.1 40 16 Z" fill="${sub}"/></svg>`,
    Netflix: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="15" y="10" width="11" height="44" rx="2" fill="${sub}"/><rect x="38" y="10" width="11" height="44" rx="2" fill="${sub}"/><polygon points="15,10 26,10 49,54 38,54" fill="${fg}"/></svg>`,
    Twitch: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M17 9 L10 17 V48 H21 V55 L28 48 H36 L52 33 V9 Z M46 30 L38 38 H28 L22 44 V38 H16 V15 H46 Z" fill="${fg}"/><rect x="26" y="21" width="4.5" height="12" rx="1.5" fill="${sub}"/><rect x="36" y="21" width="4.5" height="12" rx="1.5" fill="${sub}"/></svg>`,
    GitHub: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 8 C18.7 8 8 18.7 8 32 C8 42.6 14.9 51.6 24.4 54.8 C25.6 55 26 54.3 26 53.6 C26 53 26 51.5 26 49.5 C19.3 51 17.9 46.3 17.9 46.3 C16.8 43.5 15.2 42.8 15.2 42.8 C13 41.3 15.4 41.3 15.4 41.3 C17.8 41.5 19.1 43.8 19.1 43.8 C21.2 47.5 24.7 46.4 26.1 45.8 C26.3 44.2 26.9 43.2 27.6 42.6 C22.3 42 16.7 39.9 16.7 30.7 C16.7 28.1 17.6 25.9 19.2 24.2 C18.9 23.6 18.1 21.1 19.4 17.8 C19.4 17.8 21.4 17.2 26 20.3 C27.9 19.8 30 19.5 32 19.5 C34 19.5 36.1 19.8 38 20.3 C42.6 17.2 44.6 17.8 44.6 17.8 C45.9 21.1 45.1 23.6 44.8 24.2 C46.4 25.9 47.3 28.1 47.3 30.7 C47.3 39.9 41.7 42 36.4 42.6 C37.2 43.3 38 44.8 38 47 C38 50.2 38 52.8 38 53.6 C38 54.3 38.4 55 39.6 54.8 C49.1 51.6 56 42.6 56 32 C56 18.7 45.3 8 32 8 Z" fill="${fg}"/><path d="M16 14 A24 24 0 0 1 48 14" stroke="${sub}" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>`,
    Reddit: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill-rule="evenodd" d="M32 8 A24 24 0 1 0 32 56 A24 24 0 1 0 32 8 Z M40.8 14.4 C43 14.4 44.8 16.2 44.8 18.4 C44.8 20.6 43 22.4 40.8 22.4 C38.9 22.4 37.3 21.1 36.9 19.3 C34.6 19.6 32.8 21.6 32.8 24 C36.4 24.1 39.6 25.1 42.2 26.7 C43.1 26 44.3 25.6 45.6 25.6 C48.7 25.6 51.2 28.1 51.2 31.2 C51.2 33.4 49.9 35.4 48 36.3 C47.8 42.8 40.7 48 32 48 C23.3 48 16.2 42.8 16 36.3 C14.1 35.4 12.8 33.4 12.8 31.2 C12.8 28.1 15.3 25.6 18.4 25.6 C19.7 25.6 20.9 26 21.8 26.7 C24.4 25.1 27.6 24.1 31.2 24 C31.2 20.7 33.7 17.9 37 17.6 C37.4 15.8 38.9 14.4 40.8 14.4 Z M24.6 31.2 A2.8 2.8 0 1 0 24.6 36.8 A2.8 2.8 0 1 0 24.6 31.2 Z M39.4 31.2 A2.8 2.8 0 1 0 39.4 36.8 A2.8 2.8 0 1 0 39.4 31.2 Z M26 41.2 C28.1 42.8 35.9 42.8 38 41.2 C38.7 40.7 39.6 41.3 39.2 42.1 C38 44.2 35.2 45.4 32 45.4 C28.8 45.4 26 44.2 24.8 42.1 C24.4 41.3 25.3 40.7 26 41.2 Z" fill="${fg}"/><circle cx="40.8" cy="18.4" r="3.4" fill="${sub}"/><path d="M13 46 A24 24 0 0 0 51 46" stroke="${sub}" stroke-width="3.6" stroke-linecap="round" fill="none"/></svg>`,
  };

  if (variant === "classic") {
    const classicSvgs: Record<string, string> = {
    Link: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/><line x1="8.5" y1="15.5" x2="15.5" y2="8.5"/></svg>`,
    Location: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
    WiFi: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>`,
    Vcard: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3.5" width="18" height="17" rx="2.5"/><circle cx="8.5" cy="9.5" r="2.5"/><path d="M5.5 16.5a3 3 0 0 1 6 0"/><line x1="14" y1="8.5" x2="18" y2="8.5"/><line x1="14" y1="12.5" x2="18" y2="12.5"/><line x1="14" y1="16.5" x2="17" y2="16.5"/></svg>`,
    Email: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    Scan: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M3 17v2a2 2 0 0 1 2 2h2"/><rect x="7" y="7" width="10" height="10" rx="1.5"/><line x1="7" y1="12" x2="17" y2="12"/></svg>`,
    Phone: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    WhatsApp: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>`,
    Instagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`,
    Facebook: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`,
    YouTube: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/></svg>`,
    Coffee: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg>`,
    Shopping: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
    Music: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    Globe: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/></svg>`,
    Heart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
    Star: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    Calendar: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/></svg>`,
    Payment: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>`,
    Store: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    Chat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    App: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>`,
    Discord: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/></svg>`,
    Amazon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><path fill="${brandOrCustomColor}" d="M337.8 304.5c-42.5 31.4-104.2 47.7-157.4 47.7-74.4 0-141.6-27.7-192-74-4-3.7-.4-8.8 4.3-5.9 54.4 33.3 124 53.4 194.5 53.4 47.2 0 102.3-12.2 152.1-37.4 7.6-3.8 14.1 3.9 8.5 16.2z"/><path fill="${brandOrCustomColor}" d="M352.5 287.4c-4.2-5.4-27.8-2.6-38.4-1.3-3.2.4-3.7-2.3-.8-4.4 18.7-13.4 49.3-9.5 52.8-5.1 3.5 4.5-1 35.3-18.4 49.9-2.7 2.3-5.4.8-4.2-2.3 3.9-10.4 13.2-31.4 8.9-36.8z"/><path fill="${amazonTextColor}" d="M211.8 142.1c0 30.1-2.3 54.9-27.8 75.8-13.7 11.2-31 16.8-48.4 16.8-31 0-54.8-18.4-54.8-49.3 0-41.2 36.3-64.8 102.6-64.8v-3.7c0-12.7-7.2-22.1-23.7-22.1-15.1 0-29.4 5.9-37.5 11.7-2.3 1.7-4.7.7-5.9-1.9l-7.7-18.8c-1-2.5.2-4.9 2.7-6.7 13.7-10.1 36-16.7 64-16.7 41.5 0 66.5 22.8 66.5 69.7v10.2zm-28.5 35.2v-24.5c-43.5 0-72.2 11.7-72.2 38.6 0 16.1 11.7 25.5 27.8 25.5 19.8 0 35.7-13.8 44.4-39.6z"/></svg>`,
    TikTok: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1z"/></svg>`,
    X: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
    LinkedIn: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2v-8.37H6.46M7.83 6.46a1.64 1.64 0 0 0-1.64 1.64 1.64 1.64 0 0 0 1.64 1.65 1.64 1.64 0 0 0 1.64-1.65 1.64 1.64 0 0 0-1.64-1.64Z"/></svg>`,
    Telegram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M20.665 3.717l-17.73 6.837c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42l10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001l-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15l4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z"/></svg>`,
    PayPal: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M10.15 3.337h4.88c2.91 0 5.16 1.41 5.16 4.3 0 3.37-2.67 5.76-5.83 5.76h-1.95l-1.12 7.15H7.72l2.43-17.21zm2.34 3.01l-.78 5.02h1.69c1.69 0 3.01-.98 3.01-2.61 0-1.61-1.27-2.41-2.73-2.41h-1.19z"/></svg>`,
    Spotify: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M12 2C6.477 2 2 6.477 2 12c0 5.523 4.477 10 10 10 5.523 0 10-4.477 10-10 0-5.523-4.477-10-10-10zm4.586 14.424c-.18.295-.563.387-.857.207-2.35-1.434-5.305-1.76-8.786-.963-.335.077-.67-.133-.746-.469-.077-.335.132-.67.468-.746 3.808-.87 7.076-.5 9.713 1.114.294.18.386.563.208.857zm1.223-2.723c-.226.367-.7.482-1.066.257-2.686-1.65-6.78-2.13-9.965-1.166-.412.125-.848-.106-.973-.517-.125-.412.106-.848.517-.973 3.654-1.106 8.163-.572 11.23 1.332.366.225.481.698.257 1.067zm.104-2.831C14.692 8.95 8.525 8.75 4.965 9.832c-.493.15-.1019-.126-1.167-.62-.15-.494.126-1.019.62-1.167 4.086-1.24 10.87-1.015 14.484 1.13.442.262.588.832.326 1.274-.262.443-.832.588-1.325.326z"/></svg>`,
    Pinterest: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M9.04 21.5c-.16.69-.72 1.67-1.12 2.29-.07-.63-.13-1.6.03-2.29l1.4-5.94s-.36-.72-.36-1.78c0-1.66.97-2.91 2.17-2.91 1.02 0 1.52.77 1.52 1.69 0 1.03-.65 2.57-.99 3.99-.29 1.19.6 2.17 1.78 2.17 2.13 0 3.77-2.25 3.77-5.49 0-2.86-2.06-4.87-5.01-4.87-3.41 0-5.41 2.56-5.41 5.2 0 1.03.39 2.14.89 2.74.1.12.11.23.08.35-.09.37-.29 1.2-.33 1.36-.05.23-.17.27-.4.17-1.5-.69-2.43-2.88-2.43-4.65 0-3.78 2.75-7.25 7.92-7.25 4.16 0 7.39 2.97 7.39 6.92 0 4.14-2.61 7.46-6.23 7.46-1.21 0-2.35-.63-2.76-1.38l-.75 2.85z"/></svg>`,
    Snapchat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="${color}" stroke="#000000" stroke-width="1.1" stroke-linejoin="round" d="M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z"/></svg>`,
    Maps: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M19.527 4.799c1.212 2.608.937 5.678-.405 8.173-1.101 2.047-2.744 3.74-4.098 5.614-.619.858-1.244 1.75-1.669 2.727-.141.325-.263.658-.383.992-.121.333-.224.673-.34 1.008-.109.314-.236.684-.627.687h-.007c-.466-.001-.579-.53-.695-.887-.284-.874-.581-1.713-1.019-2.525-.51-.944-1.145-1.817-1.79-2.671L19.527 4.799zM8.545 7.705l-3.959 4.707c.724 1.54 1.821 2.863 2.871 4.18.247.31.494.622.737.936l4.984-5.925-.029.01c-1.741.601-3.691-.291-4.392-1.987a3.377 3.377 0 0 1-.209-.716c-.063-.437-.077-.761-.004-1.198l.001-.007zM5.492 3.149l-.003.004c-1.947 2.466-2.281 5.88-1.117 8.77l4.785-5.689-.058-.05-3.607-3.035zM14.661.436l-3.838 4.563a.295.295 0 0 1 .027-.01c1.6-.551 3.403.15 4.22 1.626.176.319.323.683.377 1.045.068.446.085.773.012 1.22l-.003.016 3.836-4.561A8.382 8.382 0 0 0 14.67.439l-.009-.003zM9.466 5.868L14.162.285l-.047-.012A8.31 8.31 0 0 0 11.986 0a8.439 8.439 0 0 0-6.169 2.766l-.016.018 3.665 3.084z"/></svg>`,
    Play: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z"/></svg>`,
    Gmail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z"/></svg>`,
    Vimeo: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M23.9765 6.4168c-.105 2.338-1.739 5.5429-4.894 9.6088-3.2679 4.247-6.0258 6.3699-8.2898 6.3699-1.409 0-2.578-1.294-3.553-3.881l-1.9179-7.1138c-.719-2.584-1.488-3.878-2.312-3.878-.179 0-.806.378-1.8809 1.132l-1.129-1.457a315.06 315.06 0 003.501-3.1279c1.579-1.368 2.765-2.085 3.5539-2.159 1.867-.18 3.016 1.1 3.447 3.838.465 2.953.789 4.789.971 5.5069.5389 2.45 1.1309 3.674 1.7759 3.674.502 0 1.256-.796 2.265-2.385 1.004-1.589 1.54-2.797 1.612-3.628.144-1.371-.395-2.061-1.614-2.061-.574 0-1.167.121-1.777.391 1.186-3.8679 3.434-5.7568 6.7619-5.6368 2.4729.06 3.6279 1.664 3.4929 4.7969z"/></svg>`,
    WeChat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18zm5.34 2.867c-1.797-.052-3.746.512-5.28 1.786-1.72 1.428-2.687 3.72-1.78 6.22.942 2.453 3.666 4.229 6.884 4.229.826 0 1.622-.12 2.361-.336a.722.722 0 0 1 .598.082l1.584.926a.272.272 0 0 0 .14.047c.134 0 .24-.111.24-.247 0-.06-.023-.12-.038-.177l-.327-1.233a.582.582 0 0 1-.023-.156.49.49 0 0 1 .201-.398C23.024 18.48 24 16.82 24 14.98c0-3.21-2.931-5.837-6.656-6.088V8.89c-.135-.01-.27-.027-.407-.03zm-2.53 3.274c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.97-.982zm4.844 0c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982z"/></svg>`,
    Yelp: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="m7.6885 15.1415-3.6715.8483c-.3769.0871-.755.183-1.1452.155-.2611-.0188-.5122-.0414-.7606-.213a1.179 1.179 0 0 1-.331-.3594c-.3486-.5519-.3656-1.3661-.3697-2.0004a6.2874 6.2874 0 0 1 .3314-2.0642 1.857 1.857 0 0 1 .1073-.2474 2.3426 2.3426 0 0 1 .1255-.2165 2.4572 2.4572 0 0 1 .1563-.1975 1.1736 1.1736 0 0 1 .399-.2831 1.082 1.082 0 0 1 .4592-.0837c.2355.0016.5139.052.91.1734.0555.0191.1237.0382.1856.0572.3277.1013.7048.2404 1.1499.3987.6863.2404 1.3663.487 2.0463.7397l1.2117.4423c.2217.0807.4363.18.6412.297.174.0984.3273.2298.4512.387a1.217 1.217 0 0 1 .192.4309 1.2205 1.2205 0 0 1-.872 1.4522c-.0468.0151-.0852.0239-.1085.0293l-1.105.2553-.0031-.001zM18.8208 7.565a1.8506 1.8506 0 0 0-.2042-.1754 2.4082 2.4082 0 0 0-.2077-.1394 2.3607 2.3607 0 0 0-.2269-.109 1.1705 1.1705 0 0 0-.482-.0796 1.0862 1.0862 0 0 0-.4498.1263c-.2107.1048-.4388.2732-.742.5551-.042.0417-.0947.0886-.142.133-.2502.2351-.5286.5252-.8599.863a114.6363 114.6363 0 0 0-1.5166 1.5629l-.8962.9293a4.1897 4.1897 0 0 0-.4466.5483 1.541 1.541 0 0 0-.2364.5459 1.2199 1.2199 0 0 0 .0107.4518l.0046.02a1.218 1.218 0 0 0 1.4184.923 1.162 1.162 0 0 0 .1105-.0213l4.7781-1.104c.3766-.087.7587-.1667 1.097-.3631.2269-.1316.4428-.262.5909-.5252a1.1793 1.1793 0 0 0 .1405-.4683c.0733-.6512-.2668-1.3908-.5403-1.963a6.2792 6.2792 0 0 0-1.2001-1.7103zM8.9703.0754a8.6724 8.6724 0 0 0-.83.1564c-.2754.066-.548.1383-.8146.2236-.868.2844-2.0884.8063-2.295 1.8065-.1165.5655.1595 1.1439.3737 1.66.2595.6254.614 1.1889.9373 1.7777.8543 1.5545 1.7245 3.0993 2.5922 4.6457.259.4617.5416 1.0464 1.043 1.2856a1.058 1.058 0 0 0 .1013.0383c.2248.0851.4699.1016.7041.0471a4.3015 4.3015 0 0 0 .0418-.0097 1.2136 1.2136 0 0 0 .5658-.3397 1.1033 1.1033 0 0 0 .079-.0822c.3463-.435.3454-1.0833.3764-1.6134.1042-1.771.2139-3.5423.3009-5.3142.0332-.6712.1055-1.3333.0655-2.0096-.0328-.5579-.0368-1.1984-.3891-1.6563-.6218-.8073-1.9476-.741-2.8523-.6158zm2.084 15.9505a1.1053 1.1053 0 0 0-1.2306-.4145 1.1398 1.1398 0 0 0-.1526.0633 1.4806 1.4806 0 0 0-.2171.1354c-.1992.1475-.3668.3392-.5196.5315-.0386.049-.074.1143-.12.1562l-.7686 1.0573a113.9168 113.9168 0 0 0-1.2913 1.789c-.278.3895-.5184.7184-.7083 1.0094-.036.0547-.0734.116-.1075.1647-.2277.3522-.3566.6092-.4228.8381a1.0945 1.0945 0 0 0-.046.4721c.0211.1655.0768.3246.1635.467.046.0715.0957.1406.1487.207a2.334 2.334 0 0 0 .1754.1825 1.843 1.843 0 0 0 .2108.1732c.5304.369 1.1112.6342 1.722.8391a6.0958 6.0958 0 0 0 1.5716.3004c.091.0046.1821.0025.2728-.006a2.3878 2.3878 0 0 0 .2506-.0351 2.3862 2.3862 0 0 0 .2447-.071 1.1927 1.1927 0 0 0 .4175-.2658c.1127-.113.1994-.249.2541-.3989.0889-.2214.1473-.5026.1857-.92.0034-.0593.0118-.1305.0177-.1958.0304-.3463.0443-.7531.0666-1.2315.0375-.7357.067-1.4681.0903-2.2026 0 0 .0495-1.3053.0494-1.306.0113-.3008.002-.6342-.0814-.9336a1.396 1.396 0 0 0-.1756-.4054zm8.6754 2.0439c-.1605-.176-.3878-.3514-.7462-.5682-.0518-.0288-.1124-.0674-.1684-.1009-.2985-.1795-.658-.3684-1.078-.5965a120.7615 120.7615 0 0 0-1.9427-1.042l-1.1515-.6107c-.0597-.0175-.1203-.0607-.1766-.0878-.2212-.1058-.4558-.2045-.6992-.2498a1.4915 1.4915 0 0 0-.2545-.0265 1.1527 1.1527 0 0 0-.1648.01 1.1077 1.1077 0 0 0-.9227.9133 1.4186 1.4186 0 0 0 .0159.439c.0563.3065.1932.6096.3346.875l.615 1.1526c.3422.65.6884 1.2963 1.0435 1.9406.229.4202.4196.7799.5982 1.078.0338.056.0721.1163.1011.1682.2173.3584.392.584.569.7458.1146.1107.252.195.4026.247.1583.0525.326.071.4919.0546a2.368 2.368 0 0 0 .251-.0435c.0817-.022.1622-.048.241-.0784a1.863 1.863 0 0 0 .2475-.1143 6.1018 6.1018 0 0 0 1.2818-.9597c.4596-.4522.8659-.9454 1.182-1.51.044-.08.0819-.163.1138-.2483a2.49 2.49 0 0 0 .0773-.2411c.0186-.083.033-.1669.0429-.2513a1.188 1.188 0 0 0-.0565-.491 1.0933 1.0933 0 0 0-.248-.4041zm2.86 3.742a.8523.8523 0 0 1-.111.4236c-.074.132-.178.2377-.3115.3172a.8428.8428 0 0 1-.4385.119.847.847 0 0 1-.4373-.1179.8526.8526 0 0 1-.3125-.3171.8548.8548 0 0 1-.111-.4248c0-.1526.038-.2958.1143-.4294a.8405.8405 0 0 1 .315-.3159.849.849 0 0 1 .4315-.1156.8514.8514 0 0 1 .4294.1144.84.84 0 0 1 .316.3148.8494.8494 0 0 1 .1156.4317zm-.1202 0c0-.1328-.0332-.256-.0996-.3698s-.1564-.2038-.2702-.2702a.7125.7125 0 0 0-.371-.1007.7204.7204 0 0 0-.3698.0996.7487.7487 0 0 0-.2713.2702.7181.7181 0 0 0-.0996.3709c0 .132.0332.2557.0996.371a.7355.7355 0 0 0 .2713.2713.7354.7354 0 0 0 .3698.0985.7205.7205 0 0 0 .3698-.0996.7423.7423 0 0 0 .2702-.2691.7186.7186 0 0 0 .1008-.3721zm-.577.0584.2724.4522h-.1922l-.237-.4052h-.1546v.4052h-.1695v-1.02h.2988c.1268 0 .2195.0247.2783.0744.0595.0496.0892.1252.0892.2267a.2785.2785 0 0 1-.0492.1625c-.032.0466-.0775.0813-.1362.1042zm-.0412-.1408a.1532.1532 0 0 0 .056-.1214c0-.0573-.0164-.0981-.0491-.1225-.0329-.0251-.0847-.0377-.1557-.0377h-.1214v.3285h.1237c.061 0 .1098-.0157.1465-.047z"/></svg>`,
    Forms: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M14.727 6h6l-6-6v6zm0 .727H14V0H4.91c-.905 0-1.637.732-1.637 1.636v20.728c0 .904.732 1.636 1.636 1.636h14.182c.904 0 1.636-.732 1.636-1.636V6.727h-6zM7.91 17.318a.819.819 0 1 1 .001-1.638.819.819 0 0 1 0 1.638zm0-3.273a.819.819 0 1 1 .001-1.637.819.819 0 0 1 0 1.637zm0-3.272a.819.819 0 1 1 .001-1.638.819.819 0 0 1 0 1.638zm9 6.409h-6.818v-1.364h6.818v1.364zm0-3.273h-6.818v-1.364h6.818v1.364zm0-3.273h-6.818V9.273h6.818v1.363z"/></svg>`,
    Docs: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M14.727 6.727H14V0H4.91c-.905 0-1.637.732-1.637 1.636v20.728c0 .904.732 1.636 1.636 1.636h14.182c.904 0 1.636-.732 1.636-1.636V6.727h-6zm-.545 10.455H7.09v-1.364h7.09v1.364zm2.727-3.273H7.091v-1.364h9.818v1.364zm0-3.273H7.091V9.273h9.818v1.363zM14.727 6h6l-6-6v6z"/></svg>`,
    ScanMe: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M3 17v2a2 2 0 0 1 2 2h2" stroke-width="2"/><path d="M7.8 7.4H5.8a.9.9 0 0 0 0 1.8h1.4a.9.9 0 0 1 0 1.8H5.2M11.5 7.4h-1.5a1.5 1.5 0 0 0 0 3.6h1.5M13 11l1.2-3.6 1.2 3.6M13.4 9.8h2M17 11V7.4l2.5 3.6V7.4" stroke-width="1.6"/><path d="M7.5 16.6v-3.6l2.5 2.4 2.5-2.4v3.6M17.5 13h-2.5v3.6h2.5M15 14.8h1.8" stroke-width="1.7"/></svg>`,
    PDF: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM14 11h1V8.5h-1V11zM6 20V6H4v14c0 1.1.9 2 2 2h14v-2H6z"/></svg>`,
    Netflix: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="m5.398 0 8.348 23.602c2.346.059 4.856.398 4.856.398L10.113 0H5.398zm8.489 0v9.172l4.715 13.33V0h-4.715zM5.398 1.5V24c1.873-.225 2.81-.312 4.715-.398V14.83L5.398 1.5z"/></svg>`,
    Twitch: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"/></svg>`,
    GitHub: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>`,
    Reddit: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}"><path d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z"/></svg>`,
    };
    return classicSvgs[name] || iconSvgs[name] || null;
  }

  return iconSvgs[name] || null;
}

/**
 * Resolves the foreground accent hex for halftone logo & monogram masks.
 */
export function resolveHalftoneMaskAccentHex(options: {
  maskType: "logo" | "monogram";
  logoName?: string;
  colorMode?: "brand" | "custom" | "match_dots";
  customColor?: string;
  dotsColor?: string;
}): string {
  const mode = options.colorMode || "brand";
  if (mode === "match_dots") {
    return options.dotsColor?.startsWith("#") ? options.dotsColor : "#18181b";
  }
  if (mode === "custom") {
    return options.customColor?.startsWith("#") ? options.customColor : "#6366f1";
  }
  if (options.maskType === "logo" && options.logoName) {
    return PRESET_LOGO_BRAND_COLORS[options.logoName] || "#6366f1";
  }
  return options.customColor?.startsWith("#") ? options.customColor : "#6366f1";
}
