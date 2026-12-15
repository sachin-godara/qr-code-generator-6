/**
 * realworldFrames.ts — Client Canvas 2D / Web Worker parity for Real-World QR Frames (Batch 1).
 * Mirrors backend/engines/frames/realworld_frames.py 1:1 with zero React/DOM imports.
 */

import { createCanvas, type AnyCanvas } from '../canvasFactory';
import type { CanvasQRConfig } from '../types';
import {
  ensureReadableInkHex,
  fitFontSize,
  luminanceHex,
  mixHex,
} from './colorAndFontUtils';
import {
  drawCenteredText,
  drawPolygon,
  fillRoundedRect,
  resolvePalette,
  roundedCornerArcPts,
  type RealworldTSCtx,
} from './realworldCommon';
import { renderBatch2CanvasFrame } from './realworldEventsBusiness';
import { renderBatch3CanvasFrame } from './realworldSignagePackaging';
import { renderBatch4CanvasFrame } from './realworldMinimal';

export type RealworldCategory =
  | 'retail'
  | 'hospitality'
  | 'events'
  | 'business'
  | 'signage'
  | 'packaging'
  | 'minimal';

export const REALWORLD_FRAME_CATEGORIES: Record<string, RealworldCategory> = {
  // Batch 1
  pay_here_stand: 'retail',
  shelf_talker: 'retail',
  loyalty_punch_card: 'retail',
  gift_card_sleeve: 'retail',
  product_care_label: 'retail',
  warranty_card: 'retail',
  flash_sale_tag: 'retail',
  checkout_counter_tent: 'retail',
  bar_coaster_ring: 'hospitality',
  takeaway_bag_seal: 'hospitality',
  hotel_door_hanger: 'hospitality',
  waitlist_clipboard: 'hospitality',
  // Batch 2
  hotel_key_card: 'hospitality',
  tip_jar_card: 'hospitality',
  allergen_info_card: 'hospitality',
  event_wristband: 'events',
  expo_booth_banner: 'events',
  calendar_date_tile: 'events',
  valet_parking_ticket: 'events',
  speaker_slide_overlay: 'events',
  guest_checkin_plaque: 'events',
  vcard_contact_tile: 'business',
  portfolio_folder_tab: 'business',
  resume_corner_badge: 'business',
  calendar_booking_card: 'business',
  podcast_cover_tile: 'business',
  link_in_bio_stack: 'business',
  // Batch 3
  real_estate_yard_sign: 'signage',
  business_hours_plaque: 'signage',
  service_fleet_magnet: 'signage',
  property_spec_card: 'signage',
  pet_collar_tag: 'signage',
  emergency_ice_tag: 'signage',
  quickstart_manual: 'packaging',
  assembly_video_box: 'packaging',
  eco_packaging_badge: 'packaging',
  tamper_authenticity_seal: 'packaging',
  software_license_card: 'packaging',
  hardware_support_sticker: 'packaging',
  smart_home_setup: 'packaging',
  // Batch 4
  offset_brutalist_shadow: 'minimal',
  perforated_tear_tab: 'minimal',
  step_123_guide: 'minimal',
  dual_tone_cradle: 'minimal',
  floating_bottom_sheet: 'minimal',
  minimal_outline_pill: 'minimal',
};

export const REALWORLD_TEXT_STYLES = new Set(Object.keys(REALWORLD_FRAME_CATEGORIES));

export const REALWORLD_DEFAULT_CTAS: Record<string, string> = {
  // Batch 1
  pay_here_stand: 'SCAN TO PAY',
  shelf_talker: 'SCAN FOR PRICE',
  loyalty_punch_card: 'COLLECT REWARDS',
  gift_card_sleeve: 'REDEEM GIFT',
  product_care_label: 'CARE GUIDE',
  warranty_card: 'ACTIVATE WARRANTY',
  flash_sale_tag: 'CLAIM OFFER',
  checkout_counter_tent: 'TAP OR SCAN',
  bar_coaster_ring: 'DRINK MENU',
  takeaway_bag_seal: 'ORDER DIRECT',
  hotel_door_hanger: 'ROOM SERVICE',
  waitlist_clipboard: 'JOIN WAITLIST',
  // Batch 2
  hotel_key_card: 'GUEST GUIDE',
  tip_jar_card: 'LEAVE A TIP',
  allergen_info_card: 'INGREDIENTS',
  event_wristband: 'CHECK IN',
  expo_booth_banner: 'BOOK DEMO',
  calendar_date_tile: 'SAVE THE DATE',
  valet_parking_ticket: 'PAY PARKING',
  speaker_slide_overlay: 'GET SLIDES',
  guest_checkin_plaque: 'CHECK IN HERE',
  vcard_contact_tile: 'SAVE CONTACT',
  portfolio_folder_tab: 'VIEW WORK',
  resume_corner_badge: 'LIVE RESUME',
  calendar_booking_card: 'BOOK A CALL',
  podcast_cover_tile: 'LISTEN NOW',
  link_in_bio_stack: 'ALL MY LINKS',
  // Batch 3
  real_estate_yard_sign: 'TOUR HOME',
  business_hours_plaque: 'SEE HOURS',
  service_fleet_magnet: 'FREE QUOTE',
  property_spec_card: 'FLOOR PLAN',
  pet_collar_tag: 'IF FOUND · SCAN',
  emergency_ice_tag: 'EMERGENCY INFO',
  quickstart_manual: 'SETUP GUIDE',
  assembly_video_box: 'WATCH SETUP',
  eco_packaging_badge: 'HOW TO RECYCLE',
  tamper_authenticity_seal: 'VERIFY ORIGINAL',
  software_license_card: 'ACTIVATE KEY',
  hardware_support_sticker: 'NEED HELP?',
  smart_home_setup: 'PAIR DEVICE',
  // Batch 4
  offset_brutalist_shadow: 'SCAN ME',
  perforated_tear_tab: 'TEAR & KEEP',
  step_123_guide: 'AIM & TAP',
  dual_tone_cradle: 'SCAN NOW',
  floating_bottom_sheet: 'OPEN LINK',
  minimal_outline_pill: 'SCAN ME',
};

const REALWORLD_BATCH1_SET = new Set([
  'pay_here_stand',
  'shelf_talker',
  'loyalty_punch_card',
  'gift_card_sleeve',
  'product_care_label',
  'warranty_card',
  'flash_sale_tag',
  'checkout_counter_tent',
  'bar_coaster_ring',
  'takeaway_bag_seal',
  'hotel_door_hanger',
  'waitlist_clipboard',
]);

export function applyRealworldFrame(
  baseCanvas: AnyCanvas,
  config: CanvasQRConfig
): AnyCanvas {
  const style = (config.textStyle || '').trim().toLowerCase();
  if (!REALWORLD_TEXT_STYLES.has(style)) {
    return baseCanvas;
  }

  const qrW = baseCanvas.width;
  const qrH = baseCanvas.height;
  const unit = Math.max(0.35, Math.max(qrW, qrH) / 300.0);
  const u = (val: number) => Math.max(1, Math.round(val * unit));

  const textSize = config.frameTextSize || 40;
  const effTextSize = Math.max(u(24), Math.round(textSize));
  const pad = config.framePadding ?? 20;
  const cornerRadius = Math.max(0, config.frameRadius ?? 15);
  const fontName = config.fontName || 'Outfit (Modern)';

  const frameColor = config.frameColor || '#0050cb';
  const textColor = config.frameTextColor || '#ffffff';
  const { inkHex, accentHex } = resolvePalette(frameColor);

  const canvasBg = config.bgColor || '#ffffff';
  const cardHex = luminanceHex(canvasBg) > 220 ? canvasBg : '#ffffff';

  const rawCta = (config.frameText ?? '').trim();
  const cta = rawCta ? rawCta.toUpperCase() : REALWORLD_DEFAULT_CTAS[style] || 'SCAN ME';
  const sublabels = config.frameSublabel
    ? String(config.frameSublabel)
        .split('|')
        .map((s) => s.trim())
    : [];

  const dummyCtx = createCanvas(10, 10).getContext('2d') as any;
  const fit = (label: string, maxW: number, targetSz: number) =>
    fitFontSize(dummyCtx, label, Math.max(24, maxW), Math.max(10, targetSz), fontName);

  const strokeW = Math.max(2, u(4));
  const sidePad = Math.max(u(34), Math.round(pad * 0.9));
  const cardR = Math.max(u(16), Math.round(cornerRadius * 0.9));

  if (!REALWORLD_BATCH1_SET.has(style)) {
    const ctxObj: RealworldTSCtx = {
      baseCanvas,
      qrW,
      qrH,
      u,
      inkHex,
      accentHex,
      cardHex,
      textColor,
      cta,
      sublabels,
      effTextSize,
      sidePad,
      cardR,
      strokeW,
      fontName,
      fit,
      sublabel: (idx: number, fallback: string) =>
        idx < sublabels.length && sublabels[idx] ? sublabels[idx] : fallback,
    };
    return (
      renderBatch2CanvasFrame(style, ctxObj) ??
      renderBatch3CanvasFrame(style, ctxObj) ??
      renderBatch4CanvasFrame(style, ctxObj) ??
      baseCanvas
    );
  }

  // 1. pay_here_stand
  if (style === 'pay_here_stand') {
    const cardW = qrW + sidePad * 2;
    const iconH = u(48);
    const topPad = u(22) + iconH + u(16);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCta = fit(cta, cardW - u(64), Math.round(effTextSize * 0.56));
    const standH = topPad + qrH + u(20) + ctaH + u(22);
    const baseH = u(42);
    const wing = u(22);
    const newW = cardW + wing * 2;
    const newH = standH + baseH + u(8);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = wing;
    const by1 = u(8);
    const bx2 = newW - wing;
    const by2 = standH + u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, cardR, cardHex, inkHex, strokeW);

    const ww = u(82);
    const wh = iconH;
    const wx1 = cx - Math.floor(ww / 2);
    const wy1 = by1 + u(18);
    fillRoundedRect(ctx, wx1, wy1, ww, wh, u(10), accentHex);
    ctx.fillStyle = mixHex(accentHex, inkHex, 0.35);
    ctx.fillRect(wx1, wy1 + u(13), ww, u(9));
    fillRoundedRect(ctx, wx1 + u(12), wy1 + u(30), u(22), u(8), u(3), 'rgba(255,255,255,0.94)');
    ctx.beginPath();
    ctx.arc(wx1 + ww - u(18), wy1 + u(34), u(5), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topPad;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(12), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);

    const baseTop = by2 - u(2);
    const baseBot = baseTop + baseH;
    drawPolygon(
      ctx,
      [
        [bx1 + u(26), baseTop],
        [bx2 - u(26), baseTop],
        [newW - u(6), baseBot],
        [u(6), baseBot],
      ],
      inkHex
    );
    fillRoundedRect(ctx, cx - u(96), baseTop + u(16), u(192), u(8), u(4), accentHex);
    return out;
  }

  // 2. shelf_talker
  if (style === 'shelf_talker') {
    const cardW = qrW + sidePad * 2;
    const clipH = u(46);
    const foldGap = u(22);
    const ctaH = Math.max(u(56), Math.round(effTextSize * 1.18));
    const fCta = fit(cta, cardW - u(64), Math.round(effTextSize * 0.54));
    const newW = cardW + u(16);
    const newH = clipH + foldGap + qrH + u(22) + ctaH + u(32);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx1 = u(24);
    const cy1 = u(6);
    const cx2 = newW - u(24);
    const cy2 = cy1 + clipH;
    fillRoundedRect(ctx, cx1, cy1, cx2 - cx1, clipH + u(10), [u(14), u(14), 0, 0], inkHex);
    fillRoundedRect(ctx, cx - u(52), cy1 + u(18), u(104), u(10), u(5), 'rgba(255,255,255,0.37)');

    const bx1 = u(8);
    const by1 = cy2;
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, [0, 0, cardR, cardR], cardHex, inkHex, strokeW);

    ctx.save();
    ctx.setLineDash([u(8), u(6)]);
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.55);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.beginPath();
    ctx.moveTo(bx1 + u(18), by1 + u(18));
    ctx.lineTo(bx2 - u(18), by1 + u(18));
    ctx.stroke();
    ctx.restore();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + foldGap + u(14);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(18);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(12), accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 3. loyalty_punch_card
  if (style === 'loyalty_punch_card') {
    const cardW = qrW + sidePad * 2;
    const stampAreaH = u(74);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.52));
    const newW = cardW + u(16);
    const newH = stampAreaH + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, cardR, cardHex, inkHex, strokeW);

    const sr = u(16);
    const span = bx2 - bx1 - u(80);
    const sy = by1 + u(36);
    for (let i = 0; i < 5; i++) {
      const sx = bx1 + u(40) + (span * i) / 4.0;
      if (i < 3) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle = accentHex;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sx - u(6), sy);
        ctx.lineTo(sx - u(1.5), sy + u(5));
        ctx.lineTo(sx + u(7), sy - u(5));
        ctx.strokeStyle = ensureReadableInkHex('#ffffff', accentHex);
        ctx.lineWidth = Math.max(2, u(3));
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      } else {
        ctx.save();
        ctx.setLineDash([u(4), u(4)]);
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.strokeStyle = mixHex(inkHex, cardHex, 0.5);
        ctx.lineWidth = Math.max(1, u(2));
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.beginPath();
    ctx.moveTo(bx1 + u(24), by1 + stampAreaH - u(6));
    ctx.lineTo(bx2 - u(24), by1 + stampAreaH - u(6));
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.82);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + stampAreaH + u(8);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(12), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 4. gift_card_sleeve
  if (style === 'gift_card_sleeve') {
    const cardW = qrW + sidePad * 2;
    const peekH = u(20);
    const notchR = u(34);
    const ctaH = Math.max(u(68), Math.round(effTextSize * 1.32));
    const fCta = fit(cta, cardW - u(44), Math.round(effTextSize * 0.56));
    const newW = cardW + u(16);
    const sleeveTop = u(8) + peekH;
    const qrTopPad = notchR + u(18);
    const newH = sleeveTop + qrTopPad + qrH + u(20) + ctaH + u(8);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    fillRoundedRect(ctx, u(26), u(8), newW - u(52), peekH + u(24), u(12), accentHex);

    const bx1 = u(8);
    const by1 = sleeveTop;
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    const notchPts: Array<[number, number]> = [];
    for (let i = 0; i <= 20; i++) {
      const ang = Math.PI * (1 - i / 20);
      notchPts.push([cx + notchR * Math.cos(ang), by1 + notchR * Math.sin(ang)]);
    }
    const sleeveR = Math.min(cardR, u(30));
    const sleevePoly: Array<[number, number]> = [
      ...roundedCornerArcPts(bx1 + sleeveR, by1 + sleeveR, sleeveR, 180, 270, 7),
      [cx - notchR, by1],
      ...notchPts,
      [cx + notchR, by1],
      ...roundedCornerArcPts(bx2 - sleeveR, by1 + sleeveR, sleeveR, 270, 360, 7),
      ...roundedCornerArcPts(bx2 - sleeveR, by2 - sleeveR, sleeveR, 0, 90, 7),
      ...roundedCornerArcPts(bx1 + sleeveR, by2 - sleeveR, sleeveR, 90, 180, 7),
    ];
    drawPolygon(ctx, sleevePoly, cardHex);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + qrTopPad;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const bandY1 = by2 - ctaH;
    fillRoundedRect(ctx, bx1, bandY1, bx2 - bx1, ctaH, [0, 0, sleeveR, sleeveR], inkHex);
    ctx.fillStyle = accentHex;
    ctx.fillRect(bx1, bandY1 - u(5), bx2 - bx1, u(7));
    drawPolygon(ctx, sleevePoly, undefined, inkHex, strokeW);

    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, bx1 + u(16), bandY1 + u(2), bx2 - u(16), by2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 5. product_care_label
  if (style === 'product_care_label') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(86);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCta = fit(cta, cardW - u(64), Math.round(effTextSize * 0.52));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, u(8), cardHex, inkHex, Math.max(2, u(3)));

    ctx.save();
    ctx.setLineDash([u(10), u(6)]);
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(1, u(2));
    ctx.beginPath();
    ctx.moveTo(bx1 + u(4), by1 + u(22));
    ctx.lineTo(bx2 - u(4), by1 + u(22));
    ctx.stroke();
    ctx.restore();

    const symHex = mixHex(inkHex, cardHex, 0.25);
    const sw = Math.max(2, u(2.5));
    const sy = by1 + u(52);
    ctx.strokeStyle = symHex;
    ctx.lineWidth = sw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const txC = cx - u(54);
    ctx.beginPath();
    ctx.moveTo(txC - u(16), sy - u(8));
    ctx.lineTo(txC - u(11), sy + u(8));
    ctx.lineTo(txC + u(11), sy + u(8));
    ctx.lineTo(txC + u(16), sy - u(8));
    ctx.moveTo(txC - u(13), sy - u(2));
    ctx.lineTo(txC + u(13), sy - u(2));
    ctx.stroke();
    drawPolygon(
      ctx,
      [
        [cx, sy - u(10)],
        [cx - u(13), sy + u(8)],
        [cx + u(13), sy + u(8)],
      ],
      undefined,
      symHex,
      sw
    );
    ctx.beginPath();
    ctx.arc(cx + u(54), sy, u(10), 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(bx1 + u(28), by1 + topArea - u(8));
    ctx.lineTo(bx2 - u(28), by1 + topArea - u(8));
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.8);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea + u(6);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(6), inkHex);
    fillRoundedRect(ctx, px1, py1, u(10), ctaH, u(3), accentHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(14), py1, px2 - u(8), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 6. warranty_card
  if (style === 'warranty_card') {
    const cardW = qrW + sidePad * 2;
    const hdrH = u(50);
    const topArea = u(20) + hdrH + u(14);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subHdr = (sublabels[0] || 'OFFICIAL PROTECTION').toUpperCase();
    const fHdr = fit(subHdr, cardW - u(96), u(15));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.5));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, cardR, cardHex, inkHex, strokeW);

    const hx1 = bx1 + u(20);
    const hy1 = by1 + u(18);
    const hx2 = bx2 - u(20);
    const hy2 = hy1 + hdrH;
    fillRoundedRect(ctx, hx1, hy1, hx2 - hx1, hdrH, u(10), mixHex(inkHex, cardHex, 0.93));

    const scx = hx1 + u(26);
    const scy = (hy1 + hy2) * 0.5;
    drawPolygon(
      ctx,
      [
        [scx, scy - u(14)],
        [scx + u(14), scy - u(10)],
        [scx + u(14), scy + u(2)],
        [scx, scy + u(15)],
        [scx - u(14), scy + u(2)],
        [scx - u(14), scy - u(10)],
      ],
      accentHex
    );
    ctx.beginPath();
    ctx.moveTo(scx - u(6), scy);
    ctx.lineTo(scx - u(1.5), scy + u(4.5));
    ctx.lineTo(scx + u(6.5), scy - u(4.5));
    ctx.strokeStyle = ensureReadableInkHex('#ffffff', accentHex);
    ctx.lineWidth = Math.max(2, u(2.5));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    drawCenteredText(ctx, hx1 + u(46), hy1, hx2 - u(8), hy2, subHdr, fHdr, fontName, inkHex);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(20);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(20);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(12), accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 7. flash_sale_tag — Top-right corner ribbon cleared cleanly from QR
  if (style === 'flash_sale_tag') {
    const cardW = qrW + sidePad * 2;
    const tri = u(84);
    const topPad = Math.max(u(48), tri - sidePad + u(18));
    const ctaH = Math.max(u(56), Math.round(effTextSize * 1.15));
    const dealTxt = (sublabels[0] || 'DEAL').toUpperCase();
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.56));
    const fDeal = fit(dealTxt, u(56), u(16));
    const newW = cardW + u(16);
    const newH = topPad + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    const tagR = Math.min(cardR, u(28));
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, tagR, cardHex);

    const ribbonPoly: Array<[number, number]> = [
      [bx2 - tri, by1],
      ...roundedCornerArcPts(bx2 - tagR, by1 + tagR, tagR, 270, 360, 8),
      [bx2, by1 + tri],
    ];
    drawPolygon(ctx, ribbonPoly, accentHex);
    const dealInk = ensureReadableInkHex('#ffffff', accentHex);
    drawCenteredText(ctx, bx2 - tri * 0.62, by1 + u(10), bx2 - u(6), by1 + tri * 0.45, dealTxt, fDeal, fontName, dealInk);

    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, tagR, undefined, inkHex, strokeW);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topPad;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(18);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(12), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 8. checkout_counter_tent
  if (style === 'checkout_counter_tent') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(82);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCta = fit(cta, cardW - u(64), Math.round(effTextSize * 0.56));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, Math.max(u(22), cardR), cardHex, inkHex, strokeW);

    const wcx = cx;
    const wcy = by1 + u(42);
    ctx.beginPath();
    ctx.arc(wcx, wcy, u(26), 0, Math.PI * 2);
    ctx.fillStyle = mixHex(inkHex, cardHex, 0.92);
    ctx.fill();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(3.2));
    ctx.lineCap = 'round';
    for (const [rOff, dxOff] of [
      [u(10), -u(10)],
      [u(16), -u(8)],
      [u(22), -u(6)],
    ]) {
      ctx.beginPath();
      ctx.arc(wcx + dxOff, wcy, rOff, -Math.PI / 4, Math.PI / 4);
      ctx.stroke();
    }

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(24);
    const py1 = qrY + qrH + u(18);
    const px2 = bx2 - u(24);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, ctaH * 0.5, accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(14), py1, px2 - u(14), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 9. bar_coaster_ring
  if (style === 'bar_coaster_ring') {
    const diagHalf = Math.hypot(qrW * 0.5, qrH * 0.5);
    const innerR = Math.ceil(diagHalf + u(34));
    const outerR = innerR + u(16);
    const ctaH = Math.max(u(52), Math.round(effTextSize * 1.12));
    const pillW = Math.min(outerR * 2 - u(44), Math.max(qrW + u(24), u(220)));
    const fCta = fit(cta, pillW - u(32), Math.round(effTextSize * 0.52));

    const newW = (outerR + u(10)) * 2;
    const cx = Math.floor(newW / 2);
    const cy = u(10) + outerR;
    const pillTop = cy + outerR - Math.floor(ctaH / 2) - u(6);
    const newH = Math.max(cy + outerR + u(10), pillTop + ctaH + u(10));

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = cardHex;
    ctx.fill();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(2, u(4));
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([u(6), u(5)]);
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.55);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();
    ctx.restore();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = cy - Math.floor(qrH / 2);
    const pipY = Math.max(cy - innerR + u(18), Math.floor((cy - innerR + qrY) / 2));
    if (qrY - (cy - innerR) >= u(26)) {
      ctx.beginPath();
      ctx.arc(cx, pipY, u(5), 0, Math.PI * 2);
      ctx.fillStyle = accentHex;
      ctx.fill();
      ctx.strokeStyle = mixHex(inkHex, cardHex, 0.65);
      ctx.lineWidth = Math.max(1, u(2));
      ctx.beginPath();
      ctx.moveTo(cx - u(54), pipY);
      ctx.lineTo(cx - u(14), pipY);
      ctx.moveTo(cx + u(14), pipY);
      ctx.lineTo(cx + u(54), pipY);
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = cx - Math.floor(pillW / 2);
    const px2 = cx + Math.floor(pillW / 2);
    const py1 = pillTop;
    const py2 = pillTop + ctaH;
    fillRoundedRect(ctx, px1, py1, pillW, ctaH, ctaH * 0.5, inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(14), py1, px2 - u(14), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 10. takeaway_bag_seal
  if (style === 'takeaway_bag_seal') {
    const cardW = qrW + sidePad * 2;
    const hdrH = u(48);
    const topArea = hdrH + u(20);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const sealTxt = (sublabels[0] || 'SEALED FRESH').toUpperCase();
    const fHdr = fit(sealTxt, cardW - u(48), u(14));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.54));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    const notchR = u(16);
    const notchCy = (by1 + by2) * 0.5;
    const rNotch: Array<[number, number]> = [];
    const lNotch: Array<[number, number]> = [];
    for (let i = 0; i <= 12; i++) {
      rNotch.push([bx2 - notchR * Math.sin((Math.PI * i) / 12), notchCy - notchR * Math.cos((Math.PI * i) / 12)]);
      lNotch.push([bx1 + notchR * Math.sin((Math.PI * i) / 12), notchCy + notchR * Math.cos((Math.PI * i) / 12)]);
    }
    const sealR = Math.min(cardR, hdrH - u(4));
    const sealPoly: Array<[number, number]> = [
      ...roundedCornerArcPts(bx1 + sealR, by1 + sealR, sealR, 180, 270, 7),
      ...roundedCornerArcPts(bx2 - sealR, by1 + sealR, sealR, 270, 360, 7),
      ...rNotch,
      ...roundedCornerArcPts(bx2 - sealR, by2 - sealR, sealR, 0, 90, 7),
      ...roundedCornerArcPts(bx1 + sealR, by2 - sealR, sealR, 90, 180, 7),
      ...lNotch,
    ];
    drawPolygon(ctx, sealPoly, cardHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, hdrH, [sealR, sealR, 0, 0], accentHex);
    drawPolygon(ctx, sealPoly, undefined, inkHex, strokeW);

    const hdrInk = ensureReadableInkHex('#ffffff', accentHex);
    drawCenteredText(ctx, bx1 + u(14), by1, bx2 - u(14), by1 + hdrH, sealTxt, fHdr, fontName, hdrInk);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(18);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(10), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 11. hotel_door_hanger — True transparent doorknob hole
  if (style === 'hotel_door_hanger') {
    const cardW = qrW + sidePad * 2;
    const crownH = u(126);
    const ctaH = Math.max(u(66), Math.round(effTextSize * 1.3));
    const fCta = fit(cta, cardW - u(44), Math.round(effTextSize * 0.54));
    const newW = cardW + u(16);
    const newH = crownH + u(18) + qrH + u(20) + ctaH + u(16);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    const archRx = (bx2 - bx1) * 0.5;
    const archRy = crownH;
    const archPts: Array<[number, number]> = [];
    for (let i = 0; i <= 24; i++) {
      const ang = Math.PI + (Math.PI * i) / 24;
      archPts.push([cx + archRx * Math.cos(ang), by1 + archRy + archRy * Math.sin(ang)]);
    }
    const hangerR = Math.min(cardR, ctaH - u(4));
    const hangerPoly: Array<[number, number]> = [
      ...archPts,
      ...roundedCornerArcPts(bx2 - hangerR, by2 - hangerR, hangerR, 0, 90, 7),
      ...roundedCornerArcPts(bx1 + hangerR, by2 - hangerR, hangerR, 90, 180, 7),
    ];
    drawPolygon(ctx, hangerPoly, cardHex);

    const bandY1 = by2 - ctaH;
    fillRoundedRect(ctx, bx1, bandY1, bx2 - bx1, ctaH, [0, 0, hangerR, hangerR], inkHex);
    drawPolygon(ctx, hangerPoly, undefined, inkHex, strokeW);

    const holeCx = cx;
    const holeCy = by1 + u(68);
    const holeR = u(32);

    // Punch transparent doorknob hole
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(holeCx, holeCy, Math.max(2, holeR - Math.floor(strokeW / 2)), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Hole ring & side entry slit
    ctx.beginPath();
    ctx.arc(holeCx, holeCy, holeR, 0, Math.PI * 2);
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = strokeW;
    ctx.stroke();

    const slitX2 =
      cx + archRx * Math.sqrt(Math.max(0, 1 - Math.pow((holeCy - (by1 + archRy)) / archRy, 2))) - u(2);
    ctx.beginPath();
    ctx.moveTo(holeCx + holeR, holeCy);
    ctx.lineTo(slitX2, holeCy);
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'round';
    ctx.stroke();

    fillRoundedRect(ctx, cx - u(46), by1 + crownH - u(8), u(92), u(6), u(3), accentHex);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + crownH + u(14);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, bx1 + u(16), bandY1, bx2 - u(16), by2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 12. waitlist_clipboard
  if (style === 'waitlist_clipboard') {
    const boardPad = u(14);
    const paperW = qrW + sidePad * 2;
    const claspOverhang = u(22);
    const topArea = u(54);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCta = fit(cta, paperW - u(52), Math.round(effTextSize * 0.54));
    const newW = paperW + boardPad * 2 + u(16);
    const boardTop = u(8) + claspOverhang;
    const paperTop = boardTop + boardPad;
    const paperH = topArea + qrH + u(20) + ctaH + u(22);
    const newH = paperTop + paperH + boardPad + u(8);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = boardTop;
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, cardR, inkHex);

    const px1 = bx1 + boardPad;
    const py1 = paperTop;
    const px2 = bx2 - boardPad;
    const py2 = by2 - boardPad;
    fillRoundedRect(ctx, px1, py1, px2 - px1, py2 - py1, Math.max(u(8), Math.floor(cardR / 2)), cardHex);

    const cw = u(132);
    const archW = u(76);
    fillRoundedRect(ctx, cx - Math.floor(archW / 2), u(8), archW, by1 + u(6), u(14), accentHex, inkHex, Math.max(2, u(3)));
    fillRoundedRect(ctx, cx - Math.floor(cw / 2), by1 - u(2), cw, py1 - by1 + u(24), u(10), accentHex, inkHex, Math.max(2, u(3)));

    ctx.beginPath();
    ctx.arc(cx, u(22), u(5), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = py1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const cx1 = px1 + u(22);
    const cy1 = qrY + qrH + u(16);
    const cx2 = px2 - u(22);
    const cy2 = cy1 + ctaH;
    fillRoundedRect(ctx, cx1, cy1, cx2 - cx1, ctaH, u(12), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, cx1 + u(10), cy1, cx2 - u(10), cy2, cta, fCta, fontName, ctaInk);
    return out;
  }

  return baseCanvas;
}
