import { createCanvas, type AnyCanvas } from '../canvasFactory';
import type { CanvasQRConfig } from '../types';
import { hexToRgb, hexToRgbaStr, shadeHex, mixHex } from './colorAndFontUtils';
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
    const bw = Math.max(2, borderThickness);
    const innerBw = Math.max(1, Math.round(bw * 0.28));
    const innerOffset = Math.round(bw * 1.65);
    const effPad = Math.max(pad, innerOffset + innerBw + sc(8));
    const newW = qrW + effPad * 2;
    const newH = qrH + effPad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    // Outer white card + crisp thick outer border
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.roundRect(bw / 2, bw / 2, newW - bw, newH - bw, Math.max(0, cornerRadius - bw / 2));
    ctx.stroke();

    // Inner hairline accent frame with clean moat separation from QR
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = innerBw;
    ctx.beginPath();
    ctx.roundRect(
      innerOffset + innerBw / 2,
      innerOffset + innerBw / 2,
      newW - (innerOffset + innerBw / 2) * 2,
      newH - (innerOffset + innerBw / 2) * 2,
      Math.max(0, cornerRadius - innerOffset)
    );
    ctx.stroke();

    ctx.drawImage(qrCanvas, effPad, effPad);
    return out;
  }

  // 3. circle
  if (style === 'circle') {
    const diag = Math.hypot(qrW, qrH);
    const ringW = Math.max(2, borderThickness);
    const clearance = Math.max(sc(8), Math.round(pad * 0.5));
    const rInner = diag / 2 + clearance;
    const rOuter = rInner + ringW;
    const outerMargin = Math.max(sc(4), Math.round(pad * 0.25));
    const size = Math.ceil((rOuter + outerMargin) * 2);
    const newW = size % 2 === 0 ? size : size + 1;
    const newH = newW;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = newW / 2;
    const cy = newH / 2;

    // Crisp white disc
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter - ringW * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Subtle inner accent ring strictly outside QR square corners
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.25);
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.beginPath();
    ctx.arc(cx, cy, rInner - Math.max(sc(2), clearance * 0.35), 0, Math.PI * 2);
    ctx.stroke();

    // Main outer ring
    if (ringW > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = ringW;
      ctx.beginPath();
      ctx.arc(cx, cy, rInner + ringW / 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    const ox = Math.floor((newW - qrW) / 2);
    const oy = Math.floor((newH - qrH) / 2);
    ctx.drawImage(qrCanvas, ox, oy);
    return out;
  }

  // 4. circle_sunburst
  if (style === 'circle_sunburst') {
    const diag = Math.hypot(qrW, qrH);
    const ringW = Math.max(2, borderThickness);
    const clearance = Math.max(sc(8), Math.round(pad * 0.5));
    const rInner = diag / 2 + clearance;
    const rOuter = rInner + ringW;
    const rayReach = Math.max(sc(20), Math.round(ringW * 2.1 + pad * 0.5));
    const outerMargin = rayReach + sc(6);
    const size = Math.ceil((rOuter + outerMargin) * 2);
    const newW = size % 2 === 0 ? size : size + 1;
    const newH = newW;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = newW / 2;
    const cy = newH / 2;

    // 24 sculpted rounded-cap sunbeam rays radiating cleanly outside the ring
    const numRays = 24;
    const rayBaseR = rOuter + sc(4);
    ctx.lineCap = 'round';
    for (let i = 0; i < numRays; i++) {
      const angle = (i * Math.PI * 2) / numRays;
      const isMajor = i % 2 === 0;
      const rEnd = rayBaseR + (isMajor ? rayReach - sc(4) : Math.round(rayReach * 0.52));
      ctx.strokeStyle = isMajor ? frameColor : mixHex(frameColor, '#ffffff', 0.32);
      ctx.lineWidth = Math.max(sc(3), Math.round(Math.max(ringW, sc(8)) * (isMajor ? 0.55 : 0.36)));
      ctx.beginPath();
      ctx.moveTo(cx + rayBaseR * Math.cos(angle), cy + rayBaseR * Math.sin(angle));
      ctx.lineTo(cx + rEnd * Math.cos(angle), cy + rEnd * Math.sin(angle));
      ctx.stroke();
    }

    // White circular card + inner accent hairline + bold ring
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter - ringW * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.25);
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.beginPath();
    ctx.arc(cx, cy, rInner - Math.max(sc(2), clearance * 0.35), 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = ringW;
    ctx.beginPath();
    ctx.arc(cx, cy, rInner + ringW / 2, 0, Math.PI * 2);
    ctx.stroke();

    const ox = Math.floor((newW - qrW) / 2);
    const oy = Math.floor((newH - qrH) / 2);
    ctx.drawImage(qrCanvas, ox, oy);
    return out;
  }

  // 5. circle_sprinkles
  if (style === 'circle_sprinkles') {
    const diag = Math.hypot(qrW, qrH);
    const ringW = Math.max(2, borderThickness);
    const clearance = Math.max(sc(8), Math.round(pad * 0.5));
    const rInner = diag / 2 + clearance;
    const rOuter = rInner + ringW;
    const orbitPad = Math.max(sc(26), Math.round(ringW * 2.2 + pad * 0.7));
    const size = Math.ceil((rOuter + orbitPad) * 2);
    const newW = size % 2 === 0 ? size : size + 1;
    const newH = newW;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = newW / 2;
    const cy = newH / 2;

    // White disc + main ring
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter - ringW * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = ringW;
    ctx.beginPath();
    ctx.arc(cx, cy, rInner + ringW / 2, 0, Math.PI * 2);
    ctx.stroke();

    // Celebratory 360-degree confetti orbit (pills, dots, 4-point sparkles)
    const count = 16;
    const accentLight = mixHex(frameColor, '#ffffff', 0.38);
    const accentDark = shadeHex(frameColor, -28);
    const baseUnit = Math.max(sc(7), Math.round(orbitPad * 0.32));
    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count;
      const radialBias = i % 3 === 0 ? 0.52 : i % 3 === 1 ? 0.34 : 0.68;
      const rOrb = rOuter + sc(6) + (orbitPad - sc(14)) * radialBias;
      const sx = cx + rOrb * Math.cos(angle);
      const sy = cy + rOrb * Math.sin(angle);
      const kind = i % 3;

      if (kind === 0) {
        const pillLen = Math.max(sc(13), Math.round(baseUnit * 1.55));
        const pillThick = Math.max(sc(5), Math.round(baseUnit * 0.62));
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(angle + 0.55);
        ctx.fillStyle = frameColor;
        ctx.beginPath();
        ctx.roundRect(-pillLen / 2, -pillThick / 2, pillLen, pillThick, pillThick / 2);
        ctx.fill();
        ctx.restore();
      } else if (kind === 1) {
        const dotR = Math.max(sc(4.5), Math.round(baseUnit * 0.52));
        ctx.fillStyle = accentLight;
        ctx.beginPath();
        ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sr = Math.max(sc(7), Math.round(baseUnit * 0.85));
        const ir = sr * 0.35;
        ctx.fillStyle = accentDark;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ka = (k * Math.PI) / 4;
          const kr = k % 2 === 0 ? sr : ir;
          const px = sx + kr * Math.cos(ka);
          const py = sy + kr * Math.sin(ka);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
    }

    const ox = Math.floor((newW - qrW) / 2);
    const oy = Math.floor((newH - qrH) / 2);
    ctx.drawImage(qrCanvas, ox, oy);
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
    const topBar = sc(44);
    const bottomBar = sc(38);
    const sideBar = sc(16);
    const btnOut = sc(4);

    const chassisW = qrW + (pad + sideBar) * 2;
    const newW = chassisW + btnOut * 2;
    const newH = qrH + topBar + bottomBar + pad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx0 = btnOut;
    const chassisRadius = Math.max(sc(28), cornerRadius + sc(12));

    // Side hardware buttons (left mute + vol up/down, right power)
    ctx.fillStyle = shadeHex(frameColor, -28);
    ctx.beginPath();
    ctx.roundRect(0, topBar + sc(28), btnOut + sc(2), sc(18), sc(2));
    ctx.roundRect(0, topBar + sc(56), btnOut + sc(2), sc(36), sc(2));
    ctx.roundRect(0, topBar + sc(102), btnOut + sc(2), sc(36), sc(2));
    ctx.roundRect(cx0 + chassisW - sc(2), topBar + sc(66), btnOut + sc(2), sc(52), sc(2));
    ctx.fill();

    // Outer metallic chassis + subtle specular rim
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cx0, 0, chassisW, newH, chassisRadius);
    ctx.fill();

    ctx.strokeStyle = shadeHex(frameColor, 36);
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.beginPath();
    ctx.roundRect(cx0 + sc(1), sc(1), chassisW - sc(2), newH - sc(2), chassisRadius - sc(1));
    ctx.stroke();

    // Inner glass bezel & white screen
    const screenX = cx0 + sideBar;
    const screenY = sc(18);
    const screenW = chassisW - sideBar * 2;
    const screenH = newH - sc(36);
    const screenR = Math.max(sc(16), cornerRadius);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(screenX, screenY, screenW, screenH, screenR);
    ctx.fill();

    // Subtle status bar micro indicators + Dynamic Island
    const islandW = Math.min(sc(96), Math.floor(screenW * 0.34));
    const islandH = sc(18);
    const islandX = cx0 + Math.floor((chassisW - islandW) / 2);
    const islandY = screenY + sc(8);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(islandX, islandY, islandW, islandH, islandH / 2);
    ctx.fill();

    // Camera lens inside Dynamic Island
    const lensCx = islandX + islandW - sc(13);
    const lensCy = islandY + islandH / 2;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(lensCx, lensCy, Math.max(2, sc(4.5)), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(lensCx - sc(1), lensCy - sc(1), Math.max(1, sc(1.5)), 0, Math.PI * 2);
    ctx.fill();

    // Subtle battery pill on top-right status bar
    const batW = sc(16);
    const batH = sc(8);
    const batX = screenX + screenW - sc(26);
    const batY = islandY + Math.floor((islandH - batH) / 2);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(1, sc(1.3));
    ctx.beginPath();
    ctx.roundRect(batX, batY, batW, batH, sc(2));
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(batX + sc(2), batY + sc(2), batW - sc(5), batH - sc(4), sc(1));
    ctx.fill();

    // Home indicator bar
    const barW = Math.min(sc(110), Math.floor(screenW * 0.38));
    const barH = Math.max(2, sc(4));
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.72);
    ctx.beginPath();
    ctx.roundRect(cx0 + Math.floor((chassisW - barW) / 2), screenY + screenH - sc(12), barW, barH, barH / 2);
    ctx.fill();

    // Centered QR inside screen
    const qrOffsetX = Math.floor(screenX + (screenW - qrW) / 2);
    const qrOffsetY = Math.floor(islandY + islandH + (screenY + screenH - sc(16) - (islandY + islandH) - qrH) / 2);
    ctx.drawImage(qrCanvas, qrOffsetX, qrOffsetY);
    return out;
  }

  // 9. hexagon
  if (style === 'hexagon') {
    const side = Math.max(qrW, qrH);
    const ringW = Math.max(2, borderThickness);
    const clearance = Math.max(sc(10), Math.round(pad * 0.55));
    const rInner = Math.ceil(side * 0.7887 + clearance);
    const rOuter = rInner + ringW;
    const margin = Math.max(sc(6), Math.round(pad * 0.3));
    const newW = Math.ceil(Math.sqrt(3) * rOuter) + margin * 2;
    const newH = Math.ceil(2 * rOuter) + margin * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = newW / 2;
    const cy = newH / 2;
    const drawHex = (r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 - Math.PI / 2;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };

    // Outer solid border hex
    ctx.fillStyle = frameColor;
    drawHex(rOuter);
    ctx.fill();

    // Inner white hex well
    ctx.fillStyle = '#ffffff';
    drawHex(rInner);
    ctx.fill();

    // Crisp inner hairline accent
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.28);
    ctx.lineWidth = Math.max(1, sc(1.5));
    drawHex(rInner - Math.max(sc(3), clearance * 0.35));
    ctx.stroke();

    ctx.drawImage(qrCanvas, Math.floor((newW - qrW) / 2), Math.floor((newH - qrH) / 2));
    return out;
  }

  // 10. chalkboard
  if (style === 'chalkboard') {
    const frameW = Math.max(sc(14), borderThickness + sc(6));
    const boardPad = Math.max(sc(26), Math.round(pad * 1.45));
    const ledgeH = Math.max(sc(16), sc(16));
    const newW = qrW + (frameW + boardPad) * 2;
    const newH = qrH + (frameW + boardPad) * 2 + ledgeH;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    // Outer wood / painted molding in frameColor
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH - Math.floor(ledgeH * 0.35), cornerRadius);
    ctx.fill();

    // Subtle top/left highlight bevel on outer frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.beginPath();
    ctx.roundRect(sc(1), sc(1), newW - sc(2), newH - Math.floor(ledgeH * 0.35) - sc(2), Math.max(0, cornerRadius - sc(1)));
    ctx.stroke();

    // Slate matte chalkboard interior
    const bx = frameW;
    const by = frameW;
    const bw = newW - frameW * 2;
    const bh = newH - frameW * 2 - Math.floor(ledgeH * 0.35);
    ctx.fillStyle = '#1e2f27';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, Math.max(0, cornerRadius - frameW));
    ctx.fill();

    // Inner recessed wood shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.lineWidth = Math.max(2, sc(3));
    ctx.strokeRect(bx + sc(1), by + sc(1), bw - sc(2), bh - sc(2));

    // Hand-drawn dashed chalk border inside slate
    const chalkOff = Math.max(sc(8), Math.round(boardPad * 0.34));
    ctx.save();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.62)';
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.setLineDash([sc(9), sc(6)]);
    ctx.strokeRect(bx + chalkOff, by + chalkOff, bw - chalkOff * 2, bh - chalkOff * 2);
    ctx.restore();

    // Bottom chalk tray ledge + 2 chalk sticks (white & pastel yellow)
    const trayY = newH - ledgeH;
    ctx.fillStyle = shadeHex(frameColor, -22);
    ctx.beginPath();
    ctx.roundRect(sc(6), trayY, newW - sc(12), ledgeH, sc(4));
    ctx.fill();

    const stickH = Math.max(3, Math.floor(ledgeH * 0.36));
    const stickY = trayY - stickH + sc(2);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(bx + sc(18), stickY, sc(30), stickH, sc(2));
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.roundRect(bx + sc(54), stickY, sc(24), stickH, sc(2));
    ctx.fill();

    // Crisp white QR mount card centered on chalkboard
    const cardPad = Math.max(sc(3), sc(4));
    const qrX = frameW + boardPad;
    const qrY = frameW + boardPad;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - cardPad, qrY - cardPad, qrW + cardPad * 2, qrH + cardPad * 2, Math.max(sc(4), Math.round(cornerRadius * 0.35)));
    ctx.fill();

    ctx.drawImage(qrCanvas, qrX, qrY);
    return out;
  }

  // 11. polaroid_frame
  if (style === 'polaroid_frame') {
    const shMargin = sc(14);
    const sidePad = Math.max(sc(16), pad);
    const topPad = sidePad;
    const chinH = Math.max(sc(50), Math.round(pad * 2.9));
    const cardW = qrW + sidePad * 2;
    const cardH = qrH + topPad + chinH;
    const newW = cardW + shMargin * 2;
    const newH = cardH + shMargin * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    // Crisp elevated drop shadow
    for (let i = 7; i >= 1; i--) {
      const alpha = (0.065 * (8 - i)) / 3;
      ctx.fillStyle = `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(shMargin - i, shMargin + sc(4) - i * 0.35, cardW + i * 2, cardH + i * 2, sc(5) + i);
      ctx.fill();
    }

    // Warm cream instant-film Polaroid stock
    ctx.fillStyle = '#fdfcfb';
    ctx.beginPath();
    ctx.roundRect(shMargin, shMargin, cardW, cardH, sc(5));
    ctx.fill();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(1.2, sc(1.4));
    ctx.stroke();

    // Recessed photo well around QR
    const wellX = shMargin + sidePad - sc(3);
    const wellY = shMargin + topPad - sc(3);
    const wellW = qrW + sc(6);
    const wellH = qrH + sc(6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wellX, wellY, wellW, wellH);
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.72);
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.strokeRect(wellX, wellY, wellW, wellH);

    // Subtle top/left inner film recess shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
    ctx.fillRect(wellX, wellY, wellW, sc(3));
    ctx.fillRect(wellX, wellY, sc(2.5), wellH);

    // Minimalist Polaroid signature accent bar in bottom chin
    const chinCenterY = shMargin + topPad + qrH + chinH / 2;
    const ruleW = Math.min(sc(58), Math.round(qrW * 0.25));
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(newW / 2 - ruleW / 2, chinCenterY - sc(1.8), ruleW, sc(3.6), sc(1.8));
    ctx.fill();

    ctx.drawImage(qrCanvas, shMargin + sidePad, shMargin + topPad);
    return out;
  }

  // 12. scalloped_edge
  if (style === 'scalloped_edge') {
    const p = Math.max(pad, sc(22));
    const bw = Math.max(2, Math.round(borderThickness * 0.45));
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const targetR = Math.max(sc(9), Math.round(p * 0.46));
    const innerL = targetR;
    const innerT = targetR;
    const innerR = newW - targetR;
    const innerB = newH - targetR;
    const spanW = innerR - innerL;
    const spanH = innerB - innerT;
    const countX = Math.max(4, Math.round(spanW / (targetR * 1.85)));
    const countY = Math.max(4, Math.round(spanH / (targetR * 1.85)));

    const centers: Array<[number, number]> = [];
    for (let i = 0; i <= countX; i++) {
      const x = innerL + (spanW * i) / countX;
      centers.push([x, innerT], [x, innerB]);
    }
    for (let j = 1; j < countY; j++) {
      const y = innerT + (spanH * j) / countY;
      centers.push([innerL, y], [innerR, y]);
    }

    // Pass 1: Outer colored scalloped silhouette
    ctx.fillStyle = frameColor;
    ctx.fillRect(innerL, innerT, spanW, spanH);
    for (const [cx, cy] of centers) {
      ctx.beginPath();
      ctx.arc(cx, cy, targetR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pass 2: Inner white scalloped silhouette (creates seamless scalloped border!)
    const whiteR = Math.max(2, targetR - bw);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(innerL, innerT, spanW, spanH);
    for (const [cx, cy] of centers) {
      ctx.beginPath();
      ctx.arc(cx, cy, whiteR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle inner frame hairline
    const hairOff = targetR + Math.max(sc(4), Math.round(p * 0.22));
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.35);
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.beginPath();
    ctx.roundRect(hairOff, hairOff, newW - hairOff * 2, newH - hairOff * 2, Math.max(0, Math.round(cornerRadius * 0.4)));
    ctx.stroke();

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 13. art_deco
  if (style === 'art_deco') {
    const p = Math.max(pad * 2, sc(34));
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    const m1 = Math.max(sc(6), Math.round(p * 0.2));
    const m2 = Math.max(m1 + sc(6), Math.round(p * 0.44));
    const w1 = Math.max(2, Math.round(borderThickness * 0.45));
    const w2 = Math.max(1, Math.round(borderThickness * 0.24));

    // Outer & inner geometric rails
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = w1;
    ctx.strokeRect(m1, m1, newW - m1 * 2, newH - m1 * 2);

    ctx.lineWidth = w2;
    ctx.strokeRect(m2, m2, newW - m2 * 2, newH - m2 * 2);

    // Gatsby 3-stepped ziggurat corners + diagonal deco fan
    const stepLen = Math.max(sc(16), Math.round(p * 0.62));
    const corners: Array<[number, number, number, number]> = [
      [m1, m1, 1, 1],
      [newW - m1, m1, -1, 1],
      [m1, newH - m1, 1, -1],
      [newW - m1, newH - m1, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      // Corner solid square jewel
      const sq = Math.max(sc(5), Math.round(m2 - m1));
      ctx.fillStyle = frameColor;
      ctx.fillRect(sx > 0 ? cx : cx - sq, sy > 0 ? cy : cy - sq, sq, sq);

      // Stepped L-brackets
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = w2;
      ctx.beginPath();
      ctx.moveTo(cx + sx * stepLen, cy);
      ctx.lineTo(cx + sx * stepLen, cy + sy * Math.round(stepLen * 0.42));
      ctx.lineTo(cx + sx * Math.round(stepLen * 0.42), cy + sy * Math.round(stepLen * 0.42));
      ctx.lineTo(cx + sx * Math.round(stepLen * 0.42), cy + sy * stepLen);
      ctx.lineTo(cx, cy + sy * stepLen);
      ctx.stroke();

      // Sunburst fan rays inside corner
      ctx.strokeStyle = hexToRgbaStr(frameColor, 0.5);
      ctx.lineWidth = Math.max(1, sc(1.2));
      for (const frac of [0.35, 0.68]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + sx * Math.round(stepLen * frac), cy + sy * Math.round(stepLen * (1.05 - frac)));
        ctx.stroke();
      }
    }

    // Center diamond pips on all 4 sides
    const pip = Math.max(sc(4), Math.round(w1 * 1.1));
    ctx.fillStyle = frameColor;
    for (const [px, py] of [
      [newW / 2, m1],
      [newW / 2, newH - m1],
      [m1, newH / 2],
      [newW - m1, newH / 2],
    ]) {
      ctx.beginPath();
      ctx.moveTo(px, py - pip);
      ctx.lineTo(px + pip, py);
      ctx.lineTo(px, py + pip);
      ctx.lineTo(px - pip, py);
      ctx.closePath();
      ctx.fill();
    }

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 14. film_strip
  if (style === 'film_strip') {
    const railSide = Math.max(pad * 2.2, sc(36));
    const railTB = Math.max(pad * 1.5, sc(24));
    const newW = qrW + railSide * 2;
    const newH = qrH + railTB * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    // Deep cinema charcoal stock subtly tinted with frameColor
    ctx.fillStyle = mixHex('#18181b', frameColor, 0.22);
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, Math.min(sc(10), cornerRadius));
    ctx.fill();

    // Subtle film accent rail lines above & below exposure gate
    const gatePad = Math.max(sc(6), Math.round(pad * 0.3));
    const gateX = railSide - gatePad;
    const gateY = railTB - gatePad;
    const gateW = qrW + gatePad * 2;
    const gateH = qrH + gatePad * 2;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(gateX, gateY, gateW, gateH, sc(4));
    ctx.fill();

    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.7);
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.strokeRect(gateX - sc(2), gateY - sc(2), gateW + sc(4), gateH + sc(4));

    // Rounded sprocket perforations punched cleanly as transparent cutouts
    const holeW = Math.max(sc(10), Math.round(railSide * 0.42));
    const holeH = Math.max(sc(12), Math.round(holeW * 1.2));
    const holeStep = Math.round(holeH * 1.85);
    const leftHoleX = Math.round((railSide - gatePad - holeW) / 2);
    const rightHoleX = newW - leftHoleX - holeW;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (let y = Math.round(railTB * 0.5); y <= newH - Math.round(railTB * 0.5) - holeH; y += holeStep) {
      ctx.beginPath();
      ctx.roundRect(leftHoleX, y, holeW, holeH, sc(3));
      ctx.roundRect(rightHoleX, y, holeW, holeH, sc(3));
      ctx.fill();
    }
    ctx.restore();

    // Subtle sprocket border highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = Math.max(1, sc(1));
    for (let y = Math.round(railTB * 0.5); y <= newH - Math.round(railTB * 0.5) - holeH; y += holeStep) {
      ctx.beginPath();
      ctx.roundRect(leftHoleX, y, holeW, holeH, sc(3));
      ctx.roundRect(rightHoleX, y, holeW, holeH, sc(3));
      ctx.stroke();
    }

    ctx.drawImage(qrCanvas, railSide, railTB);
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
    const shMargin = Math.max(sc(16), Math.round(pad * 0.85));
    const cardPad = Math.max(sc(16), pad);
    const cardW = qrW + cardPad * 2;
    const cardH = qrH + cardPad * 2;
    const newW = cardW + shMargin * 2;
    const newH = cardH + shMargin * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cardX = shMargin;
    const cardY = shMargin - sc(2);

    // Multi-pass ambient + directional drop shadow
    for (let i = 8; i >= 1; i--) {
      const alpha = (0.062 * (9 - i)) / 3;
      ctx.fillStyle = `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(cardX - i * 0.75, cardY + sc(6) - i * 0.25, cardW + i * 1.5, cardH + i * 1.5, cornerRadius + i);
      ctx.fill();
    }

    // Elevated white card + crisp hairline edge + subtle frameColor accent top rule
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, cornerRadius);
    ctx.fill();

    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.52);
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.stroke();

    // Inner subtle top accent bar
    const accentW = Math.min(sc(64), Math.round(cardW * 0.28));
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cardX + (cardW - accentW) / 2, cardY + sc(5), accentW, Math.max(2, sc(3)), sc(1.5));
    ctx.fill();

    ctx.drawImage(qrCanvas, cardX + cardPad, cardY + cardPad);
    return out;
  }

  // 17. coupon_dashed
  if (style === 'coupon_dashed') {
    const outerPad = Math.max(sc(22), pad * 1.5);
    const newW = qrW + outerPad * 2;
    const newH = qrH + outerPad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    // Soft tinted voucher stock
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.08);
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, cornerRadius);
    ctx.fill();

    // Dashed rounded cut-line
    const bMargin = Math.max(sc(8), Math.round(outerPad * 0.35));
    const bw = Math.max(2, Math.round(borderThickness * 0.35));
    ctx.save();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bw;
    ctx.setLineDash([sc(10), sc(7)]);
    ctx.beginPath();
    ctx.roundRect(bMargin, bMargin, newW - bMargin * 2, newH - bMargin * 2, Math.max(0, cornerRadius - bMargin));
    ctx.stroke();
    ctx.restore();

    // Clean inner white QR card
    const innerPad = Math.max(sc(5), Math.round(outerPad * 0.2));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(outerPad - innerPad, outerPad - innerPad, qrW + innerPad * 2, qrH + innerPad * 2, Math.max(sc(4), Math.round(cornerRadius * 0.4)));
    ctx.fill();

    // Crisp vector scissor glyph tucked on top-left dashed edge
    const scX = Math.max(bMargin + sc(22), Math.round(newW * 0.16));
    const scY = bMargin;
    const lr = Math.max(sc(4), sc(4.5));
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.08);
    ctx.fillRect(scX - sc(13), scY - sc(8), sc(26), sc(16));
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.beginPath();
    ctx.arc(scX - sc(6), scY - sc(4), lr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(scX - sc(6), scY + sc(4), lr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(scX - sc(2), scY - sc(2));
    ctx.lineTo(scX + sc(10), scY + sc(4));
    ctx.moveTo(scX - sc(2), scY + sc(2));
    ctx.lineTo(scX + sc(10), scY - sc(4));
    ctx.stroke();

    ctx.drawImage(qrCanvas, outerPad, outerPad);
    return out;
  }

  // 18. hanging_sign
  if (style === 'hanging_sign') {
    const sidePad = Math.max(sc(18), pad * 1.4);
    const topDrop = Math.max(sc(48), Math.round(pad * 2.4));
    const boardW = qrW + sidePad * 2;
    const boardH = qrH + sidePad * 2;
    const shPad = sc(10);
    const newW = boardW + shPad * 2;
    const newH = topDrop + boardH + shPad;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const hookX = newW / 2;
    const hookY = sc(12);
    const grommetLX = shPad + Math.round(boardW * 0.18);
    const grommetRX = shPad + Math.round(boardW * 0.82);
    const grommetY = topDrop + sc(10);

    // V-shaped angled hanging cords
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(2, sc(3));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hookX, hookY);
    ctx.lineTo(grommetLX, grommetY);
    ctx.moveTo(hookX, hookY);
    ctx.lineTo(grommetRX, grommetY);
    ctx.stroke();

    // Top mounting brass/slate pin
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(hookX, hookY, Math.max(sc(4), sc(5.5)), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(hookX - sc(1.5), hookY - sc(1.5), Math.max(1, sc(2)), 0, Math.PI * 2);
    ctx.fill();

    // Signboard soft drop shadow
    for (let i = 5; i >= 1; i--) {
      ctx.fillStyle = `rgba(15, 23, 42, ${(0.04 * (6 - i)) / 2})`;
      ctx.beginPath();
      ctx.roundRect(shPad - i * 0.5, topDrop + sc(4) - i * 0.2, boardW + i, boardH + i, cornerRadius + i);
      ctx.fill();
    }

    // Signboard frame
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(shPad, topDrop, boardW, boardH, cornerRadius);
    ctx.fill();

    // Inner white plaque
    const bw = Math.max(sc(8), Math.round(borderThickness * 0.9));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(shPad + bw, topDrop + bw, boardW - bw * 2, boardH - bw * 2, Math.max(0, cornerRadius - bw));
    ctx.fill();

    // Metallic grommet eyelets
    for (const gx of [grommetLX, grommetRX]) {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(gx, grommetY, Math.max(sc(3.5), sc(4.5)), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = Math.max(1, sc(1.5));
      ctx.stroke();
    }

    ctx.drawImage(qrCanvas, shPad + sidePad, topDrop + sidePad);
    return out;
  }

  // 19. monitor_screen
  if (style === 'monitor_screen') {
    const bezelSide = Math.max(sc(14), Math.round(pad * 0.85));
    const bezelTop = Math.max(sc(18), Math.round(pad * 1.0));
    const chinH = Math.max(sc(26), Math.round(pad * 1.4));
    const neckH = Math.max(sc(26), Math.round(pad * 1.3));
    const baseH = Math.max(sc(10), Math.round(pad * 0.55));
    const screenPad = Math.max(sc(10), Math.round(pad * 0.65));

    const dispW = qrW + (bezelSide + screenPad) * 2;
    const dispH = qrH + bezelTop + chinH + screenPad * 2;
    const newW = dispW;
    const newH = dispH + neckH + baseH + sc(6);
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = newW / 2;

    // Ground shadow under monitor stand
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx, newH - sc(4), Math.round(dispW * 0.24), Math.max(3, sc(4)), 0, 0, Math.PI * 2);
    ctx.fill();

    // Tapered stand neck
    const neckTopW = Math.max(sc(28), Math.round(dispW * 0.14));
    const neckBotW = Math.max(sc(42), Math.round(dispW * 0.20));
    ctx.fillStyle = shadeHex(frameColor, -26);
    ctx.beginPath();
    ctx.moveTo(cx - neckTopW / 2, dispH - sc(2));
    ctx.lineTo(cx + neckTopW / 2, dispH - sc(2));
    ctx.lineTo(cx + neckBotW / 2, dispH + neckH);
    ctx.lineTo(cx - neckBotW / 2, dispH + neckH);
    ctx.closePath();
    ctx.fill();

    // Sleek trapezoid base foot
    const baseW = Math.max(sc(100), Math.round(dispW * 0.44));
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cx - baseW / 2, dispH + neckH - sc(2), baseW, baseH, baseH / 2);
    ctx.fill();

    // Monitor outer chassis
    const dispR = Math.max(sc(12), cornerRadius);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, dispW, dispH, dispR);
    ctx.fill();

    // Inner screen panel
    const scrX = bezelSide;
    const scrY = bezelTop;
    const scrW = dispW - bezelSide * 2;
    const scrH = dispH - bezelTop - chinH;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(scrX, scrY, scrW, scrH, Math.max(sc(4), dispR - bezelSide));
    ctx.fill();

    // Webcam dot in top bezel + power LED in chin
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, bezelTop / 2, Math.max(2, sc(3)), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(cx, dispH - chinH / 2, Math.max(2, sc(3.5)), 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(qrCanvas, bezelSide + screenPad, bezelTop + screenPad);
    return out;
  }

  // 20. storefront_awning
  if (style === 'storefront_awning') {
    const winPad = Math.max(sc(18), pad);
    const overHang = sc(12);
    const canopyH = Math.max(sc(44), Math.round(pad * 2.2));
    const scallopR = Math.max(sc(10), Math.round((qrW + winPad * 2 + overHang * 2) / 14));
    const winW = qrW + winPad * 2;
    const newW = winW + overHang * 2;
    const topMargin = sc(8);
    const wallY = topMargin + canopyH;
    const sillH = Math.max(sc(10), sc(10));
    const newH = wallY + scallopR + qrH + winPad * 2 + sillH;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    // Shop window body below awning
    const winX = overHang;
    const winH = scallopR + qrH + winPad * 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(winX, wallY, winW, winH);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(sc(4), Math.round(borderThickness * 0.65));
    ctx.strokeRect(winX, wallY, winW, winH);

    // Bottom window sill
    ctx.fillStyle = shadeHex(frameColor, -18);
    ctx.beginPath();
    ctx.roundRect(winX - sc(6), newH - sillH, winW + sc(12), sillH, sc(3));
    ctx.fill();

    // Soft cast shadow under awning valance
    ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
    ctx.fillRect(winX + sc(2), wallY + scallopR * 0.4, winW - sc(4), sc(12));

    // 7-stripe 3D sloped canopy trapezoid + scalloped valance flaps
    const numStripes = 7;
    const topInset = sc(10);
    const topSpan = newW - topInset * 2;
    const botSpan = newW;
    for (let i = 0; i < numStripes; i++) {
      const t0 = i / numStripes;
      const t1 = (i + 1) / numStripes;
      const tx0 = topInset + topSpan * t0;
      const tx1 = topInset + topSpan * t1;
      const bx0 = botSpan * t0;
      const bx1 = botSpan * t1;
      const isMain = i % 2 === 0;
      ctx.fillStyle = isMain ? frameColor : '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(tx0, topMargin);
      ctx.lineTo(tx1, topMargin);
      ctx.lineTo(bx1, wallY);
      ctx.lineTo(bx0, wallY);
      ctx.closePath();
      ctx.fill();

      // Valance flap + rounded scallop bottom
      const flapW = bx1 - bx0;
      const flapH = Math.round(scallopR * 0.85);
      ctx.fillStyle = isMain ? shadeHex(frameColor, -16) : '#e2e8f0';
      ctx.fillRect(bx0, wallY, flapW + 0.5, flapH * 0.4);
      ctx.beginPath();
      ctx.arc((bx0 + bx1) / 2, wallY + flapH * 0.35, flapW / 2 + 0.3, 0, Math.PI);
      ctx.fill();
    }

    // Crisp awning outline
    ctx.strokeStyle = shadeHex(frameColor, -30);
    ctx.lineWidth = Math.max(1.5, sc(1.8));
    ctx.beginPath();
    ctx.moveTo(topInset, topMargin);
    ctx.lineTo(newW - topInset, topMargin);
    ctx.lineTo(newW, wallY);
    ctx.lineTo(0, wallY);
    ctx.closePath();
    ctx.stroke();

    ctx.drawImage(qrCanvas, winX + winPad, wallY + scallopR + winPad * 0.85);
    return out;
  }

  // 21. modern_polaroid
  if (style === 'modern_polaroid') {
    const shMargin = sc(12);
    const sidePad = Math.max(sc(16), pad);
    const chinH = Math.max(sc(46), Math.round(pad * 2.6));
    const cardW = qrW + sidePad * 2;
    const cardH = qrH + sidePad + chinH;
    const newW = cardW + shMargin * 2;
    const newH = cardH + shMargin * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    // Soft gallery elevation shadow
    for (let i = 6; i >= 1; i--) {
      const alpha = (0.045 * (7 - i)) / 3;
      ctx.fillStyle = `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(shMargin - i * 0.6, shMargin + sc(4) - i * 0.3, cardW + i * 1.2, cardH + i * 1.2, cornerRadius + i);
      ctx.fill();
    }

    // Crisp white gallery card
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(shMargin, shMargin, cardW, cardH, cornerRadius);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(1, sc(1.2));
    ctx.stroke();

    // Sleek hairline accent frame around QR aperture
    const wellPad = sc(4);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(2.5));
    ctx.beginPath();
    ctx.roundRect(shMargin + sidePad - wellPad, shMargin + sidePad - wellPad, qrW + wellPad * 2, qrH + wellPad * 2, Math.max(sc(4), Math.round(cornerRadius * 0.35)));
    ctx.stroke();

    // Minimalist signature dot + bar in chin
    const chinY = shMargin + sidePad + qrH + chinH / 2;
    const barW = Math.min(sc(44), Math.round(qrW * 0.2));
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(newW / 2 - barW / 2 - sc(8), chinY, Math.max(2, sc(3)), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.4);
    ctx.beginPath();
    ctx.roundRect(newW / 2 - barW / 2 + sc(2), chinY - sc(1.5), barW, sc(3), sc(1.5));
    ctx.fill();

    ctx.drawImage(qrCanvas, shMargin + sidePad, shMargin + sidePad);
    return out;
  }


  return null;
}
