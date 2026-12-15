/**
 * iconicSilhouetteFrames.ts — Client Canvas 2D / Web Worker parity for the 50 Iconic Silhouette QR Frames.
 * Mirrors backend/engines/frames/iconic_silhouette_frames.py 1:1 with zero React/DOM imports.
 */

import { createCanvas, type AnyCanvas, type AnyCanvasContext } from '../canvasFactory';
import type { CanvasQRConfig } from '../types';
import { fitFontSize, getCanvasFont, hexToRgb, luminanceHex } from './colorAndFontUtils';

export type IconicCategory =
  | 'culinary'
  | 'travel'
  | 'fashion'
  | 'media'
  | 'tech'
  | 'wellness'
  | 'editorial';

export const ICONIC_50_CATEGORIES: Record<IconicCategory, readonly string[]> = {
  culinary: [
    'lifted_cloche',
    'iced_drink_straw',
    'takeout_noodle_carton',
    'cinema_popcorn_tub',
    'boba_dome_cup',
    'wine_bottle_label',
    'martini_cocktail_glass',
    'charcuterie_paddle',
  ],
  travel: [
    'carryon_suitcase',
    'passport_booklet',
    'airplane_window',
    'compass_medallion',
    'rearview_hang_tag',
    'highway_route_shield',
    'resort_sun_umbrella',
  ],
  fashion: [
    'perfume_flacon',
    'sneaker_drop_box',
    'apparel_hanger_card',
    'watch_case_cushion',
    'apothecary_jar',
    'satin_ribbon_wrap',
    'beauty_compact_mirror',
  ],
  media: [
    'broadcast_studio_mic',
    'handheld_game_console',
    'rangefinder_camera',
    'cinema_film_strip',
    'over_ear_headphones',
    'video_player_frame',
    'announcement_megaphone',
  ],
  tech: [
    'open_laptop_screen',
    'smartwatch_bezel',
    'cloud_sync_card',
    'hardware_security_key',
    'developer_terminal',
    'pinned_note_card',
    'architect_desk_lamp',
  ],
  wellness: [
    'gym_kettlebell',
    'spa_sun_arch',
    'salon_vanity_arch',
    'botanical_planter',
    'insulated_tumbler_flask',
    'luxury_candle_jar',
    'clinic_pulse_card',
  ],
  editorial: [
    'museum_wall_plinth',
    'classical_gallery_arch',
    'award_trophy_cup',
    'ribbon_tied_invite',
    'hardcover_book',
    'rolled_blueprint',
    'scalloped_ribbon_seal',
  ],
};

export const ICONIC_50_TEXT_STYLES = new Set<string>(
  Object.values(ICONIC_50_CATEGORIES).flat()
);

export const ICONIC_STYLE_TO_CATEGORY: Record<string, IconicCategory> = Object.entries(
  ICONIC_50_CATEGORIES
).reduce((acc, [cat, list]) => {
  for (const id of list) acc[id] = cat as IconicCategory;
  return acc;
}, {} as Record<string, IconicCategory>);

export const ICONIC_LEGACY_ALIASES: Record<string, string> = {
  food_dome: 'lifted_cloche',
  drink_cup: 'iced_drink_straw',
  game_console: 'handheld_game_console',
  video_play_pill: 'video_player_frame',
  laptop_mockup: 'open_laptop_screen',
  magic_mirror: 'salon_vanity_arch',
  award_badge: 'scalloped_ribbon_seal',
  ribbon_banner: 'satin_ribbon_wrap',
};

export const ICONIC_DEFAULT_CTAS: Record<string, string> = {
  lifted_cloche: 'VIEW MENU',
  iced_drink_straw: 'ORDER DRINK',
  takeout_noodle_carton: 'ORDER NOW',
  cinema_popcorn_tub: 'ORDER SNACKS',
  boba_dome_cup: 'BOBA MENU',
  wine_bottle_label: 'WINE LIST',
  martini_cocktail_glass: 'COCKTAILS',
  charcuterie_paddle: 'CHEF SPECIALS',
  carryon_suitcase: 'TRIP GUIDE',
  passport_booklet: 'TRAVEL INFO',
  airplane_window: 'FLIGHT INFO',
  compass_medallion: 'EXPLORE',
  rearview_hang_tag: 'PARKING PASS',
  highway_route_shield: 'GET DIRECTIONS',
  resort_sun_umbrella: 'POOL MENU',
  perfume_flacon: 'DISCOVER SCENT',
  sneaker_drop_box: 'DROP INFO',
  apparel_hanger_card: 'SIZE GUIDE',
  watch_case_cushion: 'AUTHENTICATE',
  apothecary_jar: 'INGREDIENTS',
  satin_ribbon_wrap: 'UNWRAP GIFT',
  beauty_compact_mirror: 'TRY SHADE',
  broadcast_studio_mic: 'LISTEN NOW',
  handheld_game_console: 'PLAY NOW',
  rangefinder_camera: 'PHOTO GALLERY',
  cinema_film_strip: 'WATCH TRAILER',
  over_ear_headphones: 'PLAY PLAYLIST',
  video_player_frame: 'WATCH NOW',
  announcement_megaphone: 'BIG NEWS',
  open_laptop_screen: 'OPEN WEB APP',
  smartwatch_bezel: 'SYNC WATCH',
  cloud_sync_card: 'CLOUD FILES',
  hardware_security_key: 'CONNECT KEY',
  developer_terminal: 'READ DOCS',
  pinned_note_card: 'PINNED INFO',
  architect_desk_lamp: 'EXPLORE MORE',
  gym_kettlebell: 'WORKOUT PLAN',
  spa_sun_arch: 'BOOK CLASS',
  salon_vanity_arch: 'BOOK NOW',
  botanical_planter: 'CARE TIPS',
  insulated_tumbler_flask: 'SHOP FLASK',
  luxury_candle_jar: 'SCENT NOTES',
  clinic_pulse_card: 'BOOK VISIT',
  museum_wall_plinth: 'AUDIO GUIDE',
  classical_gallery_arch: 'EXHIBITION',
  award_trophy_cup: 'VOTE NOW',
  ribbon_tied_invite: 'YOU ARE INVITED',
  hardcover_book: 'READ CHAPTER',
  rolled_blueprint: 'VIEW PLANS',
  scalloped_ribbon_seal: 'FEATURED',
};

type Pt = readonly [number, number];

export function resolveIconicStyle(style?: string): string {
  const key = (style || '').trim().toLowerCase();
  return ICONIC_LEGACY_ALIASES[key] || key;
}

export function isIconicStyle(style?: string): boolean {
  return ICONIC_50_TEXT_STYLES.has(resolveIconicStyle(style));
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixHexStr(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function hexRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function contrastRatioHex(hexA: string, hexB: string): number {
  const rel = (h: string) => {
    const [r, g, b] = hexToRgb(h).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = rel(hexA);
  const l2 = rel(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function ensureReadableCtaHex(textHex: string, bgHex: string): string {
  if (contrastRatioHex(textHex, bgHex) >= 4.5) return textHex;
  const dark = '#111827';
  const light = '#ffffff';
  return contrastRatioHex(dark, bgHex) >= contrastRatioHex(light, bgHex) ? dark : light;
}

function resolvePalette(frameHex: string): { inkHex: string; accentHex: string } {
  const [r, g, b] = hexToRgb(frameHex);
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  const lum = luminanceHex(frameHex);
  if (chroma < 18 && lum < 120) {
    return { inkHex: frameHex, accentHex: frameHex };
  }
  if (lum > 205) {
    return { inkHex: '#111827', accentHex: mixHexStr(frameHex, '#2563eb', 0.2) };
  }
  return { inkHex: '#111827', accentHex: frameHex };
}

function sampleQuad(p0: Pt, p1: Pt, p2: Pt, steps = 12): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push([
      mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
      mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
    ]);
  }
  return pts;
}

function sampleCubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, steps = 16): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push([
      mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0],
      mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1],
    ]);
  }
  return pts;
}

function arcPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  degStart: number,
  degEnd: number,
  steps = 16
): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((degStart + ((degEnd - degStart) * i) / steps) * Math.PI) / 180;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return pts;
}

function archPolygon(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  archH: number,
  botR = 0,
  steps = 24
): Pt[] {
  const cx = (x0 + x1) * 0.5;
  const rx = (x1 - x0) * 0.5;
  const topCy = y0 + archH;
  const pts = arcPts(cx, topCy, rx, archH, 180, 360, steps);
  if (botR > 0) {
    const r = Math.min(botR, rx, (y1 - topCy) * 0.5);
    pts.push(...arcPts(x1 - r, y1 - r, r, r, 0, 90, 6));
    pts.push(...arcPts(x0 + r, y1 - r, r, r, 90, 180, 6));
  } else {
    pts.push([x1, y1], [x0, y1]);
  }
  return pts;
}

function taperedVesselPts(
  topX0: number,
  topX1: number,
  topY: number,
  botX0: number,
  botX1: number,
  botY: number,
  botR: number
): Pt[] {
  const r = Math.min(botR, (botX1 - botX0) * 0.45, (botY - topY) * 0.25);
  const pts: Pt[] = [[topX0, topY], [topX1, topY]];
  if (r > 1) {
    pts.push(...arcPts(botX1 - r, botY - r, r, r, 0, 90, 6));
    pts.push(...arcPts(botX0 + r, botY - r, r, r, 90, 180, 6));
  } else {
    pts.push([botX1, botY], [botX0, botY]);
  }
  return pts;
}

function fillRoundedRect(
  ctx: AnyCanvasContext,
  x: number,
  y: number,
  w: number,
  h: number,
  radii: number | [number, number, number, number],
  fillStyle?: string,
  strokeStyle?: string,
  lineWidth = 1
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radii);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawPolygon(
  ctx: AnyCanvasContext,
  pts: ReadonlyArray<Pt>,
  fillStyle?: string,
  strokeStyle?: string,
  lineWidth = 1
): void {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawCircle(
  ctx: AnyCanvasContext,
  cx: number,
  cy: number,
  r: number,
  fillStyle?: string,
  strokeStyle?: string,
  lineWidth = 1
): void {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawCenteredText(
  ctx: AnyCanvasContext,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  label: string,
  fontSize: number,
  fontName: string | undefined,
  fillStyle: string
): void {
  if (!label) return;
  ctx.save();
  ctx.font = getCanvasFont(fontName, fontSize);
  ctx.fillStyle = fillStyle;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, (x0 + x1) * 0.5, (y0 + y1) * 0.5);
  ctx.restore();
}

function drawQrWindow(
  ctx: AnyCanvasContext,
  baseCanvas: AnyCanvas,
  qrX: number,
  qrY: number,
  matPad: number,
  radius: number,
  cardHex: string,
  outlineHex?: string,
  outlineW = 0
): void {
  const qrW = baseCanvas.width;
  const qrH = baseCanvas.height;
  fillRoundedRect(
    ctx,
    qrX - matPad,
    qrY - matPad,
    qrW + matPad * 2,
    qrH + matPad * 2,
    radius,
    cardHex,
    outlineHex,
    outlineW
  );
  ctx.drawImage(baseCanvas, qrX, qrY);
}

function drawCtaPill(
  ctx: AnyCanvasContext,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  label: string,
  fitFn: (l: string, maxW: number, targetSz: number) => number,
  targetSz: number,
  bgHex: string,
  reqTxtHex: string,
  fontName: string | undefined,
  radius: number,
  outlineHex?: string,
  outlineW = 0,
  padX?: number
): void {
  const px = padX ?? Math.max(4, Math.round((y1 - y0) * 0.24));
  fillRoundedRect(ctx, x0, y0, x1 - x0, y1 - y0, radius, bgHex, outlineHex, outlineW);
  if (label) {
    const fCta = fitFn(label, Math.max(24, x1 - x0 - px * 2), targetSz);
    const ink = ensureReadableCtaHex(reqTxtHex, bgHex);
    drawCenteredText(ctx, x0 + px, y0, x1 - px, y1, label, fCta, fontName, ink);
  }
}

export function applyIconicFrame(
  baseCanvas: AnyCanvas,
  config: CanvasQRConfig
): AnyCanvas {
  const style = resolveIconicStyle(config.textStyle);
  if (!ICONIC_50_TEXT_STYLES.has(style)) {
    return baseCanvas;
  }

  const qrW = baseCanvas.width;
  const qrH = baseCanvas.height;
  const unit = Math.max(0.35, Math.max(qrW, qrH) / 300.0);
  const u = (val: number) => Math.max(1, Math.round(val * unit));

  // Normalize pre-scaled parameters back to unscaled slider units, then scale uniformly by `unit`
  // so Canvas 2D proportions stay 1:1 with backend PIL across all target sizes and QR densities.
  const safeSf = Math.max(0.05, Number(config.scaleFactor || 1));
  const rawTextSize = (config.frameTextSize || 40) / safeSf;
  const rawPad = (config.framePadding ?? 20) / safeSf;
  const rawBorder = (config.frameBorder ?? 10) / safeSf;
  const effTextSize = Math.max(u(24), Math.round(rawTextSize * unit));
  const fontName = config.fontName || 'Outfit (Modern)';

  const frameColor = config.frameColor || '#0050cb';
  const textColor = config.frameTextColor || '#ffffff';
  const { inkHex, accentHex } = resolvePalette(frameColor);

  const canvasBg = config.bgColor || '#ffffff';
  const cardHex = luminanceHex(canvasBg) > 220 ? canvasBg : '#ffffff';

  const rawCta = (config.frameText ?? '').trim();
  const cta = rawCta ? rawCta.toUpperCase() : ICONIC_DEFAULT_CTAS[style] || 'SCAN ME';
  const rawTop = ((config as { topText?: string }).topText ?? '').trim().toUpperCase();
  const subTop = rawTop === 'SCAN ME' ? '' : rawTop;

  const dummyCtx = createCanvas(10, 10).getContext('2d') as any;
  const fit = (label: string, maxW: number, targetSz: number) =>
    fitFontSize(dummyCtx, label, Math.max(24, maxW), Math.max(10, targetSz), fontName);

  const matPad = Math.max(u(16), Math.round(rawPad * 0.72 * unit));
  const winW = qrW + matPad * 2;
  const winH = qrH + matPad * 2;
  const ctaH = Math.max(u(48), Math.round(effTextSize * 1.12));
  const ctaTargetSz = Math.round(effTextSize * 0.54);

  // =========================================================================
  // 1. FOOD, CAFÉ & CULINARY SILHOUETTES (8)
  // =========================================================================

  if (style === 'lifted_cloche') {
    const domeW = winW + u(104);
    const newW = domeW + u(44);
    const cx = Math.floor(newW / 2);
    const knobR = u(15);
    const domeH = u(122);
    const knobCy = u(18) + knobR;
    const domeTop = knobCy + knobR - u(3);
    const domeBot = domeTop + domeH;
    const rimH = u(16);
    const winY = domeBot - u(36);
    const trayTop = winY + winH + u(10);
    const trayH = ctaH + u(22);
    const newH = trayTop + trayH + u(16);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    drawCircle(ctx, cx, knobCy, knobR, accentHex);
    const dx0 = cx - domeW / 2;
    const dx1 = cx + domeW / 2;
    const domePts = [
      ...sampleCubic([dx0, domeBot], [dx0, domeTop + u(14)], [cx - domeW * 0.26, domeTop], [cx, domeTop]),
      ...sampleCubic([cx, domeTop], [cx + domeW * 0.26, domeTop], [dx1, domeTop + u(14)], [dx1, domeBot]),
    ];
    drawPolygon(ctx, domePts, inkHex);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(2, u(5));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, domeBot, domeW * 0.36, domeH * 0.72, 0, Math.PI * 1.1, Math.PI * 1.44);
    ctx.stroke();
    ctx.restore();

    fillRoundedRect(ctx, dx0 - u(10), domeBot - rimH / 2, domeW + u(20), rimH, rimH / 2, accentHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(16), cardHex, inkHex, Math.max(2, u(3)));

    const plX0 = u(14);
    const plX1 = newW - u(14);
    drawPolygon(ctx, taperedVesselPts(plX0 + u(10), plX1 - u(10), trayTop, plX0 + u(28), plX1 - u(28), trayTop + trayH, u(16)), inkHex);
    fillRoundedRect(ctx, plX0, trayTop - u(6), plX1 - plX0, u(14), u(7), accentHex);
    if (cta) {
      const fCta = fit(cta, plX1 - plX0 - u(80), ctaTargetSz);
      drawCenteredText(ctx, plX0 + u(34), trayTop + u(10), plX1 - u(34), trayTop + trayH, cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    return out;
  }

  if (style === 'iced_drink_straw') {
    const cupTopW = winW + u(92);
    const cupBotW = winW + u(36);
    const newW = cupTopW + u(48);
    const cx = Math.floor(newW / 2);
    const strawH = u(62);
    const rimY = u(14) + strawH;
    const rimH = u(14);
    const winY = rimY + rimH + u(28);
    const cupBotY = winY + winH + u(20) + ctaH + u(22);
    const newH = cupBotY + u(18);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.save();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(4, u(13));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - u(72), u(22));
    ctx.lineTo(cx - u(32), u(36));
    ctx.lineTo(cx - u(14), rimY + u(32));
    ctx.stroke();
    ctx.restore();

    const tx0 = cx - cupTopW / 2;
    const tx1 = cx + cupTopW / 2;
    const bx0 = cx - cupBotW / 2;
    const bx1 = cx + cupBotW / 2;
    const cupPts = taperedVesselPts(tx0, tx1, rimY + rimH / 2, bx0, bx1, cupBotY, u(20));

    drawPolygon(ctx, cupPts, cardHex);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cupPts[0][0], cupPts[0][1]);
    for (let i = 1; i < cupPts.length; i++) ctx.lineTo(cupPts[i][0], cupPts[i][1]);
    ctx.closePath();
    ctx.clip();
    const waveY = rimY + rimH + u(20);
    const wavePts = [
      ...sampleQuad([tx0 - u(10), waveY], [(tx0 + cx) * 0.5, waveY - u(18)], [cx, waveY]),
      ...sampleQuad([cx, waveY], [(cx + tx1) * 0.5, waveY + u(18)], [tx1 + u(10), waveY]),
      [tx1 + u(10), cupBotY + u(10)] as Pt,
      [tx0 - u(10), cupBotY + u(10)] as Pt,
    ];
    drawPolygon(ctx, wavePts, accentHex);
    ctx.restore();

    drawPolygon(ctx, cupPts, undefined, accentHex, Math.max(2, u(5)));
    fillRoundedRect(ctx, tx0 - u(10), rimY, cupTopW + u(20), rimH, rimH / 2, accentHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(16), cardHex);

    if (cta) {
      const fCta = fit(cta, cupBotW - u(32), ctaTargetSz);
      drawCenteredText(ctx, bx0 + u(12), winY + winH + u(14), bx1 - u(12), cupBotY - u(10), cta, fCta, fontName, ensureReadableCtaHex(textColor, accentHex));
    }
    return out;
  }

  if (style === 'takeout_noodle_carton') {
    const topW = winW + u(96);
    const botW = winW + u(38);
    const newW = topW + u(44);
    const cx = Math.floor(newW / 2);
    const bodyY = u(16) + u(76);
    const winY = bodyY + u(16);
    const ctaY = winY + winH + u(18);
    const bodyBot = ctaY + ctaH + u(20);
    const out = createCanvas(newW, bodyBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.save();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(2, u(6));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, bodyY, u(106), u(76), 0, Math.PI, 0);
    ctx.stroke();
    ctx.restore();

    const tx0 = cx - topW / 2;
    const tx1 = cx + topW / 2;
    const bx0 = cx - botW / 2;
    const bx1 = cx + botW / 2;
    drawPolygon(ctx, [[tx0 + u(16), bodyY], [tx1 - u(16), bodyY], [tx1 - u(36), bodyY - u(30)], [tx0 + u(36), bodyY - u(30)]], accentHex, inkHex, Math.max(2, u(3)));
    drawPolygon(ctx, taperedVesselPts(tx0, tx1, bodyY, bx0, bx1, bodyBot, u(16)), inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    drawCtaPill(ctx, bx0 + u(18), ctaY, bx1 - u(18), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(10));
    return out;
  }

  if (style === 'cinema_popcorn_tub') {
    const topW = winW + u(92);
    const botW = winW + u(36);
    const newW = topW + u(44);
    const cx = Math.floor(newW / 2);
    const bodyY = u(16) + u(78);
    const winY = bodyY + u(18);
    const ctaY = winY + winH + u(18);
    const bodyBot = ctaY + ctaH + u(20);
    const out = createCanvas(newW, bodyBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const puffs: Array<[number, number, number]> = [
      [cx - u(92), bodyY - u(10), u(26)],
      [cx - u(46), bodyY - u(28), u(30)],
      [cx, bodyY - u(36), u(34)],
      [cx + u(46), bodyY - u(26), u(28)],
      [cx + u(92), bodyY - u(10), u(24)],
    ];
    for (const [px, py, pr] of puffs) drawCircle(ctx, px, py, pr, cardHex, inkHex, Math.max(2, u(3)));

    const tx0 = cx - topW / 2;
    const tx1 = cx + topW / 2;
    const bx0 = cx - botW / 2;
    const bx1 = cx + botW / 2;
    const tubPts = taperedVesselPts(tx0, tx1, bodyY, bx0, bx1, bodyBot, u(16));
    drawPolygon(ctx, tubPts, accentHex);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tubPts[0][0], tubPts[0][1]);
    for (let i = 1; i < tubPts.length; i++) ctx.lineTo(tubPts[i][0], tubPts[i][1]);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = hexRgba('#ffffff', 0.24);
    const sw = Math.max(u(24), Math.floor(topW / 9));
    for (const sx of [cx - sw * 2 - sw / 2, cx - sw / 2, cx + sw * 2 - sw / 2]) {
      ctx.fillRect(sx, bodyY, sw, bodyBot - bodyY);
    }
    ctx.restore();

    drawPolygon(ctx, tubPts, undefined, inkHex, Math.max(2, u(4)));
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex, inkHex, Math.max(2, u(3)));
    drawCtaPill(ctx, bx0 + u(16), ctaY, bx1 - u(16), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, u(10));
    return out;
  }

  if (style === 'boba_dome_cup') {
    const topW = winW + u(76);
    const botW = winW + u(32);
    const newW = topW + u(48);
    const cx = Math.floor(newW / 2);
    const lidY = u(16) + u(58) + u(62);
    const rimH = u(16);
    const winY = lidY + rimH + u(14);
    const ctaY = winY + winH + u(18);
    const bodyBot = ctaY + ctaH + u(26);
    const out = createCanvas(newW, bodyBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sw = u(26);
    fillRoundedRect(ctx, cx - sw / 2, u(14), sw, lidY - u(14), u(4), inkHex);
    const tx0 = cx - topW / 2;
    const tx1 = cx + topW / 2;
    const bx0 = cx - botW / 2;
    const bx1 = cx + botW / 2;
    drawPolygon(ctx, archPolygon(tx0 + u(8), lidY - u(62), tx1 - u(8), lidY, u(62)), mixHexStr(accentHex, '#ffffff', 0.72), inkHex, Math.max(2, u(3)));
    drawPolygon(ctx, taperedVesselPts(tx0, tx1, lidY + rimH / 2, bx0, bx1, bodyBot, u(22)), accentHex);
    const pearlCol = mixHexStr(accentHex, inkHex, 0.38);
    const pr = u(9);
    for (let px = bx0 + u(24); px < bx1 - u(18); px += u(28)) {
      const py = bodyBot - u(14) - ((Math.floor(px / u(28)) % 2) ? u(4) : 0);
      drawCircle(ctx, px, py, pr, pearlCol);
    }
    fillRoundedRect(ctx, tx0 - u(10), lidY, topW + u(20), rimH, rimH / 2, inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(16), cardHex);
    drawCtaPill(ctx, bx0 + u(20), ctaY, bx1 - u(20), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'wine_bottle_label') {
    const bodyW = winW + u(56);
    const newW = bodyW + u(44);
    const cx = Math.floor(newW / 2);
    const neckW = Math.max(u(62), Math.floor(bodyW / 4));
    const capY = u(16);
    const capH = u(52);
    const bodyTop = capY + capH + u(78);
    const winY = bodyTop + u(14);
    const ctaY = winY + winH + u(14);
    const bodyBot = ctaY + ctaH + u(20);
    const out = createCanvas(newW, bodyBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx0 = cx - bodyW / 2;
    const bx1 = cx + bodyW / 2;
    const nx0 = cx - neckW / 2;
    const nx1 = cx + neckW / 2;
    fillRoundedRect(ctx, nx0, capY, neckW, capH + u(12), u(6), accentHex);
    fillRoundedRect(ctx, nx0 - u(5), capY, neckW + u(10), u(14), u(4), inkHex);
    const nb = capY + capH + u(12);
    const bottlePts: Pt[] = [
      [nx0, nb],
      ...sampleCubic([nx0, nb], [nx0, nb + u(34)], [bx0, bodyTop - u(42)], [bx0, bodyTop]),
      ...arcPts(bx0 + u(20), bodyBot - u(20), u(20), u(20), 180, 90, 6),
      [bx0 + u(20), bodyBot],
      [bx1 - u(20), bodyBot],
      ...arcPts(bx1 - u(20), bodyBot - u(20), u(20), u(20), 90, 0, 6),
      ...sampleCubic([bx1, bodyTop], [bx1, bodyTop - u(42)], [nx1, nb + u(34)], [nx1, nb]),
    ];
    drawPolygon(ctx, bottlePts, inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(10), cardHex, accentHex, Math.max(1, u(2)));
    if (cta) {
      const fCta = fit(cta, bodyW - u(32), ctaTargetSz);
      drawCenteredText(ctx, bx0 + u(16), ctaY, bx1 - u(16), bodyBot - u(12), cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    return out;
  }

  if (style === 'martini_cocktail_glass') {
    const bowlTopW = winW + u(120);
    const bowlBotW = winW + u(54);
    const newW = bowlTopW + u(48);
    const cx = Math.floor(newW / 2);
    const bowlY = u(16) + u(42);
    const winY = bowlY + u(16);
    const bowlBot = winY + winH + u(44);
    const footY = bowlBot + u(50) - u(4);
    const footW = Math.max(winW + u(16), Math.round(bowlTopW * 0.72));
    const out = createCanvas(newW, footY + ctaH + u(18));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const tx0 = cx - bowlTopW / 2;
    const tx1 = cx + bowlTopW / 2;
    const bx0 = cx - bowlBotW / 2;
    const bx1 = cx + bowlBotW / 2;
    ctx.save();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(2, u(4));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx1 - u(62), u(18));
    ctx.lineTo(tx1 - u(16), bowlY + u(18));
    ctx.stroke();
    ctx.restore();
    drawCircle(ctx, tx1 - u(44), u(36), u(12), accentHex);

    const chalicePts: Pt[] = [
      [tx0, bowlY],
      [tx1, bowlY],
      [bx1, bowlBot - u(26)],
      ...sampleQuad([bx1, bowlBot - u(26)], [bx1 - u(6), bowlBot], [cx, bowlBot]),
      ...sampleQuad([cx, bowlBot], [bx0 + u(6), bowlBot], [bx0, bowlBot - u(26)]),
    ];
    drawPolygon(ctx, chalicePts, inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    ctx.fillStyle = inkHex;
    ctx.fillRect(cx - u(9), bowlBot - u(4), u(18), footY - bowlBot + u(8));
    drawCtaPill(ctx, cx - footW / 2, footY, cx + footW / 2, footY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'charcuterie_paddle') {
    const boardW = winW + u(64);
    const newW = boardW + u(40);
    const cx = Math.floor(newW / 2);
    const boardY = u(14) + u(78);
    const winY = boardY + u(26);
    const ctaY = winY + winH + u(20);
    const boardBot = ctaY + ctaH + u(24);
    const out = createCanvas(newW, boardBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const handleW = u(72);
    fillRoundedRect(ctx, cx - handleW / 2, u(14), handleW, u(96), handleW / 2, inkHex);
    const bx0 = cx - boardW / 2;
    const bx1 = cx + boardW / 2;
    fillRoundedRect(ctx, bx0, boardY, boardW, boardBot - boardY, u(28), inkHex);
    fillRoundedRect(ctx, bx0 + u(14), boardY + u(14), boardW - u(28), boardBot - boardY - u(28), u(20), undefined, 'rgba(255,255,255,0.2)', Math.max(1, u(2)));
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    drawCtaPill(ctx, bx0 + u(34), ctaY, bx1 - u(34), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    drawCircle(ctx, cx, u(14) + u(30), u(11), '#000000');
    ctx.restore();
    return out;
  }

  // =========================================================================
  // 2. TRAVEL, MOBILITY & HOSPITALITY SILHOUETTES (7)
  // =========================================================================

  if (style === 'carryon_suitcase') {
    const caseW = winW + u(64);
    const newW = caseW + u(40);
    const cx = Math.floor(newW / 2);
    const caseY = u(16) + u(66);
    const winY = caseY + u(24);
    const ctaY = winY + winH + u(20);
    const caseBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, caseBot + u(24) + u(12));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const hw = u(104);
    fillRoundedRect(ctx, cx - hw / 2, u(22), hw, caseY - u(6), u(14), undefined, inkHex, Math.max(3, u(10)));
    fillRoundedRect(ctx, cx - hw / 2 + u(10), u(16), hw - u(20), u(16), u(8), accentHex);
    const bx0 = cx - caseW / 2;
    const bx1 = cx + caseW / 2;
    const ww = u(32);
    fillRoundedRect(ctx, bx0 + u(38), caseBot - u(8), ww, u(32), u(8), inkHex);
    fillRoundedRect(ctx, bx1 - u(38) - ww, caseBot - u(8), ww, u(32), u(8), inkHex);
    fillRoundedRect(ctx, bx0, caseY, caseW, caseBot - caseY, u(28), inkHex);

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.17)';
    ctx.lineWidth = Math.max(1, u(2));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx0 + u(18), caseY + u(26)); ctx.lineTo(bx0 + u(18), caseBot - u(26));
    ctx.moveTo(bx1 - u(18), caseY + u(26)); ctx.lineTo(bx1 - u(18), caseBot - u(26));
    ctx.stroke();
    ctx.restore();

    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    drawCtaPill(ctx, bx0 + u(36), ctaY, bx1 - u(36), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(10));
    return out;
  }

  if (style === 'passport_booklet') {
    const bookW = winW + u(68);
    const newW = bookW + u(36);
    const cx = Math.floor(newW / 2);
    const bookY = u(16);
    const winY = bookY + u(62) + u(18);
    const ctaY = winY + winH + u(16);
    const bookBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, bookBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx0 = cx - bookW / 2;
    const bx1 = cx + bookW / 2;
    fillRoundedRect(ctx, bx0, bookY, bookW, bookBot - bookY, [u(10), u(26), u(26), u(10)], inkHex);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(1, u(2));
    ctx.beginPath();
    ctx.moveTo(bx0 + u(18), bookY); ctx.lineTo(bx0 + u(18), bookBot);
    ctx.stroke();
    const gr = u(22);
    const gy = bookY + u(40);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(3));
    ctx.beginPath(); ctx.arc(cx, gy, gr, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(1, u(2));
    ctx.beginPath(); ctx.ellipse(cx, gy, gr * 0.5, gr, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - gr, gy); ctx.lineTo(cx + gr, gy); ctx.stroke();
    ctx.restore();

    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2 + u(4)), winY + matPad, matPad, u(10), cardHex);
    if (cta) {
      const fCta = fit(cta, bookW - u(44), ctaTargetSz);
      drawCenteredText(ctx, bx0 + u(22), ctaY, bx1 - u(18), ctaY + ctaH - u(8), cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
      fillRoundedRect(ctx, cx - u(52), bookBot - u(18), u(104), u(5), u(2), accentHex);
    }
    return out;
  }

  if (style === 'airplane_window') {
    const outerW = winW + u(76);
    const newW = outerW + u(36);
    const cx = Math.floor(newW / 2);
    const bezel = u(18);
    const shadeH = u(62);
    const winY = u(16) + bezel + shadeH + u(14);
    const ctaY = winY + winH + u(16);
    const innerBot = ctaY + ctaH + u(24);
    const outerBot = innerBot + bezel;
    const out = createCanvas(newW, outerBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const ox0 = cx - outerW / 2;
    const ix0 = ox0 + bezel;
    const ix1 = ix0 + outerW - bezel * 2;
    const iy0 = u(16) + bezel;
    const outerR = Math.min(u(94), Math.floor(outerW / 3));
    const innerR = Math.max(u(24), outerR - bezel);

    fillRoundedRect(ctx, ox0, u(16), outerW, outerBot - u(16), outerR, inkHex);
    fillRoundedRect(ctx, ix0, iy0, ix1 - ix0, innerBot - iy0, innerR, cardHex);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ix0, iy0, ix1 - ix0, innerBot - iy0, innerR);
    ctx.clip();
    ctx.fillStyle = accentHex;
    ctx.fillRect(ix0 - u(4), iy0 - u(4), ix1 - ix0 + u(8), shadeH + u(4));
    fillRoundedRect(ctx, cx - u(28), iy0 + shadeH - u(16), u(56), u(8), u(4), '#ffffff');
    ctx.restore();

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, ix0 + u(34), ctaY, ix1 - u(34), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'compass_medallion') {
    const diag = Math.hypot(winW, winH);
    const innerR = Math.ceil(diag * 0.5 + u(28));
    const ringW = Math.max(u(14), Math.round(rawBorder * 1.1 * unit));
    const outerR = innerR + ringW;
    const newW = outerR * 2 + u(44);
    const cx = Math.floor(newW / 2);
    const cy = outerR + u(20);
    const pillY = cy + outerR - Math.floor(ctaH / 2) - u(8);
    const out = createCanvas(newW, pillY + ctaH + u(18));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    drawCircle(ctx, cx, cy, outerR, inkHex);
    drawCircle(ctx, cx, cy, innerR, cardHex);
    const tri = u(16);
    drawPolygon(ctx, [[cx, cy - outerR - u(12)], [cx + tri, cy - innerR + u(10)], [cx - tri, cy - innerR + u(10)]], accentHex);
    drawPolygon(ctx, [[cx + outerR + u(12), cy], [cx + innerR - u(10), cy + tri], [cx + innerR - u(10), cy - tri]], inkHex);
    drawPolygon(ctx, [[cx - outerR - u(12), cy], [cx - innerR + u(10), cy + tri], [cx - innerR + u(10), cy - tri]], inkHex);

    const fCard = fit('N', u(28), u(18));
    drawCenteredText(ctx, cx - u(16), cy - innerR + u(12), cx + u(16), cy - winH / 2 - u(2), 'N', fCard, fontName, accentHex);
    drawCenteredText(ctx, cx - innerR + u(10), cy - u(16), cx - winW / 2 - u(4), cy + u(16), 'W', fCard, fontName, hexRgba(inkHex, 0.58));
    drawCenteredText(ctx, cx + winW / 2 + u(4), cy - u(16), cx + innerR - u(10), cy + u(16), 'E', fCard, fontName, hexRgba(inkHex, 0.58));

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), Math.floor(cy - qrH / 2));
    const pw = Math.max(winW + u(16), Math.round(outerR * 1.15));
    drawCtaPill(ctx, cx - pw / 2, pillY, cx + pw / 2, pillY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2, cardHex, Math.max(2, u(4)));
    return out;
  }

  if (style === 'rearview_hang_tag') {
    const tagW = winW + u(56);
    const newW = tagW + u(36);
    const cx = Math.floor(newW / 2);
    const tagY = u(16) + u(92);
    const winY = tagY + u(26);
    const ctaY = winY + winH + u(18);
    const tagBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, tagBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const tx0 = cx - tagW / 2;
    fillRoundedRect(ctx, tx0, tagY, tagW, tagBot - tagY, u(20), inkHex);
    const hookR = u(46);
    const holeR = u(20);
    const hookCy = u(16) + hookR;
    ctx.fillStyle = inkHex;
    ctx.beginPath();
    ctx.arc(cx, hookCy, hookR, Math.PI, 0);
    ctx.lineTo(cx + hookR, tagY + u(8));
    ctx.lineTo(cx - hookR, tagY + u(8));
    ctx.closePath();
    ctx.fill();

    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    drawCtaPill(ctx, cx - winW / 2, ctaY, cx + winW / 2, ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(10));

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    drawCircle(ctx, cx, hookCy, holeR, '#000000');
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx + holeR - u(2), hookCy, hookR - holeR + u(4), u(20));
    ctx.restore();
    return out;
  }

  if (style === 'highway_route_shield') {
    const shieldW = winW + u(128);
    const newW = shieldW + u(36);
    const cx = Math.floor(newW / 2);
    const topY = u(18);
    const crownH = u(74);
    const winY = topY + crownH + u(16);
    const ctaY = winY + winH + u(16);
    const botY = ctaY + ctaH + u(70);
    const out = createCanvas(newW, botY + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sx0 = cx - shieldW / 2;
    const sx1 = cx + shieldW / 2;
    const shY = topY + u(24);
    const midY = winY + winH + u(8);
    const shieldPts: Pt[] = [
      ...sampleQuad([sx0 + u(10), shY], [(sx0 + cx) * 0.5, shY + u(16)], [cx, topY]),
      ...sampleQuad([cx, topY], [(cx + sx1) * 0.5, shY + u(16)], [sx1 - u(10), shY]),
      [sx1, midY],
      ...sampleCubic([sx1, midY], [sx1, midY + u(74)], [cx + u(58), botY - u(24)], [cx, botY]),
      ...sampleCubic([cx, botY], [cx - u(58), botY - u(24)], [sx0, midY + u(74)], [sx0, midY]),
    ];

    drawPolygon(ctx, shieldPts, inkHex);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(shieldPts[0][0], shieldPts[0][1]);
    for (let i = 1; i < shieldPts.length; i++) ctx.lineTo(shieldPts[i][0], shieldPts[i][1]);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = accentHex;
    ctx.fillRect(sx0 - u(10), topY - u(8), shieldW + u(20), crownH + u(8));
    ctx.restore();
    drawPolygon(ctx, shieldPts, undefined, inkHex, Math.max(2, u(5)));

    if (subTop) {
      const fTop = fit(subTop, shieldW - u(80), u(14));
      drawCenteredText(ctx, sx0 + u(32), topY + u(24), sx1 - u(32), topY + crownH, subTop, fTop, fontName, ensureReadableCtaHex('#ffffff', accentHex));
    } else {
      fillRoundedRect(ctx, cx - u(44), topY + u(42), u(88), u(6), u(3), 'rgba(255,255,255,0.82)');
    }

    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    if (cta) {
      const fCta = fit(cta, winW - u(12), ctaTargetSz);
      drawCenteredText(ctx, cx - winW / 2, ctaY, cx + winW / 2, ctaY + ctaH, cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    return out;
  }

  if (style === 'resort_sun_umbrella') {
    const canopyW = winW + u(108);
    const cardW = winW + u(40);
    const newW = canopyW + u(32);
    const cx = Math.floor(newW / 2);
    const canopyY = u(22);
    const canopyBot = canopyY + u(92);
    const cardY = canopyBot + u(6);
    const winY = cardY + u(16);
    const ctaY = winY + winH + u(14);
    const cardBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, cardBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    fillRoundedRect(ctx, cx - u(5), u(12), u(10), cardY, u(4), inkHex);
    const ux0 = cx - canopyW / 2;
    const ux1 = cx + canopyW / 2;
    const seg = canopyW / 4;
    const canopyPts: Pt[] = [
      ...sampleCubic([ux0, canopyBot], [ux0 + u(12), canopyY + u(22)], [cx - canopyW * 0.28, canopyY], [cx, canopyY]),
      ...sampleCubic([cx, canopyY], [cx + canopyW * 0.28, canopyY], [ux1 - u(12), canopyY + u(22)], [ux1, canopyBot]),
      ...sampleQuad([ux1, canopyBot], [ux1 - seg * 0.5, canopyBot - u(14)], [ux1 - seg, canopyBot]),
      ...sampleQuad([ux1 - seg, canopyBot], [cx + seg * 0.5, canopyBot - u(14)], [cx, canopyBot]),
      ...sampleQuad([cx, canopyBot], [cx - seg * 0.5, canopyBot - u(14)], [ux0 + seg, canopyBot]),
      ...sampleQuad([ux0 + seg, canopyBot], [ux0 + seg * 0.5, canopyBot - u(14)], [ux0, canopyBot]),
    ];
    drawPolygon(ctx, canopyPts, accentHex);
    const stripePts: Pt[] = [
      ...sampleCubic([ux0 + seg, canopyBot - u(4)], [ux0 + seg + u(10), canopyY + u(24)], [cx - u(24), canopyY + u(2)], [cx, canopyY]),
      ...sampleCubic([cx, canopyY], [cx + u(24), canopyY + u(2)], [ux1 - seg - u(10), canopyY + u(24)], [ux1 - seg, canopyBot - u(4)]),
      ...sampleQuad([ux1 - seg, canopyBot], [cx + seg * 0.5, canopyBot - u(14)], [cx, canopyBot]),
      ...sampleQuad([cx, canopyBot], [cx - seg * 0.5, canopyBot - u(14)], [ux0 + seg, canopyBot]),
    ];
    drawPolygon(ctx, stripePts, mixHexStr(accentHex, inkHex, 0.24));

    const cx0 = cx - cardW / 2;
    fillRoundedRect(ctx, cx0, cardY, cardW, cardBot - cardY, u(20), cardHex, inkHex, Math.max(2, u(3)));
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, cx0 + u(20), ctaY, cx0 + cardW - u(20), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, ctaH / 2);
    return out;
  }

  // =========================================================================
  // 3. RETAIL, FASHION & LUXURY GOODS SILHOUETTES (7)
  // =========================================================================

  if (style === 'perfume_flacon') {
    const bodyW = winW + u(68);
    const newW = bodyW + u(36);
    const cx = Math.floor(newW / 2);
    const bodyY = u(16) + u(70);
    const winY = bodyY + u(26);
    const ctaY = winY + winH + u(18);
    const bodyBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, bodyBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    fillRoundedRect(ctx, cx - u(42), u(16), u(84), u(56), u(9), inkHex);
    ctx.fillStyle = accentHex;
    ctx.fillRect(cx - u(26), u(66), u(52), u(24));
    const bx0 = cx - bodyW / 2;
    fillRoundedRect(ctx, bx0, bodyY, bodyW, bodyBot - bodyY, u(30), inkHex);
    fillRoundedRect(ctx, bx0 + u(11), bodyY + u(11), bodyW - u(22), bodyBot - bodyY - u(22), u(22), undefined, 'rgba(255,255,255,0.22)', Math.max(1, u(2)));
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(10), cardHex);
    drawCtaPill(ctx, cx - winW / 2, ctaY, cx + winW / 2, ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(8));
    return out;
  }

  if (style === 'sneaker_drop_box') {
    const lidW = winW + u(98);
    const boxW = winW + u(76);
    const newW = lidW + u(32);
    const cx = Math.floor(newW / 2);
    const lidH = u(60);
    const boxY = u(16) + lidH;
    const winY = boxY + u(14);
    const ctaY = winY + winH + u(18);
    const boxBot = ctaY + ctaH + u(20);
    const out = createCanvas(newW, boxBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    fillRoundedRect(ctx, cx - boxW / 2, boxY - u(6), boxW, boxBot - boxY + u(6), [0, 0, u(14), u(14)], inkHex);
    fillRoundedRect(ctx, cx - lidW / 2, u(16), lidW, lidH, u(9), accentHex, inkHex, Math.max(2, u(3)));
    drawCircle(ctx, cx, u(16) + lidH / 2, u(10), inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(10), cardHex);
    drawCtaPill(ctx, cx - winW / 2, ctaY, cx + winW / 2, ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(8));
    return out;
  }

  if (style === 'apparel_hanger_card') {
    const cardW = winW + u(52);
    const newW = cardW + u(48);
    const cx = Math.floor(newW / 2);
    const cardY = u(16) + u(88);
    const winY = cardY + u(18);
    const ctaY = winY + winH + u(16);
    const cardBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, cardBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const hw = Math.max(u(130), Math.floor(cardW / 2) + u(14));
    ctx.save();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(3, u(6));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(cx, u(34), u(18), Math.PI * 0.92, Math.PI * 2.1);
    ctx.moveTo(cx, u(50)); ctx.lineTo(cx, u(62));
    ctx.stroke();
    ctx.lineWidth = Math.max(3, u(7));
    ctx.beginPath();
    ctx.moveTo(cx - hw, cardY + u(4));
    ctx.lineTo(cx, u(60));
    ctx.lineTo(cx + hw, cardY + u(4));
    ctx.stroke();
    ctx.restore();

    const cx0 = cx - cardW / 2;
    fillRoundedRect(ctx, cx0, cardY, cardW, cardBot - cardY, u(18), cardHex, inkHex, Math.max(2, u(3)));
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, cx0 + u(20), ctaY, cx0 + cardW - u(20), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(10));
    return out;
  }

  if (style === 'watch_case_cushion') {
    const boxW = winW + u(92);
    const newW = boxW + u(36);
    const cx = Math.floor(newW / 2);
    const boxY = u(16);
    const winY = boxY + u(42);
    const claspY = winY + winH + u(20);
    const ctaY = claspY + u(16);
    const boxBot = ctaY + ctaH + u(16);
    const out = createCanvas(newW, boxBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx0 = cx - boxW / 2;
    fillRoundedRect(ctx, bx0, boxY, boxW, boxBot - boxY, u(36), inkHex);
    fillRoundedRect(ctx, bx0 + u(14), boxY + u(14), boxW - u(28), claspY - boxY - u(24), u(26), undefined, 'rgba(255,255,255,0.2)', Math.max(1, u(2)));
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(18), cardHex);
    fillRoundedRect(ctx, cx - u(38), claspY, u(76), u(10), u(5), accentHex);
    if (cta) {
      const fCta = fit(cta, boxW - u(44), ctaTargetSz);
      drawCenteredText(ctx, bx0 + u(22), ctaY, bx0 + boxW - u(22), boxBot - u(10), cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    return out;
  }

  if (style === 'apothecary_jar') {
    const jarW = winW + u(58);
    const newW = jarW + u(40);
    const cx = Math.floor(newW / 2);
    const capW = Math.max(u(130), Math.round(jarW * 0.6));
    const capH = u(46);
    const capY = u(16);
    const shY = capY + capH;
    const winY = shY + u(46);
    const ctaY = winY + winH + u(18);
    const jarBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, jarBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx0 = cx - capW / 2;
    const cx1 = cx + capW / 2;
    fillRoundedRect(ctx, cx0, capY, capW, capH + u(4), u(9), accentHex, inkHex, Math.max(2, u(3)));
    ctx.save();
    ctx.strokeStyle = mixHexStr(accentHex, inkHex, 0.35);
    ctx.lineWidth = Math.max(1, u(2));
    for (let rx = cx0 + u(22); rx < cx1 - u(16); rx += u(26)) {
      ctx.beginPath(); ctx.moveTo(rx, capY + u(5)); ctx.lineTo(rx, shY - u(3)); ctx.stroke();
    }
    ctx.restore();

    const jx0 = cx - jarW / 2;
    const jx1 = cx + jarW / 2;
    const nx0 = cx0 + u(12);
    const nx1 = cx1 - u(12);
    const jarTopY = shY + u(68);
    const jarPts: Pt[] = [
      [nx0, shY],
      ...sampleCubic([nx0, shY], [jx0 + u(10), shY + u(26)], [jx0, jarTopY - u(28)], [jx0, jarTopY]),
      ...arcPts(jx0 + u(32), jarBot - u(32), u(32), u(32), 180, 90, 6),
      [jx0 + u(32), jarBot],
      [jx1 - u(32), jarBot],
      ...arcPts(jx1 - u(32), jarBot - u(32), u(32), u(32), 90, 0, 6),
      ...sampleCubic([jx1, jarTopY], [jx1, jarTopY - u(28)], [jx1 - u(10), shY + u(26)], [nx1, shY]),
    ];
    drawPolygon(ctx, jarPts, inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(12), cardHex);
    if (cta) {
      const fCta = fit(cta, jarW - u(44), ctaTargetSz);
      drawCenteredText(ctx, jx0 + u(20), ctaY, jx1 - u(20), jarBot - u(14), cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    return out;
  }

  if (style === 'satin_ribbon_wrap') {
    const cardW = winW + u(42);
    const tailOut = u(42);
    const newW = cardW + tailOut * 2 + u(24);
    const cx = Math.floor(newW / 2);
    const cardY = u(16);
    const winY = cardY + u(20);
    const ribH = ctaH + u(12);
    const ribY = winY + winH + u(14);
    const out = createCanvas(newW, ribY + ribH + u(26));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx0 = cx - cardW / 2;
    const cx1 = cx + cardW / 2;
    fillRoundedRect(ctx, cx0, cardY, cardW, ribY + u(36) - cardY, u(18), cardHex, inkHex, Math.max(2, u(4)));
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);

    const ty0 = ribY + u(14);
    const ty1 = ty0 + ribH;
    const txL = cx0 - tailOut;
    const txR = cx1 + tailOut;
    const notch = u(18);
    drawPolygon(ctx, [[txL, ty0], [cx0 + u(18), ty0], [cx0 + u(18), ty1], [txL, ty1], [txL + notch, (ty0 + ty1) * 0.5]], inkHex);
    drawPolygon(ctx, [[txR, ty0], [cx1 - u(18), ty0], [cx1 - u(18), ty1], [txR, ty1], [txR - notch, (ty0 + ty1) * 0.5]], inkHex);
    const foldCol = mixHexStr(inkHex, '#000000', 0.3);
    drawPolygon(ctx, [[cx0, ty0], [cx0 + u(18), ribY], [cx0 + u(18), ty0]], foldCol);
    drawPolygon(ctx, [[cx1, ty0], [cx1 - u(18), ribY], [cx1 - u(18), ty0]], foldCol);
    drawCtaPill(ctx, cx0, ribY, cx1, ribY + ribH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(10));
    return out;
  }

  if (style === 'beauty_compact_mirror') {
    const baseW = winW + u(80);
    const newW = baseW + u(36);
    const cx = Math.floor(newW / 2);
    const lidH = u(46);
    const baseY = u(16) + lidH;
    const winY = baseY + u(24);
    const ctaY = winY + winH + u(18);
    const baseBot = ctaY + ctaH + u(24);
    const out = createCanvas(newW, baseBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const lidW = Math.round(baseW * 0.72);
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.ellipse(cx, baseY, lidW / 2, lidH, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = Math.max(2, u(3));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - u(6), lidW * 0.28, lidH * 0.55, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();

    const bx0 = cx - baseW / 2;
    fillRoundedRect(ctx, bx0, baseY, baseW, baseBot - baseY, u(48), inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(26), cardHex);
    drawCtaPill(ctx, bx0 + u(54), ctaY, bx0 + baseW - u(54), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  // =========================================================================
  // 4. MEDIA, MUSIC, GAMING & CREATOR SILHOUETTES (7)
  // =========================================================================

  if (style === 'broadcast_studio_mic') {
    const micW = winW + u(44);
    const newW = micW + u(48);
    const cx = Math.floor(newW / 2);
    const micY = u(16);
    const winY = micY + u(92);
    const micBot = winY + winH + u(38);
    const footY = micBot + u(16);
    const out = createCanvas(newW, footY + ctaH + u(18));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    fillRoundedRect(ctx, cx - micW / 2, micY, micW, micBot - micY, Math.min(u(72), Math.floor(micW / 3)), inkHex);
    ctx.save();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(5));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - u(48), micY + u(30)); ctx.lineTo(cx + u(48), micY + u(30));
    ctx.moveTo(cx - u(66), micY + u(48)); ctx.lineTo(cx + u(66), micY + u(48));
    ctx.moveTo(cx - u(48), micY + u(66)); ctx.lineTo(cx + u(48), micY + u(66));
    ctx.stroke();
    ctx.restore();

    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(16), cardHex);
    ctx.fillStyle = inkHex;
    ctx.fillRect(cx - u(9), micBot - u(4), u(18), footY - micBot + u(8));
    const fw = winW - u(8);
    drawCtaPill(ctx, cx - fw / 2, footY, cx + fw / 2, footY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'handheld_game_console') {
    const shellW = winW + u(92);
    const newW = shellW + u(32);
    const cx = Math.floor(newW / 2);
    const shellY = u(16);
    const bezPad = u(18);
    const winY = shellY + u(28) + bezPad;
    const bezBot = winY + winH + bezPad;
    const pillW = Math.max(u(188), winW - u(12));
    const pillH = Math.max(u(38), ctaH - u(6));
    const dCy = bezBot + u(14) + u(22);
    const py0 = dCy + u(32);
    const shellBot = py0 + pillH + u(20);
    const out = createCanvas(newW, shellBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sx0 = cx - shellW / 2;
    const sx1 = cx + shellW / 2;
    fillRoundedRect(ctx, sx0, shellY, shellW, shellBot - shellY, u(26), inkHex);
    fillRoundedRect(ctx, sx0 + u(24), shellY + u(24), shellW - u(48), bezBot - shellY - u(24), u(16), 'rgba(255,255,255,0.13)');
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(12), cardHex);

    const dCx = sx0 + u(54);
    const arm = u(14);
    const half = u(6);
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.fillRect(dCx - half, dCy - arm, half * 2, arm * 2);
    ctx.fillRect(dCx - arm, dCy - half, arm * 2, half * 2);
    const br = u(11);
    drawCircle(ctx, sx1 - u(42), dCy - u(8), br, accentHex);
    drawCircle(ctx, sx1 - u(72), dCy + u(10), br, hexRgba(accentHex, 0.82));

    drawCtaPill(ctx, cx - pillW / 2, py0, cx + pillW / 2, py0 + pillH, cta, fit, Math.round(ctaTargetSz * 0.92), accentHex, textColor, fontName, pillH / 2);
    return out;
  }

  if (style === 'rangefinder_camera') {
    const bodyW = winW + u(104);
    const newW = bodyW + u(36);
    const cx = Math.floor(newW / 2);
    const bodyY = u(16) + u(32);
    const winY = bodyY + u(38);
    const ctaY = winY + winH + u(18);
    const bodyBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, bodyBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx0 = cx - bodyW / 2;
    fillRoundedRect(ctx, bx0 + u(42), bodyY - u(14), u(38), u(20), u(6), accentHex);
    drawPolygon(ctx, [[cx - u(52), bodyY + u(4)], [cx - u(34), u(16)], [cx + u(34), u(16)], [cx + u(52), bodyY + u(4)]], inkHex);
    fillRoundedRect(ctx, bx0, bodyY, bodyW, bodyBot - bodyY, u(30), inkHex);
    drawCircle(ctx, bx0 + bodyW - u(42), bodyY + u(28), u(8), accentHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(18), cardHex);
    drawCtaPill(ctx, cx - winW / 2, ctaY, cx + winW / 2, ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'cinema_film_strip') {
    const stripW = winW + u(96);
    const newW = stripW + u(32);
    const cx = Math.floor(newW / 2);
    const stripY = u(16);
    const winY = stripY + u(28);
    const ctaY = winY + winH + u(22);
    const stripBot = ctaY + ctaH + u(28);
    const out = createCanvas(newW, stripBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sx0 = cx - stripW / 2;
    const sx1 = cx + stripW / 2;
    fillRoundedRect(ctx, sx0, stripY, stripW, stripBot - stripY, u(12), inkHex);
    const spW = u(18);
    const spH = u(20);
    for (let sy = stripY + u(18); sy < stripBot - spH - u(10); sy += u(36)) {
      fillRoundedRect(ctx, sx0 + u(12), sy, spW, spH, u(3), cardHex);
      fillRoundedRect(ctx, sx1 - u(12) - spW, sy, spW, spH, u(3), cardHex);
    }
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(10), cardHex);
    drawCtaPill(ctx, cx - winW / 2, ctaY, cx + winW / 2, ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(10));
    return out;
  }

  if (style === 'over_ear_headphones') {
    const cardW = winW + u(34);
    const earW = u(34);
    const newW = cardW + earW * 2 + u(56);
    const cx = Math.floor(newW / 2);
    const archTop = u(22);
    const cardY = archTop + u(68);
    const winY = cardY + u(20);
    const ctaY = winY + winH + u(16);
    const cardBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, cardBot + u(18));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const hx0 = u(38);
    const hx1 = newW - u(38);
    ctx.save();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(4, u(18));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, (archTop + cardY + u(150)) * 0.5, (hx1 - hx0) * 0.5, (cardY + u(150) - archTop) * 0.5, 0, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(8));
    ctx.beginPath();
    ctx.ellipse(cx, (archTop + u(4) + cardY + u(140)) * 0.5, (hx1 - hx0 - u(40)) * 0.5, (cardY + u(136) - archTop) * 0.5, 0, Math.PI * 1.29, Math.PI * 1.71);
    ctx.stroke();
    ctx.restore();

    const earY0 = cardY + u(68);
    fillRoundedRect(ctx, u(16), earY0, earW, u(116), earW / 2, accentHex);
    fillRoundedRect(ctx, newW - u(16) - earW, earY0, earW, u(116), earW / 2, accentHex);
    const cx0 = cx - cardW / 2;
    fillRoundedRect(ctx, cx0, cardY, cardW, cardBot - cardY, u(22), cardHex, inkHex, Math.max(2, u(3)));
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, cx0 + u(18), ctaY, cx0 + cardW - u(18), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'video_player_frame') {
    const shellW = winW + u(56);
    const newW = shellW + u(36);
    const cx = Math.floor(newW / 2);
    const shellY = u(16);
    const winY = shellY + u(20);
    const scrubY = winY + winH + u(22);
    const ctaY = scrubY + u(26);
    const shellBot = ctaY + ctaH + u(24);
    const out = createCanvas(newW, shellBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sx0 = cx - shellW / 2;
    const sx1 = cx + shellW / 2;
    fillRoundedRect(ctx, sx0, shellY, shellW, shellBot - shellY, u(20), inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(12), cardHex);

    const barX0 = sx0 + u(26);
    const barW = shellW - u(52);
    const barH = u(7);
    fillRoundedRect(ctx, barX0, scrubY, barW, barH, barH / 2, 'rgba(255,255,255,0.23)');
    const progW = Math.round(barW * 0.44);
    fillRoundedRect(ctx, barX0, scrubY, progW, barH, barH / 2, accentHex);
    drawCircle(ctx, barX0 + progW, scrubY + barH / 2, u(8), '#ffffff');
    drawCtaPill(ctx, sx0 + u(46), ctaY, sx1 - u(46), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'announcement_megaphone') {
    const cardW = winW + u(80);
    const newW = cardW + u(36);
    const cx = Math.floor(newW / 2);
    const badgeR = u(28);
    const cardY = u(16) + badgeR;
    const winY = cardY + u(46);
    const ctaY = winY + winH + u(18);
    const cardBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, cardBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx0 = cx - cardW / 2;
    fillRoundedRect(ctx, cx0, cardY, cardW, cardBot - cardY, u(22), cardHex, inkHex, Math.max(2, u(3)));
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, cx0 + u(26), ctaY, cx0 + cardW - u(26), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, u(12));

    drawCircle(ctx, cx, cardY, badgeR, accentHex, cardHex, Math.max(2, u(4)));
    const megaInk = ensureReadableCtaHex('#ffffff', accentHex);
    drawPolygon(ctx, [[cx - u(15), cardY - u(4)], [cx - u(6), cardY - u(4)], [cx + u(9), cardY - u(13)], [cx + u(9), cardY + u(13)], [cx - u(6), cardY + u(4)], [cx - u(15), cardY + u(4)]], megaInk);
    ctx.save();
    ctx.strokeStyle = megaInk;
    ctx.lineWidth = Math.max(1, u(2));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + u(13), cardY - u(6)); ctx.lineTo(cx + u(19), cardY - u(9));
    ctx.moveTo(cx + u(14), cardY); ctx.lineTo(cx + u(20), cardY);
    ctx.moveTo(cx + u(13), cardY + u(6)); ctx.lineTo(cx + u(19), cardY + u(9));
    ctx.stroke();
    ctx.restore();
    return out;
  }

  // =========================================================================
  // 5. TECH, SAAS & MODERN OFFICE SILHOUETTES (7)
  // =========================================================================

  if (style === 'open_laptop_screen') {
    const lidW = winW + u(56);
    const deckW = lidW + u(76);
    const newW = deckW + u(28);
    const cx = Math.floor(newW / 2);
    const lidY = u(16);
    const winY = lidY + u(26);
    const lidBot = winY + winH + u(18);
    const deckBot = lidBot + ctaH + u(34);
    const out = createCanvas(newW, deckBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const lx0 = cx - lidW / 2;
    const lx1 = cx + lidW / 2;
    const dx0 = cx - deckW / 2;
    const dx1 = cx + deckW / 2;
    fillRoundedRect(ctx, lx0, lidY, lidW, lidBot - lidY + u(6), u(18), inkHex);
    drawCircle(ctx, cx, lidY + u(12), u(3), accentHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(10), cardHex);

    drawPolygon(ctx, taperedVesselPts(dx0 + u(14), dx1 - u(14), lidBot, dx0, dx1, deckBot, u(12)), inkHex);
    fillRoundedRect(ctx, cx - u(34), lidBot, u(68), u(8), u(4), 'rgba(255,255,255,0.25)');
    const ctaY = lidBot + u(18);
    drawCtaPill(ctx, lx0 + u(26), ctaY, lx1 - u(26), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'smartwatch_bezel') {
    const caseW = winW + u(56);
    const newW = caseW + u(40) + u(36);
    const cx = Math.floor(newW / 2);
    const strapH = u(50);
    const caseY = u(16) + strapH;
    const winY = caseY + u(22);
    const ctaY = winY + winH + u(14);
    const caseBot = ctaY + ctaH + u(16);
    const out = createCanvas(newW, caseBot + strapH + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const swT = u(104);
    const swB = u(126);
    drawPolygon(ctx, [[cx - swB / 2, caseY + u(10)], [cx - swT / 2, u(16)], [cx + swT / 2, u(16)], [cx + swB / 2, caseY + u(10)]], accentHex);
    drawPolygon(ctx, [[cx - swB / 2, caseBot - u(10)], [cx - swT / 2, caseBot + strapH], [cx + swT / 2, caseBot + strapH], [cx + swB / 2, caseBot - u(10)]], accentHex);

    const cx0 = cx - caseW / 2;
    const cx1 = cx + caseW / 2;
    fillRoundedRect(ctx, cx1 - u(6), caseY + u(68), u(20), u(50), u(7), accentHex);
    fillRoundedRect(ctx, cx1 - u(6), caseY + u(136), u(16), u(34), u(5), inkHex);
    fillRoundedRect(ctx, cx0, caseY, caseW, caseBot - caseY, u(52), inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(28), cardHex);
    if (cta) {
      const fCta = fit(cta, caseW - u(64), ctaTargetSz);
      drawCenteredText(ctx, cx0 + u(32), ctaY, cx1 - u(32), caseBot - u(10), cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    return out;
  }

  if (style === 'cloud_sync_card') {
    const cardW = winW + u(56);
    const newW = cardW + u(40);
    const cx = Math.floor(newW / 2);
    const cardY = u(16) + u(76);
    const winY = cardY + u(18);
    const ctaY = winY + winH + u(16);
    const cardBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, cardBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    drawCircle(ctx, cx - u(59), cardY - u(27), u(35), accentHex);
    drawCircle(ctx, cx + u(1), u(61), u(47), accentHex);
    drawCircle(ctx, cx + u(57), cardY - u(31), u(37), accentHex);
    ctx.fillStyle = accentHex;
    ctx.fillRect(cx - u(62), cardY - u(32), u(124), u(46));

    const cx0 = cx - cardW / 2;
    fillRoundedRect(ctx, cx0, cardY, cardW, cardBot - cardY, u(22), cardHex, inkHex, Math.max(2, u(3)));
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, cx0 + u(24), ctaY, cx0 + cardW - u(24), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'hardware_security_key') {
    const bodyW = winW + u(44);
    const newW = bodyW + u(40);
    const cx = Math.floor(newW / 2);
    const bodyY = u(16) + u(44);
    const winY = bodyY + u(28);
    const ctaY = winY + winH + u(12);
    const holeCy = ctaY + ctaH + u(22);
    const bodyBot = holeCy + u(30);
    const out = createCanvas(newW, bodyBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const uw = u(94);
    fillRoundedRect(ctx, cx - uw / 2, u(16), uw, bodyY - u(8), u(6), accentHex);
    fillRoundedRect(ctx, cx - u(28), u(26), u(16), u(14), u(2), 'rgba(255,255,255,0.75)');
    fillRoundedRect(ctx, cx + u(12), u(26), u(16), u(14), u(2), 'rgba(255,255,255,0.75)');

    const bx0 = cx - bodyW / 2;
    fillRoundedRect(ctx, bx0, bodyY, bodyW, bodyBot - bodyY, u(28), inkHex);
    drawCircle(ctx, cx, bodyY + u(14), u(5), accentHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    if (cta) {
      const fCta = fit(cta, bodyW - u(32), ctaTargetSz);
      drawCenteredText(ctx, bx0 + u(16), ctaY, bx0 + bodyW - u(16), ctaY + ctaH, cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    drawCircle(ctx, cx, holeCy, u(15), '#000000');
    ctx.restore();
    return out;
  }

  if (style === 'developer_terminal') {
    const shellW = winW + u(76);
    const newW = shellW + u(36);
    const cx = Math.floor(newW / 2);
    const shellY = u(16);
    const barH = u(48);
    const winY = shellY + barH + u(16);
    const ctaY = winY + winH + u(18);
    const shellBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, shellBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sx0 = cx - shellW / 2;
    const sx1 = cx + shellW / 2;
    fillRoundedRect(ctx, sx0, shellY, shellW, shellBot - shellY, u(16), inkHex);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = Math.max(1, u(2));
    ctx.beginPath(); ctx.moveTo(sx0, shellY + barH); ctx.lineTo(sx1, shellY + barH); ctx.stroke();

    const py = shellY + barH / 2;
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(3));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx0 + u(20), py - u(7)); ctx.lineTo(sx0 + u(29), py); ctx.lineTo(sx0 + u(20), py + u(7));
    ctx.moveTo(sx0 + u(33), py + u(7)); ctx.lineTo(sx0 + u(43), py + u(7));
    ctx.stroke();
    ctx.restore();

    if (subTop) {
      const fTop = fit(subTop, shellW - u(80), u(14));
      drawCenteredText(ctx, sx0 + u(54), shellY, sx1 - u(20), shellY + barH, subTop, fTop, fontName, 'rgba(255,255,255,0.82)');
    } else {
      [0.78, 0.55, 0.35].forEach((al, idx) => {
        drawCircle(ctx, sx1 - u(24) - idx * u(16), py, u(4), `rgba(255,255,255,${al})`);
      });
    }
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(12), cardHex);
    drawCtaPill(ctx, sx0 + u(26), ctaY, sx1 - u(26), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(8));
    return out;
  }

  if (style === 'pinned_note_card') {
    const cardW = winW + u(58);
    const newW = cardW + u(44);
    const cx = Math.floor(newW / 2) - u(4);
    const pinR = u(22);
    const cardY = u(16) + pinR;
    const winY = cardY + u(34);
    const ctaY = winY + winH + u(16);
    const cardBot = ctaY + ctaH + u(24);
    const out = createCanvas(newW, cardBot + u(24));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx0 = cx - cardW / 2;
    fillRoundedRect(ctx, cx0 + u(8), cardY + u(8), cardW, cardBot - cardY, u(16), hexRgba(inkHex, 0.15));
    fillRoundedRect(ctx, cx0, cardY, cardW, cardBot - cardY, u(16), cardHex, inkHex, Math.max(2, u(3)));
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, cx0 + u(26), ctaY, cx0 + cardW - u(26), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, u(10));
    drawCircle(ctx, cx, cardY, pinR, accentHex, inkHex, Math.max(2, u(3)));
    drawCircle(ctx, cx - u(7), cardY - u(7), u(6), 'rgba(255,255,255,0.62)');
    return out;
  }

  if (style === 'architect_desk_lamp') {
    const cardW = winW + u(46);
    const newW = cardW + u(64);
    const cx = Math.floor(newW / 2);
    const shadeY = u(12) + u(24);
    const shadeBot = shadeY + u(50);
    const cardY = shadeBot + u(22);
    const winY = cardY + u(16);
    const ctaY = winY + winH + u(14);
    const cardBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, cardBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.fillStyle = inkHex;
    ctx.fillRect(cx - u(3), u(10), u(6), shadeY - u(4));
    const shadeW = u(116);
    drawPolygon(ctx, archPolygon(cx - shadeW / 2, shadeY, cx + shadeW / 2, shadeBot, u(50)), inkHex);
    drawPolygon(ctx, [[cx - shadeW / 2 + u(6), shadeBot], [cx + shadeW / 2 - u(6), shadeBot], [newW - u(18), cardY + u(108)], [u(18), cardY + u(108)]], hexRgba(accentHex, 0.12));

    const cx0 = cx - cardW / 2;
    fillRoundedRect(ctx, cx0, cardY, cardW, cardBot - cardY, u(20), cardHex, inkHex, Math.max(2, u(3)));
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, cx0 + u(20), ctaY, cx0 + cardW - u(20), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  // =========================================================================
  // 6. WELLNESS, FITNESS, BEAUTY & LIFESTYLE SILHOUETTES (7)
  // =========================================================================

  if (style === 'gym_kettlebell') {
    const bellW = winW + u(76);
    const newW = bellW + u(36);
    const cx = Math.floor(newW / 2);
    const bellY = u(18) + u(76);
    const winY = bellY + u(22);
    const ctaY = winY + winH + u(18);
    const bellBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, bellBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const hw = u(150);
    fillRoundedRect(ctx, cx - hw / 2, u(18), hw, bellY + u(6), u(44), undefined, inkHex, Math.max(4, u(20)));
    const bx0 = cx - bellW / 2;
    fillRoundedRect(ctx, bx0, bellY, bellW, bellBot - bellY, u(64), inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(18), cardHex);
    drawCtaPill(ctx, bx0 + u(46), ctaY, bx0 + bellW - u(46), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'spa_sun_arch') {
    const archW = winW + u(72);
    const newW = archW + u(36);
    const cx = Math.floor(newW / 2);
    const archY = u(16);
    const horizonY = archY + u(68);
    const winY = horizonY + u(20);
    const ctaY = winY + winH + u(16);
    const archBot = ctaY + ctaH + u(24);
    const out = createCanvas(newW, archBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const ax0 = cx - archW / 2;
    drawPolygon(ctx, archPolygon(ax0, archY, ax0 + archW, archBot, u(142), u(20)), cardHex, inkHex, Math.max(2, u(3)));
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(cx, horizonY, u(36), Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(1, u(2));
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - u(66), horizonY); ctx.lineTo(cx + u(66), horizonY); ctx.stroke();
    ctx.restore();

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, ax0 + u(28), ctaY, ax0 + archW - u(28), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'salon_vanity_arch') {
    const archW = winW + u(76);
    const newW = archW + u(36);
    const cx = Math.floor(newW / 2);
    const archY = u(16);
    const bezel = u(16);
    const winY = archY + u(76);
    const glassBot = winY + winH + u(14);
    const ctaY = glassBot + u(12);
    const archBot = ctaY + ctaH + u(16);
    const out = createCanvas(newW, archBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const ax0 = cx - archW / 2;
    const ax1 = cx + archW / 2;
    drawPolygon(ctx, archPolygon(ax0, archY, ax1, archBot, u(138), u(18)), inkHex);
    drawPolygon(ctx, archPolygon(ax0 + bezel, archY + bezel, ax1 - bezel, glassBot, u(138) - bezel), cardHex);
    const sy = archY + u(46);
    drawPolygon(ctx, [[cx, sy - u(16)], [cx + u(4), sy - u(4)], [cx + u(16), sy], [cx + u(4), sy + u(4)], [cx, sy + u(16)], [cx - u(4), sy + u(4)], [cx - u(16), sy], [cx - u(4), sy - u(4)]], accentHex);

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    if (cta) {
      const fCta = fit(cta, archW - u(48), ctaTargetSz);
      drawCenteredText(ctx, ax0 + u(24), ctaY, ax1 - u(24), archBot - u(10), cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    return out;
  }

  if (style === 'botanical_planter') {
    const potTopW = winW + u(92);
    const potBotW = winW + u(38);
    const newW = potTopW + u(44);
    const cx = Math.floor(newW / 2);
    const rimY = u(16) + u(72);
    const rimH = u(22);
    const winY = rimY + rimH + u(10);
    const ctaY = winY + winH + u(18);
    const potBot = ctaY + ctaH + u(20);
    const out = createCanvas(newW, potBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    drawPolygon(ctx, [...sampleCubic([cx, rimY + u(6)], [cx - u(16), rimY - u(36)], [cx - u(60), rimY - u(62)], [cx - u(84), rimY - u(46)]), ...sampleCubic([cx - u(84), rimY - u(46)], [cx - u(72), rimY - u(18)], [cx - u(38), rimY + u(4)], [cx, rimY + u(6)])], accentHex);
    drawPolygon(ctx, [...sampleCubic([cx, rimY + u(6)], [cx + u(16), rimY - u(36)], [cx + u(60), rimY - u(62)], [cx + u(84), rimY - u(46)]), ...sampleCubic([cx + u(84), rimY - u(46)], [cx + u(72), rimY - u(18)], [cx + u(38), rimY + u(4)], [cx, rimY + u(6)])], mixHexStr(accentHex, '#ffffff', 0.18));
    drawPolygon(ctx, [...sampleCubic([cx, rimY + u(6)], [cx - u(18), rimY - u(38)], [cx - u(14), u(16)], [cx, u(14)]), ...sampleCubic([cx, u(14)], [cx + u(14), u(16)], [cx + u(18), rimY - u(38)], [cx, rimY + u(6)])], inkHex);

    const tx0 = cx - potTopW / 2;
    const bx0 = cx - potBotW / 2;
    drawPolygon(ctx, taperedVesselPts(tx0, tx0 + potTopW, rimY + rimH / 2, bx0, bx0 + potBotW, potBot, u(18)), inkHex);
    fillRoundedRect(ctx, tx0 - u(10), rimY, potTopW + u(20), rimH, u(10), inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    drawCtaPill(ctx, bx0 + u(16), ctaY, bx0 + potBotW - u(16), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'insulated_tumbler_flask') {
    const bodyW = winW + u(56);
    const newW = bodyW + u(44);
    const cx = Math.floor(newW / 2);
    const loopH = u(34);
    const capH = u(32);
    const bodyY = u(16) + loopH + capH + u(34);
    const winY = bodyY + u(10);
    const ctaY = winY + winH + u(16);
    const bodyBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, bodyBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const capW = u(96);
    fillRoundedRect(ctx, cx - u(30), u(16), u(60), loopH + u(14), u(16), undefined, inkHex, Math.max(2, u(8)));
    const capY = u(16) + loopH;
    fillRoundedRect(ctx, cx - capW / 2, capY, capW, capH + u(6), u(8), accentHex);
    const bx0 = cx - bodyW / 2;
    const bx1 = cx + bodyW / 2;
    const shPts: Pt[] = [
      [cx - capW / 2, capY + capH],
      [cx + capW / 2, capY + capH],
      [bx1, bodyY + u(12)],
      ...arcPts(bx1 - u(24), bodyBot - u(24), u(24), u(24), 0, 90, 6),
      ...arcPts(bx0 + u(24), bodyBot - u(24), u(24), u(24), 90, 180, 6),
      [bx0, bodyY + u(12)],
    ];
    drawPolygon(ctx, shPts, inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    if (cta) {
      const fCta = fit(cta, bodyW - u(32), ctaTargetSz);
      drawCenteredText(ctx, bx0 + u(16), ctaY, bx1 - u(16), bodyBot - u(12), cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    return out;
  }

  if (style === 'luxury_candle_jar') {
    const jarW = winW + u(56);
    const newW = jarW + u(40);
    const cx = Math.floor(newW / 2);
    const jarY = u(16) + u(72);
    const winY = jarY + u(20);
    const ctaY = winY + winH + u(16);
    const jarBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, jarBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.fillStyle = inkHex;
    ctx.fillRect(cx - u(3), jarY - u(22), u(6), u(26));
    const fTop = u(16);
    const fBot = jarY - u(16);
    drawPolygon(ctx, [...sampleCubic([cx, fTop], [cx + u(20), fTop + u(22)], [cx + u(22), fBot - u(10)], [cx, fBot]), ...sampleCubic([cx, fBot], [cx - u(22), fBot - u(10)], [cx - u(20), fTop + u(22)], [cx, fTop])], accentHex);
    drawPolygon(ctx, [...sampleCubic([cx, fTop + u(26)], [cx + u(8), fTop + u(36)], [cx + u(8), fBot - u(8)], [cx, fBot - u(3)]), ...sampleCubic([cx, fBot - u(3)], [cx - u(8), fBot - u(8)], [cx - u(8), fTop + u(36)], [cx, fTop + u(26)])], '#ffffff');

    const jx0 = cx - jarW / 2;
    fillRoundedRect(ctx, jx0, jarY, jarW, jarBot - jarY, u(22), inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(10), cardHex);
    drawCtaPill(ctx, jx0 + u(26), ctaY, jx0 + jarW - u(26), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  if (style === 'clinic_pulse_card') {
    const cardW = winW + u(64);
    const newW = cardW + u(36);
    const cx = Math.floor(newW / 2);
    const cardY = u(16);
    const barH = u(58);
    const winY = cardY + barH + u(16);
    const ctaY = winY + winH + u(16);
    const cardBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, cardBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx0 = cx - cardW / 2;
    const cx1 = cx + cardW / 2;
    fillRoundedRect(ctx, cx0, cardY, cardW, cardBot - cardY, u(20), cardHex);
    fillRoundedRect(ctx, cx0, cardY, cardW, barH, [u(20), u(20), 0, 0], inkHex);
    fillRoundedRect(ctx, cx0, cardY, cardW, cardBot - cardY, u(20), undefined, inkHex, Math.max(2, u(3)));

    const ey = cardY + barH / 2 + u(2);
    ctx.save();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(4));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx0 + u(26), ey);
    ctx.lineTo(cx - u(44), ey);
    ctx.lineTo(cx - u(30), ey - u(16));
    ctx.lineTo(cx - u(14), ey + u(16));
    ctx.lineTo(cx + u(2), ey - u(22));
    ctx.lineTo(cx + u(16), ey + u(8));
    ctx.lineTo(cx + u(28), ey);
    ctx.lineTo(cx1 - u(26), ey);
    ctx.stroke();
    ctx.restore();

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, cx0 + u(28), ctaY, cx1 - u(28), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, ctaH / 2);
    return out;
  }

  // =========================================================================
  // 7. ARCHITECTURE, ART & EDITORIAL PREMIUM SILHOUETTES (7)
  // =========================================================================

  if (style === 'museum_wall_plinth') {
    const frameW = winW + u(76);
    const newW = frameW + u(40);
    const cx = Math.floor(newW / 2);
    const frameY = u(16);
    const molding = u(20);
    const winY = frameY + molding + u(14);
    const frameBot = winY + winH + u(14) + molding;
    const placardY = frameBot + u(22);
    const placardH = ctaH + u(26);
    const out = createCanvas(newW, placardY + placardH + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const fx0 = cx - frameW / 2;
    fillRoundedRect(ctx, fx0, frameY, frameW, frameBot - frameY, u(4), inkHex);
    ctx.fillStyle = cardHex;
    ctx.fillRect(fx0 + molding, frameY + molding, frameW - molding * 2, frameBot - frameY - molding * 2);
    ctx.strokeStyle = hexRgba(inkHex, 0.25);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.strokeRect(fx0 + molding + u(14), frameY + molding + u(14), frameW - (molding + u(14)) * 2, frameBot - frameY - (molding + u(14)) * 2);
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);

    const px0 = fx0 + u(26);
    const pw = frameW - u(52);
    fillRoundedRect(ctx, px0, placardY, pw, placardH, u(4), cardHex, inkHex, Math.max(2, u(3)));
    ctx.fillStyle = accentHex;
    ctx.fillRect(px0, placardY, u(9), placardH);
    if (subTop) {
      const fSub = fit(subTop, pw - u(32), u(12));
      drawCenteredText(ctx, px0 + u(18), placardY + u(6), px0 + pw - u(14), placardY + u(24), subTop, fSub, fontName, accentHex);
      if (cta) {
        const fCta = fit(cta, pw - u(36), ctaTargetSz);
        drawCenteredText(ctx, px0 + u(18), placardY + u(24), px0 + pw - u(14), placardY + placardH - u(4), cta, fCta, fontName, inkHex);
      }
    } else {
      fillRoundedRect(ctx, px0 + u(22), placardY + u(12), u(52), u(4), u(2), accentHex);
      if (cta) {
        const fCta = fit(cta, pw - u(36), ctaTargetSz);
        drawCenteredText(ctx, px0 + u(18), placardY + u(18), px0 + pw - u(14), placardY + placardH - u(6), cta, fCta, fontName, inkHex);
      }
    }
    return out;
  }

  if (style === 'classical_gallery_arch') {
    const archW = winW + u(68);
    const plinthW = archW + u(38);
    const newW = plinthW + u(32);
    const cx = Math.floor(newW / 2);
    const archY = u(16);
    const archH = u(140);
    const winY = archY + u(92);
    const plinthY = winY + winH + u(14);
    const plinthH = ctaH + u(22);
    const out = createCanvas(newW, plinthY + plinthH + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const ax0 = cx - archW / 2;
    const ax1 = cx + archW / 2;
    drawPolygon(ctx, archPolygon(ax0, archY, ax1, plinthY + u(4), archH), cardHex, inkHex, Math.max(2, u(3)));
    ctx.save();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(3));
    ctx.beginPath();
    ctx.ellipse(cx, archY + archH, (archW - u(36)) * 0.5, archH - u(18), 0, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
    drawPolygon(ctx, [[cx - u(9), archY], [cx + u(9), archY], [cx + u(5), archY + u(26)], [cx - u(5), archY + u(26)]], accentHex);

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    const px0 = cx - plinthW / 2;
    fillRoundedRect(ctx, px0, plinthY, plinthW, plinthH, u(8), inkHex);
    if (cta) {
      const fCta = fit(cta, plinthW - u(44), ctaTargetSz);
      drawCenteredText(ctx, px0 + u(22), plinthY, px0 + plinthW - u(22), plinthY + plinthH, cta, fCta, fontName, ensureReadableCtaHex(textColor, inkHex));
    }
    return out;
  }

  if (style === 'award_trophy_cup') {
    const cupW = winW + u(44);
    const handleSpan = u(46);
    const newW = cupW + handleSpan * 2 + u(36);
    const cx = Math.floor(newW / 2);
    const cupY = u(16);
    const winY = cupY + u(18);
    const cupBot = winY + winH + u(54);
    const baseY = cupBot + u(30);
    const baseH = ctaH + u(20);
    const out = createCanvas(newW, baseY + baseH + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx0 = cx - cupW / 2;
    const cx1 = cx + cupW / 2;
    fillRoundedRect(ctx, cx0 - handleSpan, cupY + u(48), handleSpan + u(18), u(108), u(26), undefined, accentHex, Math.max(3, u(10)));
    fillRoundedRect(ctx, cx1 - u(18), cupY + u(48), handleSpan + u(18), u(108), u(26), undefined, accentHex, Math.max(3, u(10)));

    const cupPts: Pt[] = [
      [cx0, cupY],
      [cx1, cupY],
      [cx1, cupBot - u(52)],
      ...sampleCubic([cx1, cupBot - u(52)], [cx1, cupBot - u(14)], [cx + u(56), cupBot], [cx, cupBot]),
      ...sampleCubic([cx, cupBot], [cx - u(56), cupBot], [cx0, cupBot - u(14)], [cx0, cupBot - u(52)]),
    ];
    drawPolygon(ctx, cupPts, inkHex);
    drawQrWindow(ctx, baseCanvas, Math.floor(cx - qrW / 2), winY + matPad, matPad, u(14), cardHex);
    ctx.fillStyle = accentHex;
    ctx.fillRect(cx - u(16), cupBot - u(4), u(32), baseY - cupBot + u(8));
    const bw = winW + u(16);
    drawCtaPill(ctx, cx - bw / 2, baseY, cx + bw / 2, baseY + baseH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, u(12));
    return out;
  }

  if (style === 'ribbon_tied_invite') {
    const ribLeft = u(56);
    const cardW = ribLeft + winW + u(38);
    const newW = cardW + u(36);
    const cx = Math.floor(newW / 2);
    const cardX0 = cx - cardW / 2;
    const cardX1 = cx + cardW / 2;
    const cardY = u(16);
    const winY = cardY + u(32);
    const ctaY = winY + winH + u(18);
    const cardBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, cardBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    fillRoundedRect(ctx, cardX0, cardY, cardW, cardBot - cardY, u(14), cardHex);
    const ribX = cardX0 + u(26);
    const ribW = u(26);
    ctx.fillStyle = accentHex;
    ctx.fillRect(ribX, cardY, ribW, cardBot - cardY);
    fillRoundedRect(ctx, cardX0, cardY, cardW, cardBot - cardY, u(14), undefined, inkHex, Math.max(2, u(3)));

    const scx = ribX + ribW / 2;
    const scy = winY + winH / 2;
    drawCircle(ctx, scx, scy, u(22), inkHex, cardHex, Math.max(2, u(3)));
    drawPolygon(ctx, [[scx, scy - u(10)], [scx + u(3), scy - u(3)], [scx + u(10), scy], [scx + u(3), scy + u(3)], [scx, scy + u(10)], [scx - u(3), scy + u(3)], [scx - u(10), scy], [scx - u(3), scy - u(3)]], accentHex);

    ctx.drawImage(baseCanvas, Math.floor(ribX + ribW + u(18) + matPad), winY + matPad);
    drawCtaPill(ctx, ribX + ribW + u(18), ctaY, cardX1 - u(18), ctaY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, u(8));
    return out;
  }

  if (style === 'hardcover_book') {
    const spinePad = u(28);
    const bookW = spinePad + winW + u(42);
    const newW = bookW + u(40);
    const cx = Math.floor(newW / 2);
    const bx0 = cx - bookW / 2;
    const bx1 = cx + bookW / 2;
    const bookY = u(16);
    const winY = bookY + u(34);
    const ctaY = winY + winH + u(18);
    const coverBot = ctaY + ctaH + u(20);
    const pagesH = u(30);
    const pagesBot = coverBot + pagesH;
    const ribDrop = u(26);
    const out = createCanvas(newW, pagesBot + ribDrop + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const rx0 = bx1 - u(88);
    const rx1 = rx0 + u(32);
    drawPolygon(ctx, [[rx0, pagesBot - u(4)], [rx1, pagesBot - u(4)], [rx1, pagesBot + ribDrop], [(rx0 + rx1) * 0.5, pagesBot + ribDrop - u(14)], [rx0, pagesBot + ribDrop]], accentHex);
    fillRoundedRect(ctx, bx0, bookY, bookW, pagesBot - bookY, u(16), inkHex);
    const pagesR = Math.max(2, Math.floor(pagesH / 2) - u(2));
    fillRoundedRect(ctx, bx0, coverBot, bookW - u(8), pagesH, [pagesR, 0, 0, pagesR], cardHex, inkHex, Math.max(2, u(3)));

    ctx.save();
    ctx.strokeStyle = hexRgba(inkHex, 0.28);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.beginPath(); ctx.moveTo(bx0 + u(22), coverBot + pagesH / 2); ctx.lineTo(bx1 - u(16), coverBot + pagesH / 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.beginPath(); ctx.moveTo(bx0 + spinePad, bookY); ctx.lineTo(bx0 + spinePad, coverBot); ctx.stroke();
    ctx.restore();

    drawQrWindow(ctx, baseCanvas, Math.floor(bx0 + spinePad + u(12) + matPad), winY + matPad, matPad, u(10), cardHex);
    drawCtaPill(ctx, bx0 + spinePad + u(12), ctaY, bx1 - u(20), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(8));
    return out;
  }

  if (style === 'rolled_blueprint') {
    const sheetW = winW + u(56);
    const rollW = sheetW + u(36);
    const newW = rollW + u(32);
    const cx = Math.floor(newW / 2);
    const rollH = u(54);
    const rollY = u(16);
    const winY = rollY + rollH + u(18);
    const ctaY = winY + winH + u(16);
    const sheetBot = ctaY + ctaH + u(22);
    const out = createCanvas(newW, sheetBot + u(16));
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sx0 = cx - sheetW / 2;
    const sx1 = cx + sheetW / 2;
    const rx0 = cx - rollW / 2;
    const rx1 = cx + rollW / 2;
    fillRoundedRect(ctx, sx0, rollY + rollH / 2, sheetW, sheetBot - (rollY + rollH / 2), [0, 0, u(14), u(14)], cardHex, inkHex, Math.max(2, u(3)));
    fillRoundedRect(ctx, rx0, rollY, rollW, rollH, rollH / 2, inkHex);
    const rcx = rx0 + rollH / 2;
    const rcy = rollY + rollH / 2;
    drawCircle(ctx, rcx, rcy, u(14), accentHex);
    drawCircle(ctx, rcx, rcy, u(5), cardHex);

    if (subTop) {
      const fSub = fit(subTop, rollW - u(80), u(13));
      drawCenteredText(ctx, rx0 + rollH + u(6), rollY, rx1 - u(16), rollY + rollH, subTop, fSub, fontName, 'rgba(255,255,255,0.88)');
    } else {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = Math.max(1, u(2));
      for (let tx = rx0 + rollH + u(16); tx < rx1 - u(20); tx += u(22)) {
        ctx.beginPath(); ctx.moveTo(tx, rollY + rollH - u(10)); ctx.lineTo(tx, rollY + rollH - u(4)); ctx.stroke();
      }
      ctx.restore();
    }

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), winY + matPad);
    drawCtaPill(ctx, sx0 + u(22), ctaY, sx1 - u(22), ctaY + ctaH, cta, fit, ctaTargetSz, accentHex, textColor, fontName, u(8));
    return out;
  }

  // 50. scalloped_ribbon_seal
  const diag = Math.hypot(winW, winH);
  const innerR = Math.ceil(diag * 0.5 + u(22));
  const outerR = innerR + u(28);
  const scallopIn = innerR + u(12);
  const newW = outerR * 2 + u(40);
  const cx = Math.floor(newW / 2);
  const cy = outerR + u(16);
  const pillY = cy + outerR - Math.floor(ctaH / 2) - u(10);
  const tailBot = Math.max(cy + outerR + u(86), pillY + ctaH + u(46));
  const out = createCanvas(newW, Math.max(tailBot, pillY + ctaH) + u(16));
  const ctx = out.getContext('2d') as any;
  if (!ctx) return baseCanvas;

  drawPolygon(ctx, [[cx - u(78), cy + outerR * 0.62], [cx - u(22), cy + outerR * 0.62], [cx - u(38), tailBot], [cx - u(66), tailBot - u(22)], [cx - u(96), tailBot]], accentHex);
  drawPolygon(ctx, [[cx + u(22), cy + outerR * 0.62], [cx + u(78), cy + outerR * 0.62], [cx + u(96), tailBot], [cx + u(66), tailBot - u(22)], [cx + u(38), tailBot]], accentHex);

  const pts: Pt[] = [];
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16 - Math.PI * 0.5;
    const r = i % 2 === 0 ? outerR : scallopIn;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  drawPolygon(ctx, pts, inkHex);
  drawCircle(ctx, cx, cy, innerR, cardHex);
  ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), Math.floor(cy - qrH / 2));

  const pw = Math.max(winW + u(12), Math.round(outerR * 1.16));
  drawCtaPill(ctx, cx - pw / 2, pillY, cx + pw / 2, pillY + ctaH, cta, fit, ctaTargetSz, inkHex, textColor, fontName, ctaH / 2, cardHex, Math.max(2, u(4)));
  return out;
}
