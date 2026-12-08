import {
  PRESET_LOGO_BRAND_COLORS,
  PRESET_LOGO_SOFT_COLORS,
  getPresetLogoSvgString,
  tintHex,
} from '@/data/presetLogoSvgs';

export { PRESET_LOGO_BRAND_COLORS, PRESET_LOGO_SOFT_COLORS };


// Common color for previews
const COLOR = "currentColor";

/** Helper to draw a 3x3 grid of dots */
export function DotPreview({ styleName }: { styleName: string }) {
  // We map the style to an SVG representation.
  // For complex styles, we fall back to a generic rounded box if we don't have an exact match.
  
  const renderDot = (cx: number, cy: number) => {
    switch (styleName) {
      case 'square':
        return <rect x={cx - 10} y={cy - 10} width="20" height="20" fill={COLOR} />;
      case 'circle':
        return <circle cx={cx} cy={cy} r="10" fill={COLOR} />;
      case 'rounded':
      case 'rounded_plus':
      case 'squircle':
        return <rect x={cx - 10} y={cy - 10} width="20" height="20" rx="6" ry="6" fill={COLOR} />;
      case 'diamond':
      case 'rhombus':
        return <polygon points={`${cx},${cy - 10} ${cx + 10},${cy} ${cx},${cy + 10} ${cx - 10},${cy}`} fill={COLOR} />;
      case 'star':
        return (
          <polygon 
            points={`${cx},${cy - 10} ${cx + 3},${cy - 3} ${cx + 10},${cy - 3} ${cx + 4},${cy + 2} ${cx + 6},${cy + 9} ${cx},${cy + 5} ${cx - 6},${cy + 9} ${cx - 4},${cy + 2} ${cx - 10},${cy - 3} ${cx - 3},${cy - 3}`}
            fill={COLOR} 
          />
        );
      case 'cross':
      case 'plus':
      case 'medical_cross':
        return (
          <path d={`M ${cx - 3} ${cy - 10} L ${cx + 3} ${cy - 10} L ${cx + 3} ${cy - 3} L ${cx + 10} ${cy - 3} L ${cx + 10} ${cy + 3} L ${cx + 3} ${cy + 3} L ${cx + 3} ${cy + 10} L ${cx - 3} ${cy + 10} L ${cx - 3} ${cy + 3} L ${cx - 10} ${cy + 3} L ${cx - 10} ${cy - 3} L ${cx - 3} ${cy - 3} Z`} fill={COLOR} />
        );
      case 'hexagon':
        return <polygon points={`${cx},${cy - 10} ${cx + 9},${cy - 5} ${cx + 9},${cy + 5} ${cx},${cy + 10} ${cx - 9},${cy + 5} ${cx - 9},${cy - 5}`} fill={COLOR} />;
      case 'octagon':
        return <polygon points={`${cx - 4},${cy - 10} ${cx + 4},${cy - 10} ${cx + 10},${cy - 4} ${cx + 10},${cy + 4} ${cx + 4},${cy + 10} ${cx - 4},${cy + 10} ${cx - 10},${cy + 4} ${cx - 10},${cy - 4}`} fill={COLOR} />;
      case 'heart':
        return <path d={`M ${cx} ${cy+5} C ${cx} ${cy+5} ${cx-12} ${cy-2} ${cx-10} ${cy-8} C ${cx-8} ${cy-14} ${cx} ${cy-10} ${cx} ${cy-6} C ${cx} ${cy-10} ${cx+8} ${cy-14} ${cx+10} ${cy-8} C ${cx+12} ${cy-2} ${cx} ${cy+5} ${cx} ${cy+5} Z`} fill={COLOR} />;
      case 'vertical_bars':
        return <rect x={cx - 4} y={cy - 12} width="8" height="24" rx="2" fill={COLOR} />;
      case 'horizontal_bars':
        return <rect x={cx - 12} y={cy - 4} width="24" height="8" rx="2" fill={COLOR} />;
      default:
        // Generic fallback shape
        return <circle cx={cx} cy={cy} r="8" fill={COLOR} className="opacity-80" />;
    }
  };

  return (
    <svg width="100%" height="100%" viewBox="0 0 100 100" className="text-primary max-w-[60px] max-h-[60px]">
      {/* 3x3 Grid */}
      {[20, 50, 80].map((cy) => 
        [20, 50, 80].map((cx) => (
          <g key={`${cx}-${cy}`}>
            {renderDot(cx, cy)}
          </g>
        ))
      )}
    </svg>
  );
}

/** Helper to draw an eye frame and eye center together */
export function EyePreview({ frameStyle, eyeballStyle }: { frameStyle: string, eyeballStyle: string }) {
  
  const renderOuter = () => {
    switch (frameStyle) {
      case 'square':
      case 'corner_brackets':
        return (
          <path d="M 10 10 h 80 v 80 h -80 z M 25 25 v 50 h 50 v -50 z" fill={COLOR} fillRule="evenodd" />
        );
      case 'circle':
      case 'double_ring':
      case 'dotted_circle':
        return (
          <path d="M 50 10 a 40 40 0 1 0 0 80 a 40 40 0 1 0 0 -80 M 50 25 a 25 25 0 1 1 0 50 a 25 25 0 1 1 0 -50" fill={COLOR} fillRule="evenodd" />
        );
      case 'rounded':
      case 'left_rounded':
      case 'right_rounded':
        return (
          <path d="M 30 10 h 40 a 20 20 0 0 1 20 20 v 40 a 20 20 0 0 1 -20 20 h -40 a 20 20 0 0 1 -20 -20 v -40 a 20 20 0 0 1 20 -20 z M 35 25 h 30 a 10 10 0 0 1 10 10 v 30 a 10 10 0 0 1 -10 10 h -30 a 10 10 0 0 1 -10 -10 v -30 a 10 10 0 0 1 10 -10 z" fill={COLOR} fillRule="evenodd" />
        );
      case 'leaf':
      case 'droplet_tl':
      case 'droplet_tr':
      case 'droplet_bl':
        return (
          <path d="M 10 10 h 40 a 40 40 0 0 1 40 40 v 40 h -40 a 40 40 0 0 1 -40 -40 z M 25 25 h 25 a 25 25 0 0 1 25 25 v 25 h -25 a 25 25 0 0 1 -25 -25 z" fill={COLOR} fillRule="evenodd" />
        );
      case 'diamond':
        return (
          <path d="M 50 10 L 90 50 L 50 90 L 10 50 Z M 50 25 L 75 50 L 50 75 L 25 50 Z" fill={COLOR} fillRule="evenodd" />
        );
      case 'hexagon':
        return (
          <path d="M 30 10 L 70 10 L 90 50 L 70 90 L 30 90 L 10 50 Z M 37 25 L 63 25 L 75 50 L 63 75 L 37 75 L 25 50 Z" fill={COLOR} fillRule="evenodd" />
        );
      case 'octagon':
        return (
          <path d="M 30 10 L 70 10 L 90 30 L 90 70 L 70 90 L 30 90 L 10 70 L 10 30 Z M 35 25 L 65 25 L 75 35 L 75 65 L 65 75 L 35 75 L 25 65 L 25 35 Z" fill={COLOR} fillRule="evenodd" />
        );
      case 'star':
        return (
          <path d="M 50 5 L 62 35 L 95 35 L 68 55 L 78 85 L 50 65 L 22 85 L 32 55 L 5 35 L 38 35 Z M 50 25 L 57 40 L 75 40 L 60 52 L 65 68 L 50 58 L 35 68 L 40 52 L 25 40 L 43 40 Z" fill={COLOR} fillRule="evenodd" />
        );
      default:
        // Generic square fallback
        return (
          <path d="M 15 15 h 70 v 70 h -70 z M 25 25 v 50 h 50 v -50 z" fill={COLOR} fillRule="evenodd" opacity="0.8" />
        );
    }
  };

  const renderInner = () => {
    switch (eyeballStyle) {
      case 'square':
        return <rect x="35" y="35" width="30" height="30" fill={COLOR} />;
      case 'circle':
        return <circle cx="50" cy="50" r="15" fill={COLOR} />;
      case 'rounded':
      case 'rounded_triangle':
      case 'pinched_square':
        return <rect x="35" y="35" width="30" height="30" rx="8" ry="8" fill={COLOR} />;
      case 'diamond':
      case 'rhombus':
        return <polygon points="50,30 70,50 50,70 30,50" fill={COLOR} />;
      case 'star':
      case 'flower':
        return <polygon points="50,32 55,42 66,44 58,52 60,63 50,58 40,63 42,52 34,44 45,42" fill={COLOR} />;
      case 'cross':
      case 'plus':
        return <path d="M 43 32 h 14 v 11 h 11 v 14 h -11 v 11 h -14 v -11 h -11 v -14 h 11 z" fill={COLOR} />;
      case 'leaf':
      case 'droplet_tl':
      case 'droplet_tr':
      case 'droplet_bl':
        return <path d="M 35 35 h 15 a 15 15 0 0 1 15 15 v 15 h -15 a 15 15 0 0 1 -15 -15 z" fill={COLOR} />;
      case 'hexagon':
        return <polygon points="40,35 60,35 70,50 60,65 40,65 30,50" fill={COLOR} />;
      case 'octagon':
        return <polygon points="40,32 60,32 68,40 68,60 60,68 40,68 32,60 32,40" fill={COLOR} />;
      case 'heart':
        return <path d="M 50 60 C 50 60 30 48 35 38 C 38 30 50 35 50 42 C 50 35 62 30 65 38 C 70 48 50 60 50 60 Z" fill={COLOR} />;
      default:
        return <rect x="38" y="38" width="24" height="24" fill={COLOR} opacity="0.8" />;
    }
  };

  return (
    <svg width="100%" height="100%" viewBox="0 0 100 100" className="text-primary max-w-[60px] max-h-[60px]">
      {renderOuter()}
      {renderInner()}
    </svg>
  );
}

export interface LogoMetadata {
  id: string;
  label: string;
  category: string;
  tags: string[];
  gradient: string;
  keywords?: string[];
}

export const LOGO_CATEGORIES = ["All", "Social & Apps", "Tech & Contact", "Business & Pay", "Media & More"];

export const LOGO_ITEMS: LogoMetadata[] = [
  { id: "None", label: "None", category: "All", tags: ["none", "empty", "clear", "no logo"], gradient: "" },
  // Social & Apps
  { id: "WhatsApp", label: "WhatsApp", category: "Social & Apps", tags: ["chat", "msg", "message", "social", "phone", "whatsapp"], gradient: "from-[#25D366] to-[#128C7E]" },
  { id: "Instagram", label: "Instagram", category: "Social & Apps", tags: ["insta", "ig", "social", "photo", "meta", "instagram"], gradient: "from-[#833AB4] via-[#FD1D1D] to-[#FCB045]" },
  { id: "Facebook", label: "Facebook", category: "Social & Apps", tags: ["fb", "social", "meta", "facebook"], gradient: "from-[#1877F2] to-[#0A52BE]" },
  { id: "YouTube", label: "YouTube", category: "Social & Apps", tags: ["yt", "video", "stream", "social", "youtube"], gradient: "from-[#FF0000] to-[#C40000]" },
  { id: "Pinterest", label: "Pinterest", category: "Social & Apps", tags: ["pin", "social", "board", "pinterest"], gradient: "from-[#E60023] to-[#B5001C]" },
  { id: "Snapchat", label: "Snapchat", category: "Social & Apps", tags: ["snap", "social", "ghost", "snapchat"], gradient: "from-[#FFFC00] to-[#E5E200]" },
  { id: "TikTok", label: "TikTok", category: "Social & Apps", tags: ["tk", "video", "social", "reels", "tiktok"], gradient: "from-[#111111] to-[#000000]" },
  { id: "X", label: "X (Twitter)", category: "Social & Apps", tags: ["twitter", "tweet", "x", "social", "news"], gradient: "from-[#14171a] to-[#000000]" },
  { id: "LinkedIn", label: "LinkedIn", category: "Social & Apps", tags: ["work", "job", "business", "social", "network", "pro", "linkedin"], gradient: "from-[#0077b5] to-[#0a66c2]" },
  { id: "Telegram", label: "Telegram", category: "Social & Apps", tags: ["tg", "chat", "send", "message", "social", "telegram"], gradient: "from-[#2AABEE] to-[#2291C3]" },
  { id: "Spotify", label: "Spotify", category: "Social & Apps", tags: ["music", "audio", "listen", "podcast", "spotify"], gradient: "from-[#1ED760] to-[#128C3D]" },
  { id: "Netflix", label: "Netflix", category: "Social & Apps", tags: ["movie", "video", "stream", "watch", "netflix"], gradient: "from-[#E50914] to-[#B00710]" },
  { id: "Twitch", label: "Twitch", category: "Social & Apps", tags: ["game", "stream", "live", "gaming", "twitch"], gradient: "from-[#9146FF] to-[#602AC4]" },
  { id: "Reddit", label: "Reddit", category: "Social & Apps", tags: ["social", "forum", "news", "reddit"], gradient: "from-[#FF4500] to-[#CC3700]" },
  { id: "Discord", label: "Discord", category: "Social & Apps", tags: ["chat", "gaming", "talk", "server", "discord"], gradient: "from-[#5865F2] to-[#404EED]" },
  { id: "Chat", label: "Chat", category: "Social & Apps", tags: ["message", "sms", "text", "support", "chat", "talk"], gradient: "from-[#3b82f6] to-[#1d4ed8]" },
  { id: "App", label: "Mobile App", category: "Social & Apps", tags: ["store", "mobile", "ios", "android", "software", "app"], gradient: "from-[#8b5cf6] to-[#6d28d9]" },
  { id: "Apple", label: "Apple / iOS", category: "Social & Apps", tags: ["apple", "ios", "app store", "iphone", "mac", "mobile"], gradient: "from-[#27272a] to-[#09090b]" },
  { id: "Slack", label: "Slack", category: "Social & Apps", tags: ["slack", "team", "chat", "workspace", "channel"], gradient: "from-[#611f69] to-[#4A154B]" },
  { id: "Download", label: "App Download", category: "Social & Apps", tags: ["download", "install", "app", "save", "get", "update"], gradient: "from-[#4f46e5] to-[#3730a3]" },

  // Tech & Contact
  { id: "Link", label: "Link", category: "Tech & Contact", tags: ["url", "website", "web", "browser", "share", "link", "http"], gradient: "from-[#8b5cf6] to-[#6d28d9]" },
  { id: "Location", label: "Location", category: "Tech & Contact", tags: ["map", "pin", "place", "gps", "address", "location"], gradient: "from-[#ef4444] to-[#dc2626]" },
  { id: "WiFi", label: "WiFi", category: "Tech & Contact", tags: ["internet", "network", "wireless", "connect", "wifi"], gradient: "from-[#0d9488] to-[#0f766e]" },
  { id: "Vcard", label: "VCard", category: "Tech & Contact", tags: ["contact", "person", "card", "id", "phonebook", "vcard", "business card"], gradient: "from-[#3b82f6] to-[#1d4ed8]" },
  { id: "Email", label: "Email", category: "Tech & Contact", tags: ["mail", "send", "letter", "inbox", "email", "gmail"], gradient: "from-[#f59e0b] to-[#d97706]" },
  { id: "Phone", label: "Phone", category: "Tech & Contact", tags: ["call", "mobile", "number", "tel", "phone", "contact"], gradient: "from-[#10B981] to-[#059669]" },
  { id: "Scan", label: "Scan QR", category: "Tech & Contact", tags: ["qr", "barcode", "camera", "detect", "scan"], gradient: "from-[#ec4899] to-[#be185d]" },
  { id: "Verified", label: "Verified Pass", category: "Tech & Contact", tags: ["verified", "trust", "auth", "check", "seal", "badge", "pass"], gradient: "from-[#059669] to-[#047857]" },
  { id: "VideoCall", label: "Video Call", category: "Tech & Contact", tags: ["zoom", "meet", "video", "call", "webinar", "meeting"], gradient: "from-[#3b82f6] to-[#1d4ed8]" },
  { id: "Parking", label: "Parking", category: "Tech & Contact", tags: ["parking", "car", "valet", "garage", "ev", "sign"], gradient: "from-[#2563eb] to-[#1e40af]" },
  { id: "Medical", label: "Medical / Clinic", category: "Tech & Contact", tags: ["medical", "health", "clinic", "hospital", "pharmacy", "doctor"], gradient: "from-[#ef4444] to-[#b91c1c]" },
  { id: "GitHub", label: "GitHub", category: "Tech & Contact", tags: ["code", "dev", "git", "repo", "github"], gradient: "from-[#181717] to-[#000000]" },
  { id: "Calendar", label: "Calendar", category: "Tech & Contact", tags: ["date", "event", "schedule", "time", "meet", "calendar"], gradient: "from-[#38bdf8] to-[#0284c7]" },
  { id: "Maps", label: "Google Maps", category: "Tech & Contact", tags: ["map", "location", "google", "maps"], gradient: "from-[#4285F4] to-[#34A853]" },
  { id: "Play", label: "Google Play", category: "Tech & Contact", tags: ["store", "app", "google", "play"], gradient: "from-[#3BCCFF] to-[#0496FF]" },
  { id: "Gmail", label: "Gmail", category: "Tech & Contact", tags: ["email", "mail", "google", "gmail"], gradient: "from-[#EA4335] to-[#C5221F]" },
  { id: "Forms", label: "Google Forms", category: "Tech & Contact", tags: ["doc", "form", "google", "forms"], gradient: "from-[#7248B9] to-[#5C3A95]" },
  { id: "Docs", label: "Google Docs", category: "Tech & Contact", tags: ["doc", "document", "google", "docs"], gradient: "from-[#4285F4] to-[#2B60CE]" },
  { id: "ScanMe", label: "Scan Me", category: "Tech & Contact", tags: ["scan", "me", "qrcode", "badge"], gradient: "from-[#ef4444] to-[#dc2626]" },
  { id: "PDF", label: "PDF", category: "Tech & Contact", tags: ["document", "file", "pdf", "acrobat"], gradient: "from-[#F40F02] to-[#B30B00]" },

  // Business & Pay
  { id: "Shopping", label: "Shopping", category: "Business & Pay", tags: ["bag", "cart", "store", "ecommerce", "buy", "shopping", "retail"], gradient: "from-[#8B5CF6] to-[#6D28D9]" },
  { id: "Amazon", label: "Amazon", category: "Business & Pay", tags: ["shop", "store", "buy", "package", "delivery", "amazon", "prime"], gradient: "from-[#FF9900] to-[#E67E00]" },
  { id: "PayPal", label: "PayPal", category: "Business & Pay", tags: ["pay", "money", "transfer", "wallet", "cash", "paypal"], gradient: "from-[#003087] to-[#0079c1]" },
  { id: "Payment", label: "Payment", category: "Business & Pay", tags: ["credit", "card", "bank", "pay", "checkout", "payment"], gradient: "from-[#34d399] to-[#059669]" },
  { id: "Store", label: "Storefront", category: "Business & Pay", tags: ["shop", "retail", "business", "building", "market", "store"], gradient: "from-[#fb923c] to-[#ea580c]" },
  { id: "Coffee", label: "Coffee", category: "Business & Pay", tags: ["cafe", "drink", "food", "restaurant", "tea", "cup", "coffee"], gradient: "from-[#D97706] to-[#78350F]" },
  { id: "Dining", label: "Menu / Dining", category: "Business & Pay", tags: ["menu", "food", "restaurant", "dining", "table", "cloche"], gradient: "from-[#b45309] to-[#78350f]" },
  { id: "Cocktail", label: "Bar / Lounge", category: "Business & Pay", tags: ["bar", "drink", "cocktail", "lounge", "nightlife", "menu"], gradient: "from-[#9333ea] to-[#6b21a8]" },
  { id: "Pizza", label: "Artisan Slice", category: "Business & Pay", tags: ["pizza", "food", "slice", "restaurant", "delivery"], gradient: "from-[#ea580c] to-[#c2410c]" },
  { id: "RealEstate", label: "Real Estate", category: "Business & Pay", tags: ["house", "home", "key", "property", "realtor", "real estate"], gradient: "from-[#0369a1] to-[#075985]" },
  { id: "TipJar", label: "Tip / Donate", category: "Business & Pay", tags: ["tip", "donate", "jar", "creator", "support", "pay"], gradient: "from-[#0d9488] to-[#0f766e]" },
  { id: "Gift", label: "Gift / Promo", category: "Business & Pay", tags: ["gift", "promo", "coupon", "present", "discount"], gradient: "from-[#db2777] to-[#be185d]" },
  { id: "Crypto", label: "Crypto / Bitcoin", category: "Business & Pay", tags: ["crypto", "bitcoin", "btc", "wallet", "web3", "pay"], gradient: "from-[#F7931A] to-[#c2410c]" },
  { id: "Coupon", label: "Coupon / Tag", category: "Business & Pay", tags: ["coupon", "discount", "sale", "promo", "price", "tag"], gradient: "from-[#e11d48] to-[#9f1239]" },
  { id: "Delivery", label: "Delivery / Parcel", category: "Business & Pay", tags: ["delivery", "package", "parcel", "shipping", "track", "box"], gradient: "from-[#ea580c] to-[#9a3412]" },
  { id: "Receipt", label: "Receipt / Invoice", category: "Business & Pay", tags: ["receipt", "invoice", "bill", "checkout", "order", "pay"], gradient: "from-[#0f766e] to-[#115e59]" },
  { id: "Hotel", label: "Hotel / Stay", category: "Business & Pay", tags: ["hotel", "airbnb", "stay", "room", "hospitality", "checkin"], gradient: "from-[#4338ca] to-[#312e81]" },

  // Media & More
  { id: "Music", label: "Music", category: "Media & More", tags: ["song", "audio", "sound", "play", "listen", "music"], gradient: "from-[#06B6D4] to-[#0891B2]" },
  { id: "Podcast", label: "Podcast Mic", category: "Media & More", tags: ["podcast", "mic", "audio", "voice", "radio", "episode"], gradient: "from-[#6d28d9] to-[#4c1d95]" },
  { id: "Ticket", label: "Event Ticket", category: "Media & More", tags: ["event", "ticket", "concert", "pass", "admission", "show"], gradient: "from-[#0f766e] to-[#115e59]" },
  { id: "Book", label: "Guide / Catalog", category: "Media & More", tags: ["book", "guide", "catalog", "portfolio", "manual", "read"], gradient: "from-[#334155] to-[#1e293b]" },
  { id: "Camera", label: "Photo / Gallery", category: "Media & More", tags: ["camera", "photo", "gallery", "picture", "lens", "studio"], gradient: "from-[#18181b] to-[#3f3f46]" },
  { id: "Eco", label: "Eco / Passport", category: "Media & More", tags: ["eco", "green", "leaf", "recycle", "sustainability", "packaging"], gradient: "from-[#16a34a] to-[#15803d]" },
  { id: "Education", label: "Education", category: "Media & More", tags: ["education", "school", "course", "campus", "learn", "study"], gradient: "from-[#7c3aed] to-[#5b21b6]" },
  { id: "Vimeo", label: "Vimeo", category: "Media & More", tags: ["video", "stream", "vimeo"], gradient: "from-[#1AB7EA] to-[#169CB8]" },
  { id: "WeChat", label: "WeChat", category: "Media & More", tags: ["chat", "social", "wechat"], gradient: "from-[#07C160] to-[#06AD56]" },
  { id: "Yelp", label: "Yelp", category: "Media & More", tags: ["review", "food", "yelp"], gradient: "from-[#FF1A1A] to-[#D91616]" },
  { id: "Globe", label: "Globe", category: "Media & More", tags: ["earth", "world", "international", "planet", "web", "globe"], gradient: "from-[#3B82F6] to-[#1D4ED8]" },
  { id: "Heart", label: "Heart", category: "Media & More", tags: ["love", "favorite", "like", "health", "heart"], gradient: "from-[#F43F5E] to-[#BE123C]" },
  { id: "Star", label: "Star", category: "Media & More", tags: ["rating", "favorite", "review", "special", "top", "star"], gradient: "from-[#F59E0B] to-[#D97706]" }
];

export type LogoIconStyleType =
  | "sculpted"
  | "editorial"
  | "diecut"
  | "swiss"
  | "badge"
  | "duotone"
  | "glyph";

export interface PresetLogoPreviewProps {
  name: string;
  colorMode?: "default" | "custom";
  customColor?: string;
  cardShape?: "None" | "Circle" | "Rounded Square";
  iconStyle?: LogoIconStyleType;
  size?: string;
}

function resolveSoftColor(name: string, activeColor: string, colorMode: string): string {
  if (colorMode === "default" && PRESET_LOGO_SOFT_COLORS[name]) {
    return PRESET_LOGO_SOFT_COLORS[name];
  }
  return tintHex(activeColor, 0.58);
}

/** Previews for Preset Logos rendered directly from the unified SVG registry */
export function PresetLogoPreview({
  name,
  colorMode = "default",
  customColor,
  cardShape = "Rounded Square",
  iconStyle = "badge",
  size = "w-10 h-10",
}: PresetLogoPreviewProps) {
  if (name === "None") {
    return (
      <svg viewBox="0 0 24 24" className={`${size} text-on-surface-variant/60`}>
        <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
        <path d="M7.5 7.5 L16.5 16.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  const activeColor =
    colorMode === "custom" && customColor
      ? customColor
      : PRESET_LOGO_BRAND_COLORS[name] || "#000000";
  const softColor = resolveSoftColor(name, activeColor, colorMode);
  const effectiveShape = cardShape === "None" ? "Rounded Square" : cardShape;
  const shapeClass = effectiveShape === "Circle" ? "rounded-full" : "rounded-xl";

  const renderSvgSpan = (
    fg: string,
    sub: string,
    amazonText: string,
    spanClass: string = "w-full h-full",
    variant: "sculpted" | "classic" = "sculpted"
  ) => {
    const svg = getPresetLogoSvgString(name, fg, amazonText, activeColor, sub, variant);
    if (!svg) return null;
    return (
      <span
        className={`${spanClass} flex items-center justify-center [&>svg]:w-full [&>svg]:h-full`}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  };

  if (iconStyle === "glyph" || (!iconStyle && cardShape === "None")) {
    return (
      <div className={`${size} flex items-center justify-center p-1 transition-all duration-200 group-hover:scale-110`}>
        {renderSvgSpan(activeColor, activeColor, "#000000", "w-full h-full", "classic")}
      </div>
    );
  }

  if (iconStyle === "sculpted") {
    return (
      <div className={`${size} flex items-center justify-center p-1 transition-all duration-200 group-hover:scale-110`}>
        {renderSvgSpan(activeColor, activeColor, "#18181b", "w-full h-full", "sculpted")}
      </div>
    );
  }

  if (iconStyle === "editorial") {
    return (
      <div className={`${size} flex items-center justify-center p-1 transition-all duration-200 group-hover:scale-110`}>
        {renderSvgSpan(activeColor, softColor, "#18181b")}
      </div>
    );
  }

  if (iconStyle === "diecut") {
    return (
      <div
        className={`${size} ${shapeClass} relative bg-white border-[1.75px] border-[#18181b] p-1.5 flex items-center justify-center shadow-xs transition-all duration-200 group-hover:scale-110 group-hover:shadow-md overflow-hidden`}
      >
        <span
          className={`absolute inset-[2px] ${shapeClass} pointer-events-none`}
          style={{ backgroundColor: softColor, opacity: 0.28 }}
        />
        <span className="relative z-10 w-full h-full flex items-center justify-center">
          {renderSvgSpan(activeColor, softColor, "#18181b")}
        </span>
      </div>
    );
  }

  if (iconStyle === "swiss") {
    return (
      <div
        className={`${size} rounded-xl relative bg-[#f7f6f2] border-[1.75px] border-[#18181b] p-1.5 flex items-center justify-center shadow-xs transition-all duration-200 group-hover:scale-110 group-hover:shadow-md`}
      >
        <span className="absolute top-1 left-1 w-[3px] h-[3px] rounded-full" style={{ backgroundColor: activeColor }} />
        <span className="absolute top-1 right-1 w-[3px] h-[3px] rounded-full" style={{ backgroundColor: activeColor }} />
        <span className="absolute bottom-1 left-1 w-[3px] h-[3px] rounded-full" style={{ backgroundColor: activeColor }} />
        <span className="absolute bottom-1 right-1 w-[3px] h-[3px] rounded-full" style={{ backgroundColor: activeColor }} />
        <span className="relative z-10 w-full h-full flex items-center justify-center">
          {renderSvgSpan("#18181b", activeColor, "#18181b")}
        </span>
      </div>
    );
  }

  if (iconStyle === "duotone") {
    const duotoneBg = `${activeColor}22`;
    return (
      <div
        className={`${size} ${shapeClass} p-2 flex items-center justify-center shadow-xs transition-all duration-200 group-hover:scale-110 group-hover:shadow-md border border-black/5`}
        style={{ backgroundColor: duotoneBg }}
      >
        {renderSvgSpan(activeColor, activeColor, activeColor, "w-full h-full", "classic")}
      </div>
    );
  }

  // Default: "badge"
  const meta = LOGO_ITEMS.find((item) => item.id === name);
  const bgStyle = colorMode === "custom" && customColor ? { backgroundColor: customColor } : undefined;
  const bgClass = bgStyle ? "" : `bg-gradient-to-br ${meta?.gradient || "from-gray-400 to-gray-600"}`;

  return (
    <div
      className={`${size} ${shapeClass} ${bgClass} p-2 flex items-center justify-center text-white shadow-xs transition-all duration-200 group-hover:scale-110 group-hover:shadow-md`}
      style={bgStyle}
    >
      {renderSvgSpan("#ffffff", "#ffffff", "#ffffff", "w-full h-full", "classic")}
    </div>
  );
}

const logoDataUrlCache = new Map<string, string>();

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
  }
}

/** Generates crisp PNG data URLs directly in React for preset logos via HTML5 Canvas (memoized) */
export function getReactLogoPngDataUrl(
  name: string,
  colorMode: "default" | "custom" | "match_dots" | string = "default",
  customColorHex: string = "#000000",
  fallbackDotsColor: string = "#000000",
  iconStyle: LogoIconStyleType | string = "badge",
  cardShape: "None" | "Circle" | "Rounded Square" | string = "Rounded Square"
): Promise<string | null> {
  if (!name || name === "None") return Promise.resolve(null);

  const cacheKey = `${name}:${colorMode}:${customColorHex}:${fallbackDotsColor}:${iconStyle}:${cardShape}`;
  const cached = logoDataUrlCache.get(cacheKey);
  if (cached) {
    return Promise.resolve(cached);
  }

  const brandOrCustomColor =
    colorMode === "custom"
      ? customColorHex.startsWith("#")
        ? customColorHex
        : "#000000"
      : colorMode === "match_dots"
        ? fallbackDotsColor.startsWith("#")
          ? fallbackDotsColor
          : "#000000"
        : PRESET_LOGO_BRAND_COLORS[name] || (fallbackDotsColor.startsWith("#") ? fallbackDotsColor : "#000000");

  const softColor = resolveSoftColor(name, brandOrCustomColor, colorMode === "custom" ? "custom" : "default");
  const isStandalone =
    iconStyle === "glyph" ||
    iconStyle === "sculpted" ||
    iconStyle === "editorial" ||
    (!iconStyle && cardShape === "None");
  const effectiveCardShape = cardShape === "None" || !cardShape ? "Rounded Square" : cardShape;

  let fgColor = brandOrCustomColor;
  let subColor = brandOrCustomColor;
  let amazonTextColor = "#000000";

  if (iconStyle === "editorial" || iconStyle === "diecut") {
    subColor = softColor;
    amazonTextColor = "#18181b";
  } else if (iconStyle === "swiss") {
    fgColor = "#18181b";
    subColor = brandOrCustomColor;
    amazonTextColor = "#18181b";
  } else if (iconStyle === "sculpted") {
    amazonTextColor = "#18181b";
  } else if (iconStyle === "badge" && !isStandalone) {
    fgColor = "#ffffff";
    subColor = "#ffffff";
    amazonTextColor = "#ffffff";
  }

  const svgVariant: "sculpted" | "classic" =
    iconStyle === "badge" || iconStyle === "duotone" || iconStyle === "glyph" || !iconStyle
      ? "classic"
      : "sculpted";

  const svgStr = getPresetLogoSvgString(name, fgColor, amazonTextColor, brandOrCustomColor, subColor, svgVariant);
  if (!svgStr) return Promise.resolve(null);

  return new Promise((resolve) => {
    const img = new Image();
    const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 400;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        if (iconStyle === "diecut") {
          ctx.save();
          if (effectiveCardShape === "Circle") {
            ctx.beginPath();
            ctx.arc(200, 200, 180, 0, Math.PI * 2);
            ctx.fillStyle = "#ffffff";
            ctx.fill();
            ctx.lineWidth = 12;
            ctx.strokeStyle = "#18181b";
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(200, 200, 158, 0, Math.PI * 2);
            ctx.globalAlpha = 0.28;
            ctx.fillStyle = softColor;
            ctx.fill();
          } else {
            drawRoundedRectPath(ctx, 20, 20, 360, 360, 80);
            ctx.fillStyle = "#ffffff";
            ctx.fill();
            ctx.lineWidth = 12;
            ctx.strokeStyle = "#18181b";
            ctx.stroke();

            drawRoundedRectPath(ctx, 38, 38, 324, 324, 66);
            ctx.globalAlpha = 0.28;
            ctx.fillStyle = softColor;
            ctx.fill();
          }
          ctx.restore();
          ctx.drawImage(img, 72, 72, 256, 256);
        } else if (iconStyle === "swiss") {
          ctx.save();
          drawRoundedRectPath(ctx, 20, 20, 360, 360, 74);
          ctx.fillStyle = "#f7f6f2";
          ctx.fill();
          ctx.lineWidth = 12;
          ctx.strokeStyle = "#18181b";
          ctx.stroke();

          ctx.fillStyle = brandOrCustomColor;
          for (const [cx, cy] of [
            [58, 58],
            [342, 58],
            [58, 342],
            [342, 342],
          ]) {
            ctx.beginPath();
            ctx.arc(cx, cy, 9, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          ctx.drawImage(img, 70, 70, 260, 260);
        } else if (!isStandalone) {
          ctx.save();
          if (iconStyle === "duotone") {
            ctx.globalAlpha = 0.18;
          }
          ctx.fillStyle = brandOrCustomColor;
          if (effectiveCardShape === "Circle") {
            ctx.beginPath();
            ctx.arc(200, 200, 180, 0, Math.PI * 2);
            ctx.fill();
          } else {
            drawRoundedRectPath(ctx, 20, 20, 360, 360, 80);
            ctx.fill();
          }
          ctx.restore();
          ctx.drawImage(img, 75, 75, 250, 250);
        } else {
          ctx.drawImage(img, 20, 20, 360, 360);
        }

        const pngUrl = canvas.toDataURL("image/png");
        URL.revokeObjectURL(url);
        logoDataUrlCache.set(cacheKey, pngUrl);
        resolve(pngUrl);
      } else {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}
