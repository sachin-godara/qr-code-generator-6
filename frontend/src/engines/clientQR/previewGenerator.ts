import { DOT_DRAWER_REGISTRY, type ModuleNeighbors } from './drawerRegistry';
import { EYE_FRAME_REGISTRY, EYEBALL_REGISTRY } from './eyeRegistry';

/**
 * Draws a 5x5 dot preview on a 64x64 micro-canvas following the
 * standard preview layout pattern from qr-preview-generator.
 */
export function drawDotThumbnail(canvas: HTMLCanvasElement, style: string, color: string = '#0050cb'): void {
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = color;

  const drawer = DOT_DRAWER_REGISTRY[style] || DOT_DRAWER_REGISTRY.square;
  const s = 10;
  const matrix = [
    [1, 0, 1, 0, 0],
    [0, 0, 1, 0, 0],
    [1, 0, 0, 1, 0],
    [0, 0, 0, 1, 1],
    [1, 1, 1, 1, 1]
  ];

  const offsetX = Math.floor((64 - 5 * s) / 2);
  const offsetY = Math.floor((64 - 5 * s) / 2);

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (!matrix[r][c]) continue;
      const neighbors: ModuleNeighbors = {
        n: r > 0 && !!matrix[r - 1][c],
        s: r < 4 && !!matrix[r + 1][c],
        e: c < 4 && !!matrix[r][c + 1],
        w: c > 0 && !!matrix[r][c - 1],
        nw: r > 0 && c > 0 && !!matrix[r - 1][c - 1],
        ne: r > 0 && c < 4 && !!matrix[r - 1][c + 1],
        sw: r < 4 && c > 0 && !!matrix[r + 1][c - 1],
        se: r < 4 && c < 4 && !!matrix[r + 1][c + 1],
      };
      drawer(ctx, offsetX + c * s, offsetY + r * s, s, neighbors);
    }
  }
}

/**
 * Draws an isolated 7x7 outer eye frame thumbnail on a 64x64 micro-canvas.
 */
export function drawEyeFrameThumbnail(canvas: HTMLCanvasElement, style: string, color: string = '#1e293b'): void {
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, 64, 64);
  const drawer = EYE_FRAME_REGISTRY[style] || EYE_FRAME_REGISTRY.square;
  const s = 7.5;
  const px = Math.floor((64 - 7 * s) / 2);
  const py = Math.floor((64 - 7 * s) / 2);

  drawer(ctx, px, py, s, color, '#ffffff');
}

/**
 * Draws an isolated 3x3 inner eyeball thumbnail on a 64x64 micro-canvas.
 */
export function drawEyeballThumbnail(canvas: HTMLCanvasElement, style: string, color: string = '#1e293b'): void {
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, 64, 64);
  const drawer = EYEBALL_REGISTRY[style] || EYEBALL_REGISTRY.square;
  const s = 14;
  const ebx = Math.floor((64 - 3 * s) / 2);
  const eby = Math.floor((64 - 3 * s) / 2);

  drawer(ctx, ebx, eby, s, color, '#ffffff', ebx - 2 * s, eby - 2 * s);
}
