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

  // 16. scalloped
  scalloped: (ctx, x, y, size, n) => {
    const cw = size / 2;
    const r = cw * 0.9;
    // NW
    if (!n.w && !n.n) {
      ctx.beginPath();
      ctx.arc(x, y, r, Math.PI / 2, 0, true);
      ctx.lineTo(x + cw, y);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x, y + cw);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y, cw, cw);
    }
    // NE
    if (!n.n && !n.e) {
      ctx.beginPath();
      ctx.arc(x + size, y, r, Math.PI, Math.PI / 2, true);
      ctx.lineTo(x + size, y + cw);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x + cw, y);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y, cw, cw);
    }
    // SE
    if (!n.e && !n.s) {
      ctx.beginPath();
      ctx.arc(x + size, y + size, r, -Math.PI / 2, Math.PI, true);
      ctx.lineTo(x + cw, y + size);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x + size, y + cw);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x + cw, y + cw, cw, cw);
    }
    // SW
    if (!n.s && !n.w) {
      ctx.beginPath();
      ctx.arc(x, y + size, r, 0, -Math.PI / 2, true);
      ctx.lineTo(x, y + cw);
      ctx.lineTo(x + cw, y + cw);
      ctx.lineTo(x + cw, y + size);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(x, y + cw, cw, cw);
    }
  },

  // 17. stepped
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

  // 19. target_bullseye
  target_bullseye: (ctx, x, y, size) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.arc(cx, cy, size * 0.3, 0, Math.PI * 2, true);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.17, 0, Math.PI * 2);
    ctx.fill();
  },

  // 20. diamond_target
  diamond_target: (ctx, x, y, size) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    // Outer diamond
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(x + size, cy);
    ctx.lineTo(cx, y + size);
    ctx.lineTo(x, cy);
    ctx.closePath();

    // Inner hole
    const off1 = size / 5;
    ctx.moveTo(cx, y + off1);
    ctx.lineTo(x + off1, cy);
    ctx.lineTo(cx, y + size - off1);
    ctx.lineTo(x + size - off1, cy);
    ctx.closePath();
    ctx.fill();

    // Center dot diamond
    const off2 = size / 3;
    ctx.beginPath();
    ctx.moveTo(cx, y + off2);
    ctx.lineTo(x + size - off2, cy);
    ctx.lineTo(cx, y + size - off2);
    ctx.lineTo(x + off2, cy);
    ctx.closePath();
    ctx.fill();
  },

  // 21. dotted_cross
  dotted_cross: (ctx, x, y, size) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const r = Math.max(1.5, size / 8);
    const off = size / 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.arc(cx, cy - off, r, 0, Math.PI * 2);
    ctx.arc(cx, cy + off, r, 0, Math.PI * 2);
    ctx.arc(cx - off, cy, r, 0, Math.PI * 2);
    ctx.arc(cx + off, cy, r, 0, Math.PI * 2);
    ctx.fill();
  },

  // 22. arrow
  arrow: (ctx, x, y, size) => {
    ctx.beginPath();
    ctx.moveTo(x + size / 2, y);
    ctx.lineTo(x + size, y + size);
    ctx.lineTo(x + size / 2, y + (3 * size) / 4);
    ctx.lineTo(x, y + size);
    ctx.closePath();
    ctx.fill();
  },

  // 23. gear_dot
  gear_dot: (ctx, x, y, size) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const r = size / 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    const tw = Math.max(1.5, size / 8);
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const tx = cx + 1.2 * r * Math.cos(angle);
      const ty = cy + 1.2 * r * Math.sin(angle);
      ctx.fillRect(tx - tw / 2, ty - tw / 2, tw, tw);
    }
  },

  // 24. hourglass
  hourglass: (ctx, x, y, size) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size / 2, y + size / 2);
    ctx.lineTo(x + size, y + size);
    ctx.lineTo(x, y + size);
    ctx.closePath();
    ctx.fill();
  },

  // 25. leaf_droplet
  leaf_droplet: (ctx, x, y, size) => {
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.moveTo(x, y);
    ctx.lineTo(x + size / 2, y);
    ctx.lineTo(x, y + size / 2);
    ctx.closePath();
    ctx.fill();
  },

  // 26. pillow
  pillow: (ctx, x, y, size) => {
    const margin = size / 8;
    ctx.beginPath();
    ctx.ellipse(x + size / 2, y + size / 2, size / 2, (size / 2) - margin, 0, 0, Math.PI * 2);
    ctx.ellipse(x + size / 2, y + size / 2, (size / 2) - margin, size / 2, 0, 0, Math.PI * 2);
    ctx.rect(x + margin, y + margin, size - margin * 2, size - margin * 2);
    ctx.fill();
  },

  // 27. quad_dots
  quad_dots: (ctx, x, y, size) => {
    const pad = size / 10;
    const r = size / 2 - pad;
    const half = size / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    ctx.clip();

    ctx.beginPath();
    ctx.arc(x + pad + r, y + pad + r, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + half + pad + r, y + pad + r, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + pad + r, y + half + pad + r, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + half + pad + r, y + half + pad + r, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  },

  // 28. sparkle
  sparkle: (ctx, x, y, size) => {
    const r = size / 2;
    ctx.beginPath();
    ctx.arc(x + size, y, r, Math.PI, Math.PI / 2, true);
    ctx.arc(x + size, y + size, r, -Math.PI / 2, Math.PI, true);
    ctx.arc(x, y + size, r, 0, -Math.PI / 2, true);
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

  // 30. lotus_petal
  lotus_petal: (ctx, x, y, size) => {
    const m = size / 6;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 - m, 0, Math.PI * 2);
    ctx.moveTo(x, y);
    ctx.lineTo(x + size / 2, y + m);
    ctx.lineTo(x + m, y + size / 2);
    ctx.closePath();
    ctx.fill();
  },

  // 31. network_nodes
  network_nodes: (ctx, x, y, size) => {
    const mid = size / 2;
    const nodeR = size * 0.25;
    const lineW = Math.max(1, size / 10);
    ctx.fillRect(x + mid, y + mid - lineW / 2, size - mid, lineW);
    ctx.fillRect(x + mid - lineW / 2, y + mid, lineW, size - mid);
    ctx.beginPath();
    ctx.arc(x + mid, y + mid, nodeR, 0, Math.PI * 2);
    ctx.fill();
  },

  // 32. crossstitch
  crossstitch: (ctx, x, y, size) => {
    const p = size / 5;
    ctx.lineWidth = Math.max(1, Math.round(size / 6));
    ctx.beginPath();
    ctx.moveTo(x + p, y + p);
    ctx.lineTo(x + size - p, y + size - p);
    ctx.moveTo(x + size - p, y + p);
    ctx.lineTo(x + p, y + size - p);
    ctx.stroke();
  },

  // 33. pixel_art
  pixel_art: (ctx, x, y, size) => {
    const p = size / 4;
    ctx.fillRect(x + p, y + p, size - p * 2, size - p * 2);
  },

  // 34. diagonal_stripe
  diagonal_stripe: (ctx, x, y, size) => {
    ctx.lineWidth = Math.max(1.5, size / 3);
    ctx.beginPath();
    ctx.moveTo(x, y + size);
    ctx.lineTo(x + size, y);
    ctx.stroke();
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
    const p = size / 8;
    ctx.beginPath();
    ctx.moveTo(x + size / 2, y + p);
    ctx.lineTo(x + size - p, y + size - p);
    ctx.lineTo(x + p, y + size - p);
    ctx.closePath();
    ctx.fill();
  },

  // 38. swallowtail
  swallowtail: (ctx, x, y, size, n) => {
    const cw = size / 2;
    const fw2 = cw * 0.5;
    const fw4 = cw * 0.25;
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
      ctx.fillRect(x + cw, y, cw, cw);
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

  // 43. love_gifts — Parity-alternating mini hearts and tied gift boxes
  love_gifts: (ctx, x, y, size) => {
    const col = Math.round(x / Math.max(1, size));
    const row = Math.round(y / Math.max(1, size));
    const parity = (col + row) & 1;

    if (parity === 0) {
      // Parametric heart centered inside module cell
      ctx.beginPath();
      const steps = 32;
      for (let i = 0; i < steps; i++) {
        const t = (2 * Math.PI * i) / steps;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const px = x + size * 0.5 + (hx / 18) * (size * 0.46);
        const py = y + size * 0.54 + (hy / 18) * (size * 0.44);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      // Wrapped gift box with bow loops and ribbon negative cross
      const r = Math.max(1, size / 12);
      ctx.beginPath();
      ctx.roundRect(x + size * 0.14, y + size * 0.30, size * 0.72, size * 0.60, r);
      ctx.roundRect(x + size * 0.10, y + size * 0.24, size * 0.80, size * 0.18, r * 0.8);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(x + size * 0.36, y + size * 0.17, size * 0.12, size * 0.09, 0, 0, Math.PI * 2);
      ctx.ellipse(x + size * 0.64, y + size * 0.17, size * 0.12, size * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const rib = Math.max(1, size * 0.09);
      ctx.fillRect(x + size * 0.50 - rib * 0.5, y + size * 0.24, rib, size * 0.66);
      ctx.fillRect(x + size * 0.10, y + size * 0.40, size * 0.80, rib);
      ctx.restore();
    }
  },

  // 44. music_notes — Alternating single & beamed dual eighth notes
  music_notes: (ctx, x, y, size) => {
    const col = Math.round(x / Math.max(1, size));
    const row = Math.round(y / Math.max(1, size));
    const parity = (col + row) & 1;

    if (parity === 0) {
      ctx.beginPath();
      ctx.ellipse(x + size * 0.40, y + size * 0.69, size * 0.24, size * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + size * 0.46, y + size * 0.12, size * 0.18, size * 0.58);
      ctx.beginPath();
      ctx.moveTo(x + size * 0.48, y + size * 0.12);
      ctx.lineTo(x + size * 0.88, y + size * 0.26);
      ctx.lineTo(x + size * 0.88, y + size * 0.42);
      ctx.lineTo(x + size * 0.48, y + size * 0.28);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(x + size * 0.27, y + size * 0.71, size * 0.19, size * 0.17, 0, 0, Math.PI * 2);
      ctx.ellipse(x + size * 0.73, y + size * 0.63, size * 0.19, size * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + size * 0.30, y + size * 0.16, size * 0.16, size * 0.56);
      ctx.fillRect(x + size * 0.76, y + size * 0.10, size * 0.16, size * 0.54);
      ctx.beginPath();
      ctx.moveTo(x + size * 0.30, y + size * 0.14);
      ctx.lineTo(x + size * 0.92, y + size * 0.08);
      ctx.lineTo(x + size * 0.92, y + size * 0.26);
      ctx.lineTo(x + size * 0.30, y + size * 0.32);
      ctx.closePath();
      ctx.fill();
    }
  },

  // 45. binary_bits — Crisp digital 0 & 1 matrix glyphs
  binary_bits: (ctx, x, y, size) => {
    const col = Math.round(x / Math.max(1, size));
    const row = Math.round(y / Math.max(1, size));
    const bit = (col * 3 + row * 5) & 1;

    if (bit === 0) {
      ctx.beginPath();
      ctx.roundRect(x + size * 0.10, y + size * 0.08, size * 0.80, size * 0.84, size * 0.32);
      ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.roundRect(x + size * 0.36, y + size * 0.30, size * 0.28, size * 0.40, size * 0.12);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillRect(x + size * 0.36, y + size * 0.08, size * 0.30, size * 0.84);
      ctx.beginPath();
      ctx.moveTo(x + size * 0.18, y + size * 0.28);
      ctx.lineTo(x + size * 0.50, y + size * 0.08);
      ctx.lineTo(x + size * 0.50, y + size * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x + size * 0.18, y + size * 0.72, size * 0.64, size * 0.20);
    }
  },

  // 46. crypto_glyphs — Faceted diamond & hex hash nodes
  crypto_glyphs: (ctx, x, y, size) => {
    const col = Math.round(x / Math.max(1, size));
    const row = Math.round(y / Math.max(1, size));
    const parity = (col + row) & 1;

    if (parity === 0) {
      ctx.beginPath();
      ctx.moveTo(x + size * 0.50, y + size * 0.04);
      ctx.lineTo(x + size * 0.94, y + size * 0.38);
      ctx.lineTo(x + size * 0.50, y + size * 0.96);
      ctx.lineTo(x + size * 0.06, y + size * 0.38);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillRect(x + size * 0.16, y + size * 0.35, size * 0.68, Math.max(1, size * 0.06));
      ctx.restore();
    } else {
      const cx = x + size * 0.5;
      const cy = y + size * 0.5;
      const r = size * 0.46;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 - Math.PI / 2;
        const px = cx + r * Math.cos(ang);
        const py = cy + r * Math.sin(ang);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const ir = size * 0.14;
      ctx.fillRect(cx - ir, cy - ir, ir * 2, ir * 2);
      ctx.restore();
    }
  },

  // 47. isometric_3d — Extruded 3D isometric cube with top & shaded faces
  isometric_3d: (ctx, x, y, size) => {
    const topX = x + size * 0.50, topY = y + size * 0.03;
    const trX = x + size * 0.94, trY = y + size * 0.27;
    const brX = x + size * 0.94, brY = y + size * 0.74;
    const botX = x + size * 0.50, botY = y + size * 0.97;
    const blX = x + size * 0.06, blY = y + size * 0.74;
    const tlX = x + size * 0.06, tlY = y + size * 0.27;
    const cx = x + size * 0.50, cy = y + size * 0.49;

    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(trX, trY);
    ctx.lineTo(brX, brY);
    ctx.lineTo(botX, botY);
    ctx.lineTo(blX, blY);
    ctx.lineTo(tlX, tlY);
    ctx.closePath();
    ctx.fill();

    // Tonal top/right facet shading + crisp bevel ridge
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.lineTo(trX, trY);
    ctx.lineTo(cx, cy);
    ctx.lineTo(tlX, tlY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(trX, trY);
    ctx.lineTo(brX, brY);
    ctx.lineTo(botX, botY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = Math.max(0.8, size * 0.055);
    ctx.beginPath();
    ctx.moveTo(tlX, tlY);
    ctx.lineTo(cx, cy);
    ctx.lineTo(trX, trY);
    ctx.moveTo(cx, cy);
    ctx.lineTo(botX, botY);
    ctx.stroke();
    ctx.restore();
  }
};
