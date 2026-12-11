import { createCanvas, type AnyCanvas } from '../canvasFactory';
import type { CanvasQRConfig } from '../types';
import { hexToRgb, hexToRgbaStr, shadeHex, mixHex } from './colorAndFontUtils';
import type { LayoutFrameParams } from './layoutTypes';

export function applyThemedLayoutFrame(params: LayoutFrameParams): AnyCanvas | null {
  const { qrCanvas, config, qrW, qrH, style, frameColor, pad, borderThickness, cornerRadius, sf, sc } = params;

  // 22. cellular_automata_frame
  if (style === 'cellular_automata_frame') {
    const cellSize = Math.max(sc(9), Math.round(pad * 0.45));
    const borderCells = 3;
    const band = cellSize * borderCells;
    const innerGap = Math.max(sc(6), Math.round(pad * 0.35));
    const p = band + innerGap;
    const cols = Math.ceil((qrW + p * 2) / cellSize);
    const rows = Math.ceil((qrH + p * 2) / cellSize);
    const newW = cols * cellSize;
    const newH = rows * cellSize;
    const ox = Math.floor((newW - qrW) / 2);
    const oy = Math.floor((newH - qrH) / 2);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, Math.min(sc(10), cornerRadius));
    ctx.fill();

    // Deterministic 4-way symmetric Conway-inspired mosaic border
    const halfC = Math.ceil(cols / 2);
    const halfR = Math.ceil(rows / 2);
    let grid = new Uint8Array(rows * cols);
    let seed = 1337;
    const prng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let r = 0; r < halfR; r++) {
      for (let c = 0; c < halfC; c++) {
        const inBorder = r < borderCells || c < borderCells;
        const val = inBorder && prng() > 0.38 ? 1 : 0;
        grid[r * cols + c] = val;
        grid[r * cols + (cols - 1 - c)] = val;
        grid[(rows - 1 - r) * cols + c] = val;
        grid[(rows - 1 - r) * cols + (cols - 1 - c)] = val;
      }
    }

    // 2 gentle CA smoothing passes keeping symmetry
    for (let step = 0; step < 2; step++) {
      const next = new Uint8Array(rows * cols);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r >= borderCells && r < rows - borderCells && c >= borderCells && c < cols - borderCells) continue;
          let n = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const rr = (r + dr + rows) % rows;
              const cc = (c + dc + cols) % cols;
              n += grid[rr * cols + cc];
            }
          }
          next[r * cols + c] = n === 3 || (grid[r * cols + c] === 1 && (n === 2 || n === 4)) ? 1 : 0;
        }
      }
      grid = next;
    }

    const tintCol = mixHex('#ffffff', frameColor, 0.3);
    const gap = Math.max(1, Math.round(cellSize * 0.14));
    const drawS = cellSize - gap;
    const cellR = Math.max(1, Math.round(drawS * 0.25));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r >= borderCells && r < rows - borderCells && c >= borderCells && c < cols - borderCells) continue;
        const alive = grid[r * cols + c] === 1;
        if (alive) {
          ctx.fillStyle = frameColor;
        } else if ((r + c) % 2 === 0) {
          ctx.fillStyle = tintCol;
        } else {
          continue;
        }
        ctx.beginPath();
        ctx.roundRect(c * cellSize + gap / 2, r * cellSize + gap / 2, drawS, drawS, cellR);
        ctx.fill();
      }
    }

    // Crisp white inner card with border separating mosaic from quiet zone
    const cardOff = band;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cardOff, cardOff, newW - cardOff * 2, newH - cardOff * 2, Math.max(sc(4), Math.round(cornerRadius * 0.4)));
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(2.2));
    ctx.stroke();

    ctx.drawImage(qrCanvas, ox, oy);
    return out;
  }

  // 23. sdf_metaball_frame
  if (style === 'sdf_metaball_frame') {
    const p = Math.max(pad * 2.8, sc(52));
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = newW / 2;
    const cy = newH / 2;
    const boxW = qrW / 2 + Math.max(sc(10), pad * 0.65);
    const boxH = qrH / 2 + Math.max(sc(10), pad * 0.65);
    const rCircle = Math.max(sc(18), pad * 1.1);
    const thick = Math.max(sc(5), (borderThickness || 10) * 0.9);
    const [rgbR, rgbG, rgbB] = hexToRgb(frameColor);

    const smin = (a: number, b: number, k = Math.max(16, sc(22))): number => {
      const h = Math.max(k - Math.abs(a - b), 0.0) / k;
      return Math.min(a, b) - h * h * k * 0.25;
    };

    if (typeof ctx.createImageData === 'function' && typeof ctx.putImageData === 'function') {
      const imgData = ctx.createImageData(newW, newH);
      const data = imgData.data;
      const aa = 1.5;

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

          const idx = (y * newW + x) * 4;
          const strokeEdge = Math.abs(d) - thick / 2.0;
          if (strokeEdge < aa) {
            const cov = Math.max(0, Math.min(1, (aa - strokeEdge) / (2 * aa)));
            data[idx] = rgbR;
            data[idx + 1] = rgbG;
            data[idx + 2] = rgbB;
            data[idx + 3] = Math.round(cov * 255);
          } else if (d < 0) {
            data[idx] = 255;
            data[idx + 1] = 255;
            data[idx + 2] = 255;
            data[idx + 3] = 255;
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
    } else {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = thick;
      ctx.beginPath();
      ctx.roundRect(cx - boxW, cy - boxH, boxW * 2, boxH * 2, rCircle);
      ctx.stroke();
    }

    const dropR = Math.max(sc(4), Math.round(thick * 0.55));
    const dropOff = Math.round(rCircle * 1.42);
    ctx.fillStyle = frameColor;
    for (const [dxS, dyS] of [
      [-1, -1], [1, -1], [-1, 1], [1, 1],
    ]) {
      ctx.beginPath();
      ctx.arc(cx + dxS * (boxW + dropOff), cy + dyS * (boxH + dropOff), dropR, 0, Math.PI * 2);
      ctx.fill();
    }

    const innerPad = Math.max(sc(8), Math.round(pad * 0.45));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(p - innerPad, p - innerPad, qrW + innerPad * 2, qrH + innerPad * 2, Math.max(sc(8), cornerRadius));
    ctx.fill();

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 24. modern_arch
  if (style === 'modern_arch') {
    const sidePad = Math.max(sc(24), pad * 1.5);
    const botPad = Math.max(sc(22), pad * 1.3);
    const newW = qrW + sidePad * 2;
    const archRadius = Math.floor(newW / 2);
    const tympanumExtra = Math.max(sc(20), Math.round(archRadius * 0.22));
    const qrY = archRadius + tympanumExtra - Math.round(sidePad * 0.35);
    const newH = qrY + qrH + botPad;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const bw = Math.max(sc(4), Math.round(borderThickness * 0.7));

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(archRadius, archRadius, archRadius, Math.PI, 0);
    ctx.lineTo(newW, newH);
    ctx.lineTo(0, newH);
    ctx.closePath();
    ctx.fill();

    const inset = bw + sc(6);
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.08);
    ctx.beginPath();
    ctx.arc(archRadius, archRadius, Math.max(10, archRadius - inset), Math.PI, 0);
    ctx.lineTo(newW - inset, newH - inset);
    ctx.lineTo(inset, newH - inset);
    ctx.closePath();
    ctx.fill();

    const sunCx = archRadius;
    const sunCy = Math.round(archRadius * 0.56);
    const sunR = Math.max(sc(10), Math.round(archRadius * 0.14));
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.55);
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.beginPath();
    ctx.arc(sunCx, sunCy, sunR, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sunCx - sunR * 1.6, sunCy);
    ctx.lineTo(sunCx + sunR * 1.6, sunCy);
    ctx.stroke();
    for (let k = 0; k <= 4; k++) {
      const a = Math.PI + (k * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(sunCx + (sunR + sc(4)) * Math.cos(a), sunCy + (sunR + sc(4)) * Math.sin(a));
      ctx.lineTo(sunCx + (sunR + sc(12)) * Math.cos(a), sunCy + (sunR + sc(12)) * Math.sin(a));
      ctx.stroke();
    }

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.arc(archRadius, archRadius, archRadius - bw / 2, Math.PI, 0);
    ctx.lineTo(newW - bw / 2, newH - bw / 2);
    ctx.lineTo(bw / 2, newH - bw / 2);
    ctx.closePath();
    ctx.stroke();

    const cardPad = Math.max(sc(6), Math.round(sidePad * 0.25));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(sidePad - cardPad, qrY - cardPad, qrW + cardPad * 2, qrH + cardPad * 2, sc(8));
    ctx.fill();
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.3);
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.stroke();

    ctx.drawImage(qrCanvas, sidePad, qrY);
    return out;
  }

  // 25. chamfered_monolith
  if (style === 'chamfered_monolith') {
    const p = Math.max(pad * 1.8, sc(32));
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const ch = Math.max(sc(18), Math.round(p * 0.85));
    const traceChamfer = (ins: number) => {
      const c = Math.max(4, ch - ins * 0.5);
      ctx.beginPath();
      ctx.moveTo(ins + c, ins);
      ctx.lineTo(newW - ins, ins);
      ctx.lineTo(newW - ins, newH - ins - c);
      ctx.lineTo(newW - ins - c, newH - ins);
      ctx.lineTo(ins, newH - ins);
      ctx.lineTo(ins, ins + c);
      ctx.closePath();
    };

    ctx.fillStyle = frameColor;
    traceChamfer(0);
    ctx.fill();

    const bw = Math.max(sc(6), Math.round(borderThickness * 0.85));
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.08);
    traceChamfer(bw);
    ctx.fill();

    const stepOff = bw + sc(5);
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.45);
    ctx.lineWidth = Math.max(1, sc(1.5));
    traceChamfer(stepOff);
    ctx.stroke();

    const rivR = Math.max(2, sc(3));
    ctx.fillStyle = frameColor;
    for (const [rx, ry] of [
      [newW - bw - sc(10), bw + sc(10)],
      [bw + sc(10), newH - bw - sc(10)],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, rivR, 0, Math.PI * 2);
      ctx.fill();
    }

    const qPad = Math.max(sc(6), Math.round(p * 0.22));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p - qPad, p - qPad, qrW + qPad * 2, qrH + qPad * 2);

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 26. aperture_orbit
  if (style === 'aperture_orbit') {
    const diag = Math.hypot(qrW, qrH);
    const clearance = Math.max(sc(10), Math.round(pad * 0.5));
    const rInner = diag / 2 + clearance;
    const bw = Math.max(sc(4), Math.round(borderThickness * 0.65));
    const rOrbit = rInner + bw / 2 + sc(4);
    const rTickOut = rOrbit + bw / 2 + sc(12);
    const size = Math.ceil((rTickOut + sc(6)) * 2);
    const normSize = size % 2 === 0 ? size : size + 1;
    const out = createCanvas(10, 10);
    out.width = normSize;
    out.height = normSize;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = normSize / 2;
    const cy = normSize / 2;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, rTickOut + sc(2), 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.28);
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.beginPath();
    ctx.arc(cx, cy, rInner - sc(1), 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bw;
    ctx.lineCap = 'round';
    ctx.fillStyle = frameColor;
    const gapDeg = 18;
    for (const startDeg of [0, 90, 180, 270]) {
      const a0 = ((startDeg + gapDeg) * Math.PI) / 180;
      const a1 = ((startDeg + 90 - gapDeg) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, rOrbit, a0, a1);
      ctx.stroke();

      const midA = ((startDeg + 90) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx + rOrbit * Math.cos(midA), cy + rOrbit * Math.sin(midA), Math.max(2.5, bw * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }

    const rTickIn = rOrbit + bw / 2 + sc(5);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      const isMajor = i % 6 === 0;
      ctx.strokeStyle = hexToRgbaStr(frameColor, isMajor ? 0.85 : 0.35);
      ctx.lineWidth = Math.max(1, sc(isMajor ? 2.2 : 1.3));
      ctx.beginPath();
      ctx.moveTo(cx + rTickIn * Math.cos(a), cy + rTickIn * Math.sin(a));
      ctx.lineTo(cx + (isMajor ? rTickOut : rTickIn + (rTickOut - rTickIn) * 0.55) * Math.cos(a), cy + (isMajor ? rTickOut : rTickIn + (rTickOut - rTickIn) * 0.55) * Math.sin(a));
      ctx.stroke();
    }

    ctx.drawImage(qrCanvas, Math.floor((normSize - qrW) / 2), Math.floor((normSize - qrH) / 2));
    return out;
  }

  // 27. single_droplet_plaque
  if (style === 'single_droplet_plaque') {
    const p = Math.max(pad * 1.75, sc(30));
    const shOff = sc(7);
    const cardW = qrW + p * 2;
    const cardH = qrH + p * 2;
    const newW = cardW + shOff;
    const newH = cardH + shOff;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const r = Math.max(sc(28), Math.round(p * 1.15));
    const traceDroplet = (ox: number, oy: number, w: number, h: number, rad: number) => {
      const rr = Math.min(rad, Math.floor(Math.min(w, h) / 2) - 2);
      ctx.beginPath();
      ctx.moveTo(ox + rr, oy);
      ctx.lineTo(ox + w, oy);
      ctx.lineTo(ox + w, oy + h - rr);
      ctx.arc(ox + w - rr, oy + h - rr, rr, 0, Math.PI / 2);
      ctx.lineTo(ox + rr, oy + h);
      ctx.arc(ox + rr, oy + h - rr, rr, Math.PI / 2, Math.PI);
      ctx.lineTo(ox, oy + rr);
      ctx.arc(ox + rr, oy + rr, rr, Math.PI, (3 * Math.PI) / 2);
      ctx.closePath();
    };

    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.25);
    traceDroplet(shOff, shOff, cardW, cardH, r);
    ctx.fill();

    const bw = Math.max(sc(4), Math.round(borderThickness * 0.6));
    ctx.fillStyle = '#ffffff';
    traceDroplet(0, 0, cardW, cardH, r);
    ctx.fill();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bw;
    ctx.lineJoin = 'miter';
    traceDroplet(bw / 2, bw / 2, cardW - bw, cardH - bw, Math.max(4, r - bw / 2));
    ctx.stroke();

    const ins = bw + sc(5);
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.3);
    ctx.lineWidth = Math.max(1, sc(1.4));
    traceDroplet(ins, ins, cardW - ins * 2, cardH - ins * 2, Math.max(4, r - ins));
    ctx.stroke();

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 28. floating_gallery_canvas
  if (style === 'floating_gallery_canvas') {
    const shM = Math.max(sc(16), Math.round(pad * 0.8));
    const molding = Math.max(sc(10), Math.round(borderThickness * 0.9));
    const matPad = Math.max(sc(22), Math.round(pad * 1.25));
    const cardW = qrW + (molding + matPad) * 2;
    const cardH = qrH + (molding + matPad) * 2;
    const newW = cardW + shM * 2;
    const newH = cardH + shM * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const fx = shM;
    const fy = shM - sc(2);

    for (let i = 8; i >= 1; i--) {
      const alpha = (0.038 * (9 - i)) / 3;
      ctx.fillStyle = `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(fx - i * 0.6, fy + sc(6) - i * 0.2, cardW + i * 1.2, cardH + i * 1.2, sc(4) + i);
      ctx.fill();
    }

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(fx, fy, cardW, cardH, sc(3));
    ctx.fill();

    ctx.strokeStyle = shadeHex(frameColor, -28);
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.beginPath();
    ctx.moveTo(fx, fy); ctx.lineTo(fx + molding, fy + molding);
    ctx.moveTo(fx + cardW, fy); ctx.lineTo(fx + cardW - molding, fy + molding);
    ctx.moveTo(fx, fy + cardH); ctx.lineTo(fx + molding, fy + cardH - molding);
    ctx.moveTo(fx + cardW, fy + cardH); ctx.lineTo(fx + cardW - molding, fy + cardH - molding);
    ctx.stroke();

    const mx = fx + molding;
    const my = fy + molding;
    const mw = cardW - molding * 2;
    const mh = cardH - molding * 2;
    ctx.fillStyle = '#f8f7f3';
    ctx.fillRect(mx, my, mw, mh);

    const wx = fx + molding + matPad - sc(4);
    const wy = fy + molding + matPad - sc(4);
    const ww = qrW + sc(8);
    const wh = qrH + sc(8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
    ctx.fillRect(wx, wy, ww, sc(3));
    ctx.fillRect(wx, wy, sc(3), wh);

    ctx.drawImage(qrCanvas, fx + molding + matPad, fy + molding + matPad);
    return out;
  }

  // 29. guilloche_security
  if (style === 'guilloche_security') {
    const diag = Math.hypot(qrW, qrH);
    const clearance = Math.max(sc(8), Math.round(pad * 0.4));
    const rInner = diag / 2 + clearance;
    const bandW = Math.max(sc(28), Math.round(pad * 1.4));
    const rOuter = rInner + bandW;
    const size = Math.ceil((rOuter + sc(8)) * 2);
    const normSize = size % 2 === 0 ? size : size + 1;
    const out = createCanvas(10, 10);
    out.width = normSize;
    out.height = normSize;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const cx = normSize / 2;
    const cy = normSize / 2;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter + sc(3), 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = mixHex('#ffffff', frameColor, 0.08);
    ctx.lineWidth = bandW;
    ctx.beginPath();
    ctx.arc(cx, cy, rInner + bandW / 2, 0, Math.PI * 2);
    ctx.stroke();

    const rMid = rInner + bandW / 2;
    const amp = bandW * 0.42;
    const numWaves = 16;
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.55);
    ctx.lineWidth = Math.max(1, sc(1.2));

    for (let phase = 0; phase < 360; phase += 30) {
      const phaseRad = (phase * Math.PI) / 180;
      ctx.beginPath();
      for (let angle = 0; angle <= 360; angle += 2) {
        const rad = (angle * Math.PI) / 180;
        const rVary = rMid + Math.sin(rad * numWaves + phaseRad) * amp;
        const x = cx + rVary * Math.cos(rad);
        const y = cy + rVary * Math.sin(rad);
        if (angle === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(2.2));
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.5, sc(1.6));
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
    ctx.stroke();

    ctx.drawImage(qrCanvas, Math.floor((normSize - qrW) / 2), Math.floor((normSize - qrH) / 2));
    return out;
  }

  // 30. isometric_pedestal
  if (style === 'isometric_pedestal') {
    const p = Math.max(pad * 2, sc(32));
    const dx = Math.max(sc(16), Math.round(pad * 0.95));
    const dy = Math.max(sc(22), Math.round(pad * 1.35));
    const bx1 = Math.max(sc(8), Math.round(pad * 0.45));
    const by1 = Math.max(sc(8), Math.round(pad * 0.45));
    const cardSizeW = qrW + (p - bx1) * 2;
    const cardSizeH = qrH + (p - by1) * 2;
    const bx2 = bx1 + cardSizeW;
    const by2 = by1 + cardSizeH;
    const newW = bx2 + dx + bx1;
    const newH = by2 + dy + by1;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = shadeHex(frameColor, -14);
    ctx.beginPath();
    ctx.moveTo(bx1, by2);
    ctx.lineTo(bx1 + dx, by2 + dy);
    ctx.lineTo(bx2 + dx, by2 + dy);
    ctx.lineTo(bx2, by2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shadeHex(frameColor, -34);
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
    ctx.lineWidth = Math.max(2, borderThickness);
    ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1);

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 31. moire_interference
  if (style === 'moire_interference') {
    const p = Math.max(pad * 3, sc(52));
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const rCard = Math.max(sc(8), cornerRadius);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, rCard);
    ctx.clip();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, newW, newH);

    const shift = Math.max(sc(12), Math.round(pad * 0.75));
    const cx1 = newW / 2 - shift;
    const cy1 = newH / 2;
    const cx2 = newW / 2 + shift;
    const cy2 = newH / 2;
    const maxR = Math.hypot(newW, newH) * 0.65;
    const step = Math.max(sc(8), Math.round(pad * 0.45));

    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.52);
    ctx.lineWidth = Math.max(1, sc(1.4));
    for (let r = step; r < maxR; r += step) {
      ctx.beginPath(); ctx.arc(cx1, cy1, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx2, cy2, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(2.2));
    ctx.beginPath();
    ctx.roundRect(sc(1), sc(1), newW - sc(2), newH - sc(2), rCard);
    ctx.stroke();

    const innerPad = Math.max(sc(6), Math.round(pad * 0.35));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(p - innerPad, p - innerPad, qrW + innerPad * 2, qrH + innerPad * 2, Math.max(sc(4), Math.round(rCard * 0.4)));
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.stroke();

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }

  // 32. l_system_fractal
  if (style === 'l_system_fractal') {
    const p = Math.max(pad * 2.8, sc(50));
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, Math.min(sc(12), cornerRadius));
    ctx.fill();

    const outerM = Math.max(sc(6), Math.round(pad * 0.3));
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.35);
    ctx.lineWidth = Math.max(1.5, sc(1.8));
    ctx.strokeRect(outerM, outerM, newW - outerM * 2, newH - outerM * 2);

    ctx.lineCap = 'round';
    const budCol = mixHex('#ffffff', frameColor, 0.55);
    const drawBranch = (x: number, y: number, angle: number, depth: number, length: number) => {
      if (depth <= 0) return;
      const x2 = x + length * Math.cos(angle);
      const y2 = y + length * Math.sin(angle);
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = Math.max(1, sc(depth * 0.65));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (depth <= 2) {
        ctx.fillStyle = budCol;
        ctx.beginPath();
        ctx.arc(x2, y2, Math.max(1.5, sc(2.5)), 0, Math.PI * 2);
        ctx.fill();
      }
      drawBranch(x2, y2, angle - (26 * Math.PI) / 180, depth - 1, length * 0.74);
      drawBranch(x2, y2, angle + (22 * Math.PI) / 180, depth - 1, length * 0.78);
    };

    const stemLen = Math.max(sc(18), Math.round(p * 0.58));
    drawBranch(outerM, outerM, (45 * Math.PI) / 180, 5, stemLen);
    drawBranch(newW - outerM, outerM, (135 * Math.PI) / 180, 5, stemLen);
    drawBranch(outerM, newH - outerM, (-45 * Math.PI) / 180, 5, stemLen);
    drawBranch(newW - outerM, newH - outerM, (-135 * Math.PI) / 180, 5, stemLen);

    const innerPad = Math.max(sc(8), Math.round(pad * 0.4));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p - innerPad, p - innerPad, qrW + innerPad * 2, qrH + innerPad * 2);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, Math.round(borderThickness * 0.5));
    ctx.strokeRect(p - innerPad, p - innerPad, qrW + innerPad * 2, qrH + innerPad * 2);

    ctx.drawImage(qrCanvas, p, p);
    return out;
  }


  // 34. beer_coaster
  if (style === 'beer_coaster') {
    const newW = qrW + pad * 5;
    const newH = qrH + pad * 5;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    const off2 = Math.max(1, sc(2));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(newW / 2 + off2, newH / 2 + off2, newW / 2 - off2, newH / 2 - off2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#deb891';
    ctx.beginPath();
    ctx.ellipse(newW / 2 - off2, newH / 2 - off2, newW / 2 - off2, newH / 2 - off2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#bea078';
    ctx.lineWidth = Math.max(1, sc(3));
    ctx.beginPath();
    ctx.ellipse(newW / 2 - off2, newH / 2 - off2, newW / 2 - pad - off2, newH / 2 - pad - off2, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.drawImage(qrCanvas, Math.floor(pad * 2.5) - off2, Math.floor(pad * 2.5) - off2);
    return out;
  }

  // 35. boba_cup
  if (style === 'boba_cup') {
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 8;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.strokeStyle = '#3296ff';
    ctx.lineWidth = sc(15);
    ctx.beginPath();
    ctx.moveTo(newW / 2, pad * 2);
    ctx.lineTo(newW / 2 + pad, pad / 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = Math.max(1, sc(2));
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
    ctx.roundRect(pad * 0.8, pad * 1.5, newW - pad * 1.6, pad * 0.5 + sc(5), sc(5));
    ctx.fill();

    ctx.fillStyle = '#28140a';
    const pearls = [
      [0.35, 0.82], [0.45, 0.88], [0.55, 0.84], [0.65, 0.89],
      [0.38, 0.92], [0.5, 0.94], [0.62, 0.93], [0.3, 0.86],
      [0.7, 0.85], [0.42, 0.85], [0.58, 0.88], [0.48, 0.82]
    ];
    for (const [px, py] of pearls) {
      ctx.beginPath();
      ctx.arc(newW * px, newH * py, Math.max(2, sc(6)), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.drawImage(qrCanvas, pad * 2, pad * 3);
    return out;
  }

  // 36. cut_corners
  if (style === 'cut_corners') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#deb887';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, sc(10));
    ctx.fill();

    ctx.strokeStyle = '#c8a06e';
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.strokeRect(pad, pad, newW - pad * 2, newH - pad * 2);

    ctx.drawImage(qrCanvas, pad * 2, pad * 2);
    return out;
  }

  // 45. polaroid_minimal
  if (style === 'polaroid_minimal') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 4;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const topH = sc(75);   // Steam wisps & chopsticks
    const bowlH = sc(125); // Donburi ceramic bowl depth
    const newW = qrW + pad * 4;
    const newH = topH + qrH + bowlH + pad * 2;
    
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;
    
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = pad + topH;
    const centerX = Math.floor(newW / 2);
    
    // Draw background card for QR if clean theme
    const sleeveBg = (config.bgColor && config.bgColor !== 'transparent') ? config.bgColor : '#ffffff';
    ctx.fillStyle = sleeveBg;
    ctx.beginPath();
    ctx.roundRect(qrX - sc(8), qrY - sc(8), qrW + sc(16), qrH + sc(16), sc(16));
    ctx.fill();
    
    // 1. Steam wisps floating upward from the QR
    ctx.strokeStyle = 'rgba(210, 160, 100, 0.45)';
    ctx.lineWidth = Math.max(1, sc(3));
    ctx.lineCap = 'round';
    
    for (const sxOffset of [-sc(60), 0, sc(60)]) {
      const cx = centerX + sxOffset;
      ctx.beginPath();
      ctx.moveTo(cx, qrY - sc(8));
      ctx.bezierCurveTo(
        cx - sc(12), qrY - sc(25),
        cx + sc(12), qrY - sc(42),
        cx - sc(6), qrY - sc(60)
      );
      ctx.stroke();
    }
    
    // 2. Chopsticks resting across the top of the bowl
    const chopY = qrY - sc(32);
    const c1Start = [qrX + sc(35), chopY - sc(8)];
    const c1End = [qrX + qrW + sc(20), chopY + sc(12)];
    const c2Start = [qrX + sc(50), chopY - sc(16)];
    const c2End = [qrX + qrW + sc(25), chopY + sc(4)];
    
    // Shadow under chopsticks
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.lineWidth = Math.max(2, sc(5));
    ctx.beginPath();
    ctx.moveTo(c1Start[0], c1Start[1] + sc(3));
    ctx.lineTo(c1End[0], c1End[1] + sc(3));
    ctx.moveTo(c2Start[0], c2Start[1] + sc(3));
    ctx.lineTo(c2End[0], c2End[1] + sc(3));
    ctx.stroke();
    
    // Bamboo bodies
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = Math.max(2, sc(5));
    ctx.beginPath();
    ctx.moveTo(c1Start[0], c1Start[1]);
    ctx.lineTo(c1End[0], c1End[1]);
    ctx.stroke();
    
    ctx.strokeStyle = '#c89650';
    ctx.beginPath();
    ctx.moveTo(c2Start[0], c2Start[1]);
    ctx.lineTo(c2End[0], c2End[1]);
    ctx.stroke();
    
    // Red lacquer handles
    ctx.strokeStyle = '#8b0000';
    ctx.lineWidth = Math.max(2, sc(5));
    ctx.beginPath();
    ctx.moveTo(c1Start[0], c1Start[1]);
    ctx.lineTo(c1Start[0] + sc(35), c1Start[1] + sc(5));
    ctx.moveTo(c2Start[0], c2Start[1]);
    ctx.lineTo(c2Start[0] + sc(35), c2Start[1] + sc(5));
    ctx.stroke();
    
    // Gold decorative accent rings on handles
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.beginPath();
    ctx.moveTo(c1Start[0] + sc(35), c1Start[1] + sc(5));
    ctx.lineTo(c1Start[0] + sc(38), c1Start[1] + sc(5.5));
    ctx.moveTo(c2Start[0] + sc(35), c2Start[1] + sc(5));
    ctx.lineTo(c2Start[0] + sc(38), c2Start[1] + sc(5.5));
    ctx.stroke();
    
    // 3. Draw QR Code
    ctx.drawImage(qrCanvas, qrX, qrY);
    
    // 4. Ceramic Ramen Bowl (Donburi) at the bottom
    const bowlX1 = qrX - sc(15);
    const bowlX2 = qrX + qrW + sc(15);
    const bowlW = bowlX2 - bowlX1;
    const rimY = qrY + qrH - sc(25);
    const rimH = sc(32);
    const footY = newH - pad - sc(10);
    const footW = Math.floor(bowlW * 0.45);
    
    // Soft drop shadow under bowl foot
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(centerX, footY + sc(6), footW * 0.7, sc(8), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    
    // Bowl ceramic body path
    ctx.save();
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath();
    ctx.moveTo(bowlX1, rimY + rimH / 2);
    // Left curve down to foot base
    ctx.bezierCurveTo(
      bowlX1 + sc(15), rimY + bowlH * 0.5,
      centerX - footW / 2 - sc(10), footY - sc(15),
      centerX - footW / 2, footY
    );
    // Foot base
    ctx.lineTo(centerX + footW / 2, footY);
    // Right curve up to rim
    ctx.bezierCurveTo(
      centerX + footW / 2 + sc(10), footY - sc(15),
      bowlX2 - sc(15), rimY + bowlH * 0.5,
      bowlX2, rimY + rimH / 2
    );
    ctx.closePath();
    ctx.fill();
    
    // Ceramic bowl outer edge stroke
    ctx.strokeStyle = '#2a2a32';
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.stroke();
    
    // Ceramic bowl highlight (subtle gloss reflection)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = Math.max(2, sc(5));
    ctx.beginPath();
    ctx.moveTo(bowlX1 + sc(16), rimY + rimH / 2 + sc(5));
    ctx.bezierCurveTo(
      bowlX1 + sc(28), rimY + bowlH * 0.5,
      centerX - footW / 2 + sc(10), footY - sc(20),
      centerX - footW / 2 + sc(15), footY - sc(5)
    );
    ctx.stroke();
    
    // Foot base ring
    const footH = sc(12);
    ctx.fillStyle = '#141418';
    ctx.strokeStyle = '#2a2a32';
    ctx.lineWidth = Math.max(1, sc(1));
    ctx.beginPath();
    ctx.roundRect(centerX - footW / 2, footY - footH / 2, footW, footH, sc(3));
    ctx.fill();
    ctx.stroke();
    
    // 5. Broth inside bowl rim
    ctx.fillStyle = '#d9822b';
    ctx.strokeStyle = '#e6a756';
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.beginPath();
    ctx.ellipse(centerX, rimY + rimH / 2, bowlW / 2 - sc(6), rimH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Golden broth highlights
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath();
    ctx.ellipse(centerX - sc(40), rimY + sc(8), sc(6), sc(3), 0, 0, Math.PI * 2);
    ctx.ellipse(centerX + sc(28), rimY + sc(11), sc(7), sc(3.5), 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Wavy ramen noodles
    ctx.strokeStyle = '#f5d77f';
    ctx.lineWidth = Math.max(1, sc(2));
    for (const nyOff of [sc(8), sc(15)]) {
      ctx.beginPath();
      for (let x = bowlX1 + sc(45); x <= bowlX2 - sc(45); x += sc(6)) {
        const y = rimY + nyOff + Math.sin(x / sc(10)) * sc(2.5);
        if (x === bowlX1 + sc(45)) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    
    // Nori seaweed sheet (crispy dark sheet on right rim)
    ctx.fillStyle = '#1e272e';
    ctx.strokeStyle = '#2f3640';
    ctx.lineWidth = Math.max(1, sc(1));
    ctx.beginPath();
    ctx.moveTo(bowlX2 - sc(55), rimY - sc(22));
    ctx.lineTo(bowlX2 - sc(25), rimY - sc(32));
    ctx.lineTo(bowlX2 - sc(15), rimY + sc(10));
    ctx.lineTo(bowlX2 - sc(45), rimY + sc(18));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // Narutomaki (🍥 fish cake with pink swirl on left rim)
    const narutoCx = bowlX1 + sc(48);
    const narutoCy = rimY + sc(8);
    const narutoR = sc(16);
    
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#f5f6fa';
    ctx.lineWidth = Math.max(1, sc(1));
    ctx.beginPath();
    ctx.arc(narutoCx, narutoCy, narutoR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Pink swirl
    ctx.strokeStyle = '#e84393';
    ctx.lineWidth = Math.max(1, sc(3));
    ctx.beginPath();
    for (let deg = 0; deg <= 540; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const rDist = (deg / 540) * (narutoR - sc(4));
      const sx = narutoCx + Math.cos(rad) * rDist;
      const sy = narutoCy + Math.sin(rad) * rDist;
      if (deg === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    
    // Traditional decorative rim band (Cinnabar red + Gold)
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = Math.max(2, sc(5));
    ctx.beginPath();
    ctx.ellipse(centerX, rimY + rimH / 2, bowlW / 2, rimH / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.strokeStyle = '#e6a756';
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.beginPath();
    ctx.ellipse(centerX, rimY + rimH / 2, bowlW / 2 - sc(3), rimH / 2 - sc(1.5), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    
    return out;
  }

  // 47. retro_stamp
  if (style === 'retro_stamp') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.strokeStyle = '#969696';
    ctx.lineWidth = Math.max(1, sc(3));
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
    ctx.lineWidth = Math.max(1, sc(4));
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return qrCanvas;

    ctx.fillStyle = '#faf5eb';
    ctx.fillRect(0, 0, newW, newH);

    const gold = '#d4af37';
    ctx.strokeStyle = gold;
    ctx.lineWidth = sc(3);
    ctx.strokeRect(pad / 2, pad / 2, newW - pad, newH - pad);
    ctx.lineWidth = Math.max(1, sc(1));
    ctx.strokeRect(pad / 2 + sc(4), pad / 2 + sc(4), newW - pad - sc(8), newH - pad - sc(8));

    ctx.drawImage(qrCanvas, Math.floor(pad * 1.5), Math.floor(pad * 2.5));
    return out;
  }

  // 51. wireframe
  if (style === 'wireframe') {
    const newW = qrW + pad * 2;
    const newH = qrH + pad * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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


  return null;
}
