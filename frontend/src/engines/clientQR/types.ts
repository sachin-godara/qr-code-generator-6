export interface CanvasQRConfig {
  data: string;
  errorCorrection: 'L' | 'M' | 'Q' | 'H';
  quietZone: number;
  boxSize: number;

  // Dots styling
  dotStyle: string;
  dotsColor: string;
  dotsColorEnd: string;
  gradientType: 'solid' | 'linear-v' | 'linear-h' | 'radial' | 'diagonal-tl-br' | 'diagonal-tr-bl';

  // Background
  bgColor: string;
  bgTransparent: boolean;
  bgImage?: HTMLImageElement | ImageBitmap | null;
  bgImageOpacity?: number;
  bgBlendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft_light';
  invertColors?: boolean;

  // Halftone QR Art Engine
  halftoneMode?:
    | 'none'
    | 'smooth'
    | 'mosaic'
    | 'variable_dots'
    | 'liquid_fluid'
    | 'glass_mosaic'
    | 'duotone_etch';
  halftonePreset?: string;
  halftoneMaskType?: 'preset' | 'logo' | 'monogram' | 'upload';
  halftoneLogoName?: string;
  halftoneMonogramText?: string;
  halftoneMonogramFont?: string;
  halftoneMaskStyle?: 'soft_card' | 'bold_badge' | 'clean_glyph' | 'contour_echo' | 'sticker_pop' | 'silhouette_glow' | 'etched_aura';
  halftoneMaskColorMode?: 'brand' | 'custom' | 'match_dots';
  halftoneMaskColor?: string;
  halftoneMaskImage?: HTMLImageElement | ImageBitmap | null;
  halftoneCoreRatio?: number;
  halftonePipShape?: 'circle' | 'rounded' | 'square' | 'diamond' | 'plus';
  halftoneAdaptive?: boolean;
  halftoneProtectAlignment?: boolean;
  halftoneMinVersion?: number;
  halftoneMosaicGap?: number;
  halftoneEmblemClarity?: 'textured' | 'soft_ghost' | 'clean_cutout';
  halftoneBleedQuietZone?: boolean;
  halftoneArtBlur?: number;
  halftoneArtContrast?: number;
  halftoneVignette?: number;
  halftoneMaskScale?: number;

  // Eyes styling
  linkEyes?: boolean;
  autoAlignEyes?: boolean;
  eyeFrameStyle: string;
  eyeColor: string;
  eyeballStyle: string;
  eyeballColor: string;

  // Individual corner overrides
  eyeFrameStyleTL?: string;
  eyeFrameStyleTR?: string;
  eyeFrameStyleBL?: string;
  eyeColorTL?: string;
  eyeColorTR?: string;
  eyeColorBL?: string;
  eyeballStyleTL?: string;
  eyeballStyleTR?: string;
  eyeballStyleBL?: string;
  eyeballColorTL?: string;
  eyeballColorTR?: string;
  eyeballColorBL?: string;

  // Logo
  logoImage?: HTMLImageElement | ImageBitmap | null;
  logoSizeRatio: number;
  logoClearSize?: number;
  logoCardShape: 'none' | 'circle' | 'rounded';
  logoCardPadding: number;
  logoBgColor: string;
  removeLogoBg?: boolean;
  logoBgTolerance?: number;

  // Canvas effects
  canvasRadius: number;
  outerBorderWidth: number;
  outerBorderColor: string;
  shadowEffect: 'none' | 'soft' | 'elevated' | 'neon';
  shadowColor: string;
  effectRisograph?: boolean;

  // Animation (Option D — Kinetic / GIF)
  animationStyle?: 'none' | 'equalizer_pulse' | 'orbiting_seal' | 'liquid_shimmer' | 'heartbeat_pulse' | 'cyber_glitch';
  animationSpeed?: 'slow' | 'normal' | 'fast';
  animationPhase?: number; // 0.0 <= phase < 1.0

  // Layout Frame Settings
  frameStyle?: string;
  frameColor?: string;
  framePadding?: number;
  frameRadius?: number;
  frameBorder?: number;

  // Silhouette Camouflage Settings
  silhouetteStyle?: string;
  silhouetteColorMode?: 'match_dots' | 'custom' | 'match_frame';
  silhouetteColor?: string;
  silhouetteOutline?: boolean;
  silhouetteDensity?: number;
  silhouetteSurface?: 'clean' | 'tinted' | 'sticker';
  silhouetteFauxScale?: 'auto' | 'fine' | 'bold';
  silhouetteOutlineWeight?: 'thin' | 'medium' | 'bold';

  // Text Banner Frame Settings
  textStyle?: string;
  frameText?: string;
  frameSublabel?: string;
  frameTextColor?: string;
  frameTextSize?: number;
  fontName?: string;

  // Resolution
  targetSize?: number;
  noStretching?: boolean;
  scaleFactor?: number;
}
