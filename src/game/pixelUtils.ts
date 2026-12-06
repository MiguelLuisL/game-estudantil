// 2.5D Indie Horror Smooth HD Vector Drawing Primitives

export const PX = 2;
export const INK = '#07080d';
export const INK_SOFT = '#10131c';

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
  ctx.fillRect(x, y, Math.max(0.5, w), Math.max(0.5, h));
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, Math.min(w, h) * 0.45));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, rad);
  } else {
    ctx.rect(x, y, w, h);
  }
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
  const rw = Math.max(4, w);
  const rh = Math.max(4, h);
  const r = Math.min(3.2, Math.min(rw, rh) * 0.16);

  ctx.save();
  drawRoundedRectPath(ctx, x, y, rw, rh, r);
  ctx.fillStyle = fill;
  ctx.fill();

  // Subtle vertical volume wash so boxes look painted instead of flat
  if (rh >= 8) {
    const grad = ctx.createLinearGradient(0, y, 0, y + rh);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
    ctx.fillStyle = grad;
    ctx.fill();
  }

  if (highlight && rw > 6 && rh > 6) {
    ctx.strokeStyle = highlight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + r + 1, y + 1.6);
    ctx.lineTo(x + rw - r - 1, y + 1.6);
    ctx.stroke();
  }
  if (shadow && rw > 6 && rh > 6) {
    ctx.strokeStyle = shadow;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + r + 1, y + rh - 1.6);
    ctx.lineTo(x + rw - r - 1, y + rh - 1.6);
    ctx.stroke();
  }

  drawRoundedRectPath(ctx, x + 0.6, y + 0.6, rw - 1.2, rh - 1.2, Math.max(0.5, r - 0.5));
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.35;
  ctx.stroke();
  ctx.restore();
}

/**
 * 2.5D smooth beveled furniture block with painted top surface and front vertical thickness face
 */
export function beveledBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  topFill: string,
  frontFill: string,
  outline = INK,
  highlight?: string,
  frontRatio = 0.34
) {
  const rw = Math.max(6, w);
  const rh = Math.max(8, h);
  const frontH = Math.max(4, Math.min(rh - 5, rh * frontRatio));
  const topH = rh - frontH;
  const r = Math.min(3.5, Math.min(rw, rh) * 0.16);

  ctx.save();
  drawRoundedRectPath(ctx, x, y, rw, rh, r);
  ctx.clip();

  // Top surface with gentle directional lighting
  ctx.fillStyle = topFill;
  ctx.fillRect(x, y, rw, topH + 1);
  const topGrad = ctx.createLinearGradient(0, y, 0, y + topH);
  topGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  topGrad.addColorStop(1, 'rgba(0, 0, 0, 0.09)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(x, y, rw, topH);

  if (highlight && rw > 8) {
    ctx.fillStyle = highlight;
    ctx.fillRect(x + 1.5, y + 1.2, rw - 3, 1.8);
  }

  // Front vertical edge
  ctx.fillStyle = frontFill;
  ctx.fillRect(x, y + topH, rw, frontH);
  const frontGrad = ctx.createLinearGradient(0, y + topH, 0, y + rh);
  frontGrad.addColorStop(0, 'rgba(0, 0, 0, 0.18)');
  frontGrad.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = frontGrad;
  ctx.fillRect(x, y + topH, rw, frontH);

  // Subtle lip crease between top and front face
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fillRect(x, y + topH - 0.5, rw, 1.2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(x + 1.5, y + topH + 0.8, rw - 3, 1);

  ctx.restore();

  // Crisp smooth outer contour
  ctx.save();
  drawRoundedRectPath(ctx, x + 0.65, y + 0.65, rw - 1.3, rh - 1.3, Math.max(0.5, r - 0.4));
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

export function floorDropShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.52
) {
  const cx = x + w * 0.5 + 1;
  const cy = y + h + 1;
  const rx = Math.max(4, w * 0.54);
  const ry = Math.max(3.5, Math.min(10, h * 0.24 + 3));

  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, rx * 0.15, cx, cy, rx);
  grad.addColorStop(0, `rgba(2, 4, 8, ${alpha})`);
  grad.addColorStop(0.6, `rgba(2, 4, 8, ${alpha * 0.52})`);
  grad.addColorStop(1, 'rgba(2, 4, 8, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function softDropShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.48
) {
  const cx = x + w * 0.5 + 2;
  const cy = y + h + 1.5;
  const rx = Math.max(4, w * 0.52);
  const ry = Math.max(3.5, Math.min(11, h * 0.22 + 3.5));

  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
  grad.addColorStop(0, `rgba(2, 3, 7, ${alpha * 0.78})`);
  grad.addColorStop(0.58, `rgba(2, 3, 7, ${alpha * 0.36})`);
  grad.addColorStop(1, 'rgba(2, 3, 7, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw scrawled dripping horror graffiti across aged plaster walls
 */
export function drawWallGraffitiText(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  lines: string[],
  color = 'rgba(20, 14, 14, 0.84)',
  dripAlpha = 0.55
) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(-0.025);
  ctx.fillStyle = color;
  ctx.font = 'italic 700 10.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 2.5;

  for (let i = 0; i < lines.length; i++) {
    const lineY = i * 10.5;
    const jitterX = (i % 2 === 0 ? -1 : 1) * 1.1;
    ctx.fillText(lines[i], jitterX, lineY);
  }

  ctx.shadowBlur = 0;
  ctx.strokeStyle = color.includes('rgba') ? color : `rgba(22, 14, 14, ${dripAlpha})`;
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';

  for (let d = -20; d <= 20; d += 10) {
    const dripLen = 4.5 + (Math.abs(d * 7) % 7);
    const startY = lines.length * 9.5;
    ctx.beginPath();
    ctx.moveTo(d, startY);
    ctx.quadraticCurveTo(d + (d > 0 ? 0.8 : -0.8), startY + dripLen * 0.5, d, startY + dripLen);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(d, startY + dripLen, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Warm industrial bulkhead emergency lamp mounted above hallway/chamber doors
 */
export function drawWallBulkheadLight(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  isLocked: boolean,
  timeSec: number,
  isMorningHome = false
) {
  if (isMorningHome) return;
  const flicker = isLocked
    ? 0.55 + 0.35 * Math.sin(timeSec * 5.4)
    : 0.88 + 0.08 * Math.sin(timeSec * 8.2 + cx * 0.1);

  // Smooth localized warm/crimson radial halo on upper wall plaster
  const glowR = isLocked ? 24 : 30;
  const grad = ctx.createRadialGradient(cx, cy, 1.5, cx, cy, glowR);
  if (isLocked) {
    grad.addColorStop(0, `rgba(239, 68, 68, ${0.46 * flicker})`);
    grad.addColorStop(0.5, `rgba(185, 28, 28, ${0.19 * flicker})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    grad.addColorStop(0, `rgba(254, 240, 138, ${0.54 * flicker})`);
    grad.addColorStop(0.5, `rgba(245, 158, 11, ${0.22 * flicker})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Smooth rounded metal bulkhead housing + glass dome + protective cross cage
  ctx.save();
  drawRoundedRectPath(ctx, cx - 6.5, cy - 5, 13, 10, 4);
  ctx.fillStyle = '#363230';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const lensGrad = ctx.createRadialGradient(cx - 0.5, cy - 0.5, 0.5, cx, cy, 5);
  if (isLocked) {
    lensGrad.addColorStop(0, '#fee2e2');
    lensGrad.addColorStop(0.45, '#ef4444');
    lensGrad.addColorStop(1, '#7f1d1d');
  } else {
    lensGrad.addColorStop(0, '#fef9c3');
    lensGrad.addColorStop(0.5, '#fde047');
    lensGrad.addColorStop(1, '#b45309');
  }
  ctx.fillStyle = lensGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 4.3, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Protective cage bars
  ctx.strokeStyle = '#242120';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 4.4, cy);
  ctx.lineTo(cx + 4.4, cy);
  ctx.moveTo(cx, cy - 3.3);
  ctx.lineTo(cx, cy + 3.3);
  ctx.stroke();
  ctx.restore();
}

/**
 * Smooth glowing phosphor eye pair / light bloom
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
    const grad = ctx.createRadialGradient(ex, ey, 0.4, ex, ey, bloomRadius);
    grad.addColorStop(0, glowColor);
    grad.addColorStop(0.45, glowColor.replace(/[\d.]+\)$/, '0.26)'));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ex, ey, bloomRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.ellipse(ex, ey, Math.max(1.2, radius), Math.max(1, radius * 0.8), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(0.65, radius * 0.42), 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Subtle soft vignette/atmosphere scanline pass (kept mild for smooth HD vector look)
 */
export function drawPixelScanlines(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  intensity = 0.03
) {
  ctx.save();
  ctx.fillStyle = `rgba(2, 5, 12, ${intensity})`;
  for (let sy = 0; sy < viewH; sy += 4) {
    ctx.fillRect(0, sy, viewW, 1);
  }
  ctx.restore();
}
