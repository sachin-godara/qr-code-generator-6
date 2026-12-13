import { createCanvas, type AnyCanvas } from '../canvasFactory';
import { SILHOUETTE_SPECS } from '../silhouetteData';
import {
  fitFontSize,
  getCanvasFont,
  hexToRgb,
  hexToRgbaStr,
  shadeHex,
  mixHex,
  ensureReadableInkHex,
} from './colorAndFontUtils';
import type { TextFrameParams } from './textTypes';

export function applyBannerTextFrame(params: TextFrameParams): AnyCanvas | null {
  const {
    baseCanvas, config, textStyle, text, qrW, qrH,
    frameColor, textColor, fontName, textSize, pad, cornerRadius, borderThickness, sf, sc,
  } = params;

  // 1. floating_pill
  if (textStyle === 'floating_pill') {
    const silKey = (config.silhouetteStyle || 'none').trim().toLowerCase();
    const silSpec = silKey !== 'none' ? SILHOUETTE_SPECS[silKey] : undefined;
    const hasSil = Boolean(silSpec);
    const tuckSil = Boolean(hasSil && (!config.shadowEffect || config.shadowEffect === 'none'));
    const pillH = textSize * 2;
    const gap = Math.max(4, Math.floor(pad / 3));
    const outerPad = Math.max(6, Math.floor(pad / 2));

    const newW = qrW;
    let pillY = qrH + Math.floor(pad / 2);
    let newH = qrH + pillH + pad * 2;
    if (tuckSil && silSpec) {
      const anchorY = Math.round(silSpec.ctaAnchor.bottomY * qrW);
      pillY = Math.min(qrH + Math.floor(pad / 2), anchorY + gap);
      newH = Math.max(qrH, pillY + pillH + outerPad);
    }

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    if (hasSil && !config.bgTransparent) {
      ctx.fillStyle = config.bgColor || '#ffffff';
      ctx.fillRect(0, 0, newW, newH);
    }
    ctx.drawImage(baseCanvas, 0, 0);

    const fontSize = fitFontSize(ctx, text, qrW - 20, textSize, fontName);
    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = ctx.measureText(text).width;
    const pillW = Math.max(Math.floor(qrW / 2), tw + pad * 4);
    const pillX = Math.floor((newW - pillW) / 2);

    // Pill shadow
    for (let i = 0; i < 4; i++) {
      const alpha = (30 / (i + 1)) / 255;
      ctx.fillStyle = `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(pillX - i, pillY + 4 - i, pillW + i * 2, pillH + i * 2, Math.floor(pillH / 2));
      ctx.fill();
    }

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, Math.floor(pillH / 2));
    ctx.fill();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, pillY + pillH / 2);
    return out;
  }

  // 2. bottom_tab
  if (textStyle === 'bottom_tab') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const textH = fontSize;
    const tabH = textH + pad * 2;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + tabH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(
      borderThickness,
      borderThickness,
      newW - borderThickness * 2,
      qrH + pad * 2 - Math.floor(borderThickness / 2) - borderThickness,
      Math.max(0, cornerRadius - borderThickness)
    );
    ctx.fill();

    ctx.drawImage(baseCanvas, pad, pad);

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, qrH + pad * 2 + tabH / 2);
    return out;
  }

  // 3. bottom_text
  if (textStyle === 'bottom_text') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const textH = fontSize;
    const textAreaHeight = textH + pad * 2;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + textAreaHeight;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    ctx.drawImage(baseCanvas, qrX, pad);

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, qrH + pad + textAreaHeight / 2);
    return out;
  }

  // 4. floating_badge
  if (textStyle === 'floating_badge') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    dummyCtx.font = getCanvasFont(fontName, fontSize);
    const textW = dummyCtx.measureText(text).width;
    const textH = fontSize;
    const badgeH = textH + pad;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + Math.floor(badgeH / 2);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardY1 = Math.floor(badgeH / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, cardY1, newW, newH - cardY1, cornerRadius);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        borderThickness / 2,
        cardY1 + borderThickness / 2,
        newW - borderThickness,
        newH - cardY1 - borderThickness,
        cornerRadius
      );
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, pad, cardY1 + pad);

    const badgeW = textW + pad * 2;
    const bx1 = Math.floor((newW - badgeW) / 2);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(bx1, 0, badgeW, badgeH, Math.floor(badgeH / 2));
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, badgeH / 2);
    return out;
  }

  // 5. speech_bubble
  if (textStyle === 'speech_bubble') {
    const pointerH = Math.max(12, Math.floor(qrH * 0.05));
    const pointerW = Math.max(16, Math.floor(qrW * 0.08));
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const bubbleH = fontSize + pad * 2;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + pointerH + bubbleH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, qrH + pad * 2, cornerRadius);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        borderThickness / 2,
        borderThickness / 2,
        newW - borderThickness,
        qrH + pad * 2 - borderThickness,
        cornerRadius
      );
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, pad, pad);

    // Pointer
    const p1x = Math.floor(newW / 2);
    const p1y = qrH + pad * 2 - 2;
    const p2x = Math.floor(newW / 2 - pointerW / 2);
    const p2y = qrH + pad * 2 + pointerH;
    const p3x = Math.floor(newW / 2 + pointerW / 2);
    const p3y = qrH + pad * 2 + pointerH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.lineTo(p3x, p3y);
    ctx.closePath();
    ctx.fill();

    // Bubble
    const bubbleY1 = qrH + pad * 2 + pointerH - 2;
    ctx.beginPath();
    ctx.roundRect(0, bubbleY1, newW, newH - bubbleY1, cornerRadius);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, bubbleY1 + (newH - bubbleY1) / 2);
    return out;
  }

  // 6. speech_bubble_top
  if (textStyle === 'speech_bubble_top') {
    const pointerH = Math.max(12, Math.floor(qrH * 0.05));
    const pointerW = Math.max(16, Math.floor(qrW * 0.08));
    const maxBubbleW = qrW + pad * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxBubbleW - pad * 2, textSize, fontName);
    const bubbleH = fontSize + pad * 2;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + pointerH + bubbleH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Bubble at top
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, bubbleH, cornerRadius);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, bubbleH / 2);

    // Pointer pointing down
    const p1x = Math.floor(newW / 2);
    const p1y = bubbleH + pointerH + 2;
    const p2x = Math.floor(newW / 2 - pointerW / 2);
    const p2y = bubbleH - 2;
    const p3x = Math.floor(newW / 2 + pointerW / 2);
    const p3y = bubbleH - 2;
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.lineTo(p3x, p3y);
    ctx.closePath();
    ctx.fill();

    // QR Card at bottom
    const qrCardY1 = bubbleH + pointerH;
    const qrCardH = newH - qrCardY1;
    if (borderThickness > 0) {
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(0, qrCardY1, newW, qrCardH, cornerRadius);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(
        borderThickness,
        qrCardY1 + borderThickness,
        newW - borderThickness * 2,
        qrCardH - borderThickness * 2,
        Math.max(0, cornerRadius - borderThickness)
      );
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(0, qrCardY1, newW, qrCardH, cornerRadius);
      ctx.fill();
    }

    ctx.drawImage(baseCanvas, pad, qrCardY1 + pad);
    return out;
  }

  // 7. chat_bubble
  if (textStyle === 'chat_bubble') {
    const tailH = sc(24);
    const headerH = sc(40);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(24), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 1.6 : pad;
    const newH = qrH + pad * 3.5 + tailH + labelH + headerH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = pad;
    const by1 = pad;
    const bx2 = newW - pad;
    const by2 = newH - pad - tailH;
    const bt = Math.max(sc(4), borderThickness > 0 ? Math.round(borderThickness * 0.7) : sc(6));
    const bRad = Math.max(sc(14), cornerRadius);

    // Unified two-pass bubble body + curved messenger tail
    const drawBubbleShape = (ins: number) => {
      const x1 = bx1 + ins;
      const y1 = by1 + ins;
      const x2 = bx2 - ins;
      const y2 = by2 - ins;
      const r = Math.max(sc(4), bRad - ins);
      const txTip = bx2 - sc(20) - ins * 0.4;
      const tyTip = newH - pad - ins * 1.3;
      const txStart = bx2 - sc(56);
      const txEnd = bx2 - sc(24) - ins;
      ctx.beginPath();
      ctx.moveTo(x1 + r, y1);
      ctx.lineTo(x2 - r, y1);
      ctx.quadraticCurveTo(x2, y1, x2, y1 + r);
      ctx.lineTo(x2, y2 - r);
      ctx.quadraticCurveTo(x2, y2, Math.max(txEnd, x2 - r), y2);
      ctx.lineTo(txEnd, y2);
      ctx.quadraticCurveTo(txEnd + sc(2), tyTip - sc(4), txTip, tyTip);
      ctx.quadraticCurveTo(txStart + sc(10), y2 + sc(4), txStart, y2);
      ctx.lineTo(x1 + r, y2);
      ctx.quadraticCurveTo(x1, y2, x1, y2 - r);
      ctx.lineTo(x1, y1 + r);
      ctx.quadraticCurveTo(x1, y1, x1 + r, y1);
      ctx.closePath();
    };

    ctx.fillStyle = frameColor;
    drawBubbleShape(0);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    drawBubbleShape(bt);
    ctx.fill();

    // Language-neutral messenger header bar (avatar + typing dots + online status dot)
    const hdrX = bx1 + bt;
    const hdrY = by1 + bt;
    const hdrW = bx2 - bx1 - bt * 2;
    const hdrR = Math.max(0, bRad - bt);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(hdrX, hdrY, hdrW, headerH, [hdrR, hdrR, 0, 0]);
    ctx.fill();

    const hdrCy = hdrY + headerH / 2;
    // Mini avatar circle + shoulders
    const avX = hdrX + sc(22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.arc(avX, hdrCy, sc(11), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(avX, hdrCy - sc(2.5), sc(3.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(avX, hdrCy + sc(6.5), sc(6), Math.PI, 0);
    ctx.fill();

    // Typing dots (...)
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.55 + i * 0.2})`;
      ctx.beginPath();
      ctx.arc(avX + sc(22) + i * sc(10), hdrCy, Math.max(1.5, sc(2.8)), 0, Math.PI * 2);
      ctx.fill();
    }

    // Green online indicator dot with subtle ring
    const dotX = bx2 - bt - sc(20);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(dotX, hdrCy, Math.max(3, sc(5.5)), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = Math.max(1, sc(1.6));
    ctx.stroke();

    // QR centered inside chat body
    const qrX = Math.floor((newW - qrW) / 2);
    const bodyTop = hdrY + headerH;
    const bodyBot = text ? by2 - bt - labelH - sc(8) : by2 - bt;
    const qrY = Math.floor(bodyTop + (bodyBot - bodyTop - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Pill CTA inside bubble
    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const lblW = Math.min(hdrW - sc(16), Math.max(tw + pad * 2.2, sc(120)));
      const lblX = Math.floor((newW - lblW) / 2);
      const lblY = by2 - bt - labelH - sc(4);
      const pillH = labelH - sc(4);
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(lblX, lblY, lblW, pillH, pillH / 2);
      ctx.fill();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY + pillH / 2);
    }
    return out;
  }

  // 8. browser_window
  if (textStyle === 'browser_window') {
    const headerH = sc(50);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 1.8 : 0;
    const newH = qrH + pad * 3.5 + headerH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardW = newW - pad * 2;
    const cardH = newH - pad * 2;
    const bRad = Math.max(sc(12), cornerRadius);
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.55)) : 0;

    // Subtle soft shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1 + sc(4), cardW, cardH, bRad);
    ctx.fill();

    // Window body
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardW, cardH, bRad);
    ctx.fill();

    const inX = cardX1 + bt;
    const inY = cardY1 + bt;
    const inW = cardW - bt * 2;
    const inR = Math.max(0, bRad - bt);

    // Tinted browser chrome header
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.1);
    ctx.beginPath();
    ctx.roundRect(inX, inY, inW, headerH, [inR, inR, 0, 0]);
    ctx.fill();
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.22);
    ctx.fillRect(inX, inY + headerH - Math.max(1, sc(1.5)), inW, Math.max(1, sc(1.5)));

    // macOS traffic lights
    const cy = inY + Math.floor(headerH / 2);
    const dotR = Math.max(2, sc(4.8));
    ['#FF5F56', '#FFBD2E', '#27C93F'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(inX + sc(18) + i * sc(15), cy, dotR, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sleek URL bar with mini lock glyph + URL shimmer line
    const addrX1 = inX + sc(64);
    const addrW = Math.max(sc(40), inX + inW - sc(16) - addrX1);
    const addrH = sc(24);
    const addrY = cy - addrH / 2;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.25);
    ctx.lineWidth = Math.max(1, sc(1.2));
    ctx.beginPath();
    ctx.roundRect(addrX1, addrY, addrW, addrH, addrH / 2);
    ctx.fill();
    ctx.stroke();

    // Mini padlock inside address bar
    const lkX = addrX1 + sc(10);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(1, sc(1.3));
    ctx.beginPath();
    ctx.arc(lkX + sc(3), cy - sc(1.5), sc(2.6), Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.fillRect(lkX, cy - sc(1), sc(6), sc(5));

    // URL skeleton bar
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(lkX + sc(12), cy - sc(2), Math.min(addrW * 0.45, sc(72)), sc(4), sc(2));
    ctx.fill();

    // Outer window border stroke
    if (bt > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = bt;
      ctx.beginPath();
      ctx.roundRect(cardX1 + bt / 2, cardY1 + bt / 2, cardW - bt, cardH - bt, bRad);
      ctx.stroke();
    }

    const contentTop = inY + headerH;
    const contentBot = cardY1 + cardH - bt - labelH;
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = Math.floor(contentTop + (contentBot - contentTop - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY = cardY1 + cardH - bt - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(inX, lblY, inW, labelH, [0, 0, inR, inR]);
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY + labelH / 2);
    }
    return out;
  }

  // 9. award_badge
  if (textStyle === 'award_badge') {
    const diag = Math.hypot(qrW, qrH);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW - sc(10), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.1) : 0;
    const clearance = Math.max(sc(10), Math.round(pad * 0.55));
    const rInner = Math.ceil(diag / 2 + clearance);
    const ringW = Math.max(sc(10), Math.round(borderThickness * 1.05));
    const rOuter = rInner + ringW;
    const lobeR = Math.max(sc(10), Math.round(rOuter * 0.085));
    const ribbonH = Math.max(sc(66), Math.round(pad * 3.2));
    const sideMargin = lobeR + pad;
    const newW = Math.ceil((rOuter + sideMargin) * 2);
    const cx = Math.floor(newW / 2);
    const cy = pad + lobeR + rOuter;
    const newH = cy + rOuter + ribbonH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Twin folded swallowtail ribbon tails behind bottom of medallion
    const tailY0 = cy + rOuter * 0.65;
    const tailY1 = newH - pad;
    const tailHalf = Math.max(sc(22), Math.round(rOuter * 0.22));
    const tailSpread = Math.max(sc(42), Math.round(rOuter * 0.42));

    const drawTail = (dir: -1 | 1) => {
      const innerX = cx + dir * sc(8);
      const outerX = cx + dir * tailSpread;
      const midX = (innerX + outerX) / 2;
      const tipShift = dir * sc(16);
      ctx.fillStyle = shadeHex(frameColor, -26);
      ctx.beginPath();
      ctx.moveTo(innerX, tailY0);
      ctx.lineTo(outerX, tailY0 - sc(8));
      ctx.lineTo(outerX + tipShift, tailY1);
      ctx.lineTo(midX + tipShift * 0.85, tailY1 - sc(16));
      ctx.lineTo(innerX + tipShift * 0.5, tailY1);
      ctx.closePath();
      ctx.fill();

      // Subtle inner fold stripe
      ctx.fillStyle = shadeHex(frameColor, -45);
      ctx.beginPath();
      ctx.moveTo(innerX, tailY0);
      ctx.lineTo(innerX + dir * tailHalf * 0.35, tailY0);
      ctx.lineTo(innerX + tipShift * 0.5 + dir * tailHalf * 0.28, tailY1 - sc(4));
      ctx.lineTo(innerX + tipShift * 0.5, tailY1);
      ctx.closePath();
      ctx.fill();
    };
    drawTail(-1);
    drawTail(1);

    // 20-lobe scalloped award rosette perimeter
    const lobes = 20;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < lobes; i++) {
      const a = (i * Math.PI * 2) / lobes;
      ctx.beginPath();
      ctx.arc(cx + (rOuter - lobeR * 0.25) * Math.cos(a), cy + (rOuter - lobeR * 0.25) * Math.sin(a), lobeR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inner gold/light accent ring + crisp white QR medallion well
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.22);
    ctx.beginPath();
    ctx.arc(cx, cy, rInner + sc(4), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), Math.floor(cy - qrH / 2));

    // Sculpted floating banner across bottom rim of medallion
    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const banW = Math.min(newW - pad * 2, Math.max(tw + pad * 2.4, Math.round(rOuter * 1.15)));
      const banX = Math.floor(cx - banW / 2);
      const banY = Math.floor(cy + rOuter - labelH * 0.45);
      // Banner shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.roundRect(banX, banY + sc(3), banW, labelH, labelH / 2);
      ctx.fill();

      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, labelH, labelH / 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, sc(2.5));
      ctx.stroke();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + labelH / 2);
    }
    return out;
  }

  // 10. app_store_badge
  if (textStyle === 'app_store_badge') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(32), textSize, fontName);
    const labelH = fontSize + pad * 1.8;
    const newH = qrH + pad * 4 + labelH + sc(16);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardW = newW - pad * 2;
    const cardH = newH - pad * 2;
    const cRad = Math.max(sc(14), cornerRadius);

    // Rich deep obsidian-tinted card with subtle frameColor accent rim
    const cardBg = mixHex('#111827', frameColor, 0.18);
    ctx.fillStyle = cardBg;
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardW, cardH, cRad);
    ctx.fill();

    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.85);
    ctx.lineWidth = Math.max(2, sc(2.5));
    ctx.stroke();

    // Clean white inner QR mat
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + pad;
    const matPad = sc(6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, Math.max(sc(6), cRad - sc(6)));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const btnX1 = cardX1 + pad;
      const btnW = cardW - pad * 2;
      const btnY1 = qrY + qrH + pad + sc(4);
      const btnH = cardY1 + cardH - pad - btnY1;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(btnX1, btnY1, btnW, btnH, Math.min(sc(12), btnH / 2));
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = Math.max(1, sc(1.5));
      ctx.stroke();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, btnY1 + btnH / 2);
    }
    return out;
  }

  // 11. vertical_card_badge
  if (textStyle === 'vertical_card_badge') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const thLbl = fontSize;
    const holeRadius = Math.max(2, sc(12));
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 4 + thLbl + sc(40);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    // Clip hole
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(newW / 2, sc(15) + holeRadius, holeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const qrY = pad + sc(30);
    ctx.drawImage(baseCanvas, pad, qrY);

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textAreaTop = qrY + qrH + pad;
    ctx.fillText(text, newW / 2, (textAreaTop + newH) / 2);
    return out;
  }

  // 12. vertical_ribbon_left
  if (textStyle === 'vertical_ribbon_left') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, Math.floor((qrH + pad * 2) * 0.75), textSize, fontName) : textSize;
    const ribbonW = text ? Math.max(sc(52), Math.floor(fontSize + pad * 1.5)) : Math.max(sc(52), pad * 2);
    const newW = qrW + pad * 2 + ribbonW;
    const newH = qrH + pad * 2;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Card body with overlap matching PIL
    const cardX1 = Math.max(0, ribbonW - sc(6));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, 0, newW - cardX1, newH, cornerRadius);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        cardX1 + borderThickness / 2,
        borderThickness / 2,
        newW - cardX1 - borderThickness,
        newH - borderThickness,
        cornerRadius
      );
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, ribbonW + pad, pad);

    // Left ribbon with notch
    const notchD = Math.max(sc(16), Math.floor(ribbonW * 0.35));
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ribbonW, 0);
    ctx.lineTo(ribbonW, newH);
    ctx.lineTo(Math.floor(ribbonW / 2), newH - notchD);
    ctx.lineTo(0, newH);
    ctx.closePath();
    ctx.fill();

    // Rotated text
    if (text) {
      ctx.save();
      ctx.translate(ribbonW / 2, (newH - notchD) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }

    return out;
  }

  // 13. vertical_ribbon_right
  if (textStyle === 'vertical_ribbon_right') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, Math.floor((qrH + pad * 2) * 0.75), textSize, fontName) : textSize;
    const ribbonW = text ? Math.max(sc(52), Math.floor(fontSize + pad * 1.5)) : Math.max(sc(52), pad * 2);
    const newW = qrW + pad * 2 + ribbonW;
    const newH = qrH + pad * 2;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Card body with overlap matching PIL
    const cardX2 = Math.min(newW, newW - ribbonW + sc(6));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, cardX2, newH, cornerRadius);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        borderThickness / 2,
        borderThickness / 2,
        cardX2 - borderThickness,
        newH - borderThickness,
        cornerRadius
      );
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, pad, pad);

    const rx = newW - ribbonW;
    const notchD = Math.max(sc(16), Math.floor(ribbonW * 0.35));
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(newW, 0);
    ctx.lineTo(newW, newH);
    ctx.lineTo(rx + Math.floor(ribbonW / 2), newH - notchD);
    ctx.lineTo(rx, newH);
    ctx.closePath();
    ctx.fill();

    if (text) {
      ctx.save();
      ctx.translate(rx + ribbonW / 2, (newH - notchD) / 2);
      ctx.rotate(Math.PI / 2);
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }

    return out;
  }

  // 14. vertical_side_badge_left
  if (textStyle === 'vertical_side_badge_left') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrH - pad * 4, textSize, fontName);
    const badgeW = Math.max(sc(50), fontSize + pad * 2);
    const badgeH = qrH - pad * 2;
    const newW = qrW + pad * 2 + badgeW;
    const newH = qrH + pad * 2;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const by1 = Math.floor((newH - badgeH) / 2);

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, by1, badgeW * 2, badgeH, Math.floor(badgeW / 2));
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(badgeW, 0, newW - badgeW, newH, cornerRadius);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        badgeW + borderThickness / 2,
        borderThickness / 2,
        newW - badgeW - borderThickness,
        newH - borderThickness,
        cornerRadius
      );
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, badgeW + pad, pad);

    ctx.save();
    ctx.translate(badgeW / 2, by1 + badgeH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();

    return out;
  }

  // 15. vertical_side_badge_right
  if (textStyle === 'vertical_side_badge_right') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrH - pad * 4, textSize, fontName);
    const badgeW = Math.max(sc(50), fontSize + pad * 2);
    const badgeH = qrH - pad * 2;
    const newW = qrW + pad * 2 + badgeW;
    const newH = qrH + pad * 2;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = newW - badgeW * 2;
    const by1 = Math.floor((newH - badgeH) / 2);

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(bx1, by1, badgeW * 2, badgeH, Math.floor(badgeW / 2));
    ctx.fill();

    const cardW = newW - badgeW;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, cardW, newH, cornerRadius);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        borderThickness / 2,
        borderThickness / 2,
        cardW - borderThickness,
        newH - borderThickness,
        cornerRadius
      );
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, pad, pad);

    ctx.save();
    ctx.translate(cardW + badgeW / 2, by1 + badgeH / 2);
    ctx.rotate(Math.PI / 2);
    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();

    return out;
  }

  // 16. vintage_stamp
  if (textStyle === 'vintage_stamp') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;

    ctx.fillStyle = frameColor;
    ctx.fillRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1);

    // Scallop holes along edges
    const holeR = Math.max(1, sc(7));
    const spacing = Math.max(4, sc(24));
    const startOffset = sc(15);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (let x = cardX1 + startOffset; x < cardX2; x += spacing) {
      ctx.beginPath(); ctx.arc(x, cardY1, holeR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, cardY2, holeR, 0, Math.PI * 2); ctx.fill();
    }
    for (let y = cardY1 + startOffset; y < cardY2; y += spacing) {
      ctx.beginPath(); ctx.arc(cardX1, y, holeR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cardX2, y, holeR, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Inner stamp body in white matching bt
    const bt = borderThickness > 0 ? borderThickness : Math.max(1, sc(6));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cardX1 + bt, cardY1 + bt, cardX2 - cardX1 - bt * 2, cardY2 - cardY1 - bt * 2);

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + bt + Math.floor((cardY2 - cardY1 - bt * 2 - labelH - qrH) / 2) + sc(10);
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = cardY2 - bt - labelH;
      ctx.fillStyle = frameColor;
      ctx.fillRect(cardX1 + bt, lblY1, cardX2 - cardX1 - bt * 2, labelH);

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    }

    return out;
  }

  // 17. ticket_stub
  if (textStyle === 'ticket_stub') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.9) : pad * 2;
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.65)) : sc(4);
    const notchGap = sc(14);
    const newH = qrH + pad * 3 + notchGap + labelH + pad;
    const yDiv = pad + pad + qrH + Math.round(notchGap / 2) + sc(6);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;
    const tRad = Math.max(sc(10), cornerRadius);

    // Outer white ticket card
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, tRad);
    ctx.fill();

    // Solid bottom ticket stub in frameColor
    if (text) {
      const stubY = yDiv + sc(6);
      const stubH = cardY2 - bt / 2 - stubY;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cardX1 + bt / 2, stubY, cardX2 - cardX1 - bt, stubH, [0, 0, Math.max(0, tRad - bt / 2), Math.max(0, tRad - bt / 2)]);
      ctx.fill();
    }

    // Outer border
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath();
    ctx.roundRect(cardX1 + bt / 2, cardY1 + bt / 2, cardX2 - cardX1 - bt, cardY2 - cardY1 - bt, tRad);
    ctx.stroke();

    // Semicircular side tear notches
    const cutR = Math.max(sc(8), sc(14));
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(cardX1, yDiv, cutR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cardX2, yDiv, cutR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath(); ctx.arc(cardX1, yDiv, cutR, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cardX2, yDiv, cutR, Math.PI / 2, (3 * Math.PI) / 2); ctx.stroke();

    // Perforation dots along yDiv
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.75);
    const dotSpacing = Math.max(4, sc(12));
    const dotR = Math.max(1.5, sc(2.6));
    for (let x = cardX1 + cutR + sc(8); x < cardX2 - cutR - sc(8); x += dotSpacing) {
      ctx.beginPath(); ctx.arc(x, yDiv, dotR, 0, Math.PI * 2); ctx.fill();
    }

    ctx.drawImage(baseCanvas, pad * 2, cardY1 + pad);

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, (yDiv + sc(6) + cardY2 - bt / 2) / 2);
    }
    return out;
  }

  // 18. polaroid_photo
  if (textStyle === 'polaroid_photo') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(16), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 2.2) : pad * 2;
    const newH = qrH + pad * 4.5 + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardW = newW - pad * 2;
    const cardH = newH - pad * 2;
    const pRad = sc(8);

    // Elevated drop shadow
    for (let i = 5; i >= 1; i--) {
      ctx.fillStyle = `rgba(15, 23, 42, ${(0.05 * (6 - i)) / 2})`;
      ctx.beginPath();
      ctx.roundRect(cardX1 - i * 0.5, cardY1 + sc(4) - i * 0.2, cardW + i, cardH + i, pRad + i);
      ctx.fill();
    }

    ctx.fillStyle = '#fdfcfb';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardW, cardH, pRad);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(1.2, sc(1.5));
    ctx.stroke();

    // Recessed photo well
    const photoX = pad * 1.75;
    const photoY = pad * 1.75;
    const photoW = newW - pad * 3.5;
    const photoH = newH - pad * 2.5 - labelH;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.55);
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.strokeRect(photoX, photoY, photoW, photoH);

    // Inner photo shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.fillRect(photoX, photoY, photoW, sc(3));
    ctx.fillRect(photoX, photoY, sc(2.5), photoH);

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = Math.floor(photoY + (photoH - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const inkPref = ensureReadableInkHex(textColor, '#fdfcfb', ensureReadableInkHex(frameColor, '#fdfcfb'));
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = inkPref;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, photoY + photoH + (cardY1 + cardH - (photoY + photoH)) / 2);
    }
    return out;
  }

  // 19. price_tag
  if (textStyle === 'price_tag') {
    const stringH = sc(28);
    const taperH = sc(60);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 1.8 : pad * 1.5;
    const newH = stringH + qrH + pad * 3.5 + taperH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const yPeak = pad + stringH;
    const yTop = yPeak + taperH;
    const yBottom = newH - pad;
    const taperOffset = Math.max(sc(34), Math.round((newW - pad * 2) * 0.16));
    const bt = borderThickness > 0 ? Math.max(sc(4), Math.round(borderThickness * 0.7)) : 0;

    // Hanging twine cord loop above eyelet
    const hx = Math.floor(newW / 2);
    const hy = yPeak + sc(24);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(2, sc(2.8));
    ctx.beginPath();
    ctx.moveTo(hx - sc(10), sc(6));
    ctx.quadraticCurveTo(hx, hy - sc(4), hx + sc(10), sc(6));
    ctx.stroke();

    const traceTag = (ins: number) => {
      const shOff = Math.round(ins * 0.5);
      ctx.beginPath();
      ctx.moveTo(pad + ins, yTop + shOff);
      ctx.lineTo(hx - taperOffset + shOff, yPeak + ins);
      ctx.lineTo(hx + taperOffset - shOff, yPeak + ins);
      ctx.lineTo(newW - pad - ins, yTop + shOff);
      ctx.lineTo(newW - pad - ins, yBottom - ins);
      ctx.lineTo(pad + ins, yBottom - ins);
      ctx.closePath();
    };

    if (bt > 0) {
      ctx.fillStyle = frameColor;
      traceTag(0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      traceTag(bt);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      traceTag(0);
      ctx.fill();
    }

    // Subtle inner stitched accent line
    ctx.save();
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.25);
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.setLineDash([sc(6), sc(4)]);
    traceTag(bt + sc(6));
    ctx.stroke();
    ctx.restore();

    // Punched grommet hole
    const hr = Math.max(sc(5), sc(8.5));
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(3.5));
    ctx.beginPath(); ctx.arc(hx, hy, hr + sc(1.5), 0, Math.PI * 2); ctx.stroke();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = yTop + Math.floor((yBottom - bt - labelH - yTop - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = yBottom - bt - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(pad + bt, lblY1, newW - (pad + bt) * 2, labelH, [0, 0, sc(4), sc(4)]);
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    }

    return out;
  }

  // 20. ribbon_banner
  if (textStyle === 'ribbon_banner') {
    const newW = qrW + pad * 4;
    const maxRibbonW = newW - pad * 3;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxRibbonW - sc(20), textSize, fontName);
    const ribbonH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + ribbonH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad - Math.floor(ribbonH / 2);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, cornerRadius);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        cardX1 + borderThickness / 2,
        cardY1 + borderThickness / 2,
        cardX2 - cardX1 - borderThickness,
        cardY2 - cardY1 - borderThickness,
        cornerRadius
      );
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, pad * 2, cardY1 + pad);

    const rx1 = pad;
    const rx2 = newW - pad;
    const ry1 = cardY2 - Math.floor(ribbonH / 2) - sc(10);
    const ry2 = cardY2 + Math.floor(ribbonH / 2) - sc(10);
    const vOffset = sc(20);

    const shadowColor = shadeHex(frameColor, -40);
    ctx.fillStyle = shadowColor;

    // Left tail
    ctx.beginPath();
    ctx.moveTo(rx1 + sc(20), ry1 + sc(10));
    ctx.lineTo(rx1 + sc(20), ry2 + sc(10));
    ctx.lineTo(0, ry2 + sc(10));
    ctx.lineTo(vOffset, Math.floor((ry1 + ry2) / 2) + sc(10));
    ctx.lineTo(0, ry1 + sc(10));
    ctx.closePath();
    ctx.fill();

    // Right tail
    ctx.beginPath();
    ctx.moveTo(rx2 - sc(20), ry1 + sc(10));
    ctx.lineTo(rx2 - sc(20), ry2 + sc(10));
    ctx.lineTo(newW, ry2 + sc(10));
    ctx.lineTo(newW - vOffset, Math.floor((ry1 + ry2) / 2) + sc(10));
    ctx.lineTo(newW, ry1 + sc(10));
    ctx.closePath();
    ctx.fill();

    // Ribbon folds
    ctx.beginPath();
    ctx.moveTo(rx1 + sc(20), ry2);
    ctx.lineTo(rx1 + sc(20), ry2 + sc(10));
    ctx.lineTo(rx1 + sc(40), ry2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rx2 - sc(20), ry2);
    ctx.lineTo(rx2 - sc(20), ry2 + sc(10));
    ctx.lineTo(rx2 - sc(40), ry2);
    ctx.closePath();
    ctx.fill();

    // Main ribbon banner
    ctx.fillStyle = frameColor;
    ctx.fillRect(rx1 + sc(20), ry1, rx2 - rx1 - sc(40), ry2 - ry1);

    if (borderThickness > 0) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, Math.floor(borderThickness / 4));
      ctx.strokeRect(rx1 + sc(20), ry1, rx2 - rx1 - sc(40), ry2 - ry1);
    }

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, (ry1 + ry2) / 2);
    return out;
  }

  // 21. shipping_label
  if (textStyle === 'shipping_label') {
    const hdrH = sc(34);
    const barcodeH = sc(32);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.7) : pad;
    const newH = hdrH + qrH + pad * 3.5 + barcodeH + labelH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardW = newW - pad * 2;
    const cardH = newH - pad * 2;
    const bw = Math.max(sc(3), Math.round(borderThickness * 0.55));
    const rad = Math.min(sc(10), cornerRadius);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardW, cardH, rad);
    ctx.fill();

    // Top thermal shipping header bar with parcel icon + route rules
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.14);
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardW, hdrH, [rad, rad, 0, 0]);
    ctx.fill();

    const pBoxX = cardX1 + sc(16);
    const pBoxY = cardY1 + Math.floor((hdrH - sc(18)) / 2);
    ctx.fillStyle = frameColor;
    ctx.fillRect(pBoxX, pBoxY, sc(18), sc(18));
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, sc(1.6));
    ctx.beginPath();
    ctx.moveTo(pBoxX, pBoxY + sc(6));
    ctx.lineTo(pBoxX + sc(18), pBoxY + sc(6));
    ctx.moveTo(pBoxX + sc(9), pBoxY);
    ctx.lineTo(pBoxX + sc(9), pBoxY + sc(6));
    ctx.stroke();

    // Routing skeleton lines
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.45);
    ctx.beginPath();
    ctx.roundRect(pBoxX + sc(28), pBoxY + sc(3), Math.min(cardW * 0.38, sc(96)), sc(4), sc(2));
    ctx.roundRect(pBoxX + sc(28), pBoxY + sc(11), Math.min(cardW * 0.24, sc(58)), sc(4), sc(2));
    ctx.fill();

    // Horizontal divider below header
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.beginPath();
    ctx.moveTo(cardX1, cardY1 + hdrH);
    ctx.lineTo(cardX1 + cardW, cardY1 + hdrH);
    ctx.stroke();

    // QR Code centered cleanly
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + hdrH + Math.round(pad * 0.85);
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Decorative barcode cleanly ABOVE the solid CTA footer bar
    const barY1 = qrY + qrH + Math.round(pad * 0.6);
    const barY2 = barY1 + barcodeH;
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.35);
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.beginPath();
    ctx.moveTo(cardX1 + sc(12), barY1 - sc(6));
    ctx.lineTo(cardX1 + cardW - sc(12), barY1 - sc(6));
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    let bx = cardX1 + pad;
    let barIdx = 0;
    while (bx < cardX1 + cardW - pad) {
      const bThick = Math.max(1, sc(((barIdx * 7 + 3) % 4) + 1.5));
      if (bx + bThick > cardX1 + cardW - pad) break;
      ctx.fillRect(bx, barY1, bThick, barcodeH);
      bx += bThick + Math.max(2, sc(((barIdx * 5) % 3) + 2.5));
      barIdx++;
    }

    // Solid bottom footer bar holding text with zero overlap
    if (text) {
      const lblY = barY2 + sc(10);
      const lblHReal = cardY1 + cardH - lblY;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cardX1, lblY, cardW, lblHReal, [0, 0, rad, rad]);
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY + lblHReal / 2);
    }

    // Outer label border stroke
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.roundRect(cardX1 + bw / 2, cardY1 + bw / 2, cardW - bw, cardH - bw, rad);
    ctx.stroke();

    return out;
  }

  // 22. thought_cloud
  if (textStyle === 'thought_cloud') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW - sc(10), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.5) : 0;
    const bt = Math.max(sc(4), borderThickness > 0 ? Math.round(borderThickness * 0.65) : sc(6));
    const bodyW = qrW + pad * 2;
    const bodyH = qrH + pad * 1.5 + (text ? labelH + sc(10) : 0);
    const maxPuffR = Math.max(sc(46), bodyW * 0.25, bodyH * 0.23);
    const puffPad = Math.ceil(maxPuffR + bt + sc(14));
    const botTrailPad = Math.max(puffPad, sc(76));
    const newW = bodyW + puffPad * 2;
    const newH = puffPad + bodyH + botTrailPad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = newW / 2;
    const cloudTop = puffPad;
    const cloudBot = puffPad + bodyH;
    const cloudLeft = puffPad;
    const cloudRight = newW - puffPad;

    // Fluffy cloud puff coordinates wrapping smoothly around the inner card
    const puffs: Array<[number, number, number]> = [
      [cx, cloudTop - sc(4), Math.max(sc(46), bodyW * 0.25)],
      [cloudLeft + bodyW * 0.20, cloudTop + sc(4), Math.max(sc(40), bodyW * 0.22)],
      [cloudRight - bodyW * 0.20, cloudTop + sc(4), Math.max(sc(40), bodyW * 0.22)],
      [cloudLeft - sc(4), cloudTop + bodyH * 0.22, Math.max(sc(38), bodyH * 0.22)],
      [cloudRight + sc(4), cloudTop + bodyH * 0.22, Math.max(sc(38), bodyH * 0.22)],
      [cloudLeft - sc(8), cloudTop + bodyH * 0.48, Math.max(sc(40), bodyH * 0.23)],
      [cloudRight + sc(8), cloudTop + bodyH * 0.48, Math.max(sc(40), bodyH * 0.23)],
      [cloudLeft - sc(4), cloudTop + bodyH * 0.74, Math.max(sc(38), bodyH * 0.22)],
      [cloudRight + sc(4), cloudTop + bodyH * 0.74, Math.max(sc(38), bodyH * 0.22)],
      [cloudLeft + bodyW * 0.22, cloudBot - sc(4), Math.max(sc(38), bodyW * 0.21)],
      [cloudRight - bodyW * 0.22, cloudBot - sc(4), Math.max(sc(38), bodyW * 0.21)],
      [cx, cloudBot + sc(2), Math.max(sc(42), bodyW * 0.23)],
    ];

    // Pass 1: Outer colored cloud silhouette
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cloudLeft - sc(10), cloudTop, bodyW + sc(20), bodyH, sc(24));
    ctx.fill();
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pass 2: Inner white cloud silhouette (merges seamlessly!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cloudLeft - sc(10) + bt, cloudTop + bt, bodyW + sc(20) - bt * 2, bodyH - bt * 2, Math.max(0, sc(24) - bt));
    ctx.fill();
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2, pr - bt), 0, Math.PI * 2);
      ctx.fill();
    }

    // 3 graduated trailing thought bubbles at bottom-left
    const trailBubbles: Array<[number, number, number]> = [
      [cloudLeft + bodyW * 0.22, cloudBot + sc(24), sc(12)],
      [cloudLeft + bodyW * 0.13, cloudBot + sc(46), sc(8)],
      [cloudLeft + bodyW * 0.06, cloudBot + sc(62), sc(5)],
    ];
    for (const [bx, by, br] of trailBubbles) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = Math.max(2, Math.round(bt * 0.6));
      ctx.stroke();
    }

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cloudTop + Math.round(pad * 0.65);
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const lblW = Math.min(bodyW - sc(8), Math.max(tw + pad * 2, sc(120)));
      const lblX = Math.floor((newW - lblW) / 2);
      const lblY = qrY + qrH + sc(10);
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(lblX, lblY, lblW, labelH, labelH / 2);
      ctx.fill();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY + labelH / 2);
    }
    return out;
  }

  // 23. padlock
  if (textStyle === 'padlock') {
    const shackleR = Math.floor(qrW * 0.42) + pad;
    const shackleThick = Math.max(sc(16), sc(24));
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.6) : pad;
    const newW = qrW + pad * 4;
    const shackleTop = pad;
    const bodyY1 = shackleTop + shackleR + sc(18);
    const bodyH = qrH + pad * 2.5 + labelH;
    const newH = bodyY1 + bodyH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const archCy = shackleTop + shackleR;

    // Brushed steel U-shackle with outer shadow + inner specular highlight
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = shackleThick;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(cx, archCy, shackleR - shackleThick / 2, Math.PI, 0);
    ctx.lineTo(cx + shackleR - shackleThick / 2, bodyY1 + sc(6));
    ctx.moveTo(cx - shackleR + shackleThick / 2, archCy);
    ctx.lineTo(cx - shackleR + shackleThick / 2, bodyY1 + sc(6));
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(2, Math.round(shackleThick * 0.42));
    ctx.beginPath();
    ctx.arc(cx, archCy, shackleR - shackleThick / 2, Math.PI, 0);
    ctx.lineTo(cx + shackleR - shackleThick / 2, bodyY1 + sc(4));
    ctx.moveTo(cx - shackleR + shackleThick / 2, archCy);
    ctx.lineTo(cx - shackleR + shackleThick / 2, bodyY1 + sc(4));
    ctx.stroke();

    // Metallic shackle collar rings at lock body entry
    const colW = shackleThick + sc(8);
    const colH = sc(8);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(cx - shackleR - sc(4), bodyY1 - colH + sc(2), colW, colH, sc(3));
    ctx.roundRect(cx + shackleR - shackleThick - sc(4), bodyY1 - colH + sc(2), colW, colH, sc(3));
    ctx.fill();

    // Solid rounded padlock body + top specular bevel
    const bodyX = pad;
    const bodyW = newW - pad * 2;
    const bRad = Math.max(sc(18), cornerRadius);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(bodyX, bodyY1, bodyW, bodyH, bRad);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.beginPath();
    ctx.roundRect(bodyX + sc(2), bodyY1 + sc(2), bodyW - sc(4), bodyH - sc(4), Math.max(0, bRad - sc(2)));
    ctx.stroke();

    // White QR plate inset
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = bodyY1 + Math.round(pad * 1.1);
    const platePad = sc(6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - platePad, qrY - platePad, qrW + platePad * 2, qrH + platePad * 2, sc(8));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const plateY = qrY + qrH + sc(12);
      const plateH = bodyY1 + bodyH - sc(10) - plateY;
      ctx.fillStyle = shadeHex(frameColor, -28);
      ctx.beginPath();
      ctx.roundRect(qrX - platePad, plateY, qrW + platePad * 2, plateH, Math.min(sc(8), plateH / 2));
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, shadeHex(frameColor, -28));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, plateY + plateH / 2);
    }
    return out;
  }

  // 24. rsvp_envelope
  if (textStyle === 'rsvp_envelope') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.6) : pad;
    const pocketBodyH = sc(62) + labelH;
    const cardOverlap = sc(24);
    const cardH = qrH + pad * 2 + cardOverlap;
    const newH = pad + cardH + pocketBodyH - cardOverlap + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const envX1 = pad;
    const envX2 = newW - pad;
    const envW = envX2 - envX1;
    const envY1 = pad + qrH + pad * 1.6;
    const envY2 = newH - pad;
    const envH = envY2 - envY1;

    // Back envelope interior wall
    ctx.fillStyle = shadeHex(frameColor, -34);
    ctx.beginPath();
    ctx.roundRect(envX1, envY1 - sc(10), envW, envH + sc(10), sc(10));
    ctx.fill();

    // Luxury cream invitation card emerging from pocket
    const cardX1 = pad * 1.75;
    const cardW = newW - pad * 3.5;
    const cardY1 = pad;
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardW, cardH, sc(10));
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(2.5));
    ctx.stroke();

    ctx.drawImage(baseCanvas, Math.floor((newW - qrW) / 2), cardY1 + pad);

    // Front envelope pocket with crisp diagonal side & bottom folds
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(envX1, envY1, envW, envH, [0, 0, sc(12), sc(12)]);
    ctx.clip();

    ctx.fillStyle = frameColor;
    ctx.fillRect(envX1, envY1, envW, envH);

    // Shaded side flaps
    const apexY = envY1 + sc(42);
    ctx.fillStyle = shadeHex(frameColor, -14);
    ctx.beginPath();
    ctx.moveTo(envX1, envY1); ctx.lineTo(newW / 2, apexY); ctx.lineTo(envX1, envY2); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(envX2, envY1); ctx.lineTo(newW / 2, apexY); ctx.lineTo(envX2, envY2); ctx.closePath(); ctx.fill();

    // Shaded bottom flap
    ctx.fillStyle = shadeHex(frameColor, -26);
    ctx.beginPath();
    ctx.moveTo(envX1, envY2); ctx.lineTo(newW / 2, apexY - sc(6)); ctx.lineTo(envX2, envY2); ctx.closePath(); ctx.fill();

    // Crisp fold crease highlights
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = Math.max(1, sc(1.6));
    ctx.beginPath();
    ctx.moveTo(envX1, envY1); ctx.lineTo(newW / 2, apexY); ctx.lineTo(envX2, envY1);
    ctx.moveTo(envX1, envY2); ctx.lineTo(newW / 2, apexY - sc(6)); ctx.lineTo(envX2, envY2);
    ctx.stroke();

    // Clean dedicated bottom label band (zero overlap with wax seal or diagonal creases!)
    if (text) {
      const lblY = envY2 - labelH;
      ctx.fillStyle = frameColor;
      ctx.fillRect(envX1, lblY, envW, labelH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(envX1, lblY, envW, Math.max(1, sc(1.5)));

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY + labelH / 2);
    }
    ctx.restore();

    // Sculpted scalloped wax seal sitting cleanly above the label band
    const waxX = Math.floor(newW / 2);
    const waxY = envY1 + sc(26);
    const waxR = sc(16);
    ctx.fillStyle = '#b91c1c';
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      ctx.beginPath();
      ctx.arc(waxX + waxR * 0.72 * Math.cos(a), waxY + waxR * 0.72 * Math.sin(a), waxR * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(waxX, waxY, waxR * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.beginPath(); ctx.arc(waxX, waxY, waxR * 0.52, 0, Math.PI * 2); ctx.stroke();

    return out;
  }


  return null;
}
