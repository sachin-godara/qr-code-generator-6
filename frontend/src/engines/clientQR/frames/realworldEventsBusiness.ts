/**
 * Batch 2 Client Canvas 2D Frames (Hospitality Wrap-Up, Events & Business — 15 styles).
 */

import { createCanvas, type AnyCanvas } from '../canvasFactory';
import { ensureReadableInkHex, mixHex } from './colorAndFontUtils';
import {
  drawCenteredText,
  drawLeftText,
  drawPolygon,
  drawRightText,
  fillRoundedRect,
  roundedCornerArcPts,
  type RealworldTSCtx,
} from './realworldCommon';

export function renderBatch2CanvasFrame(style: string, c: RealworldTSCtx): AnyCanvas | null {
  const {
    baseCanvas,
    qrW,
    qrH,
    u,
    inkHex,
    accentHex,
    cardHex,
    textColor,
    cta,
    effTextSize,
    sidePad,
    cardR,
    strokeW,
    fontName,
    fit,
  } = c;

  // 13. hotel_key_card
  if (style === 'hotel_key_card') {
    const cardW = qrW + sidePad * 2;
    const stripeH = u(32);
    const topArea = u(40) + stripeH + u(16);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'WELCOME · SUITE ACCESS').toUpperCase();
    const fSub = fit(subTxt, cardW - u(32), u(13));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, Math.max(u(22), cardR), cardHex, inkHex, strokeW);

    drawPolygon(
      ctx,
      [
        [cx, by1 + u(12)],
        [cx + u(14), by1 + u(28)],
        [cx - u(14), by1 + u(28)],
      ],
      accentHex
    );

    const sy1 = by1 + u(36);
    ctx.fillStyle = inkHex;
    ctx.fillRect(bx1 + strokeW * 0.5, sy1, bx2 - bx1 - strokeW, stripeH);
    const subInk = ensureReadableInkHex('#ffffff', inkHex);
    drawCenteredText(ctx, bx1 + u(14), sy1, bx2 - u(14), sy1 + stripeH, subTxt, fSub, fontName, subInk);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(12), accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 14. tip_jar_card
  if (style === 'tip_jar_card') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(78);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCoin = fit('$', u(24), u(18));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.56));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(38);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(14);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, Math.max(u(22), cardR), cardHex, inkHex, strokeW);

    fillRoundedRect(ctx, cx - u(52), by1 + u(40), u(104), u(10), u(5), inkHex);
    const cr = u(18);
    const cyCoin = by1 + u(24);
    ctx.beginPath();
    ctx.arc(cx, cyCoin, cr, 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();
    ctx.strokeStyle = cardHex;
    ctx.lineWidth = Math.max(2, u(3));
    ctx.stroke();

    const coinInk = ensureReadableInkHex('#ffffff', accentHex);
    drawCenteredText(ctx, cx - cr, cyCoin - cr, cx + cr, cyCoin + cr, '$', fCoin, fontName, coinInk);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, ctaH * 0.5, accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(14), py1, px2 - u(14), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 15. allergen_info_card
  if (style === 'allergen_info_card') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(74);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'NUTRITION INFO').toUpperCase();
    const fHdr = fit(subTxt, cardW - u(96), u(18));
    const fI = fit('i', u(20), u(16));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.54));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(30) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, u(14), cardHex, inkHex, strokeW);

    drawLeftText(ctx, bx1 + u(22), by1 + u(16), by1 + u(46), subTxt, fHdr, fontName, inkHex);
    const ir = u(14);
    const icx = bx2 - u(34);
    const icy = by1 + u(31);
    ctx.beginPath();
    ctx.arc(icx, icy, ir, 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();
    const iInk = ensureReadableInkHex('#ffffff', accentHex);
    drawCenteredText(ctx, icx - ir, icy - ir, icx + ir, icy + ir, 'i', fI, fontName, iInk);

    ctx.fillStyle = inkHex;
    ctx.fillRect(bx1 + u(20), by1 + u(54), bx2 - bx1 - u(40), u(8));

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const ruleY = qrY + qrH + u(12);
    ctx.fillStyle = inkHex;
    ctx.fillRect(bx1 + u(20), ruleY, bx2 - bx1 - u(40), u(4));

    const px1 = bx1 + u(20);
    const py1 = ruleY + u(14);
    const px2 = bx2 - u(20);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(10), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 16. event_wristband
  if (style === 'event_wristband') {
    const cardW = qrW + sidePad * 2;
    const strapExt = u(40);
    const hdrH = u(36);
    const ctaH = Math.max(u(50), Math.round(effTextSize * 1.1));
    const subTxt = c.sublabel(0, 'ALL-ACCESS PASS').toUpperCase();
    const fHdr = fit(subTxt, cardW - u(40), u(13));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.54));
    const newW = cardW + u(16);
    const cardH = hdrH + u(22) + qrH + u(20) + ctaH + u(20);
    const newH = strapExt * 2 + cardH + u(16);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sw = u(108);
    const sx1 = cx - Math.floor(sw / 2);
    const sy1 = u(8);
    const sx2 = cx + Math.floor(sw / 2);
    const sy2 = newH - u(8);
    fillRoundedRect(ctx, sx1, sy1, sw, sy2 - sy1, u(16), accentHex, inkHex, Math.max(2, u(3)));

    const stitchCol = ensureReadableInkHex('#ffffff', accentHex);
    ctx.save();
    ctx.setLineDash([u(6), u(5)]);
    ctx.strokeStyle = stitchCol;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1, u(2));
    ctx.beginPath();
    ctx.moveTo(sx1 + u(14), sy1 + u(6));
    ctx.lineTo(sx1 + u(14), sy2 - u(6));
    ctx.moveTo(sx2 - u(14), sy1 + u(6));
    ctx.lineTo(sx2 - u(14), sy2 - u(6));
    ctx.stroke();
    ctx.restore();

    const rr = u(5);
    ctx.fillStyle = stitchCol;
    for (const ry of [sy1 + u(22), sy2 - u(22)]) {
      for (const rx of [cx - u(16), cx + u(16)]) {
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const bx1 = u(8);
    const by1 = u(8) + strapExt;
    const bx2 = newW - u(8);
    const by2 = by1 + cardH;
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, cardH, cardR, cardHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, hdrH, [cardR, cardR, 0, 0], inkHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, cardH, cardR, undefined, inkHex, strokeW);
    const hdrInk = ensureReadableInkHex('#ffffff', inkHex);
    drawCenteredText(ctx, bx1 + u(12), by1, bx2 - u(12), by1 + hdrH, subTxt, fHdr, fontName, hdrInk);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + hdrH + u(18);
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

  // 17. expo_booth_banner
  if (style === 'expo_booth_banner') {
    const cardW = qrW + sidePad * 2;
    const railH = u(18);
    const hdrH = u(34);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'LIVE DEMO · BOOTH').toUpperCase();
    const fHdr = fit(subTxt, cardW - u(32), u(13));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.56));
    const newW = cardW + u(36);
    const bannerH = hdrH + u(22) + qrH + u(20) + ctaH + u(22);
    const baseH = u(26);
    const footH = u(12);
    const newH = u(8) + railH + bannerH + baseH + footH + u(8);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const ry1 = u(8);
    const ry2 = ry1 + railH;
    fillRoundedRect(ctx, u(14), ry1, newW - u(28), railH, u(5), inkHex);

    const bx1 = u(22);
    const by1 = ry2;
    const bx2 = newW - u(22);
    const by2 = ry2 + bannerH;
    ctx.fillStyle = cardHex;
    ctx.fillRect(bx1, by1, bx2 - bx1, bannerH);
    ctx.fillStyle = accentHex;
    ctx.fillRect(bx1, by1, bx2 - bx1, hdrH);
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(2, u(3));
    ctx.strokeRect(bx1, by1, bx2 - bx1, bannerH);

    const hdrInk = ensureReadableInkHex('#ffffff', accentHex);
    drawCenteredText(ctx, bx1 + u(12), by1, bx2 - u(12), by1 + hdrH, subTxt, fHdr, fontName, hdrInk);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + hdrH + u(18);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(10), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);

    fillRoundedRect(ctx, u(8), by2, newW - u(16), baseH, u(7), inkHex);
    const footHex = mixHex(inkHex, cardHex, 0.32);
    fillRoundedRect(ctx, u(54), by2 + baseH, u(44), footH, u(4), footHex);
    fillRoundedRect(ctx, newW - u(98), by2 + baseH, u(44), footH, u(4), footHex);
    return out;
  }

  // 18. calendar_date_tile
  if (style === 'calendar_date_tile') {
    const cardW = qrW + sidePad * 2;
    const ringOver = u(18);
    const hdrH = u(58);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'EVENT CALENDAR').toUpperCase();
    const fHdr = fit(subTxt, cardW - u(32), u(15));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.54));
    const newW = cardW + u(16);
    const newH = u(8) + ringOver + hdrH + u(18) + qrH + u(20) + ctaH + u(30);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8) + ringOver;
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, cardR, cardHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, hdrH, [cardR, cardR, 0, 0], accentHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, cardR, undefined, inkHex, strokeW);

    const rw = u(16);
    const rh = u(34);
    for (const rxC of [bx1 + (bx2 - bx1) * 0.28, bx1 + (bx2 - bx1) * 0.72]) {
      fillRoundedRect(ctx, rxC - rw * 0.5, u(8), rw, rh, rw * 0.5, inkHex, cardHex, Math.max(2, u(3)));
    }

    const hdrInk = ensureReadableInkHex('#ffffff', accentHex);
    drawCenteredText(ctx, bx1 + u(12), by1 + u(14), bx2 - u(12), by1 + hdrH, subTxt, fHdr, fontName, hdrInk);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + hdrH + u(16);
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

  // 19. valet_parking_ticket
  if (style === 'valet_parking_ticket') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(92);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTop = c.sublabel(0, 'EXPRESS EXIT').toUpperCase();
    const subBot = c.sublabel(1, 'NO APP REQUIRED').toUpperCase();
    const fP = fit('P', u(34), u(28));
    const fT = fit(subTop, cardW - u(108), u(16));
    const fB = fit(subBot, cardW - u(108), u(12));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, u(16), cardHex, inkHex, strokeW);

    const ps = u(46);
    const pxB = bx1 + u(22);
    const pyB = by1 + u(20);
    fillRoundedRect(ctx, pxB, pyB, ps, ps, u(10), accentHex);
    const pInk = ensureReadableInkHex('#ffffff', accentHex);
    drawCenteredText(ctx, pxB, pyB, pxB + ps, pyB + ps, 'P', fP, fontName, pInk);

    const tx = pxB + ps + u(14);
    drawLeftText(ctx, tx, pyB + u(2), pyB + u(24), subTop, fT, fontName, inkHex);
    drawLeftText(ctx, tx, pyB + u(24), pyB + ps, subBot, fB, fontName, mixHex(inkHex, cardHex, 0.4));

    ctx.beginPath();
    ctx.moveTo(bx1 + u(22), by1 + topArea - u(10));
    ctx.lineTo(bx2 - u(22), by1 + topArea - u(10));
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.82);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea + u(2);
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

  // 20. speaker_slide_overlay
  if (style === 'speaker_slide_overlay') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(68);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'KEYNOTE RESOURCES').toUpperCase();
    const fHdr = fit(subTxt, cardW - u(72), u(14));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.56));
    const off = u(10);
    const newW = cardW + off + u(16);
    const newH = topArea + qrH + u(22) + ctaH + off + u(30);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = bx1 + cardW;
    const by2 = newH - off - u(8);
    fillRoundedRect(ctx, bx1 + off, by1 + off, cardW, by2 - by1, cardR, mixHex(accentHex, cardHex, 0.8));
    fillRoundedRect(ctx, bx1, by1, cardW, by2 - by1, cardR, cardHex, inkHex, strokeW);

    ctx.beginPath();
    ctx.arc(bx1 + u(28), by1 + u(32), u(6), 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();
    drawLeftText(ctx, bx1 + u(44), by1 + u(16), by1 + u(48), subTxt, fHdr, fontName, inkHex);

    ctx.beginPath();
    ctx.moveTo(bx1 + u(20), by1 + topArea - u(10));
    ctx.lineTo(bx2 - u(20), by1 + topArea - u(10));
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.84);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();

    const qrX = bx1 + Math.floor((cardW - qrW) / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(12), accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 21. guest_checkin_plaque
  if (style === 'guest_checkin_plaque') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(76);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'SELF CHECK-IN').toUpperCase();
    const fHdr = fit(subTxt, cardW - u(110), u(14));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, cardR, cardHex, inkHex, strokeW);

    const pillW = Math.min(cardW - u(44), u(210));
    const hpX1 = cx - Math.floor(pillW / 2);
    const hpY1 = by1 + u(20);
    const hpX2 = cx + Math.floor(pillW / 2);
    const hpY2 = by1 + u(58);
    fillRoundedRect(ctx, hpX1, hpY1, pillW, u(38), u(19), mixHex(inkHex, cardHex, 0.92));

    const ccx = hpX1 + u(22);
    const ccy = (hpY1 + hpY2) * 0.5;
    ctx.beginPath();
    ctx.arc(ccx, ccy, u(11), 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ccx - u(4.5), ccy);
    ctx.lineTo(ccx - u(1), ccy + u(3.5));
    ctx.lineTo(ccx + u(5), ccy - u(3.5));
    ctx.strokeStyle = ensureReadableInkHex('#ffffff', accentHex);
    ctx.lineWidth = Math.max(2, u(2.5));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    drawCenteredText(ctx, hpX1 + u(38), hpY1, hpX2 - u(10), hpY2, subTxt, fHdr, fontName, inkHex);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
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

  // 22. vcard_contact_tile
  if (style === 'vcard_contact_tile') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(88);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTop = c.sublabel(0, 'DIGITAL CARD').toUpperCase();
    const subBot = c.sublabel(1, 'Add directly to contacts');
    const fT = fit(subTop, cardW - u(108), u(16));
    const fB = fit(subBot, cardW - u(108), u(13));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, Math.max(u(20), cardR), cardHex, inkHex, strokeW);

    const ar = u(22);
    const acx = bx1 + u(42);
    const acy = by1 + u(42);
    ctx.beginPath();
    ctx.arc(acx, acy, ar, 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();

    const avInk = ensureReadableInkHex('#ffffff', accentHex);
    ctx.fillStyle = avInk;
    ctx.beginPath();
    ctx.arc(acx, acy - u(6), u(7), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(acx, acy + u(12), u(12), Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    const tx = acx + ar + u(14);
    drawLeftText(ctx, tx, by1 + u(18), by1 + u(42), subTop, fT, fontName, inkHex);
    drawLeftText(ctx, tx, by1 + u(42), by1 + u(64), subBot, fB, fontName, mixHex(inkHex, cardHex, 0.4));

    ctx.beginPath();
    ctx.moveTo(bx1 + u(22), by1 + topArea - u(10));
    ctx.lineTo(bx2 - u(22), by1 + topArea - u(10));
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.86);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, ctaH * 0.5, inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(14), py1, px2 - u(14), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 23. portfolio_folder_tab
  if (style === 'portfolio_folder_tab') {
    const cardW = qrW + sidePad * 2;
    const tabH = u(34);
    const topArea = tabH + u(28);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'PORTFOLIO').toUpperCase();
    const fTab = fit(subTxt, u(132), u(13));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.56));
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
    const tabXEnd = bx1 + Math.min(u(156), Math.floor(cardW * 0.44));
    const slopeX = tabXEnd + u(26);
    const stepY = by1 + tabH;

    const tabR = Math.min(cardR, tabH - u(4));
    const folderPoly: Array<[number, number]> = [
      ...roundedCornerArcPts(bx1 + tabR, by1 + tabR, tabR, 180, 270, 7),
      [tabXEnd, by1],
      [slopeX, stepY],
      ...roundedCornerArcPts(bx2 - tabR, stepY + tabR, tabR, 270, 360, 7),
      ...roundedCornerArcPts(bx2 - tabR, by2 - tabR, tabR, 0, 90, 7),
      ...roundedCornerArcPts(bx1 + tabR, by2 - tabR, tabR, 90, 180, 7),
    ];
    drawPolygon(ctx, folderPoly, cardHex, inkHex, strokeW);
    drawLeftText(ctx, bx1 + u(20), by1 + u(4), stepY + u(2), subTxt, fTab, fontName, accentHex);

    ctx.beginPath();
    ctx.moveTo(bx1 + u(10), stepY + u(12));
    ctx.lineTo(bx2 - u(10), stepY + u(12));
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.82);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(24);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(24);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(12), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 24. resume_corner_badge
  if (style === 'resume_corner_badge') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(54);
    const ctaH = Math.max(u(48), Math.round(effTextSize * 1.0));
    const subTxt = c.sublabel(0, 'CV · LINK').toUpperCase();
    const fSub = fit(subTxt, u(110), u(13));
    const fCta = fit(cta, cardW - u(52), Math.round(effTextSize * 0.52));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(20) + ctaH + u(22);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, u(14), cardHex, inkHex, Math.max(1, u(2)));

    fillRoundedRect(ctx, bx1 + u(22), by1 + u(20), u(52), u(7), u(3.5), accentHex);
    drawRightText(ctx, bx2 - u(22), by1 + u(14), by1 + u(34), subTxt, fSub, fontName, mixHex(inkHex, cardHex, 0.25));

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const ruleY = qrY + qrH + u(16);
    ctx.beginPath();
    ctx.moveTo(bx1 + u(22), ruleY);
    ctx.lineTo(bx2 - u(22), ruleY);
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.82);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();

    drawCenteredText(ctx, bx1 + u(20), ruleY + u(6), bx2 - u(20), by2 - u(8), cta, fCta, fontName, inkHex);
    return out;
  }

  // 25. calendar_booking_card
  if (style === 'calendar_booking_card') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(86);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTop = c.sublabel(0, '15-MIN INTRO CALL').toUpperCase();
    const subBot = c.sublabel(1, 'Pick a time that works');
    const fT = fit(subTop, cardW - u(104), u(15));
    const fB = fit(subBot, cardW - u(104), u(13));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.56));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, Math.max(u(20), cardR), cardHex, inkHex, strokeW);

    const ccx = bx1 + u(42);
    const ccy = by1 + u(42);
    const bgR = u(20);
    const clkR = u(12);
    ctx.beginPath();
    ctx.arc(ccx, ccy, bgR, 0, Math.PI * 2);
    ctx.fillStyle = mixHex(accentHex, cardHex, 0.85);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(ccx, ccy, clkR, 0, Math.PI * 2);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(2.5));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ccx, ccy - u(7));
    ctx.lineTo(ccx, ccy);
    ctx.lineTo(ccx + u(5), ccy + u(3.5));
    ctx.lineCap = 'round';
    ctx.stroke();

    const tx = ccx + bgR + u(14);
    drawLeftText(ctx, tx, by1 + u(18), by1 + u(42), subTop, fT, fontName, inkHex);
    drawLeftText(ctx, tx, by1 + u(42), by1 + u(64), subBot, fB, fontName, mixHex(inkHex, cardHex, 0.4));

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(14), accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 26. podcast_cover_tile
  if (style === 'podcast_cover_tile') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(82);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCta = fit(cta, cardW - u(96), Math.round(effTextSize * 0.56));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, Math.max(u(20), cardR), cardHex, inkHex, strokeW);

    const heights = [16, 28, 38, 22, 34, 18, 30, 20, 14];
    const bw = u(7);
    const bgap = u(7);
    const totalBw = heights.length * bw + (heights.length - 1) * bgap;
    const startBx = cx - Math.floor(totalBw / 2);
    const waveCy = by1 + u(42);
    heights.forEach((hVal, i) => {
      const bh = u(hVal);
      const x0 = startBx + i * (bw + bgap);
      fillRoundedRect(ctx, x0, waveCy - bh * 0.5, bw, bh, bw * 0.5, i % 2 === 0 ? accentHex : inkHex);
    });

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, ctaH * 0.5, inkHex);

    const pcy = (py1 + py2) * 0.5;
    const ptX = px1 + u(26);
    drawPolygon(
      ctx,
      [
        [ptX, pcy - u(10)],
        [ptX, pcy + u(10)],
        [ptX + u(16), pcy],
      ],
      accentHex
    );
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, ptX + u(22), py1, px2 - u(16), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 27. link_in_bio_stack
  if (style === 'link_in_bio_stack') {
    const cardW = qrW + sidePad * 2;
    const stackH = u(32);
    const topArea = u(28);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.54));
    const newW = cardW + u(16);
    const newH = u(8) + stackH + topArea + qrH + u(20) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const bx2 = newW - u(8);
    fillRoundedRect(ctx, bx1 + u(32), u(8), bx2 - bx1 - u(64), u(36), u(14), mixHex(accentHex, cardHex, 0.65));
    fillRoundedRect(ctx, bx1 + u(16), u(22), bx2 - bx1 - u(32), u(40), u(16), accentHex);

    const by1 = u(8) + stackH;
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, cardR, cardHex, inkHex, strokeW);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(24);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(24);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, ctaH * 0.5, inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(14), py1, px2 - u(14), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  return null;
}
