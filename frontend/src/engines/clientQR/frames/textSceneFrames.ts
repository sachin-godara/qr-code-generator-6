import { createCanvas, type AnyCanvas } from '../canvasFactory';
import { SILHOUETTE_SPECS } from '../silhouetteData';
import { fitFontSize, getCanvasFont, hexToRgb, hexToRgbaStr, mixHex, ensureReadableInkHex, shadeHex } from './colorAndFontUtils';
import type { TextFrameParams } from './textTypes';

export function applySceneTextFrame(params: TextFrameParams): AnyCanvas | null {
  const {
    baseCanvas, config, textStyle, text, qrW, qrH,
    frameColor, textColor, fontName, textSize, pad, cornerRadius, borderThickness, sf, sc,
  } = params;

  // 25. coffee_cup
  if (textStyle === 'coffee_cup') {
    const cupW = sc(90);
    const newW = qrW + pad * 4 + cupW;
    const maxBagW = qrW + pad * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxBagW - sc(20), textSize, fontName) : textSize;
    const bagH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + bagH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bagX1 = pad + cupW;
    const bagY1 = pad + sc(20);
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
    const foldY = bagY1 + sc(15);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(bagX1 + borderThickness, bagY1 + borderThickness);
    ctx.lineTo(bagX2 - borderThickness, bagY1 + borderThickness);
    ctx.lineTo(bagX2 - sc(15) - borderThickness, foldY);
    ctx.lineTo(bagX1 + sc(15) + borderThickness, foldY);
    ctx.closePath();
    ctx.fill();

    // Paste QR Code on the bag
    ctx.drawImage(baseCanvas, bagX1 + pad, bagY1 + pad + sc(10));

    // 2. Takeaway paper cup on the left matching Python
    const cxC = pad + Math.floor(cupW / 2) - sc(10);
    const cyC = Math.floor(newH / 2) + sc(10);
    const cupY1 = cyC - sc(50);
    const cupY2 = cyC + sc(60);
    const cupTx = sc(30);
    const cupBx = sc(20);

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
    ctx.moveTo(cxC - sc(26), cyC - sc(20));
    ctx.lineTo(cxC + sc(26), cyC - sc(20));
    ctx.lineTo(cxC + sc(23), cyC + sc(20));
    ctx.lineTo(cxC - sc(23), cyC + sc(20));
    ctx.closePath();
    ctx.fill();

    // Cup outline
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, sc(6));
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
    ctx.roundRect(cxC - cupTx - sc(4), cupY1 - sc(10), (cupTx + sc(4)) * 2, sc(10), sc(4));
    ctx.fill();

    // Cup sip tab
    ctx.fillRect(cxC - sc(6), cupY1 - sc(15), sc(12), sc(5));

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
    const handleW = sc(60);
    const newW = qrW + pad * 4 + handleW;
    const maxLabelW = qrW + pad * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const mugX1 = pad;
    const mugY1 = pad;
    const mugX2 = newW - pad - handleW;
    const mugY2 = newH - pad;

    // Handle
    const hx1 = mugX2 - sc(10);
    const hx2 = newW - pad;
    const hy1 = pad + sc(80);
    const hy2 = mugY2 - sc(80);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(hx1, hy1, hx2 - hx1, hy2 - hy1, sc(25));
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.roundRect(hx1, hy1 + sc(18), hx2 - hx1 - sc(18), hy2 - hy1 - sc(36), sc(15));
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
    const qrY = mugY1 + Math.floor((mugY2 - mugY1 - labelH - qrH) / 2) + sc(10);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblY1 = mugY2 - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(mugX1 + borderThickness, lblY1, mugX2 - mugX1 - borderThickness * 2, labelH, sc(10));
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + strawH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Straw
    const sx = Math.floor(newW / 2);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(16));
    ctx.beginPath();
    ctx.moveTo(sx, strawH + pad);
    ctx.lineTo(sx, pad * 2);
    ctx.lineTo(sx - sc(30), pad);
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
    ctx.lineWidth = borderThickness > 0 ? borderThickness : Math.max(1, sc(8));
    ctx.beginPath();
    ctx.moveTo(...ptTL); ctx.lineTo(...ptTR); ctx.lineTo(...ptBR); ctx.lineTo(...ptBL);
    ctx.closePath();
    ctx.stroke();

    // Rim of cup
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pad - sc(10), yTop - sc(5), newW - (pad - sc(10)) * 2, sc(15), sc(6));
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = yTop + Math.floor((yBottom - yTop - labelH - qrH) / 2);

    const cardP = sc(10);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - cardP, qrY - cardP, qrW + cardP * 2, qrH + cardP * 2, sc(12));
    ctx.fill();

    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblW = Math.max(ctx.measureText(text).width + pad * 2, newW - pad * 4.5);
    const lblX1 = Math.floor((newW - lblW) / 2);
    const lblY1 = yBottom - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(lblX1, lblY1, lblW, labelH, sc(10));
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxDomeW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + domeH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const yPlatter = newH - pad - labelH - sc(15);
    const domeY1 = pad + domeH;
    const domeY2 = yPlatter;
    const domeRx = (newW - pad * 2) / 2;
    const domeRy = (domeY2 + sc(20) - domeY1) / 2;
    const domeCy = (domeY1 + domeY2 + sc(20)) / 2;

    // Semi-transparent dome fill matching PIL alpha 60
    ctx.fillStyle = hexToRgbaStr(frameColor, 60 / 255);
    ctx.beginPath();
    ctx.ellipse(newW / 2, domeCy, domeRx, domeRy, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Dome arc outline
    const bt = borderThickness > 0 ? borderThickness : Math.max(1, sc(6));
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath();
    ctx.ellipse(newW / 2, domeCy, domeRx, domeRy, 0, Math.PI, 0);
    ctx.stroke();

    // Knob on top of dome
    const knobR = sc(14);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(newW / 2, domeY1 + sc(4), knobR, 0, Math.PI * 2);
    ctx.fill();

    // Platter base
    ctx.beginPath();
    ctx.roundRect(pad - sc(15), yPlatter, newW - (pad - sc(15)) * 2, sc(16), sc(8));
    ctx.fill();

    // QR Backing Card
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = domeY1 + Math.floor((yPlatter - domeY1 - qrH) / 2) + sc(10);
    const cardP = sc(10);
    const cx1 = qrX - cardP;
    const cy1 = qrY - cardP;
    const cw = qrW + cardP * 2;
    const ch = qrH + cardP * 2;

    if (borderThickness > 0) {
      const btHalf = Math.max(2, Math.floor(borderThickness / 2));
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cx1, cy1, cw, ch, sc(12));
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(cx1 + btHalf, cy1 + btHalf, cw - btHalf * 2, ch - btHalf * 2, Math.max(0, sc(12) - btHalf));
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(cx1, cy1, cw, ch, sc(12));
      ctx.fill();
    }

    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const lblY1 = yPlatter + sc(25);
      const lblY2 = newH - pad;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(pad + sc(10), lblY1, newW - (pad + sc(10)) * 2, lblY2 - lblY1, sc(10));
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
    const boardPad = Math.max(sc(14), Math.round(pad * 0.85));
    const boardW = qrW + boardPad * 2;
    const boardH = qrH + boardPad * 2;
    const legW = Math.max(sc(10), Math.round(pad * 0.65));
    const legH = Math.max(sc(28), Math.round(pad * 1.4));
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, boardW - sc(12), textSize, fontName) : textSize;
    const plankH = text ? fontSize + Math.round(pad * 1.4) : Math.max(sc(22), pad);
    const frameThick = Math.max(sc(8), Math.round(pad * 0.45));
    const newW = boardW + frameThick * 2 + legW * 2;
    const newH = pad + plankH + boardH + frameThick + legH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const legColor = shadeHex(frameColor, -28);
    // Flared A-frame easel legs
    ctx.fillStyle = legColor;
    ctx.beginPath();
    ctx.moveTo(legW, pad + sc(10));
    ctx.lineTo(legW + frameThick, pad + sc(10));
    ctx.lineTo(sc(14), newH - pad * 0.3);
    ctx.lineTo(sc(4), newH - pad * 0.3);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(newW - legW - frameThick, pad + sc(10));
    ctx.lineTo(newW - legW, pad + sc(10));
    ctx.lineTo(newW - sc(4), newH - pad * 0.3);
    ctx.lineTo(newW - sc(14), newH - pad * 0.3);
    ctx.closePath();
    ctx.fill();

    // Wooden/brand outer board housing
    const outerX = legW;
    const outerY = pad;
    const outerW = newW - legW * 2;
    const outerH = plankH + boardH + frameThick;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(outerX, outerY, outerW, outerH, sc(12));
    ctx.fill();

    // Top sign header divider highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(outerX + frameThick, outerY + plankH - Math.max(1, sc(2)), outerW - frameThick * 2, Math.max(1, sc(2)));

    // Slate chalkboard interior
    const slateX = outerX + frameThick;
    const slateY = outerY + plankH;
    ctx.fillStyle = '#1e242b';
    ctx.beginPath();
    ctx.roundRect(slateX, slateY, boardW, boardH, sc(6));
    ctx.fill();

    // Subtle dashed chalk border
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.setLineDash([sc(6), sc(5)]);
    ctx.strokeRect(slateX + sc(6), slateY + sc(6), boardW - sc(12), boardH - sc(12));
    ctx.restore();

    // Clean white QR card inside chalkboard
    const matPad = sc(6);
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = slateY + boardPad;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(6));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, outerY + plankH / 2);
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.roundRect(newW / 2 - sc(26), outerY + plankH / 2 - sc(2), sc(52), sc(4), sc(2));
      ctx.fill();
    }
    return out;
  }

  // 30. wine_glass
  if (textStyle === 'wine_glass') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad : pad;
    const bowlW = qrW + pad * 4;
    const bowlH = qrH + pad * 2 + lblH;
    const stemW = pad;
    const stemH = pad * 4;
    const baseW = Math.floor(bowlW / 2);
    const newW = bowlW;
    const newH = bowlH + stemH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad : pad;
    const bunTopH = lblH + pad * 2;
    const bunBottomH = pad * 3;
    const pattyH = pad;
    const lettuceH = Math.floor(pad / 2);
    const newW = qrW + pad * 4;
    const qrAreaH = qrH + pad * 2;
    const newH = bunTopH + lettuceH + pattyH + qrAreaH + bunBottomH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrW * 1.5, textSize, fontName);
    const lblH = fontSize + pad * 2;
    const plateD = Math.max(qrW + pad * 4, qrH + pad * 4);
    const utensilW = pad * 2;
    const newW = plateD + utensilW * 2 + pad * 2;
    const newH = plateD + lblH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    ctx.fillRect(fx + Math.floor(utensilW / 2) - Math.max(1, sc(2)), py1 + utensilW, Math.max(1, sc(4)), plateD - utensilW * 2);
    ctx.fillRect(fx, py1, utensilW, utensilW);

    // Knife (right)
    const kx = px1 + plateD + Math.floor(pad / 2);
    ctx.fillRect(kx + Math.floor(utensilW / 2) - Math.max(1, sc(2)), py1 + utensilW, Math.max(1, sc(4)), plateD - utensilW * 2);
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const lblH = fontSize + pad * 2;
    const newW = Math.floor((qrW + pad * 4) * 1.2);
    const newH = Math.floor((qrH + lblH + pad * 6) * 1.2);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const lblH = fontSize + pad * 2;
    const newW = qrW + pad * 6;
    const newH = qrH + pad * 6 + lblH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Nori seaweed
    const noriR = Math.max(cornerRadius, sc(40));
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
    ctx.roundRect(tagX1, newH - lblH - pad, tw + pad * 2, lblH + pad, sc(8));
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
    const foamH = sc(60);
    const mugW = qrW + pad * 4;
    const mugH = qrH + pad * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, mugW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const fullW = mugW + sc(100);
    const fullH = foamH + mugH + labelH + sc(20);

    const out = createCanvas(10, 10);
    out.width = fullW;
    out.height = fullH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const mugX = sc(20);
    const mugY = foamH;

    // Handle (right side) matching PIL width of 80 (handleX - 20 to handleX + 60)
    const handleW = sc(60);
    const handleH = mugH - sc(40);
    const handleX = mugX + mugW;
    const handleY = mugY + sc(30);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(12));
    ctx.beginPath();
    ctx.roundRect(handleX - sc(20), handleY, handleW + sc(20), handleH, sc(20));
    ctx.stroke();

    // Mug body
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mugX, mugY, mugW, mugH);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, sc(8));
    ctx.strokeRect(mugX, mugY, mugW, mugH);

    // Base/Text Area
    const baseY1 = mugY + mugH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(mugX, baseY1, mugW, labelH, sc(10));
    ctx.fill();
    ctx.fillRect(mugX, baseY1, mugW, sc(10));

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
      [mugX - sc(10), mugY - sc(20), sc(50)],
      [mugX + sc(20), mugY - sc(40), sc(70)],
      [mugX + sc(70), mugY - sc(50), sc(90)],
      [mugX + sc(130), mugY - sc(40), sc(80)],
      [mugX + mugW - sc(50), mugY - sc(30), sc(60)],
      [mugX - sc(20), mugY + sc(10), sc(40)],
      [mugX + mugW - sc(20), mugY + sc(10), sc(30)],
    ];
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, sc(6));
    for (const [fx, fy, fsize] of foamCircles) {
      ctx.beginPath();
      ctx.arc(fx + fsize / 2, fy + fsize / 2, fsize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Clean inner overlap (reduced by 6px matching PIL ellipse inset)
    for (const [fx, fy, fsize] of foamCircles) {
      ctx.beginPath();
      ctx.arc(fx + fsize / 2, fy + fsize / 2, Math.max(1, fsize / 2 - sc(6)), 0, Math.PI * 2);
      ctx.fill();
    }

    return out;
  }

  // 36. ice_cream_cone
  if (textStyle === 'ice_cream_cone') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad * 2 : pad * 2;
    const scoopD = Math.max(qrW, qrH) + pad * 4;
    const coneH = qrH * 1.5;
    const newW = scoopD;
    const newH = scoopD + Math.floor(coneH);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
      ctx.roundRect(0, banY1, newW, lblH, sc(8));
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad * 2 : pad * 2;
    const potW = qrW + pad * 4;
    const potH = qrH + pad * 4;
    const spoutW = pad * 3;
    const handleW = pad * 3;
    const newW = potW + spoutW + handleW;
    const newH = potH + pad * 2 + (text ? lblH : 0);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
      ctx.roundRect(handleW + pad, by1, potW - pad * 2, lblH, sc(10));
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + pad * 2 : pad * 2;
    const bowlW = qrW + pad * 6;
    const bowlH = qrH + pad * 4;
    const steamH = pad * 3;
    const newW = bowlW;
    const newH = bowlH + steamH + lblH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
      ctx.roundRect(pad * 2, by1, newW - pad * 4, lblH, sc(10));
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
    const handleH = sc(56);
    const cuffH = sc(22);
    const newW = qrW + pad * 4;
    const maxBagW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxBagW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.7) : pad;
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.6)) : sc(4);
    const newH = pad + handleH + cuffH + qrH + pad * 2.2 + labelH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const bagX = pad;
    const bagY = pad + handleH;
    const bagW = newW - pad * 2;
    const bagH = newH - pad - bagY;
    const rad = Math.min(sc(14), Math.max(sc(6), cornerRadius));
    const cx = newW / 2;

    // Back cord loop hint + front rope cord handle anchored to metallic eyelets
    const gromDist = Math.min(bagW * 0.28, sc(56));
    const gromY = bagY + cuffH * 0.62;
    ctx.strokeStyle = shadeHex(frameColor, -34);
    ctx.lineWidth = Math.max(3, sc(7));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - gromDist + sc(6), gromY);
    ctx.bezierCurveTo(cx - gromDist + sc(6), pad, cx + gromDist + sc(6), pad, cx + gromDist + sc(6), gromY);
    ctx.stroke();

    // Bag body fill
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(bagX, bagY, bagW, bagH, rad);
    ctx.fill();

    // Subtle vertical retail side gusset shadows
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bagX, bagY, bagW, bagH, rad);
    ctx.clip();
    const gussetW = Math.max(sc(8), Math.round(pad * 0.45));
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.1);
    ctx.fillRect(bagX, bagY, gussetW, bagH);
    ctx.fillRect(bagX + bagW - gussetW, bagY, gussetW, bagH);

    // Top fold-over boutique cuff
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.16);
    ctx.fillRect(bagX, bagY, bagW, cuffH);
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.35);
    ctx.fillRect(bagX, bagY + cuffH - Math.max(1, sc(1.5)), bagW, Math.max(1, sc(1.5)));

    // Bottom solid brand banner
    if (text) {
      const lblY = bagY + bagH - labelH;
      ctx.fillStyle = frameColor;
      ctx.fillRect(bagX, lblY, bagW, labelH);

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, lblY + labelH / 2);
    }
    ctx.restore();

    // Outer bag outline stroke
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath();
    ctx.roundRect(bagX + bt / 2, bagY + bt / 2, bagW - bt, bagH - bt, rad);
    ctx.stroke();

    // Metallic eyelets + front cord handle
    const eR = Math.max(sc(4), sc(5.5));
    for (const ex of [cx - gromDist, cx + gromDist]) {
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(ex, gromY, eR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = Math.max(1, sc(2));
      ctx.stroke();
    }
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(3, sc(8));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - gromDist, gromY);
    ctx.bezierCurveTo(cx - gromDist, pad - sc(4), cx + gromDist, pad - sc(4), cx + gromDist, gromY);
    ctx.stroke();

    // QR cleanly centered inside bag well
    const wellTop = bagY + cuffH;
    const wellBot = bagY + bagH - (text ? labelH : bt);
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = Math.floor(wellTop + (wellBot - wellTop - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    return out;
  }

  // 40. vinyl_record
  if (textStyle === 'vinyl_record') {
    const sleeveW = qrW + pad * 4;
    const rr = Math.floor(qrH * 0.52);
    const sr = Math.floor(rr * 0.30);
    
    const sx1 = pad;
    const sy1 = pad;
    const sx2 = sleeveW - pad;
    
    // Position vinyl center so label is fully outside the sleeve
    const rx = sx2 + sr + sc(18);
    const newW = rx + rr + pad;
    
    const maxLabelW = sleeveW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + labelH;
    const sy2 = newH - pad;
    
    // Vertical alignment: center the QR, notch, and vinyl disc together
    const qrX = sx1 + Math.floor((sx2 - sx1 - qrW) / 2);
    const qrY = sy1 + Math.floor((sy2 - sy1 - labelH - qrH) / 2);
    const ry = qrY + Math.floor(qrH / 2);
    
    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;
    
    // Determine sleeve background: match config.bgColor, or fallback to '#ffffff'
    const sleeveBg = (config.bgColor && config.bgColor !== 'transparent') ? config.bgColor : '#ffffff';
    
    // 1. Draw Vinyl Record (peeking out on the right)
    // Soft shadow under the vinyl disc
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = sc(12);
    ctx.shadowOffsetX = sc(3);
    ctx.shadowOffsetY = sc(3);
    
    // Main vinyl disc (deep obsidian black)
    ctx.fillStyle = '#111114';
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    
    // Outer rim highlight
    ctx.strokeStyle = '#36363e';
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.strokeStyle = '#222228';
    ctx.lineWidth = Math.max(1, sc(1));
    ctx.beginPath();
    ctx.arc(rx, ry, rr - sc(3), 0, Math.PI * 2);
    ctx.stroke();
    
    // Micro sound grooves with realistic song-track gaps
    const deadWax = sr + sc(16);
    const step = Math.max(3, sc(6));
    const trackGap1 = Math.floor(rr * 0.72);
    const trackGap2 = Math.floor(rr * 0.52);
    
    for (let r = rr - sc(8); r > deadWax; r -= step) {
      if (Math.abs(r - trackGap1) < sc(4) || Math.abs(r - trackGap2) < sc(4)) {
        continue;
      }
      ctx.strokeStyle = (Math.floor(r / step) % 2 === 0) ? '#2c2c34' : '#1a1a20';
      ctx.lineWidth = Math.max(1, sc(1));
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    
    // Dead wax / run-out zone
    ctx.strokeStyle = '#22222a';
    ctx.lineWidth = Math.max(1, sc(1));
    ctx.beginPath();
    ctx.arc(rx, ry, deadWax, 0, Math.PI * 2);
    ctx.stroke();
    
    // Spiral lead-in groove
    ctx.strokeStyle = '#2a2a34';
    ctx.beginPath();
    ctx.arc(rx, ry, deadWax - sc(4), 0.3, Math.PI * 1.2);
    ctx.stroke();
    
    // Center record label (sticker)
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(rx, ry, sr, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = Math.max(1, sc(1.5));
    ctx.beginPath();
    ctx.arc(rx, ry, sr - sc(6), 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = Math.max(1, sc(1));
    ctx.beginPath();
    ctx.arc(rx, ry, sr - sc(12), 0, Math.PI * 2);
    ctx.stroke();
    
    // Center spindle hole with silver grommet ring
    const spindleR = Math.max(2, sc(5));
    const grommetR = spindleR + Math.max(1, sc(2));
    ctx.fillStyle = '#c0c0c8';
    ctx.beginPath();
    ctx.arc(rx, ry, grommetR, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(rx, ry, spindleR, 0, Math.PI * 2);
    ctx.fill();
    
    // 2. Draw Record Sleeve
    const sRad = sc(16);
    const notchW = sc(22);
    const notchH = sc(38);
    
    const drawSleevePath = (pathCtx: any, inset = 0) => {
      const x1 = sx1 + inset;
      const y1 = sy1 + inset;
      const x2 = sx2 - inset;
      const y2 = sy2 - inset;
      const r = Math.max(2, sRad - inset);
      const nw = Math.max(4, notchW - inset);
      const nh = Math.max(6, notchH - inset);
      
      pathCtx.beginPath();
      pathCtx.moveTo(x1 + r, y1);
      pathCtx.lineTo(x2 - r, y1);
      pathCtx.quadraticCurveTo(x2, y1, x2, y1 + r);
      // Down to notch top
      pathCtx.lineTo(x2, ry - nh);
      // Curve inward to the left for thumb notch
      pathCtx.bezierCurveTo(x2 - nw * 1.3, ry - nh * 0.6, x2 - nw * 1.3, ry + nh * 0.6, x2, ry + nh);
      // Down to bottom-right
      pathCtx.lineTo(x2, y2 - r);
      pathCtx.quadraticCurveTo(x2, y2, x2 - r, y2);
      // Left to bottom-left
      pathCtx.lineTo(x1 + r, y2);
      pathCtx.quadraticCurveTo(x1, y2, x1, y2 - r);
      // Up to top-left
      pathCtx.lineTo(x1, y1 + r);
      pathCtx.quadraticCurveTo(x1, y1, x1 + r, y1);
      pathCtx.closePath();
    };
    
    // Fill sleeve body with sleeveBg and subtle shadow on the vinyl
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = sc(10);
    ctx.shadowOffsetX = sc(2);
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = sleeveBg;
    drawSleevePath(ctx, 0);
    ctx.fill();
    ctx.restore();
    
    // Sleeve border
    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      drawSleevePath(ctx, borderThickness / 2);
      ctx.stroke();
    }
    
    // 3. Draw QR code centered in sleeve
    ctx.drawImage(baseCanvas, qrX, qrY);
    
    // 4. Sleeve text label at bottom
    if (text) {
      const lblY1 = sy2 - labelH;
      const botR = Math.max(0, sRad - borderThickness);
      
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(
          sx1 + borderThickness,
          lblY1,
          sx2 - sx1 - borderThickness * 2,
          sy2 - borderThickness - lblY1,
          [sc(4), sc(4), botR, botR]
        );
      } else {
        ctx.rect(
          sx1 + borderThickness,
          lblY1,
          sx2 - sx1 - borderThickness * 2,
          sy2 - borderThickness - lblY1
        );
      }
      ctx.fill();
      
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, (sx1 + sx2) / 2, lblY1 + (sy2 - borderThickness - lblY1) / 2);
    }
    
    return out;
  }

  // 41. security_shield
  if (textStyle === 'security_shield') {
    const newW = qrW + pad * 4.4;
    const maxLabelW = newW - pad * 4.4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(16), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.4) : pad;
    const crestH = sc(30);
    const tipH = sc(48);
    const newH = pad + crestH + qrH + pad * 1.6 + labelH + tipH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = newW / 2;
    const bt = Math.max(sc(5), borderThickness > 0 ? Math.round(borderThickness * 0.75) : sc(8));
    const shX1 = pad;
    const shX2 = newW - pad;
    const shTopPeak = pad + sc(12);
    const shShoulderY = shTopPeak + sc(20);
    const shCurveStartY = newH - pad - tipH - sc(8);
    const shTipY = newH - pad;

    const traceShield = (ins: number) => {
      const x1 = shX1 + ins;
      const x2 = shX2 - ins;
      const topY = shTopPeak + ins;
      const shY = shShoulderY + ins * 0.6;
      const cY = shCurveStartY - ins * 0.4;
      const botY = shTipY - ins * 1.1;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(x2, shY);
      ctx.lineTo(x2, cY);
      ctx.quadraticCurveTo(x2, botY - sc(12), cx, botY);
      ctx.quadraticCurveTo(x1, botY - sc(12), x1, cY);
      ctx.lineTo(x1, shY);
      ctx.closePath();
    };

    // Outer shield + metallic inner bevel + white QR zone
    ctx.fillStyle = frameColor;
    traceShield(0);
    ctx.fill();

    ctx.strokeStyle = mixHex('#ffffff', frameColor, 0.35);
    ctx.lineWidth = Math.max(1.5, sc(2));
    traceShield(Math.max(2, Math.round(bt * 0.4)));
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    traceShield(bt);
    ctx.fill();

    // Clipped bottom heraldic V-ribbon inside inner shield
    if (text) {
      ctx.save();
      traceShield(bt);
      ctx.clip();
      const banTop = shCurveStartY - labelH - sc(4);
      ctx.fillStyle = frameColor;
      ctx.fillRect(shX1, banTop, shX2 - shX1, shTipY - banTop);

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banTop + labelH / 2 + sc(2));
      ctx.restore();
    }

    // Verified crest medallion straddling top shield peak
    const badgeY = shTopPeak + sc(6);
    const brr = sc(16);
    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.arc(cx, badgeY, brr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, sc(2.5));
    ctx.stroke();

    ctx.strokeStyle = ensureReadableInkHex('#ffffff', frameColor);
    ctx.lineWidth = Math.max(2, sc(3));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - sc(6), badgeY + sc(1));
    ctx.lineTo(cx - sc(1.5), badgeY + sc(5.5));
    ctx.lineTo(cx + sc(7), badgeY - sc(4.5));
    ctx.stroke();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = shShoulderY + Math.round(pad * 0.9);
    ctx.drawImage(baseCanvas, qrX, qrY);

    return out;
  }

  // 42. laptop_mockup
  if (textStyle === 'laptop_mockup') {
    const deckH = sc(30);
    const deckLip = sc(6);
    const deckFlare = sc(18);
    const sidePad = Math.max(pad * 2, deckFlare + pad);
    const newW = qrW + sidePad * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW + pad * 2 - sc(16), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.4) : 0;
    const bezPad = sc(12);
    const screenH = qrH + pad * 2 + bezPad;
    const newH = pad + screenH + deckH + deckLip + (text ? sc(12) + labelH : 0) + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const scrX1 = sidePad - sc(10);
    const scrW = qrW + sc(20) + pad * 2;
    const scrX2 = scrX1 + scrW;
    const scrY1 = pad;
    const scrY2 = scrY1 + screenH;
    const cx = newW / 2;

    // Ultrabook lid + subtle metallic frame rim
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(scrX1, scrY1, scrW, screenH, [sc(14), sc(14), sc(4), sc(4)]);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.stroke();

    // Webcam lens dot + green active indicator
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.arc(cx, scrY1 + sc(7), Math.max(2, sc(3)), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(cx + sc(8), scrY1 + sc(7), Math.max(1, sc(1.5)), 0, Math.PI * 2); ctx.fill();

    // Bright white display screen inside lid
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(scrX1 + bezPad, scrY1 + bezPad, scrW - bezPad * 2, screenH - bezPad - sc(8), sc(6));
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = scrY1 + bezPad + Math.floor((screenH - bezPad - sc(8) - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    // 3D perspective brushed aluminum keyboard deck
    const deckY1 = scrY2;
    const deckY2 = deckY1 + deckH;
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(scrX1, deckY1);
    ctx.lineTo(scrX2, deckY1);
    ctx.lineTo(scrX2 + deckFlare, deckY2);
    ctx.lineTo(scrX1 - deckFlare, deckY2);
    ctx.closePath();
    ctx.fill();

    // Recessed keyboard well hint + trackpad outline + front aluminum thickness lip
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(scrX1 + sc(16), deckY1 + sc(5));
    ctx.lineTo(scrX2 - sc(16), deckY1 + sc(5));
    ctx.lineTo(scrX2 - sc(8), deckY1 + Math.round(deckH * 0.56));
    ctx.lineTo(scrX1 + sc(8), deckY1 + Math.round(deckH * 0.56));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(scrX1 - deckFlare, deckY2, scrW + deckFlare * 2, deckLip, [0, 0, sc(6), sc(6)]);
    ctx.fill();

    // Thumb notch centered along lip
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(cx - sc(24), deckY2, sc(48), Math.max(2, sc(4)), sc(2));
    ctx.fill();

    if (text) {
      const banY = deckY2 + deckLip + sc(10);
      const banW = Math.min(newW - pad * 2, scrW + deckFlare);
      const banX = Math.floor((newW - banW) / 2);
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, labelH, Math.min(sc(10), labelH / 2));
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + labelH / 2);
    }
    return out;
  }

  // 43. chef_hat
  if (textStyle === 'chef_hat') {
    const puffH = sc(70);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + puffH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad + puffH;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;
    const cyPuff = pad + sc(40);
    const bt = borderThickness > 0 ? borderThickness : Math.max(1, sc(6));

    // 1. Chef hat outer puffs
    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.ellipse(pad + sc(65), cyPuff + sc(15), sc(40), sc(40), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW - pad - sc(65), cyPuff + sc(15), sc(40), sc(40), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW / 2, pad + sc(45), sc(50), sc(45), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, cornerRadius); ctx.fill();

    // 2. Inner white areas
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(pad + sc(65), cyPuff + sc(15), Math.max(1, sc(40) - bt), Math.max(1, sc(40) - bt), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW - pad - sc(65), cyPuff + sc(15), Math.max(1, sc(40) - bt), Math.max(1, sc(40) - bt), 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(newW / 2, pad + sc(45), Math.max(1, sc(50) - bt), Math.max(1, sc(45) - bt), 0, 0, Math.PI * 2); ctx.fill();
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
    const qrY = cardY1 + Math.floor((cardY2 - cardY1 - labelH - qrH) / 2) + sc(10);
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
    const controlsH = sc(122);
    const newW = qrW + pad * 4.5;
    const maxLabelW = newW - pad * 4.5;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(16), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.5) : 0;
    const bezelPad = sc(14);
    const bezelTop = pad * 1.6;
    const bezelH = qrH + bezelPad * 2 + sc(8);
    const newH = bezelTop + bezelH + controlsH + (text ? labelH + sc(10) : pad) + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cX = pad;
    const cY = pad;
    const cW = newW - pad * 2;
    const cH = newH - pad * 2;
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.5)) : sc(4);
    const shellBg = mixHex('#f1f5f9', frameColor, 0.1);
    const brCorner = Math.max(sc(28), cornerRadius * 2);

    // Classic handheld shell with signature large bottom-right rounded heel
    ctx.fillStyle = shellBg;
    ctx.beginPath();
    ctx.roundRect(cX, cY, cW, cH, [sc(16), sc(16), brCorner, sc(16)]);
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.stroke();

    // Dark glossy LCD bezel
    const scrBezX = cX + pad * 0.85;
    const scrBezW = cW - pad * 1.7;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(scrBezX, bezelTop, scrBezW, bezelH, [sc(10), sc(10), sc(20), sc(10)]);
    ctx.fill();

    // Red power LED inside bezel left
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(scrBezX + sc(8), bezelTop + bezelH * 0.42, Math.max(2, sc(3)), 0, Math.PI * 2); ctx.fill();

    // White LCD display + QR
    const matPad = sc(6);
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = bezelTop + bezelPad;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(4));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    // D-pad on bottom-left
    const ctrlMidY = bezelTop + bezelH + sc(48);
    const dCx = cX + pad * 1.5 + sc(16);
    const armLen = Math.max(sc(28), sc(34));
    const armW = Math.max(sc(8), sc(11));
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(dCx - armW / 2, ctrlMidY - armLen / 2, armW, armLen, sc(3));
    ctx.roundRect(dCx - armLen / 2, ctrlMidY - armW / 2, armLen, armW, sc(3));
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(dCx, ctrlMidY, armW * 0.35, 0, Math.PI * 2); ctx.fill();

    // Tactile diagonal A / B buttons on bottom-right
    const btnAreaX = cX + cW - pad * 1.6 - sc(26);
    const btnR = Math.max(sc(9), sc(11.5));
    const btnColor = frameColor;
    for (const [bx, by] of [[btnAreaX, ctrlMidY + sc(11)], [btnAreaX + sc(26), ctrlMidY - sc(9)]]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath(); ctx.arc(bx, by + sc(2), btnR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = btnColor;
      ctx.beginPath(); ctx.arc(bx, by, btnR, 0, Math.PI * 2); ctx.fill();
    }

    // Select / Start capsule buttons + speaker louver slots
    const pillY = ctrlMidY + sc(38);
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(newW / 2 - sc(30), pillY, sc(24), sc(7), sc(3.5));
    ctx.roundRect(newW / 2 + sc(6), pillY, sc(24), sc(7), sc(3.5));
    ctx.fill();

    // Speaker grill slots near bottom-right heel
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(1.5, sc(2.2));
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const gx = cX + cW - sc(46) + i * sc(8);
      const gy = ctrlMidY + sc(34) + i * sc(2);
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + sc(8), gy + sc(14)); ctx.stroke();
    }

    if (text) {
      const banW = cW - pad * 1.7;
      const banX = Math.floor((newW - banW) / 2);
      const banY = cY + cH - labelH - pad * 0.55;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, labelH, Math.min(sc(10), labelH / 2));
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, banY + labelH / 2);
    }
    return out;
  }

  // 45. map_pin
  if (textStyle === 'map_pin') {
    const diag = Math.hypot(qrW, qrH);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.15) : 0;
    const clearance = Math.max(sc(10), Math.round(pad * 0.55));
    const rInner = Math.ceil(diag / 2 + clearance);
    const ringW = Math.max(sc(14), Math.round(borderThickness * 1.25));
    const rOuter = rInner + ringW;
    const pointerH = Math.max(sc(64), Math.round(rOuter * 0.55));
    const shadowGap = sc(14);
    const newW = (rOuter + pad) * 2;
    const cx = Math.floor(newW / 2);
    const cy = pad + rOuter;
    const tipY = cy + rOuter + pointerH;
    const newH = tipY + shadowGap + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Ground drop shadow ellipse beneath pin tip
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, tipY + sc(4), Math.round(rOuter * 0.36), Math.max(sc(5), sc(8)), 0, 0, Math.PI * 2);
    ctx.fill();

    // Smooth teardrop silhouette from tangent shoulders down to tip
    const ang = 0.44;
    const tanX = rOuter * Math.cos(ang);
    const tanY = cy + rOuter * Math.sin(ang);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, ang, Math.PI - ang, true);
    ctx.quadraticCurveTo(cx - tanX * 0.55, tipY - pointerH * 0.38, cx, tipY);
    ctx.quadraticCurveTo(cx + tanX * 0.55, tipY - pointerH * 0.38, cx + tanX, tanY);
    ctx.closePath();
    ctx.fill();

    // Inner specular ring + circular white QR well (zero QR corner clipping!)
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.25);
    ctx.beginPath(); ctx.arc(cx, cy, rInner + sc(3), 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy, rInner, 0, Math.PI * 2); ctx.fill();

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), Math.floor(cy - qrH / 2));

    // Floating badge across lower collar (safely below QR square)
    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const banW = Math.min(newW - pad * 2, Math.max(tw + pad * 2.2, Math.round(rOuter * 1.08)));
      const banX = Math.floor(cx - banW / 2);
      const banY = Math.floor(cy + rInner + ringW * 0.45);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.beginPath();
      ctx.roundRect(banX, banY + sc(3), banW, labelH, labelH / 2);
      ctx.fill();

      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, labelH, labelH / 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, sc(2.2));
      ctx.stroke();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + labelH / 2);
    }
    return out;
  }

  // 46. diploma_scroll
  if (textStyle === 'diploma_scroll') {
    const rollerH = sc(24);
    const rollHang = sc(14);
    const newW = qrW + pad * 4.5 + rollHang * 2;
    const sheetW = newW - pad * 2 - rollHang * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, sheetW - sc(24), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.4) : 0;
    const sheetH = qrH + pad * 2.4 + (text ? labelH + sc(12) : 0);
    const newH = pad * 2 + rollerH * 2 + sheetH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const sheetX = pad + rollHang;
    const sheetY = pad + rollerH;

    // Warm cream parchment sheet
    ctx.fillStyle = '#fffdf2';
    ctx.fillRect(sheetX, sheetY, sheetW, sheetH);
    ctx.strokeStyle = mixHex('#fffdf2', frameColor, 0.35);
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.strokeRect(sheetX, sheetY, sheetW, sheetH);

    // Classic certificate inner double filigree border
    const inM = sc(9);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.strokeRect(sheetX + inM, sheetY + inM, sheetW - inM * 2, sheetH - inM * 2);
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.45);
    ctx.lineWidth = Math.max(1, sc(1.2));
    ctx.strokeRect(sheetX + inM + sc(4), sheetY + inM + sc(4), sheetW - (inM + sc(4)) * 2, sheetH - (inM + sc(4)) * 2);

    // 3D cylindrical parchment rollers (top & bottom)
    const drawRoller = (ry: number) => {
      const rX = pad;
      const rW = newW - pad * 2;
      const rad = rollerH / 2;
      ctx.fillStyle = shadeHex(frameColor, -18);
      ctx.beginPath();
      ctx.roundRect(rX, ry, rW, rollerH, rad);
      ctx.fill();

      // Cylindrical light highlight stripe
      ctx.fillStyle = mixHex('#ffffff', frameColor, 0.38);
      ctx.beginPath();
      ctx.roundRect(rX + sc(6), ry + sc(4), rW - sc(12), Math.max(3, sc(5)), sc(2.5));
      ctx.fill();

      // Finial wooden/bronze end caps + hollow spiral end circles
      const capW = sc(12);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(rX - sc(3), ry + sc(2), capW, rollerH - sc(4), sc(4));
      ctx.roundRect(rX + rW - capW + sc(3), ry + sc(2), capW, rollerH - sc(4), sc(4));
      ctx.fill();
    };
    drawRoller(pad);
    drawRoller(sheetY + sheetH);

    // Clean white QR card centered on parchment
    const matPad = sc(6);
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = sheetY + Math.round(pad * 1.15);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const banW = sheetW - sc(28);
      const banX = Math.floor((newW - banW) / 2);
      const banY = qrY + qrH + sc(12);
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, labelH, sc(6));
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, newW / 2, banY + labelH / 2);
    }
    return out;
  }

  // 47. pizza_slice
  if (textStyle === 'pizza_slice') {
    const crustH = sc(45);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + crustH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    ctx.beginPath(); ctx.arc(newW / 2 - sc(15), yTop + sc(55), sc(10), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(newW / 2 + sc(20), yTop + sc(75), sc(10), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(newW / 2 - sc(5), yTop + sc(115), sc(10), 0, Math.PI * 2); ctx.fill();

    // Crust & slice border
    const bt = borderThickness > 0 ? borderThickness : Math.max(1, sc(8));
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt + Math.max(1, sc(4));
    ctx.beginPath(); ctx.moveTo(...ptTL); ctx.lineTo(...ptTR); ctx.stroke();

    ctx.lineWidth = bt;
    ctx.beginPath(); ctx.moveTo(...ptTR); ctx.lineTo(...ptTip); ctx.lineTo(...ptTL); ctx.stroke();

    const lblY1 = yBottom + sc(15);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pad + borderThickness, lblY1, newW - (pad + borderThickness) * 2, labelH, sc(10));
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW - sc(10), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.4) : 0;
    const ufoW = Math.min(qrW + pad, sc(170));
    const ufoH = sc(44);
    const newW = qrW + pad * 4.5;
    const ufoY = pad + sc(22);
    const qrY = ufoY + ufoH + sc(28);
    const newH = qrY + qrH + pad + (text ? labelH + sc(14) : pad);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    // Deep cosmic space background rounded frame
    ctx.fillStyle = '#090d1f';
    ctx.beginPath();
    ctx.roundRect(0, 0, newW, newH, Math.max(sc(14), cornerRadius));
    ctx.fill();

    // Ambient starfield
    const stars: Array<[number, number, number]> = [
      [sc(28), sc(28), 2.2], [newW - sc(32), sc(36), 1.8], [sc(48), sc(84), 1.4],
      [newW - sc(50), sc(98), 2.0], [sc(22), newH - sc(74), 1.6], [newW - sc(26), newH - sc(62), 2.2],
      [cx - sc(95), sc(48), 1.3], [cx + sc(92), sc(56), 1.5],
    ];
    for (const [sx, sy, sr] of stars) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(1, sc(sr)), 0, Math.PI * 2); ctx.fill();
    }

    // Layered glowing tractor beam cone
    const beamTopW = ufoW * 0.36;
    const beamBotW = qrW + pad * 1.8;
    const beamBotY = newH - pad - (text ? labelH + sc(6) : 0);
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.28);
    ctx.beginPath();
    ctx.moveTo(cx - beamTopW / 2, ufoY + ufoH * 0.65);
    ctx.lineTo(cx + beamTopW / 2, ufoY + ufoH * 0.65);
    ctx.lineTo(cx + beamBotW / 2, beamBotY);
    ctx.lineTo(cx - beamBotW / 2, beamBotY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(cx - beamTopW * 0.28, ufoY + ufoH * 0.65);
    ctx.lineTo(cx + beamTopW * 0.28, ufoY + ufoH * 0.65);
    ctx.lineTo(cx + (qrW + sc(16)) / 2, beamBotY);
    ctx.lineTo(cx - (qrW + sc(16)) / 2, beamBotY);
    ctx.closePath();
    ctx.fill();

    // Translucent cyan glass cockpit dome
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(cx, ufoY + sc(4), ufoW * 0.24, sc(20), 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.beginPath();
    ctx.arc(cx - ufoW * 0.08, ufoY - sc(5), sc(6), Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();

    // Metallic UFO saucer body + rim lights
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(cx, ufoY + ufoH * 0.48, ufoW / 2, ufoH * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(cx, ufoY + ufoH * 0.34, ufoW * 0.44, ufoH * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    const lightCols = ['#ef4444', '#facc15', '#22c55e', '#facc15', '#ef4444'];
    lightCols.forEach((lc, i) => {
      const lx = cx + (i - 2) * (ufoW * 0.16);
      const ly = ufoY + ufoH * 0.48 + (Math.abs(i - 2) === 0 ? sc(3) : 0);
      ctx.fillStyle = lc;
      ctx.beginPath(); ctx.arc(lx, ly, Math.max(2, sc(3.6)), 0, Math.PI * 2); ctx.fill();
    });

    // Crisp white rounded QR mount inside tractor beam
    const matPad = sc(6);
    const qrX = Math.floor((newW - qrW) / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(8));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const banW = Math.min(newW - pad * 2, Math.max(tw + pad * 2, qrW + sc(16)));
      const banX = Math.floor(cx - banW / 2);
      const banY = qrY + qrH + sc(12);
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, labelH, labelH / 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = Math.max(1, sc(1.5));
      ctx.stroke();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + labelH / 2);
    }
    return out;
  }

  // 49. retro_tv_set
  if (textStyle === 'retro_tv_set') {
    const panelW = sc(74);
    const bezPad = sc(14);
    const antH = sc(44);
    const legsH = sc(22);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW + panelW - sc(16), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.4) : sc(14);
    const cabW = qrW + bezPad * 2 + pad * 2 + panelW;
    const newW = cabW + pad * 2;
    const cabY1 = pad + antH;
    const scrH = qrH + bezPad * 2;
    const cabH = pad + scrH + labelH + pad * 1.5;
    const newH = cabY1 + cabH + legsH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cabX1 = pad;
    const cabX2 = cabX1 + cabW;
    const cx = Math.floor(newW / 2);

    // Mid-century angled wooden TV legs at bottom
    const legCol = shadeHex(frameColor, -34);
    ctx.fillStyle = legCol;
    ctx.beginPath();
    ctx.moveTo(cabX1 + sc(26), cabY1 + cabH - sc(4));
    ctx.lineTo(cabX1 + sc(42), cabY1 + cabH - sc(4));
    ctx.lineTo(cabX1 + sc(24), cabY1 + cabH + legsH);
    ctx.lineTo(cabX1 + sc(12), cabY1 + cabH + legsH);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cabX2 - sc(42), cabY1 + cabH - sc(4));
    ctx.lineTo(cabX2 - sc(26), cabY1 + cabH - sc(4));
    ctx.lineTo(cabX2 - sc(12), cabY1 + cabH + legsH);
    ctx.lineTo(cabX2 - sc(24), cabY1 + cabH + legsH);
    ctx.closePath();
    ctx.fill();

    // Rabbit-ear V-antennas + spherical tips
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(cx, cabY1 + sc(2), sc(14), Math.PI, 0);
    ctx.fill();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(2, sc(3.5));
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - sc(4), cabY1); ctx.lineTo(cx - sc(54), pad + sc(6)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + sc(4), cabY1); ctx.lineTo(cx + sc(50), pad + sc(2)); ctx.stroke();

    for (const [tx, ty] of [[cx - sc(54), pad + sc(6)], [cx + sc(50), pad + sc(2)]]) {
      ctx.fillStyle = '#64748b';
      ctx.beginPath(); ctx.arc(tx, ty, Math.max(3, sc(5.5)), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(tx - sc(1.2), ty - sc(1.2), Math.max(1.2, sc(2)), 0, Math.PI * 2); ctx.fill();
    }

    // Rounded TV console cabinet
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cabX1, cabY1, cabW, cabH, Math.max(sc(16), cornerRadius));
    ctx.fill();
    ctx.strokeStyle = shadeHex(frameColor, -38);
    ctx.lineWidth = Math.max(2, sc(3.5));
    ctx.stroke();

    // Recessed CRT bezel & bright curved white screen framing QR
    const scrX1 = cabX1 + pad;
    const scrY1 = cabY1 + pad;
    const scrW = qrW + bezPad * 2;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(scrX1, scrY1, scrW, scrH, sc(16));
    ctx.fill();

    const matPad = sc(6);
    const qrX = scrX1 + bezPad;
    const qrY = scrY1 + bezPad;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(10));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Control panel recessed well (twin rotary knobs + speaker louvres)
    const pnlX = scrX1 + scrW + sc(8);
    const pnlW = panelW - sc(12);
    ctx.fillStyle = shadeHex(frameColor, -22);
    ctx.beginPath();
    ctx.roundRect(pnlX, scrY1, pnlW, scrH, sc(10));
    ctx.fill();

    const dialCx = pnlX + pnlW / 2;
    const knobR = Math.min(sc(14), Math.max(sc(9), Math.round(pnlW * 0.24)));
    for (const dy of [scrY1 + sc(26), scrY1 + sc(66)]) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(dialCx, dy, knobR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.arc(dialCx, dy, knobR * 0.58, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(1.5, sc(2));
      ctx.beginPath(); ctx.moveTo(dialCx, dy - knobR * 0.48); ctx.lineTo(dialCx + sc(3), dy); ctx.stroke();
    }

    const grillTop = Math.min(scrY1 + scrH - sc(46), scrY1 + sc(96));
    ctx.strokeStyle = shadeHex(frameColor, -55);
    ctx.lineWidth = Math.max(1.5, sc(2.5));
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(dialCx - pnlW * 0.28, grillTop + i * sc(8));
      ctx.lineTo(dialCx + pnlW * 0.28, grillTop + i * sc(8));
      ctx.stroke();
    }

    if (text) {
      const banBg = shadeHex(frameColor, -30);
      const banY = scrY1 + scrH + Math.round(pad * 0.65);
      const banW = cabW - pad * 2;
      const banX = cabX1 + pad;
      ctx.fillStyle = banBg;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, labelH, Math.min(sc(8), labelH / 2));
      ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, banBg);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + labelH / 2);
    }
    return out;
  }

  // 50. magic_mirror
  if (textStyle === 'magic_mirror') {
    const newW = qrW + pad * 5;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW + pad - sc(12), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.4) : 0;
    const crownH = sc(28);
    const frameThick = sc(16);
    const innerArchTop = pad + crownH + frameThick;
    const archR = Math.floor((newW - pad * 2) / 2);
    const innerArchR = archR - frameThick;
    const qrY = innerArchTop + Math.max(sc(22), Math.round(innerArchR * 0.24));
    const sillBot = qrY + qrH + pad * 1.4 + (text ? labelH * 0.45 : sc(10));
    const newH = Math.ceil(sillBot + (text ? labelH * 0.65 : sc(12)) + pad);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const mx1 = pad;
    const mx2 = newW - pad;
    const archCy = pad + crownH + archR;

    // Ornate crown finial spire above mirror arch
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(cx - sc(28), pad + crownH + sc(6));
    ctx.quadraticCurveTo(cx - sc(14), pad + sc(10), cx, pad + sc(2));
    ctx.quadraticCurveTo(cx + sc(14), pad + sc(10), cx + sc(28), pad + crownH + sc(6));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.35);
    ctx.beginPath(); ctx.arc(cx, pad + sc(7), sc(4), 0, Math.PI * 2); ctx.fill();

    // Sculpted arched mirror outer frame + beveled accent trim
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(cx, archCy, archR, Math.PI, 0);
    ctx.lineTo(mx2, sillBot);
    ctx.lineTo(mx1, sillBot);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = mixHex('#ffffff', frameColor, 0.4);
    ctx.lineWidth = Math.max(2, sc(2.5));
    ctx.beginPath();
    ctx.arc(cx, archCy, archR - sc(6), Math.PI, 0);
    ctx.lineTo(mx2 - sc(6), sillBot - sc(6));
    ctx.lineTo(mx1 + sc(6), sillBot - sc(6));
    ctx.closePath();
    ctx.stroke();

    // Reflective mirror glass well + clipped diagonal sheen lines
    const gx1 = mx1 + frameThick;
    const gx2 = mx2 - frameThick;
    const gBot = sillBot - frameThick;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, archCy, innerArchR, Math.PI, 0);
    ctx.lineTo(gx2, gBot);
    ctx.lineTo(gx1, gBot);
    ctx.closePath();
    ctx.fillStyle = mixHex('#eef2ff', frameColor, 0.14);
    ctx.fill();
    ctx.clip();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.beginPath();
    ctx.moveTo(gx1, archCy - innerArchR * 0.2);
    ctx.lineTo(gx1 + sc(58), innerArchTop - sc(10));
    ctx.lineTo(gx1 + sc(86), innerArchTop - sc(10));
    ctx.lineTo(gx1, archCy + sc(12));
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Crisp white QR plate centered inside mirror glass
    const matPad = sc(6);
    const qrX = Math.floor((newW - qrW) / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(8));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Sculpted plaque at base sill holding legible CTA
    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const plqW = Math.min(newW - pad * 2, Math.max(tw + pad * 2.2, qrW + pad * 0.8));
      const plqX = Math.floor(cx - plqW / 2);
      const plqY = Math.floor(sillBot - labelH * 0.45);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.roundRect(plqX, plqY + sc(3), plqW, labelH, labelH / 2);
      ctx.fill();

      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(plqX, plqY, plqW, labelH, labelH / 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, sc(2.2));
      ctx.stroke();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, plqY + labelH / 2);
    }
    return out;
  }

  // 51. open_book
  if (textStyle === 'open_book') {
    const newW = qrW * 2 + pad * 5;
    const newH = qrH + pad * 3.5;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const covPad = sc(10);
    // Hardcover cloth/leather binding backing
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(covPad, covPad, newW - covPad * 2, newH - covPad * 2, sc(12));
    ctx.fill();
    ctx.strokeStyle = shadeHex(frameColor, -34);
    ctx.lineWidth = Math.max(2, sc(3));
    ctx.stroke();

    // Stacked page edges under pages
    const pageM = sc(20);
    const spineW = sc(8);
    ctx.fillStyle = '#e2d9c8';
    ctx.beginPath();
    ctx.roundRect(pageM - sc(4), pageM + sc(3), newW - (pageM - sc(4)) * 2, newH - pageM * 2, sc(6));
    ctx.fill();

    // Left & right ivory book pages
    const lx1 = pageM;
    const ly1 = pageM;
    const lx2 = cx - Math.floor(spineW / 2);
    const ly2 = newH - pageM;
    const rx1 = cx + Math.floor(spineW / 2);
    const ry1 = pageM;
    const rx2 = newW - pageM;
    const ry2 = newH - pageM;

    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.roundRect(lx1, ly1, lx2 - lx1, ly2 - ly1, [sc(6), sc(2), sc(2), sc(6)]);
    ctx.roundRect(rx1, ry1, rx2 - rx1, ry2 - ry1, [sc(2), sc(6), sc(6), sc(2)]);
    ctx.fill();

    // Center spine gutter shadow + ribbon bookmark at bottom spine
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(cx - Math.floor(spineW / 2), ly1, spineW, ly2 - ly1);
    ctx.fillStyle = shadeHex(frameColor, -22);
    ctx.beginPath();
    ctx.moveTo(cx - sc(8), ly2 - sc(2));
    ctx.lineTo(cx + sc(8), ly2 - sc(2));
    ctx.lineTo(cx + sc(8), ly2 + sc(14));
    ctx.lineTo(cx, ly2 + sc(8));
    ctx.lineTo(cx - sc(8), ly2 + sc(14));
    ctx.closePath();
    ctx.fill();

    // Crisp white QR frame on right page
    const qx = Math.floor(rx1 + (rx2 - rx1 - qrW) / 2);
    const qy = Math.floor(ry1 + (ry2 - ry1 - qrH) / 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qx - sc(4), qy - sc(4), qrW + sc(8), qrH + sc(8));
    ctx.drawImage(baseCanvas, qx, qy);

    // Decorative editorial plaque on left page holding readable text
    const leftW = lx2 - lx1;
    const leftCx = Math.floor((lx1 + lx2) / 2);
    const leftCy = Math.floor((ly1 + ly2) / 2);
    // Faint ruled book page header & footer rules
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.25);
    ctx.fillRect(lx1 + sc(22), ly1 + sc(22), leftW - sc(44), Math.max(1, sc(2)));
    ctx.fillRect(lx1 + sc(22), ly2 - sc(22), leftW - sc(44), Math.max(1, sc(2)));

    if (text) {
      const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
      const cardW = leftW - sc(32);
      const fontSize = fitFontSize(dummyCtx, text, cardW - sc(20), textSize, fontName);
      const cardH = Math.min(ly2 - ly1 - sc(64), Math.max(sc(64), fontSize + pad * 2));
      const cardX = Math.floor(leftCx - cardW / 2);
      const cardY = Math.floor(leftCy - cardH / 2);

      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, sc(10));
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = Math.max(1, sc(1.5));
      ctx.beginPath();
      ctx.roundRect(cardX + sc(4), cardY + sc(4), cardW - sc(8), cardH - sc(8), sc(6));
      ctx.stroke();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, leftCx, leftCy);
    } else {
      ctx.fillStyle = hexToRgbaStr(frameColor, 0.2);
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.roundRect(lx1 + sc(28), leftCy + i * sc(18), leftW - sc(56), sc(4), sc(2));
        ctx.fill();
      }
    }
    return out;
  }


  // 53. top_pill
  if (textStyle === 'top_pill') {
    const silKey = (config.silhouetteStyle || 'none').trim().toLowerCase();
    const silSpec = silKey !== 'none' ? SILHOUETTE_SPECS[silKey] : undefined;
    const hasSil = Boolean(silSpec);
    const tuckSil = Boolean(hasSil && (!config.shadowEffect || config.shadowEffect === 'none'));
    const pillH = textSize * 2;
    const gap = Math.max(4, Math.floor(pad / 3));
    const newW = qrW;
    let pillY = Math.floor(pad / 2);
    let qrOffsetY = pillH + pad * 2;
    let newH = qrH + pillH + pad * 2;
    if (tuckSil && silSpec) {
      const anchorTopY = Math.round(silSpec.ctaAnchor.topY * qrW);
      pillY = Math.max(4, Math.floor(pad / 2));
      qrOffsetY = Math.max(0, pillY + pillH + gap - anchorTopY);
      newH = qrOffsetY + qrH;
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

    const fontSize = Math.max(12, Math.floor(textSize * 0.75));
    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = text ? ctx.measureText(text).width : 0;
    const pillW = Math.max(Math.floor(qrW / 2), tw + pad * 4);
    const pillX = Math.floor((newW - pillW) / 2);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
    ctx.shadowBlur = sc(6);
    ctx.shadowOffsetY = Math.max(1, sc(2));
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

    ctx.drawImage(baseCanvas, 0, qrOffsetY);
    return out;
  }

  // 54. video_play_pill
  if (textStyle === 'video_play_pill') {
    const newW = qrW + pad * 4;
    const fontSize = Math.max(12, Math.floor(textSize * 0.75));
    const out = createCanvas(10, 10);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = text ? ctx.measureText(text).width : 0;
    const pillH = Math.max(sc(36), fontSize + pad * 2);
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

    const pillW = Math.min(newW - pad * 2, tw + sc(50) + pad * 2);
    const pillX1 = Math.floor((newW - pillW) / 2);
    const pillY1 = frameY2 + pad;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(pillX1, pillY1, pillW, pillH, pillH / 2);
    ctx.fill();

    const iconSize = Math.max(6, sc(14));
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
      ctx.fillText(text, iconX + iconSize + sc(10), iconY);
    }
    return out;
  }

  // 55. waiter_tray
  if (textStyle === 'waiter_tray') {
    const trayH = sc(20);
    const newW = qrW + pad * 6;
    const fontSize = Math.max(12, Math.floor(textSize * 0.75));
    const out = createCanvas(10, 10);
    const ctx = out.getContext('2d') as any;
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
    const cardP = sc(8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - cardP, qrY - cardP, qrW + cardP * 2, qrH + cardP * 2, sc(6));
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
    ctx.lineTo(0, trayY + trayH + pad * 2 - sc(40));
    ctx.lineTo(trayX + trayW / 2 - sc(20), trayY + trayH + sc(10));
    ctx.lineTo(trayX + trayW / 2 - sc(30), trayY + trayH + sc(40));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f0d2b4';
    ctx.beginPath();
    ctx.ellipse(trayX + trayW / 2 + sc(5), trayY + trayH + sc(8), sc(20), sc(12), 0, 0, Math.PI * 2);
    ctx.fill();
    return out;
  }

  // 56. mail_envelope
  if (textStyle === 'mail_envelope') {
    const envW = qrW + pad * 4;
    const fontSize = Math.max(12, Math.floor(textSize * 0.75));
    const out = createCanvas(10, 10);
    const ctx = out.getContext('2d') as any;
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
    ctx.roundRect(cardX1, cardY1, cardW, cardH, sc(8));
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
    const sp = sc(40);
    const newW = qrW + pad * 4;
    const fontSize = Math.max(12, Math.floor(textSize * 0.75));
    const out = createCanvas(10, 10);
    const ctx = out.getContext('2d') as any;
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
    ctx.roundRect(cardX1, cardY1, newW, newH, sc(15));
    ctx.fill();
    if (borderThickness > 0) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = borderThickness;
      ctx.stroke();
    }

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, sc(4));
    const lines = [
      [cardX1 - sc(20), cardY1 + sc(10), -30, sc(25)],
      [cardX1 - sc(10), cardY1 - sc(10), -45, sc(20)],
      [cardX1 + sc(30), cardY1 - sc(25), -60, sc(30)],
      [cardX1 + newW + sc(20), cardY1 + sc(20), 30, sc(25)],
      [cardX1 + newW + sc(10), cardY1 - sc(15), 45, sc(20)],
      [cardX1 - sc(25), cardY1 + newH - sc(20), -150, sc(30)],
      [cardX1 + newW + sc(25), cardY1 + newH - sc(10), 150, sc(25)]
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
    ctx.roundRect(cardX1, lblY1, newW, labelH, [0, 0, sc(15), sc(15)]);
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
    const fontSize = Math.max(12, Math.floor(textSize * 0.75));
    const out = createCanvas(10, 10);
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = text ? ctx.measureText(text).width : 0;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const boxH = qrH + pad * 2 + labelH;
    const scooterW = sc(200);
    const fullW = boxW + scooterW;
    const fullH = boxH + sc(150);
    out.width = fullW;
    out.height = fullH;

    const boxX = sc(20);
    const boxY = sc(20);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(8));
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, sc(15));
    ctx.fill();
    ctx.stroke();

    const lblY1 = boxY + boxH - labelH;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(boxX, lblY1, boxW, labelH, [0, 0, sc(15), sc(15)]);
    ctx.fill();

    ctx.drawImage(baseCanvas, boxX + pad * 2, boxY + pad);

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, boxX + boxW / 2, lblY1 + labelH / 2);
    }

    const groundY = boxY + boxH + sc(80);
    const wheelR = sc(35);
    const rearWheelX = boxX + boxW / 2;
    const frontWheelX = rearWheelX + sc(180);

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

    const chassisY = groundY - wheelR * 2 + sc(10);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(rearWheelX - sc(20), chassisY);
    ctx.lineTo(rearWheelX + sc(60), chassisY);
    ctx.lineTo(rearWheelX + sc(80), chassisY + sc(40));
    ctx.lineTo(frontWheelX - sc(40), chassisY + sc(40));
    ctx.lineTo(frontWheelX - sc(10), chassisY - sc(30));
    ctx.lineTo(frontWheelX - sc(40), chassisY - sc(40));
    ctx.lineTo(rearWheelX + sc(40), chassisY - sc(20));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#282828';
    ctx.beginPath();
    ctx.roundRect(rearWheelX + sc(10), chassisY - sc(30), sc(70), sc(20), sc(10));
    ctx.fill();

    const headX = frontWheelX - sc(10);
    const headY = chassisY - sc(80);
    ctx.strokeStyle = '#646464';
    ctx.lineWidth = Math.max(2, sc(10));
    ctx.beginPath();
    ctx.moveTo(frontWheelX, groundY - wheelR);
    ctx.lineTo(headX, headY);
    ctx.stroke();

    ctx.strokeStyle = '#323232';
    ctx.lineWidth = Math.max(2, sc(12));
    ctx.beginPath();
    ctx.moveTo(headX - sc(20), headY);
    ctx.lineTo(headX + sc(10), headY - sc(10));
    ctx.stroke();

    ctx.fillStyle = '#ffffc8';
    ctx.beginPath();
    ctx.arc(headX + sc(15), headY, sc(10), 0, Math.PI * 2);
    ctx.fill();

    return out;
  }


  return null;
}
