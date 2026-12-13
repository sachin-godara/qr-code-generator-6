export interface ModuleNeighbors {
  n: boolean;
  s: boolean;
  e: boolean;
  w: boolean;
  nw: boolean;
  ne: boolean;
  sw: boolean;
  se: boolean;
}

export type DotDrawerFn = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  neighbors: ModuleNeighbors
) => void;

/**
 * OFFICIAL DOT STYLES
 * Ordered 1:1 with frontend/src/data/options.ts DOT_STYLES
 */
export const DOT_DRAWER_REGISTRY: Record<string, DotDrawerFn> = {
  // 1. square
  square: (ctx, x, y, size) => {
    ctx.fillRect(x, y, size, size);
  },

  // 2. circle
  circle: (ctx, x, y, size) => {
    const r = size / 2;
    ctx.beginPath();
    ctx.arc(x + r, y + r, r, 0, Math.PI * 2);
    ctx.fill();
  },

  // 3. rounded
  rounded: (ctx, x, y, size, n) => {
    const r = size / 2;
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, [
      !n.w && !n.n ? r : 0,
      !n.n && !n.e ? r : 0,
      !n.e && !n.s ? r : 0,
      !n.s && !n.w ? r : 0
    ]);
    ctx.fill();
  },

  // 4. diamond
  diamond: (ctx, x, y, size) => {
    const half = size / 2;
    ctx.beginPath();
    ctx.moveTo(x + half, y);
    ctx.lineTo(x + size, y + half);
    ctx.lineTo(x + half, y + size);
    ctx.lineTo(x, y + half);
    ctx.closePath();
    ctx.fill();
  },

  // 5. hexagon
  hexagon: (ctx, x, y, size) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const r = size / 2;
    const h = (r * Math.sqrt(3)) / 2;
    ctx.beginPath();
    ctx.moveTo(cx - r / 2, cy - h);
    ctx.lineTo(cx + r / 2, cy - h);
    ctx.lineTo(x + size, cy);
    ctx.lineTo(cx + r / 2, cy + h);
    ctx.lineTo(cx - r / 2, cy + h);
    ctx.lineTo(x, cy);
    ctx.closePath();
    ctx.fill();
  },

  // 6. octagon
  octagon: (ctx, x, y, size) => {
    const d = size / 4;
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + size - d, y);
    ctx.lineTo(x + size, y + d);
    ctx.lineTo(x + size, y + size - d);
    ctx.lineTo(x + size - d, y + size);
    ctx.lineTo(x + d, y + size);
    ctx.lineTo(x, y + size - d);
    ctx.lineTo(x, y + d);
    ctx.closePath();
    ctx.fill();
  },

  // 7. gapped
  gapped: (ctx, x, y, size) => {
    const pad = size * 0.1;
    ctx.fillRect(x + pad, y + pad, size - pad * 2, size - pad * 2);
  },

  // 8. star
  star: (ctx, x, y, size) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const r = size / 2;
    const rInner = size / 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + rInner, cy - rInner);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx + rInner, cy + rInner);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - rInner, cy + rInner);
    ctx.lineTo(cx - r, cy);
    ctx.lineTo(cx - rInner, cy - rInner);
    ctx.closePath();
    ctx.fill();
  },

  // 9. heart
  heart: (ctx, x, y, size) => {
    const hr = size / 4;
    const cx = x + size / 2;
    const topY = y + size / 8;
    ctx.beginPath();
    ctx.arc(cx - hr, topY + hr, hr, 0, Math.PI * 2);
    ctx.arc(cx + hr, topY + hr, hr, 0, Math.PI * 2);
    ctx.moveTo(x, topY + hr);
    ctx.lineTo(x + size, topY + hr);
    ctx.lineTo(cx, y + size - size / 8);
    ctx.closePath();
    ctx.fill();
  },

  // 10. vertical_bars
  vertical_bars: (ctx, x, y, size, n) => {
    const delta = size * 0.1;
    const w = size * 0.8;
    const r = w / 2;
    ctx.beginPath();
    ctx.roundRect(x + delta, y, w, size, [
      !n.n ? r : 0,
      !n.n ? r : 0,
      !n.s ? r : 0,
      !n.s ? r : 0
    ]);
    ctx.fill();
  },

  // 11. horizontal_bars
  horizontal_bars: (ctx, x, y, size, n) => {
    const delta = size * 0.1;
    const h = size * 0.8;
    const r = h / 2;
    ctx.beginPath();
    ctx.roundRect(x, y + delta, size, h, [
      !n.w ? r : 0,
      !n.e ? r : 0,
      !n.e ? r : 0,
      !n.w ? r : 0
    ]);
    ctx.fill();
  },

  // 12. clover
  clover: (ctx, x, y, size) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const cr = size / 6;

    ctx.beginPath();
    ctx.arc(cx, cy - 0.22 * size, cr, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy + 0.22 * size, cr, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx - 0.22 * size, cy, cr, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx + 0.22 * size, cy, cr, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillRect(cx - 0.15 * size, cy - 0.15 * size, 0.3 * size, 0.3 * size);
  },

  // 13. rounded_plus
  rounded_plus: (ctx, x, y, size) => {
    const w = size / 3;
    const r = w / 2;
    const offset = (size - w) / 2;
    ctx.beginPath();
    ctx.roundRect(x + offset, y, w, size, r);
    ctx.roundRect(x, y + offset, size, w, r);
    ctx.fill();
  },

  // 14. sheared
  sheared: (ctx, x, y, size) => {
    const offset = size / 5;
    ctx.beginPath();
    ctx.moveTo(x + offset, y);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size - offset, y + size);
    ctx.lineTo(x, y + size);
    ctx.closePath();
    ctx.fill();
  },

  // 15. bevel
  bevel: (ctx, x, y, size, n) => {
    const half = size / 2;
    // NW
    if (!n.w && !n.n) {
      ctx.beginPath();
      ctx.moveTo(x + half, y);
      ctx.lineTo(x + half, y + half);
      ctx.lineTo(x, y + half);
      ctx.closePath();
      ctx.fill();
    } else ctx.fillRect(x, y, half, half);

    // NE
    if (!n.n && !n.e) {
      ctx.beginPath();
      ctx.moveTo(x + half, y);
      ctx.lineTo(x + size, y + half);
      ctx.lineTo(x + half, y + half);
      ctx.closePath();
      ctx.fill();
    } else ctx.fillRect(x + half, y, half, half);

    // SE
    if (!n.e && !n.s) {
      ctx.beginPath();
      ctx.moveTo(x + half, y + half);
      ctx.lineTo(x + size, y + half);
      ctx.lineTo(x + half, y + size);
      ctx.closePath();
      ctx.fill();
    } else ctx.fillRect(x + half, y + half, half, half);

    // SW
    if (!n.s && !n.w) {
      ctx.beginPath();
      ctx.moveTo(x, y + half);
      ctx.lineTo(x + half, y + half);
      ctx.lineTo(x + half, y + size);
      ctx.closePath();
      ctx.fill();
    } else ctx.fillRect(x, y + half, half, half);
  },

  // 16. stepped
  stepped: (ctx, x, y, size, n) => {
    const cw = size / 2;
    const step = cw * 0.5;
    // NW
    if (!n.w && !n.n) {
      ctx.beginPath();
      ctx.moveTo(x + step, y);
      ctx.lineTo(x + cw, y);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x, y + cw);
      ctx.lineTo(x, y + step);
      ctx.lineTo(x + step, y + step);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y, cw, cw);
    }
    // NE
    if (!n.n && !n.e) {
      ctx.beginPath();
      ctx.moveTo(x + cw, y);
      ctx.lineTo(x + size - step, y);
      ctx.lineTo(x + size - step, y + step);
      ctx.lineTo(x + size, y + step);
      ctx.lineTo(x + size, y + cw);
      ctx.lineTo(x + cw, y + cw);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y, cw, cw);
    }
    // SE
    if (!n.e && !n.s) {
      ctx.beginPath();
      ctx.moveTo(x + cw, y + cw);
      ctx.lineTo(x + size, y + cw);
      ctx.lineTo(x + size, y + size - step);
      ctx.lineTo(x + size - step, y + size - step);
      ctx.lineTo(x + size - step, y + size);
      ctx.lineTo(x + cw, y + size);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y + cw, cw, cw);
    }
    // SW
    if (!n.s && !n.w) {
      ctx.beginPath();
      ctx.moveTo(x, y + cw);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x + cw, y + size);
      ctx.lineTo(x + step, y + size);
      ctx.lineTo(x + step, y + size - step);
      ctx.lineTo(x, y + size - step);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y + cw, cw, cw);
    }
  },

  // 18. squircle
  squircle: (ctx, x, y, size) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const rx = (size - 2) / 2;
    const ry = (size - 2) / 2;
    const n = 3.0;
    ctx.beginPath();
    for (let i = 0; i < 72; i++) {
      const theta = (i * 2 * Math.PI) / 72;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const px = cx + rx * Math.pow(Math.abs(cosT), 2 / n) * (cosT >= 0 ? 1 : -1);
      const py = cy + ry * Math.pow(Math.abs(sinT), 2 / n) * (sinT >= 0 ? 1 : -1);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  },

  // 23. gear_dot
  gear_dot: (ctx, x, y, size) => {
    const cx = x + size * 0.5;
    const cy = y + size * 0.5;
    const rBase = size * 0.41;
    const rOuter = size * 0.49;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < 8; i++) {
      const ang = i * (Math.PI / 4);
      const pts: [number, number][] = [
        [rBase, -0.21],
        [rOuter, -0.14],
        [rOuter, 0.14],
        [rBase, 0.21],
      ];
      for (const [dr, da] of pts) {
        const px = cx + dr * Math.cos(ang + da);
        const py = cy + dr * Math.sin(ang + da);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
    }
    ctx.closePath();
    ctx.fill();
  },

  // 24. hourglass
  hourglass: (ctx, x, y, size) => {
    ctx.beginPath();
    ctx.moveTo(x + size * 0.06, y + size * 0.04);
    ctx.lineTo(x + size * 0.94, y + size * 0.04);
    ctx.lineTo(x + size * 0.64, y + size * 0.50);
    ctx.lineTo(x + size * 0.94, y + size * 0.96);
    ctx.lineTo(x + size * 0.06, y + size * 0.96);
    ctx.lineTo(x + size * 0.36, y + size * 0.50);
    ctx.closePath();
    ctx.fill();
  },

  // 25. leaf_droplet
  leaf_droplet: (ctx, x, y, size) => {
    const cx = x + size * 0.54;
    const cy = y + size * 0.54;
    const r = size * 0.44;
    const tx = x + size * 0.04;
    const ty = y + size * 0.04;
    const dx = tx - cx;
    const dy = ty - cy;
    const dist = Math.hypot(dx, dy);
    const baseAng = Math.atan2(dy, dx);
    const alpha = Math.acos(r / dist);

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(cx + r * Math.cos(baseAng + alpha), cy + r * Math.sin(baseAng + alpha));
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + r * Math.cos(baseAng - alpha), cy + r * Math.sin(baseAng - alpha));
    ctx.closePath();
    ctx.fill();
  },

  // 26. pillow
  pillow: (ctx, x, y, size) => {
    const edges: [[number, number], [number, number], [number, number]][] = [
      [[0.11, 0.11], [0.50, -0.09], [0.89, 0.11]],
      [[0.89, 0.11], [1.09, 0.50], [0.89, 0.89]],
      [[0.89, 0.89], [0.50, 1.09], [0.11, 0.89]],
      [[0.11, 0.89], [-0.09, 0.50], [0.11, 0.11]],
    ];
    const steps = 16;
    ctx.beginPath();
    let started = false;
    for (const [p0, p1, p2] of edges) {
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const omt = 1 - t;
        const px = x + size * (omt * omt * p0[0] + 2 * omt * t * p1[0] + t * t * p2[0]);
        const py = y + size * (omt * omt * p0[1] + 2 * omt * t * p1[1] + t * t * p2[1]);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
    }
    ctx.closePath();
    ctx.fill();
  },

  // 27. quad_dots
  quad_dots: (ctx, x, y, size) => {
    const r = size * 0.23;
    const c1 = size * 0.28;
    const c2 = size * 0.72;

    ctx.beginPath();
    ctx.arc(x + c1, y + c1, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + c2, y + c1, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + c1, y + c2, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + c2, y + c2, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + size * 0.5, y + size * 0.5, size * 0.14, 0, Math.PI * 2);
    ctx.fill();
  },

  // 28. sparkle
  sparkle: (ctx, x, y, size) => {
    const r = size * 0.47;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + size - r, y);
    ctx.arc(x + size, y, r, Math.PI, Math.PI / 2, true);
    ctx.lineTo(x + size, y + size - r);
    ctx.arc(x + size, y + size, r, -Math.PI / 2, Math.PI, true);
    ctx.lineTo(x + r, y + size);
    ctx.arc(x, y + size, r, 0, -Math.PI / 2, true);
    ctx.lineTo(x, y + r);
    ctx.arc(x, y, r, Math.PI / 2, 0, true);
    ctx.closePath();
    ctx.fill();
  },

  // 29. medical_cross
  medical_cross: (ctx, x, y, size) => {
    const th = size * 0.4;
    const m = size * 0.15;
    const mid = size / 2;
    ctx.fillRect(x + m, y + mid - th / 2, size - m * 2, th);
    ctx.fillRect(x + mid - th / 2, y + m, th, size - m * 2);
  },

  // 31. network_nodes
  network_nodes: (ctx, x, y, size, n) => {
    const mid = size / 2;
    const nodeR = size * 0.39;
    const armHalf = size * 0.14;
    const armW = armHalf * 2;
    if (n.n) ctx.fillRect(x + mid - armHalf, y, armW, mid);
    if (n.s) ctx.fillRect(x + mid - armHalf, y + mid, armW, mid);
    if (n.e) ctx.fillRect(x + mid, y + mid - armHalf, mid, armW);
    if (n.w) ctx.fillRect(x, y + mid - armHalf, mid, armW);
    ctx.beginPath();
    ctx.arc(x + mid, y + mid, nodeR, 0, Math.PI * 2);
    ctx.fill();
  },

  // 32. crossstitch
  crossstitch: (ctx, x, y, size) => {
    const len = size * 0.98;
    const th = size * 0.28;
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-len / 2, -th / 2, len, th);
    ctx.fillRect(-th / 2, -len / 2, th, len);
    ctx.restore();
  },

  // 33. pixel_art
  pixel_art: (ctx, x, y, size) => {
    const m = size * 0.06;
    const w = size - m * 2;
    const g1 = size * 0.20;
    const gs = size * 0.18;
    ctx.beginPath();
    ctx.rect(x + m, y + m, w, w);
    ctx.rect(x + g1 + gs, y + g1, -gs, gs);
    ctx.fill();
  },

  // 34. diagonal_stripe
  diagonal_stripe: (ctx, x, y, size) => {
    const t = size * 0.30;
    ctx.beginPath();
    ctx.moveTo(x, y + size - t);
    ctx.lineTo(x + size - t, y);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size, y + t);
    ctx.lineTo(x + t, y + size);
    ctx.lineTo(x, y + size);
    ctx.closePath();
    ctx.fill();
  },

  // 35. horizontal_slash
  horizontal_slash: (ctx, x, y, size) => {
    const h = size / 3;
    ctx.fillRect(x, y + (size - h) / 2, size, h);
  },

  // 36. vertical_slash
  vertical_slash: (ctx, x, y, size) => {
    const w = size / 3;
    ctx.fillRect(x + (size - w) / 2, y, w, size);
  },

  // 37. triangle_mosaic
  triangle_mosaic: (ctx, x, y, size) => {
    const col = Math.round(x / size);
    const row = Math.round(y / size);
    const p = size * 0.04;
    ctx.beginPath();
    if ((row + col) % 2 === 0) {
      ctx.moveTo(x + size / 2, y + p);
      ctx.lineTo(x + size - p, y + size - p);
      ctx.lineTo(x + p, y + size - p);
    } else {
      ctx.moveTo(x + p, y + p);
      ctx.lineTo(x + size - p, y + p);
      ctx.lineTo(x + size / 2, y + size - p);
    }
    ctx.closePath();
    ctx.fill();
  },

  // 38. swallowtail
  swallowtail: (ctx, x, y, size, n) => {
    const cw = size / 2;
    const fw2 = cw * 0.7;
    const fw4 = cw * 0.5;
    // NW
    if (!n.w && !n.n) {
      ctx.beginPath();
      ctx.moveTo(x + fw2, y);
      ctx.lineTo(x + cw, y);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x, y + cw);
      ctx.lineTo(x, y + fw2);
      ctx.lineTo(x + fw4, y + fw4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y, cw, cw);
    }
    // NE
    if (!n.n && !n.e) {
      ctx.beginPath();
      ctx.moveTo(x + cw, y);
      ctx.lineTo(x + size - fw2, y);
      ctx.lineTo(x + size - fw4, y + fw4);
      ctx.lineTo(x + size, y + fw2);
      ctx.lineTo(x + size, y + cw);
      ctx.lineTo(x + cw, y + cw);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y, cw, cw);
    }
    // SE
    if (!n.e && !n.s) {
      ctx.beginPath();
      ctx.moveTo(x + cw, y + cw);
      ctx.lineTo(x + size, y + cw);
      ctx.lineTo(x + size, y + size - fw2);
      ctx.lineTo(x + size - fw4, y + size - fw4);
      ctx.lineTo(x + size - fw2, y + size);
      ctx.lineTo(x + cw, y + size);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y + cw, cw, cw);
    }
    // SW
    if (!n.s && !n.w) {
      ctx.beginPath();
      ctx.moveTo(x, y + cw);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x + cw, y + size);
      ctx.lineTo(x + fw2, y + size);
      ctx.lineTo(x + fw4, y + size - fw4);
      ctx.lineTo(x, y + size - fw2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y + cw, cw, cw);
    }
  },

  // 39. shield_connect
  shield_connect: (ctx, x, y, size, n) => {
    const cw = size / 2;
    // NW - rounded
    if (!n.w && !n.n) {
      ctx.beginPath();
      ctx.moveTo(x + cw, y);
      ctx.arc(x + cw, y + cw, cw, -Math.PI / 2, Math.PI, true);
      ctx.lineTo(x + cw, y + cw);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y, cw, cw);
    }
    // NE - rounded
    if (!n.n && !n.e) {
      ctx.beginPath();
      ctx.moveTo(x + cw, y + cw);
      ctx.arc(x + cw, y + cw, cw, -Math.PI / 2, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y, cw, cw);
    }
    // SE - beveled
    if (!n.e && !n.s) {
      ctx.beginPath();
      ctx.moveTo(x + size, y + cw);
      ctx.lineTo(x + cw, y + size);
      ctx.lineTo(x + cw, y + cw);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y + cw, cw, cw);
    }
    // SW - beveled
    if (!n.s && !n.w) {
      ctx.beginPath();
      ctx.moveTo(x, y + cw);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x + cw, y + size);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y + cw, cw, cw);
    }
  },

  // 40. leaf_connect
  leaf_connect: (ctx, x, y, size, n) => {
    const cw = size / 2;
    const sclR = cw * 0.9;
    // NW - rounded
    if (!n.w && !n.n) {
      ctx.beginPath();
      ctx.moveTo(x + cw, y);
      ctx.arc(x + cw, y + cw, cw, -Math.PI / 2, Math.PI, true);
      ctx.lineTo(x + cw, y + cw);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y, cw, cw);
    }
    // NE - scalloped
    if (!n.n && !n.e) {
      ctx.beginPath();
      ctx.arc(x + size, y, sclR, Math.PI, Math.PI / 2, true);
      ctx.lineTo(x + size, y + cw);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x + cw, y);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y, cw, cw);
    }
    // SE - rounded
    if (!n.e && !n.s) {
      ctx.beginPath();
      ctx.moveTo(x + cw, y + cw);
      ctx.arc(x + cw, y + cw, cw, 0, Math.PI / 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y + cw, cw, cw);
    }
    // SW - scalloped
    if (!n.s && !n.w) {
      ctx.beginPath();
      ctx.arc(x, y + size, sclR, 0, -Math.PI / 2, true);
      ctx.lineTo(x, y + cw);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x + cw, y + size);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y + cw, cw, cw);
    }
  },

  // 41. circuit_bridge
  circuit_bridge: (ctx, x, y, size, n) => {
    const cMin = size * 0.2;
    const cMax = size * 0.8;
    ctx.fillRect(x + cMin, y + cMin, cMax - cMin, cMax - cMin);

    const bMin = size * 0.3;
    const bMax = size * 0.7;
    const bW = bMax - bMin;

    if (n.n) ctx.fillRect(x + bMin, y, bW, cMin);
    if (n.s) ctx.fillRect(x + bMin, y + cMax, bW, size - cMax);
    if (n.e) ctx.fillRect(x + cMax, y + bMin, size - cMax, bW);
    if (n.w) ctx.fillRect(x, y + bMin, cMin, bW);
  },

  // 42. block_bridge
  block_bridge: (ctx, x, y, size, n) => {
    const cMin = size * 0.1;
    const cMax = size * 0.9;
    ctx.fillRect(x + cMin, y + cMin, cMax - cMin, cMax - cMin);

    const bMin = size * 0.2;
    const bMax = size * 0.8;
    const bW = bMax - bMin;

    if (n.n) ctx.fillRect(x + bMin, y, bW, cMin);
    if (n.s) ctx.fillRect(x + bMin, y + cMax, bW, size - cMax);
    if (n.e) ctx.fillRect(x + cMax, y + bMin, size - cMax, bW);
    if (n.w) ctx.fillRect(x, y + bMin, cMin, bW);
  },

  // 43. tilted_squares
  tilted_squares: (ctx, x, y, size) => {
    const col = Math.round(x / size);
    const row = Math.round(y / size);
    const h = Math.sin(col * 12.9898 + row * 78.233) * 43758.5453;
    const frac = h - Math.floor(h);
    const deg = Math.round((frac * 2 - 1) * 15);
    const rad = (deg * Math.PI) / 180;
    const side = size * 0.8;
    const half = side / 2;
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(rad);
    ctx.fillRect(-half, -half, side, side);
    ctx.restore();
  },

  // 44. ribbon_connect
  ribbon_connect: (ctx, x, y, size, n) => {
    const count = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    if (count !== 1) {
      ctx.fillRect(x, y, size, size);
      return;
    }
    const half = size / 2;
    const d = size * 0.42;
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (n.s) ctx.lineTo(x + half, y + d);
    ctx.lineTo(x + size, y);
    if (n.w) ctx.lineTo(x + size - d, y + half);
    ctx.lineTo(x + size, y + size);
    if (n.n) ctx.lineTo(x + half, y + size - d);
    ctx.lineTo(x, y + size);
    if (n.e) ctx.lineTo(x + d, y + half);
    ctx.closePath();
    ctx.fill();
  },

  // 45. calligraphic_wave
  calligraphic_wave: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    if (cnt === 0) {
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size * 0.38, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    const drawClaw = (angle: number) => {
      ctx.save();
      ctx.translate(x + size / 2, y + size / 2);
      ctx.rotate(angle);
      ctx.translate(-size / 2, -size / 2);
      ctx.beginPath();
      ctx.moveTo(0, size * 0.94);
      ctx.quadraticCurveTo(size * 0.35, size * 0.85, size * 0.72, size);
      ctx.lineTo(size, size);
      ctx.lineTo(size, 0);
      ctx.arc(size, size, size, -Math.PI / 2, Math.PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    if (cnt === 1) {
      if (n.e) drawClaw(0);
      else if (n.w) drawClaw(Math.PI);
      else if (n.s) drawClaw(Math.PI / 2);
      else if (n.n) drawClaw(-Math.PI / 2);
      return;
    }

    if (cnt === 2) {
      if (n.e && n.s) {
        ctx.beginPath();
        ctx.moveTo(x + size, y + size);
        ctx.lineTo(x + size, y);
        ctx.arc(x + size, y + size, size, -Math.PI / 2, Math.PI, true);
        ctx.closePath();
        ctx.fill();
        return;
      }
      if (n.w && n.s) {
        ctx.beginPath();
        ctx.moveTo(x, y + size);
        ctx.lineTo(x, y);
        ctx.arc(x, y + size, size, -Math.PI / 2, 0);
        ctx.closePath();
        ctx.fill();
        return;
      }
      if (n.w && n.n) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size, y);
        ctx.arc(x, y, size, 0, Math.PI / 2);
        ctx.closePath();
        ctx.fill();
        return;
      }
      if (n.e && n.n) {
        ctx.beginPath();
        ctx.moveTo(x + size, y);
        ctx.lineTo(x + size, y + size);
        ctx.arc(x + size, y, size, Math.PI / 2, Math.PI);
        ctx.closePath();
        ctx.fill();
        return;
      }
    }

    ctx.fillRect(x, y, size, size);
  },

  // 46. ink_nib
  ink_nib: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    const cx = x + size / 2;
    const cy = y + size / 2;
    if (cnt === 0) {
      ctx.beginPath();
      ctx.moveTo(x + size * 0.24, y + size * 0.12);
      ctx.quadraticCurveTo(x + size * 0.84, y + size * 0.08, x + size * 0.88, y + size * 0.46);
      ctx.quadraticCurveTo(x + size * 0.88, y + size * 0.88, x + size * 0.44, y + size * 0.88);
      ctx.quadraticCurveTo(x + size * 0.12, y + size * 0.86, x + size * 0.14, y + size * 0.42);
      ctx.closePath();
      ctx.fill();
      return;
    }
    const vW = size * 0.84;
    const hH = size * 0.50;
    if (cnt === 1) {
      ctx.beginPath();
      if (n.n) {
        ctx.moveTo(cx - vW / 2, y); ctx.lineTo(cx + vW / 2, y);
        ctx.lineTo(cx + vW / 2, y + size * 0.64); ctx.lineTo(cx - vW / 2, y + size * 0.94);
      } else if (n.s) {
        ctx.moveTo(cx - vW / 2, y + size * 0.36); ctx.lineTo(cx + vW / 2, y + size * 0.06);
        ctx.lineTo(cx + vW / 2, y + size); ctx.lineTo(cx - vW / 2, y + size);
      } else if (n.w) {
        ctx.moveTo(x, cy - hH / 2); ctx.lineTo(x + size * 0.94, cy - hH / 2);
        ctx.lineTo(x + size * 0.66, cy + hH / 2); ctx.lineTo(x, cy + hH / 2);
      } else {
        ctx.moveTo(x + size * 0.34, cy - hH / 2); ctx.lineTo(x + size, cy - hH / 2);
        ctx.lineTo(x + size, cy + hH / 2); ctx.lineTo(x + size * 0.06, cy + hH / 2);
      }
      ctx.closePath();
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.roundRect(cx - vW / 2, cy - hH / 2, vW, hH, size * 0.08);
    ctx.fill();
    if (n.n) ctx.fillRect(cx - vW / 2, y, vW, size * 0.55);
    if (n.s) ctx.fillRect(cx - vW / 2, cy - size * 0.05, vW, size * 0.55);
    if (n.w) ctx.fillRect(x, cy - hH / 2, size * 0.55, hH);
    if (n.e) ctx.fillRect(cx - size * 0.05, cy - hH / 2, size * 0.55, hH);
  },

  // 47. petal_swirl
  petal_swirl: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    if (cnt === 0) {
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size * 0.38, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (cnt === 1) {
      const angle = n.e ? 0 : n.w ? Math.PI : n.s ? Math.PI / 2 : -Math.PI / 2;
      ctx.save();
      ctx.translate(x + size / 2, y + size / 2);
      ctx.rotate(angle);
      ctx.translate(-size / 2, -size / 2);
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.quadraticCurveTo(size * 0.40, 0, 0, size / 2);
      ctx.quadraticCurveTo(size * 0.40, size, size, size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    if (cnt === 2 && ((n.e && n.s) || (n.w && n.s) || (n.w && n.n) || (n.e && n.n))) {
      DOT_DRAWER_REGISTRY.calligraphic_wave(ctx, x, y, size, n);
      return;
    }
    ctx.fillRect(x, y, size, size);
  },

  // 48. wave_crest
  wave_crest: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    if (cnt === 0) {
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size * 0.38, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (cnt === 1) {
      const angle = n.e ? 0 : n.w ? Math.PI : n.s ? Math.PI / 2 : -Math.PI / 2;
      ctx.save();
      ctx.translate(x + size / 2, y + size / 2);
      ctx.rotate(angle);
      ctx.translate(-size / 2, -size / 2);
      ctx.beginPath();
      ctx.moveTo(0, size * 0.85);
      ctx.quadraticCurveTo(size * 0.40, size * 0.62, size * 0.85, size);
      ctx.lineTo(size, size);
      ctx.lineTo(size, 0);
      ctx.arc(size, size, size, -Math.PI / 2, Math.PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    if (cnt === 2) {
      if ((n.e && n.s) || (n.w && n.n)) {
        DOT_DRAWER_REGISTRY.calligraphic_wave(ctx, x, y, size, n);
        return;
      }
      if (n.w && n.s) {
        const r = size * 0.72;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size - r, y);
        ctx.arc(x + size, y, r, Math.PI, Math.PI / 2, true);
        ctx.lineTo(x + size, y + size);
        ctx.lineTo(x, y + size);
        ctx.closePath();
        ctx.fill();
        return;
      }
      if (n.e && n.n) {
        const r = size * 0.72;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size, y);
        ctx.lineTo(x + size, y + size);
        ctx.lineTo(x + r, y + size);
        ctx.arc(x, y + size, r, 0, -Math.PI / 2, true);
        ctx.closePath();
        ctx.fill();
        return;
      }
    }
    ctx.fillRect(x, y, size, size);
  },

  // 49. gothic_arch
  gothic_arch: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    if (cnt === 0) {
      const p = size * 0.04;
      ctx.beginPath();
      ctx.moveTo(x + size / 2, y + p);
      ctx.lineTo(x + size - p, y + size / 2);
      ctx.lineTo(x + size / 2, y + size - p);
      ctx.lineTo(x + p, y + size / 2);
      ctx.closePath();
      ctx.fill();
      return;
    }
    if (cnt === 1) {
      const angle = n.e ? 0 : n.w ? Math.PI : n.s ? Math.PI / 2 : -Math.PI / 2;
      ctx.save();
      ctx.translate(x + size / 2, y + size / 2);
      ctx.rotate(angle);
      ctx.translate(-size / 2, -size / 2);
      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.quadraticCurveTo(size * 0.18, 0, 0, size / 2);
      ctx.quadraticCurveTo(size * 0.18, size, size, size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    if (cnt === 2 && ((n.e && n.s) || (n.w && n.s) || (n.w && n.n) || (n.e && n.n))) {
      DOT_DRAWER_REGISTRY.calligraphic_wave(ctx, x, y, size, n);
      return;
    }
    ctx.fillRect(x, y, size, size);
  },

  // 50. spear_connect
  spear_connect: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    if (cnt === 0) {
      const m = size * 0.08;
      const w = size - m * 2;
      ctx.beginPath();
      ctx.roundRect(x + m, y + m, w, w, size * 0.24);
      ctx.fill();
      return;
    }
    if (cnt === 1) {
      const angle = n.e ? 0 : n.w ? Math.PI : n.s ? Math.PI / 2 : -Math.PI / 2;
      ctx.save();
      ctx.translate(x + size / 2, y + size / 2);
      ctx.rotate(angle);
      ctx.translate(-size / 2, -size / 2);
      ctx.beginPath();
      ctx.moveTo(0, size / 2);
      ctx.lineTo(size / 2, 0);
      ctx.lineTo(size, 0);
      ctx.lineTo(size, size);
      ctx.lineTo(size / 2, size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    if (cnt === 2) {
      const r = size * 0.42;
      if (n.e && n.s) {
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, [r, 0, 0, 0]);
        ctx.fill();
        return;
      }
      if (n.w && n.s) {
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, [0, r, 0, 0]);
        ctx.fill();
        return;
      }
      if (n.w && n.n) {
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, [0, 0, r, 0]);
        ctx.fill();
        return;
      }
      if (n.e && n.n) {
        ctx.beginPath();
        ctx.roundRect(x, y, size, size, [0, 0, 0, r]);
        ctx.fill();
        return;
      }
    }
    ctx.fillRect(x, y, size, size);
  },

  // 51. pcb_trace
  pcb_trace: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    const cx = x + size / 2;
    const cy = y + size / 2;
    const hw = size * 0.24;
    const padR = size * 0.43;
    const ch = size * 0.14;

    if (cnt <= 1) {
      ctx.beginPath();
      ctx.arc(cx, cy, padR, 0, Math.PI * 2);
      ctx.fill();
      if (n.n) ctx.fillRect(cx - hw, y, hw * 2, size / 2);
      if (n.s) ctx.fillRect(cx - hw, cy, hw * 2, size / 2);
      if (n.w) ctx.fillRect(x, cy - hw, size / 2, hw * 2);
      if (n.e) ctx.fillRect(cx, cy - hw, size / 2, hw * 2);
      return;
    }

    if (cnt === 2 && !(n.n && n.s) && !(n.e && n.w)) {
      let pts: [number, number][] = [];
      if (n.n && n.e) {
        pts = [[cx - hw, y], [cx + hw, y], [cx + hw, cy - hw], [x + size, cy - hw], [x + size, cy + hw], [cx - hw + ch, cy + hw], [cx - hw, cy + hw - ch]];
      } else if (n.e && n.s) {
        pts = [[x + size, cy - hw], [x + size, cy + hw], [cx + hw, cy + hw], [cx + hw, y + size], [cx - hw, y + size], [cx - hw, cy - hw + ch], [cx - hw + ch, cy - hw]];
      } else if (n.s && n.w) {
        pts = [[cx + hw, y + size], [cx - hw, y + size], [cx - hw, cy + hw], [x, cy + hw], [x, cy - hw], [cx + hw - ch, cy - hw], [cx + hw, cy - hw + ch]];
      } else {
        pts = [[x, cy + hw], [x, cy - hw], [cx - hw, cy - hw], [cx - hw, y], [cx + hw, y], [cx + hw, cy + hw - ch], [cx + hw - ch, cy + hw]];
      }
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (n.n) ctx.fillRect(cx - hw, y, hw * 2, size / 2 + hw * 0.1);
    if (n.s) ctx.fillRect(cx - hw, cy - hw * 0.1, hw * 2, size / 2 + hw * 0.1);
    if (n.w) ctx.fillRect(x, cy - hw, size / 2 + hw * 0.1, hw * 2);
    if (n.e) ctx.fillRect(cx - hw * 0.1, cy - hw, size / 2 + hw * 0.1, hw * 2);
    if (cnt >= 3) {
      const oct: [number, number][] = [
        [cx - hw, cy - hw - ch * 0.5], [cx + hw, cy - hw - ch * 0.5],
        [cx + hw + ch * 0.5, cy - hw], [cx + hw + ch * 0.5, cy + hw],
        [cx + hw, cy + hw + ch * 0.5], [cx - hw, cy + hw + ch * 0.5],
        [cx - hw - ch * 0.5, cy + hw], [cx - hw - ch * 0.5, cy - hw]
      ];
      ctx.beginPath();
      ctx.moveTo(oct[0][0], oct[0][1]);
      for (let i = 1; i < oct.length; i++) ctx.lineTo(oct[i][0], oct[i][1]);
      ctx.closePath();
      ctx.fill();
    }
  },

  // 52. aztec_step
  aztec_step: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    if (cnt === 0) {
      ctx.fillRect(x + size * 0.04, y + size * 0.32, size * 0.92, size * 0.36);
      ctx.fillRect(x + size * 0.32, y + size * 0.04, size * 0.36, size * 0.92);
      ctx.fillRect(x + size * 0.18, y + size * 0.18, size * 0.64, size * 0.64);
      return;
    }
    if (cnt === 1) {
      const rot = n.e ? Math.PI / 2 : n.s ? Math.PI : n.w ? -Math.PI / 2 : 0;
      const pts = [
        [0.03, 0.0], [0.97, 0.0],
        [0.97, 0.42], [0.82, 0.42],
        [0.82, 0.72], [0.68, 0.72],
        [0.68, 0.95], [0.32, 0.95],
        [0.32, 0.72], [0.18, 0.72],
        [0.18, 0.42], [0.03, 0.42]
      ];
      ctx.save();
      ctx.translate(x + size / 2, y + size / 2);
      ctx.rotate(rot);
      ctx.translate(-size / 2, -size / 2);
      ctx.beginPath();
      ctx.moveTo(pts[0][0] * size, pts[0][1] * size);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * size, pts[i][1] * size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    if (cnt === 2 && !(n.n && n.s) && !(n.e && n.w)) {
      const rot = (n.e && n.s) ? Math.PI / 2 : (n.s && n.w) ? Math.PI : (n.w && n.n) ? -Math.PI / 2 : 0;
      const pts = [
        [0.03, 0.0], [1.0, 0.0], [1.0, 0.97],
        [0.42, 0.97], [0.42, 0.82],
        [0.20, 0.82], [0.20, 0.60],
        [0.03, 0.60]
      ];
      ctx.save();
      ctx.translate(x + size / 2, y + size / 2);
      ctx.rotate(rot);
      ctx.translate(-size / 2, -size / 2);
      ctx.beginPath();
      ctx.moveTo(pts[0][0] * size, pts[0][1] * size);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] * size, pts[i][1] * size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    const lx = n.w ? 0 : size * 0.03;
    const rx = n.e ? size : size * 0.97;
    const ty = n.n ? 0 : size * 0.03;
    const by = n.s ? size : size * 0.97;
    ctx.fillRect(x + lx, y + ty, rx - lx, by - ty);
  },

  // 53. bamboo_cane
  bamboo_cane: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    const cx = x + size / 2;
    const cy = y + size / 2;
    if (cnt === 0) {
      const col = Math.round(x / size);
      const row = Math.round(y / size);
      const angle = ((row + col) % 2 === 0 ? -16 : 16) * (Math.PI / 180);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.translate(-cx, -cy);
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.07);
      ctx.bezierCurveTo(x + size * 0.86, y + size * 0.16, x + size * 0.88, y + size * 0.84, cx, y + size * 0.93);
      ctx.bezierCurveTo(x + size * 0.12, y + size * 0.84, x + size * 0.14, y + size * 0.16, cx, y + size * 0.07);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    const bodyR = size * 0.42;
    const nodeH = size * 0.29;
    ctx.beginPath();
    ctx.arc(cx, cy, bodyR, 0, Math.PI * 2);
    ctx.fill();
    if (n.n) {
      ctx.beginPath();
      ctx.moveTo(cx - nodeH, y);
      ctx.lineTo(cx + nodeH, y);
      ctx.quadraticCurveTo(cx + nodeH * 1.15, y + size * 0.28, cx + bodyR * 0.94, cy);
      ctx.lineTo(cx - bodyR * 0.94, cy);
      ctx.quadraticCurveTo(cx - nodeH * 1.15, y + size * 0.28, cx - nodeH, y);
      ctx.closePath();
      ctx.fill();
    }
    if (n.s) {
      ctx.beginPath();
      ctx.moveTo(cx - bodyR * 0.94, cy);
      ctx.lineTo(cx + bodyR * 0.94, cy);
      ctx.quadraticCurveTo(cx + nodeH * 1.15, y + size * 0.72, cx + nodeH, y + size);
      ctx.lineTo(cx - nodeH, y + size);
      ctx.quadraticCurveTo(cx - nodeH * 1.15, y + size * 0.72, cx - bodyR * 0.94, cy);
      ctx.closePath();
      ctx.fill();
    }
    if (n.w) {
      ctx.beginPath();
      ctx.moveTo(x, cy - nodeH);
      ctx.quadraticCurveTo(x + size * 0.28, cy - nodeH * 1.15, cx, cy - bodyR * 0.94);
      ctx.lineTo(cx, cy + bodyR * 0.94);
      ctx.quadraticCurveTo(x + size * 0.28, cy + nodeH * 1.15, x, cy + nodeH);
      ctx.closePath();
      ctx.fill();
    }
    if (n.e) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - bodyR * 0.94);
      ctx.quadraticCurveTo(x + size * 0.72, cy - nodeH * 1.15, x + size, cy - nodeH);
      ctx.lineTo(x + size, cy + nodeH);
      ctx.quadraticCurveTo(x + size * 0.72, cy + nodeH * 1.15, cx, cy + bodyR * 0.94);
      ctx.closePath();
      ctx.fill();
    }
  },

  // 54. hex_lock
  hex_lock: (ctx, x, y, size, n) => {
    const g = size * 0.055;
    const bev = size * 0.21;
    const cx = x + size / 2;
    const cy = y + size / 2;
    const tab = size * 0.14;
    ctx.beginPath();
    ctx.moveTo(x + bev, y + g);
    ctx.lineTo(x + size - bev, y + g);
    ctx.lineTo(x + size - g, cy);
    ctx.lineTo(x + size - bev, y + size - g);
    ctx.lineTo(x + bev, y + size - g);
    ctx.lineTo(x + g, cy);
    ctx.closePath();
    ctx.fill();
    if (n.e) {
      ctx.beginPath();
      ctx.moveTo(x + size - g, cy - tab);
      ctx.lineTo(x + size + g * 0.2, cy - tab * 0.55);
      ctx.lineTo(x + size + g * 0.2, cy + tab * 0.55);
      ctx.lineTo(x + size - g, cy + tab);
      ctx.closePath();
      ctx.fill();
    }
    if (n.w) {
      ctx.beginPath();
      ctx.moveTo(x + g, cy - tab);
      ctx.lineTo(x - g * 0.2, cy - tab * 0.55);
      ctx.lineTo(x - g * 0.2, cy + tab * 0.55);
      ctx.lineTo(x + g, cy + tab);
      ctx.closePath();
      ctx.fill();
    }
    if (n.n) {
      ctx.beginPath();
      ctx.moveTo(cx - tab * 1.15, y + g);
      ctx.lineTo(cx - tab * 0.7, y - g * 0.2);
      ctx.lineTo(cx + tab * 0.7, y - g * 0.2);
      ctx.lineTo(cx + tab * 1.15, y + g);
      ctx.closePath();
      ctx.fill();
    }
    if (n.s) {
      ctx.beginPath();
      ctx.moveTo(cx - tab * 1.15, y + size - g);
      ctx.lineTo(cx - tab * 0.7, y + size + g * 0.2);
      ctx.lineTo(cx + tab * 0.7, y + size + g * 0.2);
      ctx.lineTo(cx + tab * 1.15, y + size - g);
      ctx.closePath();
      ctx.fill();
    }
  },

  // 55. morse_pulse
  morse_pulse: (ctx, x, y, size, n) => {
    const barH = size * 0.70;
    const py = y + (size - barH) / 2;
    const r = barH / 2;
    if (!n.w && !n.e) {
      const w = size * 0.84;
      ctx.beginPath();
      ctx.roundRect(x + (size - w) / 2, py, w, barH, r);
      ctx.fill();
      return;
    }
    if (n.w && n.e) {
      ctx.fillRect(x - 0.04, py, size + 0.08, barH);
      return;
    }
    if (!n.w && n.e) {
      ctx.beginPath();
      ctx.roundRect(x + size * 0.08, py, size * 0.92 + r, barH, [r, 0, 0, r]);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.roundRect(x - r, py, size * 0.92 + r, barH, [0, r, r, 0]);
    ctx.fill();
  },

  // 56. origami_fold
  origami_fold: (ctx, x, y, size) => {
    const g = size * 0.045;
    const x0 = x + g;
    const y0 = y + g;
    const x1 = x + size - g;
    const y1 = y + size - g;
    const col = Math.round(x / size);
    const row = Math.round(y / size);
    const flip = (row + col) % 2 === 1;
    const nx = x0 + (x1 - x0) * (flip ? 0.26 : 0.74);
    const ny = y0 + (y1 - y0) * (flip ? 0.74 : 0.26);

    ctx.beginPath();
    if (!flip) {
      ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(nx, ny); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1);
    } else {
      ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.lineTo(nx, ny);
    }
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.globalAlpha *= 0.72;
    ctx.beginPath();
    if (!flip) {
      ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); ctx.lineTo(nx, ny);
    } else {
      ctx.moveTo(x0, y0); ctx.lineTo(nx, ny); ctx.lineTo(x0, y1);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(0.5, size * 0.05);
    ctx.beginPath();
    ctx.moveTo(flip ? x1 : x0, flip ? y0 : y1);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    ctx.restore();
  },

  // 57. liquid_mercury
  liquid_mercury: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    const cx = x + size / 2;
    const cy = y + size / 2;
    if (cnt === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (cnt === 1) {
      const rot = n.e ? Math.PI / 2 : n.s ? Math.PI : n.w ? -Math.PI / 2 : 0;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.translate(-cx, -cy);
      ctx.beginPath();
      ctx.moveTo(x + size * 0.16, y);
      ctx.lineTo(x + size * 0.84, y);
      ctx.bezierCurveTo(x + size * 0.84, y + size * 0.34, x + size * 0.92, y + size * 0.52, x + size * 0.82, y + size * 0.74);
      ctx.bezierCurveTo(x + size * 0.72, y + size * 0.94, x + size * 0.28, y + size * 0.94, x + size * 0.18, y + size * 0.74);
      ctx.bezierCurveTo(x + size * 0.08, y + size * 0.52, x + size * 0.16, y + size * 0.34, x + size * 0.16, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    const hw = size * 0.34;
    const neck = size * 0.28;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.43, 0, Math.PI * 2);
    ctx.fill();
    if (n.n) {
      ctx.beginPath();
      ctx.moveTo(cx - hw, y); ctx.lineTo(cx + hw, y);
      ctx.quadraticCurveTo(cx + neck, y + size * 0.25, cx + hw, cy);
      ctx.lineTo(cx - hw, cy);
      ctx.quadraticCurveTo(cx - neck, y + size * 0.25, cx - hw, y);
      ctx.closePath(); ctx.fill();
    }
    if (n.s) {
      ctx.beginPath();
      ctx.moveTo(cx - hw, cy); ctx.lineTo(cx + hw, cy);
      ctx.quadraticCurveTo(cx + neck, y + size * 0.75, cx + hw, y + size);
      ctx.lineTo(cx - hw, y + size);
      ctx.quadraticCurveTo(cx - neck, y + size * 0.75, cx - hw, cy);
      ctx.closePath(); ctx.fill();
    }
    if (n.w) {
      ctx.beginPath();
      ctx.moveTo(x, cy - hw);
      ctx.quadraticCurveTo(x + size * 0.25, cy - neck, cx, cy - hw);
      ctx.lineTo(cx, cy + hw);
      ctx.quadraticCurveTo(x + size * 0.25, cy + neck, x, cy + hw);
      ctx.closePath(); ctx.fill();
    }
    if (n.e) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - hw);
      ctx.quadraticCurveTo(x + size * 0.75, cy - neck, x + size, cy - hw);
      ctx.lineTo(x + size, cy + hw);
      ctx.quadraticCurveTo(x + size * 0.75, cy + neck, cx, cy + hw);
      ctx.closePath(); ctx.fill();
    }
    if (n.n && n.e) {
      ctx.beginPath();
      ctx.moveTo(cx + hw, y); ctx.quadraticCurveTo(cx + hw, cy - hw, x + size, cy - hw);
      ctx.lineTo(x + size, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, y);
      ctx.closePath(); ctx.fill();
    }
    if (n.e && n.s) {
      ctx.beginPath();
      ctx.moveTo(x + size, cy + hw); ctx.quadraticCurveTo(cx + hw, cy + hw, cx + hw, y + size);
      ctx.lineTo(cx, y + size); ctx.lineTo(cx, cy); ctx.lineTo(x + size, cy);
      ctx.closePath(); ctx.fill();
    }
    if (n.s && n.w) {
      ctx.beginPath();
      ctx.moveTo(cx - hw, y + size); ctx.quadraticCurveTo(cx - hw, cy + hw, x, cy + hw);
      ctx.lineTo(x, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, y + size);
      ctx.closePath(); ctx.fill();
    }
    if (n.w && n.n) {
      ctx.beginPath();
      ctx.moveTo(x, cy - hw); ctx.quadraticCurveTo(cx - hw, cy - hw, cx - hw, y);
      ctx.lineTo(cx, y); ctx.lineTo(cx, cy); ctx.lineTo(x, cy);
      ctx.closePath(); ctx.fill();
    }
  },

  // 58. deco_finial
  deco_finial: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    const drawPts = (pts: [number, number][], rot = 0) => {
      ctx.save();
      if (rot) {
        ctx.translate(x + size / 2, y + size / 2);
        ctx.rotate(rot);
        ctx.translate(-(x + size / 2), -(y + size / 2));
      }
      ctx.beginPath();
      ctx.moveTo(x + pts[0][0] * size, y + pts[0][1] * size);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(x + pts[i][0] * size, y + pts[i][1] * size);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    if (cnt === 0) {
      drawPts([[0.34, 0.05], [0.66, 0.05], [0.95, 0.34], [0.95, 0.66], [0.66, 0.95], [0.34, 0.95], [0.05, 0.66], [0.05, 0.34]]);
      return;
    }
    if (cnt === 1) {
      const rot = n.e ? Math.PI / 2 : n.s ? Math.PI : n.w ? -Math.PI / 2 : 0;
      drawPts([[0.10, 0.0], [0.90, 0.0], [0.90, 0.34], [0.76, 0.52], [0.76, 0.68], [0.50, 0.96], [0.24, 0.68], [0.24, 0.52], [0.10, 0.34]], rot);
      return;
    }
    if (cnt === 2 && !(n.n && n.s) && !(n.e && n.w)) {
      const rot = (n.e && n.s) ? Math.PI / 2 : (n.s && n.w) ? Math.PI : (n.w && n.n) ? -Math.PI / 2 : 0;
      drawPts([[0.10, 0.0], [0.90, 0.0], [0.90, 0.10], [1.0, 0.10], [1.0, 0.90], [0.46, 0.90], [0.32, 0.78], [0.22, 0.68], [0.10, 0.54]], rot);
      return;
    }
    const lx = n.w ? 0 : size * 0.10;
    const rx = n.e ? size : size * 0.90;
    const ty = n.n ? 0 : size * 0.10;
    const by = n.s ? size : size * 0.90;
    ctx.fillRect(x + lx, y + ty, rx - lx, by - ty);
  },

  // 59. woven_loom
  woven_loom: (ctx, x, y, size, n) => {
    const cnt = (n.n ? 1 : 0) + (n.e ? 1 : 0) + (n.s ? 1 : 0) + (n.w ? 1 : 0);
    const w = size * 0.72;
    const off = (size - w) / 2;
    const seam = size * 0.065;
    const col = Math.round(x / size);
    const row = Math.round(y / size);
    const horizOver = (row + col) % 2 === 0;

    if (cnt === 0) {
      const g = size * 0.12;
      ctx.beginPath();
      ctx.roundRect(x + g, y + g, size - g * 2, size - g * 2, size * 0.14);
      ctx.fill();
      return;
    }
    const hasH = n.w || n.e;
    const hasV = n.n || n.s;
    const hx0 = n.w ? x : x + off;
    const hx1 = n.e ? x + size : x + size - off;
    const vy0 = n.n ? y : y + off;
    const vy1 = n.s ? y + size : y + size - off;

    if (hasH && !hasV) {
      ctx.beginPath();
      ctx.roundRect(hx0, y + off, hx1 - hx0, w, (n.w && n.e) ? 0 : size * 0.10);
      ctx.fill();
      return;
    }
    if (hasV && !hasH) {
      ctx.beginPath();
      ctx.roundRect(x + off, vy0, w, vy1 - vy0, (n.n && n.s) ? 0 : size * 0.10);
      ctx.fill();
      return;
    }
    if (horizOver) {
      ctx.fillRect(hx0, y + off, hx1 - hx0, w);
      if (n.n) ctx.fillRect(x + off, y, w, Math.max(0.5, off - seam));
      if (n.s) ctx.fillRect(x + off, y + size - off + seam, w, Math.max(0.5, off - seam));
    } else {
      ctx.fillRect(x + off, vy0, w, vy1 - vy0);
      if (n.w) ctx.fillRect(x, y + off, Math.max(0.5, off - seam), w);
      if (n.e) ctx.fillRect(x + size - off + seam, y + off, Math.max(0.5, off - seam), w);
    }
  },

  // 60. swiss_bridge
  swiss_bridge: (ctx, x, y, size, n) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const coreR = size * 0.39;
    const hw = size * 0.20;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
    if (n.n) {
      ctx.beginPath();
      ctx.moveTo(cx - hw, y); ctx.lineTo(cx + hw, y); ctx.lineTo(cx + hw * 1.18, cy); ctx.lineTo(cx - hw * 1.18, cy);
      ctx.closePath(); ctx.fill();
    }
    if (n.s) {
      ctx.beginPath();
      ctx.moveTo(cx - hw * 1.18, cy); ctx.lineTo(cx + hw * 1.18, cy); ctx.lineTo(cx + hw, y + size); ctx.lineTo(cx - hw, y + size);
      ctx.closePath(); ctx.fill();
    }
    if (n.w) {
      ctx.beginPath();
      ctx.moveTo(x, cy - hw); ctx.lineTo(cx, cy - hw * 1.18); ctx.lineTo(cx, cy + hw * 1.18); ctx.lineTo(x, cy + hw);
      ctx.closePath(); ctx.fill();
    }
    if (n.e) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - hw * 1.18); ctx.lineTo(x + size, cy - hw); ctx.lineTo(x + size, cy + hw); ctx.lineTo(cx, cy + hw * 1.18);
      ctx.closePath(); ctx.fill();
    }
  }
};
