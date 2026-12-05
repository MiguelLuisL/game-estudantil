// 16-bit HD horror pixel-art drawing primitives (Into the Pit aesthetic)

export const PX = 2; // Crisp 2px pixel-art unit grid
export const INK = '#06080f';
export const INK_SOFT = '#0c111e';

export function snap(n: number): number {
  return Math.round(n);
}

export function tileHash(x: number, y: number, salt = 0): number {
  let h = (x * 374761393 + y * 668265263 + salt * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

export function outlinedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = INK,
  highlight?: string,
  shadow?: string
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.max(4, Math.round(w));
  const rh = Math.max(4, Math.round(h));

  ctx.fillStyle = outline;
  ctx.fillRect(rx, ry, rw, rh);

  ctx.fillStyle = fill;
  ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 4);

  if (highlight && rw > 6 && rh > 6) {
    ctx.fillStyle = highlight;
    ctx.fillRect(rx + 2, ry + 2, rw - 4, 2);
    ctx.fillRect(rx + 2, ry + 2, 2, rh - 5);
  }
  if (shadow && rw > 6 && rh > 6) {
    ctx.fillStyle = shadow;
    ctx.fillRect(rx + 2, ry + rh - 4, rw - 4, 2);
    ctx.fillRect(rx + rw - 4, ry + 3, 2, rh - 5);
  }
}

export function floorDropShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.48
) {
  ctx.fillStyle = `rgba(3, 6, 14, ${alpha})`;
  ctx.fillRect(Math.round(x + 2), Math.round(y + h - 4), Math.round(w - 2), 8);
  ctx.fillStyle = `rgba(3, 6, 14, ${alpha * 0.5})`;
  ctx.fillRect(Math.round(x + 4), Math.round(y + h + 4), Math.round(w - 6), 3);
}

/**
 * Draw a 16-bit glowing phosphor eye pair / light bloom (e.g., Springtrap-style eyes)
 */
export function drawBloomEyes(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ly: number,
  rx: number,
  ry: number,
  coreColor: string,
  glowColor: string,
  radius = 2,
  bloomRadius = 11
) {
  for (const [ex, ey] of [
    [lx, ly],
    [rx, ry],
  ]) {
    const grad = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, bloomRadius);
    grad.addColorStop(0, glowColor);
    grad.addColorStop(0.45, glowColor.replace(/[\d.]+\)$/, '0.28)'));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ex, ey, bloomRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.fillRect(Math.round(ex - radius), Math.round(ey - radius * 0.8), Math.max(2, radius * 2), Math.max(2, radius * 1.6));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(ex - 0.5), Math.round(ey - 0.5), 1.5, 1.5);
  }
}

/**
 * Subtle 16-bit CRT scanline & pixel atmosphere pass
 */
export function drawPixelScanlines(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  intensity = 0.085
) {
  ctx.save();
  ctx.fillStyle = `rgba(2, 5, 12, ${intensity})`;
  for (let sy = 0; sy < viewH; sy += 3) {
    ctx.fillRect(0, sy, viewW, 1);
  }
  ctx.restore();
}
