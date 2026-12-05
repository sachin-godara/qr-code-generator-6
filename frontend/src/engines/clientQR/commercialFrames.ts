/**
 * commercialFrames.ts — Client Canvas 2D / Web Worker parity for Commercial Conversion Pack.
 * Mirrors backend/engines/frames/commercial_frames.py 1:1 with zero React/DOM imports.
 */

import { createCanvas, type AnyCanvas, type AnyCanvasContext } from './canvasFactory';
import { fitFontSize, getCanvasFont, hexToRgb, shadeHex } from './frameEngine';
import type { CanvasQRConfig } from './types';

export const COMMERCIAL_TEXT_STYLES = new Set([
  'google_review_card',
  'unbox_shipping_box',
  'kraft_hang_tag',
  'satin_ribbon_box',
  'sticky_note_taped',
  'latte_art_cup',
]);

function luminanceHex(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ensureDarkInkHex(hex: string, fallback = '#1e293b'): string {
  return luminanceHex(hex) > 205 ? fallback : hex;
}

function drawPolygon(
  ctx: AnyCanvasContext,
  pts: ReadonlyArray<readonly [number, number]>,
  fillStyle?: string,
  strokeStyle?: string,
  lineWidth = 1
): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawStarPolygon(
  ctx: AnyCanvasContext,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fillStyle: string
): void {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? outerR : innerR;
    pts.push([cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)]);
  }
  drawPolygon(ctx, pts, fillStyle);
}

function drawSatinBow(
  ctx: AnyCanvasContext,
  cx: number,
  cy: number,
  span: number,
  ribbonHex: string,
  outlineHex: string,
  strokeW: number
): void {
  const lightHex = shadeHex(ribbonHex, 36);
  const darkHex = shadeHex(ribbonHex, -42);
  const tailLen = span * 0.72;
  const tailW = span * 0.16;

  drawPolygon(
    ctx,
    [
      [cx - span * 0.08, cy + span * 0.04],
      [cx - span * 0.42, cy + tailLen],
      [cx - span * 0.28, cy + tailLen * 0.85],
      [cx - span * 0.16, cy + tailLen],
      [cx - span * 0.02, cy + span * 0.14],
    ],
    darkHex,
    outlineHex,
    Math.max(1, strokeW * 0.5)
  );
  drawPolygon(
    ctx,
    [
      [cx + span * 0.08, cy + span * 0.04],
      [cx + span * 0.42, cy + tailLen],
      [cx + span * 0.28, cy + tailLen * 0.85],
      [cx + span * 0.16, cy + tailLen],
      [cx + span * 0.02, cy + span * 0.14],
    ],
    darkHex,
    outlineHex,
    Math.max(1, strokeW * 0.5)
  );

  const loopW = span * 0.52;
  const loopH = span * 0.34;
  drawPolygon(
    ctx,
    [
      [cx, cy],
      [cx - loopW * 0.92, cy - loopH],
      [cx - loopW, cy - loopH * 0.05],
      [cx - loopW * 0.88, cy + loopH * 0.72],
    ],
    ribbonHex,
    outlineHex,
    Math.max(1, strokeW)
  );
  drawPolygon(
    ctx,
    [
      [cx, cy],
      [cx + loopW * 0.92, cy - loopH],
      [cx + loopW, cy - loopH * 0.05],
      [cx + loopW * 0.88, cy + loopH * 0.72],
    ],
    ribbonHex,
    outlineHex,
    Math.max(1, strokeW)
  );

  ctx.strokeStyle = lightHex;
  ctx.lineWidth = Math.max(1, Math.round(tailW * 0.35));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - span * 0.1, cy);
  ctx.lineTo(cx - loopW * 0.65, cy + span * 0.03);
  ctx.moveTo(cx + span * 0.1, cy);
  ctx.lineTo(cx + loopW * 0.65, cy + span * 0.03);
  ctx.stroke();

  const kr = Math.max(3, span * 0.13);
  ctx.fillStyle = lightHex;
  ctx.strokeStyle = outlineHex;
  ctx.lineWidth = Math.max(1, strokeW);
  ctx.beginPath();
  ctx.ellipse(cx, cy, kr, kr * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function applyCommercialFrame(
  baseCanvas: AnyCanvas,
  config: CanvasQRConfig
): AnyCanvas {
  const style = (config.textStyle || '').trim().toLowerCase();
  if (!COMMERCIAL_TEXT_STYLES.has(style)) {
    return baseCanvas;
  }

  const qrW = baseCanvas.width;
  const qrH = baseCanvas.height;
  const frameColor = config.frameColor || '#18181b';
  const textColor = config.frameTextColor || '#ffffff';
  const fontName = config.fontName || 'Outfit (Modern)';
  const textSize = config.frameTextSize || 40;
  const pad = config.framePadding ?? 20;
  const cornerRadius = Math.max(0, config.frameRadius ?? 15);
  const cta = config.frameText !== undefined ? config.frameText : 'SCAN ME';

  const unit = Math.max(0.35, Math.max(qrW, qrH) / 300);
  const u = (val: number) => Math.max(1, Math.round(val * unit));
  const effTextSize = Math.max(u(28), Math.round(textSize));

  const dummyCtx = createCanvas(10, 10).getContext('2d') as any;

  // 1. google_review_card
  if (style === 'google_review_card') {
    const outerPad = Math.max(u(24), Math.round(pad * 0.75));
    const innerPad = Math.max(u(16), Math.round(pad * 0.55));
    const badgeR = u(28);
    const topBadgeOverflow = badgeR + u(8);

    const labelText = cta.trim() || 'Review Us on Google';
    const cardW = qrW + innerPad * 2;
    const fSize = dummyCtx
      ? fitFontSize(dummyCtx, labelText, Math.max(40, cardW - u(24)), Math.max(12, Math.round(effTextSize * 0.56)), fontName)
      : Math.max(12, Math.round(effTextSize * 0.56));
    const starRowH = u(28);
    const headerH = badgeR + u(14) + fSize + u(10) + starRowH + u(12);

    const cardH = headerH + qrH + innerPad;
    const newW = cardW + outerPad * 2;
    const newH = topBadgeOverflow + cardH + outerPad;

    const out = createCanvas(newW, newH);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as AnyCanvasContext | null;
    if (!ctx) return baseCanvas;

    const bx1 = 0;
    const by1 = Math.floor(topBadgeOverflow / 2);
    const bw = newW;
    const bh = newH - by1;
    const midX = newW / 2;
    const midY = by1 + bh / 2;

    // 4-quadrant Google-color container
    ctx.save();
    ctx.beginPath();
    (ctx as any).roundRect(bx1, by1, bw, bh, Math.max(u(20), cornerRadius));
    ctx.clip();
    ctx.fillStyle = '#4285f4';
    ctx.fillRect(0, by1, midX, midY - by1);
    ctx.fillStyle = '#ea4335';
    ctx.fillRect(midX, by1, bw - midX, midY - by1);
    ctx.fillStyle = '#34a853';
    ctx.fillRect(0, midY, midX, newH - midY);
    ctx.fillStyle = '#fbbc05';
    ctx.fillRect(midX, midY, bw - midX, newH - midY);
    ctx.restore();

    // Inner white card
    const cx1 = outerPad;
    const cy1 = by1 + outerPad;
    const cw = newW - outerPad * 2;
    const ch = newH - outerPad - cy1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    (ctx as any).roundRect(cx1, cy1, cw, ch, Math.max(u(14), Math.floor(cornerRadius / 2)));
    ctx.fill();

    // Top circular badge + multicolor "G"
    const gx = newW / 2;
    const gy = cy1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.beginPath();
    ctx.arc(gx, gy + u(2), badgeR + u(3), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = Math.max(1, u(2));
    ctx.beginPath();
    ctx.arc(gx, gy, badgeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const gr = badgeR * 0.62;
    const gw = Math.max(3, Math.round(gr * 0.36));
    const deg = (d: number) => (d * Math.PI) / 180;
    const arcs: ReadonlyArray<readonly [number, number, string]> = [
      [210, 325, '#ea4335'],
      [145, 215, '#fbbc05'],
      [38, 150, '#34a853'],
      [355, 402, '#4285f4'],
    ];
    ctx.lineWidth = gw;
    ctx.lineCap = 'butt';
    for (const [a0, a1, col] of arcs) {
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(gx, gy, gr * 0.84, deg(a0), deg(a1));
      ctx.stroke();
    }
    ctx.fillStyle = '#4285f4';
    ctx.fillRect(gx, gy - gw / 2, gr, gw);

    // Label + 5 gold stars
    ctx.font = getCanvasFont(fontName, fSize);
    ctx.fillStyle = ensureDarkInkHex(textColor, '#1e293b');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const ty = cy1 + badgeR + u(10);
    ctx.fillText(labelText, newW / 2, ty);

    const starY = ty + fSize + u(12) + starRowH / 2;
    const starR = u(12);
    const starGap = u(30);
    const startSx = newW / 2 - 2 * starGap;
    for (let i = 0; i < 5; i++) {
      drawStarPolygon(ctx, startSx + i * starGap, starY, starR, starR * 0.44, '#f59e0b');
    }

    ctx.drawImage(baseCanvas as any, (newW - qrW) / 2, newH - outerPad - innerPad - qrH);
    return out;
  }

  // 2. unbox_shipping_box
  if (style === 'unbox_shipping_box') {
    const cardPad = u(12);
    const insertW = qrW + cardPad * 2;
    const insertH = qrH + cardPad * 2;
    const flareW = u(58);
    const newW = insertW + flareW * 2;
    const boxX1 = flareW - u(8);
    const boxX2 = newW - flareW + u(8);

    const frontLabel = cta.trim() || 'UNBOX & SCAN';
    const fSize = dummyCtx
      ? fitFontSize(dummyCtx, frontLabel, Math.max(40, boxX2 - boxX1 - u(26)), Math.max(12, Math.round(effTextSize * 0.62)), fontName)
      : Math.max(12, Math.round(effTextSize * 0.62));
    const frontBoxH = Math.max(u(96), fSize + u(56));
    const topLidH = u(42);
    const qrCardY = topLidH;
    const frontRimY = qrCardY + insertH - u(6);
    const boxBottomY = frontRimY + frontBoxH;
    const newH = boxBottomY + u(18);

    const out = createCanvas(newW, newH);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as AnyCanvasContext | null;
    if (!ctx) return baseCanvas;

    const kraftMain = '#d09c6c';
    const kraftLight = '#e8ceb2';
    const kraftMid = '#bc8656';
    const kraftDark = '#805432';

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(newW / 2, boxBottomY + u(1), (boxX2 - boxX1 - u(20)) / 2, u(11), 0, 0, Math.PI * 2);
    ctx.fill();

    // Rear open flap + dark cavity
    drawPolygon(
      ctx,
      [
        [boxX1 + u(20), u(8)],
        [boxX2 - u(20), u(8)],
        [boxX2, u(54)],
        [boxX1, u(54)],
      ],
      kraftLight,
      kraftMid,
      Math.max(1, u(3))
    );
    drawPolygon(
      ctx,
      [
        [boxX1 + u(4), u(52)],
        [boxX2 - u(4), u(52)],
        [boxX2, frontRimY + u(10)],
        [boxX1, frontRimY + u(10)],
      ],
      kraftDark
    );

    // White QR insert popping cleanly out of top box opening
    const qrCardX = Math.floor((newW - insertW) / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    (ctx as any).roundRect(qrCardX - u(3), qrCardY + u(3), insertW + u(6), insertH, u(10));
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = kraftMid;
    ctx.lineWidth = Math.max(1, u(3));
    ctx.beginPath();
    (ctx as any).roundRect(qrCardX, qrCardY, insertW, insertH, u(10));
    ctx.fill();
    ctx.stroke();

    ctx.drawImage(baseCanvas as any, qrCardX + cardPad, qrCardY + cardPad);

    // Front carton body & overhanging side/front flaps
    ctx.fillStyle = kraftMain;
    ctx.strokeStyle = kraftDark;
    ctx.lineWidth = Math.max(1, u(3));
    ctx.beginPath();
    (ctx as any).roundRect(boxX1, frontRimY, boxX2 - boxX1, frontBoxH, u(10));
    ctx.fill();
    ctx.stroke();

    drawPolygon(
      ctx,
      [
        [boxX1, frontRimY],
        [u(6), frontRimY + u(38)],
        [u(16), frontRimY + u(68)],
        [boxX1, frontRimY + u(44)],
      ],
      kraftLight,
      kraftMid,
      Math.max(1, u(3))
    );
    drawPolygon(
      ctx,
      [
        [boxX2, frontRimY],
        [newW - u(6), frontRimY + u(38)],
        [newW - u(16), frontRimY + u(68)],
        [boxX2, frontRimY + u(44)],
      ],
      kraftLight,
      kraftMid,
      Math.max(1, u(3))
    );
    drawPolygon(
      ctx,
      [
        [boxX1 + u(14), frontRimY],
        [boxX2 - u(14), frontRimY],
        [boxX2 - u(26), frontRimY + u(22)],
        [boxX1 + u(26), frontRimY + u(22)],
      ],
      kraftLight,
      kraftMid,
      Math.max(1, u(2))
    );

    if (frontLabel.trim()) {
      ctx.font = getCanvasFont(fontName, fSize);
      const tw = ctx.measureText(frontLabel).width;
      const pillW = Math.min(boxX2 - boxX1 - u(28), tw + u(36));
      const pillH = fSize + u(22);
      const px1 = (newW - pillW) / 2;
      const py1 = frontRimY + u(26) + (frontBoxH - u(26) - pillH) / 2;

      ctx.fillStyle = frameColor;
      ctx.beginPath();
      (ctx as any).roundRect(px1, py1, pillW, pillH, u(8));
      ctx.fill();

      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(frontLabel, newW / 2, py1 + pillH / 2);
    }
    return out;
  }

  // 3. kraft_hang_tag
  if (style === 'kraft_hang_tag') {
    const padSide = Math.max(u(30), Math.round(pad * 0.9));
    const bowTopPad = u(74);
    const bevelH = u(54);
    const labelText = cta.trim();
    const newW = qrW + padSide * 2;
    const fSize = labelText && dummyCtx
      ? fitFontSize(dummyCtx, labelText, Math.max(40, newW - u(48)), Math.max(12, Math.round(effTextSize * 0.62)), fontName)
      : Math.max(12, Math.round(effTextSize * 0.62));
    const labelH = labelText ? fSize + u(30) : u(20);
    const tagTop = bowTopPad;
    const newH = tagTop + bevelH + qrH + u(22) + labelH + u(22);

    const out = createCanvas(newW, newH);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as AnyCanvasContext | null;
    if (!ctx) return baseCanvas;

    const shoulderX = Math.max(u(48), Math.floor(newW / 5));
    const yShoulder = tagTop + bevelH;
    const yBot = newH - u(10);
    const tagPoly: ReadonlyArray<readonly [number, number]> = [
      [shoulderX, tagTop],
      [newW - shoulderX, tagTop],
      [newW - u(10), yShoulder],
      [newW - u(10), yBot],
      [u(10), yBot],
      [u(10), yShoulder],
    ];

    drawPolygon(ctx, tagPoly, '#dab68a', '#9e7248', Math.max(1, u(3)));

    // Clipped kraft grain speckle inside tag contour
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tagPoly[0][0], tagPoly[0][1]);
    for (let i = 1; i < tagPoly.length; i++) ctx.lineTo(tagPoly[i][0], tagPoly[i][1]);
    ctx.closePath();
    ctx.clip();
    const stepG = Math.max(4, u(10));
    const rDot = Math.max(1, u(2));
    for (let gx = u(18); gx < newW - u(18); gx += stepG) {
      for (let gy = tagTop + u(10); gy < yBot - u(10); gy += stepG) {
        const h = (Math.imul(gx, 73856093) ^ Math.imul(gy, 19349663)) & 0xffff;
        if (h < 10000) {
          ctx.fillStyle = h & 1 ? 'rgba(176,136,92,0.55)' : 'rgba(240,212,178,0.55)';
          ctx.beginPath();
          ctx.arc(gx, gy, rDot, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Dashed perimeter stitch border
    const ins = u(14);
    ctx.save();
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([u(10), u(7)]);
    }
    drawPolygon(
      ctx,
      [
        [shoulderX + Math.floor(ins / 2), tagTop + ins],
        [newW - shoulderX - Math.floor(ins / 2), tagTop + ins],
        [newW - u(10) - ins, yShoulder + Math.floor(ins / 2)],
        [newW - u(10) - ins, yBot - ins],
        [u(10) + ins, yBot - ins],
        [u(10) + ins, yShoulder + Math.floor(ins / 2)],
      ],
      undefined,
      'rgba(140, 96, 56, 0.88)',
      Math.max(1, u(2))
    );
    ctx.restore();

    // Crisp white inner card island
    const cardPad = u(10);
    const qx1 = (newW - qrW) / 2;
    const qy1 = yShoulder + u(12);
    ctx.fillStyle = 'rgba(255,255,255,0.97)';
    ctx.beginPath();
    (ctx as any).roundRect(qx1 - cardPad, qy1 - cardPad, qrW + cardPad * 2, qrH + cardPad * 2, u(8));
    ctx.fill();
    ctx.drawImage(baseCanvas as any, qx1, qy1);

    if (labelText) {
      ctx.font = getCanvasFont(fontName, fSize);
      ctx.fillStyle = ensureDarkInkHex(textColor, '#3e2723');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(labelText, newW / 2, qy1 + qrH + cardPad + u(14));
    }

    // Brass eyelet & 3D bow
    const hx = newW / 2;
    const hy = tagTop + u(28);
    const hr = u(13);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#b48448';
    ctx.lineWidth = Math.max(2, u(5));
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const ribbonHex = frameColor.toLowerCase() === '#000000' ? '#6d3b2b' : frameColor;
    const rw = u(18);
    ctx.fillStyle = ribbonHex;
    ctx.fillRect(hx - rw / 2, u(12), rw, hy - u(12));
    drawSatinBow(ctx, hx, tagTop - u(10), u(108), ribbonHex, shadeHex(ribbonHex, -48), Math.max(1, u(2)));
    return out;
  }

  // 4. satin_ribbon_box
  if (style === 'satin_ribbon_box') {
    const outerPad = Math.max(u(26), Math.round(pad * 0.8));
    const topBandH = u(48);
    const labelText = cta.trim() || 'SPECIAL OFFER';
    const ribW = u(28);
    const newW = qrW + outerPad * 2 + u(40);
    const fSize = dummyCtx
      ? fitFontSize(dummyCtx, labelText, Math.max(40, newW - u(44)), Math.max(12, Math.round(effTextSize * 0.62)), fontName)
      : Math.max(12, Math.round(effTextSize * 0.62));
    const footerH = fSize + u(34);
    const newH = topBandH + ribW + u(18) + qrH + footerH + u(16);

    const out = createCanvas(newW, newH);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as AnyCanvasContext | null;
    if (!ctx) return baseCanvas;

    const ribbonHex = luminanceHex(frameColor) > 35 ? frameColor : '#e11d48';
    const ribbonHi = shadeHex(ribbonHex, 38);

    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = ribbonHex;
    ctx.lineWidth = Math.max(2, u(4));
    ctx.beginPath();
    (ctx as any).roundRect(0, 0, newW, newH, Math.max(u(18), cornerRadius));
    ctx.fill();
    ctx.stroke();

    const vx = newW - u(52);
    const hy = topBandH;
    ctx.fillStyle = ribbonHex;
    ctx.fillRect(vx, u(4), ribW, newH - u(8));
    ctx.fillRect(u(4), hy, newW - u(8), ribW);

    ctx.fillStyle = ribbonHi;
    ctx.fillRect(vx + u(6), u(4), u(4), newH - u(8));
    ctx.fillRect(u(4), hy + u(6), newW - u(8), u(4));

    const leftAvail = vx - u(12);
    const qx1 = (leftAvail - qrW) / 2 + u(4);
    const qy1 = hy + ribW + u(18);
    const islandPad = u(10);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    (ctx as any).roundRect(qx1 - islandPad, qy1 - islandPad, qrW + islandPad * 2, qrH + islandPad * 2, u(12));
    ctx.fill();
    ctx.drawImage(baseCanvas as any, qx1, qy1);

    ctx.font = getCanvasFont(fontName, fSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(labelText, qx1 + qrW / 2, qy1 + qrH + islandPad + u(16));

    drawSatinBow(ctx, vx + ribW / 2, hy + ribW / 2, u(88), ribbonHex, shadeHex(ribbonHex, -45), Math.max(1, u(2)));
    return out;
  }

  // 5. sticky_note_taped
  if (style === 'sticky_note_taped') {
    const notePad = Math.max(u(22), Math.round(pad * 0.75));
    const labelText = cta.trim();
    const cardW = qrW + notePad * 2;
    const fSize = labelText && dummyCtx
      ? fitFontSize(dummyCtx, labelText, Math.max(40, cardW - u(24)), Math.max(12, Math.round(effTextSize * 0.58)), fontName)
      : Math.max(12, Math.round(effTextSize * 0.58));
    const labelH = labelText ? fSize + u(22) : 0;
    const cardH = qrH + notePad * 2 + labelH;

    const noteHex = luminanceHex(frameColor) > 195 ? frameColor : '#fef08a';
    const noteShadowHex = shadeHex(noteHex, -24);

    const rad = (5 * Math.PI) / 180;
    const rotW = Math.round(cardW * Math.cos(rad) + cardH * Math.sin(rad));
    const rotH = Math.round(cardH * Math.cos(rad) + cardW * Math.sin(rad));
    const tapeTopExtra = u(28);
    const margin = u(16);
    const newW = rotW + margin * 2;
    const newH = rotH + tapeTopExtra + margin * 2;

    const out = createCanvas(newW, newH);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as AnyCanvasContext | null;
    if (!ctx) return baseCanvas;

    const centerX = newW / 2;
    const centerY = tapeTopExtra + margin + rotH / 2;

    // Cast shadow behind rotated sticky note
    ctx.save();
    ctx.translate(centerX + u(5), centerY + u(8));
    ctx.rotate(rad);
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    (ctx as any).roundRect(-cardW / 2, -cardH / 2, cardW, cardH, u(8));
    ctx.fill();
    ctx.restore();

    // Rotated Post-It note card + fold corner + QR + label
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rad);
    const ox = -cardW / 2;
    const oy = -cardH / 2;
    ctx.fillStyle = noteHex;
    ctx.beginPath();
    (ctx as any).roundRect(ox, oy, cardW, cardH, u(8));
    ctx.fill();

    drawPolygon(
      ctx,
      [
        [ox + cardW - u(38), oy + cardH],
        [ox + cardW, oy + cardH - u(38)],
        [ox + cardW - u(32), oy + cardH - u(32)],
      ],
      noteShadowHex
    );

    const padIn = u(8);
    ctx.fillStyle = 'rgba(255,255,255,0.97)';
    ctx.beginPath();
    (ctx as any).roundRect(ox + notePad - padIn, oy + notePad - padIn, qrW + padIn * 2, qrH + padIn * 2, u(8));
    ctx.fill();
    ctx.drawImage(baseCanvas as any, ox + notePad, oy + notePad);

    if (labelText) {
      ctx.font = getCanvasFont(fontName, fSize);
      ctx.fillStyle = ensureDarkInkHex(textColor, '#18181b');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(labelText, 0, oy + notePad + qrH + padIn + u(10));
    }
    ctx.restore();

    // Top diagonal serrated translucent masking tape strip
    const tapeW = Math.max(u(118), Math.round(cardW * 0.44));
    const tapeH = u(36);
    ctx.save();
    ctx.translate(newW / 2 - u(4), u(6) + tapeH / 2);
    ctx.rotate((-4 * Math.PI) / 180);
    const tx0 = -tapeW / 2;
    const ty0 = -tapeH / 2;
    const tapePts: Array<[number, number]> = [
      [tx0 + u(5), ty0],
      [tx0 + tapeW - u(5), ty0],
    ];
    const stepY = Math.max(3, u(6));
    for (let yy = stepY; yy < tapeH; yy += stepY) {
      tapePts.push([tx0 + tapeW - ((Math.floor(yy / stepY) % 2) ? 0 : u(5)), ty0 + yy]);
    }
    tapePts.push([tx0 + tapeW - u(5), ty0 + tapeH], [tx0 + u(5), ty0 + tapeH]);
    for (let yy = tapeH - stepY; yy > 0; yy -= stepY) {
      tapePts.push([tx0 + ((Math.floor(yy / stepY) % 2) ? u(5) : 0), ty0 + yy]);
    }
    drawPolygon(ctx, tapePts, 'rgba(253, 224, 130, 0.76)', 'rgba(202, 162, 68, 0.58)', 1);
    ctx.restore();

    return out;
  }

  // 6. latte_art_cup
  if (style === 'latte_art_cup') {
    const diag = Math.ceil(Math.hypot(qrW, qrH));
    const foamR = Math.floor(diag / 2) + u(12);
    const espressoRing = u(18);
    const ceramicLip = u(16);
    const mugR = foamR + espressoRing + ceramicLip;
    const handleW = u(54);
    const coasterPad = Math.max(u(28), Math.round(pad * 0.8));

    const labelText = cta.trim();
    const newW = (mugR + coasterPad) * 2 + handleW + u(10);
    const fSize = labelText && dummyCtx
      ? fitFontSize(dummyCtx, labelText, Math.max(40, newW - u(48)), Math.max(12, Math.round(effTextSize * 0.62)), fontName)
      : Math.max(12, Math.round(effTextSize * 0.62));
    const headerH = labelText ? fSize + u(28) : u(14);
    const newH = headerH + (mugR + coasterPad) * 2 + u(8);

    const out = createCanvas(newW, newH);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as AnyCanvasContext | null;
    if (!ctx) return baseCanvas;

    ctx.fillStyle = '#f3e8da';
    ctx.strokeStyle = '#d2bca2';
    ctx.lineWidth = Math.max(2, u(4));
    ctx.beginPath();
    (ctx as any).roundRect(0, 0, newW, newH, Math.max(u(20), cornerRadius));
    ctx.fill();
    ctx.stroke();

    if (labelText) {
      ctx.font = getCanvasFont(fontName, fSize);
      ctx.fillStyle = ensureDarkInkHex(textColor, '#3e2723');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(labelText, newW / 2 - handleW / 4, u(16));
    }

    const mugCx = coasterPad + mugR;
    const mugCy = headerH + mugR + Math.floor(coasterPad / 2);

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.arc(mugCx + u(11), mugCy + u(14), mugR + u(3), 0, Math.PI * 2);
    ctx.fill();

    // Right ceramic handle
    const hx1 = mugCx + mugR - u(14);
    const hy1 = mugCy - u(32);
    const ceramicHex = luminanceHex(frameColor) < 40 ? '#fffdf9' : shadeHex(frameColor, 60);
    ctx.fillStyle = ceramicHex;
    ctx.strokeStyle = '#b4a28e';
    ctx.lineWidth = Math.max(1, u(4));
    ctx.beginPath();
    (ctx as any).roundRect(hx1, hy1, handleW, u(64), u(26));
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f3e8da';
    ctx.beginPath();
    (ctx as any).roundRect(hx1 + u(10), hy1 + u(14), handleW - u(26), u(36), u(14));
    ctx.fill();

    // Mug concentric rings + white steamed milk foam island
    ctx.fillStyle = '#fffdf9';
    ctx.strokeStyle = '#c0aa94';
    ctx.lineWidth = Math.max(1, u(4));
    ctx.beginPath();
    ctx.arc(mugCx, mugCy, mugR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const esprR = mugR - ceramicLip;
    ctx.fillStyle = '#422414';
    ctx.beginPath();
    ctx.arc(mugCx, mugCy, esprR, 0, Math.PI * 2);
    ctx.fill();

    const caramelR = esprR - Math.max(4, Math.floor(espressoRing / 2));
    ctx.fillStyle = '#9a5c2a';
    ctx.beginPath();
    ctx.arc(mugCx, mugCy, caramelR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mugCx, mugCy, foamR, 0, Math.PI * 2);
    ctx.fill();

    // Corner coaster bean accents
    const beans: ReadonlyArray<readonly [number, number]> = [
      [coasterPad + u(8), newH - coasterPad],
      [newW - u(34), newH - coasterPad],
    ];
    for (const [bx, by] of beans) {
      const br = u(13);
      ctx.fillStyle = '#4a2a18';
      ctx.beginPath();
      ctx.ellipse(bx, by, br, br * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#f3e8da';
      ctx.lineWidth = Math.max(1, u(2));
      ctx.beginPath();
      ctx.moveTo(bx - br * 0.6, by);
      ctx.lineTo(bx + br * 0.6, by);
      ctx.stroke();
    }

    ctx.drawImage(baseCanvas as any, mugCx - qrW / 2, mugCy - qrH / 2);
    return out;
  }

  return baseCanvas;
}
