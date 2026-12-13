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
  // 25. coffee_cup
  if (textStyle === 'coffee_cup') {
    const steamH = sc(24);
    const lidH = sc(22);
    const topW = qrW + pad * 5.0;
    const botTap = sc(34);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, topW - botTap * 2 - sc(16), textSize, fontName) : textSize;
    const sleeveH = text ? fontSize + Math.round(pad * 1.45) : Math.max(sc(22), pad);
    const newW = topW + pad * 2;
    const cupTopY = pad + steamH + lidH;
    const cupBodyH = qrH + pad * 2.2 + sleeveH + sc(16);
    const cupBotY = cupTopY + cupBodyH;
    const newH = cupBotY + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const cupLX1 = pad;
    const cupRX1 = newW - pad;
    const cupLX2 = pad + botTap;
    const cupRX2 = newW - pad - botTap;
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.5)) : sc(4);

    // Rising aromatic steam wisps above sipper lid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = Math.max(2, sc(2.6));
    ctx.lineCap = 'round';
    for (const dx of [-sc(16), sc(16)]) {
      const sx = cx + dx;
      ctx.beginPath();
      ctx.moveTo(sx, pad + steamH - sc(4));
      ctx.bezierCurveTo(sx - sc(8), pad + steamH * 0.55, sx + sc(8), pad + steamH * 0.3, sx, pad);
      ctx.stroke();
    }

    // Tapered insulated porcelain/paper cup body (warm cream kraft tint)
    ctx.fillStyle = '#faf5ed';
    ctx.beginPath();
    ctx.moveTo(cupLX1 + sc(6), cupTopY);
    ctx.lineTo(cupRX1 - sc(6), cupTopY);
    ctx.lineTo(cupRX2, cupBotY);
    ctx.lineTo(cupLX2, cupBotY);
    ctx.closePath();
    ctx.fill();

    // Clipped sleeve band in frameColor across lower cup body
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cupLX1 + sc(6), cupTopY);
    ctx.lineTo(cupRX1 - sc(6), cupTopY);
    ctx.lineTo(cupRX2, cupBotY);
    ctx.lineTo(cupLX2, cupBotY);
    ctx.closePath();
    ctx.clip();

    const slY1 = cupTopY + pad + qrH + pad * 0.9;
    ctx.fillStyle = frameColor;
    ctx.fillRect(0, slY1, newW, sleeveH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(0, slY1, newW, Math.max(1.5, sc(2)));
    ctx.fillRect(0, slY1 + sleeveH - Math.max(1.5, sc(2)), newW, Math.max(1.5, sc(2)));
    ctx.restore();

    // Crisp cup silhouette outline
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath();
    ctx.moveTo(cupLX1 + sc(6), cupTopY);
    ctx.lineTo(cupRX1 - sc(6), cupTopY);
    ctx.lineTo(cupRX2, cupBotY);
    ctx.lineTo(cupLX2, cupBotY);
    ctx.closePath();
    ctx.stroke();

    // Stepped takeaway sipper lid (crown + overhanging brim)
    const crownW = topW * 0.84;
    ctx.fillStyle = shadeHex(frameColor, -14);
    ctx.beginPath();
    ctx.roundRect(cx - crownW / 2, cupTopY - lidH, crownW, lidH - sc(4), [sc(8), sc(8), 0, 0]);
    ctx.fill();
    // Sipper notch pill on lid top-right
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.beginPath();
    ctx.roundRect(cx + crownW * 0.16, cupTopY - lidH + sc(3), sc(14), sc(4), sc(2));
    ctx.fill();

    // Overhanging lid lip
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cupLX1 - sc(4), cupTopY - sc(9), topW + sc(8), sc(11), sc(5));
    ctx.fill();

    // Crisp white QR mount inside upper cup body
    const matPad = sc(5);
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = cupTopY + Math.round(pad * 0.95);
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
      ctx.fillText(text, cx, slY1 + sleeveH / 2);
    }
    return out;
  }

  // 26. coffee_mug
  // 26. coffee_mug
  if (textStyle === 'coffee_mug') {
    const handleW = sc(54);
    const steamH = sc(24);
    const mugW = qrW + pad * 2.6;
    const newW = pad + mugW + handleW + pad;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, mugW - sc(16), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.45) : sc(14);
    const mugH = qrH + pad * 2.2 + labelH + sc(10);
    const newH = pad + steamH + mugH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const mugX = pad;
    const mugY = pad + steamH;
    const mugCx = mugX + mugW / 2;
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.55)) : sc(4);

    // 2 smooth ceramic steam wisps
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = Math.max(2, sc(2.6));
    ctx.lineCap = 'round';
    for (const dx of [-sc(18), sc(18)]) {
      const sx = mugCx + dx;
      ctx.beginPath();
      ctx.moveTo(sx, mugY - sc(5));
      ctx.bezierCurveTo(sx - sc(8), mugY - sc(14), sx + sc(8), mugY - sc(20), sx, pad);
      ctx.stroke();
    }

    // Smooth curved ceramic C-handle docked cleanly on the right
    const hTopY = mugY + mugH * 0.24;
    const hBotY = mugY + mugH * 0.70;
    const hMidY = (hTopY + hBotY) / 2;
    const hTipX = mugX + mugW + handleW - sc(8);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(sc(10), sc(14));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mugX + mugW - sc(4), hTopY);
    ctx.bezierCurveTo(hTipX, hTopY - sc(6), hTipX, hBotY + sc(6), mugX + mugW - sc(4), hBotY);
    ctx.stroke();

    ctx.strokeStyle = mixHex('#ffffff', frameColor, 0.35);
    ctx.lineWidth = Math.max(sc(3), sc(5));
    ctx.beginPath();
    ctx.moveTo(mugX + mugW + sc(2), hTopY + sc(2));
    ctx.bezierCurveTo(hTipX - sc(5), hMidY - sc(16), hTipX - sc(5), hMidY + sc(16), mugX + mugW + sc(2), hBotY - sc(2));
    ctx.stroke();

    // Ceramic mug body (flat rim top, deep rounded ceramic base)
    const botR = Math.min(sc(34), Math.round(mugW * 0.16));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(mugX, mugY, mugW, mugH, [sc(6), sc(6), botR, botR]);
    ctx.fill();

    // Rim lip tint + bottom ceramic banner band clipped to mug silhouette
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mugX, mugY, mugW, mugH, [sc(6), sc(6), botR, botR]);
    ctx.clip();

    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.14);
    ctx.fillRect(mugX, mugY, mugW, sc(12));

    if (text) {
      const lblY = mugY + mugH - labelH;
      ctx.fillStyle = frameColor;
      ctx.fillRect(mugX, lblY, mugW, labelH);

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, mugCx, lblY + labelH / 2 - sc(1));
    }
    ctx.restore();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath();
    ctx.roundRect(mugX + bt / 2, mugY + bt / 2, mugW - bt, mugH - bt, [sc(6), sc(6), botR, botR]);
    ctx.stroke();

    const qrX = Math.floor(mugCx - qrW / 2);
    const qrY = mugY + sc(14) + Math.floor((mugH - sc(14) - (text ? labelH : bt) - qrH) / 2);
    ctx.drawImage(baseCanvas, qrX, qrY);

    return out;
  }

  // 27. drink_cup
  if (textStyle === 'drink_cup') {
    const strawH = sc(38);
    const domeH = sc(44);
    const topW = qrW + pad * 4.4;
    const botTap = sc(24);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, topW - botTap - sc(24), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.45) : Math.max(sc(16), pad);
    const newW = topW + pad * 2;
    const rimY = pad + strawH + domeH;
    const bodyH = qrH + pad * 2.2 + labelH + sc(14);
    const botY = rimY + bodyH;
    const newH = botY + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const lx1 = pad;
    const rx1 = newW - pad;
    const lx2 = pad + botTap;
    const rx2 = newW - pad - botTap;
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.5)) : sc(4);

    // Angled candy-striped drinking straw rising from top dome
    const stBotX = cx + sc(8);
    const stBotY = rimY - domeH + sc(12);
    const stTopX = cx + sc(38);
    const stTopY = pad + sc(4);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(sc(8), sc(11));
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(stBotX, stBotY); ctx.lineTo(stTopX, stTopY); ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = Math.max(sc(3), sc(5));
    ctx.setLineDash([sc(7), sc(7)]);
    ctx.beginPath(); ctx.moveTo(stBotX, stBotY); ctx.lineTo(stTopX, stTopY); ctx.stroke();
    ctx.setLineDash([]);

    // Clear dome lid
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.14);
    ctx.beginPath();
    ctx.ellipse(cx, rimY, topW * 0.44, domeH, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.stroke();

    // Cup tapered body
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(lx1 + sc(6), rimY);
    ctx.lineTo(rx1 - sc(6), rimY);
    ctx.lineTo(rx2, botY);
    ctx.lineTo(lx2, botY);
    ctx.closePath();
    ctx.fill();

    // Translucent iced beverage fill & sleeve clipped to cup
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lx1 + sc(6), rimY);
    ctx.lineTo(rx1 - sc(6), rimY);
    ctx.lineTo(rx2, botY);
    ctx.lineTo(lx2, botY);
    ctx.closePath();
    ctx.clip();

    const liqY = rimY + bodyH * 0.30;
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.24);
    ctx.fillRect(0, liqY, newW, botY - liqY);

    if (text) {
      const lblY = botY - labelH - sc(6);
      ctx.fillStyle = frameColor;
      ctx.fillRect(0, lblY, newW, labelH + sc(6));

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, lblY + labelH / 2);
    }
    ctx.restore();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath();
    ctx.moveTo(lx1 + sc(6), rimY);
    ctx.lineTo(rx1 - sc(6), rimY);
    ctx.lineTo(rx2, botY);
    ctx.lineTo(lx2, botY);
    ctx.closePath();
    ctx.stroke();

    // Wide overhanging snap lid rim
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(lx1 - sc(4), rimY - sc(5), topW + sc(8), sc(11), sc(5));
    ctx.fill();

    const matPad = sc(6);
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = rimY + Math.round(pad * 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(8));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    return out;
  }

  // 28. food_dome
  if (textStyle === 'food_dome') {
    const newW = qrW + pad * 5.6;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW + pad - sc(12), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.35) : 0;
    const knobH = sc(24);
    const domeRx = (newW - pad * 2.4) / 2;
    const domeRy = Math.max(qrH + sc(56), domeRx * 0.92);
    const platterY = pad + knobH + domeRy;
    const platterH = sc(16);
    const newH = platterY + platterH + (text ? sc(10) + labelH : 0) + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.55)) : sc(4);

    // Top round cloche handle knob
    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.arc(cx, pad + sc(12), sc(11), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath(); ctx.arc(cx - sc(3), pad + sc(9), sc(3.5), 0, Math.PI * 2); ctx.fill();

    // Tall semicircular silver/tinted cloche dome enveloping QR cleanly
    ctx.fillStyle = mixHex('#f8fafc', frameColor, 0.22);
    ctx.beginPath();
    ctx.ellipse(cx, platterY, domeRx, domeRy, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Glossy left dome specular highlight curve
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = Math.max(sc(4), sc(7));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, platterY, domeRx * 0.84, domeRy * 0.84, 0, Math.PI * 1.12, Math.PI * 1.42);
    ctx.stroke();

    // Dome perimeter outline
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath();
    ctx.ellipse(cx, platterY, domeRx, domeRy, 0, Math.PI, 0);
    ctx.closePath();
    ctx.stroke();

    // Crisp white QR mount centered well below dome peak
    const matPad = sc(6);
    const qrX = Math.floor((newW - qrW) / 2);
    const qrY = platterY - qrH - sc(16);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(8));
    ctx.fill();
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.4);
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.stroke();
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Overhanging banquet serving tray
    const trayX = Math.floor(pad * 0.6);
    const trayW = newW - pad * 1.2;
    ctx.fillStyle = shadeHex(frameColor, -18);
    ctx.beginPath();
    ctx.roundRect(trayX, platterY, trayW, platterH, platterH / 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(trayX + sc(14), platterY + sc(3), trayW - sc(28), Math.max(2, sc(3)));

    if (text) {
      const banW = Math.min(trayW - sc(16), qrW + pad * 2);
      const banX = Math.floor(cx - banW / 2);
      const banY = platterY + platterH + sc(10);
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
    const bowlW = qrW + pad * 4.2;
    const newW = bowlW + pad * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, bowlW - sc(16), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.3) : 0;
    const bowlTopY = pad;
    const bowlH = qrH + pad * 2.8;
    const bowlBotY = bowlTopY + bowlH;
    const stemH = Math.max(sc(42), Math.round(pad * 2.2));
    const footH = Math.max(sc(14), sc(16));
    const newH = bowlBotY + stemH + footH + (text ? sc(8) + labelH : 0) + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.45)) : sc(4);
    const halfW = bowlW / 2;

    const traceBowl = () => {
      ctx.beginPath();
      ctx.moveTo(cx - halfW * 0.86, bowlTopY);
      ctx.lineTo(cx + halfW * 0.86, bowlTopY);
      ctx.bezierCurveTo(cx + halfW * 1.04, bowlTopY + bowlH * 0.62, cx + halfW * 0.65, bowlBotY, cx + sc(5), bowlBotY);
      ctx.lineTo(cx - sc(5), bowlBotY);
      ctx.bezierCurveTo(cx - halfW * 0.65, bowlBotY, cx - halfW * 1.04, bowlTopY + bowlH * 0.62, cx - halfW * 0.86, bowlTopY);
      ctx.closePath();
    };

    // Crystal glass interior + wine wave in bottom section
    ctx.fillStyle = '#ffffff';
    traceBowl();
    ctx.fill();

    ctx.save();
    traceBowl();
    ctx.clip();
    const waveY = bowlTopY + bowlH * 0.56;
    ctx.fillStyle = hexToRgbaStr(frameColor, 0.24);
    ctx.beginPath();
    ctx.moveTo(0, waveY);
    ctx.quadraticCurveTo(cx - halfW * 0.4, waveY - sc(10), cx, waveY);
    ctx.quadraticCurveTo(cx + halfW * 0.4, waveY + sc(10), newW, waveY);
    ctx.lineTo(newW, bowlBotY + sc(10));
    ctx.lineTo(0, bowlBotY + sc(10));
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    traceBowl();
    ctx.stroke();

    // Tall crystal stem & wide flared foot base
    const stemW = Math.max(sc(8), sc(10));
    const footY = bowlBotY + stemH;
    ctx.fillStyle = frameColor;
    ctx.fillRect(cx - stemW / 2, bowlBotY - sc(2), stemW, stemH + sc(4));

    const footW = Math.round(bowlW * 0.58);
    ctx.beginPath();
    ctx.ellipse(cx, footY + footH / 2, footW / 2, footH / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp white QR mount safely centered inside upper crystal bowl
    const matPad = sc(5);
    const qrX = Math.floor(cx - qrW / 2);
    const qrY = bowlTopY + Math.round(pad * 0.85);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(6));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const banW = Math.min(newW - pad * 2, Math.max(qrW + pad, footW + pad));
      const banX = Math.floor(cx - banW / 2);
      const banY = footY + footH + sc(6);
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

  // 31. burger_shape
  if (textStyle === 'burger_shape') {
    const newW = qrW + pad * 5.2;
    const bunW = newW - pad * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, bunW - sc(24), textSize, fontName) : textSize;
    const bunTopH = sc(56);
    const letH = sc(16);
    const qrWrapH = qrH + pad * 1.1;
    const pattyH = sc(20);
    const bunBotH = text ? Math.max(sc(42), fontSize + Math.round(pad * 1.4)) : sc(34);
    const newH = pad + bunTopH + letH + qrWrapH + pattyH + bunBotH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const bunX = pad;
    const bunTopY = pad + bunTopH;

    // Domed brioche top bun + sesame seeds
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.ellipse(cx, bunTopY, bunW / 2, bunTopH, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (const [dx, dy, ang] of [[-sc(46), -sc(18), 0.3], [-sc(14), -sc(36), -0.2], [sc(18), -sc(32), 0.25], [sc(48), -sc(18), -0.35], [0, -sc(16), 0]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, bunTopY + dy, sc(5.5), sc(2.8), ang, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wavy fresh lettuce strip + melted cheddar peeking on shoulders
    const letY = bunTopY;
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(bunX - sc(6), letY + letH * 0.45);
    const waves = 6;
    const segW = (bunW + sc(12)) / waves;
    for (let i = 0; i < waves; i++) {
      const wx = bunX - sc(6) + (i + 0.5) * segW;
      const nx = bunX - sc(6) + (i + 1) * segW;
      ctx.quadraticCurveTo(wx, letY + letH * 1.45, nx, letY + letH * 0.45);
    }
    ctx.lineTo(bunX + bunW + sc(6), letY);
    ctx.lineTo(bunX - sc(6), letY);
    ctx.closePath();
    ctx.fill();

    // Recessed mid-burger patty backdrop behind QR mat
    const wrapY = letY + sc(10);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(bunX + sc(6), wrapY);
    ctx.lineTo(bunX + sc(32), wrapY);
    ctx.lineTo(bunX + sc(16), wrapY + sc(22));
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bunX + bunW - sc(6), wrapY);
    ctx.lineTo(bunX + bunW - sc(32), wrapY);
    ctx.lineTo(bunX + bunW - sc(16), wrapY + sc(22));
    ctx.closePath();
    ctx.fill();

    // Crisp white QR wrapper narrower than patty/bun so burger shoulders clearly bracket it
    const wrapW = qrW + sc(20);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - wrapW / 2, wrapY, wrapW, qrWrapH, sc(10));
    ctx.fill();
    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.35);
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.stroke();

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), wrapY + Math.floor((qrWrapH - qrH) / 2));

    // Charbroiled patty layer below QR
    const patY = wrapY + qrWrapH - sc(4);
    ctx.fillStyle = shadeHex(frameColor, -48);
    ctx.beginPath();
    ctx.roundRect(bunX - sc(6), patY, bunW + sc(12), pattyH, pattyH / 2);
    ctx.fill();

    // Thick toasted bottom bun holding CTA label
    const botY = patY + pattyH - sc(2);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(bunX, botY, bunW, bunBotH, [sc(6), sc(6), sc(22), sc(22)]);
    ctx.fill();

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, botY + bunBotH / 2);
    }
    return out;
  }

  // 32. plate_fork_knife
  if (textStyle === 'plate_fork_knife') {
    const diag = Math.hypot(qrW, qrH);
    const clearance = Math.max(sc(10), Math.round(pad * 0.5));
    const rWell = Math.ceil(diag / 2 + clearance);
    const rimW = Math.max(sc(16), Math.round(pad * 0.9));
    const rPlate = rWell + rimW;
    const plateD = rPlate * 2;
    const utW = Math.max(sc(34), Math.round(pad * 1.9));
    const utGap = sc(10);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, plateD - sc(16), textSize, fontName) : textSize;
    const lblH = text ? fontSize + Math.round(pad * 1.35) : 0;
    const newW = pad + utW + utGap + plateD + utGap + utW + pad;
    const newH = pad + plateD + (text ? sc(12) + lblH : 0) + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const pcx = Math.floor(newW / 2);
    const pcy = pad + rPlate;

    // Plate drop shadow + outer porcelain rim + accent inner ring + crisp white QR well
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath(); ctx.arc(pcx, pcy + sc(4), rPlate, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(pcx, pcy, rPlate, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(3.5));
    ctx.stroke();

    ctx.strokeStyle = hexToRgbaStr(frameColor, 0.35);
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.beginPath(); ctx.arc(pcx, pcy, rWell + Math.round(rimW * 0.45), 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(pcx, pcy, rWell, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(baseCanvas, Math.floor(pcx - qrW / 2), Math.floor(pcy - qrH / 2));

    // Sculpted 4-tine fork on the left
    const fCx = pad + utW / 2;
    const utTop = pcy - rPlate * 0.72;
    const utBot = pcy + rPlate * 0.72;
    const tineBot = utTop + sc(42);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(fCx - sc(4), tineBot - sc(4), sc(8), utBot - tineBot + sc(4), sc(4));
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(fCx - sc(11), tineBot - sc(10), sc(22), sc(12), sc(5));
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(3.2));
    ctx.lineCap = 'round';
    for (const dx of [-sc(9), -sc(3), sc(3), sc(9)]) {
      ctx.beginPath(); ctx.moveTo(fCx + dx, utTop); ctx.lineTo(fCx + dx, tineBot - sc(4)); ctx.stroke();
    }

    // Sculpted dinner knife on the right
    const kCx = newW - pad - utW / 2;
    const bladeMid = pcy + sc(10);
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(kCx - sc(4.5), bladeMid - sc(6), sc(9), utBot - bladeMid + sc(6), sc(4.5));
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(kCx - sc(4), bladeMid);
    ctx.lineTo(kCx + sc(5), bladeMid);
    ctx.lineTo(kCx + sc(5), utTop + sc(16));
    ctx.quadraticCurveTo(kCx + sc(5), utTop, kCx - sc(4), utTop + sc(6));
    ctx.closePath();
    ctx.fill();

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const banW = Math.min(newW - pad * 2, Math.max(tw + pad * 2.2, plateD * 0.78));
      const banX = Math.floor(pcx - banW / 2);
      const banY = pcy + rPlate + sc(12);
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, lblH, lblH / 2);
      ctx.fill();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, pcx, banY + lblH / 2);
    }
    return out;
  }

  // 33. coffee_bean
  if (textStyle === 'coffee_bean') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW, textSize, fontName) : textSize;
    const lblH = text ? fontSize + Math.round(pad * 1.45) : 0;
    const beanW = Math.round(qrW + pad * 5.2);
    const beanH = Math.round(qrH + pad * 5.8 + lblH);
    const newW = beanW + pad * 2;
    const newH = beanH + pad * 2;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = newW / 2;
    const cy = newH / 2;
    const rx = beanW / 2;
    const ry = beanH / 2;

    // Outer toasted coffee bean + inner roast rim
    ctx.fillStyle = shadeHex(frameColor, -24);
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx - sc(8), ry - sc(8), 0, 0, Math.PI * 2); ctx.fill();

    // Signature S-curve center bean crease (cleanly behind opaque QR & opaque pill!)
    ctx.strokeStyle = shadeHex(frameColor, -55);
    ctx.lineWidth = Math.max(sc(8), sc(11));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - sc(8), cy - ry + sc(16));
    ctx.bezierCurveTo(cx + sc(26), cy - ry * 0.35, cx - sc(26), cy + ry * 0.35, cx + sc(8), cy + ry - sc(16));
    ctx.stroke();

    // Crisp opaque white QR plate
    const matPad = sc(10);
    const qrX = Math.floor(cx - qrW / 2);
    const qrY = Math.floor(cy - (qrH + (text ? lblH + sc(10) : 0)) / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(12));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Opaque CTA pill badge over crease below QR (never sliced by crease!)
    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const banW = Math.min(beanW - pad * 2, Math.max(tw + pad * 2.2, qrW + sc(12)));
      const banX = Math.floor(cx - banW / 2);
      const banY = qrY + qrH + matPad + sc(10);
      ctx.fillStyle = shadeHex(frameColor, -18);
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, lblH, lblH / 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, sc(2));
      ctx.stroke();

      ctx.fillStyle = ensureReadableInkHex(textColor, shadeHex(frameColor, -18));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + lblH / 2);
    }
    return out;
  }

  // 34. sushi_roll
  if (textStyle === 'sushi_roll') {
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW + pad, textSize, fontName) : textSize;
    const lblH = text ? fontSize + Math.round(pad * 1.45) : 0;
    const noriThick = sc(14);
    const ricePad = sc(18);
    const bodyW = qrW + (noriThick + ricePad) * 2;
    const bodyH = qrH + (noriThick + ricePad) * 2;
    const topChopH = sc(24);
    const newW = bodyW + pad * 2;
    const newH = pad + topChopH + bodyH + (text ? sc(14) + lblH : 0) + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const bx = pad;
    const by = pad + topChopH;
    const noriR = Math.max(sc(28), cornerRadius * 2);

    // Pair of tapered wooden chopsticks resting above maki roll
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.moveTo(bx + sc(16), pad + sc(5));
    ctx.lineTo(bx + bodyW - sc(8), pad);
    ctx.lineTo(bx + bodyW - sc(8), pad + sc(6));
    ctx.lineTo(bx + sc(16), pad + sc(8));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(bx + sc(16), pad + sc(13));
    ctx.lineTo(bx + bodyW - sc(8), pad + sc(10));
    ctx.lineTo(bx + bodyW - sc(8), pad + sc(16));
    ctx.lineTo(bx + sc(16), pad + sc(16));
    ctx.closePath();
    ctx.fill();

    // Dark roasted nori outer wrap
    ctx.fillStyle = '#18241b';
    ctx.beginPath();
    ctx.roundRect(bx, by, bodyW, bodyH, noriR);
    ctx.fill();

    // Textured white sushi rice bed + richer corner garnish bars
    const riceR = Math.max(sc(14), noriR - noriThick);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(bx + noriThick, by + noriThick, bodyW - noriThick * 2, bodyH - noriThick * 2, riceR);
    ctx.fill();

    const stripW = sc(8);
    const stripH = sc(44);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath(); ctx.roundRect(bx + noriThick + sc(5), by + bodyH / 2 - stripH / 2, stripW, stripH, stripW / 2); ctx.fill();
    ctx.fillStyle = '#84cc16';
    ctx.beginPath(); ctx.roundRect(bx + bodyW - noriThick - sc(5) - stripW, by + bodyH / 2 - stripH / 2, stripW, stripH, stripW / 2); ctx.fill();

    ctx.drawImage(baseCanvas, bx + noriThick + ricePad, by + noriThick + ricePad);

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const banW = Math.min(bodyW, Math.max(tw + pad * 2.2, qrW + pad));
      const banX = Math.floor(cx - banW / 2);
      const banY = by + bodyH + sc(14);
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, lblH, sc(10));
      ctx.fill();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + lblH / 2);
    }
    return out;
  }

  // 35. beer_mug
  if (textStyle === 'beer_mug') {
    const foamH = sc(54);
    const mugW = qrW + pad * 3.2;
    const handleW = sc(52);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, mugW - sc(16), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.45) : sc(14);
    const mugH = qrH + pad * 2 + labelH + sc(16);
    const newW = pad + mugW + handleW + pad;
    const newH = pad + foamH + mugH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const mugX = pad;
    const mugY = pad + foamH;
    const bt = borderThickness > 0 ? Math.max(2, Math.round(borderThickness * 0.55)) : sc(4);

    // Thick sculpted glass beer C-handle on right
    const hTopY = mugY + mugH * 0.20;
    const hBotY = mugY + mugH * 0.72;
    const hTipX = mugX + mugW + handleW - sc(6);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(sc(12), sc(16));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mugX + mugW - sc(4), hTopY);
    ctx.bezierCurveTo(hTipX, hTopY - sc(4), hTipX, hBotY + sc(4), mugX + mugW - sc(4), hBotY);
    ctx.stroke();

    ctx.strokeStyle = mixHex('#ffffff', frameColor, 0.3);
    ctx.lineWidth = Math.max(sc(4), sc(6));
    ctx.beginPath();
    ctx.moveTo(mugX + mugW + sc(2), hTopY + sc(3));
    ctx.bezierCurveTo(hTipX - sc(6), (hTopY + hBotY) / 2 - sc(18), hTipX - sc(6), (hTopY + hBotY) / 2 + sc(18), mugX + mugW + sc(2), hBotY - sc(3));
    ctx.stroke();

    // Beer mug glass body + subtle amber glass side fluting + bottom label band
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.roundRect(mugX, mugY, mugW, mugH, [sc(6), sc(6), sc(16), sc(16)]);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mugX, mugY, mugW, mugH, [sc(6), sc(6), sc(16), sc(16)]);
    ctx.clip();

    // Golden amber vertical flute accents at far edges
    const fluteW = Math.max(sc(8), Math.round(pad * 0.45));
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(mugX + sc(6), mugY, fluteW, mugH);
    ctx.fillRect(mugX + mugW - sc(6) - fluteW, mugY, fluteW, mugH);

    if (text) {
      const lblY = mugY + mugH - labelH;
      ctx.fillStyle = frameColor;
      ctx.fillRect(mugX, lblY, mugW, labelH);

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, mugX + mugW / 2, lblY + labelH / 2);
    }
    ctx.restore();

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = bt;
    ctx.beginPath();
    ctx.roundRect(mugX + bt / 2, mugY + bt / 2, mugW - bt, mugH - bt, [sc(6), sc(6), sc(16), sc(16)]);
    ctx.stroke();

    // Clean white QR plate centered in amber pint glass
    const matPad = sc(6);
    const qrX = Math.floor(mugX + (mugW - qrW) / 2);
    const qrY = mugY + sc(18);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(6));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Seamless cohesive two-pass frothy beer foam crown (genuinely overlapping puffs + rim fill)
    const rMain = Math.max(sc(26), Math.round(mugW * 0.165));
    const puffs: Array<[number, number, number]> = [
      [mugX + mugW * 0.10, mugY - sc(2), rMain * 0.78],
      [mugX + mugW * 0.30, mugY - sc(14), rMain * 0.96],
      [mugX + mugW * 0.52, mugY - sc(20), rMain * 1.08],
      [mugX + mugW * 0.74, mugY - sc(12), rMain * 0.94],
      [mugX + mugW * 0.90, mugY - sc(2), rMain * 0.76],
      [mugX + mugW * 0.14, mugY + sc(10), sc(11)],
      [mugX + mugW * 0.84, mugY + sc(14), sc(13)],
    ];
    ctx.fillStyle = frameColor;
    for (const [fx, fy, fr] of puffs) {
      ctx.beginPath(); ctx.arc(fx, fy, fr + bt, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mugX + bt, mugY - sc(4), mugW - bt * 2, sc(12));
    for (const [fx, fy, fr] of puffs) {
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
    }
    return out;
  }

  // 36. ice_cream_cone
  if (textStyle === 'ice_cream_cone') {
    const diag = Math.hypot(qrW, qrH);
    const clearance = Math.max(sc(10), Math.round(pad * 0.55));
    const rInner = Math.ceil(diag / 2 + clearance);
    const ringW = Math.max(sc(10), Math.round(borderThickness * 0.9));
    const rOuter = rInner + ringW;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, rOuter * 1.4, textSize, fontName) : textSize;
    const lblH = text ? fontSize + Math.round(pad * 1.3) : 0;
    const coneH = Math.round(rOuter * 1.25);
    const newW = (rOuter + pad) * 2;
    const cx = Math.floor(newW / 2);
    const cy = pad + rOuter;
    const coneTopY = cy + rOuter - sc(10);
    const newH = coneTopY + coneH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Golden crispy waffle cone with lattice lines clipped inside cone triangle
    const coneHalf = rOuter * 0.72;
    const coneBotY = newH - pad;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - coneHalf, coneTopY);
    ctx.lineTo(cx + coneHalf, coneTopY);
    ctx.lineTo(cx, coneBotY);
    ctx.closePath();
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.clip();

    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = Math.max(1.5, sc(2.2));
    for (let x = cx - coneHalf * 2; x <= cx + coneHalf * 2; x += sc(20)) {
      ctx.beginPath(); ctx.moveTo(x, coneTopY - sc(10)); ctx.lineTo(x + coneH, coneBotY + sc(10)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, coneTopY - sc(10)); ctx.lineTo(x - coneH, coneBotY + sc(10)); ctx.stroke();
    }
    ctx.restore();

    // Large unclipped ice cream scoop dome + scalloped dollop skirt
    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.arc(cx, cy, rOuter, 0, Math.PI * 2); ctx.fill();

    const dollops = 5;
    const dolSpan = coneHalf * 1.9;
    const dolR = Math.max(sc(14), dolSpan / (dollops * 1.8));
    for (let i = 0; i < dollops; i++) {
      const dx = cx - dolSpan / 2 + dolSpan * (i / (dollops - 1));
      ctx.beginPath(); ctx.arc(dx, coneTopY - sc(2), dolR, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy, rInner, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), Math.floor(cy - qrH / 2));

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const banW = Math.min(newW - pad * 2, Math.max(tw + pad * 2.2, Math.round(rOuter * 1.15)));
      const banX = Math.floor(cx - banW / 2);
      const banY = coneTopY - Math.round(lblH * 0.45);
      ctx.fillStyle = frameColor;
      ctx.beginPath();
      ctx.roundRect(banX, banY, banW, lblH, lblH / 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, sc(2.2));
      ctx.stroke();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + lblH / 2);
    }
    return out;
  }

  // 37. tea_pot
  if (textStyle === 'tea_pot') {
    const diag = Math.hypot(qrW, qrH);
    const rInner = Math.ceil(diag / 2 + Math.max(sc(10), Math.round(pad * 0.55)));
    const ringW = Math.max(sc(12), Math.round(borderThickness * 1.1));
    const rOuter = rInner + ringW;
    const handleW = Math.max(sc(58), pad * 2.8);
    const spoutW = Math.max(sc(62), pad * 3.0);
    const lidH = sc(32);
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, rOuter * 1.5, textSize, fontName) : textSize;
    const lblH = text ? fontSize + Math.round(pad * 1.35) : 0;
    const newW = pad + handleW + rOuter * 2 + spoutW + pad;
    const cx = pad + handleW + rOuter;
    const cy = pad + lidH + rOuter;
    const newH = cy + rOuter + (text ? sc(10) + lblH : 0) + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    // Curved C-handle on left (inset safely from canvas edge)
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(sc(11), sc(14));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - rOuter * 0.78, cy - rOuter * 0.45);
    ctx.bezierCurveTo(pad + sc(16), cy - rOuter * 0.58, pad + sc(16), cy + rOuter * 0.58, cx - rOuter * 0.78, cy + rOuter * 0.45);
    ctx.stroke();

    // S-curved pouring spout on right
    const spTipX = newW - pad - sc(6);
    const spTipY = cy - rOuter * 0.52;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.moveTo(cx + rOuter * 0.72, cy + rOuter * 0.30);
    ctx.bezierCurveTo(cx + rOuter + sc(26), cy + rOuter * 0.16, spTipX - sc(10), spTipY + sc(28), spTipX, spTipY);
    ctx.lineTo(spTipX - sc(14), spTipY - sc(5));
    ctx.bezierCurveTo(spTipX - sc(24), spTipY + sc(18), cx + rOuter + sc(12), cy - rOuter * 0.16, cx + rOuter * 0.74, cy - rOuter * 0.24);
    ctx.closePath();
    ctx.fill();

    // Domed kettle lid + finial knob at top
    const lidRx = Math.round(rOuter * 0.56);
    ctx.fillStyle = shadeHex(frameColor, -18);
    ctx.beginPath(); ctx.ellipse(cx, cy - rOuter + sc(6), lidRx, sc(18), 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.arc(cx, cy - rOuter - sc(14), sc(8), 0, Math.PI * 2); ctx.fill();

    // Unclipped plump circular teapot belly
    ctx.fillStyle = frameColor;
    ctx.beginPath(); ctx.arc(cx, cy, rOuter, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mixHex('#ffffff', frameColor, 0.22);
    ctx.beginPath(); ctx.arc(cx, cy, rInner + sc(3), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy, rInner, 0, Math.PI * 2); ctx.fill();

    ctx.drawImage(baseCanvas, Math.floor(cx - qrW / 2), Math.floor(cy - qrH / 2));

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const banW = Math.min(newW - pad * 2, Math.max(tw + pad * 2.2, Math.round(rOuter * 1.25)));
      const banX = Math.floor(cx - banW / 2);
      const banY = cy + rOuter - Math.round(lblH * 0.35);
      ctx.fillStyle = frameColor;
      ctx.beginPath(); ctx.roundRect(banX, banY, banW, lblH, lblH / 2); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, sc(2.2));
      ctx.stroke();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + lblH / 2);
    }
    return out;
  }

  // 38. hot_soup_bowl
  if (textStyle === 'hot_soup_bowl') {
    const bowlW = qrW + pad * 6.8;
    const newW = bowlW + pad * 2;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW + pad - sc(12), textSize, fontName) : textSize;
    const lblH = text ? fontSize + Math.round(pad * 1.35) : 0;
    const steamH = sc(34);
    const rimY = pad + steamH;
    const bowlRx = bowlW / 2;
    const bowlRy = Math.max(qrH + sc(66), bowlRx * 0.9);
    const footH = sc(14);
    const newH = rimY + bowlRy + footH + (text ? sc(10) + lblH : 0) + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);

    // Pair of wooden chopsticks extending cleanly above right rim
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = Math.max(2, sc(3.5));
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - sc(26), rimY - sc(14)); ctx.lineTo(newW - pad, rimY - sc(24)); ctx.stroke();
    ctx.strokeStyle = '#b45309';
    ctx.beginPath(); ctx.moveTo(cx - sc(22), rimY - sc(6)); ctx.lineTo(newW - pad, rimY - sc(12)); ctx.stroke();

    // 3 curly aromatic steam plumes above rim
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = Math.max(2, sc(2.6));
    for (const dx of [-sc(38), 0, sc(38)]) {
      const sx = cx + dx;
      ctx.beginPath();
      ctx.moveTo(sx, rimY - sc(4));
      ctx.bezierCurveTo(sx - sc(9), rimY - steamH * 0.45, sx + sc(9), rimY - steamH * 0.7, sx, pad);
      ctx.stroke();
    }

    // Bowl pedestal foot base + rounded U-shaped bowl body
    ctx.fillStyle = shadeHex(frameColor, -26);
    ctx.beginPath();
    ctx.roundRect(cx - bowlRx * 0.42, rimY + bowlRy - sc(6), bowlRx * 0.84, footH + sc(6), sc(5));
    ctx.fill();

    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.ellipse(cx, rimY, bowlRx, bowlRy, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    // Ornamental band near bowl rim + white rim lip + crisp white QR mat inside bowl
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - bowlRx, rimY - sc(4), bowlW, sc(8), sc(4));
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(1.5, sc(2.5));
    ctx.stroke();

    const matPad = sc(6);
    const qrX = Math.floor(cx - qrW / 2);
    const qrY = rimY + sc(14);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(8));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      const banW = Math.min(newW - pad * 2, Math.max(qrW + pad, bowlRx * 1.15));
      const banX = Math.floor(cx - banW / 2);
      const banY = rimY + bowlRy + footH + sc(6);
      ctx.fillStyle = frameColor;
      ctx.beginPath(); ctx.roundRect(banX, banY, banW, lblH, lblH / 2); ctx.fill();

      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + lblH / 2);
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
    const sidePad = pad + deckFlare + sc(14);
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
    const newW = qrW + pad * 4.8;
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW + pad - sc(12), textSize, fontName) : textSize;
    const bandH = text ? Math.max(sc(42), fontSize + Math.round(pad * 1.45)) : Math.max(sc(28), pad * 1.4);
    const bt = Math.max(sc(4), borderThickness > 0 ? Math.round(borderThickness * 0.6) : sc(5));
    const puffPad = sc(56);
    const cx = Math.floor(newW / 2);
    const crownBot = pad + puffPad + qrH + pad * 1.6;
    const newH = crownBot + bandH + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cuffW = qrW + pad * 2.2;
    const cuffX = Math.floor(cx - cuffW / 2);
    const crownCY = pad + sc(56);
    const lobes: Array<[number, number, number]> = [
      [cx - cuffW * 0.50, crownCY + sc(14), sc(40)],
      [cx + cuffW * 0.50, crownCY + sc(14), sc(40)],
      [cx - cuffW * 0.26, crownCY - sc(6), sc(44)],
      [cx + cuffW * 0.26, crownCY - sc(6), sc(44)],
      [cx, crownCY - sc(14), sc(50)],
    ];

    // Two-pass billowing toque silhouette (colored outline first, clean merged white interior second)
    ctx.fillStyle = frameColor;
    for (const [lx, ly, lr] of lobes) {
      ctx.beginPath(); ctx.arc(lx, ly, lr + bt, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(cuffX - bt, crownCY + sc(10), cuffW + bt * 2, crownBot - (crownCY + sc(10)));

    ctx.fillStyle = '#ffffff';
    for (const [lx, ly, lr] of lobes) {
      ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(cuffX, crownCY + sc(10), cuffW, crownBot - (crownCY + sc(10)));

    // Subtle vertical pleat crease accents in upper crown
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = Math.max(1.5, sc(2));
    ctx.lineCap = 'round';
    for (const px of [cx - sc(38), cx, cx + sc(38)]) {
      ctx.beginPath(); ctx.moveTo(px, crownCY - sc(14)); ctx.lineTo(px * 0.99 + cx * 0.01, crownCY + sc(12)); ctx.stroke();
    }

    // Crisp QR inside toque body
    const qrX = Math.floor(cx - qrW / 2);
    const qrY = crownCY + sc(18);
    ctx.drawImage(baseCanvas, qrX, qrY);

    // Solid pleated chef headband cuff across bottom
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(cuffX - bt, crownBot, cuffW + bt * 2, bandH, [sc(4), sc(4), sc(10), sc(10)]);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(cuffX, crownBot + sc(4), cuffW, Math.max(1.5, sc(2)));

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, crownBot + bandH / 2 + sc(1));
    }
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
    const dummyCtx = (createCanvas(10, 10).getContext('2d') as any)!;
    const fontSize = text ? fitFontSize(dummyCtx, text, qrW + pad - sc(12), textSize, fontName) : textSize;
    const labelH = text ? fontSize + Math.round(pad * 1.35) : 0;
    const matPad = sc(6);
    const newW = Math.round(qrW * 2.25) + pad * 2;
    const sliceHalfW = (newW - pad * 2) / 2;
    const qrNeedHalf = qrW / 2 + matPad + sc(16);
    const crustTopY = pad + sc(14);
    const yCrustBase = crustTopY + sc(26);
    const qrY = yCrustBase + Math.round(pad * 0.55);
    const minTipH = Math.ceil(((qrY - yCrustBase + qrH + matPad) * sliceHalfW) / Math.max(12, sliceHalfW - qrNeedHalf));
    const tipY = Math.max(qrY + qrH + sc(90), yCrustBase + minTipH);
    const newH = tipY + (text ? sc(14) + labelH : 0) + pad;

    const out = createCanvas(10, 10);
    out.width = newW;
    out.height = newH;
    const ctx = out.getContext('2d') as any;
    if (!ctx) return baseCanvas;

    const cx = Math.floor(newW / 2);
    const pLX = pad;
    const pRX = newW - pad;

    // Baked stuffed crust golden arc along top
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(pLX, yCrustBase);
    ctx.quadraticCurveTo(cx, crustTopY - sc(18), pRX, yCrustBase);
    ctx.lineTo(pRX - sc(14), yCrustBase + sc(12));
    ctx.quadraticCurveTo(cx, crustTopY + sc(6), pLX + sc(14), yCrustBase + sc(12));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = Math.max(2, sc(3));
    ctx.stroke();

    // Warm melted cheese triangle wedge wide enough to house QR cleanly!
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(pLX + sc(14), yCrustBase + sc(10));
    ctx.quadraticCurveTo(cx, crustTopY + sc(14), pRX - sc(14), yCrustBase + sc(10));
    ctx.lineTo(cx, tipY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = Math.max(2, sc(3));
    ctx.stroke();

    // Pepperoni slices positioned strictly in upper corners & bottom triangle tip (zero QR overlap!)
    ctx.fillStyle = '#dc2626';
    for (const [px, py, pr] of [
      [pLX + sc(42), yCrustBase + sc(32), sc(10)],
      [pRX - sc(42), yCrustBase + sc(32), sc(10)],
      [cx - sc(14), tipY - sc(42), sc(9)],
      [cx + sc(14), tipY - sc(28), sc(8)],
    ]) {
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath(); ctx.arc(px - pr * 0.25, py - pr * 0.25, pr * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dc2626';
    }

    // Crisp opaque white QR plate centered in wide upper slice
    const qrX = Math.floor(cx - qrW / 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - matPad, qrY - matPad, qrW + matPad * 2, qrH + matPad * 2, sc(8));
    ctx.fill();
    ctx.drawImage(baseCanvas, qrX, qrY);

    if (text) {
      ctx.font = getCanvasFont(fontName, fontSize);
      const tw = ctx.measureText(text).width;
      const banW = Math.min(newW - pad * 2, Math.max(tw + pad * 2.2, qrW + pad));
      const banX = Math.floor(cx - banW / 2);
      const banY = tipY + sc(10);
      ctx.fillStyle = frameColor;
      ctx.beginPath(); ctx.roundRect(banX, banY, banW, labelH, labelH / 2); ctx.fill();

      ctx.fillStyle = ensureReadableInkHex(textColor, frameColor);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, banY + labelH / 2);
    }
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
