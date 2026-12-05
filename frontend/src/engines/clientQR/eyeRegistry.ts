export type EyeFrameDrawerFn = (
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  s: number,
  eyeColor: string,
  bgColor: string
) => void;

export type EyeballDrawerFn = (
  ctx: CanvasRenderingContext2D,
  ebx: number,
  eby: number,
  s: number,
  eyeballColor: string,
  bgColor: string,
  px?: number,
  py?: number
) => void;

function makeSharpCorner(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  corner: 'TL' | 'TR' | 'BL' | 'BR',
  s: number,
  r: number,
  color: string
) {
  ctx.fillStyle = color;
  if (corner === 'TL') {
    ctx.fillRect(px, py, r, s);
    ctx.fillRect(px, py, s, r);
  } else if (corner === 'TR') {
    ctx.fillRect(px + 7 * s - r, py, r, s);
    ctx.fillRect(px + 7 * s - s, py, s, r);
  } else if (corner === 'BL') {
    ctx.fillRect(px, py + 7 * s - s, r, s);
    ctx.fillRect(px, py + 7 * s - r, s, r);
  } else if (corner === 'BR') {
    ctx.fillRect(px + 7 * s - r, py + 7 * s - s, r, s);
    ctx.fillRect(px + 7 * s - s, py + 7 * s - r, s, r);
  }
}

function makeEyeballSharpCorner(
  ctx: CanvasRenderingContext2D,
  ebx: number,
  eby: number,
  corner: 'TL' | 'TR' | 'BL' | 'BR',
  r2: number,
  color: string
) {
  ctx.fillStyle = color;
  const size = 3 * r2 * (1 / 0.75); // 3 * s
  if (corner === 'TL') {
    ctx.fillRect(ebx, eby, r2, r2);
  } else if (corner === 'TR') {
    ctx.fillRect(ebx + size - r2, eby, r2, r2);
  } else if (corner === 'BL') {
    ctx.fillRect(ebx, eby + size - r2, r2, r2);
  } else if (corner === 'BR') {
    ctx.fillRect(ebx + size - r2, eby + size - r2, r2, r2);
  }
}

/**
 * EXACT 38 OFFICIAL EYE FRAMES
 * Ordered 1:1 with frontend/src/data/options.ts EYE_FRAME_STYLES
 */
export const EYE_FRAME_REGISTRY: Record<string, EyeFrameDrawerFn> = {
  // 1. square
  square: (ctx, px, py, s, eyeColor) => {
    ctx.fillStyle = eyeColor;
    ctx.fillRect(px, py, 7 * s, s);
    ctx.fillRect(px, py + 6 * s, 7 * s, s);
    ctx.fillRect(px, py + s, s, 5 * s);
    ctx.fillRect(px + 6 * s, py + s, s, 5 * s);
  },

  // 2. rounded
  rounded: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, r);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, Math.max(2, r - s));
    ctx.fill();
  },

  // 3. octagon
  octagon: (ctx, px, py, s, eyeColor, bgColor) => {
    const d = 2 * s;
    const x1 = px, y1 = py, x2 = px + 7 * s, y2 = py + 7 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.moveTo(x1 + d, y1);
    ctx.lineTo(x2 - d, y1);
    ctx.lineTo(x2, y1 + d);
    ctx.lineTo(x2, y2 - d);
    ctx.lineTo(x2 - d, y2);
    ctx.lineTo(x1 + d, y2);
    ctx.lineTo(x1, y2 - d);
    ctx.lineTo(x1, y1 + d);
    ctx.closePath();
    ctx.fill();

    const ix1 = px + s, iy1 = py + s, ix2 = px + 6 * s, iy2 = py + 6 * s;
    const dIn = s;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.moveTo(ix1 + dIn, iy1);
    ctx.lineTo(ix2 - dIn, iy1);
    ctx.lineTo(ix2, iy1 + dIn);
    ctx.lineTo(ix2, iy2 - dIn);
    ctx.lineTo(ix2 - dIn, iy2);
    ctx.lineTo(ix1 + dIn, iy2);
    ctx.lineTo(ix1, iy2 - dIn);
    ctx.lineTo(ix1, iy1 + dIn);
    ctx.closePath();
    ctx.fill();
  },

  // leaf
  leaf: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [0, r, 0, r]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [0, Math.max(0, r - s), 0, Math.max(0, r - s)]);
    ctx.fill();
  },

  // 4. perfect_leaf_tl
  perfect_leaf_tl: (ctx, px, py, s, eyeColor, bgColor) => {
    const rOut = 3.0 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, rOut);
    ctx.fill();
    ctx.fillRect(px, py, rOut, rOut);
    ctx.fillRect(px + 7 * s - rOut, py + 7 * s - rOut, rOut, rOut);

    const rIn = 2.0 * s;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, rIn);
    ctx.fill();
    ctx.fillRect(px + s, py + s, rIn, rIn);
    ctx.fillRect(px + 6 * s - rIn, py + 6 * s - rIn, rIn, rIn);
  },

  // 5. perfect_leaf_tr
  perfect_leaf_tr: (ctx, px, py, s, eyeColor, bgColor) => {
    const rOut = 3.0 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, rOut);
    ctx.fill();
    ctx.fillRect(px + 7 * s - rOut, py, rOut, rOut);
    ctx.fillRect(px, py + 7 * s - rOut, rOut, rOut);

    const rIn = 2.0 * s;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, rIn);
    ctx.fill();
    ctx.fillRect(px + 6 * s - rIn, py + s, rIn, rIn);
    ctx.fillRect(px + s, py + 6 * s - rIn, rIn, rIn);
  },

  // 6. dynamic_swept
  dynamic_swept: (ctx, px, py, s, eyeColor, bgColor) => {
    const W = 7 * s;
    const k = 1.0 * s;
    ctx.save();
    ctx.fillStyle = eyeColor;
    // Outer swept leaf with rounded TR and BL
    ctx.beginPath();
    ctx.moveTo(px, py); // TL sharp
    ctx.lineTo(px + W - 2.5 * s, py + k * 0.4);
    ctx.quadraticCurveTo(px + W, py + k, px + W, py + k + 2.5 * s); // TR rounded
    ctx.lineTo(px + W, py + W); // BR sharp
    ctx.lineTo(px + k + 2.5 * s, py + W);
    ctx.quadraticCurveTo(px + k, py + W, px + k * 0.4, py + W - 2.5 * s); // BL rounded
    ctx.closePath();
    ctx.fill();

    // Inner cutout
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.moveTo(px + s, py + s + k * 0.5);
    ctx.lineTo(px + W - s - 1.5 * s, py + s + k * 0.8);
    ctx.quadraticCurveTo(px + W - s, py + s + k, px + W - s, py + s + k + 1.5 * s);
    ctx.lineTo(px + W - s, py + W - s);
    ctx.lineTo(px + s + k * 0.5 + 1.5 * s, py + W - s);
    ctx.quadraticCurveTo(px + s + k * 0.5, py + W - s, px + s + k * 0.2, py + W - s - 1.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  // 7. shield
  shield: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [0, 0, r, r]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [0, 0, Math.max(0, r - s), Math.max(0, r - s)]);
    ctx.fill();
  },

  // 8. droplet_tl
  droplet_tl: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [0, r, r, r]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [0, Math.max(0, r - s), Math.max(0, r - s), Math.max(0, r - s)]);
    ctx.fill();
  },

  // 9. droplet_tr
  droplet_tr: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [r, 0, r, r]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [Math.max(0, r - s), 0, Math.max(0, r - s), Math.max(0, r - s)]);
    ctx.fill();
  },

  // 10. droplet_bl
  droplet_bl: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [r, r, r, 0]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [Math.max(0, r - s), Math.max(0, r - s), Math.max(0, r - s), 0]);
    ctx.fill();
  },

  // 11. droplet_br
  droplet_br: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [r, r, 0, r]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [Math.max(0, r - s), Math.max(0, r - s), 0, Math.max(0, r - s)]);
    ctx.fill();
  },

  // 12. leaf_opposite
  leaf_opposite: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [r, 0, r, 0]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [Math.max(0, r - s), 0, Math.max(0, r - s), 0]);
    ctx.fill();
  },

  // 13. shield_opposite
  shield_opposite: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [r, r, 0, 0]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [Math.max(0, r - s), Math.max(0, r - s), 0, 0]);
    ctx.fill();
  },

  // 14. left_rounded
  left_rounded: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [r, 0, 0, r]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [Math.max(0, r - s), 0, 0, Math.max(0, r - s)]);
    ctx.fill();
  },

  // 15. right_rounded
  right_rounded: (ctx, px, py, s, eyeColor, bgColor) => {
    const r = s * 1.5;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, [0, r, r, 0]);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, [0, Math.max(0, r - s), Math.max(0, r - s), 0]);
    ctx.fill();
  },

  // 16. solid_square_circle_cut
  solid_square_circle_cut: (ctx, px, py, s, eyeColor, bgColor) => {
    ctx.fillStyle = eyeColor;
    ctx.fillRect(px, py, 7 * s, 7 * s);
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(px + 3.5 * s, py + 3.5 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  },

  // 17. crystal_frame
  crystal_frame: (ctx, px, py, s, eyeColor, bgColor) => {
    const x1 = px, y1 = py, x2 = px + 7 * s, y2 = py + 7 * s;
    const bv = s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.moveTo(x1 + bv, y1);
    ctx.lineTo(x2 - bv, y1);
    ctx.lineTo(x2, y1 + bv);
    ctx.lineTo(x2, y2 - bv);
    ctx.lineTo(x2 - bv, y2);
    ctx.lineTo(x1 + bv, y2);
    ctx.lineTo(x1, y2 - bv);
    ctx.lineTo(x1, y1 + bv);
    ctx.closePath();
    ctx.fill();

    const ix1 = px + s, iy1 = py + s, ix2 = px + 6 * s, iy2 = py + 6 * s;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.moveTo(ix1 + bv, iy1);
    ctx.lineTo(ix2 - bv, iy1);
    ctx.lineTo(ix2, iy1 + bv);
    ctx.lineTo(ix2, iy2 - bv);
    ctx.lineTo(ix2 - bv, iy2);
    ctx.lineTo(ix1 + bv, iy2);
    ctx.lineTo(ix1, iy2 - bv);
    ctx.lineTo(ix1, iy1 + bv);
    ctx.closePath();
    ctx.fill();
  },

  // 18. arch_frame
  arch_frame: (ctx, px, py, s, eyeColor, bgColor) => {
    const x1 = px, y1 = py;
    const archH = 3 * s;
    ctx.fillStyle = eyeColor;
    // Lower body
    ctx.fillRect(x1, y1 + archH / 2, 7 * s, 7 * s - archH / 2);
    // Upper arch
    ctx.beginPath();
    ctx.ellipse(x1 + 3.5 * s, y1 + archH / 2, 3.5 * s, archH / 2, 0, Math.PI, 0);
    ctx.fill();

    // Inner cutout
    ctx.fillStyle = bgColor;
    ctx.fillRect(x1 + s, y1 + archH / 2, 5 * s, 5 * s - archH / 2);
    ctx.beginPath();
    ctx.ellipse(x1 + 3.5 * s, y1 + archH / 2, 2.5 * s, Math.max(0, archH / 2 - s), 0, Math.PI, 0);
    ctx.fill();
  },

  // 19. cross_notch_frame
  cross_notch_frame: (ctx, px, py, s, eyeColor, bgColor) => {
    ctx.fillStyle = eyeColor;
    ctx.fillRect(px, py, 7 * s, 7 * s);

    ctx.fillStyle = bgColor;
    ctx.fillRect(px + s, py + s, 5 * s, 5 * s);

    const notch = s * 0.5;
    const mid = 3.5 * s;
    // 4 Edge notches
    ctx.fillRect(px + mid - notch, py, notch * 2, s);
    ctx.fillRect(px + mid - notch, py + 6 * s, notch * 2, s);
    ctx.fillRect(px, py + mid - notch, s, notch * 2);
    ctx.fillRect(px + 6 * s, py + mid - notch, s, notch * 2);
  },

  // 20. pointed_top_frame
  pointed_top_frame: (ctx, px, py, s, eyeColor, bgColor) => {
    const x1 = px, y1 = py, x2 = px + 7 * s, y2 = py + 7 * s;
    const cx = px + 3.5 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 2 * s);
    ctx.lineTo(cx, y1);
    ctx.lineTo(x2, y1 + 2 * s);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x1, y2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.moveTo(x1 + s, y1 + 2.5 * s);
    ctx.lineTo(cx, y1 + s);
    ctx.lineTo(x2 - s, y1 + 2.5 * s);
    ctx.lineTo(x2 - s, y2 - s);
    ctx.lineTo(x1 + s, y2 - s);
    ctx.closePath();
    ctx.fill();
  },

  // 21. aztec_step_frame
  aztec_step_frame: (ctx, px, py, s, eyeColor, bgColor) => {
    const step = s;
    const x1 = px, y1 = py, x2 = px + 7 * s, y2 = py + 7 * s;
    const outer: [number, number][] = [
      [x1 + 2 * step, y1], [x2 - 2 * step, y1],
      [x2 - 2 * step, y1 + step], [x2 - step, y1 + step],
      [x2 - step, y1 + 2 * step], [x2, y1 + 2 * step],
      [x2, y2 - 2 * step], [x2 - step, y2 - 2 * step],
      [x2 - step, y2 - step], [x2 - 2 * step, y2 - step],
      [x2 - 2 * step, y2], [x1 + 2 * step, y2],
      [x1 + 2 * step, y2 - step], [x1 + step, y2 - step],
      [x1 + step, y2 - 2 * step], [x1, y2 - 2 * step],
      [x1, y1 + 2 * step], [x1 + step, y1 + 2 * step],
      [x1 + step, y1 + step], [x1 + 2 * step, y1 + step]
    ];
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    outer.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();

    const inOff = s;
    const inner: [number, number][] = [
      [x1 + inOff + 2 * step, y1 + inOff], [x2 - inOff - 2 * step, y1 + inOff],
      [x2 - inOff - 2 * step, y1 + inOff + step], [x2 - inOff - step, y1 + inOff + step],
      [x2 - inOff - step, y1 + inOff + 2 * step], [x2 - inOff, y1 + inOff + 2 * step],
      [x2 - inOff, y2 - inOff - 2 * step], [x2 - inOff - step, y2 - inOff - 2 * step],
      [x2 - inOff - step, y2 - inOff - step], [x2 - inOff - 2 * step, y2 - inOff - step],
      [x2 - inOff - 2 * step, y2 - inOff], [x1 + inOff + 2 * step, y2 - inOff],
      [x1 + inOff + 2 * step, y2 - inOff - step], [x1 + inOff + step, y2 - inOff - step],
      [x1 + inOff + step, y2 - inOff - 2 * step], [x1 + inOff, y2 - inOff - 2 * step],
      [x1 + inOff, y1 + inOff + 2 * step], [x1 + inOff + step, y1 + inOff + 2 * step],
      [x1 + inOff + step, y1 + inOff + step], [x1 + inOff + 2 * step, y1 + inOff + step]
    ];
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    inner.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
  },

  // 22. camera_lens
  camera_lens: (ctx, px, py, s, eyeColor, bgColor) => {
    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();

    // 6 Aperture blade lines
    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1.5, s * 0.4);
    for (const angle of [0, 60, 120, 180, 240, 300]) {
      const rad1 = (angle * Math.PI) / 180;
      const rad2 = ((angle + 20) * Math.PI) / 180;
      const x1 = cx + Math.cos(rad1) * 3.5 * s;
      const y1 = cy + Math.sin(rad1) * 3.5 * s;
      const x2 = cx + Math.cos(rad2) * s;
      const y2 = cy + Math.sin(rad2) * s;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  },

  // 23. squircle
  squircle: (ctx, px, py, s, eyeColor, bgColor) => {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, 2.5 * s);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, 1.5 * s);
    ctx.fill();
  },

  // 24. notched_ring
  notched_ring: (ctx, px, py, s, eyeColor, bgColor) => {
    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();

    const gw = 0.8 * s;
    ctx.fillRect(cx - gw / 2, py, gw, 0.8 * s);
    ctx.fillRect(cx - gw / 2, py + 6.2 * s, gw, 0.8 * s);
    ctx.fillRect(px, cy - gw / 2, 0.8 * s, gw);
    ctx.fillRect(px + 6.2 * s, cy - gw / 2, 0.8 * s, gw);
  },

  // 25. circuit_trace
  circuit_trace: (ctx, px, py, s, eyeColor, bgColor) => {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 5.5 * s, py);
    ctx.lineTo(px + 7 * s, py + 1.5 * s);
    ctx.lineTo(px + 7 * s, py + 7 * s);
    ctx.lineTo(px + 1.5 * s, py + 7 * s);
    ctx.lineTo(px, py + 5.5 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.fillRect(px + s, py + s, 5 * s, 5 * s);
    ctx.fillRect(px + 2 * s, py, 1.5 * s, 0.8 * s);
  },

  // 26. cushion_cut
  cushion_cut: (ctx, px, py, s, eyeColor, bgColor) => {
    const steps = 20;
    const curveEdge = (
      p1: [number, number],
      p2: [number, number],
      bowVec: [number, number]
    ): [number, number][] => {
      const edgePts: [number, number][] = [];
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        let x = px + (p1[0] + t * (p2[0] - p1[0])) * s;
        let y = py + (p1[1] + t * (p2[1] - p1[1])) * s;
        const bow = Math.sin(t * Math.PI) * 0.4 * s;
        x += bow * bowVec[0];
        y += bow * bowVec[1];
        edgePts.push([x, y]);
      }
      return edgePts;
    };

    const pts: [number, number][] = [];
    pts.push(...curveEdge([0, 0], [7, 0], [0, -1]));
    pts.push(...curveEdge([7, 0], [7, 7], [1, 0]));
    pts.push(...curveEdge([7, 7], [0, 7], [0, 1]));
    pts.push(...curveEdge([0, 7], [0, 0], [-1, 0]));

    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.fillRect(px + s, py + s, 5 * s, 5 * s);
  },

  // 27. split_crosshairs
  split_crosshairs: (ctx, px, py, s, eyeColor, bgColor) => {
    ctx.fillStyle = eyeColor;
    ctx.fillRect(px, py, 7 * s, 7 * s);

    ctx.fillStyle = bgColor;
    ctx.fillRect(px + s, py + s, 5 * s, 5 * s);

    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    const gap = 0.3 * s;
    ctx.fillRect(cx - gap, py, gap * 2, 1.2 * s);
    ctx.fillRect(cx - gap, py + 5.8 * s, gap * 2, 1.2 * s);
    ctx.fillRect(px, cy - gap, 1.2 * s, gap * 2);
    ctx.fillRect(px + 5.8 * s, cy - gap, 1.2 * s, gap * 2);
  },

  // 28. geometric_deco
  geometric_deco: (ctx, px, py, s, eyeColor, bgColor) => {
    const x0 = px, y0 = py;
    const x1 = px + 7 * s, y1 = py + 7 * s;
    const pts: [number, number][] = [
      [x0, y0 + s], [x0 + s, y0], [x1 - s, y0], [x1, y0 + s],
      [x1, y1 - s], [x1 - s, y1], [x0 + s, y1], [x0, y1 - s]
    ];
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.fillRect(x0 + s, y0 + s, 5 * s, 5 * s);

    // 3 accent diagonal lines
    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, s / 8);
    for (let i = 0; i < 3; i++) {
      const d = i * s * 0.3;
      ctx.beginPath();
      ctx.moveTo(x0 + d, y0 + s + d);
      ctx.lineTo(x0 + s + d, y0 + d);
      ctx.stroke();
    }
  },

  // 29. superellipse_square
  superellipse_square: (ctx, px, py, s, eyeColor, bgColor) => {
    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    const a = 3.5 * s;
    const b = 3.5 * s;
    const n = 5.0;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    for (let theta = 0; theta < 360; theta += 2) {
      const t = (theta * Math.PI) / 180;
      const cosT = Math.cos(t);
      const sinT = Math.sin(t);
      let x = cx + a * Math.pow(Math.abs(cosT), 2 / n) * Math.sign(cosT);
      let y = cy + b * Math.pow(Math.abs(sinT), 2 / n) * Math.sign(sinT);
      const mod = 1 + 0.05 * Math.sin(16 * t);
      x = cx + (x - cx) * mod;
      y = cy + (y - cy) * mod;
      if (theta === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.fillRect(px + 1.2 * s, py + 1.2 * s, 4.6 * s, 4.6 * s);
  },

  // 30. flower_of_life
  flower_of_life: (ctx, px, py, s, eyeColor, bgColor) => {
    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    const R = 3.5 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    const r = R / 3;
    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, s / 8);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const rad = (i * 60 * Math.PI) / 180;
      const x = cx + r * Math.cos(rad);
      const y = cy + r * Math.sin(rad);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.3 * s, 0, Math.PI * 2);
    ctx.fill();
  },

  // 31. perspective_warped
  perspective_warped: (ctx, px, py, s, eyeColor, bgColor) => {
    const W = 7 * s;
    const k = 1.0 * s;
    ctx.save();
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + W, py + k);
    ctx.lineTo(px + W, py + W);
    ctx.lineTo(px + k, py + W);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.moveTo(px + s, py + s + k * 0.5);
    ctx.lineTo(px + W - s, py + s + k);
    ctx.lineTo(px + W - s, py + W - s);
    ctx.lineTo(px + s + k * 0.5, py + W - s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  // 32. basketball
  basketball: (ctx, px, py, s, eyeColor, bgColor) => {
    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();

    const nw = Math.max(1, 0.13 * s);
    ctx.fillRect(cx - nw / 2, py + 0.08 * s, nw, 0.37 * s);
    ctx.fillRect(cx - nw / 2, py + 6.55 * s, nw, 0.37 * s);
    ctx.fillRect(px + 0.08 * s, cy - nw / 2, 0.37 * s, nw);
    ctx.fillRect(px + 6.55 * s, cy - nw / 2, 0.37 * s, nw);
  },

  // 33. soccer_ball
  soccer_ball: (ctx, px, py, s, eyeColor, bgColor) => {
    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 10;
      const rx = cx + 3.5 * s * Math.cos(ang);
      const ry = cy + 3.5 * s * Math.sin(ang);
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 10;
      const rx = cx + 2.45 * s * Math.cos(ang);
      const ry = cy + 2.45 * s * Math.sin(ang);
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, 0.15 * s);
    for (let i = 0; i < 10; i += 2) {
      const ang = (i * Math.PI) / 5 - Math.PI / 10;
      ctx.beginPath();
      ctx.moveTo(cx + 2.55 * s * Math.cos(ang), cy + 2.55 * s * Math.sin(ang));
      ctx.lineTo(cx + 3.45 * s * Math.cos(ang), cy + 3.45 * s * Math.sin(ang));
      ctx.stroke();
    }
  },

  // 34. vinyl_disc
  vinyl_disc: (ctx, px, py, s, eyeColor, bgColor) => {
    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, 0.14 * s);
    ctx.beginPath();
    ctx.arc(cx, cy, 3.08 * s, 0, Math.PI * 2);
    ctx.stroke();
  },

  // 35. compass_rose
  compass_rose: (ctx, px, py, s, eyeColor, bgColor) => {
    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.35 * s, 0, Math.PI * 2);
    ctx.fill();

    const tr = 0.45 * s;
    const drawTip = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fill();
    };
    drawTip(cx, py, cx - tr, py + 0.8 * s, cx + tr, py + 0.8 * s);
    drawTip(cx, py + 7 * s, cx - tr, py + 6.2 * s, cx + tr, py + 6.2 * s);
    drawTip(px, cy, px + 0.8 * s, cy - tr, px + 0.8 * s, cy + tr);
    drawTip(px + 7 * s, cy, px + 6.2 * s, cy - tr, px + 6.2 * s, cy + tr);

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  },

  // 36. target_crosshair
  target_crosshair: (ctx, px, py, s, eyeColor, bgColor) => {
    const cx = px + 3.5 * s;
    const cy = py + 3.5 * s;
    const bw = Math.max(1, 0.95 * s);
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.roundRect(px + bw * 0.5, py + bw * 0.5, 7 * s - bw, 7 * s - bw, 1.45 * s);
    ctx.stroke();

    const gap = Math.max(1, 0.32 * s);
    ctx.fillStyle = bgColor;
    ctx.fillRect(cx - gap, py, gap * 2, 0.45 * s);
    ctx.fillRect(cx - gap, py + 6.55 * s, gap * 2, 0.45 * s);
    ctx.fillRect(px, cy - gap, 0.45 * s, gap * 2);
    ctx.fillRect(px + 6.55 * s, cy - gap, 0.45 * s, gap * 2);
  },

  // 37. coffee_bean_eye
  coffee_bean_eye: (ctx, px, py, s, eyeColor, bgColor) => {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(px, py, 7 * s, 7 * s, 2.4 * s);
    ctx.fill();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(px + s, py + s, 5 * s, 5 * s, 1.6 * s);
    ctx.fill();

    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, 0.14 * s);
    ctx.beginPath();
    ctx.arc(px + 3.5 * s, py + 3.5 * s, 3.12 * s, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();
  }
};

/**
 * EXACT 28 OFFICIAL EYEBALLS
 * Ordered 1:1 with frontend/src/data/options.ts EYEBALL_STYLES
 */
export const EYEBALL_REGISTRY: Record<string, EyeballDrawerFn> = {
  // 1. square
  square: (ctx, ebx, eby, s, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(ebx, eby, 3 * s, 3 * s);
  },

  // 2. rounded
  rounded: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, r2);
    ctx.fill();
  },

  // 3. circle
  circle: (ctx, ebx, eby, s, color) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5 * s, 0, Math.PI * 2);
    ctx.fill();
  },

  // 4. diamond
  diamond: (ctx, ebx, eby, s, color) => {
    const half = 1.5 * s;
    const cx = ebx + half;
    const cy = eby + half;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, eby);
    ctx.lineTo(ebx + 3 * s, cy);
    ctx.lineTo(cx, eby + 3 * s);
    ctx.lineTo(ebx, cy);
    ctx.closePath();
    ctx.fill();
  },

  // 5. hexagon
  hexagon: (ctx, ebx, eby, s, color) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    const r = 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3 - Math.PI / 2;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  },

  // 6. octagon
  octagon: (ctx, ebx, eby, s, color) => {
    const d = s;
    const x1 = ebx, y1 = eby, x2 = ebx + 3 * s, y2 = eby + 3 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1 + d, y1);
    ctx.lineTo(x2 - d, y1);
    ctx.lineTo(x2, y1 + d);
    ctx.lineTo(x2, y2 - d);
    ctx.lineTo(x2 - d, y2);
    ctx.lineTo(x1 + d, y2);
    ctx.lineTo(x1, y2 - d);
    ctx.lineTo(x1, y1 + d);
    ctx.closePath();
    ctx.fill();
  },

  // 7. perfect_leaf
  perfect_leaf: (ctx, ebx, eby, s, color) => {
    const rEb = 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, rEb);
    ctx.fill();
    ctx.fillRect(ebx, eby, rEb, rEb);
    ctx.fillRect(ebx + 3 * s - rEb, eby + 3 * s - rEb, rEb, rEb);
  },

  // 8. shield
  shield: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, [0, 0, r2, r2]);
    ctx.fill();
  },

  // 9. gear
  gear: (ctx, ebx, eby, s, color) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    const pts: [number, number][] = [
      [-1.167, -1.646], [-1.167, -0.646],
      [-0.792, -0.646], [-0.771, -0.625],
      [-0.833, -0.562], [-0.833, -0.542],
      [-0.875, -0.5], [-1.812, -0.5],
      [-1.812, 0.5], [-0.875, 0.5],
      [-0.833, 0.542], [-0.833, 0.562],
      [-0.792, 0.604], [-0.812, 0.625],
      [-1.167, 0.625], [-1.167, 1.625],
      [-0.167, 1.625], [-0.167, 1.0],
      [-0.146, 0.979], [-0.125, 1.0],
      [0.125, 1.0], [0.146, 1.021],
      [0.146, 1.625], [1.146, 1.625],
      [1.146, 0.625], [0.812, 0.625],
      [0.792, 0.604], [0.833, 0.562],
      [0.833, 0.542], [0.875, 0.5],
      [1.792, 0.5], [1.792, -0.5],
      [0.875, -0.5], [0.833, -0.542],
      [0.833, -0.562], [0.771, -0.625],
      [0.792, -0.646], [1.146, -0.646],
      [1.146, -1.646], [0.146, -1.646],
      [0.146, -1.021], [0.125, -1.0],
      [-0.125, -1.0], [-0.146, -0.979],
      [-0.167, -1.0], [-0.167, -1.646],
    ];
    ctx.moveTo(cx + pts[0][0] * s, cy + pts[0][1] * s);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(cx + pts[i][0] * s, cy + pts[i][1] * s);
    }
    ctx.closePath();
    ctx.fill();
  },

  // 10. rhombus
  rhombus: (ctx, ebx, eby, s, color) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, eby);
    ctx.lineTo(ebx + 3 * s, cy);
    ctx.lineTo(cx, eby + 3 * s);
    ctx.lineTo(ebx, cy);
    ctx.closePath();
    ctx.fill();
  },

  // 11. squircle
  squircle: (ctx, ebx, eby, s, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, 1.2 * s);
    ctx.fill();
  },

  // 12. circuit_trace
  circuit_trace: (ctx, ebx, eby, s, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ebx, eby);
    ctx.lineTo(ebx + 2 * s, eby);
    ctx.lineTo(ebx + 3 * s, eby + s);
    ctx.lineTo(ebx + 3 * s, eby + 3 * s);
    ctx.lineTo(ebx + s, eby + 3 * s);
    ctx.lineTo(ebx, eby + 2 * s);
    ctx.closePath();
    ctx.fill();
  },

  // 13. fluted_bezel
  fluted_bezel: (ctx, ebx, eby, s, color) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5 * s, 0, Math.PI * 2);
    ctx.fill();
  },

  // 14. cushion_cut
  cushion_cut: (ctx, ebx, eby, s, color) => {
    const steps = 15;
    const curveEdge = (
      p1: [number, number],
      p2: [number, number],
      bowVec: [number, number]
    ): [number, number][] => {
      const edgePts: [number, number][] = [];
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        let x = ebx + (p1[0] + t * (p2[0] - p1[0])) * s;
        let y = eby + (p1[1] + t * (p2[1] - p1[1])) * s;
        const bow = Math.sin(t * Math.PI) * 0.25 * s;
        x += bow * bowVec[0];
        y += bow * bowVec[1];
        edgePts.push([x, y]);
      }
      return edgePts;
    };

    const pts: [number, number][] = [];
    pts.push(...curveEdge([0, 0], [3, 0], [0, -1]));
    pts.push(...curveEdge([3, 0], [3, 3], [1, 0]));
    pts.push(...curveEdge([3, 3], [0, 3], [0, 1]));
    pts.push(...curveEdge([0, 3], [0, 0], [-1, 0]));

    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
  },

  // 15. split_crosshairs
  split_crosshairs: (ctx, ebx, eby, s, color, bgColor) => {
    ctx.fillStyle = color;
    ctx.fillRect(ebx, eby, 3 * s, 3 * s);

    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    const gap = 0.25 * s;
    ctx.fillStyle = bgColor;
    ctx.fillRect(cx - gap, eby, gap * 2, 0.4 * s);
    ctx.fillRect(cx - gap, eby + 2.6 * s, gap * 2, 0.4 * s);
    ctx.fillRect(ebx, cy - gap, 0.4 * s, gap * 2);
    ctx.fillRect(ebx + 2.6 * s, cy - gap, 0.4 * s, gap * 2);
  },

  // 16. deckled
  deckled: (ctx, ebx, eby, s, color) => {
    const x0 = ebx + 0.3 * s;
    const y0 = eby + 0.3 * s;
    const w = 2.4 * s;
    const h = 2.4 * s;
    const segs = 16;
    ctx.fillStyle = color;
    ctx.beginPath();

    // Top edge with subtle sine jitter
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = x0 + t * w;
      const y = y0 + Math.sin(t * Math.PI * 3) * 0.08 * s;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    // Right edge
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = x0 + w + Math.cos(t * Math.PI * 3) * 0.08 * s;
      const y = y0 + t * h;
      ctx.lineTo(x, y);
    }
    // Bottom edge
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = x0 + w - t * w;
      const y = y0 + h + Math.sin(t * Math.PI * 3) * 0.08 * s;
      ctx.lineTo(x, y);
    }
    // Left edge
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = x0 + Math.cos(t * Math.PI * 3) * 0.08 * s;
      const y = y0 + h - t * h;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  },

  // 17. leaf_opposite
  leaf_opposite: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, [r2, 0, r2, 0]);
    ctx.fill();
  },

  // 18. shield_opposite
  shield_opposite: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, [r2, r2, 0, 0]);
    ctx.fill();
  },

  // 19. left_rounded
  left_rounded: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, [r2, 0, 0, r2]);
    ctx.fill();
  },

  // 20. right_rounded
  right_rounded: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, [0, r2, r2, 0]);
    ctx.fill();
  },

  // 21. droplet_tl
  droplet_tl: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, [0, r2, r2, r2]);
    ctx.fill();
  },

  // 22. droplet_tr
  droplet_tr: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, [r2, 0, r2, r2]);
    ctx.fill();
  },

  // 23. droplet_bl
  droplet_bl: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, [r2, r2, r2, 0]);
    ctx.fill();
  },

  // 24. droplet_br
  droplet_br: (ctx, ebx, eby, s, color) => {
    const r2 = s * 0.75;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 3 * s, 3 * s, [r2, r2, 0, r2]);
    ctx.fill();
  },

  // 25. sheared
  sheared: (ctx, ebx, eby, s, color) => {
    const off = s / 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ebx + off, eby);
    ctx.lineTo(ebx + 3 * s, eby);
    ctx.lineTo(ebx + 3 * s - off, eby + 3 * s);
    ctx.lineTo(ebx, eby + 3 * s);
    ctx.closePath();
    ctx.fill();
  },

  // 26. clover
  clover: (ctx, ebx, eby, s, color) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    const cr = s / 2;
    ctx.fillStyle = color;

    // 4 distinct circular lobes matching Python draw.ellipse([cx - cr, cy - 1.2*s, ...])
    ctx.beginPath();
    ctx.arc(cx, cy - 0.7 * s, cr, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy + 0.7 * s, cr, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - 0.7 * s, cy, cr, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx + 0.7 * s, cy, cr, 0, Math.PI * 2);
    ctx.fill();

    // Center connecting square matching Python draw.rectangle([cx - 0.5*s, cy - 0.5*s, cx + 0.5*s, cy + 0.5*s])
    ctx.fillRect(cx - 0.5 * s, cy - 0.5 * s, s, s);
  },

  // 27. heart
  heart: (ctx, ebx, eby, s, color) => {
    const hr = 0.75 * s;
    const cx = ebx + 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx - hr, eby + hr, hr, 0, Math.PI * 2);
    ctx.arc(cx + hr, eby + hr, hr, 0, Math.PI * 2);
    ctx.moveTo(ebx, eby + hr);
    ctx.lineTo(ebx + 3 * s, eby + hr);
    ctx.lineTo(cx, eby + 3 * s);
    ctx.closePath();
    ctx.fill();
  },

  // 28. pinched_square
  pinched_square: (ctx, ebx, eby, s, color, bgColor) => {
    ctx.fillStyle = color;
    ctx.fillRect(ebx, eby, 3 * s, 3 * s);

    const bite = 1.2 * s;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(ebx, eby, bite, 0, Math.PI * 2);
    ctx.arc(ebx + 3 * s, eby, bite, 0, Math.PI * 2);
    ctx.arc(ebx, eby + 3 * s, bite, 0, Math.PI * 2);
    ctx.arc(ebx + 3 * s, eby + 3 * s, bite, 0, Math.PI * 2);
    ctx.fill();
  },

  // 29. basketball
  basketball: (ctx, ebx, eby, s, color, bgColor) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 1.48 * s, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, 0.11 * s);
    ctx.beginPath();
    ctx.moveTo(ebx + 0.18 * s, cy);
    ctx.lineTo(ebx + 2.82 * s, cy);
    ctx.moveTo(cx, eby + 0.18 * s);
    ctx.lineTo(cx, eby + 2.82 * s);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ebx - 0.10 * s, cy, 1.15 * s, -0.4 * Math.PI, 0.4 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ebx + 3.10 * s, cy, 1.15 * s, 0.6 * Math.PI, 1.4 * Math.PI);
    ctx.stroke();
    ctx.restore();
  },

  // 30. soccer_ball
  soccer_ball: (ctx, ebx, eby, s, color, bgColor) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, 0.18 * s);
    const rp = 0.62 * s;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const ang = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const px = cx + rp * Math.cos(ang);
      const py = cy + rp * Math.sin(ang);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const ang = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx + rp * Math.cos(ang), cy + rp * Math.sin(ang));
      ctx.lineTo(cx + 1.46 * s * Math.cos(ang), cy + 1.46 * s * Math.sin(ang));
      ctx.stroke();
    }
  },

  // 31. vinyl_disc
  vinyl_disc: (ctx, ebx, eby, s, color, bgColor) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, 0.16 * s);
    ctx.beginPath();
    ctx.arc(cx, cy, 1.05 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 0.58 * s, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 0.22 * s, 0, Math.PI * 2);
    ctx.fill();
  },

  // 32. compass_rose
  compass_rose: (ctx, ebx, eby, s, color, bgColor) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.05 * s, 0, Math.PI * 2);
    ctx.fill();

    const rOut = 1.52 * s;
    const rMid = 0.88 * s;
    const pts: [number, number][] = [
      [cx, cy - rOut], [cx + rMid * 0.65, cy - rMid * 0.65],
      [cx + rOut, cy], [cx + rMid * 0.65, cy + rMid * 0.65],
      [cx, cy + rOut], [cx - rMid * 0.65, cy + rMid * 0.65],
      [cx - rOut, cy], [cx - rMid * 0.65, cy - rMid * 0.65],
    ];
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, 0.14 * s);
    for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * 0.72 * s, cy + sy * 0.72 * s);
      ctx.lineTo(cx + sx * 1.12 * s, cy + sy * 1.12 * s);
      ctx.stroke();
    }
  },

  // 33. target_crosshair
  target_crosshair: (ctx, ebx, eby, s, color, bgColor) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    const rw = Math.max(1, 0.42 * s);
    ctx.strokeStyle = color;
    ctx.lineWidth = rw;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5 * s - rw * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 0.68 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, 0.22 * s);
    ctx.beginPath();
    ctx.moveTo(cx, eby);
    ctx.lineTo(cx, cy - 0.82 * s);
    ctx.moveTo(cx, cy + 0.82 * s);
    ctx.lineTo(cx, eby + 3 * s);
    ctx.moveTo(ebx, cy);
    ctx.lineTo(cx - 0.82 * s, cy);
    ctx.moveTo(cx + 0.82 * s, cy);
    ctx.lineTo(ebx + 3 * s, cy);
    ctx.stroke();
  },

  // 34. coffee_bean_eye
  coffee_bean_eye: (ctx, ebx, eby, s, color, bgColor) => {
    const cx = ebx + 1.5 * s;
    const cy = eby + 1.5 * s;
    const ang0 = (-28 * Math.PI) / 180;
    const ca = Math.cos(ang0);
    const sa = Math.sin(ang0);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 1.48 * s, 1.15 * s, ang0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = bgColor;
    ctx.lineWidth = Math.max(1, 0.24 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const t = -1 + 2 * (i / 16);
      const lx = t * 1.12 * s;
      const ly = 0.22 * s * Math.sin(t * Math.PI);
      const px = cx + lx * ca - ly * sa;
      const py = cy + lx * sa + ly * ca;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
};
