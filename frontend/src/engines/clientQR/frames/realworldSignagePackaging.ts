/**
 * Batch 3 Client Canvas 2D Frames (Signage, Services, Packaging & Tech — 13 styles).
 */

import { createCanvas, type AnyCanvas } from '../canvasFactory';
import { ensureReadableInkHex, luminanceHex, mixHex } from './colorAndFontUtils';
import {
  drawCenteredText,
  drawDashedRoundedRect,
  drawLeftText,
  drawPolygon,
  fillRoundedRect,
  measureTextWidth,
  punchTransparentCircle,
  type RealworldTSCtx,
} from './realworldCommon';

export function renderBatch3CanvasFrame(style: string, c: RealworldTSCtx): AnyCanvas | null {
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

  // 28. real_estate_yard_sign
  if (style === 'real_estate_yard_sign') {
    const boardW = qrW + sidePad * 2;
    const postW = u(20);
    const armH = u(20);
    const hangGap = u(22);
    const ctaH = Math.max(u(60), Math.round(effTextSize * 1.22));
    const fCta = fit(cta, boardW - u(40), Math.round(effTextSize * 0.56));

    const leftClear = u(30);
    const rightClear = u(36);
    const boardX1 = u(8) + postW + leftClear;
    const boardX2 = boardX1 + boardW;
    const newW = boardX2 + rightClear + u(8);

    const armY = u(16);
    const boardY1 = armY + armH + hangGap;
    const boardY2 = boardY1 + u(28) + qrH + u(22) + ctaH;
    const newH = boardY2 + u(28);
    const boardCx = Math.floor((boardX1 + boardX2) / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    fillRoundedRect(ctx, u(14), u(8), postW, newH - u(16), u(5), inkHex);
    fillRoundedRect(ctx, u(8), armY, newW - u(20), armH, u(5), inkHex);

    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(2, u(4));
    for (const rx of [boardX1 + u(44), boardX2 - u(44)]) {
      ctx.beginPath();
      ctx.moveTo(rx, armY + armH);
      ctx.lineTo(rx, boardY1);
      ctx.stroke();
    }

    fillRoundedRect(ctx, boardX1, boardY1, boardW, boardY2 - boardY1, u(14), cardHex);
    const bandY1 = boardY2 - ctaH;
    fillRoundedRect(ctx, boardX1, bandY1, boardW, ctaH, [0, 0, u(14), u(14)], accentHex);
    fillRoundedRect(ctx, boardX1, boardY1, boardW, boardY2 - boardY1, u(14), undefined, inkHex, strokeW);

    const qrX = boardCx - Math.floor(qrW / 2);
    const qrY = boardY1 + u(28);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, boardX1 + u(14), bandY1, boardX2 - u(14), boardY2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 29. business_hours_plaque
  if (style === 'business_hours_plaque') {
    const cardW = qrW + sidePad * 2;
    const hdrH = u(58);
    const topArea = hdrH + u(20);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'STORE HOURS').toUpperCase();
    const fHdr = fit(subTxt, cardW - u(80), u(16));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.56));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const hdrR = Math.min(cardR, Math.floor(hdrH / 2));
    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, hdrR, cardHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, hdrH, [hdrR, hdrR, 0, 0], inkHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, hdrR, undefined, inkHex, strokeW);

    const dr = u(6);
    const gap = u(10);
    const subW = Math.min(cardW - u(80), measureTextWidth(ctx, subTxt, fHdr, fontName));
    const groupW = dr * 2 + gap + subW;
    const groupX0 = Math.max(bx1 + u(20), cx - groupW * 0.5);
    const dcx = groupX0 + dr;
    const dcy = by1 + hdrH * 0.5;
    ctx.beginPath();
    ctx.arc(dcx, dcy, dr, 0, Math.PI * 2);
    ctx.fillStyle = '#10B981';
    ctx.fill();

    const hdrInk = ensureReadableInkHex('#ffffff', inkHex);
    drawLeftText(ctx, groupX0 + dr * 2 + gap, by1, by1 + hdrH, subTxt, fHdr, fontName, hdrInk);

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

  // 30. service_fleet_magnet
  if (style === 'service_fleet_magnet') {
    const cardW = qrW + sidePad * 2 + u(12);
    const topArea = u(58);
    const ctaH = Math.max(u(58), Math.round(effTextSize * 1.2));
    const fCta = fit(cta, cardW - u(80), Math.round(effTextSize * 0.58));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, u(16), cardHex, inkHex, Math.max(3, u(6)));

    const rr = u(6);
    ctx.fillStyle = inkHex;
    for (const [rx, ry] of [
      [bx1 + u(22), by1 + u(22)],
      [bx2 - u(22), by1 + u(22)],
      [bx1 + u(22), by2 - u(22)],
      [bx2 - u(22), by2 - u(22)],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }

    const barW = Math.max(u(140), cardW - u(116));
    fillRoundedRect(ctx, cx - Math.floor(barW / 2), by1 + u(16), barW, u(12), u(6), accentHex);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(38);
    const py1 = qrY + qrH + u(18);
    const px2 = bx2 - u(38);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(10), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 31. property_spec_card
  if (style === 'property_spec_card') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(82);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, u(14), cardHex, inkHex, strokeW);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - u(30), by1 + u(46));
    ctx.lineTo(cx, by1 + u(20));
    ctx.lineTo(cx + u(30), by1 + u(46));
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(4));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - u(20), by1 + u(42));
    ctx.lineTo(cx - u(20), by1 + u(60));
    ctx.lineTo(cx + u(20), by1 + u(60));
    ctx.lineTo(cx + u(20), by1 + u(42));
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(2, u(3));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(bx1 + u(26), by1 + topArea - u(10));
    ctx.lineTo(bx2 - u(26), by1 + topArea - u(10));
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.82);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(10), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 32. pet_collar_tag — True transparent keyring hole
  if (style === 'pet_collar_tag') {
    const cardW = qrW + sidePad * 2 + u(8);
    const lugH = u(58);
    const topArea = u(44);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCta = fit(cta, cardW - u(68), Math.round(effTextSize * 0.52));
    const newW = cardW + u(16);
    const newH = u(8) + lugH + topArea + qrH + u(20) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const lugW = u(84);
    const lugY1 = u(8);
    const by1 = lugY1 + lugH - u(8);
    fillRoundedRect(ctx, cx - Math.floor(lugW / 2), lugY1, lugW, by1 - lugY1 + u(18), lugW * 0.5, inkHex);

    const bx1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    const medR = Math.min(u(64), Math.max(u(48), cardR * 2));
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, medR, cardHex, inkHex, Math.max(2, u(4.5)));

    const inOff = u(14);
    fillRoundedRect(
      ctx,
      bx1 + inOff,
      by1 + inOff,
      bx2 - bx1 - inOff * 2,
      by2 - by1 - inOff * 2,
      Math.max(u(28), medR - inOff),
      undefined,
      mixHex(accentHex, cardHex, 0.45),
      Math.max(1, u(2))
    );

    punchTransparentCircle(ctx, cx, lugY1 + u(27), u(13));

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(32);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(32);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, ctaH * 0.5, accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(14), py1, px2 - u(14), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 33. emergency_ice_tag
  if (style === 'emergency_ice_tag') {
    const cardW = qrW + sidePad * 2;
    const hdrH = u(58);
    const topArea = hdrH + u(20);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'ICE · MEDICAL ID').toUpperCase();
    const fHdr = fit(subTxt, cardW - u(88), u(16));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.52));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const hdrR = Math.min(cardR, Math.floor(hdrH / 2));
    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, hdrR, cardHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, hdrH, [hdrR, hdrR, 0, 0], accentHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, hdrR, undefined, inkHex, strokeW);

    const hdrInk = ensureReadableInkHex('#ffffff', accentHex);
    const ms = u(28);
    const mx1 = bx1 + u(26);
    const my1 = by1 + Math.floor((hdrH - ms) / 2);
    const crossBg = '#ffffff';
    const crossFg = ensureReadableInkHex(accentHex, crossBg);
    const badgeBorder = luminanceHex(accentHex) > 195 ? hdrInk : undefined;
    fillRoundedRect(ctx, mx1, my1, ms, ms, u(5), crossBg, badgeBorder, badgeBorder ? Math.max(1, u(1.5)) : 0);
    const mcx = mx1 + ms * 0.5;
    const mcy = my1 + ms * 0.5;
    const armL = u(9);
    const armW = u(3.2);
    fillRoundedRect(ctx, mcx - armW, mcy - armL, armW * 2, armL * 2, u(1.5), crossFg);
    fillRoundedRect(ctx, mcx - armL, mcy - armW, armL * 2, armW * 2, u(1.5), crossFg);

    drawCenteredText(ctx, mx1 + ms + u(8), by1, bx2 - u(16), by1 + hdrH, subTxt, fHdr, fontName, hdrInk);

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

  // 34. quickstart_manual
  if (style === 'quickstart_manual') {
    const spineW = u(28);
    const coverW = qrW + sidePad * 2;
    const topArea = u(82);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'QUICK START').toUpperCase();
    const fNum = fit('01', u(32), u(15));
    const fHdr = fit(subTxt, coverW - u(96), u(16));
    const fCta = fit(cta, coverW - u(52), Math.round(effTextSize * 0.54));
    const newW = spineW + coverW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    const spineX2 = bx1 + spineW;
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, u(14), cardHex);
    fillRoundedRect(ctx, bx1, by1, spineW, by2 - by1, [u(14), 0, 0, u(14)], inkHex);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, u(14), undefined, inkHex, strokeW);

    const sx1 = spineX2 + u(22);
    const sy1 = by1 + u(20);
    const sw = u(38);
    const sh = u(28);
    fillRoundedRect(ctx, sx1, sy1, sw, sh, u(6), accentHex);
    const numInk = ensureReadableInkHex('#ffffff', accentHex);
    drawCenteredText(ctx, sx1, sy1, sx1 + sw, sy1 + sh, '01', fNum, fontName, numInk);
    drawLeftText(ctx, sx1 + sw + u(14), sy1, sy1 + sh, subTxt, fHdr, fontName, inkHex);

    const coverCx = Math.floor((spineX2 + bx2) / 2);
    const qrX = coverCx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = spineX2 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(10), inkHex);
    const ctaInk = ensureReadableInkHex(textColor, inkHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 35. assembly_video_box
  if (style === 'assembly_video_box') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(86);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTop = c.sublabel(0, 'VIDEO GUIDE').toUpperCase();
    const subBot = c.sublabel(1, 'Step-by-step assembly');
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, u(16), cardHex, inkHex, strokeW);

    const vx1 = bx1 + u(22);
    const vy1 = by1 + u(20);
    const vw = u(50);
    const vh = u(36);
    fillRoundedRect(ctx, vx1, vy1, vw, vh, u(9), accentHex);
    const vcx = vx1 + vw * 0.5;
    const vcy = vy1 + vh * 0.5;
    drawPolygon(
      ctx,
      [
        [vcx - u(5), vcy - u(8)],
        [vcx - u(5), vcy + u(8)],
        [vcx + u(9), vcy],
      ],
      ensureReadableInkHex('#ffffff', accentHex)
    );

    const tx = vx1 + vw + u(14);
    drawLeftText(ctx, tx, vy1, vy1 + u(18), subTop, fT, fontName, inkHex);
    drawLeftText(ctx, tx, vy1 + u(18), vy1 + vh, subBot, fB, fontName, mixHex(inkHex, cardHex, 0.4));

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

  // 36. eco_packaging_badge
  if (style === 'eco_packaging_badge') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(82);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.52));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // 36. eco_packaging_badge
    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    const ecoR = Math.min(u(34), Math.max(u(22), cardR));
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, ecoR, cardHex, inkHex, strokeW);

    const lyTop = by1 + u(14);
    const lyBot = by1 + u(64);
    drawPolygon(
      ctx,
      [
        [cx, lyTop],
        [cx + u(19), lyTop + u(12)],
        [cx + u(22), lyTop + u(28)],
        [cx + u(13), lyBot - u(8)],
        [cx, lyBot],
        [cx - u(13), lyBot - u(8)],
        [cx - u(22), lyTop + u(28)],
        [cx - u(19), lyTop + u(12)],
      ],
      accentHex
    );
    ctx.strokeStyle = ensureReadableInkHex('#ffffff', accentHex);
    ctx.lineWidth = Math.max(1, u(2.5));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, lyBot + u(3));
    ctx.lineTo(cx, lyTop + u(12));
    ctx.moveTo(cx, lyTop + u(33));
    ctx.lineTo(cx + u(11), lyTop + u(23));
    ctx.moveTo(cx, lyTop + u(25));
    ctx.lineTo(cx - u(10), lyTop + u(17));
    ctx.stroke();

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

  // 37. tamper_authenticity_seal
  if (style === 'tamper_authenticity_seal') {
    const cardW = qrW + sidePad * 2 + u(8);
    const topArea = u(82);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, 'GENUINE · SEAL').toUpperCase();
    const fHdr = fit(subTxt, cardW - u(80), u(14));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.52));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sealR = Math.min(cardR, u(24));
    const inR = Math.max(u(6), sealR - u(4));
    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, sealR, cardHex, inkHex, strokeW);

    const inPad = u(10);
    drawDashedRoundedRect(
      ctx,
      bx1 + inPad,
      by1 + inPad,
      bx2 - bx1 - inPad * 2,
      by2 - by1 - inPad * 2,
      inR,
      u(5),
      u(4),
      accentHex,
      Math.max(1, u(2))
    );

    const pw = Math.min(cardW - u(64), u(220));
    const hpX1 = cx - Math.floor(pw / 2);
    const hpY1 = by1 + u(24);
    const hpX2 = cx + Math.floor(pw / 2);
    const hpY2 = by1 + u(58);
    fillRoundedRect(ctx, hpX1, hpY1, pw, u(34), u(17), inkHex);
    const hdrInk = ensureReadableInkHex('#ffffff', inkHex);
    drawCenteredText(ctx, hpX1 + u(12), hpY1, hpX2 - u(12), hpY2, subTxt, fHdr, fontName, hdrInk);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(24);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(24);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(10), accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 38. software_license_card
  if (style === 'software_license_card') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(82);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTop = c.sublabel(0, 'LICENSE · PRO').toUpperCase();
    const subBot = c.sublabel(1, 'SERIAL VERIFIED').toUpperCase();
    const fT = fit(subTop, cardW - u(112), u(15));
    const fB = fit(subBot, cardW - u(112), u(12));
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

    const kr = u(12);
    const kcx = bx1 + u(40);
    const kcy = by1 + u(40);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(3.5));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(kcx, kcy, kr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(kcx + kr, kcy);
    ctx.lineTo(kcx + kr + u(26), kcy);
    ctx.moveTo(kcx + kr + u(16), kcy);
    ctx.lineTo(kcx + kr + u(16), kcy + u(10));
    ctx.moveTo(kcx + kr + u(24), kcy);
    ctx.lineTo(kcx + kr + u(24), kcy + u(7));
    ctx.stroke();

    const tx = kcx + kr + u(38);
    drawLeftText(ctx, tx, by1 + u(18), by1 + u(40), subTop, fT, fontName, inkHex);
    drawLeftText(ctx, tx, by1 + u(40), by1 + u(60), subBot, fB, fontName, mixHex(inkHex, cardHex, 0.45));

    ctx.beginPath();
    ctx.moveTo(bx1 + u(22), by1 + topArea - u(10));
    ctx.lineTo(bx2 - u(22), by1 + topArea - u(10));
    ctx.strokeStyle = mixHex(inkHex, cardHex, 0.84);
    ctx.lineWidth = Math.max(1, u(2));
    ctx.stroke();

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

  // 39. hardware_support_sticker
  if (style === 'hardware_support_sticker') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(76);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
    const subTxt = c.sublabel(0, '24/7 SUPPORT').toUpperCase();
    const fQ = fit('?', u(22), u(16));
    const fHdr = fit(subTxt, cardW - u(108), u(14));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.56));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(22) + ctaH + u(34);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const supR = Math.min(cardR, u(28));
    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, supR, cardHex, inkHex, strokeW);

    const subW = Math.min(cardW - u(108), measureTextWidth(ctx, subTxt, fHdr, fontName));
    const pillW = Math.min(cardW - u(44), Math.max(u(196), Math.round(subW) + u(64)));
    const hpX1 = cx - Math.floor(pillW / 2);
    const hpY1 = by1 + u(18);
    const hpX2 = cx + Math.floor(pillW / 2);
    const hpY2 = by1 + u(56);
    fillRoundedRect(ctx, hpX1, hpY1, pillW, u(38), u(19), mixHex(inkHex, cardHex, 0.92));

    const qrB = u(13);
    const gap = u(10);
    const groupW = qrB * 2 + gap + subW;
    const groupX0 = Math.max(hpX1 + u(10), cx - groupW * 0.5);
    const qcx = Math.round(groupX0 + qrB);
    const qcy = (hpY1 + hpY2) * 0.5;
    ctx.beginPath();
    ctx.arc(qcx, qcy, qrB, 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();
    const qInk = ensureReadableInkHex('#ffffff', accentHex);
    drawCenteredText(ctx, qcx - qrB, qcy - qrB, qcx + qrB, qcy + qrB, '?', fQ, fontName, qInk);
    drawLeftText(ctx, groupX0 + qrB * 2 + gap, hpY1, hpY2, subTxt, fHdr, fontName, inkHex);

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

  // 40. smart_home_setup
  if (style === 'smart_home_setup') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(82);
    const ctaH = Math.max(u(54), Math.round(effTextSize * 1.15));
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
    const homeR = Math.min(u(34), Math.max(u(22), cardR));
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, homeR, cardHex, inkHex, strokeW);

    const hw = u(24);
    ctx.beginPath();
    ctx.moveTo(cx - hw, by1 + u(38));
    ctx.lineTo(cx, by1 + u(18));
    ctx.lineTo(cx + hw, by1 + u(38));
    ctx.lineTo(cx + hw, by1 + u(58));
    ctx.lineTo(cx - hw, by1 + u(58));
    ctx.closePath();
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = Math.max(2, u(3.2));
    ctx.lineJoin = 'round';
    ctx.stroke();

    const dcy = by1 + u(46);
    ctx.beginPath();
    ctx.arc(cx, dcy, u(5), 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, dcy, u(12), -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(2, u(2.5));
    ctx.lineCap = 'round';
    ctx.stroke();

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
