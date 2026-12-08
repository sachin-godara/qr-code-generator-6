import { createCanvas, type AnyCanvas } from '../canvasFactory';
import { SILHOUETTE_SPECS } from '../silhouetteData';
import { fitFontSize, getCanvasFont, hexToRgb, hexToRgbaStr, shadeHex } from './colorAndFontUtils';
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
    const tailH = 24;
    const headerH = 45;
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + tailH + labelH + headerH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bx1 = pad;
    const by1 = pad;
    const bx2 = newW - pad;
    const by2 = newH - pad - tailH;
    const bt = borderThickness > 0 ? borderThickness : 8;

    // Balloon body & tail
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(bx1, by1, bx2 - bx1, by2 - by1, cornerRadius);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(bx2 - 50, by2 - 2);
    ctx.lineTo(bx2 - 20, newH - pad);
    ctx.lineTo(bx2 - 20, by2 - 2);
    ctx.closePath();
    ctx.fill();

    // Inner white body & tail
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(bx1 + bt, by1 + bt, bx2 - bx1 - bt * 2, by2 - by1 - bt * 2, Math.max(0, cornerRadius - bt));
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(bx2 - 50 + bt, by2 - bt);
    ctx.lineTo(bx2 - 20 - bt, newH - pad - bt * 2);
    ctx.lineTo(bx2 - 20 - bt, by2 - bt);
    ctx.closePath();
    ctx.fill();

    // 3. Draw colored Chat Header at top
    const hdrY1 = by1 + bt;
    const hdrY2 = hdrY1 + headerH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(bx1 + bt, hdrY1, bx2 - bx1 - bt * 2, headerH, [Math.max(0, cornerRadius - bt), Math.max(0, cornerRadius - bt), 0, 0]);
    ctx.fill();

    // 4. Support Icon (small white bubble) in header
    const iconCx = bx1 + bt + 25;
    const iconCy = hdrY1 + Math.floor(headerH / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(iconCx, iconCy, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(iconCx - 6, iconCy + 6);
    ctx.lineTo(iconCx - 10, iconCy + 10);
    ctx.lineTo(iconCx - 2, iconCy + 8);
    ctx.closePath();
    ctx.fill();

    // 5. "Support Online" text in header
    ctx.font = getCanvasFont(fontName, 14);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Support Online', iconCx + 18, iconCy);

    // 6. Green Status Dot in header
    const dotCx = bx2 - bt - 20;
    const dotCy = hdrY1 + Math.floor(headerH / 2);
    ctx.fillStyle = '#2ecc71';
    ctx.beginPath();
    ctx.arc(dotCx, dotCy, 5, 0, Math.PI * 2);
    ctx.fill();

    // Paste QR
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = hdrY2 + Math.floor((by2 - hdrY2 - labelH - qrH) / 2) + 10;
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Chat bubble label pill at bottom
    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const lblW = Math.max(tw + pad * 2, 130);
      const lblX1 = Math.floor((newW - lblW) / 2);
      const lblY1 = by2 - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(lblX1, lblY1 - Math.floor(bt / 2), lblW, labelH - Math.floor(bt / 2), 12);
      ctx.fill();

      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY1 + Math.floor(labelH / 2) - Math.floor(bt / 4));
    }
    return out;
  }

  // 8. browser_window
  if (textStyle === 'browser_window') {
    const headerH = sc(55);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + headerH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;
    const bRad = sc(15);

    if (borderThickness > 0) {
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, bRad);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(
        cardX1 + borderThickness,
        cardY1 + borderThickness,
        cardX2 - cardX1 - borderThickness * 2,
        cardY2 - cardY1 - borderThickness * 2,
        Math.max(0, bRad - borderThickness)
      );
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, bRad);
      ctx.fill();
    }

    // Browser Header
    const headerY1 = cardY1 + borderThickness;
    const headerY2 = headerY1 + headerH;
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(cardX1 + borderThickness, headerY1, cardX2 - cardX1 - borderThickness * 2, headerH);

    // macOS window dots
    const cy = headerY1 + Math.floor(headerH / 2);
    const dots = ['#FF5F56', '#FFBD2E', '#27C93F'];
    dots.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(cardX1 + borderThickness + sc(20) + i * sc(16), cy, Math.max(1, sc(5)), 0, Math.PI * 2);
      ctx.fill();
    });

    // Address bar
    const addrX1 = cardX1 + borderThickness + sc(70);
    const addrX2 = cardX2 - borderThickness - sc(20);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = Math.max(1, sc(1));
    ctx.beginPath();
    ctx.roundRect(addrX1, cy - sc(10), addrX2 - addrX1, sc(20), sc(6));
    ctx.fill();
    ctx.stroke();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = headerY2 + Math.floor((cardY2 - borderThickness - headerY2 - labelH - qrH) / 2) + sc(10);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblY1 = cardY2 - borderThickness - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cardX1 + borderThickness, lblY1, cardX2 - cardX1 - borderThickness * 2, labelH, sc(10));
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    return out;
  }

  // 9. award_badge
  if (textStyle === 'award_badge') {
    const ribbonH = sc(90);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const circleD = qrH + labelH + pad * 2 + sc(20);
    const r = Math.floor(circleD / 2);
    const newW = circleD + pad * 4;
    const newH = circleD + pad * 4 + ribbonH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const ryTop = newH - ribbonH - sc(40);
    const shadowColor = shadeHex(frameColor, -40);
    ctx.fillStyle = shadowColor;

    // Left ribbon tail
    ctx.beginPath();
    ctx.moveTo(Math.floor(newW / 2) - sc(40), ryTop);
    ctx.lineTo(Math.floor(newW / 2) - sc(80), newH - pad);
    ctx.lineTo(Math.floor(newW / 2) - sc(55), newH - pad - sc(15));
    ctx.lineTo(Math.floor(newW / 2) - sc(25), newH - pad);
    ctx.lineTo(Math.floor(newW / 2) - sc(10), ryTop);
    ctx.closePath();
    ctx.fill();

    // Right ribbon tail
    ctx.beginPath();
    ctx.moveTo(Math.floor(newW / 2) + sc(10), ryTop);
    ctx.lineTo(Math.floor(newW / 2) + sc(25), newH - pad);
    ctx.lineTo(Math.floor(newW / 2) + sc(55), newH - pad - sc(15));
    ctx.lineTo(Math.floor(newW / 2) + sc(80), newH - pad);
    ctx.lineTo(Math.floor(newW / 2) + sc(40), ryTop);
    ctx.closePath();
    ctx.fill();

    const cx = Math.floor(newW / 2);
    const cy = pad * 2 + r;

    // Medallion outer circle
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner white circle
    const innerR = borderThickness > 0 ? Math.max(1, r - borderThickness) : r;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cy - r + borderThickness + pad + sc(10);
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = qrY + qrH + sc(15);
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const lblW = Math.max(tw + pad * 2, sc(120));
      const lblX1 = Math.floor((newW - lblW) / 2);

      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(lblX1, lblY1, lblW, labelH, sc(10));
      ctx.fill();

      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    }

    ctx.restore();
    return out;
  }

  // 10. app_store_badge
  if (textStyle === 'app_store_badge') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(40), textSize, fontName);
    const labelH = fontSize + pad * 2 + sc(20);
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

    ctx.fillStyle = '#141414';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, cornerRadius);
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + sc(15);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const btnX1 = cardX1 + pad;
    const btnX2 = cardX2 - pad;
    const btnY1 = qrY + qrH + sc(15);
    const btnY2 = cardY2 - sc(15);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, sc(3));
    ctx.beginPath();
    ctx.roundRect(btnX1, btnY1, btnX2 - btnX1, btnY2 - btnY1, sc(10));
    ctx.stroke();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, (btnX1 + btnX2) / 2, (btnY1 + btnY2) / 2);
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
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + labelH;
    const yDiv = newH - labelH - Math.floor(pad * 1.5);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;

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

    // Cutout notches on left and right
    const cutR = Math.max(2, sc(16));
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(cardX1, yDiv, cutR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cardX2, yDiv, cutR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath(); ctx.arc(cardX1, yDiv, cutR, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cardX2, yDiv, cutR, Math.PI / 2, (3 * Math.PI) / 2); ctx.stroke();
    }

    // Dotted division line
    ctx.fillStyle = frameColor;
    const dotSpacing = Math.max(4, sc(15));
    const dotR = Math.max(1, sc(3));
    for (let x = cardX1 + cutR + sc(4); x < cardX2 - cutR - sc(4); x += dotSpacing) {
      ctx.beginPath(); ctx.arc(x, yDiv, dotR, 0, Math.PI * 2); ctx.fill();
    }

    ctx.drawImage(baseCanvas, pad * 2, cardY1 + pad);

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = frameColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, yDiv + labelH / 2 + sc(10));
    return out;
  }

  // 18. polaroid_photo
  if (textStyle === 'polaroid_photo') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 3;
    const newH = qrH + pad * 5 + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;
    const pRad = sc(12);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, pRad);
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
        pRad
      );
      ctx.stroke();
    }

    // Photo area
    const photoX1 = pad * 2;
    const photoY1 = pad * 2;
    const photoX2 = newW - pad * 2;
    const photoY2 = newH - pad * 2 - labelH;

    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(photoX1, photoY1, photoX2 - photoX1, photoY2 - photoY1);

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = Math.max(1, Math.floor(borderThickness / 3));
      ctx.strokeRect(photoX1, photoY1, photoX2 - photoX1, photoY2 - photoY1);
    }

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = photoY1 + Math.floor((photoY2 - photoY1 - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = frameColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, photoY2 + labelH / 2);
    return out;
  }

  // 19. price_tag
  if (textStyle === 'price_tag') {
    const taperH = sc(65);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + taperH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const yTop = pad + taperH;
    const yBottom = newH - pad;
    const taperOffset = sc(40);

    if (borderThickness > 0) {
      // Outer polygon in frameColor
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.moveTo(pad, yTop);
      ctx.lineTo(Math.floor(newW / 2) - taperOffset, pad);
      ctx.lineTo(Math.floor(newW / 2) + taperOffset, pad);
      ctx.lineTo(newW - pad, yTop);
      ctx.lineTo(newW - pad, yBottom);
      ctx.lineTo(pad, yBottom);
      ctx.closePath();
      ctx.fill();

      // Inner white polygon
      const bt = borderThickness;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(pad + bt, yTop + Math.floor(bt / 2));
      ctx.lineTo(Math.floor(newW / 2) - taperOffset + Math.floor(bt / 2), pad + bt);
      ctx.lineTo(Math.floor(newW / 2) + taperOffset - Math.floor(bt / 2), pad + bt);
      ctx.lineTo(newW - pad - bt, yTop + Math.floor(bt / 2));
      ctx.lineTo(newW - pad - bt, yBottom - bt);
      ctx.lineTo(pad + bt, yBottom - bt);
      ctx.closePath();
      ctx.fill();
    } else {
      // Solid white tag body when borderThickness === 0
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(pad, yTop);
      ctx.lineTo(Math.floor(newW / 2) - taperOffset, pad);
      ctx.lineTo(Math.floor(newW / 2) + taperOffset, pad);
      ctx.lineTo(newW - pad, yTop);
      ctx.lineTo(newW - pad, yBottom);
      ctx.lineTo(pad, yBottom);
      ctx.closePath();
      ctx.fill();
    }

    // Tag hole
    const hx = Math.floor(newW / 2);
    const hy = pad + sc(24);
    const hr = Math.max(2, sc(8));
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = Math.max(1, sc(3));
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.stroke();
    }

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = yTop + Math.floor((yBottom - yTop - labelH - qrH) / 2) + sc(10);
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = yBottom - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(
        pad + borderThickness,
        lblY1 - Math.floor(borderThickness / 2),
        newW - (pad + borderThickness) * 2,
        labelH - Math.floor(borderThickness / 2),
        sc(10)
      );
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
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
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const thLbl = fontSize;
    const labelH = thLbl + pad * 2 + sc(40);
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

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1);

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(1, borderThickness);
    ctx.strokeRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1);

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + pad;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const barY1 = qrY + qrH + sc(15);
    const barY2 = cardY2 - pad - thLbl - sc(15);
    if (barY2 > barY1) {
      ctx.fillStyle = '#000000';
      let bx = cardX1 + pad;
      while (bx < cardX2 - pad) {
        const bw = Math.max(1, sc((bx % 5) + 2));
        if (bx + bw > cardX2 - pad) break;
        ctx.fillRect(bx, barY1, bw, barY2 - barY1);
        bx += bw + Math.max(1, sc(4));
      }
    }

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, cardY2 - pad - thLbl / 2);
    return out;
  }

  // 22. thought_cloud
  if (textStyle === 'thought_cloud') {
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

    const bt = borderThickness > 0 ? borderThickness : Math.max(1, sc(6));
    const cardY2Outer = newH - pad;

    // Three trailing thought cloud circles at bottom left
    const c1Cx = pad + sc(40); const c1Cy = cardY2Outer - sc(25);
    const c2Cx = pad + sc(20); const c2Cy = cardY2Outer - sc(5);
    const c3Cx = pad + sc(5);  const c3Cy = cardY2Outer + sc(8);

    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.arc(c1Cx, c1Cy, Math.max(1, sc(15)), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c2Cx, c2Cy, Math.max(1, sc(10)), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c3Cx, c3Cy, Math.max(1, sc(6)), 0, Math.PI * 2); ctx.fill();

    const bt1 = Math.min(bt, sc(12));
    const bt2 = Math.min(bt, sc(8));
    const bt3 = Math.min(bt, sc(4));

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(c1Cx, c1Cy, Math.max(1, sc(15) - bt1), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c2Cx, c2Cy, Math.max(1, sc(10) - bt2), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c3Cx, c3Cy, Math.max(1, sc(6) - bt3), 0, Math.PI * 2); ctx.fill();

    // Main puffy cloud silhouette
    const cardX1 = pad * 2;
    const cardY1 = pad + sc(40);
    const cardX2 = newW - pad * 2;
    const cardY2 = newH - pad;

    ctx.fillStyle = frameColor;
    // Left puff
    ctx.beginPath(); ctx.ellipse(cardX1, cardY1 + sc(50), sc(50), sc(50), 0, 0, Math.PI * 2); ctx.fill();
    // Right puff
    ctx.beginPath(); ctx.ellipse(cardX2, cardY1 + sc(50), sc(50), sc(50), 0, 0, Math.PI * 2); ctx.fill();
    // Top tall puff
    ctx.beginPath(); ctx.ellipse(newW / 2, cardY1 + sc(30), sc(65), sc(65), 0, 0, Math.PI * 2); ctx.fill();
    // Base card
    ctx.beginPath(); ctx.roundRect(cardX1, cardY1 + sc(25), cardX2 - cardX1, cardY2 - cardY1 - sc(25), sc(15)); ctx.fill();

    // Inner white cloud to merge puffs
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(cardX1, cardY1 + sc(50), Math.max(1, sc(50) - bt), Math.max(1, sc(50) - bt), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cardX2, cardY1 + sc(50), Math.max(1, sc(50) - bt), Math.max(1, sc(50) - bt), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW / 2, cardY1 + sc(30), Math.max(1, sc(65) - bt), Math.max(1, sc(65) - bt), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(cardX1 + bt, cardY1 + sc(25) + bt, cardX2 - cardX1 - bt * 2, cardY2 - cardY1 - sc(25) - bt * 2, Math.max(0, sc(15) - bt)); ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + sc(25) + Math.floor((cardY2 - cardY1 - sc(25) - labelH - qrH) / 2) + sc(10);
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = cardY2 - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cardX1 + bt, lblY1 - Math.floor(bt / 2), cardX2 - cardX1 - bt * 2, labelH, Math.max(0, sc(15) - bt));
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    }

    return out;
  }

  // 23. padlock
  if (textStyle === 'padlock') {
    const shackleR = Math.floor(qrW / 2) + pad;
    const shackleThick = Math.max(4, sc(30));
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4 + shackleR + sc(60);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const silver = 'rgb(180, 180, 190)';
    const cx = Math.floor(newW / 2);
    const cy = shackleR + sc(20);

    // Shackle arch
    ctx.fillStyle = silver;
    ctx.beginPath();
    ctx.arc(cx, cy, shackleR, Math.PI, 0);
    ctx.arc(cx, cy, shackleR - shackleThick, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();

    // Shackle straight legs
    ctx.fillRect(cx - shackleR, cy, shackleThick, sc(40));
    ctx.fillRect(cx + shackleR - shackleThick, cy, shackleThick, sc(40));

    const bodyY1 = cy + sc(30);
    const bodyY2 = newH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pad, bodyY1, newW - pad * 2, bodyY2 - bodyY1, sc(20));
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = bodyY1 + pad;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, newW - pad * 4, textSize, fontName);
    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, bodyY2 - pad - fontSize / 2);
    return out;
  }

  // 24. rsvp_envelope
  if (textStyle === 'rsvp_envelope') {
    const envelopeH = sc(100);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + envelopeH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Peeking card
    const cardX1 = pad * 2;
    const cardY1 = pad;
    const cardX2 = newW - pad * 2;
    const cardY2 = pad + qrH + sc(40);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, sc(10));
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
        sc(10)
      );
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, pad * 2, pad + sc(20));

    // Envelope pocket
    const envX1 = pad;
    const envY1 = cardY2 - sc(20);
    const envX2 = newW - pad;
    const envY2 = newH - pad;

    ctx.fillStyle = frameColor;
    ctx.fillRect(envX1, envY1, envX2 - envX1, envY2 - envY1);

    // White triangular flap lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.beginPath();
    ctx.moveTo(envX1, envY1);
    ctx.lineTo(newW / 2, envY1 + sc(45));
    ctx.lineTo(envX1, envY2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(envX2, envY1);
    ctx.lineTo(newW / 2, envY1 + sc(45));
    ctx.lineTo(envX2, envY2);
    ctx.stroke();

    // Wax seal
    const waxX = Math.floor(newW / 2);
    const waxY = envY1 + sc(40);
    ctx.fillStyle = '#d35400';
    ctx.beginPath(); ctx.arc(waxX, waxY, sc(18), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(waxX, waxY, sc(10), 0, (3 * Math.PI) / 2); ctx.stroke();

    const lblY1 = envY2 - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(envX1 + borderThickness, lblY1, envX2 - envX1 - borderThickness * 2, labelH, sc(10));
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    return out;
  }


  return null;
}
