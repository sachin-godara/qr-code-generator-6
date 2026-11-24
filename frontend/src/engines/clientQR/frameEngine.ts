import type { CanvasQRConfig } from './types';

/**
 * Resolves font family name for canvas 2D context
 */
export function getCanvasFont(fontName: string | undefined, size: number): string {
  if (!fontName) {
    return `bold ${size}px "Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  }
  const cleanName = fontName.split(' ')[0].replace(/[^a-zA-Z]/g, '');
  return `bold ${size}px "${cleanName}", "Outfit", -apple-system, BlinkMacSystemFont, sans-serif`;
}

/**
 * Fits font size dynamically to stay within maxWidth
 */
export function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  initialSize: number,
  fontName: string | undefined
): number {
  if (!text) return initialSize;
  let size = initialSize;
  ctx.font = getCanvasFont(fontName, size);
  while (size > 12 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = getCanvasFont(fontName, size);
  }
  return Math.max(12, size);
}

/**
 * Converts hex color string to [r, g, b]
 */
export function hexToRgb(hex: string): [number, number, number] {
  if (!hex || typeof hex !== 'string') return [0, 0, 0];
  let c = hex.replace('#', '').trim();
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  if (isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Converts hex to rgba string
 */
export function hexToRgbaStr(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Darkens or lightens a hex color
 */
export function shadeHex(hex: string, offset: number): string {
  const [r, g, b] = hexToRgb(hex);
  const r2 = Math.min(255, Math.max(0, r + offset));
  const g2 = Math.min(255, Math.max(0, g + offset));
  const b2 = Math.min(255, Math.max(0, b + offset));
  return `rgb(${r2}, ${g2}, ${b2})`;
}


/**
 * Wraps the base QR canvas with the selected Layout Frame
 * Strictly supports all 33 official styles in FRAME_STYLES matching text_frames.py
 */
export function applyLayoutFrame(
  qrCanvas: HTMLCanvasElement,
  config: CanvasQRConfig
): HTMLCanvasElement {
  const style = config.frameStyle || 'none';
  if (style === 'none') {
    return qrCanvas;
  }

  const qrW = qrCanvas.width;
  const qrH = qrCanvas.height;
  const pad = config.framePadding ?? 20;
  const cornerRadius = config.frameRadius ?? 15;
  const borderThickness = config.frameBorder ?? 10;
  const frameColor = config.frameColor || '#000000';

  // 1. border
  if (style === 'border') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(newW / 2, newH / 2, (newW - pad * 2) / 2, 0, Math.PI * 2);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.arc(newW / 2, newH / 2, (newW - pad * 2 - borderThickness) / 2, 0, Math.PI * 2);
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    const offset = Math.floor(borderThickness / 2) + 2;
    const dotR = Math.max(2, Math.floor(borderThickness / 2));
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
      const px = cornerRadius + (cornerRadius - offset) * Math.cos(rad);
      const py = cornerRadius + (cornerRadius - offset) * Math.sin(rad);
      ctx.beginPath(); ctx.arc(px, py, dotR, 0, Math.PI * 2); ctx.fill();
    }
    for (let a = 270; a <= 360; a += 15) {
      const rad = (a * Math.PI) / 180;
      const px = newW - cornerRadius + (cornerRadius - offset) * Math.cos(rad);
      const py = cornerRadius + (cornerRadius - offset) * Math.sin(rad);
      ctx.beginPath(); ctx.arc(px, py, dotR, 0, Math.PI * 2); ctx.fill();
    }
    for (let a = 0; a <= 90; a += 15) {
      const rad = (a * Math.PI) / 180;
      const px = newW - cornerRadius + (cornerRadius - offset) * Math.cos(rad);
      const py = newH - cornerRadius + (cornerRadius - offset) * Math.sin(rad);
      ctx.beginPath(); ctx.arc(px, py, dotR, 0, Math.PI * 2); ctx.fill();
    }
    for (let a = 90; a <= 180; a += 15) {
      const rad = (a * Math.PI) / 180;
      const px = cornerRadius + (cornerRadius - offset) * Math.cos(rad);
      const py = newH - cornerRadius + (cornerRadius - offset) * Math.sin(rad);
      ctx.beginPath(); ctx.arc(px, py, dotR, 0, Math.PI * 2); ctx.fill();
    }

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 7. brackets
  if (style === 'brackets') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const topBar = 50;
    const bottomBar = 40;
    const sideBar = 16;

    const newW = qrW + (pad + sideBar) * 2;
    const newH = qrH + topBar + bottomBar + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const chassisRadius = Math.max(24, cornerRadius + 10);

    // 1. Draw outer chassis body
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, chassisRadius);
    ctx.fill();

    // 2. Side Buttons
    ctx.beginPath();
    ctx.roundRect(0, topBar + 30, 3, 45, 2);
    ctx.roundRect(0, topBar + 85, 3, 45, 2);
    ctx.roundRect(newW - 4, topBar + 50, 3, 60, 2);
    ctx.fill();

    // 3. Inner White Screen area
    const screenX1 = sideBar;
    const screenY1 = Math.floor(topBar / 2);
    const screenX2 = newW - sideBar;
    const screenY2 = newH - Math.floor(bottomBar / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(screenX1, screenY1, screenX2 - screenX1, screenY2 - screenY1, Math.max(12, cornerRadius));
    ctx.fill();

    // 4. Dynamic Island / Top Notch
    const islandW = Math.min(110, Math.floor(newW / 3));
    const islandH = 20;
    const islandX1 = Math.floor((newW - islandW) / 2);
    const islandY1 = screenY1 + 8;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(islandX1, islandY1, islandW, islandH, 10);
    ctx.fill();

    const lensCx = islandX1 + islandW - 16;
    const lensCy = islandY1 + Math.floor(islandH / 2);
    ctx.fillStyle = '#141414';
    ctx.beginPath();
    ctx.arc(lensCx, lensCy, 4, 0, Math.PI * 2);
    ctx.fill();

    // 5. Home Indicator Bar (Bottom)
    const barW = Math.min(120, Math.floor(newW / 2));
    const barH = 4;
    const barX1 = Math.floor((newW - barW) / 2);
    const barY1 = screenY2 - 12;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(barX1, barY1, barW, barH, 2);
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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

    const rIn = rVal - borderThickness;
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    ctx.lineWidth = 2;
    for (let dashY = pad; dashY < newH - pad; dashY += 20) {
      ctx.beginPath(); ctx.moveTo(pad * 1.5, dashY); ctx.lineTo(pad * 1.5, Math.min(dashY + 10, newH - pad)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(newW - pad * 1.5, dashY); ctx.lineTo(newW - pad * 1.5, Math.min(dashY + 10, newH - pad)); ctx.stroke();
    }

    ctx.drawImage(qrCanvas, pad * 3, pad * 2);
    return out;
  }

  // 16. drop_shadow_card
  if (style === 'drop_shadow_card') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    ctx.beginPath(); ctx.arc(ropeX1, ropeY1, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ropeX2, ropeY1, 4, 0, Math.PI * 2); ctx.fill();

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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const out = document.createElement('canvas');
    out.width = newW + 20;
    out.height = newH + 20;
    const ctx = out.getContext('2d');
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

  // 22. cellular_automata_frame
  if (style === 'cellular_automata_frame') {
    const p = pad * 3;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    // Deterministic pseudo-random CA grid simulation
    const scale = 2;
    const gw = Math.floor(newW / scale);
    const gh = Math.floor(newH / scale);
    const innerX = Math.floor(p / scale);
    const innerY = Math.floor(p / scale);
    const outerX = Math.floor((newW - p) / scale);
    const outerY = Math.floor((newH - p) / scale);
    const thick = Math.max(1, Math.floor((borderThickness || 10) / scale));

    let grid = new Uint8Array(gw * gh);
    for (let y = innerY; y < outerY; y++) {
      for (let x = innerX; x < outerX; x++) {
        grid[y * gw + x] = 1;
      }
    }
    for (let y = innerY + thick; y < outerY - thick; y++) {
      for (let x = innerX + thick; x < outerX - thick; x++) {
        grid[y * gw + x] = 0;
      }
    }

    // Seeded pseudo-random noise generator
    let seed = 42;
    function prng() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < gw * 3; i++) {
      const rx = Math.floor(prng() * gw);
      const ry = Math.floor(prng() * gh);
      if (!(ry >= innerY + thick && ry <= outerY - thick && rx >= innerX + thick && rx <= outerX - thick)) {
        grid[ry * gw + rx] = prng() > 0.5 ? 1 : 0;
      }
    }

    // 5 iterations of CA rules
    for (let step = 0; step < 5; step++) {
      const nextGrid = new Uint8Array(gw * gh);
      for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
          let n = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = (x + dx + gw) % gw;
              const ny = (y + dy + gh) % gh;
              n += grid[ny * gw + nx];
            }
          }
          const curr = grid[y * gw + x];
          if (n === 3 || (curr === 1 && (n === 2 || n === 4))) {
            nextGrid[y * gw + x] = 1;
          }
        }
      }
      grid = nextGrid;
    }

    for (let y = innerY; y < outerY; y++) {
      for (let x = innerX; x < outerX; x++) {
        grid[y * gw + x] = 0;
      }
    }

    // Render grid
    ctx.fillStyle = frameColor;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        if (grid[y * gw + x]) {
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p, p, newW - p * 2, newH - p * 2);

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 23. sdf_metaball_frame
  if (style === 'sdf_metaball_frame') {
    const p = pad * 3;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const cx = newW / 2;
    const cy = newH / 2;
    const boxW = qrW / 2 + pad;
    const boxH = qrH / 2 + pad;
    const rCircle = pad * 1.5;
    const thick = Math.max(1, (borderThickness || 10) * 1.5);
    const [rgbR, rgbG, rgbB] = hexToRgb(frameColor);

    function smin(a: number, b: number, k = 20.0): number {
      const h = Math.max(k - Math.abs(a - b), 0.0) / k;
      return Math.min(a, b) - h * h * k * 0.25;
    }

    if (typeof ctx.createImageData === 'function' && typeof ctx.putImageData === 'function') {
      const imgData = ctx.createImageData(newW, newH);
      const data = imgData.data;

      for (let y = 0; y < newH; y++) {
        const dy = Math.abs(y - cy) - boxH;
        const yC13 = y - (cy - boxH);
        const yC24 = y - (cy + boxH);
        const yC13Sq = yC13 * yC13;
        const yC24Sq = yC24 * yC24;

        for (let x = 0; x < newW; x++) {
          const dx = Math.abs(x - cx) - boxW;
          const distBox = Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2) + Math.min(Math.max(dx, dy), 0);

          const xC12 = x - (cx - boxW);
          const xC34 = x - (cx + boxW);
          const c1 = Math.sqrt(xC12 * xC12 + yC13Sq) - rCircle;
          const c2 = Math.sqrt(xC34 * xC34 + yC13Sq) - rCircle;
          const c3 = Math.sqrt(xC12 * xC12 + yC24Sq) - rCircle;
          const c4 = Math.sqrt(xC34 * xC34 + yC24Sq) - rCircle;

          let d = distBox;
          d = smin(d, c1);
          d = smin(d, c2);
          d = smin(d, c3);
          d = smin(d, c4);

          const frameDist = Math.abs(d) - thick / 2.0;
          if (frameDist < 0) {
            const idx = (y * newW + x) * 4;
            data[idx] = rgbR;
            data[idx + 1] = rgbG;
            data[idx + 2] = rgbB;
            data[idx + 3] = 255;
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    } else {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = thick;
      ctx.strokeRect(cx - boxW, cy - boxH, boxW * 2, boxH * 2);
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p, p, newW - p * 2, newH - p * 2);
    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 24. modern_arch
  if (style === 'modern_arch') {
    const p = pad * 2;
    const newW = qrW + p * 2;
    const archRadius = Math.floor(newW / 2);
    const newH = qrH + p * 2 + archRadius - p;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(archRadius, archRadius, archRadius, Math.PI, 0);
    ctx.lineTo(newW, newH);
    ctx.lineTo(0, newH);
    ctx.closePath();
    ctx.fill();

    if (borderThickness > 0) {
      const bw = Math.max(1, Math.floor(borderThickness / 2));
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = bw;
      ctx.beginPath();
      ctx.arc(archRadius, archRadius, archRadius - bw / 2, Math.PI, 0);
      ctx.lineTo(newW - bw / 2, newH - bw / 2);
      ctx.lineTo(bw / 2, newH - bw / 2);
      ctx.closePath();
      ctx.stroke();
    }

    ctx.drawImage(qrCanvas, p, archRadius + p - pad);
    return out;
  }

  // 25. chamfered_monolith
  if (style === 'chamfered_monolith') {
    const p = pad * 2;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const chamfer = p;
    // Outer white polygon
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(chamfer, 0);
    ctx.lineTo(newW, 0);
    ctx.lineTo(newW, newH - chamfer);
    ctx.lineTo(newW - chamfer, newH);
    ctx.lineTo(0, newH);
    ctx.lineTo(0, chamfer);
    ctx.closePath();
    ctx.fill();

    if (borderThickness > 0) {
      const bw = Math.max(1, Math.floor(borderThickness / 2));
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = bw;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(chamfer, bw / 2);
      ctx.lineTo(newW - bw / 2, bw / 2);
      ctx.lineTo(newW - bw / 2, newH - chamfer);
      ctx.lineTo(newW - chamfer, newH - bw / 2);
      ctx.lineTo(bw / 2, newH - bw / 2);
      ctx.lineTo(bw / 2, chamfer);
      ctx.closePath();
      ctx.stroke();
    }

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 26. aperture_orbit
  if (style === 'aperture_orbit') {
    const p = pad * 3;
    const size = Math.max(qrW, qrH) + p * 2;
    const out = document.createElement('canvas');
    out.width = size;
    out.height = size;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const cx = size / 2;
    const cy = size / 2;
    const r = (size - p) / 2;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    const bw = Math.max(2, borderThickness);
    const gap = 15;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bw;
    ctx.fillStyle = frameColor;

    for (const startAngle of [0, 90, 180, 270]) {
      const startRad = ((startAngle + gap) * Math.PI) / 180;
      const endRad = ((startAngle + 90) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startRad, endRad);
      ctx.stroke();

      const sx = cx + r * Math.cos(startRad);
      const sy = cy + r * Math.sin(startRad);
      const ex = cx + r * Math.cos(endRad);
      const ey = cy + r * Math.sin(endRad);

      ctx.beginPath();
      ctx.arc(sx, sy, bw / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex, ey, bw / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(qrCanvas, Math.floor((size - qrW) / 2), Math.floor((size - qrH) / 2));
    return out;
  }

  // 27. single_droplet_plaque
  if (style === 'single_droplet_plaque') {
    const p = pad * 2;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const r = p;
    // Sharp top-right corner, 3 rounded corners
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(newW, 0); // Sharp top-right corner
    ctx.lineTo(newW, newH - r);
    ctx.arc(newW - r, newH - r, r, 0, Math.PI / 2); // Bottom-right corner
    ctx.lineTo(r, newH);
    ctx.arc(r, newH - r, r, Math.PI / 2, Math.PI); // Bottom-left corner
    ctx.lineTo(0, r);
    ctx.arc(r, r, r, Math.PI, (3 * Math.PI) / 2); // Top-left corner
    ctx.closePath();
    ctx.fill();

    if (borderThickness > 0) {
      const bw = Math.max(1, Math.floor(borderThickness / 2));
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = bw;

      // Lines
      ctx.beginPath();
      ctx.moveTo(newW - bw / 2, r); ctx.lineTo(newW - bw / 2, bw / 2); ctx.lineTo(newW - r, bw / 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r, bw / 2); ctx.lineTo(newW - r, bw / 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(newW - bw / 2, r); ctx.lineTo(newW - bw / 2, newH - r); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r, newH - bw / 2); ctx.lineTo(newW - r, newH - bw / 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bw / 2, r); ctx.lineTo(bw / 2, newH - r); ctx.stroke();

      // Arcs for the 3 rounded corners
      ctx.beginPath(); ctx.arc(r, r, r - bw / 2, Math.PI, (3 * Math.PI) / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(r, newH - r, r - bw / 2, Math.PI / 2, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(newW - r, newH - r, r - bw / 2, 0, Math.PI / 2); ctx.stroke();
    }

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 28. floating_gallery_canvas
  if (style === 'floating_gallery_canvas') {
    const p = pad * 3;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const canvasW = newW + pad * 2;
    const canvasH = newH + pad * 2;
    const out = document.createElement('canvas');
    out.width = canvasW;
    out.height = canvasH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const shadowLayers = 8;
    const shadowOffsetY = Math.floor(pad / 2);
    for (let i = 0; i < shadowLayers; i++) {
      const spread = i * 4;
      const alpha = Math.floor(45 / (i + 1.5)) / 255;
      ctx.fillStyle = `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(
        pad - spread,
        pad + shadowOffsetY - spread + i * 2,
        newW + spread * 2,
        newH + spread * 2,
        pad
      );
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(pad, pad, newW, newH, Math.max(2, Math.floor(pad / 2)));
    ctx.fill();

    ctx.drawImage(qrCanvas, pad + p, pad + p);
    return out;
  }

  // 29. guilloche_security
  if (style === 'guilloche_security') {
    const p = pad * 3;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pad, pad, newW - pad * 2, newH - pad * 2);

    const cx = newW / 2;
    const cy = newH / 2;
    const rBase = Math.floor(Math.max(qrW, qrH) / 2) + pad;
    const numWaves = 12;
    const amplitude = pad * 0.8;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 1;

    for (let phase = 0; phase < 360; phase += 15) {
      const phaseRad = (phase * Math.PI) / 180;
      ctx.beginPath();
      for (let angle = 0; angle <= 360; angle += 2) {
        const rad = (angle * Math.PI) / 180;
        const rVary = rBase + Math.sin(rad * numWaves + phaseRad) * amplitude;
        const x = cx + rVary * Math.cos(rad);
        const y = cy + rVary * Math.sin(rad);
        if (angle === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 30. isometric_pedestal
  if (style === 'isometric_pedestal') {
    const p = pad * 3;
    const newW = qrW + p * 2;
    const depth = pad * 2;
    const newH = qrH + p * 2 + depth;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const bx1 = p - pad;
    const by1 = p - pad;
    const bx2 = newW - p + pad;
    const by2 = newH - depth - p + pad;
    const dx = pad;
    const dy = pad * 1.5;

    ctx.fillStyle = frameColor;
    // Bottom face
    ctx.beginPath();
    ctx.moveTo(bx1, by2);
    ctx.lineTo(bx1 + dx, by2 + dy);
    ctx.lineTo(bx2 + dx, by2 + dy);
    ctx.lineTo(bx2, by2);
    ctx.closePath();
    ctx.fill();

    // Right face
    ctx.beginPath();
    ctx.moveTo(bx2, by1);
    ctx.lineTo(bx2 + dx, by1 + dy);
    ctx.lineTo(bx2 + dx, by2 + dy);
    ctx.lineTo(bx2, by2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx1, by1, bx2 - bx1, by2 - by1);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = borderThickness;
    ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1);

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 31. moire_interference
  if (style === 'moire_interference') {
    const p = pad * 4;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    const cx1 = newW / 2 - pad;
    const cy1 = newH / 2;
    const cx2 = newW / 2 + pad;
    const cy2 = newH / 2;
    const maxR = Math.floor(Math.hypot(newW, newH) / 1.5);
    const step = Math.max(4, Math.floor(pad / 2));

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 1;
    for (let r = 10; r < maxR; r += step) {
      ctx.beginPath(); ctx.arc(cx1, cy1, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx2, cy2, r, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    const innerP = p - Math.floor(pad / 2);
    ctx.fillRect(innerP, innerP, newW - innerP * 2, newH - innerP * 2);

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 32. l_system_fractal
  if (style === 'l_system_fractal') {
    const p = pad * 3;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);
    ctx.strokeStyle = frameColor;

    function drawBranch(x: number, y: number, angle: number, depth: number, length: number) {
      if (depth === 0) return;
      const x2 = x + length * Math.cos(angle);
      const y2 = y + length * Math.sin(angle);
      ctx!.lineWidth = Math.max(1, depth);
      ctx!.beginPath(); ctx!.moveTo(x, y); ctx!.lineTo(x2, y2); ctx!.stroke();
      drawBranch(x2, y2, angle - (25 * Math.PI) / 180, depth - 1, length * 0.75);
      drawBranch(x2, y2, angle + (15 * Math.PI) / 180, depth - 1, length * 0.8);
    }

    drawBranch(0, 0, (45 * Math.PI) / 180, 6, pad * 1.5);
    drawBranch(newW, 0, (135 * Math.PI) / 180, 6, pad * 1.5);
    drawBranch(0, newH, (-45 * Math.PI) / 180, 6, pad * 1.5);
    drawBranch(newW, newH, (-135 * Math.PI) / 180, 6, pad * 1.5);

    ctx.fillStyle = '#ffffff';
    const innerP = p - Math.floor(pad / 2);
    ctx.fillRect(innerP, innerP, newW - innerP * 2, newH - innerP * 2);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = borderThickness;
    ctx.strokeRect(innerP, innerP, newW - innerP * 2, newH - innerP * 2);

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }


  // 34. beer_coaster
  if (style === 'beer_coaster') {
    const newW = qrW + pad * 5;
    const newH = qrH + pad * 5;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(newW / 2 + 2, newH / 2 + 2, newW / 2 - 2, newH / 2 - 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#deb891';
    ctx.beginPath();
    ctx.ellipse(newW / 2 - 2, newH / 2 - 2, newW / 2 - 2, newH / 2 - 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#bea078';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(newW / 2 - 2, newH / 2 - 2, newW / 2 - pad - 2, newH / 2 - pad - 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.drawImage(qrCanvas, Math.floor(pad * 2.5) - 2, Math.floor(pad * 2.5) - 2);
    return out;
  }

  // 35. boba_cup
  if (style === 'boba_cup') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 8;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.strokeStyle = '#3296ff';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(newW / 2, pad * 2);
    ctx.lineTo(newW / 2 + pad, pad / 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, pad * 2);
    ctx.lineTo(newW - pad, pad * 2);
    ctx.lineTo(newW - pad * 1.2, newH - pad);
    ctx.lineTo(pad * 1.2, newH - pad);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(newW / 2, newH - pad, (newW - pad * 2.4) / 2, pad / 2, 0, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = '#f0f0f0';
    ctx.beginPath();
    ctx.roundRect(pad * 0.8, pad * 1.5, newW - pad * 1.6, pad * 0.5 + 5, 5);
    ctx.fill();

    ctx.fillStyle = '#28140a';
    const pearls = [
      [0.35, 0.82], [0.45, 0.88], [0.55, 0.84], [0.65, 0.89],
      [0.38, 0.92], [0.5, 0.94], [0.62, 0.93], [0.3, 0.86],
      [0.7, 0.85], [0.42, 0.85], [0.58, 0.88], [0.48, 0.82]
    ];
    for (const [px, py] of pearls) {
      ctx.beginPath();
      ctx.arc(newW * px, newH * py, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(qrCanvas, pad * 2, pad * 3);
    return out;
  }

  // 36. cut_corners
  if (style === 'cut_corners') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const c = Math.max(8, cornerRadius);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c, 0);
    ctx.lineTo(newW - c, 0);
    ctx.lineTo(newW, c);
    ctx.lineTo(newW, newH - c);
    ctx.lineTo(newW - c, newH);
    ctx.lineTo(c, newH);
    ctx.lineTo(0, newH - c);
    ctx.lineTo(0, c);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 37. floating_shadow
  if (style === 'floating_shadow') {
    const newW = qrW + pad * 3;
    const newH = qrH + pad * 3;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const cardW = newW - pad * 2;
    const cardH = newH - pad * 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = pad;
    ctx.shadowOffsetY = Math.floor(pad / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(pad, pad, cardW, cardH, cornerRadius);
    ctx.fill();
    ctx.restore();

    ctx.drawImage(qrCanvas, Math.floor(pad * 1.5), Math.floor(pad * 1.5));
    return out;
  }

  // 38. glassmorphism_frame
  if (style === 'glassmorphism_frame') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = frameColor;
    ctx.fillRect(0, 0, newW, newH);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pad / 2, pad / 2, newW - pad, newH - pad, cornerRadius);
    ctx.fill();
    ctx.stroke();

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 39. gold_foil_menu
  if (style === 'gold_foil_menu') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#141414';
    ctx.fillRect(0, 0, newW, newH);

    const gold = '#d4af37';
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, newW - pad * 2, newH - pad * 2);

    const cr = 6;
    ctx.fillStyle = gold;
    const corners = [
      [pad, pad],
      [newW - pad, pad],
      [pad, newH - pad],
      [newW - pad, newH - pad],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 40. minimal_border
  if (style === 'minimal_border') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, Math.floor(borderThickness / 4));
    ctx.strokeRect(pad / 2, pad / 2, newW - pad, newH - pad);

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 41. minimal_rounded
  if (style === 'minimal_rounded') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius * 2);
    ctx.fill();

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 42. museum_mat
  if (style === 'museum_mat') {
    const p = pad * 3;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(p - 5, p - 5, qrW + 10, qrH + 10);

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 43. neon_glow_frame
  if (style === 'neon_glow_frame') {
    const newW = qrW + pad * 3;
    const newH = qrH + pad * 3;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.save();
    ctx.shadowColor = frameColor;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pad * 1.5 - 3, pad * 1.5 - 3, qrW + 6, qrH + 6, cornerRadius);
    ctx.stroke();
    ctx.restore();

    ctx.drawImage(qrCanvas, Math.floor(pad * 1.5), Math.floor(pad * 1.5));
    return out;
  }

  // 44. pizza_box
  if (style === 'pizza_box') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#deb887';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, 10);
    ctx.fill();

    ctx.strokeStyle = '#c8a06e';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, newW - pad * 2, newH - pad * 2);

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 45. polaroid_minimal
  if (style === 'polaroid_minimal') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 4;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(pad / 2, pad / 2, newW - pad, qrH + Math.floor(pad * 1.5));

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 46. ramen_bowl
  if (style === 'ramen_bowl') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 5;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.strokeStyle = '#c8aa6e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(newW - pad * 2, pad * 3);
    ctx.moveTo(pad * 2, pad);
    ctx.lineTo(newW - pad, pad * 3);
    ctx.stroke();

    const bowlH = newH - pad * 3;
    ctx.fillStyle = '#1e1e1e';
    ctx.beginPath();
    ctx.ellipse(newW / 2, pad * 2 + bowlH, newW / 2, bowlH, 0, Math.PI, 0, true);
    ctx.fill();

    ctx.strokeStyle = '#dc3232';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(newW / 2, pad * 2 + bowlH, newW / 2 - pad, bowlH - 10, 0, Math.PI, 0, true);
    ctx.stroke();

    ctx.drawImage(qrCanvas, pad * 2, Math.floor(pad * 2.5));
    return out;
  }

  // 47. retro_stamp
  if (style === 'retro_stamp') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = frameColor;
    ctx.fillRect(0, 0, newW, newH);

    const sr = Math.max(6, borderThickness);
    const spacing = sr * 3;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000000';
    for (let x = spacing; x < newW; x += spacing) {
      ctx.beginPath();
      ctx.arc(x, 0, sr, 0, Math.PI * 2);
      ctx.arc(x, newH, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = spacing; y < newH; y += spacing) {
      ctx.beginPath();
      ctx.arc(0, y, sr, 0, Math.PI * 2);
      ctx.arc(newW, y, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(borderThickness, borderThickness, newW - borderThickness * 2, newH - borderThickness * 2);

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 48. sharp_minimal
  if (style === 'sharp_minimal') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 1;
    ctx.fillRect(0, 0, newW, newH);
    ctx.strokeRect(0.5, 0.5, newW - 1, newH - 1);

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 49. takeout_box
  if (style === 'takeout_box') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 6;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.strokeStyle = '#969696';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(newW / 2, pad * 2, (newW - pad) / 2, Math.PI, 0);
    ctx.stroke();

    ctx.fillStyle = '#fafafa';
    ctx.beginPath();
    ctx.moveTo(pad, pad * 2);
    ctx.lineTo(newW - pad, pad * 2);
    ctx.lineTo(newW - pad * 1.5, newH);
    ctx.lineTo(pad * 1.5, newH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f0f0f0';
    ctx.beginPath();
    ctx.moveTo(pad, pad * 2);
    ctx.lineTo(newW / 2, pad * 1.5);
    ctx.lineTo(newW - pad, pad * 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#dc3232';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(newW / 2 - pad, newH - pad);
    ctx.lineTo(newW / 2 + pad, newH - pad);
    ctx.stroke();

    ctx.drawImage(qrCanvas, pad * 2, pad * 2 + Math.floor(pad / 2));
    return out;
  }

  // 50. wine_label
  if (style === 'wine_label') {
    const newW = qrW + pad * 3;
    const newH = qrH + pad * 6;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#faf5eb';
    ctx.fillRect(0, 0, newW, newH);

    const gold = '#d4af37';
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(pad / 2, pad / 2, newW - pad, newH - pad);
    ctx.lineWidth = 1;
    ctx.strokeRect(pad / 2 + 4, pad / 2 + 4, newW - pad - 8, newH - pad - 8);

    ctx.drawImage(qrCanvas, Math.floor(pad * 1.5), Math.floor(pad * 2.5));
    return out;
  }

  // 51. wireframe
  if (style === 'wireframe') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.lineWidth = 1;
    const step = 20;
    ctx.beginPath();
    for (let x = 0; x <= newW; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, newH);
    }
    for (let y = 0; y <= newH; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(newW, y);
    }
    ctx.stroke();

    ctx.drawImage(qrCanvas, pad, pad);
    return out;
  }

  // 52. wooden_peel
  if (style === 'wooden_peel') {
    const newW = qrW + pad * 6;
    const newH = qrH + pad * 10;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return qrCanvas;

    const wood = '#b48250';
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.roundRect(newW / 2 - pad, newH - pad * 4, pad * 2, pad * 4, pad / 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(newW / 2, newW / 2, newW / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(qrCanvas, pad * 3, pad * 3);
    return out;
  }

  return qrCanvas;
}


/**
 * Wraps the base QR canvas with the selected Text Style
 * Strictly supports all 52 official styles in TEXT_STYLES matching text_frames.py
 */
export function applyTextFrame(
  baseCanvas: HTMLCanvasElement,
  config: CanvasQRConfig
): HTMLCanvasElement {
  const textStyle = config.textStyle || 'none';
  if (textStyle === 'none') {
    return baseCanvas;
  }
  const text = config.frameText !== undefined ? config.frameText : 'SCAN ME';

  const qrW = baseCanvas.width;
  const qrH = baseCanvas.height;
  const frameColor = config.frameColor || '#000000';
  const textColor = config.frameTextColor || '#ffffff';
  const fontName = config.fontName || 'Outfit (Modern)';
  const textSize = config.frameTextSize || 40;
  const pad = config.framePadding ?? 20;
  const cornerRadius = config.frameRadius ?? 15;
  const borderThickness = config.frameBorder ?? 10;

  // 1. floating_pill
  if (textStyle === 'floating_pill') {
    const newW = qrW;
    const newH = qrH + textSize * 2 + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    ctx.drawImage(baseCanvas, 0, 0);

    const fontSize = fitFontSize(ctx, text, qrW - 20, textSize, fontName);
    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = ctx.measureText(text).width;
    const pillW = Math.max(Math.floor(qrW / 2), tw + pad * 4);
    const pillH = textSize * 2;
    const pillX = Math.floor((newW - pillW) / 2);
    const pillY = qrH + Math.floor(pad / 2);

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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const textH = fontSize;
    const tabH = textH + pad * 2;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + tabH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const textH = fontSize;
    const textAreaHeight = textH + pad * 2;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + textAreaHeight;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    dummyCtx.font = getCanvasFont(fontName, fontSize);
    const textW = dummyCtx.measureText(text).width;
    const textH = fontSize;
    const badgeH = textH + pad;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + Math.floor(badgeH / 2);

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const bubbleH = fontSize + pad * 2;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + pointerH + bubbleH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxBubbleW - pad * 2, textSize, fontName);
    const bubbleH = fontSize + pad * 2;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2 + pointerH + bubbleH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + tailH + labelH + headerH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const headerH = 55;
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + headerH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;

    if (borderThickness > 0) {
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, 15);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(
        cardX1 + borderThickness,
        cardY1 + borderThickness,
        cardX2 - cardX1 - borderThickness * 2,
        cardY2 - cardY1 - borderThickness * 2,
        Math.max(0, 15 - borderThickness)
      );
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, 15);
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
      ctx.arc(cardX1 + borderThickness + 20 + i * 16, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Address bar
    const addrX1 = cardX1 + borderThickness + 70;
    const addrX2 = cardX2 - borderThickness - 20;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(addrX1, cy - 10, addrX2 - addrX1, 20, 6);
    ctx.fill();
    ctx.stroke();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = headerY2 + Math.floor((cardY2 - borderThickness - headerY2 - labelH - qrH) / 2) + 10;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblY1 = cardY2 - borderThickness - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cardX1 + borderThickness, lblY1, cardX2 - cardX1 - borderThickness * 2, labelH, 10);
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
    const ribbonH = 90;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW - 20, textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const circleD = qrH + labelH + pad * 2 + 20;
    const r = Math.floor(circleD / 2);
    const newW = circleD + pad * 4;
    const newH = circleD + pad * 4 + ribbonH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const ryTop = newH - ribbonH - 40;
    const shadowColor = shadeHex(frameColor, -40);
    ctx.fillStyle = shadowColor;

    // Left ribbon tail
    ctx.beginPath();
    ctx.moveTo(Math.floor(newW / 2) - 40, ryTop);
    ctx.lineTo(Math.floor(newW / 2) - 80, newH - pad);
    ctx.lineTo(Math.floor(newW / 2) - 55, newH - pad - 15);
    ctx.lineTo(Math.floor(newW / 2) - 25, newH - pad);
    ctx.lineTo(Math.floor(newW / 2) - 10, ryTop);
    ctx.closePath();
    ctx.fill();

    // Right ribbon tail
    ctx.beginPath();
    ctx.moveTo(Math.floor(newW / 2) + 10, ryTop);
    ctx.lineTo(Math.floor(newW / 2) + 25, newH - pad);
    ctx.lineTo(Math.floor(newW / 2) + 55, newH - pad - 15);
    ctx.lineTo(Math.floor(newW / 2) + 80, newH - pad);
    ctx.lineTo(Math.floor(newW / 2) + 40, ryTop);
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
    const innerR = borderThickness > 0 ? r - borderThickness : r;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cy - r + borderThickness + pad + 10;
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = qrY + qrH + 15;
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const lblW = Math.max(tw + pad * 2, 120);
      const lblX1 = Math.floor((newW - lblW) / 2);

      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(lblX1, lblY1, lblW, labelH, 10);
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 40, textSize, fontName);
    const labelH = fontSize + pad * 2 + 20;
    const newH = qrH + pad * 4 + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const qrY = cardY1 + 15;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const btnX1 = cardX1 + pad;
    const btnX2 = cardX2 - pad;
    const btnY1 = qrY + qrH + 15;
    const btnY2 = cardY2 - 15;

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(btnX1, btnY1, btnX2 - btnX1, btnY2 - btnY1, 10);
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const thLbl = fontSize;
    const holeRadius = 12;
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 4 + thLbl + 40;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    // Clip hole
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(newW / 2, 15 + holeRadius, holeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const qrY = pad + 30;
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, Math.floor((qrH + pad * 2) * 0.75), textSize, fontName) : textSize;
    const ribbonW = text ? Math.max(52, Math.floor(fontSize + pad * 1.5)) : Math.max(52, pad * 2);
    const newW = qrW + pad * 2 + ribbonW;
    const newH = qrH + pad * 2;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Card body with 6px overlap matching PIL card_x1 = max(0, ribbon_w - 6)
    const cardX1 = Math.max(0, ribbonW - 6);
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
    const notchD = Math.max(16, Math.floor(ribbonW * 0.35));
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, Math.floor((qrH + pad * 2) * 0.75), textSize, fontName) : textSize;
    const ribbonW = text ? Math.max(52, Math.floor(fontSize + pad * 1.5)) : Math.max(52, pad * 2);
    const newW = qrW + pad * 2 + ribbonW;
    const newH = qrH + pad * 2;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Card body with 6px overlap matching PIL card_x2 = min(new_w, new_w - ribbon_w + 6)
    const cardX2 = Math.min(newW, newW - ribbonW + 6);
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
    const notchD = Math.max(16, Math.floor(ribbonW * 0.35));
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrH - pad * 4, textSize, fontName);
    const badgeW = Math.max(50, fontSize + pad * 2);
    const badgeH = qrH - pad * 2;
    const newW = qrW + pad * 2 + badgeW;
    const newH = qrH + pad * 2;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrH - pad * 4, textSize, fontName);
    const badgeW = Math.max(50, fontSize + pad * 2);
    const badgeH = qrH - pad * 2;
    const newW = qrW + pad * 2 + badgeW;
    const newH = qrH + pad * 2;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;

    ctx.fillStyle = frameColor;
    ctx.fillRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1);

    // Scallop holes along edges (spacing 24, radius 7)
    const holeR = 7;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (let x = cardX1 + 15; x < cardX2; x += 24) {
      ctx.beginPath(); ctx.arc(x, cardY1, holeR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, cardY2, holeR, 0, Math.PI * 2); ctx.fill();
    }
    for (let y = cardY1 + 15; y < cardY2; y += 24) {
      ctx.beginPath(); ctx.arc(cardX1, y, holeR, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cardX2, y, holeR, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Inner stamp body in white matching bt
    const bt = borderThickness > 0 ? borderThickness : 6;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cardX1 + bt, cardY1 + bt, cardX2 - cardX1 - bt * 2, cardY2 - cardY1 - bt * 2);

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + bt + Math.floor((cardY2 - cardY1 - bt * 2 - labelH - qrH) / 2) + 10;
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + labelH;
    const yDiv = newH - labelH - Math.floor(pad * 1.5);

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const cutR = 16;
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
    for (let x = cardX1 + cutR + 4; x < cardX2 - cutR - 4; x += 15) {
      ctx.beginPath(); ctx.arc(x, yDiv, 3, 0, Math.PI * 2); ctx.fill();
    }

    ctx.drawImage(baseCanvas, pad * 2, cardY1 + pad);

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = frameColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, yDiv + labelH / 2 + 10);
    return out;
  }

  // 18. polaroid_photo
  if (textStyle === 'polaroid_photo') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 3;
    const newH = qrH + pad * 5 + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, 12);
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
        12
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
      ctx.lineWidth = Math.max(2, Math.floor(borderThickness / 3));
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
    const taperH = 65;
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + taperH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const yTop = pad + taperH;
    const yBottom = newH - pad;

    if (borderThickness > 0) {
      // Outer polygon in frameColor
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.moveTo(pad, yTop);
      ctx.lineTo(Math.floor(newW / 2) - 40, pad);
      ctx.lineTo(Math.floor(newW / 2) + 40, pad);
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
      ctx.lineTo(Math.floor(newW / 2) - 40 + Math.floor(bt / 2), pad + bt);
      ctx.lineTo(Math.floor(newW / 2) + 40 - Math.floor(bt / 2), pad + bt);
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
      ctx.lineTo(Math.floor(newW / 2) - 40, pad);
      ctx.lineTo(Math.floor(newW / 2) + 40, pad);
      ctx.lineTo(newW - pad, yTop);
      ctx.lineTo(newW - pad, yBottom);
      ctx.lineTo(pad, yBottom);
      ctx.closePath();
      ctx.fill();
    }

    // Tag hole
    const hx = Math.floor(newW / 2);
    const hy = pad + 24;
    const hr = 8;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.stroke();
    }

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = yTop + Math.floor((yBottom - yTop - labelH - qrH) / 2) + 10;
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
        10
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxRibbonW - 20, textSize, fontName);
    const ribbonH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + ribbonH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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
    const ry1 = cardY2 - Math.floor(ribbonH / 2) - 10;
    const ry2 = cardY2 + Math.floor(ribbonH / 2) - 10;
    const vOffset = 20;

    const shadowColor = shadeHex(frameColor, -40);
    ctx.fillStyle = shadowColor;

    // Left tail
    ctx.beginPath();
    ctx.moveTo(rx1 + 20, ry1 + 10);
    ctx.lineTo(rx1 + 20, ry2 + 10);
    ctx.lineTo(0, ry2 + 10);
    ctx.lineTo(vOffset, Math.floor((ry1 + ry2) / 2) + 10);
    ctx.lineTo(0, ry1 + 10);
    ctx.closePath();
    ctx.fill();

    // Right tail
    ctx.beginPath();
    ctx.moveTo(rx2 - 20, ry1 + 10);
    ctx.lineTo(rx2 - 20, ry2 + 10);
    ctx.lineTo(newW, ry2 + 10);
    ctx.lineTo(newW - vOffset, Math.floor((ry1 + ry2) / 2) + 10);
    ctx.lineTo(newW, ry1 + 10);
    ctx.closePath();
    ctx.fill();

    // Ribbon folds
    ctx.beginPath();
    ctx.moveTo(rx1 + 20, ry2);
    ctx.lineTo(rx1 + 20, ry2 + 10);
    ctx.lineTo(rx1 + 40, ry2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rx2 - 20, ry2);
    ctx.lineTo(rx2 - 20, ry2 + 10);
    ctx.lineTo(rx2 - 40, ry2);
    ctx.closePath();
    ctx.fill();

    // Main ribbon banner
    ctx.fillStyle = frameColor;
    ctx.fillRect(rx1 + 20, ry1, rx2 - rx1 - 40, ry2 - ry1);

    if (borderThickness > 0) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, Math.floor(borderThickness / 4));
      ctx.strokeRect(rx1 + 20, ry1, rx2 - rx1 - 40, ry2 - ry1);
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const thLbl = fontSize;
    const labelH = thLbl + pad * 2 + 40;
    const newH = qrH + pad * 4 + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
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

    const barY1 = qrY + qrH + 15;
    const barY2 = cardY2 - pad - thLbl - 15;
    if (barY2 > barY1) {
      ctx.fillStyle = '#000000';
      let bx = cardX1 + pad;
      while (bx < cardX2 - pad) {
        const bw = (bx % 5) + 2;
        if (bx + bw > cardX2 - pad) break;
        ctx.fillRect(bx, barY1, bw, barY2 - barY1);
        bx += bw + 4;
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
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const bt = borderThickness > 0 ? borderThickness : 6;
    const cardY2Outer = newH - pad;

    // Three trailing thought cloud circles at bottom left
    const c1Cx = pad + 40; const c1Cy = cardY2Outer - 25;
    const c2Cx = pad + 20; const c2Cy = cardY2Outer - 5;
    const c3Cx = pad + 5;  const c3Cy = cardY2Outer + 8;

    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.arc(c1Cx, c1Cy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c2Cx, c2Cy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c3Cx, c3Cy, 6, 0, Math.PI * 2); ctx.fill();

    const bt1 = Math.min(bt, 12);
    const bt2 = Math.min(bt, 8);
    const bt3 = Math.min(bt, 4);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(c1Cx, c1Cy, Math.max(1, 15 - bt1), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c2Cx, c2Cy, Math.max(1, 10 - bt2), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(c3Cx, c3Cy, Math.max(1, 6 - bt3), 0, Math.PI * 2); ctx.fill();

    // Main puffy cloud silhouette
    const cardX1 = pad * 2;
    const cardY1 = pad + 40;
    const cardX2 = newW - pad * 2;
    const cardY2 = newH - pad;

    ctx.fillStyle = frameColor;
    // Left puff
    ctx.beginPath(); ctx.ellipse(cardX1, cardY1 + 50, 50, 50, 0, 0, Math.PI * 2); ctx.fill();
    // Right puff
    ctx.beginPath(); ctx.ellipse(cardX2, cardY1 + 50, 50, 50, 0, 0, Math.PI * 2); ctx.fill();
    // Top tall puff
    ctx.beginPath(); ctx.ellipse(newW / 2, cardY1 + 30, 65, 65, 0, 0, Math.PI * 2); ctx.fill();
    // Base card
    ctx.beginPath(); ctx.roundRect(cardX1, cardY1 + 25, cardX2 - cardX1, cardY2 - cardY1 - 25, 15); ctx.fill();

    // Inner white cloud to merge puffs
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(cardX1, cardY1 + 50, Math.max(1, 50 - bt), Math.max(1, 50 - bt), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cardX2, cardY1 + 50, Math.max(1, 50 - bt), Math.max(1, 50 - bt), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW / 2, cardY1 + 30, Math.max(1, 65 - bt), Math.max(1, 65 - bt), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(cardX1 + bt, cardY1 + 25 + bt, cardX2 - cardX1 - bt * 2, cardY2 - cardY1 - 25 - bt * 2, Math.max(0, 15 - bt)); ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + 25 + Math.floor((cardY2 - cardY1 - 25 - labelH - qrH) / 2) + 10;
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = cardY2 - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cardX1 + bt, lblY1 - Math.floor(bt / 2), cardX2 - cardX1 - bt * 2, labelH, Math.max(0, 15 - bt));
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
    const shackleThick = 30;
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 4 + shackleR + 60;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const silver = 'rgb(180, 180, 190)';
    const cx = Math.floor(newW / 2);
    const cy = shackleR + 20;

    // Shackle arch
    ctx.fillStyle = silver;
    ctx.beginPath();
    ctx.arc(cx, cy, shackleR, Math.PI, 0);
    ctx.arc(cx, cy, shackleR - shackleThick, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();

    // Shackle straight legs
    ctx.fillRect(cx - shackleR, cy, shackleThick, 40);
    ctx.fillRect(cx + shackleR - shackleThick, cy, shackleThick, 40);

    const bodyY1 = cy + 30;
    const bodyY2 = newH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pad, bodyY1, newW - pad * 2, bodyY2 - bodyY1, 20);
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = bodyY1 + pad;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const dummyCtx = document.createElement('canvas').getContext('2d')!;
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
    const envelopeH = 100;
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + envelopeH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Peeking card
    const cardX1 = pad * 2;
    const cardY1 = pad;
    const cardX2 = newW - pad * 2;
    const cardY2 = pad + qrH + 40;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, 10);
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
        10
      );
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, pad * 2, pad + 20);

    // Envelope pocket
    const envX1 = pad;
    const envY1 = cardY2 - 20;
    const envX2 = newW - pad;
    const envY2 = newH - pad;

    ctx.fillStyle = frameColor;
    ctx.fillRect(envX1, envY1, envX2 - envX1, envY2 - envY1);

    // White triangular flap lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(envX1, envY1);
    ctx.lineTo(newW / 2, envY1 + 45);
    ctx.lineTo(envX1, envY2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(envX2, envY1);
    ctx.lineTo(newW / 2, envY1 + 45);
    ctx.lineTo(envX2, envY2);
    ctx.stroke();

    // Wax seal
    const waxX = Math.floor(newW / 2);
    const waxY = envY1 + 40;
    ctx.fillStyle = '#d35400';
    ctx.beginPath(); ctx.arc(waxX, waxY, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(waxX, waxY, 10, 0, (3 * Math.PI) / 2); ctx.stroke();

    const lblY1 = envY2 - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(envX1 + borderThickness, lblY1, envX2 - envX1 - borderThickness * 2, labelH, 10);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    return out;
  }

  // 25. coffee_cup
  if (textStyle === 'coffee_cup') {
    const cupW = 90;
    const newW = qrW + pad * 4 + cupW;
    const maxBagW = qrW + pad * 2;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxBagW - 20, textSize, fontName) : textSize;
    const bagH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + bagH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const bagX1 = pad + cupW;
    const bagY1 = pad + 20;
    const bagX2 = newW - pad;
    const bagY2 = newH - pad;

    // 1. Main Bag body
    if (borderThickness > 0) {
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(bagX1, bagY1, bagX2 - bagX1, bagY2 - bagY1, cornerRadius);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(
        bagX1 + borderThickness,
        bagY1 + borderThickness,
        bagX2 - bagX1 - borderThickness * 2,
        bagY2 - bagY1 - borderThickness * 2,
        Math.max(0, cornerRadius - borderThickness)
      );
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(bagX1, bagY1, bagX2 - bagX1, bagY2 - bagY1, cornerRadius);
      ctx.fill();
    }

    // Top paper bag fold
    const foldY = bagY1 + 15;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(bagX1 + borderThickness, bagY1 + borderThickness);
    ctx.lineTo(bagX2 - borderThickness, bagY1 + borderThickness);
    ctx.lineTo(bagX2 - 15 - borderThickness, foldY);
    ctx.lineTo(bagX1 + 15 + borderThickness, foldY);
    ctx.closePath();
    ctx.fill();

    // Paste QR Code on the bag
    ctx.drawImage(baseCanvas, bagX1 + pad, bagY1 + pad + 10);

    // 2. Takeaway paper cup on the left matching Python
    const cxC = pad + Math.floor(cupW / 2) - 10;
    const cyC = Math.floor(newH / 2) + 10;
    const cupY1 = cyC - 50;
    const cupY2 = cyC + 60;
    const cupTx = 30;
    const cupBx = 20;

    // Cup body (white fill)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cxC - cupTx, cupY1);
    ctx.lineTo(cxC + cupTx, cupY1);
    ctx.lineTo(cxC + cupBx, cupY2);
    ctx.lineTo(cxC - cupBx, cupY2);
    ctx.closePath();
    ctx.fill();

    // Cup sleeve (frame color)
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(cxC - 26, cyC - 20);
    ctx.lineTo(cxC + 26, cyC - 20);
    ctx.lineTo(cxC + 23, cyC + 20);
    ctx.lineTo(cxC - 23, cyC + 20);
    ctx.closePath();
    ctx.fill();

    // Cup outline
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cxC - cupTx, cupY1);
    ctx.lineTo(cxC + cupTx, cupY1);
    ctx.lineTo(cxC + cupBx, cupY2);
    ctx.lineTo(cxC - cupBx, cupY2);
    ctx.closePath();
    ctx.stroke();

    // Cup lid
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cxC - cupTx - 4, cupY1 - 10, (cupTx + 4) * 2, 10, 4);
    ctx.fill();

    // Cup sip tab
    ctx.fillRect(cxC - 6, cupY1 - 15, 12, 5);

    // 3. Label text at the bottom of the bag
    if (text) {
      const lblY1 = bagY2 - bagH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(
        bagX1 + borderThickness,
        lblY1 - Math.floor(borderThickness / 2),
        bagX2 - bagX1 - borderThickness * 2,
        bagH - Math.floor(borderThickness / 2),
        Math.max(0, cornerRadius - borderThickness)
      );
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, (bagX1 + bagX2) / 2, lblY1 + bagH / 2);
    }

    return out;
  }

  // 26. coffee_mug
  if (textStyle === 'coffee_mug') {
    const handleW = 60;
    const newW = qrW + pad * 4 + handleW;
    const maxLabelW = qrW + pad * 2;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const mugX1 = pad;
    const mugY1 = pad;
    const mugX2 = newW - pad - handleW;
    const mugY2 = newH - pad;

    // Handle
    const hx1 = mugX2 - 10;
    const hx2 = newW - pad;
    const hy1 = pad + 80;
    const hy2 = mugY2 - 80;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(hx1, hy1, hx2 - hx1, hy2 - hy1, 25);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.roundRect(hx1, hy1 + 18, hx2 - hx1 - 18, hy2 - hy1 - 36, 15);
    ctx.fill();
    ctx.restore();

    // Mug body
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(mugX1, mugY1, mugX2 - mugX1, mugY2 - mugY1, cornerRadius);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        mugX1 + borderThickness / 2,
        mugY1 + borderThickness / 2,
        mugX2 - mugX1 - borderThickness,
        mugY2 - mugY1 - borderThickness,
        cornerRadius
      );
      ctx.stroke();
    }

    const qrX = mugX1 + Math.floor((mugX2 - mugX1 - qrW) / 2);
    const qrY = mugY1 + Math.floor((mugY2 - mugY1 - labelH - qrH) / 2) + 10;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblY1 = mugY2 - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(mugX1 + borderThickness, lblY1, mugX2 - mugX1 - borderThickness * 2, labelH, 10);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, (mugX1 + mugX2) / 2, lblY1 + labelH / 2);
    return out;
  }

  // 27. drink_cup
  if (textStyle === 'drink_cup') {
    const strawH = Math.floor(qrH * 0.18);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4.5;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + strawH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Straw
    const sx = Math.floor(newW / 2);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(sx, strawH + pad);
    ctx.lineTo(sx, pad * 2);
    ctx.lineTo(sx - 30, pad);
    ctx.stroke();

    // Cup body
    const yTop = strawH + pad * 2;
    const yBottom = newH - pad;
    const ptTL: [number, number] = [pad, yTop];
    const ptTR: [number, number] = [newW - pad, yTop];
    const ptBR: [number, number] = [newW - pad * 2, yBottom];
    const ptBL: [number, number] = [pad * 2, yBottom];

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(...ptTL); ctx.lineTo(...ptTR); ctx.lineTo(...ptBR); ctx.lineTo(...ptBL);
    ctx.closePath();
    ctx.fill();

    // Liquid fill (semi-transparent)
    const yLiquid = yTop + Math.floor((yBottom - yTop) * 0.25);
    const liqLX = pad + Math.floor((ptBL[0] - ptTL[0]) * 0.25);
    const liqRX = newW - pad - Math.floor((ptTR[0] - ptBR[0]) * 0.25);
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.35);
    ctx.beginPath();
    ctx.moveTo(liqLX, yLiquid); ctx.lineTo(liqRX, yLiquid); ctx.lineTo(...ptBR); ctx.lineTo(...ptBL);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = borderThickness > 0 ? borderThickness : 8;
    ctx.beginPath();
    ctx.moveTo(...ptTL); ctx.lineTo(...ptTR); ctx.lineTo(...ptBR); ctx.lineTo(...ptBL);
    ctx.closePath();
    ctx.stroke();

    // Rim of cup
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pad - 10, yTop - 5, newW - (pad - 10) * 2, 15, 6);
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = yTop + Math.floor((yBottom - yTop - labelH - qrH) / 2);

    const cardP = 10;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - cardP, qrY - cardP, qrW + cardP * 2, qrH + cardP * 2, 12);
    ctx.fill();

    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblW = Math.max(ctx.measureText(text).width + pad * 2, newW - pad * 4.5);
    const lblX1 = Math.floor((newW - lblW) / 2);
    const lblY1 = yBottom - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(lblX1, lblY1, lblW, labelH, 10);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    return out;
  }

  // 28. food_dome
  if (textStyle === 'food_dome') {
    const domeH = Math.floor(qrH * 0.15);
    const newW = qrW + pad * 4;
    const maxDomeW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxDomeW - 20, textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + domeH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const yPlatter = newH - pad - labelH - 15;
    const domeY1 = pad + domeH;
    const domeY2 = yPlatter;
    const domeRx = (newW - pad * 2) / 2;
    const domeRy = (domeY2 + 20 - domeY1) / 2;
    const domeCy = (domeY1 + domeY2 + 20) / 2;

    // Semi-transparent dome fill matching PIL alpha 60
    ctx.fillStyle = hexToRgbaStr(frameColor, 60 / 255);
    ctx.beginPath();
    ctx.ellipse(newW / 2, domeCy, domeRx, domeRy, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Dome arc outline
    const bt = borderThickness > 0 ? borderThickness : 6;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath();
    ctx.ellipse(newW / 2, domeCy, domeRx, domeRy, 0, Math.PI, 0);
    ctx.stroke();

    // Knob on top of dome
    const knobR = 14;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(newW / 2, domeY1 + 4, knobR, 0, Math.PI * 2);
    ctx.fill();

    // Platter base
    ctx.beginPath();
    ctx.roundRect(pad - 15, yPlatter, newW - (pad - 15) * 2, 16, 8);
    ctx.fill();

    // QR Backing Card
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = domeY1 + Math.floor((yPlatter - domeY1 - qrH) / 2) + 10;
    const cardP = 10;
    const cx1 = qrX - cardP;
    const cy1 = qrY - cardP;
    const cw = qrW + cardP * 2;
    const ch = qrH + cardP * 2;

    if (borderThickness > 0) {
      const btHalf = Math.max(2, Math.floor(borderThickness / 2));
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cx1, cy1, cw, ch, 12);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(cx1 + btHalf, cy1 + btHalf, cw - btHalf * 2, ch - btHalf * 2, Math.max(0, 12 - btHalf));
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(cx1, cy1, cw, ch, 12);
      ctx.fill();
    }

    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = yPlatter + 25;
      const lblY2 = newH - pad;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(pad + 10, lblY1, newW - (pad + 10) * 2, lblY2 - lblY1, 10);
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, (lblY1 + lblY2) / 2);
    }

    return out;
  }

  // 29. menu_board
  if (textStyle === 'menu_board') {
    const boardH = qrH + pad * 2;
    const boardW = qrW + pad * 2;
    const legW = pad;
    const legH = pad * 2;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, boardW - pad, textSize, fontName);
    const plankH = fontSize + pad * 2;
    const newW = boardW + legW * 2;
    const newH = boardH + plankH + legH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Wooden legs
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(legW, 0); ctx.lineTo(legW * 2, 0); ctx.lineTo(legW, newH); ctx.lineTo(0, newH);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(newW - legW * 2, 0); ctx.lineTo(newW - legW, 0); ctx.lineTo(newW, newH); ctx.lineTo(newW - legW, newH);
    ctx.closePath();
    ctx.fill();

    // Chalkboard base
    const boardX1 = legW;
    const boardY1 = plankH;
    const boardX2 = newW - legW;
    const boardY2 = boardY1 + boardH;
    ctx.fillStyle = '#282828';
    ctx.fillRect(boardX1, boardY1, boardX2 - boardX1, boardY2 - boardY1);

    // Plank header
    ctx.fillStyle = frameColor;
    ctx.fillRect(0, 0, newW, plankH);

    ctx.drawImage(baseCanvas, boardX1 + pad, boardY1 + pad);

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, plankH / 2);
    return out;
  }

  // 30. wine_glass
  if (textStyle === 'wine_glass') {
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad : pad;
    const bowlW = qrW + pad * 4;
    const bowlH = qrH + pad * 2 + lblH;
    const stemW = pad;
    const stemH = pad * 4;
    const baseW = Math.floor(bowlW / 2);
    const newW = bowlW;
    const newH = bowlH + stemH + pad;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Wine inside the bowl (top half of ellipse from y=bowlH up to y=0 matching PIL chord)
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.ellipse(newW / 2, bowlH, newW / 2, bowlH, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Stem
    ctx.fillRect(Math.floor((newW - stemW) / 2), bowlH - pad, stemW, stemH + pad);

    // Base
    const bx1 = Math.floor((newW - baseW) / 2);
    const bx2 = bx1 + baseW;
    const by1 = bowlH + stemH;
    const by2 = by1 + pad;
    ctx.beginPath();
    ctx.moveTo(bx1, by2);
    ctx.lineTo(bx2, by2);
    ctx.lineTo(Math.floor(newW / 2) + Math.floor(stemW / 2), by1);
    ctx.lineTo(Math.floor(newW / 2) - Math.floor(stemW / 2), by1);
    ctx.closePath();
    ctx.fill();

    // White QR base
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(pad, pad + lblH, newW - pad * 2, bowlH - pad * 2 - lblH, cornerRadius);
    ctx.fill();

    ctx.drawImage(baseCanvas, pad * 2, pad + lblH + Math.floor(pad / 2));

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, pad + lblH / 2);
    }

    return out;
  }

  // 31. burger_shape
  if (textStyle === 'burger_shape') {
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad : pad;
    const bunTopH = lblH + pad * 2;
    const bunBottomH = pad * 3;
    const pattyH = pad;
    const lettuceH = Math.floor(pad / 2);
    const newW = qrW + pad * 4;
    const qrAreaH = qrH + pad * 2;
    const newH = bunTopH + lettuceH + pattyH + qrAreaH + bunBottomH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Top Bun (top half of ellipse of height bunTopH matching PIL chord)
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.ellipse(newW / 2, bunTopH, newW / 2, bunTopH, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Lettuce (green shade matching PIL: r-40, g+40, b-40)
    const ly = bunTopH;
    const [fcR, fcG, fcB] = hexToRgb(frameColor);
    const letR = Math.max(0, fcR - 40);
    const letG = Math.min(255, fcG + 40);
    const letB = Math.max(0, fcB - 40);
    ctx.fillStyle = `rgb(${letR}, ${letG}, ${letB})`;
    ctx.fillRect(Math.floor(pad / 2), ly, newW - pad, lettuceH);

    // Patty (shade matching PIL: r-80, g-80, b-80)
    const py = ly + lettuceH;
    const patR = Math.max(0, fcR - 80);
    const patG = Math.max(0, fcG - 80);
    const patB = Math.max(0, fcB - 80);
    ctx.fillStyle = `rgb(${patR}, ${patG}, ${patB})`;
    ctx.beginPath();
    ctx.roundRect(pad, py, newW - pad * 2, pattyH, Math.floor(pattyH / 2));
    ctx.fill();

    // White QR area
    const qy = py + pattyH;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pad * 2, qy, newW - pad * 4, qrAreaH);

    ctx.drawImage(baseCanvas, pad * 2, qy + pad);

    // Bottom bun
    const by = qy + qrAreaH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pad, by, newW - pad * 2, bunBottomH, cornerRadius);
    ctx.fill();

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, bunTopH - lblH / 2 - Math.floor(pad / 4));
    }

    return out;
  }

  // 32. plate_fork_knife
  if (textStyle === 'plate_fork_knife') {
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW * 1.5, textSize, fontName);
    const lblH = fontSize + pad * 2;
    const plateD = Math.max(qrW + pad * 4, qrH + pad * 4);
    const utensilW = pad * 2;
    const newW = plateD + utensilW * 2 + pad * 2;
    const newH = plateD + lblH + pad;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Top banner
    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(Math.floor((newW - tw) / 2) - pad, 0, tw + pad * 2, lblH, cornerRadius);
    ctx.fill();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblH / 2);

    // Plate
    const px1 = utensilW + pad;
    const py1 = lblH + pad;
    const pcx = px1 + plateD / 2;
    const pcy = py1 + plateD / 2;
    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.arc(pcx, pcy, plateD / 2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(pcx, pcy, plateD / 2 - pad, 0, Math.PI * 2); ctx.fill();

    ctx.drawImage(baseCanvas, px1 + (plateD - qrW) / 2, py1 + (plateD - qrH) / 2);

    // Fork (left)
    const fx = Math.floor(pad / 2);
    ctx.fillStyle = frameColor;
    ctx.fillRect(fx + Math.floor(utensilW / 2) - 2, py1 + utensilW, 4, plateD - utensilW * 2);
    ctx.fillRect(fx, py1, utensilW, utensilW);

    // Knife (right)
    const kx = px1 + plateD + Math.floor(pad / 2);
    ctx.fillRect(kx + Math.floor(utensilW / 2) - 2, py1 + utensilW, 4, plateD - utensilW * 2);
    ctx.beginPath();
    ctx.moveTo(kx + Math.floor(utensilW / 2), py1);
    ctx.lineTo(kx + utensilW, py1 + utensilW);
    ctx.lineTo(kx + Math.floor(utensilW / 2), py1 + utensilW);
    ctx.closePath();
    ctx.fill();

    return out;
  }

  // 33. coffee_bean
  if (textStyle === 'coffee_bean') {
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const lblH = fontSize + pad * 2;
    const newW = Math.floor((qrW + pad * 4) * 1.2);
    const newH = Math.floor((qrH + lblH + pad * 6) * 1.2);

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Bean oval
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.ellipse(newW / 2, newH / 2, newW / 2, newH / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crease
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(Math.floor((newW - pad) / 2), 0, pad, newH);

    // White QR base
    const qx1 = Math.floor((newW - qrW) / 2) - pad;
    const qy1 = Math.floor((newH - qrH - lblH) / 2) - pad;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qx1, qy1, qrW + pad * 2, qrH + pad * 2, cornerRadius);
    ctx.fill();

    ctx.drawImage(baseCanvas, qx1 + pad, qy1 + pad);

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, qy1 + qrH + pad * 2 + lblH / 2);
    return out;
  }

  // 34. sushi_roll
  if (textStyle === 'sushi_roll') {
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const lblH = fontSize + pad * 2;
    const newW = qrW + pad * 6;
    const newH = qrH + pad * 6 + lblH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Nori seaweed
    const noriR = Math.max(cornerRadius, 40);
    ctx.fillStyle = '#141e14';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH - lblH, noriR);
    ctx.fill();

    // Rice
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(pad, pad, newW - pad * 2, newH - lblH - pad * 2, noriR - pad);
    ctx.fill();

    // Filling accents
    const accentS = Math.floor(pad * 1.5);
    ctx.fillStyle = '#ff7f50'; // Salmon
    ctx.fillRect(pad * 2, pad * 2, accentS, accentS);
    ctx.fillStyle = '#adff2f'; // Avocado
    ctx.fillRect(newW - pad * 2 - accentS, pad * 2, accentS, accentS);

    const qx = Math.floor((newW - qrW) / 2);
    const qy = Math.floor((newH - lblH - qrH) / 2);
    ctx.drawImage(baseCanvas, qx, qy);

    // Soy sauce tag below
    const tw = ctx.measureText(text).width;
    const tagX1 = Math.floor((newW - tw - pad * 2) / 2);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(tagX1, newH - lblH - pad, tw + pad * 2, lblH + pad, 8);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, newH - lblH / 2);
    return out;
  }

  // 35. beer_mug
  if (textStyle === 'beer_mug') {
    const foamH = 60;
    const mugW = qrW + pad * 4;
    const mugH = qrH + pad * 2;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, mugW - 20, textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const fullW = mugW + 100;
    const fullH = foamH + mugH + labelH + 20;

    const out = document.createElement('canvas');
    out.width = fullW;
    out.height = fullH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const mugX = 20;
    const mugY = foamH;

    // Handle (right side) matching PIL width of 80 (handleX - 20 to handleX + 60)
    const handleW = 60;
    const handleH = mugH - 40;
    const handleX = mugX + mugW;
    const handleY = mugY + 30;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.roundRect(handleX - 20, handleY, handleW + 20, handleH, 20);
    ctx.stroke();

    // Mug body
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mugX, mugY, mugW, mugH);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(mugX, mugY, mugW, mugH);

    // Base/Text Area
    const baseY1 = mugY + mugH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(mugX, baseY1, mugW, labelH, 10);
    ctx.fill();
    ctx.fillRect(mugX, baseY1, mugW, 10);

    ctx.drawImage(baseCanvas, mugX + pad * 2, mugY + pad);

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, mugX + mugW / 2, baseY1 + labelH / 2);
    }

    // Frothy foam on top
    const foamCircles: [number, number, number][] = [
      [mugX - 10, mugY - 20, 50],
      [mugX + 20, mugY - 40, 70],
      [mugX + 70, mugY - 50, 90],
      [mugX + 130, mugY - 40, 80],
      [mugX + mugW - 50, mugY - 30, 60],
      [mugX - 20, mugY + 10, 40],
      [mugX + mugW - 20, mugY + 10, 30],
    ];
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 6;
    for (const [fx, fy, fsize] of foamCircles) {
      ctx.beginPath();
      ctx.arc(fx + fsize / 2, fy + fsize / 2, fsize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Clean inner overlap (reduced by 6px matching PIL ellipse inset)
    for (const [fx, fy, fsize] of foamCircles) {
      ctx.beginPath();
      ctx.arc(fx + fsize / 2, fy + fsize / 2, fsize / 2 - 6, 0, Math.PI * 2);
      ctx.fill();
    }

    return out;
  }

  // 36. ice_cream_cone
  if (textStyle === 'ice_cream_cone') {
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad * 2 : pad * 2;
    const scoopD = Math.max(qrW, qrH) + pad * 4;
    const coneH = qrH * 1.5;
    const newW = scoopD;
    const newH = scoopD + Math.floor(coneH);

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Cone (Tan triangle matching PIL cy1 = scoop_d - padding * 2)
    const cy1 = scoopD - pad * 2;
    ctx.fillStyle = '#d2b48c';
    ctx.beginPath();
    ctx.moveTo(pad, cy1);
    ctx.lineTo(newW - pad, cy1);
    ctx.lineTo(newW / 2, newH);
    ctx.closePath();
    ctx.fill();

    // Scoop (Circle)
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(newW / 2, scoopD / 2, scoopD / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(newW / 2, scoopD / 2, scoopD / 2 - pad, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(baseCanvas, (newW - qrW) / 2, (scoopD - qrH) / 2);

    // Banner across intersection
    if (text) {
      const banY1 = scoopD - Math.floor(lblH / 2);
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(0, banY1, newW, lblH, 8);
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, banY1 + lblH / 2);
    }

    return out;
  }

  // 37. tea_pot
  if (textStyle === 'tea_pot') {
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad * 2 : pad * 2;
    const potW = qrW + pad * 4;
    const potH = qrH + pad * 4;
    const spoutW = pad * 3;
    const handleW = pad * 3;
    const newW = potW + spoutW + handleW;
    const newH = potH + pad * 2 + (text ? lblH : 0);

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Handle (left) matching PIL ellipse [(0, pot_h // 3), (handle_w * 2, pot_h)]
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = pad;
    ctx.beginPath();
    ctx.ellipse(handleW, (Math.floor(potH / 3) + potH) / 2, handleW, (potH - Math.floor(potH / 3)) / 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Spout (right)
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(handleW + potW - pad, Math.floor(potH / 2));
    ctx.lineTo(newW, Math.floor(potH / 3));
    ctx.lineTo(newW - pad, Math.floor(potH / 3) + pad);
    ctx.lineTo(handleW + potW - pad, Math.floor(potH / 2) + pad * 2);
    ctx.closePath();
    ctx.fill();

    // Pot Body
    ctx.beginPath();
    ctx.ellipse(handleW + potW / 2, pad * 2 + potH / 2, potW / 2, potH / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(handleW + potW / 2, pad * 2 + potH / 2, potW / 2 - pad, potH / 2 - pad, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lid (top half of ellipse matching PIL chord [(handle_w + pot_w // 4, 0), (handle_w + pot_w - pot_w // 4, pad * 4)])
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.ellipse(handleW + potW / 2, pad * 2, potW / 4, pad * 2, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.drawImage(baseCanvas, handleW + pad * 2, pad * 4);

    if (text) {
      const by1 = potH + pad;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(handleW + pad, by1, potW - pad * 2, lblH, 10);
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, handleW + potW / 2, by1 + lblH / 2);
    }

    return out;
  }

  // 38. hot_soup_bowl
  if (textStyle === 'hot_soup_bowl') {
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad * 2 : pad * 2;
    const bowlW = qrW + pad * 6;
    const bowlH = qrH + pad * 4;
    const steamH = pad * 3;
    const newW = bowlW;
    const newH = bowlH + steamH + lblH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Steam lines
    ctx.strokeStyle = 'rgba(200, 200, 200, 0.8)';
    ctx.lineWidth = Math.max(2, Math.floor(pad / 2));
    for (let i = -1; i <= 1; i++) {
      const sx = newW / 2 + i * pad * 2;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + pad, Math.floor(steamH / 2));
      ctx.lineTo(sx, steamH);
      ctx.stroke();
    }

    // Outer Bowl (bottom half of ellipse matching PIL chord)
    const bowlCy = steamH + pad;
    const bowlRx = bowlW / 2;
    const bowlRy = bowlH - pad;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.ellipse(newW / 2, bowlCy, bowlRx, bowlRy, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    // Inner Bowl (white)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(newW / 2, bowlCy, bowlRx - pad, bowlRy - pad, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.drawImage(baseCanvas, (newW - qrW) / 2, steamH + pad * 2);

    if (text) {
      const by1 = steamH + bowlH - pad * 2;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(pad * 2, by1, newW - pad * 4, lblH, 10);
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, by1 + lblH / 2);
    }

    return out;
  }

  // 39. shopping_bag
  if (textStyle === 'shopping_bag') {
    const handleH = 70;
    const newW = qrW + pad * 4;
    const maxBagW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxBagW - 20, textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + handleH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Handle (single thick arc at the top matching PIL)
    const handleRx = 60;
    const handleRy = (handleH + 10) / 2;
    const handleCy = pad + handleRy;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.ellipse(newW / 2, handleCy, handleRx, handleRy, 0, Math.PI, 0);
    ctx.stroke();

    // Bag body
    const bagY1 = pad + handleH;
    const bagY2 = newH - pad;

    if (borderThickness > 0) {
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(pad, bagY1, newW - pad * 2, bagY2 - bagY1, cornerRadius);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(
        pad + borderThickness,
        bagY1 + borderThickness,
        newW - pad * 2 - borderThickness * 2,
        bagY2 - bagY1 - borderThickness * 2,
        Math.max(0, cornerRadius - borderThickness)
      );
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(pad, bagY1, newW - pad * 2, bagY2 - bagY1, cornerRadius);
      ctx.fill();
    }

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = bagY1 + Math.floor((bagY2 - bagY1 - labelH - qrH) / 2) + 5;
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = bagY2 - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(
        pad + borderThickness,
        lblY1 - Math.floor(borderThickness / 2),
        newW - pad * 2 - borderThickness * 2,
        labelH - Math.floor(borderThickness / 2),
        Math.max(0, cornerRadius - borderThickness)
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

  // 40. vinyl_record
  if (textStyle === 'vinyl_record') {
    const sleeveW = qrW + pad * 4;
    const recordExt = Math.floor(qrW / 2) + 20;
    const newW = sleeveW + recordExt;
    const maxLabelW = sleeveW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // 1. Vinyl record peeking out on right
    const rx = sleeveW + 10;
    const ry = pad + Math.floor(qrH / 2) + 10;
    const rr = Math.floor(qrH / 2) + 20;

    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 2;
    for (let offset = 12; offset < rr - 15; offset += 12) {
      ctx.beginPath();
      ctx.arc(rx, ry, rr - offset, 0, Math.PI * 2);
      ctx.stroke();
    }

    const sr = Math.floor(rr / 3);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(rx, ry, sr, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(rx, ry, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 2. Sleeve
    const sx1 = pad;
    const sy1 = pad;
    const sx2 = sleeveW - pad;
    const sy2 = newH - pad;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(sx1, sy1, sx2 - sx1, sy2 - sy1, 15);
    ctx.fill();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.roundRect(
        sx1 + borderThickness / 2,
        sy1 + borderThickness / 2,
        sx2 - sx1 - borderThickness,
        sy2 - sy1 - borderThickness,
        15
      );
      ctx.stroke();
    }

    // Cutout notch on right edge
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.ellipse(sx2, (sy1 + sy2) / 2, 25, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.beginPath();
      ctx.ellipse(sx2, (sy1 + sy2) / 2, 25, 40, 0, Math.PI / 2, (3 * Math.PI) / 2);
      ctx.stroke();
    }

    const qrX = sx1 + Math.floor((sx2 - sx1 - qrW) / 2);
    const qrY = sy1 + Math.floor((sy2 - sy1 - labelH - qrH) / 2) + 10;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblY1 = sy2 - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(sx1 + borderThickness, lblY1, sx2 - sx1 - borderThickness * 2, labelH, 10);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, (sx1 + sx2) / 2, lblY1 + labelH / 2);
    return out;
  }

  // 41. security_shield
  if (textStyle === 'security_shield') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + labelH + 30;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const yTop = pad + 25;
    const yBottom = newH - pad;
    const bt = borderThickness > 0 ? borderThickness : 8;

    // Outer shield solid in frame color
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(newW / 2, pad);
    ctx.lineTo(newW - pad, yTop);
    ctx.lineTo(newW - pad, yBottom - 45);
    ctx.lineTo(newW / 2, yBottom);
    ctx.lineTo(pad, yBottom - 45);
    ctx.lineTo(pad, yTop);
    ctx.closePath();
    ctx.fill();

    // Inner white shield
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(newW / 2, pad + bt);
    ctx.lineTo(newW - pad - bt, yTop + Math.floor(bt / 2));
    ctx.lineTo(newW - pad - bt, yBottom - 45 - Math.floor(bt / 2));
    ctx.lineTo(newW / 2, yBottom - bt);
    ctx.lineTo(pad + bt, yBottom - 45 - Math.floor(bt / 2));
    ctx.lineTo(pad + bt, yTop + Math.floor(bt / 2));
    ctx.closePath();
    ctx.fill();

    // Checkmark badge at top center
    const badgeX = Math.floor(newW / 2);
    const badgeY = pad + 15;
    const brr = 14;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, brr, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = textColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(badgeX - 6, badgeY);
    ctx.lineTo(badgeX - 2, badgeY + 4);
    ctx.lineTo(badgeX + 6, badgeY - 4);
    ctx.stroke();

    // Paste QR
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = yTop + Math.floor((yBottom - yTop - labelH - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Label V-banner at bottom inside the shield
    if (text) {
      const lblY1 = yBottom - 45 - Math.floor(bt / 2) - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.moveTo(pad + bt, lblY1);
      ctx.lineTo(newW - pad - bt, lblY1);
      ctx.lineTo(newW - pad - bt, yBottom - 45 - Math.floor(bt / 2));
      ctx.lineTo(newW / 2, yBottom - bt);
      ctx.lineTo(pad + bt, yBottom - 45 - Math.floor(bt / 2));
      ctx.closePath();
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    }

    return out;
  }

  // 42. laptop_mockup
  if (textStyle === 'laptop_mockup') {
    const deckH = 30;
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + deckH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const screenX1 = pad;
    const screenY1 = pad;
    const screenX2 = newW - pad;
    const screenY2 = newH - pad - deckH - labelH;

    // Dark screen bezel
    ctx.fillStyle = '#1e1e1e';
    ctx.beginPath();
    ctx.roundRect(screenX1, screenY1, screenX2 - screenX1, screenY2 - screenY1, 15);
    ctx.fill();

    // White display content area
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(screenX1 + 10, screenY1 + 10, screenX2 - screenX1 - 20, screenY2 - screenY1 - 20, 10);
    ctx.fill();

    // Camera dot
    ctx.fillStyle = '#333333';
    ctx.beginPath();
    ctx.arc(newW / 2, screenY1 + 6, 2, 0, Math.PI * 2);
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = screenY1 + Math.floor((screenY2 - screenY1 - qrH) / 2) + 4;
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Aluminum keyboard deck
    const deckY1 = screenY2;
    const deckY2 = deckY1 + deckH;
    ctx.fillStyle = '#d2d2d2';
    ctx.beginPath();
    ctx.moveTo(screenX1 - 15, deckY2);
    ctx.lineTo(screenX2 + 15, deckY2);
    ctx.lineTo(screenX2, deckY1);
    ctx.lineTo(screenX1, deckY1);
    ctx.closePath();
    ctx.fill();

    // Thumb groove notch
    ctx.fillStyle = '#333333';
    ctx.beginPath();
    ctx.roundRect(newW / 2 - 25, deckY1, 50, 6, 3);
    ctx.fill();

    // Text banner below deck
    const lblY1 = deckY2 + 10;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pad + borderThickness, lblY1, newW - (pad + borderThickness) * 2, labelH, 10);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    return out;
  }

  // 43. chef_hat
  if (textStyle === 'chef_hat') {
    const puffH = 70;
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + puffH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad + puffH;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;
    const cyPuff = pad + 40;
    const bt = borderThickness > 0 ? borderThickness : 6;

    // 1. Chef hat outer puffs
    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.ellipse(pad + 65, cyPuff + 15, 40, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW - pad - 65, cyPuff + 15, 40, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW / 2, pad + 45, 50, 45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, cornerRadius); ctx.fill();

    // 2. Inner white areas
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(pad + 65, cyPuff + 15, 40 - bt, 40 - bt, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW - pad - 65, cyPuff + 15, 40 - bt, 40 - bt, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW / 2, pad + 45, 50 - bt, 45 - bt, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.roundRect(
      cardX1 + bt,
      cardY1 + bt,
      cardX2 - cardX1 - bt * 2,
      cardY2 - cardY1 - bt * 2,
      Math.max(0, cornerRadius - bt)
    );
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + Math.floor((cardY2 - cardY1 - labelH - qrH) / 2) + 10;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblY1 = cardY2 - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cardX1 + bt, lblY1 - Math.floor(bt / 2), cardX2 - cardX1 - bt * 2, labelH, Math.max(0, cornerRadius - bt));
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    return out;
  }

  // 44. game_console
  if (textStyle === 'game_console') {
    const controlsH = 135;
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + controlsH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;

    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, 20);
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
        20
      );
      ctx.stroke();
    }

    // Screen area
    const scrX1 = pad * 2;
    const scrY1 = pad * 2;
    const scrX2 = newW - pad * 2;
    const scrY2 = qrH + pad * 2;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(scrX1, scrY1, scrX2 - scrX1, scrY2 - scrY1);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 3;
    ctx.strokeRect(scrX1, scrY1, scrX2 - scrX1, scrY2 - scrY1);

    ctx.drawImage(baseCanvas, pad * 2, pad * 2);

    // D-pad on left
    const dx = pad * 2 + 40;
    const dy = scrY2 + 50;
    const crossW = 12;
    const crossL = 36;
    ctx.fillStyle = frameColor;
    ctx.fillRect(dx - crossW / 2, dy - crossL / 2, crossW, crossL);
    ctx.fillRect(dx - crossL / 2, dy - crossW / 2, crossL, crossW);

    // A/B Buttons on right
    const bx = newW - pad * 2 - 50;
    const by = scrY2 + 50;
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath(); ctx.arc(bx, by + 17, 12, 0, Math.PI * 2); ctx.fill(); // B
    ctx.beginPath(); ctx.arc(bx + 28, by - 3, 12, 0, Math.PI * 2); ctx.fill(); // A

    // Select/Start slanted buttons
    const sx = newW / 2;
    const sy = scrY2 + 75;
    ctx.fillStyle = '#888888';
    ctx.beginPath(); ctx.roundRect(sx - 35, sy, 25, 8, 3); ctx.fill();
    ctx.beginPath(); ctx.roundRect(sx + 10, sy, 25, 8, 3); ctx.fill();

    const lblY1 = cardY2 - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cardX1 + borderThickness, lblY1, cardX2 - cardX1 - borderThickness * 2, labelH, 10);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    return out;
  }

  // 45. map_pin
  if (textStyle === 'map_pin') {
    const pointerH = 75;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW - 40, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const circleD = qrH + labelH + pad * 2 + 30;
    const r = Math.floor(circleD / 2);
    const newW = circleD + pad * 4;
    const newH = circleD + pad * 4 + pointerH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const cy = pad * 2 + r;
    const tipX = cx;
    const tipY = newH - pad;
    const shY = cy + Math.floor(r * 0.7);
    const shOffset = Math.floor(r * 0.7);

    // Pointer tip
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(cx - shOffset, shY);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(cx + shOffset, shY);
    ctx.closePath();
    ctx.fill();

    // Outer circle
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner white circle & pointer
    const bt = borderThickness > 0 ? borderThickness : 8;
    const innerR = r - bt;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx - shOffset + bt, shY - bt);
    ctx.lineTo(tipX, tipY - bt * 2);
    ctx.lineTo(cx + shOffset - bt, shY - bt);
    ctx.closePath();
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cy - r + bt + pad + 10;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblY1 = cy + innerR - labelH - 15;
    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = ctx.measureText(text).width;
    const lblW = Math.max(tw + pad * 2, 130);
    const lblX1 = Math.floor((newW - lblW) / 2);

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(lblX1, lblY1, lblW, labelH, 10);
    ctx.fill();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    return out;
  }

  // 46. diploma_scroll
  if (textStyle === 'diploma_scroll') {
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;

    // Draw parchment base scroll card
    if (borderThickness > 0) {
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, 15);
      ctx.fill();

      ctx.fillStyle = '#fffdf0'; // Soft cream parchment
      ctx.beginPath();
      ctx.roundRect(
        cardX1 + borderThickness,
        cardY1 + borderThickness,
        cardX2 - cardX1 - borderThickness * 2,
        cardY2 - cardY1 - borderThickness * 2,
        Math.max(0, 15 - borderThickness)
      );
      ctx.fill();
    } else {
      ctx.fillStyle = '#fffdf0';
      ctx.beginPath();
      ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, 15);
      ctx.fill();
    }

    // Full-height scroll curls at sides
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cardX1, (cardY1 + cardY2) / 2, 10, (cardY2 - cardY1) / 2 - 10, 0, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cardX2, (cardY1 + cardY2) / 2, 10, (cardY2 - cardY1) / 2 - 10, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    // Graduation cap tilted at top-left
    const capCx = cardX1 + 35;
    const capCy = cardY1 + 25;
    ctx.fillStyle = frameColor;

    // Cap diamond top
    ctx.beginPath();
    ctx.moveTo(capCx, capCy - 12);
    ctx.lineTo(capCx + 25, capCy);
    ctx.lineTo(capCx, capCy + 12);
    ctx.lineTo(capCx - 25, capCy);
    ctx.closePath();
    ctx.fill();

    // Cap base
    ctx.beginPath();
    ctx.moveTo(capCx - 12, capCy + 6);
    ctx.lineTo(capCx + 12, capCy + 6);
    ctx.lineTo(capCx + 8, capCy + 15);
    ctx.lineTo(capCx - 8, capCy + 15);
    ctx.closePath();
    ctx.fill();

    // Tassel
    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(capCx + 10, capCy + 4);
    ctx.lineTo(capCx + 20, capCy + 16);
    ctx.stroke();

    // Paste QR
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + Math.floor((cardY2 - cardY1 - labelH - qrH) / 2) + 10;
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Scroll text banner at bottom
    if (text) {
      const lblY1 = cardY2 - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(
        cardX1 + borderThickness,
        lblY1 - Math.floor(borderThickness / 2),
        cardX2 - cardX1 - borderThickness * 2,
        labelH - Math.floor(borderThickness / 2),
        8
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

  // 47. pizza_slice
  if (textStyle === 'pizza_slice') {
    const crustH = 45;
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - 20, textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + crustH + labelH;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const yTop = pad + crustH;
    const yBottom = newH - pad - labelH;
    const ptTL: [number, number] = [pad, yTop];
    const ptTR: [number, number] = [newW - pad, yTop];
    const ptTip: [number, number] = [Math.floor(newW / 2), yBottom];

    // Cheese triangle
    ctx.fillStyle = '#fff5e6';
    ctx.beginPath();
    ctx.moveTo(...ptTL); ctx.lineTo(...ptTR); ctx.lineTo(...ptTip);
    ctx.closePath();
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = yTop + Math.floor((yBottom - yTop - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Pepperoni toppings
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath(); ctx.arc(newW / 2 - 15, yTop + 55, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(newW / 2 + 20, yTop + 75, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(newW / 2 - 5, yTop + 115, 10, 0, Math.PI * 2); ctx.fill();

    // Crust & slice border
    const bt = borderThickness > 0 ? borderThickness : 8;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt + 4;
    ctx.beginPath(); ctx.moveTo(...ptTL); ctx.lineTo(...ptTR); ctx.stroke();

    ctx.lineWidth = bt;
    ctx.beginPath(); ctx.moveTo(...ptTR); ctx.lineTo(...ptTip); ctx.lineTo(...ptTL); ctx.stroke();

    const lblY1 = yBottom + 15;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pad + borderThickness, lblY1, newW - (pad + borderThickness) * 2, labelH, 10);
    ctx.fill();

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, lblY1 + labelH / 2);
    return out;
  }

  // 48. ufo_abduction
  if (textStyle === 'ufo_abduction') {
    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const thLbl = fontSize;
    const ufoW = 160;
    const ufoH = 60;
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 2 + ufoH + 100 + thLbl + 20;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Dark night sky
    ctx.fillStyle = '#0a0a1e';
    ctx.fillRect(0, 0, newW, newH);

    // Stars
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(40, 40, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(newW - 60, 80, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(80, newH - 100, 2, 0, Math.PI * 2); ctx.fill();

    const cx = Math.floor(newW / 2);
    const ufoY = pad;

    // Glowing beam
    const beamTopW = 60;
    const beamBottomW = qrW + pad * 2;
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.35);
    ctx.beginPath();
    ctx.moveTo(cx - beamTopW / 2, ufoY + ufoH / 2);
    ctx.lineTo(cx + beamTopW / 2, ufoY + ufoH / 2);
    ctx.lineTo(cx + beamBottomW / 2, newH - thLbl - pad);
    ctx.lineTo(cx - beamBottomW / 2, newH - thLbl - pad);
    ctx.closePath();
    ctx.fill();

    // UFO Saucer
    ctx.fillStyle = 'rgb(150, 150, 160)';
    ctx.beginPath();
    ctx.ellipse(cx, ufoY + ufoH / 2, ufoW / 2, ufoH / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // UFO glass dome
    ctx.fillStyle = 'rgba(173, 216, 230, 0.8)';
    ctx.beginPath();
    ctx.ellipse(cx, ufoY + 10, ufoW / 4, 18, 0, Math.PI, 0);
    ctx.fill();

    // Lights
    ctx.fillStyle = '#ff0000';
    ctx.beginPath(); ctx.arc(cx - 60, ufoY + ufoH / 2 + 5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#00ff00';
    ctx.beginPath(); ctx.arc(cx, ufoY + ufoH / 2 + 8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff0000';
    ctx.beginPath(); ctx.arc(cx + 60, ufoY + ufoH / 2 + 5, 5, 0, Math.PI * 2); ctx.fill();

    const qrY = ufoY + ufoH + 40;
    ctx.drawImage(baseCanvas, cx - qrW / 2, qrY);

    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, newH - pad - thLbl / 2);
    return out;
  }

  // 49. retro_tv_set
  if (textStyle === 'retro_tv_set') {
    const panelW = 80;
    const tvPad = 30;
    const newW = qrW + tvPad * 2 + panelW;
    const newH = qrH + tvPad * 2 + 120;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Twin antennas
    const ax = Math.floor(newW / 2);
    const ay = 50;
    ctx.strokeStyle = 'rgb(180, 180, 180)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(ax - 10, ay); ctx.lineTo(ax - 60, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 10, ay); ctx.lineTo(ax + 50, 5); ctx.stroke();

    ctx.fillStyle = 'rgb(200, 200, 200)';
    ctx.beginPath(); ctx.arc(ax - 60, 10, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ax + 50, 5, 6, 0, Math.PI * 2); ctx.fill();

    // TV wooden cabinet
    const tvY1 = 50;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, tvY1, newW, newH - tvY1, 20);
    ctx.fill();

    ctx.strokeStyle = 'rgb(80, 40, 20)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(0, tvY1, newW, newH - tvY1, 20);
    ctx.stroke();

    // CRT screen
    const scrX1 = tvPad - 10;
    const scrY1 = tvY1 + tvPad - 10;
    const scrX2 = scrX1 + qrW + 20;
    const scrY2 = scrY1 + qrH + 20;
    ctx.fillStyle = '#282828';
    ctx.beginPath();
    ctx.roundRect(scrX1, scrY1, scrX2 - scrX1, scrY2 - scrY1, 15);
    ctx.fill();

    ctx.drawImage(baseCanvas, tvPad, tvY1 + tvPad);

    // Control panel dials & speaker grill
    const dialCx = scrX2 + Math.floor(panelW / 2);
    const dialY = scrY1 + 30;
    ctx.fillStyle = '#646464';
    ctx.beginPath(); ctx.arc(dialCx, dialY + 15, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(dialCx, dialY + 75, 15, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#1e0f0a';
    ctx.lineWidth = 3;
    const grillY = dialY + 120;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(dialCx - 15, grillY + i * 8);
      ctx.lineTo(dialCx + 15, grillY + i * 8);
      ctx.stroke();
    }

    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, newW - 40, textSize, fontName);
    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, (scrY2 + newH) / 2);
    return out;
  }

  // 50. magic_mirror
  if (textStyle === 'magic_mirror') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 5 + 100;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const gold = 'rgb(212, 175, 55)';
    const mx1 = pad;
    const my1 = 80;
    const mx2 = newW - pad;
    const my2 = newH - pad;

    // Gold ornate mirror frame
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(newW / 2, my1 + (mx2 - mx1) / 2, (mx2 - mx1) / 2, Math.PI, 0);
    ctx.lineTo(mx2, my2);
    ctx.lineTo(mx1, my2);
    ctx.closePath();
    ctx.fill();

    // Inner mirror
    const gx1 = mx1 + 20;
    const gy1 = my1 + 20;
    const gx2 = mx2 - 20;
    const gy2 = my2 - 20;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(newW / 2, gy1 + (gx2 - gx1) / 2, (gx2 - gx1) / 2, Math.PI, 0);
    ctx.lineTo(gx2, gy2);
    ctx.lineTo(gx1, gy2);
    ctx.closePath();
    ctx.fill();

    // Gold crown medallion at top
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.ellipse(newW / 2, 60, 60, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = gy1 + Math.floor((gy2 - gy1 - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const dummyCtx = document.createElement('canvas').getContext('2d')!;
    const fontSize = fitFontSize(dummyCtx, text, 100, textSize, fontName);
    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, 60);
    return out;
  }

  // 51. open_book
  if (textStyle === 'open_book') {
    const newW = qrW * 2 + pad * 4;
    const newH = qrH + pad * 3;

    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    // Cover
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(10, 10, newW - 20, newH - 20, 15);
    ctx.fill();

    // Left page
    const lx1 = 25;
    const ly1 = 25;
    const lx2 = Math.floor(newW / 2) - 5;
    const ly2 = newH - 25;
    ctx.fillStyle = '#fdf5e6';
    ctx.beginPath();
    ctx.roundRect(lx1, ly1, lx2 - lx1, ly2 - ly1, 10);
    ctx.fill();

    // Right page
    const rx1 = Math.floor(newW / 2) + 5;
    const ry1 = 25;
    const rx2 = newW - 25;
    const ry2 = newH - 25;
    ctx.beginPath();
    ctx.roundRect(rx1, ry1, rx2 - rx1, ry2 - ry1, 10);
    ctx.fill();

    // Center spine
    ctx.fillStyle = 'rgb(200, 190, 175)';
    ctx.fillRect(Math.floor(newW / 2) - 5, 20, 10, newH - 40);

    const qx = rx1 + Math.floor((rx2 - rx1 - qrW) / 2);
    const qy = ry1 + Math.floor((ry2 - ry1 - qrH) / 2);
    ctx.drawImage(baseCanvas, qx, qy);

    // Multi-line wrapped text on left page matching Python's textwrap width=15
    if (text) {
      const dummyCtx = document.createElement('canvas').getContext('2d')!;
      const fontSize = fitFontSize(dummyCtx, text, lx2 - lx1 - 40, textSize, fontName);
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      // 15-char line wrapper
      const words = text.split(' ');
      const lines: string[] = [];
      let curLine = '';
      for (const w of words) {
        if (!curLine) {
          curLine = w;
        } else if ((curLine + ' ' + w).length <= 15) {
          curLine += ' ' + w;
        } else {
          lines.push(curLine);
          curLine = w;
        }
      }
      if (curLine) lines.push(curLine);

      let lineY = ly1 + 50;
      for (const line of lines) {
        ctx.fillText(line, (lx1 + lx2) / 2, lineY);
        lineY += fontSize + 10;
      }
    }

    return out;
  }


  // 53. top_pill
  if (textStyle === 'top_pill') {
    const pillH = textSize * 2;
    const newW = qrW;
    const newH = qrH + pillH + pad * 2;
    const out = document.createElement('canvas');
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    const fontSize = Math.max(12, Math.min(24, Math.floor(textSize * 0.75)));
    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = text ? ctx.measureText(text).width : 0;
    const pillW = Math.max(Math.floor(qrW / 2), tw + pad * 4);
    const pillX = Math.floor((newW - pillW) / 2);
    const pillY = Math.floor(pad / 2);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.restore();

    if (text) {
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, pillY + pillH / 2);
    }

    ctx.drawImage(baseCanvas, 0, pillH + pad * 2);
    return out;
  }

  // 54. video_play_pill
  if (textStyle === 'video_play_pill') {
    const newW = qrW + pad * 4;
    const fontSize = Math.max(12, Math.min(24, Math.floor(textSize * 0.75)));
    const out = document.createElement('canvas');
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = text ? ctx.measureText(text).width : 0;
    const pillH = Math.max(36, fontSize + pad * 2);
    const newH = qrH + pad * 5 + pillH;
    out.width = newW;
    out.height = newH;

    const frameX1 = pad;
    const frameY1 = pad;
    const frameX2 = newW - pad;
    const frameY2 = pad * 3 + qrH;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(frameX1, frameY1, frameX2 - frameX1, frameY2 - frameY1);
    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.strokeRect(frameX1, frameY1, frameX2 - frameX1, frameY2 - frameY1);
    }

    ctx.drawImage(baseCanvas, pad * 2, pad * 2);

    const pillW = Math.min(newW - pad * 2, tw + 50 + pad * 2);
    const pillX1 = Math.floor((newW - pillW) / 2);
    const pillY1 = frameY2 + pad;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pillX1, pillY1, pillW, pillH, pillH / 2);
    ctx.fill();

    const iconSize = 14;
    const iconX = pillX1 + pad;
    const iconY = pillY1 + Math.floor(pillH / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(iconX, iconY - iconSize / 2);
    ctx.lineTo(iconX + iconSize, iconY);
    ctx.lineTo(iconX, iconY + iconSize / 2);
    ctx.closePath();
    ctx.fill();

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, iconX + iconSize + 10, iconY);
    }
    return out;
  }

  // 55. waiter_tray
  if (textStyle === 'waiter_tray') {
    const trayH = 20;
    const newW = qrW + pad * 6;
    const fontSize = Math.max(12, Math.min(24, Math.floor(textSize * 0.75)));
    const out = document.createElement('canvas');
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = text ? ctx.measureText(text).width : 0;
    const txtH = text ? fontSize + pad * 2 : pad * 2;
    const newH = txtH + qrH + pad * 4 + trayH + pad * 2;
    out.width = newW;
    out.height = newH;

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(text, newW / 2, pad);
    }

    const qrY = pad + txtH + pad;
    const qrX = Math.floor((newW - qrW) / 2);
    const cardP = 8;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - cardP, qrY - cardP, qrW + cardP * 2, qrH + cardP * 2, 6);
    ctx.fill();
    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = Math.max(1, Math.floor(borderThickness / 3));
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, qrX, qrY);

    const trayY = qrY + qrH + cardP;
    const trayW = qrW + pad * 4;
    const trayX = Math.floor((newW - trayW) / 2);
    ctx.fillStyle = '#969696';
    ctx.beginPath();
    ctx.roundRect(trayX, trayY, trayW, trayH, trayH / 2);
    ctx.fill();

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(0, trayY + trayH + pad * 2);
    ctx.lineTo(0, trayY + trayH + pad * 2 - 40);
    ctx.lineTo(trayX + trayW / 2 - 20, trayY + trayH + 10);
    ctx.lineTo(trayX + trayW / 2 - 30, trayY + trayH + 40);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f0d2b4';
    ctx.beginPath();
    ctx.ellipse(trayX + trayW / 2 + 5, trayY + trayH + 8, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    return out;
  }

  // 56. mail_envelope
  if (textStyle === 'mail_envelope') {
    const envW = qrW + pad * 4;
    const fontSize = Math.max(12, Math.min(24, Math.floor(textSize * 0.75)));
    const out = document.createElement('canvas');
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = text ? ctx.measureText(text).width : 0;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const envH = qrH + pad * 4 + labelH;
    out.width = envW;
    out.height = envH;

    const cardX1 = pad * 1.5;
    const cardY1 = pad;
    const cardW = envW - pad * 3;
    const cardH = envH - pad * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardW, cardH, 8);
    ctx.fill();

    const qrX = Math.floor((envW - qrW) / 2);
    const qrY = cardY1 + pad;
    ctx.drawImage(baseCanvas, qrX, qrY);

    const envY1 = qrY + qrH - pad;
    const envY2 = envH - pad;
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(pad, envY1, envW - pad * 2, envY2 - envY1);

    const midY = Math.floor((envY1 + envY2) / 2);
    ctx.fillStyle = '#ebebeb';
    ctx.beginPath();
    ctx.moveTo(pad, envY1);
    ctx.lineTo(pad + pad * 2.5, midY);
    ctx.lineTo(pad, envY2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(envW - pad, envY1);
    ctx.lineTo(envW - pad - pad * 2.5, midY);
    ctx.lineTo(envW - pad, envY2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, borderThickness);
    ctx.beginPath();
    ctx.moveTo(pad, envY2);
    ctx.lineTo(envW / 2, envY1 + pad);
    ctx.lineTo(envW - pad, envY2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, envW / 2, envY2 - pad / 2);
    }
    return out;
  }

  // 57. speed_lines_frame
  if (textStyle === 'speed_lines_frame') {
    const sp = 40;
    const newW = qrW + pad * 4;
    const fontSize = Math.max(12, Math.min(24, Math.floor(textSize * 0.75)));
    const out = document.createElement('canvas');
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = text ? ctx.measureText(text).width : 0;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + labelH;
    const fullW = newW + sp * 2;
    const fullH = newH + sp * 2;
    out.width = fullW;
    out.height = fullH;

    const cardX1 = sp;
    const cardY1 = sp;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, newW, newH, 15);
    ctx.fill();
    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.stroke();
    }

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 4;
    const lines = [
      [cardX1 - 20, cardY1 + 10, -30, 25],
      [cardX1 - 10, cardY1 - 10, -45, 20],
      [cardX1 + 30, cardY1 - 25, -60, 30],
      [cardX1 + newW + 20, cardY1 + 20, 30, 25],
      [cardX1 + newW + 10, cardY1 - 15, 45, 20],
      [cardX1 - 25, cardY1 + newH - 20, -150, 30],
      [cardX1 + newW + 25, cardY1 + newH - 10, 150, 25]
    ];
    for (const [lx, ly, angleDeg, len] of lines) {
      const rad = (angleDeg * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + len * Math.cos(rad), ly + len * Math.sin(rad));
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas, cardX1 + pad * 2, cardY1 + pad * 2);

    const lblY1 = cardY1 + newH - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cardX1, lblY1, newW, labelH, [0, 0, 15, 15]);
    ctx.fill();

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cardX1 + newW / 2, lblY1 + labelH / 2);
    }
    return out;
  }

  // 58. delivery_scooter
  if (textStyle === 'delivery_scooter') {
    const boxW = qrW + pad * 4;
    const fontSize = Math.max(12, Math.min(24, Math.floor(textSize * 0.75)));
    const out = document.createElement('canvas');
    const ctx = out.getContext('2d');
    if (!ctx) return baseCanvas;

    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = text ? ctx.measureText(text).width : 0;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const boxH = qrH + pad * 2 + labelH;
    const scooterW = 200;
    const fullW = boxW + scooterW;
    const fullH = boxH + 150;
    out.width = fullW;
    out.height = fullH;

    const boxX = 20;
    const boxY = 20;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 15);
    ctx.fill();
    ctx.stroke();

    const lblY1 = boxY + boxH - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(boxX, lblY1, boxW, labelH, [0, 0, 15, 15]);
    ctx.fill();

    ctx.drawImage(baseCanvas, boxX + pad * 2, boxY + pad);

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, boxX + boxW / 2, lblY1 + labelH / 2);
    }

    const groundY = boxY + boxH + 80;
    const wheelR = 35;
    const rearWheelX = boxX + boxW / 2;
    const frontWheelX = rearWheelX + 180;

    ctx.fillStyle = '#323232';
    ctx.beginPath();
    ctx.arc(rearWheelX, groundY - wheelR, wheelR, 0, Math.PI * 2);
    ctx.arc(frontWheelX, groundY - wheelR, wheelR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8c8c8';
    ctx.beginPath();
    ctx.arc(rearWheelX, groundY - wheelR, wheelR / 2, 0, Math.PI * 2);
    ctx.arc(frontWheelX, groundY - wheelR, wheelR / 2, 0, Math.PI * 2);
    ctx.fill();

    const chassisY = groundY - wheelR * 2 + 10;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(rearWheelX - 20, chassisY);
    ctx.lineTo(rearWheelX + 60, chassisY);
    ctx.lineTo(rearWheelX + 80, chassisY + 40);
    ctx.lineTo(frontWheelX - 40, chassisY + 40);
    ctx.lineTo(frontWheelX - 10, chassisY - 30);
    ctx.lineTo(frontWheelX - 40, chassisY - 40);
    ctx.lineTo(rearWheelX + 40, chassisY - 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#282828';
    ctx.beginPath();
    ctx.roundRect(rearWheelX + 10, chassisY - 30, 70, 20, 10);
    ctx.fill();

    const headX = frontWheelX - 10;
    const headY = chassisY - 80;
    ctx.strokeStyle = '#646464';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(frontWheelX, groundY - wheelR);
    ctx.lineTo(headX, headY);
    ctx.stroke();

    ctx.strokeStyle = '#323232';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(headX - 20, headY);
    ctx.lineTo(headX + 10, headY - 10);
    ctx.stroke();

    ctx.fillStyle = '#ffffc8';
    ctx.beginPath();
    ctx.arc(headX + 15, headY, 10, 0, Math.PI * 2);
    ctx.fill();

    return out;
  }

  return baseCanvas;
}
