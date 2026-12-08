import { createCanvas, type AnyCanvas } from '../canvasFactory';
import { SILHOUETTE_SPECS } from '../silhouetteData';
import { fitFontSize, getCanvasFont, hexToRgb, hexToRgbaStr, shadeHex } from './colorAndFontUtils';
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
    const boardH = qrH + pad * 2;
    const boardW = qrW + pad * 2;
    const legW = pad;
    const legH = pad * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, boardW - pad, textSize, fontName);
    const plankH = fontSize + pad * 2;
    const newW = boardW + legW * 2;
    const newH = boardH + plankH + legH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const handleH = sc(70);
    const newW = qrW + pad * 4;
    const maxBagW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxBagW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + handleH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Handle (single thick arc at the top matching PIL)
    const handleRx = sc(60);
    const handleRy = (handleH + sc(10)) / 2;
    const handleCy = pad + handleRy;
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(12));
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
    const qrY = bagY1 + Math.floor((bagY2 - bagY1 - labelH - qrH) / 2) + sc(5);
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
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName) : textSize;
    const labelH = text ? fontSize + pad * 2 : pad * 2;
    const newH = qrH + pad * 4 + labelH + sc(30);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const yTop = pad + sc(25);
    const yBottom = newH - pad;
    const bt = borderThickness > 0 ? borderThickness : Math.max(1, sc(8));

    // Outer shield solid in frame color
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(newW / 2, pad);
    ctx.lineTo(newW - pad, yTop);
    ctx.lineTo(newW - pad, yBottom - sc(45));
    ctx.lineTo(newW / 2, yBottom);
    ctx.lineTo(pad, yBottom - sc(45));
    ctx.lineTo(pad, yTop);
    ctx.closePath();
    ctx.fill();

    // Inner white shield
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(newW / 2, pad + bt);
    ctx.lineTo(newW - pad - bt, yTop + Math.floor(bt / 2));
    ctx.lineTo(newW - pad - bt, yBottom - sc(45) - Math.floor(bt / 2));
    ctx.lineTo(newW / 2, yBottom - bt);
    ctx.lineTo(pad + bt, yBottom - sc(45) - Math.floor(bt / 2));
    ctx.lineTo(pad + bt, yTop + Math.floor(bt / 2));
    ctx.closePath();
    ctx.fill();

    // Checkmark badge at top center
    const badgeX = Math.floor(newW / 2);
    const badgeY = pad + sc(15);
    const brr = sc(14);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, brr, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = textColor;
    ctx.lineWidth = Math.max(1, sc(3));
    ctx.beginPath();
    ctx.moveTo(badgeX - sc(6), badgeY);
    ctx.lineTo(badgeX - sc(2), badgeY + sc(4));
    ctx.lineTo(badgeX + sc(6), badgeY - sc(4));
    ctx.stroke();

    // Paste QR
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = yTop + Math.floor((yBottom - yTop - labelH - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Label V-banner at bottom inside the shield
    if (text) {
      const lblY1 = yBottom - sc(45) - Math.floor(bt / 2) - labelH;
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.moveTo(pad + bt, lblY1);
      ctx.lineTo(newW - pad - bt, lblY1);
      ctx.lineTo(newW - pad - bt, yBottom - sc(45) - Math.floor(bt / 2));
      ctx.lineTo(newW / 2, yBottom - bt);
      ctx.lineTo(pad + bt, yBottom - sc(45) - Math.floor(bt / 2));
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
    const deckH = sc(30);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + deckH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const screenX1 = pad;
    const screenY1 = pad;
    const screenX2 = newW - pad;
    const screenY2 = newH - pad - deckH - labelH;

    // Dark screen bezel
    ctx.fillStyle = '#1e1e1e';
    ctx.beginPath();
    ctx.roundRect(screenX1, screenY1, screenX2 - screenX1, screenY2 - screenY1, sc(15));
    ctx.fill();

    // White display content area
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(screenX1 + sc(10), screenY1 + sc(10), screenX2 - screenX1 - sc(20), screenY2 - screenY1 - sc(20), sc(10));
    ctx.fill();

    // Camera dot
    ctx.fillStyle = '#333333';
    ctx.beginPath();
    ctx.arc(newW / 2, screenY1 + sc(6), Math.max(1, sc(2)), 0, Math.PI * 2);
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = screenY1 + Math.floor((screenY2 - screenY1 - qrH) / 2) + sc(4);
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Aluminum keyboard deck
    const deckY1 = screenY2;
    const deckY2 = deckY1 + deckH;
    ctx.fillStyle = '#d2d2d2';
    ctx.beginPath();
    ctx.moveTo(screenX1 - sc(15), deckY2);
    ctx.lineTo(screenX2 + sc(15), deckY2);
    ctx.lineTo(screenX2, deckY1);
    ctx.lineTo(screenX1, deckY1);
    ctx.closePath();
    ctx.fill();

    // Thumb groove notch
    ctx.fillStyle = '#333333';
    ctx.beginPath();
    ctx.roundRect(newW / 2 - sc(25), deckY1, sc(50), Math.max(2, sc(6)), Math.max(1, sc(3)));
    ctx.fill();

    // Text banner below deck
    const lblY1 = deckY2 + sc(10);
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
    const controlsH = sc(135);
    const newW = qrW + pad * 4;
    const maxLabelW = newW - pad * 4;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, maxLabelW - sc(20), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const newH = qrH + pad * 4 + controlsH + labelH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cardX1 = pad;
    const cardY1 = pad;
    const cardX2 = newW - pad;
    const cardY2 = newH - pad;

    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, sc(20));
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
        sc(20)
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
    ctx.lineWidth = Math.max(1, sc(3));
    ctx.strokeRect(scrX1, scrY1, scrX2 - scrX1, scrY2 - scrY1);

    ctx.drawImage(baseCanvas, pad * 2, pad * 2);

    // D-pad on left
    const dx = pad * 2 + sc(40);
    const dy = scrY2 + sc(50);
    const crossW = Math.max(2, sc(12));
    const crossL = Math.max(4, sc(36));
    ctx.fillStyle = frameColor;
    ctx.fillRect(dx - crossW / 2, dy - crossL / 2, crossW, crossL);
    ctx.fillRect(dx - crossL / 2, dy - crossW / 2, crossL, crossW);

    // A/B Buttons on right
    const bx = newW - pad * 2 - sc(50);
    const by = scrY2 + sc(50);
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath(); ctx.arc(bx, by + sc(17), sc(12), 0, Math.PI * 2); ctx.fill(); // B
    ctx.beginPath(); ctx.arc(bx + sc(28), by - sc(3), sc(12), 0, Math.PI * 2); ctx.fill(); // A

    // Select/Start slanted buttons
    const sx = newW / 2;
    const sy = scrY2 + sc(75);
    ctx.fillStyle = '#888888';
    ctx.beginPath(); ctx.roundRect(sx - sc(35), sy, sc(25), sc(8), sc(3)); ctx.fill();
    ctx.beginPath(); ctx.roundRect(sx + sc(10), sy, sc(25), sc(8), sc(3)); ctx.fill();

    const lblY1 = cardY2 - labelH;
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

  // 45. map_pin
  if (textStyle === 'map_pin') {
    const pointerH = sc(75);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, qrW - sc(40), textSize, fontName);
    const labelH = fontSize + pad * 2;
    const circleD = qrH + labelH + pad * 2 + sc(30);
    const r = Math.floor(circleD / 2);
    const newW = circleD + pad * 4;
    const newH = circleD + pad * 4 + pointerH;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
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
    const bt = borderThickness > 0 ? borderThickness : Math.max(1, sc(8));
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
    const qrY = cy - r + bt + pad + sc(10);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const lblY1 = cy + innerR - labelH - sc(15);
    ctx.font = getCanvasFont(fontName, fontSize);
    const tw = ctx.measureText(text).width;
    const lblW = Math.max(tw + pad * 2, sc(130));
    const lblX1 = Math.floor((newW - lblW) / 2);

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(lblX1, lblY1, lblW, labelH, sc(10));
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

    // Draw parchment base scroll card
    if (borderThickness > 0) {
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, sc(15));
      ctx.fill();

      ctx.fillStyle = '#fffdf0'; // Soft cream parchment
      ctx.beginPath();
      ctx.roundRect(
        cardX1 + borderThickness,
        cardY1 + borderThickness,
        cardX2 - cardX1 - borderThickness * 2,
        cardY2 - cardY1 - borderThickness * 2,
        Math.max(0, sc(15) - borderThickness)
      );
      ctx.fill();
    } else {
      ctx.fillStyle = '#fffdf0';
      ctx.beginPath();
      ctx.roundRect(cardX1, cardY1, cardX2 - cardX1, cardY2 - cardY1, sc(15));
      ctx.fill();
    }

    // Full-height scroll curls at sides
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.beginPath();
    ctx.ellipse(cardX1, (cardY1 + cardY2) / 2, sc(10), (cardY2 - cardY1) / 2 - sc(10), 0, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cardX2, (cardY1 + cardY2) / 2, sc(10), (cardY2 - cardY1) / 2 - sc(10), 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    // Graduation cap tilted at top-left
    const capCx = cardX1 + sc(35);
    const capCy = cardY1 + sc(25);
    ctx.fillStyle = frameColor;

    // Cap diamond top
    ctx.beginPath();
    ctx.moveTo(capCx, capCy - sc(12));
    ctx.lineTo(capCx + sc(25), capCy);
    ctx.lineTo(capCx, capCy + sc(12));
    ctx.lineTo(capCx - sc(25), capCy);
    ctx.closePath();
    ctx.fill();

    // Cap base
    ctx.beginPath();
    ctx.moveTo(capCx - sc(12), capCy + sc(6));
    ctx.lineTo(capCx + sc(12), capCy + sc(6));
    ctx.lineTo(capCx + sc(8), capCy + sc(15));
    ctx.lineTo(capCx - sc(8), capCy + sc(15));
    ctx.closePath();
    ctx.fill();

    // Tassel
    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = Math.max(1, sc(2));
    ctx.beginPath();
    ctx.moveTo(capCx + sc(10), capCy + sc(4));
    ctx.lineTo(capCx + sc(20), capCy + sc(16));
    ctx.stroke();

    // Paste QR
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cardY1 + Math.floor((cardY2 - cardY1 - labelH - qrH) / 2) + sc(10);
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
        sc(8)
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
    const fontSize = fitFontSize(dummyCtx, text, qrW, textSize, fontName);
    const thLbl = fontSize;
    const ufoW = sc(160);
    const ufoH = sc(60);
    const newW = qrW + pad * 4;
    const newH = qrH + pad * 2 + ufoH + sc(100) + thLbl + sc(20);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Dark night sky
    ctx.fillStyle = '#0a0a1e';
    ctx.fillRect(0, 0, newW, newH);

    // Stars
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(sc(40), sc(40), Math.max(1, sc(2)), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(newW - sc(60), sc(80), Math.max(1, sc(2)), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sc(80), newH - sc(100), Math.max(1, sc(2)), 0, Math.PI * 2); ctx.fill();

    const cx = Math.floor(newW / 2);
    const ufoY = pad;

    // Glowing beam
    const beamTopW = sc(60);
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
    ctx.ellipse(cx, ufoY + sc(10), ufoW / 4, sc(18), 0, Math.PI, 0);
    ctx.fill();

    // Lights
    ctx.fillStyle = '#ff0000';
    ctx.beginPath(); ctx.arc(cx - sc(60), ufoY + ufoH / 2 + sc(5), sc(5), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#00ff00';
    ctx.beginPath(); ctx.arc(cx, ufoY + ufoH / 2 + sc(8), sc(5), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff0000';
    ctx.beginPath(); ctx.arc(cx + sc(60), ufoY + ufoH / 2 + sc(5), sc(5), 0, Math.PI * 2); ctx.fill();

    const qrY = ufoY + ufoH + sc(40);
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
    const panelW = sc(80);
    const tvPad = sc(30);
    const newW = qrW + tvPad * 2 + panelW;
    const newH = qrH + tvPad * 2 + sc(120);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Twin antennas
    const ax = Math.floor(newW / 2);
    const ay = sc(50);
    ctx.strokeStyle = 'rgb(180, 180, 180)';
    ctx.lineWidth = Math.max(1, sc(4));
    ctx.beginPath(); ctx.moveTo(ax - sc(10), ay); ctx.lineTo(ax - sc(60), sc(10)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + sc(10), ay); ctx.lineTo(ax + sc(50), sc(5)); ctx.stroke();

    ctx.fillStyle = 'rgb(200, 200, 200)';
    ctx.beginPath(); ctx.arc(ax - sc(60), sc(10), Math.max(2, sc(6)), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ax + sc(50), sc(5), Math.max(2, sc(6)), 0, Math.PI * 2); ctx.fill();

    // TV wooden cabinet
    const tvY1 = sc(50);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(0, tvY1, newW, newH - tvY1, sc(20));
    ctx.fill();

    ctx.strokeStyle = 'rgb(80, 40, 20)';
    ctx.lineWidth = Math.max(1, sc(5));
    ctx.beginPath();
    ctx.roundRect(0, tvY1, newW, newH - tvY1, sc(20));
    ctx.stroke();

    // CRT screen
    const scrX1 = tvPad - sc(10);
    const scrY1 = tvY1 + tvPad - sc(10);
    const scrX2 = scrX1 + qrW + sc(20);
    const scrY2 = scrY1 + qrH + sc(20);
    ctx.fillStyle = '#282828';
    ctx.beginPath();
    ctx.roundRect(scrX1, scrY1, scrX2 - scrX1, scrY2 - scrY1, sc(15));
    ctx.fill();

    ctx.drawImage(baseCanvas, tvPad, tvY1 + tvPad);

    // Control panel dials & speaker grill
    const dialCx = scrX2 + Math.floor(panelW / 2);
    const dialY = scrY1 + sc(30);
    ctx.fillStyle = '#646464';
    ctx.beginPath(); ctx.arc(dialCx, dialY + sc(15), sc(15), 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(dialCx, dialY + sc(75), sc(15), 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#1e0f0a';
    ctx.lineWidth = Math.max(1, sc(3));
    const grillY = dialY + sc(120);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(dialCx - sc(15), grillY + i * sc(8));
      ctx.lineTo(dialCx + sc(15), grillY + i * sc(8));
      ctx.stroke();
    }

    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, newW - sc(40), textSize, fontName);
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
    const newH = qrH + pad * 5 + sc(100);

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const gold = 'rgb(212, 175, 55)';
    const mx1 = pad;
    const my1 = sc(80);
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
    const gx1 = mx1 + sc(20);
    const gy1 = my1 + sc(20);
    const gx2 = mx2 - sc(20);
    const gy2 = my2 - sc(20);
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
    ctx.ellipse(newW / 2, sc(60), sc(60), sc(40), 0, 0, Math.PI * 2);
    ctx.fill();

    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = gy1 + Math.floor((gy2 - gy1 - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = fitFontSize(dummyCtx, text, sc(100), textSize, fontName);
    ctx.font = getCanvasFont(fontName, fontSize);
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, newW / 2, sc(60));
    return out;
  }

  // 51. open_book
  if (textStyle === 'open_book') {
    const newW = qrW * 2 + pad * 4;
    const newH = qrH + pad * 3;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Cover
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(sc(10), sc(10), newW - sc(20), newH - sc(20), sc(15));
    ctx.fill();

    // Left page
    const lx1 = sc(25);
    const ly1 = sc(25);
    const lx2 = Math.floor(newW / 2) - sc(5);
    const ly2 = newH - sc(25);
    ctx.fillStyle = '#fdf5e6';
    ctx.beginPath();
    ctx.roundRect(lx1, ly1, lx2 - lx1, ly2 - ly1, sc(10));
    ctx.fill();

    // Right page
    const rx1 = Math.floor(newW / 2) + sc(5);
    const ry1 = sc(25);
    const rx2 = newW - sc(25);
    const ry2 = newH - sc(25);
    ctx.beginPath();
    ctx.roundRect(rx1, ry1, rx2 - rx1, ry2 - ry1, sc(10));
    ctx.fill();

    // Center spine
    ctx.fillStyle = 'rgb(200, 190, 175)';
    ctx.fillRect(Math.floor(newW / 2) - sc(5), sc(20), sc(10), newH - sc(40));

    const qx = rx1 + Math.floor((rx2 - rx1 - qrW) / 2);
    const qy = ry1 + Math.floor((ry2 - ry1 - qrH) / 2);
    ctx.drawImage(baseCanvas, qx, qy);

    // Multi-line wrapped text on left page matching Python's textwrap width=15
    if (text) {
      const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
      const fontSize = fitFontSize(dummyCtx, text, lx2 - lx1 - sc(40), textSize, fontName);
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

      let lineY = ly1 + sc(50);
      for (const line of lines) {
        ctx.fillText(line, (lx1 + lx2) / 2, lineY);
        lineY += fontSize + sc(10);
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
