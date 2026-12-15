export type ContentType = 
  | "url" | "text" | "phone" | "sms" | "whatsapp" | "email" | "vcard" 
  | "wifi" | "location" | "event" | "upi" | "sepa" | "pix" | "crypto" | "paypal" 
  | "appstore" | "googleplay" | "social" | "google_review" | "gs1" | "batch";

export type SilhouetteStyle =
  | "none"
  | "thumbs_up"
  | "coffee_cup"
  | "wildflower_scatter"
  | "paw_print"
  | "home_roof"
  | "heart_bloom"
  | "tshirt_tag"
  | "crown_crest"
  | "gift_box"
  | "shopping_bag"
  | "speech_bubble"
  | "wifi_beacon"
  | "camera_shutter"
  | "shield_badge"
  | "cloud_burst"
  | "map_pin_drop"
  | "cat_head"
  | "butterfly_bloom"
  | "botanical_leaf"
  | "boba_cup"
  | "apple_crest"
  | "flame_spark"
  | "rocket_launch"
  | "diamond_gem";

export type AnimationStyle =
  | "none"
  | "equalizer_pulse"
  | "orbiting_seal"
  | "liquid_shimmer"
  | "heartbeat_pulse"
  | "cyber_glitch";

export type AnimationSpeed = "slow" | "normal" | "fast";

export interface QRSettings {
  // Content
  contentType: ContentType;
  contentData: string; // The raw data or JSON string containing specific fields
  
  // Design Options
  bg_image?: string | null;
  bg_blend_mode?: "normal" | "multiply" | "screen" | "overlay" | "soft_light";
  bg_image_opacity?: number;
  halftone_mode?:
    | "none"
    | "smooth"
    | "mosaic"
    | "variable_dots"
    | "liquid_fluid"
    | "glass_mosaic"
    | "duotone_etch";
  halftone_preset?:
    | "none"
    | "wifi_waves"
    | "map_pin"
    | "prism_orbit"
    | "heart_pulse"
    | "star_burst"
    | "play_crimson"
    | "vinyl_groove"
    | "botanical_mist"
    | string;
  halftone_mask_type?: "preset" | "logo" | "monogram" | "upload";
  halftone_logo_name?: string;
  halftone_monogram_text?: string;
  halftone_monogram_font?: string;
  halftone_mask_style?: "soft_card" | "bold_badge" | "clean_glyph" | "contour_echo" | "sticker_pop" | "silhouette_glow" | "etched_aura";
  halftone_mask_color_mode?: "brand" | "custom" | "match_dots";
  halftone_mask_color?: string;
  halftone_core_ratio?: number;
  halftone_pip_shape?: "circle" | "rounded" | "square" | "diamond" | "plus";
  halftone_adaptive?: boolean;
  halftone_protect_alignment?: boolean;
  halftone_min_version?: number;
  halftone_mosaic_gap?: number;
  halftone_emblem_clarity?: "textured" | "soft_ghost" | "clean_cutout";
  halftone_bleed_quiet_zone?: boolean;
  halftone_art_blur?: number;
  halftone_art_contrast?: number;
  halftone_vignette?: number;
  halftone_mask_scale?: number;
  dots_color: string;
  dots_color_end: string;
  bg_color: string;
  bg_transparent: boolean;
  gradient_type: "Solid Color" | "Vertical Gradient" | "Horizontal Gradient" | "Radial Gradient" | "Diagonal (TL to BR)" | "Diagonal (TR to BL)";
  dots_style: string;
  
  // Markers
  link_eyes: boolean;
  auto_align_eyes?: boolean;
  eye_color: string;
  eyeball_color: string;
  eye_frame_style: string;
  eyeball_style: string;
  
  eye_color_tl?: string;
  eyeball_color_tl?: string;
  eye_frame_style_tl?: string;
  eyeball_style_tl?: string;

  eye_color_tr?: string;
  eyeball_color_tr?: string;
  eye_frame_style_tr?: string;
  eyeball_style_tr?: string;

  eye_color_bl?: string;
  eyeball_color_bl?: string;
  eye_frame_style_bl?: string;
  eyeball_style_bl?: string;
  
  // Logo
  logo_image?: string | null;
  preset_logo: "None" | "Link" | "Location" | "WiFi" | "Vcard" | "Email" | "Scan" | "WhatsApp" | "Instagram" | "Facebook" | "YouTube" | "Phone" | "Coffee" | "Shopping" | "Music" | "Globe" | "Heart" | "Star" | "Calendar" | "Payment" | "Store" | "Chat" | "App" | "Discord" | "Amazon" | "TikTok" | "X" | "LinkedIn" | "Telegram" | "PayPal" | "Spotify" | "PDF" | "Dining" | "Cocktail" | "Ticket" | "RealEstate" | "Gift" | "Podcast" | "Verified" | "Book" | "Download" | "TipJar" | "Pizza" | "Camera" | "Apple" | "Crypto" | "Slack" | "VideoCall" | "Coupon" | "Delivery" | "Receipt" | "Eco" | "Parking" | "Hotel" | "Medical" | "Education" | string;
  preset_logo_color?: string;
  logo_color_mode?: "default" | "custom";
  logo_custom_color?: string;
  logo_icon_style?: "sculpted" | "editorial" | "diecut" | "swiss" | "badge" | "duotone" | "glyph";
  remove_logo_bg: boolean;
  logo_card_shape: "None" | "Circle" | "Rounded Square";
  logo_size_ratio: number;
  logo_card_padding: number;
  logo_clear_size: number;
  logo_bg_color: string;
  logo_bg_tolerance: number;
  
  // Frames
  frame_style: string;
  frame_color: string;
  text_style: string;
  frame_text: string;
  frame_sublabel?: string;
  frame_text_color: string;
  frame_text_size: number;
  frame_padding: number;
  frame_radius: number;
  frame_border: number;
  font_name: string;

  // Silhouette Camouflage (Shape-Morph)
  silhouette_style?: SilhouetteStyle;
  silhouette_color_mode?: "match_dots" | "custom" | "match_frame";
  silhouette_color?: string;
  silhouette_outline?: boolean;
  silhouette_density?: number;
  silhouette_surface?: "clean" | "tinted" | "sticker";
  silhouette_faux_scale?: "auto" | "fine" | "bold";
  silhouette_outline_weight?: "thin" | "medium" | "bold";
  
  // Advanced
  error_correction: "L" | "M" | "Q" | "H";
  error_correction_manual?: boolean;
  quiet_zone: number;
  box_size?: number;
  
  // Effects
  effect_shadow: "none" | "soft" | "elevated" | "neon";
  effect_shadow_color: string;
  effect_shadow_blur: number;
  canvas_radius: number;
  canvas_border_width: number;
  canvas_border_color: string;
  canvas_border_radius: number;
  invert_colors: boolean;
  effect_risograph?: boolean;

  // Animation (Option D — Kinetic / GIF)
  animation_style?: AnimationStyle;
  animation_speed?: AnimationSpeed;
}

export const defaultSettings: QRSettings = {
  contentType: "url",
  contentData: "https://example.com",
  dots_color: "#000000",
  dots_color_end: "#000000",
  bg_color: "#ffffff",
  bg_transparent: false,
  bg_image: null,
  bg_blend_mode: "normal",
  bg_image_opacity: 100,
  halftone_mode: "none",
  halftone_preset: "none",
  halftone_mask_type: "preset",
  halftone_logo_name: "",
  halftone_monogram_text: "",
  halftone_monogram_font: "Outfit (Modern)",
  halftone_mask_style: "soft_card",
  halftone_mask_color_mode: "brand",
  halftone_mask_color: "#6366f1",
  halftone_core_ratio: 0.38,
  halftone_pip_shape: "circle",
  halftone_adaptive: true,
  halftone_protect_alignment: true,
  halftone_min_version: 0,
  halftone_mosaic_gap: 0.06,
  halftone_emblem_clarity: "textured",
  halftone_bleed_quiet_zone: true,
  halftone_art_blur: 0,
  halftone_art_contrast: 100,
  halftone_vignette: 0,
  halftone_mask_scale: 1.0,
  gradient_type: "Solid Color",
  dots_style: "square",
  link_eyes: true,
  auto_align_eyes: true,
  eye_color: "#000000",
  eyeball_color: "#000000",
  eye_frame_style: "square",
  eyeball_style: "square",
  logo_image: null,
  preset_logo: "None",
  logo_color_mode: "default",
  logo_custom_color: "#000000",
  logo_icon_style: "badge",
  remove_logo_bg: false,
  logo_card_shape: "None",
  logo_size_ratio: 0.18,
  logo_card_padding: 10,
  logo_clear_size: 0.5,
  logo_bg_color: "#ffffff",
  logo_bg_tolerance: 30,
  frame_style: "none",
  frame_color: "#18181b",
  text_style: "none",
  frame_text: "SCAN ME",
  frame_text_color: "#ffffff",
  frame_text_size: 60,
  frame_padding: 30,
  frame_radius: 25,
  frame_border: 15,
  font_name: "Outfit (Modern)",
  silhouette_style: "none",
  silhouette_color_mode: "match_dots",
  silhouette_color: "#2563eb",
  silhouette_outline: true,
  silhouette_density: 0.48,
  silhouette_surface: "clean",
  silhouette_faux_scale: "auto",
  silhouette_outline_weight: "medium",
  error_correction: "M",
  error_correction_manual: false,
  quiet_zone: 4,
  box_size: 10,
  effect_shadow: "none",
  effect_shadow_color: "#00000033",
  effect_shadow_blur: 12,
  canvas_radius: 16,
  canvas_border_width: 0,
  canvas_border_color: "#18181b",
  canvas_border_radius: 16,
  invert_colors: false,
  effect_risograph: false,
  animation_style: "none",
  animation_speed: "normal",
};
