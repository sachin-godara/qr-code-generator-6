import { createCanvas, type AnyCanvas } from '../canvasFactory';
import type { CanvasQRConfig } from '../types';
import { hexToRgb, hexToRgbaStr, shadeHex } from './colorAndFontUtils';
import type { LayoutFrameParams } from './layoutTypes';

export function applyThemedLayoutFrame(params: LayoutFrameParams): AnyCanvas | null {
  const { qrCanvas, config, qrW, qrH, style, frameColor, pad, borderThickness, cornerRadius, sf, sc } = params;

  // 22. cellular_automata_frame
  if (style === 'cellular_automata_frame') {
    const p = pad * 3;
    const newW = qrW + p * 2;
    const newH = qrH + p * 2;
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = size;
    out.height = size;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = canvasW;
    out.height = canvasH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
