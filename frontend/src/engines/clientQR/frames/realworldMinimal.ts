/**
 * Batch 4 Client Canvas 2D Frames (Minimal High-Conversion UI & Print Utilities — 6 styles).
 */

import { createCanvas, type AnyCanvas } from '../canvasFactory';
import { ensureReadableInkHex, mixHex } from './colorAndFontUtils';
import {
  drawCenteredText,
  drawLeftText,
  drawPolygon,
  fillRoundedRect,
  roundedCornerArcPts,
  type RealworldTSCtx,
} from './realworldCommon';

export function renderBatch4CanvasFrame(style: string, c: RealworldTSCtx): AnyCanvas | null {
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

  // 41. offset_brutalist_shadow
  if (style === 'offset_brutalist_shadow') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(34);
    const ctaH = Math.max(u(56), Math.round(effTextSize * 1.18));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.58));
    const off = u(12);
    const newW = cardW + off + u(16);
    const newH = topArea + qrH + u(22) + ctaH + off + u(30);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = bx1 + cardW;
    const by2 = newH - off - u(8);
    fillRoundedRect(ctx, bx1 + off, by1 + off, cardW, by2 - by1, u(12), inkHex);
    fillRoundedRect(ctx, bx1, by1, cardW, by2 - by1, u(12), cardHex, inkHex, Math.max(2, u(4.5)));

    const qrX = bx1 + Math.floor((cardW - qrW) / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(8), accentHex, inkHex, Math.max(2, u(3)));
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 42. perforated_tear_tab
  if (style === 'perforated_tear_tab') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(30);
    const stubH = Math.max(u(68), Math.round(effTextSize * 1.32));
    const fCta = fit(cta, cardW - u(44), Math.round(effTextSize * 0.58));
    const newW = cardW + u(16);
    const newH = topArea + qrH + u(24) + stubH + u(16);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    const cutY = by2 - stubH;
    const notchR = u(13);
    const rNotch: Array<[number, number]> = [];
    const lNotch: Array<[number, number]> = [];
    for (let i = 0; i <= 12; i++) {
      rNotch.push([bx2 - notchR * Math.sin((Math.PI * i) / 12), cutY - notchR * Math.cos((Math.PI * i) / 12)]);
      lNotch.push([bx1 + notchR * Math.sin((Math.PI * i) / 12), cutY + notchR * Math.cos((Math.PI * i) / 12)]);
    }
    const tearR = Math.min(cardR, Math.max(u(6), stubH - notchR - u(4)));
    const poly: Array<[number, number]> = [
      ...roundedCornerArcPts(bx1 + tearR, by1 + tearR, tearR, 180, 270, 7),
      ...roundedCornerArcPts(bx2 - tearR, by1 + tearR, tearR, 270, 360, 7),
      ...rNotch,
      ...roundedCornerArcPts(bx2 - tearR, by2 - tearR, tearR, 0, 90, 7),
      ...roundedCornerArcPts(bx1 + tearR, by2 - tearR, tearR, 90, 180, 7),
      ...lNotch,
    ];
    drawPolygon(ctx, poly, cardHex, inkHex, strokeW);

    ctx.save();
    ctx.setLineDash([u(8), u(6)]);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = Math.max(1, u(2.5));
    ctx.beginPath();
    ctx.moveTo(bx1 + notchR + u(6), cutY);
    ctx.lineTo(bx2 - notchR - u(6), cutY);
    ctx.stroke();
    ctx.restore();

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    drawCenteredText(ctx, bx1 + u(16), cutY + u(4), bx2 - u(16), by2 - u(4), cta, fCta, fontName, inkHex);
    return out;
  }

  // 43. step_123_guide
  if (style === 'step_123_guide') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(30);
    const ctaH = Math.max(u(48), Math.round(effTextSize * 1.05));
    const stepRowH = u(46);
    const s1 = c.sublabel(0, 'Camera');
    const s2 = c.sublabel(1, 'Aim QR');
    const s3 = c.sublabel(2, 'Open');
    const colW = (cardW - u(32)) / 3.0;
    const maxLblW = Math.max(u(28), Math.floor(colW - u(30)));
    const fNum = fit('3', u(16), u(12));
    const fS1 = fit(s1, maxLblW, u(13));
    const fS2 = fit(s2, maxLblW, u(13));
    const fS3 = fit(s3, maxLblW, u(13));
    const fCta = fit(cta, cardW - u(60), Math.round(effTextSize * 0.54));

    const newW = cardW + u(16);
    const newH = topArea + qrH + u(18) + ctaH + u(12) + stepRowH + u(22);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = u(8);
    const by1 = u(8);
    const bx2 = newW - u(8);
    const by2 = newH - u(8);
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, cardR, cardHex, inkHex, strokeW);

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(14);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(10), accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);

    const rowY = Math.floor((py2 + by2) / 2);
    const sr = u(11);
    const numInk = ensureReadableInkHex('#ffffff', inkHex);
    const steps: Array<[string, number]> = [
      [s1, fS1],
      [s2, fS2],
      [s3, fS3],
    ];
    steps.forEach(([lbl, fLbl], i) => {
      const colX = bx1 + u(16) + i * colW;
      const ncx = colX + sr + u(2);
      ctx.beginPath();
      ctx.arc(ncx, rowY, sr, 0, Math.PI * 2);
      ctx.fillStyle = inkHex;
      ctx.fill();
      drawCenteredText(ctx, ncx - sr, rowY - sr, ncx + sr, rowY + sr, String(i + 1), fNum, fontName, numInk);
      drawLeftText(ctx, ncx + sr + u(6), rowY - sr - u(2), rowY + sr + u(2), lbl, fLbl, fontName, inkHex);
    });
    return out;
  }

  // 44. dual_tone_cradle
  if (style === 'dual_tone_cradle') {
    const innerPad = Math.max(u(26), Math.round(sidePad * 0.72));
    const innerW = qrW + innerPad * 2;
    const innerH = qrH + innerPad * 2;
    const wing = u(20);
    const ctaH = Math.max(u(68), Math.round(effTextSize * 1.35));
    const fCta = fit(cta, innerW + wing - u(28), Math.round(effTextSize * 0.62));

    const newW = innerW + wing * 2 + u(16);
    const cradleY1 = u(8) + Math.floor(innerH / 2);
    const cradleY2 = u(8) + innerH + ctaH;
    const newH = cradleY2 + u(8);
    const cx = Math.floor(newW / 2);

    const out = createCanvas(newW, newH);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    fillRoundedRect(ctx, u(8), cradleY1, newW - u(16), cradleY2 - cradleY1, Math.max(u(24), cardR), accentHex);

    const fx1 = cx - Math.floor(innerW / 2);
    const fy1 = u(8);
    const fy2 = fy1 + innerH;
    fillRoundedRect(ctx, fx1, fy1, innerW, innerH, Math.max(u(20), cardR), cardHex, inkHex, Math.max(2, u(3)));

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = fy1 + innerPad;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, u(20), fy2 + u(4), newW - u(20), cradleY2 - u(4), cta, fCta, fontName, ctaInk);
    return out;
  }

  // 45. floating_bottom_sheet
  if (style === 'floating_bottom_sheet') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(54);
    const ctaH = Math.max(u(56), Math.round(effTextSize * 1.18));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, Math.max(u(28), cardR), cardHex, inkHex, strokeW);

    const hw = u(64);
    fillRoundedRect(ctx, cx - Math.floor(hw / 2), by1 + u(18), hw, u(8), u(4), mixHex(inkHex, cardHex, 0.74));

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = bx1 + u(22);
    const py1 = qrY + qrH + u(16);
    const px2 = bx2 - u(22);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, px2 - px1, ctaH, u(16), accentHex);
    const ctaInk = ensureReadableInkHex(textColor, accentHex);
    drawCenteredText(ctx, px1 + u(10), py1, px2 - u(10), py2, cta, fCta, fontName, ctaInk);
    return out;
  }

  // 46. minimal_outline_pill
  if (style === 'minimal_outline_pill') {
    const cardW = qrW + sidePad * 2;
    const topArea = u(28);
    const ctaH = Math.max(u(50), Math.round(effTextSize * 1.1));
    const pillW = Math.min(cardW - u(44), Math.max(qrW + u(12), u(220)));
    const fCta = fit(cta, pillW - u(32), Math.round(effTextSize * 0.54));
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
    fillRoundedRect(ctx, bx1, by1, bx2 - bx1, by2 - by1, Math.max(u(24), cardR), cardHex, inkHex, Math.max(2, u(3)));

    const qrX = cx - Math.floor(qrW / 2);
    const qrY = by1 + topArea;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const px1 = cx - Math.floor(pillW / 2);
    const px2 = cx + Math.floor(pillW / 2);
    const py1 = qrY + qrH + u(16);
    const py2 = py1 + ctaH;
    fillRoundedRect(ctx, px1, py1, pillW, ctaH, ctaH * 0.5, cardHex, accentHex, Math.max(2, u(3.5)));
    const pillInk = ensureReadableInkHex(accentHex, cardHex);
    drawCenteredText(ctx, px1 + u(14), py1, px2 - u(14), py2, cta, fCta, fontName, pillInk);
    return out;
  }

  return null;
}
