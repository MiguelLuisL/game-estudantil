import * as THREE from 'three';
import { FloorZoneStyle } from '../types/game';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function seededRand(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  isColor: boolean,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

function paintGrimeOverlay(
  ctx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  roughCtx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  stainCount: number,
  dampness = 0.25
) {
  // Subtle organic mottling & grime stains
  for (let i = 0; i < stainCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    const alpha = 0.08 + rand() * 0.16;
    g.addColorStop(0, `rgba(14, 15, 11, ${alpha})`);
    g.addColorStop(1, 'rgba(14, 15, 11, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Damp patches become glossier (darker roughnessMap = smoother)
    if (rand() < dampness) {
      const rg = roughCtx.createRadialGradient(x, y, 2, x, y, r * 0.85);
      rg.addColorStop(0, 'rgba(55, 55, 55, 0.72)');
      rg.addColorStop(1, 'rgba(200, 200, 200, 0)');
      roughCtx.fillStyle = rg;
      roughCtx.beginPath();
      roughCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
      roughCtx.fill();
    }
  }

  // Fine plaster/concrete speckles
  for (let i = 0; i < 650; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? 'rgba(10, 12, 9, 0.18)' : 'rgba(195, 198, 175, 0.09)';
    ctx.fillRect(x, y, 2, 2);
    bumpCtx.fillStyle = dark ? 'rgba(95, 95, 95, 0.32)' : 'rgba(185, 185, 185, 0.28)';
    bumpCtx.fillRect(x, y, 2, 2);
  }
}

export function createDecayedWallPbrSet(
  renderer: THREE.WebGLRenderer,
  mode: 'horror_school' | 'basement' | 'morning_home',
  repeatX = 1,
  repeatY = 1
): PbrTextureSet {
  const S = 256;
  const col = document.createElement('canvas');
  const bmp = document.createElement('canvas');
  const rgh = document.createElement('canvas');
  col.width = bmp.width = rgh.width = S;
  col.height = bmp.height = rgh.height = S;

  const ctx = col.getContext('2d')!;
  const bCtx = bmp.getContext('2d')!;
  const rCtx = rgh.getContext('2d')!;
  const rand = seededRand(mode === 'basement' ? 881 : mode === 'morning_home' ? 307 : 1984);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = mode === 'morning_home' ? '#c8c8c8' : '#d6d6d6';
  rCtx.fillRect(0, 0, S, S);

  if (mode === 'morning_home') {
    ctx.fillStyle = '#dcd4c4';
    ctx.fillRect(0, 0, S, 176);
    ctx.fillStyle = '#6c4930';
    ctx.fillRect(0, 176, S, 80);
    ctx.fillStyle = '#8b6142';
    ctx.fillRect(0, 172, S, 6);
    bCtx.fillStyle = '#a8a8a8';
    bCtx.fillRect(0, 172, S, 6);
  } else if (mode === 'basement') {
    ctx.fillStyle = '#252725';
    ctx.fillRect(0, 0, S, S);
    const rowH = 32;
    for (let row = 0; row < S / rowH; row++) {
      const y = row * rowH;
      const offset = (row % 2) * 32;
      for (let x = -32; x < S + 32; x += 64) {
        const shade = 30 + Math.floor(rand() * 20);
        ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade - 2})`;
        ctx.fillRect(x + offset + 2, y + 2, 60, rowH - 4);
        bCtx.fillStyle = `rgb(${140 + Math.floor(rand() * 35)}, 150, 150)`;
        bCtx.fillRect(x + offset + 2, y + 2, 60, rowH - 4);
      }
    }
    paintGrimeOverlay(ctx, bCtx, rCtx, S, rand, 36, 0.55);
  } else {
    // Survival horror institutional green-gray wall matching reference mood
    const grad = ctx.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, '#2a342c');
    grad.addColorStop(0.55, '#3b4a3e');
    grad.addColorStop(0.68, '#323f35');
    grad.addColorStop(1, '#1d221d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    // Lower darker dado / kickplate rail + grime wainscoting
    ctx.fillStyle = '#1e241f';
    ctx.fillRect(0, 170, S, 86);
    ctx.fillStyle = '#474334';
    ctx.fillRect(0, 165, S, 7);
    bCtx.fillStyle = '#b8b8b8';
    bCtx.fillRect(0, 165, S, 7);
    ctx.fillStyle = '#121512';
    ctx.fillRect(0, 240, S, 16);

    // Vertical water leaks from ceiling
    for (let i = 0; i < 14; i++) {
      const sx = rand() * S;
      const sw = 3 + rand() * 9;
      const sh = 35 + rand() * 115;
      const sg = ctx.createLinearGradient(0, 0, 0, sh);
      sg.addColorStop(0, 'rgba(12, 14, 10, 0.58)');
      sg.addColorStop(1, 'rgba(12, 14, 10, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sx, 0, sw, sh);
    }

    // Peeling paint patches revealing stained concrete beneath
    for (let i = 0; i < 9; i++) {
      const px = 12 + rand() * (S - 44);
      const py = 20 + rand() * 145;
      const pw = 14 + rand() * 34;
      const ph = 18 + rand() * 44;

      // Dark peeled border curl
      ctx.fillStyle = '#171b16';
      ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4);
      bCtx.fillStyle = '#4c4c4c';
      bCtx.fillRect(px - 2, py - 2, pw + 4, ph + 4);

      // Exposed ochre-brown raw plaster
      ctx.fillStyle = rand() > 0.5 ? '#594a39' : '#4a4337';
      ctx.fillRect(px, py, pw, ph);
      bCtx.fillStyle = '#5c5c5c';
      bCtx.fillRect(px, py, pw, ph);
      rCtx.fillStyle = '#f2f2f2';
      rCtx.fillRect(px, py, pw, ph);
    }

    paintGrimeOverlay(ctx, bCtx, rCtx, S, rand, 32, 0.35);
  }

  return {
    map: finalizeTexture(col, renderer, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bmp, renderer, false, repeatX, repeatY),
    roughnessMap: finalizeTexture(rgh, renderer, false, repeatX, repeatY),
  };
}

export function createDecayedFloorPbrSet(
  renderer: THREE.WebGLRenderer,
  kind: FloorZoneStyle | 'chevron_carpet',
  isMorningHome: boolean,
  repeatX = 1,
  repeatY = 1
): PbrTextureSet {
  const S = 256;
  const col = document.createElement('canvas');
  const bmp = document.createElement('canvas');
  const rgh = document.createElement('canvas');
  col.width = bmp.width = rgh.width = S;
  col.height = bmp.height = rgh.height = S;

  const ctx = col.getContext('2d')!;
  const bCtx = bmp.getContext('2d')!;
  const rCtx = rgh.getContext('2d')!;
  const rand = seededRand(kind.length * 919 + (isMorningHome ? 17 : 1984));

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = isMorningHome ? '#9a9a9a' : '#b8b8b8';
  rCtx.fillRect(0, 0, S, S);

  if (kind === 'wood') {
    ctx.fillStyle = isMorningHome ? '#6b472b' : '#2d1e14';
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 32) {
      const tone = isMorningHome ? (y % 64 === 0 ? 112 : 98) : (y % 64 === 0 ? 48 : 38);
      ctx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.66)}, ${Math.floor(tone * 0.44)})`;
      ctx.fillRect(0, y + 2, S, 29);

      // Wood grain lines
      for (let g = 0; g < 6; g++) {
        ctx.fillStyle = 'rgba(15, 9, 5, 0.22)';
        ctx.fillRect(0, y + 4 + g * 4, S, 1);
      }

      // Plank seams
      ctx.fillStyle = '#0f0906';
      ctx.fillRect(0, y, S, 2);
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(0, y, S, 2);

      const jointX = ((y * 3 + 48) % (S - 32)) + 16;
      ctx.fillRect(jointX, y, 2, 32);
      bCtx.fillRect(jointX, y, 2, 32);
    }
    if (!isMorningHome) {
      paintGrimeOverlay(ctx, bCtx, rCtx, S, rand, 24, 0.35);
    }
  } else if (kind === 'checker') {
    const half = S / 2;
    for (let gy = 0; gy < 2; gy++) {
      for (let gx = 0; gx < 2; gx++) {
        const light = (gx + gy) % 2 === 0;
        ctx.fillStyle = light ? '#6d6b61' : '#1b1d1d';
        ctx.fillRect(gx * half, gy * half, half, half);
        ctx.strokeStyle = '#0d0e0d';
        ctx.lineWidth = 3;
        ctx.strokeRect(gx * half + 1, gy * half + 1, half - 2, half - 2);
        bCtx.strokeStyle = '#363636';
        bCtx.lineWidth = 3;
        bCtx.strokeRect(gx * half + 1, gy * half + 1, half - 2, half - 2);
      }
    }
    paintGrimeOverlay(ctx, bCtx, rCtx, S, rand, 32, 0.48);
  } else if (kind === 'chevron_carpet') {
    ctx.fillStyle = '#3c1013';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#57161a';
    for (let y = 0; y < S; y += 32) {
      for (let x = 0; x < S; x += 64) {
        ctx.fillRect(x, y + 8, 20, 10);
        ctx.fillRect(x + 16, y, 20, 10);
        ctx.fillRect(x + 32, y + 8, 20, 10);
        ctx.fillRect(x + 48, y + 16, 16, 10);
      }
    }
    rCtx.fillStyle = '#e5e5e5';
    rCtx.fillRect(0, 0, S, S);
    paintGrimeOverlay(ctx, bCtx, rCtx, S, rand, 22, 0.12);
  } else if (kind === 'carpet_dots') {
    ctx.fillStyle = '#202826';
    ctx.fillRect(0, 0, S, S);
    for (let y = 8; y < S; y += 16) {
      for (let x = 8; x < S; x += 16) {
        ctx.fillStyle = (x + y) % 32 === 0 ? '#141918' : '#2e3a37';
        ctx.fillRect(x, y, 4, 4);
      }
    }
    rCtx.fillStyle = '#ececec';
    rCtx.fillRect(0, 0, S, S);
    paintGrimeOverlay(ctx, bCtx, rCtx, S, rand, 20, 0.15);
  } else {
    // Gritty linoleum/concrete school tiles (default for tile, marble, stone)
    ctx.fillStyle = isMorningHome ? '#a8a298' : '#2f322c';
    ctx.fillRect(0, 0, S, S);
    const tileS = 64;
    for (let ty = 0; ty < S; ty += tileS) {
      for (let tx = 0; tx < S; tx += tileS) {
        const delta = Math.floor((rand() - 0.5) * 14);
        const base = isMorningHome ? 165 : kind === 'stone' ? 42 : 52;
        ctx.fillStyle = `rgb(${base + delta}, ${base + 3 + delta}, ${base - 4 + delta})`;
        ctx.fillRect(tx + 2, ty + 2, tileS - 4, tileS - 4);
        ctx.strokeStyle = '#141613';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 1, ty + 1, tileS - 2, tileS - 2);
        bCtx.strokeStyle = '#404040';
        bCtx.lineWidth = 2;
        bCtx.strokeRect(tx + 1, ty + 1, tileS - 2, tileS - 2);
      }
    }
    if (!isMorningHome) {
      // Hairline tile cracks
      ctx.strokeStyle = 'rgba(12, 13, 10, 0.6)';
      ctx.lineWidth = 1.5;
      for (let c = 0; c < 6; c++) {
        let cx = rand() * S;
        let cy = rand() * S;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let seg = 0; seg < 4; seg++) {
          cx += (rand() - 0.5) * 28;
          cy += (rand() - 0.5) * 28;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
      paintGrimeOverlay(ctx, bCtx, rCtx, S, rand, 36, 0.5);
    }
  }

  return {
    map: finalizeTexture(col, renderer, true, repeatX, repeatY),
    bumpMap: finalizeTexture(bmp, renderer, false, repeatX, repeatY),
    roughnessMap: finalizeTexture(rgh, renderer, false, repeatX, repeatY),
  };
}

export function createCeilingTexture(
  renderer: THREE.WebGLRenderer,
  isMorningHome: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(isMorningHome ? 55 : 1985);

  ctx.fillStyle = isMorningHome ? '#d6d1c6' : '#1b201c';
  ctx.fillRect(0, 0, S, S);

  const cell = 64;
  ctx.strokeStyle = isMorningHome ? '#b7b0a2' : '#0e110f';
  ctx.lineWidth = 3;
  for (let y = 0; y < S; y += cell) {
    for (let x = 0; x < S; x += cell) {
      ctx.strokeRect(x, y, cell, cell);
      if (!isMorningHome && rand() < 0.35) {
        const g = ctx.createRadialGradient(x + 32, y + 32, 2, x + 32, y + 32, 28);
        g.addColorStop(0, 'rgba(9, 10, 8, 0.55)');
        g.addColorStop(1, 'rgba(9, 10, 8, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, cell, cell);
      }
    }
  }
  return finalizeTexture(c, renderer, true, repeatX, repeatY);
}

export function createSoftDustTexture(): THREE.CanvasTexture {
  const S = 64;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(S / 2, S / 2, 1, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 232, 185, 0.45)');
  g.addColorStop(1, 'rgba(255, 232, 185, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createVolumetricBeamTexture(): THREE.CanvasTexture {
  const W = 128;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255, 236, 185, 0.30)');
  g.addColorStop(0.35, 'rgba(255, 224, 165, 0.14)');
  g.addColorStop(0.85, 'rgba(240, 210, 155, 0.03)');
  g.addColorStop(1, 'rgba(240, 210, 155, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createFrostedGlassTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const W = 128;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(198403);

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#96aba4');
  g.addColorStop(0.5, '#b6c9c2');
  g.addColorStop(1, '#7c8f89');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Korean school frosted fluted privacy ribs
  for (let x = 0; x < W; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(18,26,24,0.14)';
    ctx.fillRect(x, 0, 2, H);
  }
  // Grime smudges along edges
  for (let i = 0; i < 18; i++) {
    const px = rand() * W;
    const py = rand() * H;
    const r = 10 + rand() * 22;
    const rg = ctx.createRadialGradient(px, py, 1, px, py, r);
    rg.addColorStop(0, 'rgba(20, 28, 25, 0.22)');
    rg.addColorStop(1, 'rgba(20, 28, 25, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

export function createDoorPlaqueTexture(
  roomTitle: string,
  subtitle: string,
  kind: 'normal' | 'locked' | 'stairs' | 'secret' | 'exit'
): THREE.CanvasTexture {
  const W = 512;
  const H = 160;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  const palette =
    kind === 'locked'
      ? { bg1: '#230d0f', bg2: '#140708', border: '#dc2626', accent: '#fca5a5', tagBg: '#7f1d1d' }
      : kind === 'secret'
        ? { bg1: '#26142e', bg2: '#14091a', border: '#c084fc', accent: '#f3e8ff', tagBg: '#581c87' }
        : kind === 'stairs' || kind === 'exit'
          ? { bg1: '#0a291b', bg2: '#06170f', border: '#22c55e', accent: '#bbf7d0', tagBg: '#14532d' }
          : { bg1: '#2c1f14', bg2: '#1a120c', border: '#d4a359', accent: '#fef3c7', tagBg: '#4a311d' };

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, palette.bg1);
  bg.addColorStop(1, palette.bg2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Brass/frame border & corner rivets
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, W - 16, H - 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, W - 32, H - 32);

  ctx.fillStyle = palette.border;
  for (const [rx, ry] of [
    [24, 24],
    [W - 24, 24],
    [24, H - 24],
    [W - 24, H - 24],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top status pill strip inside plaque
  if (subtitle) {
    ctx.fillStyle = palette.tagBg;
    ctx.fillRect(46, 24, W - 92, 32);
    ctx.fillStyle = palette.accent;
    ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subtitle.slice(0, 38).toUpperCase(), W / 2, 41);
  }

  // Main target room name
  const cleanTitle = roomTitle || '---';
  const fontSize = cleanTitle.length > 24 ? 26 : cleanTitle.length > 16 ? 32 : 38;
  ctx.fillStyle = '#070606';
  ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cleanTitle.slice(0, 32), W / 2 + 2, (subtitle ? 104 : 82) + 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(cleanTitle.slice(0, 32), W / 2, subtitle ? 104 : 82);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createSchoolPropTexture(
  kind:
    | 'chalkboard'
    | 'bulletin'
    | 'exit_sign'
    | 'clock_face'
    | 'portrait'
    | 'portrait_secret'
    | 'locker_plate',
  label?: string
): THREE.CanvasTexture {
  const W = kind === 'chalkboard' ? 512 : 256;
  const H = kind === 'exit_sign' ? 128 : 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(kind.length * 733 + 1984);

  if (kind === 'chalkboard') {
    ctx.fillStyle = '#142c20';
    ctx.fillRect(0, 0, W, H);
    // Chalk dust haze
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = 'rgba(220, 235, 224, 0.04)';
      ctx.fillRect(rand() * W, rand() * H, 40 + rand() * 80, 12 + rand() * 30);
    }
    ctx.strokeStyle = 'rgba(226, 238, 230, 0.52)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 150, 96);
    ctx.beginPath();
    ctx.moveTo(24, 56);
    ctx.lineTo(174, 56);
    ctx.stroke();

    ctx.fillStyle = 'rgba(235, 245, 238, 0.72)';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('1984 - YEONDU', 34, 46);
    ctx.font = '16px monospace';
    ctx.fillText('1. f(x) = x^2 - 4x', 34, 82);
    ctx.fillText('2. 03:17 / IV-II', 34, 106);

    ctx.fillStyle = 'rgba(235, 245, 238, 0.55)';
    ctx.font = 'bold 26px serif';
    ctx.fillText('DON\'T LOOK BACK', 210, 88);
    // Tally marks scratched on right side
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
    ctx.lineWidth = 3;
    for (let t = 0; t < 4; t++) {
      ctx.beginPath();
      ctx.moveTo(395 + t * 14, 150);
      ctx.lineTo(392 + t * 14, 195);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(388, 185);
    ctx.lineTo(445, 160);
    ctx.stroke();
  } else if (kind === 'bulletin') {
    ctx.fillStyle = '#5c422c';
    ctx.fillRect(0, 0, W, H);
    const papers = [
      { x: 18, y: 20, w: 92, h: 108, col: '#dfd7c3', pin: '#dc2626' },
      { x: 132, y: 26, w: 100, h: 86, col: '#d4ccb8', pin: '#2563eb' },
      { x: 34, y: 142, w: 86, h: 92, col: '#e7dec8', pin: '#eab308' },
      { x: 138, y: 130, w: 96, h: 104, col: '#cbbda7', pin: '#dc2626' },
    ];
    for (const p of papers) {
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#292524';
      for (let ln = 0; ln < 5; ln++) {
        ctx.fillRect(p.x + 10, p.y + 22 + ln * 13, p.w - 22, 3);
      }
      ctx.fillStyle = p.pin;
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y + 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'exit_sign') {
    ctx.fillStyle = '#052e16';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    // Green running figure icon + EXIT
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.arc(54, 34, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(46, 48, 16, 36);
    ctx.fillRect(28, 56, 48, 10);
    ctx.fillRect(36, 82, 12, 28);
    ctx.fillRect(58, 76, 12, 34);
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label || 'EXIT', 102, 66);
  } else if (kind === 'clock_face') {
    ctx.fillStyle = '#e7e1d1';
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 12;
    ctx.stroke();
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(a);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-3, -108, 6, 18);
      ctx.restore();
    }
    // 03:17 stuck hands
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(188, 146);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(192, 62);
    ctx.stroke();
  } else if (kind === 'portrait' || kind === 'portrait_secret') {
    ctx.fillStyle = '#1c1714';
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(128, 104, 12, 128, 118, 130);
    g.addColorStop(0, '#574636');
    g.addColorStop(1, '#120e0b');
    ctx.fillStyle = g;
    ctx.fillRect(14, 14, W - 28, H - 28);
    // Silhouette figure
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(128, 92, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(72, 132, 112, 108);
    if (kind === 'portrait_secret') {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(92, 74);
      ctx.lineTo(164, 118);
      ctx.moveTo(164, 74);
      ctx.lineTo(92, 118);
      ctx.stroke();
    }
  } else if (kind === 'locker_plate') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 96px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label || '04', W / 2, H / 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

