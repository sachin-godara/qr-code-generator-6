export type EyeFrameDrawerFn = (
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  s: number,
  eyeColor: string,
  bgColor: string,
  corner?: 'tl' | 'tr' | 'bl'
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
 * EXACT 28 SCANNABLE EYE FRAMES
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
  },

  // 38. angled_leaf
  angled_leaf: (ctx, px, py, s, eyeColor, _bgColor, corner = 'tl') => {
    const W = 7 * s;
    const k = 0.4 * s;
    const rOut = 1.45 * s;
    const t = 1.0 * s;
    const rIn = Math.max(0.25 * s, rOut - t);

    type Pt = [number, number];
    const outerQuad: Pt[] = [
      [0, 0],
      [W, k],
      [W, W],
      [k, W],
    ];

    const insetQuad = (pts: Pt[], dist: number): Pt[] => {
      const lines: { p: Pt; d: Pt }[] = [];
      for (let i = 0; i < pts.length; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % pts.length];
        const dx = p2[0] - p1[0];
        const dy = p2[1] - p1[1];
        const len = Math.hypot(dx, dy);
        const nx = -dy / len;
        const ny = dx / len;
        lines.push({
          p: [p1[0] + nx * dist, p1[1] + ny * dist],
          d: [dx, dy],
        });
      }
      const res: Pt[] = [];
      for (let i = 0; i < pts.length; i++) {
        const l1 = lines[(i - 1 + pts.length) % pts.length];
        const l2 = lines[i];
        const det = l1.d[0] * -l2.d[1] - l1.d[1] * -l2.d[0];
        const rx = l2.p[0] - l1.p[0];
        const ry = l2.p[1] - l1.p[1];
        const u = (rx * -l2.d[1] - ry * -l2.d[0]) / det;
        res.push([l1.p[0] + u * l1.d[0], l1.p[1] + u * l1.d[1]]);
      }
      return res;
    };

    const xform = (pts: Pt[]): Pt[] => {
      if (corner === 'tr') return pts.map(([x, y]) => [px + W - x, py + y]);
      if (corner === 'bl') return pts.map(([x, y]) => [px + x, py + W - y]);
      return pts.map(([x, y]) => [px + x, py + y]);
    };

    const traceRoundedQuad = (pts: Pt[], radii: number[]) => {
      const n = pts.length;
      const mid0: Pt = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2];
      ctx.moveTo(mid0[0], mid0[1]);
      for (let i = 0; i < n; i++) {
        const curr = pts[i];
        const next = pts[(i + 1) % n];
        const r = radii[i];
        if (r <= 0.01) {
          ctx.lineTo(curr[0], curr[1]);
        } else {
          ctx.arcTo(curr[0], curr[1], next[0], next[1], r);
        }
      }
      ctx.closePath();
    };

    const innerQuad = insetQuad(outerQuad, t);
    const oq = xform(outerQuad);
    const iq = xform(innerQuad);

    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    traceRoundedQuad(oq, [0, rOut, 0, rOut]);
    traceRoundedQuad(iq, [0, rIn, 0, rIn]);
    ctx.fill('evenodd');
  },

  // 39. pinched_leaf
  pinched_leaf: (ctx, px, py, s, eyeColor, _bgColor, corner = 'tl') => {
    const size = 7 * s;
    const sc = size / 70;
    const flipX = corner === 'tr';
    const flipY = corner === 'bl';

    ctx.save();
    ctx.translate(px + (flipX ? size : 0), py + (flipY ? size : 0));
    ctx.scale(flipX ? -sc : sc, flipY ? -sc : sc);

    ctx.beginPath();
    // Outer contour
    ctx.moveTo(19.5, 0);
    ctx.lineTo(49.6, 0);
    ctx.bezierCurveTo(62.1, 0, 70, 6.4, 70, 18.2);
    ctx.bezierCurveTo(70, 26.4, 64.1, 30.1, 69.7, 70);
    ctx.lineTo(20.1, 70);
    ctx.bezierCurveTo(7.9, 70, 0, 62.1, 0, 49.9);
    ctx.lineTo(0, 19.5);
    ctx.bezierCurveTo(0, 7, 7, 0, 19.5, 0);
    ctx.closePath();

    // Inner cutout
    ctx.moveTo(25.1, 10.1);
    ctx.lineTo(45.3, 10.1);
    ctx.bezierCurveTo(54.2, 10.1, 59.9, 14.8, 59.9, 23.1);
    ctx.bezierCurveTo(59.9, 29.2, 55.7, 35.3, 59.7, 59.9);
    ctx.lineTo(25.2, 59.9);
    ctx.bezierCurveTo(15.9, 59.9, 10.4, 54.3, 10.4, 45.1);
    ctx.lineTo(10.4, 24.9);
    ctx.bezierCurveTo(10.4, 15.6, 15.8, 10.1, 25.1, 10.1);
    ctx.closePath();

    ctx.fillStyle = eyeColor;
    ctx.fill('evenodd');
    ctx.restore();
  },

  // 40-50. 11 SVG Path2D Eye Frames
  ...Object.fromEntries(
    Object.entries({
      brush_seal: 'M 14 0 H 56 Q 70 0 70 14 V 54 Q 70 64 68 70 H 14 Q 0 70 0 56 V 14 Q 0 0 14 0 Z M 18 11.5 H 52 Q 62 11.5 62 20 V 53 Q 62 58.5 55 58.5 H 18 Q 8 58.5 8 50 V 20 Q 8 11.5 18 11.5 Z',
      hud_bracket: 'M 8 0 H 22 L 26 2.5 H 44 L 48 0 H 62 L 70 8 V 22 L 67.5 26 V 44 L 70 48 V 62 L 62 70 H 48 L 44 67.5 H 26 L 22 70 H 8 L 0 62 V 48 L 2.5 44 V 26 L 0 22 V 8 Z M 14 10 H 56 L 60 14 V 56 L 56 60 H 14 L 10 56 V 14 Z',
      royal_crest: 'M 0 0 H 54 L 70 16 Q 66 43 70 70 Q 43 66 16 70 L 0 54 Z M 10 10 H 49 L 60 21 Q 57 41 60 60 Q 41 57 21 60 L 10 49 Z',
      cushion_bezel: 'M 18 1.5 Q 35 -0.8 52 1.5 C 63 3 67 7 68.5 18 Q 70.8 35 68.5 52 C 67 63 63 67 52 68.5 Q 35 70.8 18 68.5 C 7 67 3 63 1.5 52 Q -0.8 35 1.5 18 C 3 7 7 3 18 1.5 Z M 19 10.5 H 51 A 8.5 8.5 0 0 1 59.5 19 V 51 A 8.5 8.5 0 0 1 51 59.5 H 19 A 8.5 8.5 0 0 1 10.5 51 V 19 A 8.5 8.5 0 0 1 19 10.5 Z',
      cyber_notch: 'M 6 0 H 46 L 52 5 H 64 L 70 11 V 64 L 64 70 H 11 L 5 64 V 52 L 0 46 V 6 Z M 12 10 H 56 L 60 14 V 56 L 56 60 H 14 L 10 56 V 12 Z',
      nouveau_frame: 'M 12 0 Q 35 3.5 58 0 A 12 12 0 0 1 70 12 Q 66.5 35 70 58 A 12 12 0 0 1 58 70 Q 35 66.5 12 70 A 12 12 0 0 1 0 58 Q 3.5 35 0 12 A 12 12 0 0 1 12 0 Z M 17 10.5 Q 35 12.5 53 10.5 A 6.5 6.5 0 0 1 59.5 17 Q 57.5 35 59.5 53 A 6.5 6.5 0 0 1 53 59.5 Q 35 57.5 17 59.5 A 6.5 6.5 0 0 1 10.5 53 Q 12.5 35 10.5 17 A 6.5 6.5 0 0 1 17 10.5 Z',
      ribbon_bezel: 'M 5 0 H 65 L 70 5 V 12 H 66.5 V 58 H 70 V 65 L 65 70 H 5 L 0 65 V 58 H 3.5 V 12 H 0 V 5 Z M 12.5 10 H 57.5 V 60 H 12.5 Z',
      kintsugi_frame: 'M 0 0 H 44 L 48 3.5 H 70 V 44 L 66.5 48 V 70 H 26 L 22 66.5 H 0 V 26 L 3.5 22 Z M 10 10 H 42 L 45 12.5 H 60 V 42 L 57.5 45 V 60 H 28 L 25 57.5 H 10 V 28 L 12.5 25 Z',
      fluted_frame: 'M 10 0 H 20 L 22 2.5 H 28 L 30 0 H 40 L 42 2.5 H 48 L 50 0 H 60 A 10 10 0 0 1 70 10 V 20 L 67.5 22 V 28 L 70 30 V 40 L 67.5 42 V 48 L 70 50 V 60 A 10 10 0 0 1 60 70 H 50 L 48 67.5 H 42 L 40 70 H 30 L 28 67.5 H 22 L 20 70 H 10 A 10 10 0 0 1 0 60 V 50 L 2.5 48 V 42 L 0 40 V 30 L 2.5 28 V 22 L 0 20 V 10 A 10 10 0 0 1 10 0 Z M 16 10 H 54 A 6 6 0 0 1 60 16 V 54 A 6 6 0 0 1 54 60 H 16 A 6 6 0 0 1 10 54 V 16 A 6 6 0 0 1 16 10 Z',
      star_bezel: 'M 0 0 Q 35 5 70 0 Q 65 35 70 70 Q 35 65 0 70 Q 5 35 0 0 Z M 25 11 H 45 A 14 14 0 0 1 59 25 V 45 A 14 14 0 0 1 45 59 H 25 A 14 14 0 0 1 11 45 V 25 A 14 14 0 0 1 25 11 Z',
      compass_drop: 'M 35 0 A 35 35 0 0 1 70 35 V 70 H 35 A 35 35 0 0 1 0 35 A 35 35 0 0 1 35 0 Z M 35 10 A 25 25 0 0 1 60 35 V 60 H 35 A 25 25 0 0 1 10 35 A 25 25 0 0 1 35 10 Z',
      dry_brush_eye: 'M 0.0 0.6 L 1.2 3.5 L 0.6 4.6 L 0.6 6.9 L 1.2 7.5 L 0.6 8.1 L 1.2 9.8 L 1.2 12.1 L 0.6 12.7 L 1.2 20.8 L 0.6 22.0 L 1.2 20.8 L 1.8 21.4 L 1.2 24.9 L 2.3 25.5 L 2.3 27.2 L 1.8 27.8 L 0.6 27.2 L 1.2 28.3 L 1.2 34.1 L 1.8 34.7 L 1.2 39.9 L 0.6 40.5 L 0.6 43.4 L 1.2 44.0 L 0.6 45.7 L 1.2 45.1 L 2.3 47.4 L 0.6 50.9 L 0.6 52.6 L 1.2 52.6 L 0.6 52.1 L 1.8 50.9 L 2.3 51.5 L 2.3 53.2 L 0.6 54.4 L 0.6 57.9 L 2.9 59.0 L 0.6 60.7 L 1.8 64.8 L 0.6 65.4 L 0.6 68.3 L 1.2 68.8 L 0.0 69.4 L 0.6 70.0 L 5.2 70.0 L 8.8 68.3 L 11.1 68.3 L 12.8 67.1 L 14.0 67.1 L 14.6 67.7 L 14.0 68.3 L 15.2 68.3 L 17.5 70.0 L 26.2 69.4 L 26.8 68.8 L 30.3 69.4 L 30.9 68.8 L 34.4 68.8 L 35.6 67.7 L 37.3 68.8 L 42.0 68.8 L 42.6 68.3 L 44.9 69.4 L 50.2 68.8 L 50.8 68.3 L 53.1 68.3 L 53.7 68.8 L 58.9 68.3 L 62.4 69.4 L 63.0 68.8 L 63.6 69.4 L 69.4 68.8 L 70.0 69.4 L 69.4 68.3 L 70.0 67.1 L 69.4 64.8 L 70.0 60.7 L 67.7 59.0 L 70.0 57.9 L 70.0 54.4 L 68.2 53.2 L 68.2 52.1 L 69.4 50.9 L 70.0 52.6 L 70.0 50.3 L 68.8 48.6 L 69.4 46.9 L 68.8 45.7 L 69.4 45.1 L 70.0 45.7 L 70.0 39.9 L 69.4 39.3 L 69.4 28.9 L 70.0 27.8 L 68.2 26.6 L 68.2 25.5 L 69.4 24.9 L 68.8 20.8 L 70.0 18.5 L 70.0 15.6 L 69.4 15.0 L 70.0 14.5 L 69.4 12.1 L 70.0 4.0 L 68.8 1.2 L 63.6 0.6 L 59.5 1.7 L 57.2 1.2 L 50.8 1.7 L 46.1 0.6 L 43.2 1.7 L 42.0 1.2 L 37.9 1.2 L 35.6 2.3 L 34.4 1.2 L 29.2 1.2 L 28.6 0.6 L 26.8 1.2 L 26.2 0.6 L 17.5 0.0 L 15.8 1.7 L 14.0 1.7 L 14.6 2.3 L 14.0 2.9 L 12.8 2.9 L 10.5 1.7 L 8.8 1.7 L 8.2 0.6 Z M 10.5 7.5 L 12.8 8.7 L 12.2 9.3 L 15.8 9.3 L 16.9 7.5 L 18.1 7.5 L 19.2 8.7 L 17.5 9.3 L 19.8 9.3 L 22.2 8.1 L 23.9 8.7 L 24.5 8.1 L 25.1 9.3 L 27.4 9.3 L 28.0 9.8 L 31.5 8.7 L 42.0 8.7 L 43.2 9.8 L 42.6 8.7 L 43.2 8.1 L 45.5 8.1 L 46.1 8.7 L 46.7 8.1 L 50.2 8.1 L 51.3 9.3 L 54.2 9.3 L 54.8 9.8 L 56.0 8.7 L 56.6 9.8 L 58.9 8.7 L 60.7 8.7 L 61.8 9.8 L 62.4 11.6 L 61.8 13.9 L 62.4 19.7 L 61.8 20.2 L 61.3 26.0 L 62.4 28.3 L 61.8 28.9 L 62.4 35.3 L 61.3 39.3 L 60.7 52.6 L 62.4 55.0 L 62.4 56.1 L 63.0 55.5 L 63.6 56.1 L 63.6 57.3 L 61.3 61.3 L 58.9 61.3 L 58.3 60.7 L 56.0 61.3 L 54.8 60.2 L 54.2 60.7 L 51.3 60.7 L 49.6 61.9 L 46.7 61.9 L 46.1 61.3 L 44.3 62.5 L 42.6 61.3 L 43.2 60.7 L 42.0 61.3 L 24.5 60.7 L 25.1 61.3 L 24.5 61.9 L 23.3 61.3 L 21.6 61.9 L 19.8 60.7 L 17.5 60.7 L 17.5 61.3 L 18.1 60.7 L 19.2 61.3 L 18.1 62.5 L 16.9 62.5 L 15.8 60.7 L 12.2 60.7 L 12.8 61.3 L 10.5 62.5 L 8.2 60.2 L 7.6 56.1 L 9.9 53.2 L 9.3 38.8 L 8.2 35.3 L 8.8 33.6 L 8.8 28.9 L 8.2 28.3 L 9.3 26.6 L 9.3 24.3 L 8.8 23.7 L 9.3 23.1 L 9.3 20.8 L 8.2 19.7 L 8.8 17.4 L 8.8 13.3 L 8.2 12.1 L 8.8 9.8 Z',
      deckle_edge: 'M 0.8 1.0 L 3.7 0.9 L 6.5 1.0 L 9.4 1.3 L 12.2 0.7 L 15.1 0.3 L 17.9 -0.2 L 20.8 0.1 L 23.6 1.0 L 26.5 0.7 L 29.3 0.9 L 32.1 1.2 L 35.0 1.1 L 37.9 1.1 L 40.7 0.5 L 43.5 0.9 L 46.4 1.6 L 49.2 1.0 L 52.1 0.7 L 54.9 0.2 L 57.8 0.2 L 60.6 0.5 L 63.5 0.2 L 66.3 0.7 L 69.0 0.8 L 68.9 3.7 L 68.9 6.5 L 69.3 9.4 L 69.0 12.2 L 68.8 15.1 L 69.4 17.9 L 69.2 20.8 L 69.1 23.6 L 69.2 26.5 L 69.5 29.3 L 70.3 32.1 L 69.7 35.0 L 69.0 37.9 L 69.0 40.7 L 68.7 43.5 L 68.8 46.4 L 68.5 49.2 L 68.8 52.1 L 69.8 54.9 L 69.4 57.8 L 69.1 60.6 L 69.1 63.5 L 69.2 66.3 L 69.2 69.4 L 66.4 69.3 L 63.5 69.4 L 60.7 69.7 L 57.8 69.1 L 55.0 68.7 L 52.1 68.2 L 49.2 68.5 L 46.4 69.4 L 43.5 69.1 L 40.7 69.3 L 37.9 69.6 L 35.0 69.5 L 32.1 69.5 L 29.3 68.9 L 26.5 69.3 L 23.6 70.0 L 20.8 69.4 L 17.9 69.1 L 15.1 68.6 L 12.2 68.6 L 9.4 68.9 L 6.5 68.6 L 3.7 69.1 L 0.6 69.2 L 0.5 66.4 L 0.5 63.5 L 0.9 60.7 L 0.6 57.8 L 0.4 55.0 L 1.0 52.1 L 0.8 49.2 L 0.7 46.4 L 0.8 43.5 L 1.1 40.7 L 1.9 37.9 L 1.3 35.0 L 0.6 32.1 L 0.6 29.3 L 0.3 26.5 L 0.4 23.6 L 0.1 20.8 L 0.4 17.9 L 1.4 15.1 L 1.0 12.2 L 0.7 9.4 L 0.7 6.5 L 0.8 3.7 Z M 10.2 10.3 L 12.7 9.7 L 15.2 9.7 L 17.6 10.1 L 20.1 10.4 L 22.6 10.3 L 25.1 10.4 L 27.6 10.5 L 30.0 10.1 L 32.5 11.1 L 35.0 10.6 L 37.5 9.8 L 40.0 9.5 L 42.4 9.8 L 44.9 9.9 L 47.4 10.1 L 49.9 10.7 L 52.4 9.9 L 54.8 10.3 L 57.3 10.6 L 59.6 10.2 L 59.7 12.7 L 59.9 15.2 L 60.1 17.6 L 60.7 20.1 L 59.6 22.6 L 59.8 25.1 L 60.1 27.6 L 60.0 30.0 L 59.5 32.5 L 59.3 35.0 L 59.3 37.5 L 59.1 40.0 L 60.3 42.4 L 60.3 44.9 L 59.9 47.4 L 59.9 49.9 L 60.2 52.4 L 60.0 54.8 L 59.9 57.3 L 59.8 59.9 L 57.3 59.3 L 54.8 59.3 L 52.4 59.7 L 49.9 60.0 L 47.4 59.9 L 44.9 60.0 L 42.4 60.1 L 40.0 59.7 L 37.5 60.7 L 35.0 60.2 L 32.5 59.4 L 30.0 59.1 L 27.6 59.4 L 25.1 59.5 L 22.6 59.7 L 20.1 60.3 L 17.6 59.5 L 15.2 59.9 L 12.7 60.2 L 10.0 59.8 L 10.1 57.3 L 10.3 54.8 L 10.5 52.4 L 11.1 49.9 L 10.0 47.4 L 10.2 44.9 L 10.5 42.4 L 10.4 40.0 L 9.9 37.5 L 9.7 35.0 L 9.7 32.5 L 9.5 30.0 L 10.7 27.6 L 10.7 25.1 L 10.3 22.6 L 10.3 20.1 L 10.6 17.6 L 10.4 15.2 L 10.3 12.7 Z',
      keystone_tilt: 'M 0 0 L 62 3 Q 70 3.5 70 11.5 L 66 63 Q 65.5 70 58.5 70 L 8 67 Q 2 66.5 1.5 60.5 Z M 10.5 10.5 L 53.5 12.8 Q 59.5 13.2 59.5 19.2 L 56.5 54 Q 56 59.5 50.5 59.5 L 15.5 57.5 Q 11 57.2 10.7 52.5 Z',
      liquid_pinch: 'M 20 0 H 50 C 63 0 70 7 70 20 C 70 31 65 44 70 70 C 44 65 31 70 20 70 C 7 70 0 63 0 50 V 20 C 0 7 7 0 20 0 Z M 24 10 H 46 C 55 10 60 15 60 24 C 60 33 56.5 43 60 60 C 43 56.5 33 60 24 60 C 15 60 10 55 10 46 V 24 C 10 15 15 10 24 10 Z',
      carved_seal: 'M 1.0 0.7 L 5.9 0.7 L 10.7 1.1 L 15.6 1.2 L 20.4 0.9 L 25.3 0.6 L 30.1 0.5 L 35.0 0.7 L 39.9 1.1 L 44.7 1.2 L 49.6 1.2 L 54.4 1.1 L 59.3 1.3 L 64.1 1.6 L 68.5 1.0 L 68.2 5.9 L 68.5 10.7 L 69.3 15.6 L 70.0 20.4 L 70.2 25.3 L 70.0 30.1 L 69.8 35.0 L 69.7 39.9 L 69.7 44.7 L 69.4 49.6 L 68.9 54.4 L 68.3 59.3 L 68.3 64.1 L 69.0 68.7 L 64.1 68.7 L 59.3 69.1 L 54.4 69.2 L 49.6 68.9 L 44.7 68.6 L 39.9 68.5 L 35.0 68.7 L 30.1 69.1 L 25.3 69.2 L 20.4 69.2 L 15.6 69.1 L 10.7 69.3 L 5.9 69.6 L 0.5 69.0 L 0.2 64.1 L 0.5 59.3 L 1.3 54.4 L 2.0 49.6 L 2.2 44.7 L 2.0 39.9 L 1.8 35.0 L 1.7 30.1 L 1.7 25.3 L 1.4 20.4 L 0.9 15.6 L 0.3 10.7 L 0.3 5.9 Z M 10.5 10.8 L 14.6 10.7 L 18.7 10.3 L 22.8 10.1 L 26.8 10.0 L 30.9 9.7 L 35.0 9.6 L 39.1 10.1 L 43.2 10.8 L 47.2 11.0 L 51.3 10.7 L 55.4 10.6 L 59.4 10.5 L 59.3 14.6 L 59.3 18.7 L 59.3 22.8 L 59.0 26.8 L 58.9 30.9 L 59.3 35.0 L 60.1 39.1 L 60.4 43.2 L 60.2 47.2 L 60.0 51.3 L 59.8 55.4 L 59.5 59.6 L 55.4 59.2 L 51.3 58.9 L 47.2 59.2 L 43.2 59.6 L 39.1 59.4 L 35.0 59.0 L 30.9 59.0 L 26.8 59.2 L 22.8 59.3 L 18.7 59.3 L 14.6 59.6 L 10.2 59.5 L 9.8 55.4 L 9.8 51.3 L 10.4 47.2 L 10.6 43.2 L 10.6 39.1 L 10.8 35.0 L 11.0 30.9 L 10.8 26.8 L 10.4 22.8 L 10.6 18.7 L 10.9 14.6 Z',
      ink_pool: 'M 7 0.5 Q 35 2.4 63 0.5 C 68.2 0.1 69.9 1.8 69.5 7 Q 67.6 35 69.5 63 C 69.9 68.2 68.2 69.9 63 69.5 Q 35 67.6 7 69.5 C 1.8 69.9 0.1 68.2 0.5 63 Q 2.4 35 0.5 7 C 0.1 1.8 1.8 0.1 7 0.5 Z M 14 10.5 Q 35 11.8 56 10.5 C 58.8 10.3 59.7 11.2 59.5 14 Q 58.2 35 59.5 56 C 59.7 58.8 58.8 59.7 56 59.5 Q 35 58.2 14 59.5 C 11.2 59.7 10.3 58.8 10.5 56 Q 11.8 35 10.5 14 C 10.3 11.2 11.2 10.3 14 10.5 Z',
      atelier_miter: 'M 2.8 0 H 70 V 70 H 0 V 2.8 L 10.5 13.3 V 59.5 H 59.5 V 10.5 H 13.3 Z',
      optical_twist: 'M 4 0 H 66 A 4 4 0 0 1 70 4 V 66 A 4 4 0 0 1 66 70 H 4 A 4 4 0 0 1 0 66 V 4 A 4 4 0 0 1 4 0 Z M 12.8 9.3 L 60.7 12.8 L 57.2 60.7 L 9.3 57.2 Z',
      drafting_cross: 'M 3 0 H 12.5 V 3 H 57.5 V 0 H 67 V 3 H 70 V 12.5 H 67 V 57.5 H 70 V 67 H 67 V 70 H 57.5 V 67 H 12.5 V 70 H 3 V 67 H 0 V 57.5 H 3 V 12.5 H 0 V 3 H 3 Z M 12.5 12.5 H 57.5 V 57.5 H 12.5 Z',
      didot_frame: 'M 0 0 H 62 A 8 8 0 0 1 70 8 V 70 H 8 A 8 8 0 0 1 0 62 Z M 7.4 12.2 H 58.6 A 4 4 0 0 1 62.6 16.2 V 57.8 H 11.4 A 4 4 0 0 1 7.4 53.8 Z',
      ceramic_tile: 'M 11 0.8 Q 35 -0.4 49 0.8 C 61 1.6 68.8 9 69.4 21 Q 70.4 35 69.2 57 C 68.8 64.8 64.5 69 57 69.4 Q 35 70.4 18 69.4 C 7 68.8 1.2 62 0.6 52 Q -0.4 35 0.6 11 C 1 4.5 4.5 1 11 0.8 Z M 18 10.6 Q 35 9.8 45 10.6 C 53.5 11.2 59.2 16.5 59.6 25 Q 60.2 35 59.5 51 C 59.2 56.5 56.2 59.4 51 59.6 Q 35 60.2 22 59.6 C 14.5 59.2 10.8 54.5 10.4 47 Q 9.8 35 10.4 18 C 10.7 13.2 13.2 10.8 18 10.6 Z',
      molten_wax: 'M 12 1 H 56 C 64.5 1 69 5.5 69 14 V 48 C 69 57 70.5 63.5 68 68 C 65 71.5 56 70.2 46 68.8 C 36 67.5 24 68.5 13 68.5 C 5 68.5 1 64 1 56 V 12 C 1 5.5 5.5 1 12 1 Z M 17 10.5 H 52 C 56.8 10.5 59.5 13.2 59.5 18 V 48 C 59.5 54 58.2 58.5 52 58.5 C 44 58.5 34 57.6 18 58.2 C 13.2 58.4 10.5 55.5 10.5 51 V 17 C 10.5 13.2 13.2 10.5 17 10.5 Z',
      speed_shear: 'M 8 0 H 56 C 65 0 70 5.5 68.8 14.5 L 62 70 H 14 C 5 70 0 64.5 1.2 55.5 Z M 16.5 10 H 50.5 C 56.5 10 59.5 13.5 58.7 19.5 L 53.5 60 H 19.5 C 13.5 60 10.5 56.5 11.3 50.5 Z',
      stealth_delta: 'M 0 0 L 54 4 L 70 20 V 70 H 20 L 4 54 Z M 10.5 10.5 L 49.5 13.5 L 59.8 23.8 V 59.8 H 23.8 L 13.5 49.5 Z',
      slash_leaf: 'M 0 0 L 70 5 V 48 A 22 22 0 0 1 48 70 H 24 A 22 22 0 0 1 2 48 Z M 10.2 10.6 L 59.8 14.2 V 46 A 14 14 0 0 1 45.8 60 H 26 A 14 14 0 0 1 12 46 Z',
      sweep_hook: 'M 0 0 L 54 4.5 Q 70 5.8 70 22 V 70 H 19 C 7 70 2.5 58 1.2 38 Z M 10.5 10.5 L 48.5 13.8 Q 59.8 14.8 59.8 26 V 59.8 H 23.5 C 15.2 59.8 12.2 51.5 11.2 37 Z',
      diamond_kite: 'M 0 0 L 51 2.2 C 63 2.8 68 8 67.5 20 L 65.5 57 Q 65 66 57 65.5 L 20 67.5 C 8 68 2.8 63 2.2 51 Z M 10.5 10.5 L 46.5 12 C 54.8 12.4 58 16 57.6 24 L 56.2 51.5 Q 55.8 56.2 51.5 55.8 L 24 57.6 C 16 58 12.4 54.8 12 46.5 Z',
      crescent_shield: 'M 18 0 H 52 C 64 0 70 7 69 19 L 64.5 70 H 16 C 5.5 70 0 64.5 0 54 V 18 C 0 7 7 0 18 0 Z M 21 10 H 49 C 56.5 10 59.8 14 59.2 21.5 L 55.5 60 H 19 C 13 60 10 57 10 51 V 21 C 10 14 14 10 21 10 Z',
      diagonal_blade: 'M 0 0 L 49 3.8 Q 66.2 5 67.2 21.3 L 70 70 L 21.3 67.2 Q 5 66.2 3.8 49 Z M 10.5 10.5 L 44.5 13.2 Q 56.8 14 57.5 25.8 L 59.5 59.5 L 25.8 57.5 Q 14 56.8 13.2 44.5 Z',
      aero_wedge: 'M 0 0 Q 32 0.4 55 4.2 C 65 5.8 70 11 70 21 V 70 H 21 C 11 70 5.8 65 4.2 55 Q 0.4 32 0 0 Z M 10.2 10.2 Q 34 10.6 49 13.2 C 56 14.5 59.8 18.2 59.8 25 V 59.8 H 25 C 18.2 59.8 14.5 56 13.2 49 Q 10.6 34 10.2 10.2 Z',
      tapered_shield: 'M 10 0 H 60 Q 70 0 69.2 10 L 65.8 59 Q 65 70 54 70 H 16 Q 5 70 4.2 59 L 0.8 10 Q 0 0 10 0 Z M 16 10 H 54 Q 60 10 59.5 16 L 56.8 53 Q 56.2 60 49.5 60 H 20.5 Q 13.8 60 13.2 53 L 10.5 16 Q 10 10 16 10 Z',
      asym_wing: 'M 0 0 L 44 2.8 C 60 3.8 70 14 70 30 V 70 H 11 Q 5.5 70 5 64.5 Z M 10.2 10.2 L 42 12.2 C 53 12.9 59.8 19.8 59.8 31 V 59.8 H 18 Q 14.2 59.8 13.8 56 Z',
      curved_talon: 'M 0 0 Q 28 5.2 56 5.2 C 65 5.2 70 10.2 70 19.5 V 70 H 19.5 C 10.2 70 5.2 65 5.2 56 Q 5.2 28 0 0 Z M 10.8 10.8 Q 31 14.6 50.5 14.6 C 56.5 14.6 59.8 18 59.8 24 V 59.8 H 24 C 18 59.8 14.6 56.5 14.6 50.5 Q 14.6 31 10.8 10.8 Z',
      reverse_flare: 'M 22 2.5 L 55 0.6 C 63 0.2 67 4.2 67.5 12 L 70 70 L 12 67.5 C 4.2 67 0.2 63 0.6 55 L 2.5 22 C 3.2 10 10 3.2 22 2.5 Z M 25 12.2 L 50.5 10.8 C 55.8 10.5 58 13 58.3 18 L 60 60 L 18 58.3 C 13 58 10.5 55.8 10.8 50.5 L 12.2 25 C 12.8 17 17 12.8 25 12.2 Z',
    }).map(([key, d]) => [
      key,
      (ctx: CanvasRenderingContext2D, px: number, py: number, s: number, eyeColor: string, _bgColor: string, corner = 'tl') => {
        const size = 7 * s;
        const sc = size / 70;
        const flipX = corner === 'tr';
        const flipY = corner === 'bl';
        ctx.save();
        ctx.translate(px + (flipX ? size : 0), py + (flipY ? size : 0));
        ctx.scale(flipX ? -sc : sc, flipY ? -sc : sc);
        ctx.fillStyle = eyeColor;
        if (typeof Path2D !== 'undefined') {
          ctx.fill(new Path2D(d), 'evenodd');
        }
        ctx.restore();
      }
    ])
  )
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

  single_round: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ebx, eby);
    ctx.lineTo(ebx + 30 * u, eby);
    ctx.lineTo(ebx + 30 * u, eby + 30 * u);
    ctx.lineTo(ebx + 10 * u, eby + 30 * u);
    ctx.arcTo(ebx, eby + 30 * u, ebx, eby + 20 * u, 10 * u);
    ctx.closePath();
    ctx.fill();
  },

  dots_3x3: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    for (const cyu of [5, 15, 25]) {
      for (const cxu of [5, 15, 25]) {
        ctx.beginPath();
        ctx.arc(ebx + cxu * u, eby + cyu * u, 4.65 * u, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  scooped_ticket: (ctx, ebx, eby, s, color, bgColor) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 30 * u, 30 * u, 7 * u);
    ctx.fill();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(ebx + 30 * u, eby, 7.5 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ebx, eby + 30 * u, 7.5 * u, 0, Math.PI * 2);
    ctx.fill();
  },

  postage_stamp: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    const steps = 8, mn = 1.2, mx = 28.8, depth = 1.3;
    const step = (mx - mn) / steps;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < steps; i++) {
      const x1 = mn + i * step, xm = x1 + step / 2;
      if (i === 0) ctx.moveTo(ebx + x1 * u, eby + mn * u);
      else ctx.lineTo(ebx + x1 * u, eby + mn * u);
      ctx.lineTo(ebx + xm * u, eby + (mn - depth) * u);
    }
    ctx.lineTo(ebx + mx * u, eby + mn * u);
    for (let i = 0; i < steps; i++) {
      const y1 = mn + i * step, ym = y1 + step / 2;
      ctx.lineTo(ebx + (mx + depth) * u, eby + ym * u);
      ctx.lineTo(ebx + mx * u, eby + (y1 + step) * u);
    }
    for (let i = 0; i < steps; i++) {
      const x1 = mx - i * step, xm = x1 - step / 2;
      ctx.lineTo(ebx + xm * u, eby + (mx + depth) * u);
      ctx.lineTo(ebx + (x1 - step) * u, eby + mx * u);
    }
    for (let i = 0; i < steps; i++) {
      const y1 = mx - i * step, ym = y1 - step / 2;
      ctx.lineTo(ebx + (mn - depth) * u, eby + ym * u);
      ctx.lineTo(ebx + mn * u, eby + (y1 - step) * u);
    }
    ctx.closePath();
    ctx.fill();
  },

  brush_ink: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    const pts: [number, number][] = [
      [0.5, 1.2], [5, 0], [9, 1.6], [14, 0.2], [19, 1.5], [24, 0], [29.4, 1],
      [28.6, 6], [30, 11], [28.5, 16], [29.8, 22], [28.8, 29.4],
      [24, 28.6], [19, 30], [13, 28.5], [7, 29.8], [0.6, 29],
      [1.4, 23], [0, 18], [1.5, 12], [0.2, 6],
    ];
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(ebx + x * u, eby + y * u) : ctx.lineTo(ebx + x * u, eby + y * u));
    ctx.closePath();
    ctx.fill();
  },

  cloud_scallop: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.fillRect(ebx + 5.6 * u, eby + 5.6 * u, 18.8 * u, 18.8 * u);
    for (const cyu of [5.6, 15, 24.4]) {
      for (const cxu of [5.6, 15, 24.4]) {
        ctx.beginPath();
        ctx.arc(ebx + cxu * u, eby + cyu * u, 5.5 * u, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  organic_fluid: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    const pts: [number, number][] = [
      [9, 1], [16, 0.2], [22, 0.5], [26, 2], [28.8, 4.5], [29.8, 10],
      [30, 16], [29.5, 22], [27.5, 27], [23, 29.3], [20, 29.5],
      [1.5, 29.5], [0.6, 28.8], [1.0, 27], [2.2, 21], [2.0, 15],
      [0.8, 9], [0.5, 5.2], [3.5, 2.2],
    ];
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(ebx + x * u, eby + y * u) : ctx.lineTo(ebx + x * u, eby + y * u));
    ctx.closePath();
    ctx.fill();
  },

  perspective_skew: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    const pts: [number, number][] = [
      [0, 0], [24, 2], [27.5, 2.8], [29.5, 5.2], [30, 9],
      [30, 30], [8, 30], [4.2, 29.4], [2.2, 27.2], [1.6, 23.5],
    ];
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(ebx + x * u, eby + y * u) : ctx.lineTo(ebx + x * u, eby + y * u));
    ctx.closePath();
    ctx.fill();
  },

  diagonal_cut: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    const pts: [number, number][] = [[0, 0], [14, 0], [30, 16], [30, 30], [16, 30], [0, 14]];
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(ebx + x * u, eby + y * u) : ctx.lineTo(ebx + x * u, eby + y * u));
    ctx.closePath();
    ctx.fill();
  },

  concave_star: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ebx, eby);
    ctx.quadraticCurveTo(ebx + 15 * u, eby + 4.2 * u, ebx + 30 * u, eby);
    ctx.quadraticCurveTo(ebx + 25.8 * u, eby + 15 * u, ebx + 30 * u, eby + 30 * u);
    ctx.quadraticCurveTo(ebx + 15 * u, eby + 25.8 * u, ebx, eby + 30 * u);
    ctx.quadraticCurveTo(ebx + 4.2 * u, eby + 15 * u, ebx, eby);
    ctx.closePath();
    ctx.fill();
  },

  mosaic_tiles: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.fillRect(ebx + 7 * u, eby + 7 * u, 16 * u, 16 * u);
    const tiles: [number, number, number][] = [
      [1.2, 1.2, -11], [10.8, 0.8, 8], [20.4, 1.4, -7],
      [0.8, 10.8, 10], [10.4, 10.4, 0], [20.2, 10.6, -12],
      [1.4, 20.2, -8], [10.6, 20.6, 7], [20.0, 20.0, 14],
    ];
    for (const [tx, ty, deg] of tiles) {
      ctx.save();
      ctx.translate(ebx + (tx + 4.3) * u, eby + (ty + 4.3) * u);
      ctx.rotate((deg * Math.PI) / 180);
      ctx.fillRect(-4.3 * u, -4.3 * u, 8.6 * u, 8.6 * u);
      ctx.restore();
    }
  },

  emerald_cut: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    const pts: [number, number][] = [[7, 0], [23, 0], [30, 7], [30, 23], [23, 30], [7, 30], [0, 23], [0, 7]];
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(ebx + x * u, eby + y * u) : ctx.lineTo(ebx + x * u, eby + y * u));
    ctx.closePath();
    ctx.fill();
  },

  quatrefoil: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    for (const [cxu, cyu] of [[15, 9.2], [20.8, 15], [15, 20.8], [9.2, 15]]) {
      ctx.beginPath();
      ctx.arc(ebx + cxu * u, eby + cyu * u, 9.2 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  art_deco_step: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    const pts: [number, number][] = [
      [5, 0], [25, 0], [25, 5], [30, 5], [30, 25], [25, 25],
      [25, 30], [5, 30], [5, 25], [0, 25], [0, 5], [5, 5],
    ];
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(ebx + x * u, eby + y * u) : ctx.lineTo(ebx + x * u, eby + y * u));
    ctx.closePath();
    ctx.fill();
  },

  wax_seal: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    const cx = ebx + 15 * u, cy = eby + 15 * u;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, 12.2 * u, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 12; i++) {
      const rad = (i * 30 * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx + 11.4 * u * Math.cos(rad), cy + 11.4 * u * Math.sin(rad), 3.5 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  microchip_cut: (ctx, ebx, eby, s, color, bgColor) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 30 * u, 30 * u, 4 * u);
    ctx.fill();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.moveTo(ebx + 19 * u, eby);
    ctx.lineTo(ebx + 30 * u, eby);
    ctx.lineTo(ebx + 30 * u, eby + 11 * u);
    ctx.closePath();
    ctx.fill();
  },

  crest_shield: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ebx + 4 * u, eby);
    ctx.lineTo(ebx + 26 * u, eby);
    ctx.quadraticCurveTo(ebx + 30 * u, eby, ebx + 30 * u, eby + 4 * u);
    ctx.lineTo(ebx + 30 * u, eby + 17 * u);
    ctx.quadraticCurveTo(ebx + 30 * u, eby + 26.5 * u, ebx + 15 * u, eby + 30 * u);
    ctx.quadraticCurveTo(ebx, eby + 26.5 * u, ebx, eby + 17 * u);
    ctx.lineTo(ebx, eby + 4 * u);
    ctx.quadraticCurveTo(ebx, eby, ebx + 4 * u, eby);
    ctx.closePath();
    ctx.fill();
  },

  swiss_plus: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx + 8 * u, eby, 14 * u, 30 * u, 4 * u);
    ctx.roundRect(ebx, eby + 8 * u, 30 * u, 14 * u, 4 * u);
    ctx.fill();
  },

  precision_hex: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    const pts: [number, number][] = [[7.5, 1], [22.5, 1], [30, 15], [22.5, 29], [7.5, 29], [0, 15]];
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(ebx + x * u, eby + y * u) : ctx.lineTo(ebx + x * u, eby + y * u));
    ctx.closePath();
    ctx.fill();
  },

  star_8: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx + 4.4 * u, eby + 4.4 * u, 21.2 * u, 21.2 * u, 1.5 * u);
    ctx.fill();
    ctx.save();
    ctx.translate(ebx + 15 * u, eby + 15 * u);
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.roundRect(-10.6 * u, -10.6 * u, 21.2 * u, 21.2 * u, 1.5 * u);
    ctx.fill();
    ctx.restore();
  },

  arch_dome: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ebx + 15 * u, eby + 15 * u, 15 * u, Math.PI, 0, false);
    ctx.lineTo(ebx + 30 * u, eby + 27 * u);
    ctx.arcTo(ebx + 30 * u, eby + 30 * u, ebx + 27 * u, eby + 30 * u, 3 * u);
    ctx.lineTo(ebx + 3 * u, eby + 30 * u);
    ctx.arcTo(ebx, eby + 30 * u, ebx, eby + 27 * u, 3 * u);
    ctx.closePath();
    ctx.fill();
  },

  super_squircle: (ctx, ebx, eby, s, color) => {
    const u = s / 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(ebx, eby, 30 * u, 30 * u, 10.5 * u);
    ctx.fill();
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
