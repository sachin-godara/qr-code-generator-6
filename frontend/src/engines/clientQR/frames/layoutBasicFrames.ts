import { createCanvas, type AnyCanvas } from '../canvasFactory';
import type { CanvasQRConfig } from '../types';
import { hexToRgb, hexToRgbaStr, shadeHex } from './colorAndFontUtils';
import type { LayoutFrameParams } from './layoutTypes';

export function applyBasicLayoutFrame(params: LayoutFrameParams): AnyCanvas | null {
  const { qrCanvas, config, qrW, qrH, style, frameColor, pad, borderThickness, cornerRadius, sf, sc } = params;

  if (style === 'border') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        borderThickness / 2,
        borderThickness / 2,
        newW - borderThickness,
        newH - borderThickness,
        cornerRadius
      );
      ctx.stroke();
    }

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 2. double_border
  if (style === 'double_border') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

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
      newH - borderThickness * 2,
      Math.max(0, cornerRadius - borderThickness)
    );
    ctx.fill();

    const innerLineOffset = borderThickness * 2;
    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = Math.max(1, Math.floor(borderThickness / 3));
      ctx.beginPath();
      ctx.roundRect(
        innerLineOffset,
        innerLineOffset,
        newW - innerLineOffset * 2,
        newH - innerLineOffset * 2,
        Math.max(0, cornerRadius - innerLineOffset)
      );
      ctx.stroke();
    }

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 3. circle
  if (style === 'circle') {
    const diag = Math.floor(Math.hypot(qrW, qrH));
    const newW = diag + pad * 2;
    const newH = diag + pad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(newW / 2, newH / 2, (newW - pad * 2) / 2, 0, Math.PI * 2);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = Math.max(1, borderThickness);
      ctx.beginPath();
      ctx.arc(newW / 2, newH / 2, Math.max(1, (newW - pad * 2 - borderThickness) / 2), 0, Math.PI * 2);
      ctx.stroke();
    }

    const offset = Math.floor((newW - qrW) / 2);
    ctx.drawImage(qrCanvas, offset, offset);
    return out;
  }

  // 4. circle_sunburst
  if (style === 'circle_sunburst') {
    const diag = Math.floor(Math.hypot(qrW, qrH));
    const newW = diag + pad * 4;
    const newH = diag + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = Math.floor(newW / 2);
    const cy = Math.floor(newH / 2);
    const rOrbit = Math.floor((newW - pad * 4) / 2);

    // White circle background
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, rOrbit, 0, Math.PI * 2);
    ctx.fill();

    // Circle border
    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.arc(cx, cy, rOrbit, 0, Math.PI * 2);
      ctx.stroke();
    }

    const offset = Math.floor((newW - qrW) / 2);
    ctx.drawImage(qrCanvas, offset, offset);

    // Sunburst rays (36 alternating rays)
    const numRays = 36;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, Math.floor(borderThickness / 3));
    for (let i = 0; i < numRays; i++) {
      const angle = i * ((2 * Math.PI) / numRays);
      const rayLen = i % 2 === 0 ? Math.floor(borderThickness * 1.5) : Math.floor(borderThickness * 0.8);
      const x1 = Math.floor(cx + rOrbit * Math.cos(angle));
      const y1 = Math.floor(cy + rOrbit * Math.sin(angle));
      const x2 = Math.floor(cx + (rOrbit + rayLen) * Math.cos(angle));
      const y2 = Math.floor(cy + (rOrbit + rayLen) * Math.sin(angle));
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    return out;
  }

  // 5. circle_sprinkles
  if (style === 'circle_sprinkles') {
    const diag = Math.floor(Math.hypot(qrW, qrH));
    const newW = diag + pad * 4;
    const newH = diag + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = Math.floor(newW / 2);
    const cy = Math.floor(newH / 2);
    const rOrbit = Math.floor((newW - pad * 4) / 2) + borderThickness;
    const sprinkleR = Math.max(4, Math.floor((borderThickness * 3) / 4));

    // Outer decorative sprinkles/dots (8 sprinkles)
    ctx.fillStyle = frameColor;
    for (let i = 0; i < 8; i++) {
      const angle = i * ((2 * Math.PI) / 8);
      const sx = Math.floor(cx + rOrbit * Math.cos(angle));
      const sy = Math.floor(cy + rOrbit * Math.sin(angle));
      ctx.beginPath();
      ctx.arc(sx, sy, sprinkleR, 0, Math.PI * 2);
      ctx.fill();
    }

    // White circle background
    const rOuter = Math.floor((newW - pad * 4) / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.fill();

    // Circle border
    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.stroke();
    }

    const offset = Math.floor((newW - qrW) / 2);
    ctx.drawImage(qrCanvas, offset, offset);
    return out;
  }

  // 6. dotted_border
  if (style === 'dotted_border') {
    const p = Math.max(pad, borderThickness + 15);
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    const offset = Math.floor(borderThickness / 2) + 2;
    const dotR = Math.max(2, Math.floor(borderThickness / 2));
    const cornerOffset = Math.max(0, cornerRadius - offset);
    ctx.fillStyle = frameColor;

    for (let x = cornerRadius; x <= newW - cornerRadius; x += dotR * 3) {
      ctx.beginPath(); ctx.arc(x, offset, dotR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, newH - offset, dotR, 0, Math.PI * 2); ctx.fill();
    }
    for (let y = cornerRadius; y <= newH - cornerRadius; y += dotR * 3) {
      ctx.beginPath(); ctx.arc(offset, y, dotR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(newW - offset, y, dotR, 0, Math.PI * 2); ctx.fill();
    }
    for (let a = 180; a <= 270; a += 15) {
      const rad = (a * Math.PI) / 180;
      const px = cornerRadius + cornerOffset * Math.cos(rad);
      const py = cornerRadius + cornerOffset * Math.sin(rad);
      ctx.beginPath(); ctx.arc(px, py, dotR, 0, Math.PI * 2); ctx.fill();
    }
    for (let a = 270; a <= 360; a += 15) {
      const rad = (a * Math.PI) / 180;
      const px = newW - cornerRadius + cornerOffset * Math.cos(rad);
      const py = cornerRadius + cornerOffset * Math.sin(rad);
      ctx.beginPath(); ctx.arc(px, py, dotR, 0, Math.PI * 2); ctx.fill();
    }
    for (let a = 0; a <= 90; a += 15) {
      const rad = (a * Math.PI) / 180;
      const px = newW - cornerRadius + cornerOffset * Math.cos(rad);
      const py = newH - cornerRadius + cornerOffset * Math.sin(rad);
      ctx.beginPath(); ctx.arc(px, py, dotR, 0, Math.PI * 2); ctx.fill();
    }
    for (let a = 90; a <= 180; a += 15) {
      const rad = (a * Math.PI) / 180;
      const px = cornerRadius + cornerOffset * Math.cos(rad);
      const py = newH - cornerRadius + cornerOffset * Math.sin(rad);
      ctx.beginPath(); ctx.arc(px, py, dotR, 0, Math.PI * 2); ctx.fill();
    }

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 7. brackets
  if (style === 'brackets') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    const bw = borderThickness;
    const blen = Math.max(20, Math.floor(Math.min(newW, newH) / 6));
    ctx.fillStyle = frameColor;
    ctx.fillRect(0, 0, blen, bw);
    ctx.fillRect(0, 0, bw, blen);
    ctx.fillRect(newW - blen, 0, blen, bw);
    ctx.fillRect(newW - bw, 0, bw, blen);
    ctx.fillRect(0, newH - bw, blen, bw);
    ctx.fillRect(0, newH - blen, bw, blen);
    ctx.fillRect(newW - blen, newH - bw, blen, bw);
    ctx.fillRect(newW - bw, newH - blen, bw, blen);

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 8. phone_frame
  if (style === 'phone_frame') {
    const topBar = sc(50);
    const bottomBar = sc(40);
    const sideBar = sc(16);

    const newW = qrW + (pad + sideBar) * 2;
    const newH = qrH + topBar + bottomBar + pad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const chassisRadius = Math.max(sc(24), cornerRadius + sc(10));

    // 1. Draw outer chassis body
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, chassisRadius);
    ctx.fill();

    // 2. Side Buttons
    ctx.beginPath();
    ctx.roundRect(0, topBar + sc(30), sc(3), sc(45), sc(2));
    ctx.roundRect(0, topBar + sc(85), sc(3), sc(45), sc(2));
    ctx.roundRect(newW - sc(4), topBar + sc(50), sc(3), sc(60), sc(2));
    ctx.fill();

    // 3. Inner White Screen area
    const screenX1 = sideBar;
    const screenY1 = Math.floor(topBar / 2);
    const screenX2 = newW - sideBar;
    const screenY2 = newH - Math.floor(bottomBar / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(screenX1, screenY1, screenX2 - screenX1, screenY2 - screenY1, Math.max(sc(12), cornerRadius));
    ctx.fill();

    // 4. Dynamic Island / Top Notch
    const islandW = Math.min(sc(110), Math.floor(newW / 3));
    const islandH = sc(20);
    const islandX1 = Math.floor((newW - islandW) / 2);
    const islandY1 = screenY1 + sc(8);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(islandX1, islandY1, islandW, islandH, sc(10));
    ctx.fill();

    const lensCx = islandX1 + islandW - sc(16);
    const lensCy = islandY1 + Math.floor(islandH / 2);
    ctx.fillStyle = '#141414';
    ctx.beginPath();
    ctx.arc(lensCx, lensCy, Math.max(1, sc(4)), 0, Math.PI * 2);
    ctx.fill();

    // 5. Home Indicator Bar (Bottom)
    const barW = Math.min(sc(120), Math.floor(newW / 2));
    const barH = Math.max(2, sc(4));
    const barX1 = Math.floor((newW - barW) / 2);
    const barY1 = screenY2 - sc(12);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(barX1, barY1, barW, barH, sc(2));
    ctx.fill();

    // 6. Paste QR code onto white screen area
    const qrOffsetX = Math.floor((screenX1 + screenX2 - qrW) / 2);
    const qrOffsetY = Math.floor((screenY1 + screenY2 - qrH) / 2);
    ctx.drawImage(qrCanvas, qrOffsetX, qrOffsetY);
    return out;
  }

  // 9. hexagon
  if (style === 'hexagon') {
    const newW = qrW + pad * 3;
    const newH = qrH + pad * 3;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = Math.floor(newW / 2);
    const cy = Math.floor(newH / 2);
    const rVal = Math.floor(newW / 2);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3 - Math.PI / 2;
      const x = cx + rVal * Math.cos(angle);
      const y = cy + rVal * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    const rIn = Math.max(1, rVal - borderThickness);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3 - Math.PI / 2;
      const x = cx + rIn * Math.cos(angle);
      const y = cy + rIn * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.drawImage(qrCanvas, Math.floor(pad * 1.5), Math.floor(pad * 1.5));
    return out;
  }

  // 10. chalkboard
  if (style === 'chalkboard') {
    const boardColor = '#28352b';
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    ctx.fillStyle = boardColor;
    ctx.fillRect(borderThickness, borderThickness, newW - borderThickness * 2, newH - borderThickness * 2);

    ctx.strokeStyle = 'rgba(20, 20, 20, 0.4)';
    ctx.lineWidth = 3;
    ctx.strokeRect(borderThickness + 1.5, borderThickness + 1.5, newW - borderThickness * 2 - 3, newH - borderThickness * 2 - 3);

    const chalkMargin = borderThickness + Math.max(2, Math.floor(pad / 4));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(chalkMargin + 1, chalkMargin + 1, newW - chalkMargin * 2 - 2, newH - chalkMargin * 2 - 2);

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 11. polaroid_frame
  if (style === 'polaroid_frame') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 8;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, newW, newH);

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, newW - 2, newH - 2);

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 12. scalloped_edge
  if (style === 'scalloped_edge') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const scallopR = Math.max(4, Math.floor(pad / 2));
    const bw = borderThickness || 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(scallopR, scallopR, newW - scallopR * 2, newH - scallopR * 2);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bw;
    ctx.strokeRect(scallopR, scallopR, newW - scallopR * 2, newH - scallopR * 2);

    ctx.fillStyle = '#ffffff';
    for (let x = scallopR * 2; x < newW - scallopR * 2; x += scallopR * 4) {
      ctx.beginPath(); ctx.arc(x, 0, scallopR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, newH, scallopR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    for (let y = scallopR * 2; y < newH - scallopR * 2; y += scallopR * 4) {
      ctx.beginPath(); ctx.arc(0, y, scallopR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(newW, y, scallopR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 13. art_deco
  if (style === 'art_deco') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    ctx.strokeStyle = frameColor;
    const w1 = Math.max(1, Math.floor(borderThickness / 2));
    ctx.lineWidth = w1;
    const pHalf = Math.floor(pad / 2);
    ctx.strokeRect(pHalf, pHalf, newW - pHalf * 2, newH - pHalf * 2);

    const w2 = Math.max(1, Math.floor(borderThickness / 4));
    ctx.lineWidth = w2;
    ctx.strokeRect(pad, pad, newW - pad * 2, newH - pad * 2);

    const cw = Math.floor(pad * 1.5);
    ctx.lineWidth = w1;
    ctx.beginPath(); ctx.moveTo(pHalf, pHalf + cw); ctx.lineTo(pHalf + cw, pHalf); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(newW - pHalf, pHalf + cw); ctx.lineTo(newW - pHalf - cw, pHalf); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pHalf, newH - pHalf - cw); ctx.lineTo(pHalf + cw, newH - pHalf); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(newW - pHalf, newH - pHalf - cw); ctx.lineTo(newW - pHalf - cw, newH - pHalf); ctx.stroke();

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 14. film_strip
  if (style === 'film_strip') {
    const newW = qrW + pad * 6;
    const newH = qrH + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    // Dark film background
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, newW, newH);

    // White inner card
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pad * 2.5, pad * 1.5, newW - pad * 5, newH - pad * 3);

    // Square sprocket holes
    const holeS = Math.floor(pad / 1.5);
    const step = Math.floor(holeS * 2.5);
    for (let y = Math.floor(pad); y < newH - Math.floor(pad); y += step) {
      ctx.fillRect(Math.floor(pad / 2), y, holeS, holeS);
      ctx.fillRect(newW - Math.floor(pad / 2) - holeS, y, holeS, holeS);
    }

    ctx.drawImage(qrCanvas, pad * 3, pad * 2);
    return out;
  }

  // 15. ticket_cutout
  if (style === 'ticket_cutout') {
    const newW = qrW + pad * 6;
    const newH = qrH + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const strokeW = Math.max(2, Math.floor(borderThickness / 2));

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = strokeW;
    ctx.beginPath();
    ctx.roundRect(strokeW / 2, strokeW / 2, newW - strokeW, newH - strokeW, cornerRadius);
    ctx.stroke();

    // Side semi-circle cutouts
    const cutR = pad;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(0, Math.floor(newH / 2), cutR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(newW, Math.floor(newH / 2), cutR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = strokeW;
    ctx.beginPath(); ctx.arc(0, Math.floor(newH / 2), cutR, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(newW, Math.floor(newH / 2), cutR, Math.PI / 2, (3 * Math.PI) / 2); ctx.stroke();

    // Vertical dashed perforation lines on both sides
    ctx.lineWidth = Math.max(1, sc(2));
    const dashStep = Math.max(4, sc(20));
    const dashLen = Math.max(2, sc(10));
    for (let dashY = pad; dashY < newH - pad; dashY += dashStep) {
      ctx.beginPath(); ctx.moveTo(pad * 1.5, dashY); ctx.lineTo(pad * 1.5, Math.min(dashY + dashLen, newH - pad)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(newW - pad * 1.5, dashY); ctx.lineTo(newW - pad * 1.5, Math.min(dashY + dashLen, newH - pad)); ctx.stroke();
    }

    ctx.drawImage(qrCanvas, pad * 3, pad * 2);
    return out;
  }

  // 16. drop_shadow_card
  if (style === 'drop_shadow_card') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cardX = Math.floor(pad / 2);
    const cardY = Math.floor(pad / 2);
    const cardW = newW - cardX * 2;
    const cardH = newH - cardY * 2;

    // Draw soft shadow (5 layers matching Python)
    const shadowLayers = 5;
    for (let i = shadowLayers; i > 0; i--) {
      const alpha = (Math.floor(60 / (i + 1))) / 255;
      ctx.fillStyle = `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(cardX - i, cardY - i, cardW + i * 2, cardH + i * 2, cornerRadius + i);
      ctx.fill();
    }

    // Draw main card
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, cornerRadius);
    ctx.fill();

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 17. coupon_dashed
  if (style === 'coupon_dashed') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    const dashLen = 15;
    const gapLen = 10;
    const bMargin = Math.floor(pad / 2);
    const bw = Math.max(2, Math.floor(borderThickness / 2));
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bw;

    for (let x = bMargin; x < newW - bMargin; x += dashLen + gapLen) {
      ctx.beginPath(); ctx.moveTo(x, bMargin); ctx.lineTo(Math.min(x + dashLen, newW - bMargin), bMargin); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, newH - bMargin); ctx.lineTo(Math.min(x + dashLen, newW - bMargin), newH - bMargin); ctx.stroke();
    }
    for (let y = bMargin; y < newH - bMargin; y += dashLen + gapLen) {
      ctx.beginPath(); ctx.moveTo(bMargin, y); ctx.lineTo(bMargin, Math.min(y + dashLen, newH - bMargin)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(newW - bMargin, y); ctx.lineTo(newW - bMargin, Math.min(y + dashLen, newH - bMargin)); ctx.stroke();
    }

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 18. hanging_sign
  if (style === 'hanging_sign') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 6;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.strokeStyle = 'rgba(100, 100, 100, 1)';
    ctx.lineWidth = Math.max(2, Math.floor(borderThickness / 3));
    const ropeX1 = Math.floor(newW / 4);
    const ropeX2 = Math.floor((newW * 3) / 4);
    const ropeY1 = Math.floor(pad / 2);
    const ropeY2 = pad * 2;
    ctx.beginPath(); ctx.moveTo(ropeX1, ropeY1); ctx.lineTo(ropeX1, ropeY2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ropeX2, ropeY1); ctx.lineTo(ropeX2, ropeY2); ctx.stroke();

    ctx.fillStyle = 'rgba(50, 50, 50, 1)';
    ctx.beginPath(); ctx.arc(ropeX1, ropeY1, Math.max(2, sc(4)), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ropeX2, ropeY1, Math.max(2, sc(4)), 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(Math.floor(pad / 2), pad * 2, newW - pad, newH - pad * 2 - Math.floor(pad / 2), cornerRadius);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(pad, pad * 2 + Math.floor(pad / 2), newW - pad * 2, newH - pad * 3 - Math.floor(pad / 2), Math.floor(cornerRadius / 2));
    ctx.fill();

    ctx.drawImage(qrCanvas, pad * 2, Math.floor(pad * 2.5 + pad / 2));
    return out;
  }

  // 19. monitor_screen
  if (style === 'monitor_screen') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 6;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.roundRect(0, 0, newW, newH - pad * 2, Math.floor(cornerRadius / 2)); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pad, pad, newW - pad * 2, newH - pad * 4);
    ctx.fillStyle = frameColor;
    ctx.fillRect(Math.floor(newW / 2) - pad, newH - pad * 2, pad * 2, Math.floor(pad * 1.5));
    ctx.beginPath(); ctx.ellipse(Math.floor(newW / 2), newH - Math.floor(pad / 2), pad * 2, Math.floor(pad / 2), 0, 0, Math.PI * 2); ctx.fill();

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 20. storefront_awning
  if (style === 'storefront_awning') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 5;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pad, pad * 3, newW - pad * 2, newH - pad * 4);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, Math.floor(borderThickness / 2));
    ctx.strokeRect(pad, pad * 3, newW - pad * 2, newH - pad * 4);

    const awningH = pad * 3;
    const stripeW = pad * 1.5;
    let x = 0;
    let isColor1 = true;
    while (x < newW) {
      ctx.fillStyle = isColor1 ? frameColor : '#ffffff';
      const w = Math.min(stripeW, newW - x);
      ctx.fillRect(x, pad, w, awningH - pad);
      ctx.beginPath();
      ctx.ellipse(x + stripeW / 2, awningH, stripeW / 2, stripeW / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      x += stripeW;
      isColor1 = !isColor1;
    }

    ctx.drawImage(qrCanvas, pad * 2, Math.floor(pad * 3.5));
    return out;
  }

  // 21. modern_polaroid
  if (style === 'modern_polaroid') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 7;
    const out = createCanvas(10, 10);
    out.width = newW + 20;
    out.height = newH + 20;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const shadowOffset = 10;
    for (let i = 0; i < 5; i++) {
      const alpha = (40 / (i + 1)) / 255;
      ctx.fillStyle = `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(shadowOffset - i, shadowOffset - i, newW + i * 2, newH + i * 2, cornerRadius);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(0, 0, newW, newH, cornerRadius); ctx.fill();
    ctx.fillStyle = frameColor;
    ctx.fillRect(pad, pad, newW - pad * 2, newW - pad * 2);

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }


  return null;
}
