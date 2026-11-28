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

  // Eyes styling
  linkEyes?: boolean;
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
  logoCardShape: 'none' | 'circle' | 'rounded';
  logoCardPadding: number;
  logoBgColor: string;

  // Canvas effects
  canvasRadius: number;
  outerBorderWidth: number;
  outerBorderColor: string;
  shadowEffect: 'none' | 'soft' | 'elevated' | 'neon';
  shadowColor: string;

  // Layout Frame Settings
  frameStyle?: string;
  frameColor?: string;
  framePadding?: number;
  frameRadius?: number;
  frameBorder?: number;

  // Text Banner Frame Settings
  textStyle?: string;
  frameText?: string;
  frameTextColor?: string;
  frameTextSize?: number;
  fontName?: string;

  // Resolution
  targetSize?: number;
  noStretching?: boolean;
  scaleFactor?: number;
}
