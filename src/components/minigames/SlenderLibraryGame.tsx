import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ArrowLeft, BookOpen, Eye, Flashlight, Hand, Pause, RotateCcw, Trophy } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { LilyEscapeCopy } from '../../i18n/dlcTranslations';
import { MinigameBundle } from '../../i18n/minigameTranslations';
import { ControlMode } from '../../types/game';
import { useDualScreen, useViewportLayout } from '../../utils/deviceLayout';
import { GamepadButtonTracker, getActiveGamepad, useGamepadConnected } from '../../utils/gamepad';
import {
  publishDualScreenState,
  readLastDualScreenState,
  subscribeDualScreenCommands,
} from '../../utils/dualScreenBridge';
import { useGamepadNav } from '../../utils/useGamepadNav';
import { MinigamePauseModal } from './MinigamePauseModal';

interface SlenderLibraryGameProps {
  t: MinigameBundle;
  controlMode?: ControlMode;
  pauseLabel?: string;
  resumeLabel?: string;
  onBack: () => void;
  onRecordResult: (booksCollected: number, timeSec: number, won: boolean) => void;
  lilyEscapeCopy?: LilyEscapeCopy;
}

const BOOKS_GOAL = 12;
const STALKER_AWAKE_AT = 2;
const STALKER_SPEED_SCALE = 1.0;
const CHUNK_SIZE = 18;
const ACTIVE_RADIUS = 2; // 5x5 chunks = 90m x 90m endless sliding window

// Module-scope reusable helpers (zero per-frame allocations)
const _ndcVec = new THREE.Vector2();
const _fwdVec = new THREE.Vector3();
const _targetVec = new THREE.Vector3();

function hashChunk(cx: number, cz: number, salt = 0): number {
  let h = (cx * 374761393 + cz * 668265263 + salt * 1442695041) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

// Deterministic PRNG for procedural textures
function seededNoise(x: number, y: number, seed = 13): number {
  let n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

// Sobel heightfield -> seamless tangent-space normal map (zero per-pixel closure overhead)
function createNormalMapFromHeightCanvas(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.DataTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);
  const inv255 = 1 / 255;

  for (let y = 0; y < h; y++) {
    const ym1 = y === 0 ? h - 1 : y - 1;
    const yp1 = y === h - 1 ? 0 : y + 1;
    const rowM1 = ym1 * w;
    const row0 = y * w;
    const rowP1 = yp1 * w;
    for (let x = 0; x < w; x++) {
      const xm1 = x === 0 ? w - 1 : x - 1;
      const xp1 = x === w - 1 ? 0 : x + 1;

      const tl = src[(rowM1 + xm1) * 4] * inv255;
      const t = src[(rowM1 + x) * 4] * inv255;
      const tr = src[(rowM1 + xp1) * 4] * inv255;
      const l = src[(row0 + xm1) * 4] * inv255;
      const r = src[(row0 + xp1) * 4] * inv255;
      const bl = src[(rowP1 + xm1) * 4] * inv255;
      const b = src[(rowP1 + x) * 4] * inv255;
      const br = src[(rowP1 + xp1) * 4] * inv255;

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const invLen = 1 / (Math.sqrt(dx * dx + dy * dy + 1) || 1);

      const idx = (row0 + x) * 4;
      out[idx] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round(((invLen) * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createWoodFloorMaps(maxAniso: number, highRes: boolean): {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = highRes ? 512 : 256;
  const scale = size / 512;

  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const actx = albedoC.getContext('2d')!;

  const heightC = document.createElement('canvas');
  heightC.width = size;
  heightC.height = size;
  const hctx = heightC.getContext('2d')!;

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rctx = roughC.getContext('2d')!;

  actx.fillStyle = '#090504';
  actx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#202020';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, size, size);

  const plankH = 32 * scale;
  const plankW = 128 * scale;
  for (let row = 0; row < size / plankH; row++) {
    const offset = (row % 2) * (plankW / 2);
    for (let col = -1; col < size / plankW + 1; col++) {
      const px = col * plankW + offset;
      const py = row * plankH;
      const n = seededNoise(col + row * 0.3, row, 7);
      const baseR = Math.round(16 + n * 16);
      const baseG = Math.round(9 + n * 10);
      const baseB = Math.round(7 + n * 7);

      actx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      actx.fillRect(px + 2 * scale, py + 2 * scale, plankW - 4 * scale, plankH - 4 * scale);

      const baseH = Math.round(125 + n * 45);
      hctx.fillStyle = `rgb(${baseH},${baseH},${baseH})`;
      hctx.fillRect(px + 2 * scale, py + 2 * scale, plankW - 4 * scale, plankH - 4 * scale);

      const baseRough = Math.round(125 + (1 - n) * 85);
      rctx.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`;
      rctx.fillRect(px + 2 * scale, py + 2 * scale, plankW - 4 * scale, plankH - 4 * scale);

      // Organic sinusoidal wood grain fibers & knots
      for (let g = 0; g < 9; g++) {
        const gyBase = py + (3 + g * 3.1) * scale;
        actx.strokeStyle = g % 2 === 0 ? 'rgba(0,0,0,0.42)' : 'rgba(56,33,19,0.22)';
        actx.lineWidth = 1.1 * scale;
        actx.beginPath();
        hctx.strokeStyle = g % 2 === 0 ? '#585858' : '#a8a8a8';
        hctx.lineWidth = 1.0 * scale;
        hctx.beginPath();
        for (let sx = 0; sx <= plankW - 6 * scale; sx += 10 * scale) {
          const wave = Math.sin((sx / plankW) * Math.PI * 2 + g + n * 6) * 1.8 * scale;
          if (sx === 0) {
            actx.moveTo(px + 3 * scale + sx, gyBase + wave);
            hctx.moveTo(px + 3 * scale + sx, gyBase + wave);
          } else {
            actx.lineTo(px + 3 * scale + sx, gyBase + wave);
            hctx.lineTo(px + 3 * scale + sx, gyBase + wave);
          }
        }
        actx.stroke();
        hctx.stroke();
      }

      // Iron plank nails near board ends
      actx.fillStyle = '#060506';
      hctx.fillStyle = '#e5e5e5';
      [6 * scale, plankW - 8 * scale].forEach((nx) => {
        [8 * scale, plankH - 8 * scale].forEach((ny) => {
          actx.fillRect(px + nx, py + ny, 2.2 * scale, 2.2 * scale);
          hctx.fillRect(px + nx, py + ny, 2.2 * scale, 2.2 * scale);
        });
      });

      // Recessed dark plank seams & high roughness dust grooves
      actx.fillStyle = '#040202';
      actx.fillRect(px, py, plankW, 2.4 * scale);
      actx.fillRect(px, py, 2.4 * scale, plankH);
      hctx.fillStyle = '#080808';
      hctx.fillRect(px, py, plankW, 2.4 * scale);
      hctx.fillRect(px, py, 2.4 * scale, plankH);
      rctx.fillStyle = '#f2f2f2';
      rctx.fillRect(px, py, plankW, 2.4 * scale);
      rctx.fillRect(px, py, 2.4 * scale, plankH);
    }
  }

  // Damp dark water stains & soot blotches (low roughness sheen on damp spots!)
  for (let i = 0; i < 24; i++) {
    const gx = seededNoise(i, 1, 31) * size;
    const gy = seededNoise(i, 2, 31) * size;
    const gr = (18 + seededNoise(i, 3, 31) * 32) * scale;
    const grad = actx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    grad.addColorStop(0, 'rgba(3, 2, 4, 0.56)');
    grad.addColorStop(0.7, 'rgba(5, 3, 5, 0.25)');
    grad.addColorStop(1, 'rgba(5, 3, 5, 0)');
    actx.fillStyle = grad;
    actx.beginPath();
    actx.arc(gx, gy, gr, 0, Math.PI * 2);
    actx.fill();

    if (i % 3 === 0) {
      const rGrad = rctx.createRadialGradient(gx, gy, 2, gx, gy, gr * 0.85);
      rGrad.addColorStop(0, 'rgba(58, 58, 58, 0.72)');
      rGrad.addColorStop(1, 'rgba(180, 180, 180, 0)');
      rctx.fillStyle = rGrad;
      rctx.beginPath();
      rctx.arc(gx, gy, gr * 0.85, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const normalMap = createNormalMapFromHeightCanvas(heightC, 2.8, maxAniso, 3, 3);

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = maxAniso;

  return { map, normalMap, roughnessMap };
}

function createCeilingMaps(maxAniso: number): {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;

  ctx.fillStyle = '#060406';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#484848';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dadada';
  rctx.fillRect(0, 0, size, size);

  const cell = 128;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      // Sunken damp plaster panel
      ctx.fillStyle = '#0c080a';
      ctx.fillRect(x + 12, y + 12, cell - 24, cell - 24);
      hctx.fillStyle = '#242424';
      hctx.fillRect(x + 12, y + 12, cell - 24, cell - 24);

      // Plaster cracks
      ctx.strokeStyle = 'rgba(3,2,4,0.75)';
      ctx.lineWidth = 1.5;
      hctx.strokeStyle = '#0b0b0b';
      hctx.lineWidth = 1.5;
      const cx = x + 30 + seededNoise(x, y, 3) * 60;
      const cy = y + 30 + seededNoise(x, y, 9) * 60;
      ctx.beginPath();
      hctx.beginPath();
      ctx.moveTo(cx, cy);
      hctx.moveTo(cx, cy);
      for (let s = 1; s <= 4; s++) {
        const nx = cx + (seededNoise(x + s, y, 5) - 0.5) * 44;
        const ny = cy + (seededNoise(x, y + s, 6) - 0.5) * 44;
        ctx.lineTo(nx, ny);
        hctx.lineTo(nx, ny);
      }
      ctx.stroke();
      hctx.stroke();

      // Heavy coffered dark oak beam border
      ctx.strokeStyle = '#180e0a';
      ctx.lineWidth = 14;
      ctx.strokeRect(x + 7, y + 7, cell - 14, cell - 14);
      hctx.strokeStyle = '#d4d4d4';
      hctx.lineWidth = 14;
      hctx.strokeRect(x + 7, y + 7, cell - 14, cell - 14);
      rctx.strokeStyle = '#9a9a9a';
      rctx.lineWidth = 14;
      rctx.strokeRect(x + 7, y + 7, cell - 14, cell - 14);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const normalMap = createNormalMapFromHeightCanvas(hc, 2.4, maxAniso, 3, 3);

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = maxAniso;

  return { map, normalMap, roughnessMap };
}

function createDarkTimberMaps(maxAniso: number, repeatX = 1, repeatY = 1): {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;

  ctx.fillStyle = '#170c08';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#a8a8a8';
  rctx.fillRect(0, 0, size, size);

  // Vertical gothic paneling + wood grain
  for (let i = 0; i < 64; i++) {
    const x = i * 4;
    const n = seededNoise(i, 2, 19);
    ctx.fillStyle = i % 2 === 0 ? `rgba(8,4,3,${0.25 + n * 0.25})` : `rgba(48,25,15,${0.12 + n * 0.14})`;
    ctx.fillRect(x, 0, 3, size);
    const hv = Math.round(95 + n * 70);
    hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hctx.fillRect(x, 0, 3, size);
    const rv = Math.round(135 + (1 - n) * 70);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(x, 0, 3, size);
  }
  // Vertical panel seams
  [32, 96, 160, 224].forEach((px) => {
    ctx.fillStyle = '#070403';
    ctx.fillRect(px, 0, 3, size);
    hctx.fillStyle = '#181818';
    hctx.fillRect(px, 0, 3, size);
  });

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const normalMap = createNormalMapFromHeightCanvas(hc, 2.2, maxAniso, repeatX, repeatY);

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = maxAniso;

  return { map, normalMap, roughnessMap };
}

function createGothicStoneMaps(maxAniso: number): {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;

  ctx.fillStyle = '#1d1e24';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#cfcfcf';
  rctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 4; row++) {
    const bw = 64;
    const bh = 64;
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const bx = col * bw + off;
      const by = row * bh;
      const n = seededNoise(col, row, 44);
      const v = Math.round(24 + n * 18);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 5})`;
      ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      const hv = Math.round(125 + n * 55);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);

      // Fine granite pitting
      for (let p = 0; p < 18; p++) {
        const px = bx + 4 + seededNoise(p, col, 71) * (bw - 8);
        const py = by + 4 + seededNoise(p, row, 72) * (bh - 8);
        ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.35)' : 'rgba(90,95,110,0.12)';
        ctx.fillRect(px, py, 3, 3);
        hctx.fillStyle = p % 2 === 0 ? '#505050' : '#a8a8a8';
        hctx.fillRect(px, py, 3, 3);
      }

      ctx.fillStyle = '#09090c';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillRect(bx, by, 3, bh);
      hctx.fillStyle = '#141414';
      hctx.fillRect(bx, by, bw, 3);
      hctx.fillRect(bx, by, 3, bh);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const normalMap = createNormalMapFromHeightCanvas(hc, 2.5, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAniso;

  return { map, normalMap, roughnessMap };
}

function createBookshelfMaps(maxAniso: number, highRes: boolean): {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = highRes ? 512 : 256;
  const scale = size / 512;

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;

  ctx.fillStyle = '#0d0605';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#121212';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#e5e5e5';
  rctx.fillRect(0, 0, size, size);

  const spineColors = [
    '#3d0c10',
    '#121d36',
    '#0b2117',
    '#361b09',
    '#211030',
    '#1f1f24',
    '#42200d',
    '#19120e',
    '#2e1911',
  ];
  const shelfRows = 5;
  const rowH = size / shelfRows;

  for (let r = 0; r < shelfRows; r++) {
    const sy = r * rowH;
    const shade = ctx.createLinearGradient(0, sy, 0, sy + rowH - 14 * scale);
    shade.addColorStop(0, '#040202');
    shade.addColorStop(0.45, '#0b0504');
    shade.addColorStop(1, '#140907');
    ctx.fillStyle = shade;
    ctx.fillRect(14 * scale, sy + 2 * scale, size - 28 * scale, rowH - 14 * scale);

    let bx = 18 * scale;
    let bookIdx = 0;
    while (bx < size - 28 * scale) {
      bookIdx++;
      const n = seededNoise(bookIdx, r, 88);
      if (n < 0.12) {
        bx += (22 + Math.floor(n * 140)) * scale;
        continue;
      }
      const bw = (13 + Math.floor(seededNoise(bookIdx, r, 11) * 14)) * scale;
      const bh = rowH * (0.56 + seededNoise(bookIdx, r, 22) * 0.27);
      const by = sy + rowH - 14 * scale - bh;
      const col = spineColors[Math.floor(seededNoise(bookIdx, r, 33) * spineColors.length)];

      // Rounded book spine shading + leather grain
      const sGrad = ctx.createLinearGradient(bx, 0, bx + bw - 2 * scale, 0);
      sGrad.addColorStop(0, '#070404');
      sGrad.addColorStop(0.22, col);
      sGrad.addColorStop(0.7, col);
      sGrad.addColorStop(1, '#050303');
      ctx.fillStyle = sGrad;
      ctx.fillRect(bx, by, bw - 2 * scale, bh);

      // Height & roughness per spine
      const hSpine = Math.round(115 + seededNoise(bookIdx, r, 41) * 45);
      hctx.fillStyle = `rgb(${hSpine},${hSpine},${hSpine})`;
      hctx.fillRect(bx, by, bw - 2 * scale, bh);
      hctx.fillStyle = '#262626';
      hctx.fillRect(bx + bw - 2.5 * scale, by, 2 * scale, bh);

      const rSpine = Math.round(135 + seededNoise(bookIdx, r, 51) * 65);
      rctx.fillStyle = `rgb(${rSpine},${rSpine},${rSpine})`;
      rctx.fillRect(bx, by, bw - 2 * scale, bh);

      // Tarnished gold foil bands & raised spine hubs
      if (seededNoise(bookIdx, r, 61) < 0.56) {
        ctx.fillStyle = 'rgba(196, 152, 62, 0.52)';
        ctx.fillRect(bx + 2 * scale, by + 9 * scale, bw - 6 * scale, 3 * scale);
        ctx.fillRect(bx + 2 * scale, by + bh - 12 * scale, bw - 6 * scale, 2.5 * scale);
        hctx.fillStyle = '#d2d2d2';
        hctx.fillRect(bx + 2 * scale, by + 9 * scale, bw - 6 * scale, 3 * scale);
        rctx.fillStyle = '#606060';
        rctx.fillRect(bx + 2 * scale, by + 9 * scale, bw - 6 * scale, 3 * scale);
      }

      bx += bw + 1.2 * scale;
    }

    // Top overhang cast shadow & dark oak shelf ledge
    const overhang = ctx.createLinearGradient(0, sy, 0, sy + 18 * scale);
    overhang.addColorStop(0, 'rgba(0,0,0,0.85)');
    overhang.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = overhang;
    ctx.fillRect(14 * scale, sy, size - 28 * scale, 18 * scale);

    ctx.fillStyle = '#1f1009';
    ctx.fillRect(0, sy + rowH - 14 * scale, size, 14 * scale);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, sy + rowH - 4 * scale, size, 4 * scale);

    hctx.fillStyle = '#e8e8e8';
    hctx.fillRect(0, sy + rowH - 14 * scale, size, 14 * scale);
    rctx.fillStyle = '#9e9e9e';
    rctx.fillRect(0, sy + rowH - 14 * scale, size, 14 * scale);
  }

  // Carved dark oak side stiles
  ctx.fillStyle = '#190c07';
  ctx.fillRect(0, 0, 14 * scale, size);
  ctx.fillRect(size - 14 * scale, 0, 14 * scale, size);
  hctx.fillStyle = '#f2f2f2';
  hctx.fillRect(0, 0, 14 * scale, size);
  hctx.fillRect(size - 14 * scale, 0, 14 * scale, size);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const normalMap = createNormalMapFromHeightCanvas(hc, 2.7, maxAniso);

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.anisotropy = maxAniso;

  return { map, normalMap, roughnessMap };
}

function createRugMaps(maxAniso: number): {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const hc = document.createElement('canvas');
  hc.width = size;
  hc.height = size;
  const hctx = hc.getContext('2d')!;

  ctx.fillStyle = '#1b060a';
  ctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#787878';
  hctx.fillRect(0, 0, size, size);

  // Ornate border frames
  ctx.strokeStyle = '#4a260f';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, size - 48, size - 48);
  hctx.strokeStyle = '#bcbcbc';
  hctx.lineWidth = 18;
  hctx.strokeRect(24, 24, size - 48, size - 48);

  ctx.strokeStyle = '#380b13';
  ctx.lineWidth = 6;
  ctx.strokeRect(54, 54, size - 108, size - 108);

  // Central diamond motif
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#5c3317';
  ctx.lineWidth = 8;
  ctx.strokeRect(-92, -92, 184, 184);
  ctx.fillStyle = '#290910';
  ctx.fillRect(-68, -68, 136, 136);
  ctx.restore();

  // Woven textile micro-threads
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(0,0,0,0.2)' : 'rgba(255,220,180,0.03)';
    ctx.fillRect(0, y, size, 1.5);
    hctx.fillStyle = y % 6 === 0 ? '#555555' : '#9a9a9a';
    hctx.fillRect(0, y, size, 1.5);
  }

  // Aged soot & wear smudges
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = 'rgba(6, 4, 6, 0.34)';
    ctx.beginPath();
    ctx.arc(seededNoise(i, 1, 91) * size, seededNoise(i, 2, 91) * size, 32, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const normalMap = createNormalMapFromHeightCanvas(hc, 1.8, maxAniso);
  return { map, normalMap };
}

function createCobwebTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(195, 200, 212, 0.24)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * Math.PI * 0.5) * 126, Math.sin(t * Math.PI * 0.5) * 126);
    ctx.stroke();
  }
  for (let r = 20; r <= 116; r += 20) {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 0.5;
      const rr = r * (i % 2 === 0 ? 1 : 0.86);
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBloodStainTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 52);
  grad.addColorStop(0, 'rgba(48, 3, 6, 0.92)');
  grad.addColorStop(0.55, 'rgba(34, 3, 5, 0.55)');
  grad.addColorStop(1, 'rgba(18, 2, 3, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(64, 64, 46, 36, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(44, 3, 5, 0.78)';
  ctx.beginPath();
  ctx.arc(98, 86, 8, 0, Math.PI * 2);
  ctx.arc(30, 42, 5, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDustSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(215, 220, 232, 0.8)');
  grad.addColorStop(0.45, 'rgba(165, 172, 190, 0.25)');
  grad.addColorStop(1, 'rgba(165, 172, 190, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMistSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(24, 28, 38, 0.34)');
  grad.addColorStop(0.5, 'rgba(14, 16, 24, 0.16)');
  grad.addColorStop(1, 'rgba(8, 10, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlashlightGoboTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 256, 256);

  // Realistic flashlight reflector beam profile: hot core + optical halo ring + dark falloff
  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255, 248, 234, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 234, 198, 0.88)');
  grad.addColorStop(0.52, 'rgba(210, 194, 168, 0.36)');
  grad.addColorStop(0.68, 'rgba(235, 224, 200, 0.44)');
  grad.addColorStop(0.84, 'rgba(130, 134, 148, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildBookMesh(): {
  grp: THREE.Group;
  hitMesh: THREE.Mesh;
  coverMat: THREE.MeshStandardMaterial;
  runeMat: THREE.MeshStandardMaterial;
} {
  const grp = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x4f0d0d,
    emissive: 0x220404,
    emissiveIntensity: 0.32,
    roughness: 0.42,
    metalness: 0.2,
  });
  const pagesMat = new THREE.MeshStandardMaterial({
    color: 0xc8b68e,
    emissive: 0x1c0f05,
    emissiveIntensity: 0.12,
    roughness: 0.86,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xd9a036,
    emissive: 0x8f4e08,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.82,
  });
  const hitMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    transparent: true,
    opacity: 0,
  });

  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.68), coverMat);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.68, 8), coverMat);
  spine.rotation.x = Math.PI / 2;
  spine.position.x = -0.25;
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.61), pagesMat);
  const sigil = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.2), runeMat);
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.105, 0.09), runeMat);
  clasp.position.x = 0.25;

  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.15, 1.25), hitMat);
  hitMesh.position.set(0, 0.15, 0);

  grp.add(cover, spine, pages, sigil, clasp, hitMesh);
  return { grp, hitMesh, coverMat, runeMat };
}

function buildStalkerMesh(): { grp: THREE.Group; tendrils: THREE.Mesh[]; head: THREE.Mesh } {
  const grp = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x040406,
    roughness: 0.9,
    metalness: 0.06,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x08070b,
    roughness: 0.94,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xbfc8d4,
    emissive: 0x090f1d,
    emissiveIntensity: 0.16,
    roughness: 0.44,
  });
  const eyeHollowMat = new THREE.MeshStandardMaterial({ color: 0x010102, roughness: 0.98 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x3b0707, roughness: 0.68 });
  const shadowPoolMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });

  // Creeping darkness pool under feet
  const shadowPool = new THREE.Mesh(new THREE.CircleGeometry(1.25, 16), shadowPoolMat);
  shadowPool.rotation.x = -Math.PI / 2;
  shadowPool.position.y = 0.025;

  // Long skeletal legs
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.068, 1.58, 8), suitMat);
  legL.position.set(-0.18, 0.78, 0);
  const legR = legL.clone();
  legR.position.x = 0.18;

  // Gaunt elongated coat torso & tattered lower tails
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.34, 0.34), suitMat);
  torso.position.set(0, 2.04, 0);
  const coatTailL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 0.08), coatMat);
  coatTailL.position.set(-0.18, 1.22, -0.14);
  coatTailL.rotation.x = 0.12;
  const coatTailR = coatTailL.clone();
  coatTailR.position.x = 0.18;

  // Shoulders & neck
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.2, 0.36), coatMat);
  shoulders.position.set(0, 2.64, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.11, 0.25, 8), skinMat);
  neck.position.set(0, 2.76, 0.02);

  // Blood-darkened tie
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.04), tieMat);
  tie.position.set(0, 2.12, 0.18);

  // Pale faceless skull head with deep sunken sockets
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), skinMat);
  head.scale.set(0.82, 1.28, 0.9);
  head.position.set(0, 3.0, 0.04);

  const socketL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeHollowMat);
  socketL.scale.set(1.15, 0.85, 0.45);
  socketL.position.set(-0.085, 3.02, 0.215);
  const socketR = socketL.clone();
  socketR.position.x = 0.085;

  // Unnaturally long arms + multi-clawed skeletal hands
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.048, 1.76, 8), suitMat);
  armL.position.set(-0.5, 1.82, 0.1);
  armL.rotation.z = 0.07;
  armL.rotation.x = -0.1;
  const armR = armL.clone();
  armR.position.x = 0.5;
  armR.rotation.z = -0.07;

  const clawGeo = new THREE.ConeGeometry(0.025, 0.34, 5);
  [-0.56, 0.56].forEach((hx, sideIdx) => {
    for (let f = -1; f <= 1; f++) {
      const claw = new THREE.Mesh(clawGeo, skinMat);
      claw.rotation.x = Math.PI - 0.15;
      claw.rotation.z = (sideIdx === 0 ? 1 : -1) * 0.08 + f * 0.16;
      claw.position.set(hx + f * 0.04, 0.86, 0.22);
      grp.add(claw);
    }
  });

  // Articulated writhing shadow tendrils
  const tendrils: THREE.Mesh[] = [];
  for (let i = -3; i <= 3; i++) {
    const tendril = new THREE.Mesh(new THREE.ConeGeometry(0.055, 1.72, 6), suitMat);
    tendril.position.set(i * 0.21, 2.25 + (3 - Math.abs(i)) * 0.08, -0.2);
    tendril.rotation.z = i * 0.26;
    tendril.rotation.x = -0.42;
    tendril.userData.baseRotZ = tendril.rotation.z;
    tendril.userData.phase = i * 1.1;
    tendrils.push(tendril);
    grp.add(tendril);
  }

  grp.add(
    shadowPool, legL, legR, torso, coatTailL, coatTailR, shoulders, neck, tie,
    head, socketL, socketR, armL, armR
  );
  return { grp, tendrils, head };
}


function buildCaretakerGhostMesh(): { grp: THREE.Group; tendrils: THREE.Mesh[]; head: THREE.Mesh } {
  const grp = new THREE.Group();
  const ghostMat = new THREE.MeshStandardMaterial({
    color: 0x9db9b3,
    emissive: 0x234a46,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.72,
    roughness: 0.42,
    depthWrite: false,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x182322,
    emissive: 0x071211,
    transparent: true,
    opacity: 0.82,
    roughness: 0.65,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0xcbd9d3,
    emissive: 0x497d72,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.78,
    roughness: 0.35,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xc5fff0 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x9a895b, metalness: 0.8, roughness: 0.3 });

  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.15, 12), ghostMat);
  robe.position.y = 1.22;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.55, 0.75, 10), ghostMat);
  torso.position.y = 2.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), faceMat);
  head.scale.set(0.82, 1.15, 0.9);
  head.position.set(0, 2.65, 0.03);

  // A janitor's cap, key ring and mop make the apparition recognizable.
  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.045, 12), trimMat);
  capBrim.position.set(0, 2.92, 0.02);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.18, 12), trimMat);
  capTop.position.set(0, 3.025, 0.02);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
  eyeL.position.set(-0.09, 2.67, 0.25);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;

  const mopHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.65, 6), metalMat);
  mopHandle.position.set(0.82, 1.18, 0.02);
  mopHandle.rotation.z = -0.16;
  const mopHead = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.22), ghostMat);
  mopHead.position.set(0.96, 0.34, 0.02);
  mopHead.rotation.z = -0.16;
  const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12), metalMat);
  keyRing.position.set(-0.38, 1.88, 0.27);
  const key = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.035), metalMat);
  key.position.set(-0.5, 1.67, 0.27);
  key.rotation.z = -0.2;

  const tendrils: THREE.Mesh[] = [];
  for (let i = -2; i <= 2; i++) {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.1, 6), ghostMat);
    tail.position.set(i * 0.21, 0.48, -0.13);
    tail.rotation.z = i * 0.22;
    tail.userData.baseRotZ = tail.rotation.z;
    tail.userData.phase = i * 0.9;
    tendrils.push(tail);
  }

  grp.add(robe, torso, head, capBrim, capTop, eyeL, eyeR, mopHandle, mopHead, keyRing, key, ...tendrils);
  return { grp, tendrils, head };
}

const HorrorPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uDanger: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uDanger;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);

      // Subtle horror chromatic aberration at edges when danger rises
      float ca = (0.0008 + uDanger * 0.0045) * dist;
      float r = texture2D(tDiffuse, vUv - dir * ca).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv + dir * ca).b;
      vec3 col = vec3(r, g, b);

      // Cold moody shadow grade & slight contrast deepen
      col = mix(col, col * col * 1.18, 0.16);
      col *= vec3(0.98, 0.97, 1.02);

      // Subtle film grain
      float grain = (rand(vUv * 512.0 + fract(uTime * 17.3)) - 0.5) * (0.035 + uDanger * 0.045);
      col += grain;

      // Moody radial vignette
      float vig = smoothstep(0.92, 0.28, dist * (1.12 + uDanger * 0.18));
      col *= mix(0.45, 1.0, vig);

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export const SlenderLibraryGame: React.FC<SlenderLibraryGameProps> = ({
  t,
  controlMode = 'touch',
  pauseLabel = 'Pause',
  resumeLabel = 'Resume',
  onBack,
  onRecordResult,
  lilyEscapeCopy,
}) => {
  const isLilyEscape = Boolean(lilyEscapeCopy);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const endModalRef = useRef<HTMLDivElement | null>(null);
  const [runSeed, setRunSeed] = useState(0);
  const [paused, setPaused] = useState(isLilyEscape);
  const [introOpen, setIntroOpen] = useState(isLilyEscape);
  const [webglError, setWebglError] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const onRecordResultRef = useRef(onRecordResult);
  onRecordResultRef.current = onRecordResult;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  const [hud, setHud] = useState({
    books: 0,
    booksGoal: BOOKS_GOAL,
    stamina: 100,
    flashlightOn: true,
    dangerLevel: 0,
    stalkerActive: false,
    aimedAtBook: false,
    flickering: false,
    status: 'playing' as 'playing' | 'won' | 'lost',
    elapsedSec: 0,
  });

  const touchControlRef = useRef({
    moveX: 0,
    moveZ: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
    sprint: false,
    grabQueued: false,
    flashlightToggleQueued: false,
  });

  const { layout, isLandscapePhone, isTouchDevice } = useViewportLayout();
  const ds = useDualScreen();
  const gamepadConnected = useGamepadConnected();
  const [keyboardActive, setKeyboardActive] = useState(controlMode === 'keyboard');

  useEffect(() => {
    if (controlMode === 'keyboard') {
      setKeyboardActive(true);
    } else if (controlMode === 'touch') {
      setKeyboardActive(false);
    }
  }, [controlMode]);

  const showTouchControls =
    controlMode !== 'keyboard' &&
    controlMode !== 'gamepad' &&
    !gamepadConnected &&
    !keyboardActive &&
    (isTouchDevice || layout !== 'pc');
  const isTouchInputRef = useRef(showTouchControls);
  isTouchInputRef.current = showTouchControls;

  const handleBack = useCallback(() => {
    soundEngine.stopSlenderTerror();
    onBackRef.current();
  }, []);

  const handleRestart = useCallback(() => {
    soundEngine.stopSlenderTerror();
    setIntroOpen(false);
    setPaused(false);
    setWebglError(false);
    setHud({ books: 0, booksGoal: BOOKS_GOAL, stamina: 100, flashlightOn: true, dangerLevel: 0, stalkerActive: false, aimedAtBook: false, flickering: false, status: 'playing', elapsedSec: 0 });
    setRunSeed((s) => s + 1);
  }, []);

  const handleStartLilyEscape = useCallback(() => {
    setIntroOpen(false);
    setPaused(false);
  }, []);

  useGamepadNav({
    active: introOpen || (hud.status !== 'playing' && !paused),
    containerRef: endModalRef,
    onBack: handleBack,
    onStart: introOpen ? handleStartLilyEscape : handleRestart,
  });

  useEffect(() => {
    if (paused) {
      soundEngine.stopSlenderTerror();
      touchControlRef.current.moveX = 0;
      touchControlRef.current.moveZ = 0;
      touchControlRef.current.lookDeltaX = 0;
      touchControlRef.current.lookDeltaY = 0;
      touchControlRef.current.sprint = false;
      touchControlRef.current.grabQueued = false;
      touchControlRef.current.flashlightToggleQueued = false;
      lookTouchRef.current = null;
      movePadRef.current = null;
      try {
        if (document.pointerLockElement) document.exitPointerLock?.();
      } catch {}
    }
  }, [paused]);

  useEffect(() => {
    return subscribeDualScreenCommands((cmd) => {
      if (cmd.type !== 'minigame_action' || cmd.minigame !== 'slender_library') return;
      if (cmd.action === 'pause') {
        setPaused((p) => !p);
      } else if (cmd.action === 'restart') {
        handleRestart();
      } else if (cmd.action === 'back') {
        handleBack();
      } else if (cmd.action === 'move') {
        touchControlRef.current.moveX = THREE.MathUtils.clamp(cmd.dx ?? 0, -1, 1);
        touchControlRef.current.moveZ = THREE.MathUtils.clamp(cmd.dy ?? 0, -1, 1);
      } else if (cmd.action === 'look') {
        touchControlRef.current.lookDeltaX += cmd.dx ?? 0;
        touchControlRef.current.lookDeltaY += cmd.dy ?? 0;
      } else if (cmd.action === 'grab') {
        touchControlRef.current.grabQueued = true;
      } else if (cmd.action === 'flashlight') {
        touchControlRef.current.flashlightToggleQueued = true;
      } else if (cmd.action === 'sprint') {
        touchControlRef.current.sprint = Boolean(cmd.value);
      }
    });
  }, [handleBack, handleRestart]);

  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    const lang = readLastDualScreenState()?.language ?? 'pt-PT';
    publishDualScreenState({
      ts: Date.now(),
      language: lang,
      screen: 'MINIGAME_PLAY',
      minigame: {
        id: 'slender_library',
        paused,
        ended: hud.status !== 'playing',
        title: t.cards.slender_library.title,
        slenderDanger: hud.stalkerActive && hud.dangerLevel > 28,
        slenderFlashlightOn: hud.flashlightOn,
        slenderBooks: hud.books,
        stats: [
          { label: t.slender.books, value: `${hud.books}/${hud.booksGoal}`, tone: 'amber' },
          { label: t.slender.stamina, value: `${hud.stamina}%`, tone: 'cyan' },
        ],
      },
    });
  }, [ds.externalDisplayActive, hud, paused, t]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const booksGoal = BOOKS_GOAL;

    touchControlRef.current = {
      moveX: 0,
      moveZ: 0,
      lookDeltaX: 0,
      lookDeltaY: 0,
      sprint: false,
      grabQueued: false,
      flashlightToggleQueued: false,
    };
    setHud({
      books: 0,
      booksGoal,
      stamina: 100,
      flashlightOn: true,
      dangerLevel: 0,
      stalkerActive: false,
      aimedAtBook: false,
      flickering: false,
      status: 'playing',
      elapsedSec: 0,
    });

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);

    setWebglError(false);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }
    const isSoftwareGl = (() => {
      try {
        const gl = renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.margin = '0 auto';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x010102);
    const fog = new THREE.FogExp2(0x010102, 0.088);
    scene.fog = fog;

    // Minimal IBL reflection environment so dark corners stay pitch black while metals/wood catch gleams
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.046;
      roomEnv.dispose();
    }

    const aspect0 = width / height;
    const initFov = aspect0 < 0.78 ? 86 : aspect0 < 1 ? 78 : 70;
    const camera = new THREE.PerspectiveCamera(initFov, aspect0, 0.14, 65);

    // Oppressive dark cold night fill + Dual Realistic Flashlight + Pooled Candlelights
    const ambient = new THREE.HemisphereLight(0x101729, 0x020103, 0.052);
    scene.add(ambient);

    const flashGoboTex = createFlashlightGoboTexture();
    const flashlight = new THREE.SpotLight(0xffe5bd, 58, 36, Math.PI / 5.4, 0.65, 1.45);
    flashlight.map = flashGoboTex;
    if (!isSoftwareGl) {
      flashlight.castShadow = true;
      flashlight.shadow.mapSize.set(2048, 2048);
      flashlight.shadow.camera.near = 0.3;
      flashlight.shadow.camera.far = 36;
      flashlight.shadow.bias = -0.00025;
      flashlight.shadow.normalBias = 0.018;
      flashlight.shadow.radius = 2.4;
    }
    const flashSpill = new THREE.SpotLight(0x9fb0cc, 5.5, 20, Math.PI / 3.0, 0.96, 1.8);
    const flashTarget = new THREE.Object3D();
    scene.add(flashlight, flashSpill, flashTarget);
    flashlight.target = flashTarget;
    flashSpill.target = flashTarget;

    // Subtle volumetric cone beam attached cleanly to torch lens
    const beamConeGeo = new THREE.ConeGeometry(2.3, 8.5, 18, 1, true);
    beamConeGeo.translate(0, -4.25, 0);
    beamConeGeo.rotateX(Math.PI / 2);
    const beamConeMat = new THREE.MeshBasicMaterial({
      color: 0xfde4b0,
      transparent: true,
      opacity: 0.024,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beamCone = new THREE.Mesh(beamConeGeo, beamConeMat);
    scene.add(beamCone);

    // Minimal close-range sensory spill when torch is off
    const closeFill = new THREE.PointLight(0x283548, 0.22, 2.8, 2.0);
    scene.add(closeFill);

    // Pool of 4 warm flickering candle PointLights assigned dynamically to closest active candles
    const candleLightPool = Array.from({ length: 4 }, () => {
      const pl = new THREE.PointLight(0xff8438, 0, 5.4, 2.2);
      scene.add(pl);
      return pl;
    });

    // Floating dust & ash spores particle cloud + creeping ground-level cold mist
    const dustTex = createDustSpriteTexture();
    const DUST_COUNT = 280;
    const dustPositions = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 26;
      dustPositions[i * 3 + 1] = 0.25 + Math.random() * 5.0;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 26;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0x9ca3af,
      size: 0.085,
      map: dustTex,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    const mistTex = createMistSpriteTexture();
    const MIST_COUNT = 75;
    const mistPositions = new Float32Array(MIST_COUNT * 3);
    for (let i = 0; i < MIST_COUNT; i++) {
      mistPositions[i * 3] = (Math.random() - 0.5) * 28;
      mistPositions[i * 3 + 1] = 0.16 + Math.random() * 0.55;
      mistPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
    const mistMat = new THREE.PointsMaterial({
      color: 0x64748b,
      size: 3.4,
      map: mistTex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    scene.add(mistPoints);

    // Realistic PBR Procedural Maps with tangent-space normal maps & micro-roughness
    const floorMaps = createWoodFloorMaps(maxAniso, !isSoftwareGl);
    const ceilingMaps = createCeilingMaps(maxAniso);
    const timberMaps = createDarkTimberMaps(maxAniso, 1, 2);
    const stoneMaps = createGothicStoneMaps(maxAniso);
    const shelfMaps = createBookshelfMaps(maxAniso, !isSoftwareGl);
    const rugMaps = createRugMaps(maxAniso);
    const cobwebTex = createCobwebTexture();
    const bloodTex = createBloodStainTexture();

    const floorGeo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorMaps.map,
      normalMap: floorMaps.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: floorMaps.roughnessMap,
      roughness: 0.86,
      metalness: 0.05,
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      map: ceilingMaps.map,
      normalMap: ceilingMaps.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: ceilingMaps.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    });
    const shelfGeo = new THREE.BoxGeometry(1.1, 4.3, 4.6);
    const shelfTrimGeo = new THREE.BoxGeometry(1.26, 0.2, 4.76);
    const shelfBaseGeo = new THREE.BoxGeometry(1.2, 0.16, 4.7);
    const shelfMat = new THREE.MeshStandardMaterial({
      map: shelfMaps.map,
      normalMap: shelfMaps.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: shelfMaps.roughnessMap,
      roughness: 0.82,
      metalness: 0.06,
    });
    const pillarGeo = new THREE.BoxGeometry(0.92, 6.2, 0.92);
    const pillarPlinthGeo = new THREE.BoxGeometry(1.18, 0.44, 1.18);
    const pillarCapGeo = new THREE.BoxGeometry(1.18, 0.36, 1.18);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x8f827a,
      map: timberMaps.map,
      normalMap: timberMaps.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: timberMaps.roughnessMap,
      roughness: 0.82,
      metalness: 0.05,
    });
    const oakMat = new THREE.MeshStandardMaterial({
      color: 0xa69488,
      map: timberMaps.map,
      normalMap: timberMaps.normalMap,
      roughnessMap: timberMaps.roughnessMap,
      roughness: 0.78,
      metalness: 0.05,
    });
    const mahoganyMat = new THREE.MeshStandardMaterial({
      color: 0xb57c68,
      map: timberMaps.map,
      normalMap: timberMaps.normalMap,
      roughnessMap: timberMaps.roughnessMap,
      roughness: 0.6,
      metalness: 0.08,
    });
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x330710, roughness: 0.95 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.44, metalness: 0.84 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0x996d24, roughness: 0.3, metalness: 0.88 });
    const emeraldLampMat = new THREE.MeshStandardMaterial({
      color: 0x10572c,
      emissive: 0x052e16,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.12,
    });
    const parchmentMat = new THREE.MeshStandardMaterial({
      color: 0xb0a07f,
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x8d919b,
      map: stoneMaps.map,
      normalMap: stoneMaps.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: stoneMaps.roughnessMap,
      roughness: 0.9,
      metalness: 0.04,
    });
    const crateMat = new THREE.MeshStandardMaterial({
      color: 0x968172,
      map: timberMaps.map,
      normalMap: timberMaps.normalMap,
      roughness: 0.9,
    });
    const globeMat = new THREE.MeshStandardMaterial({ color: 0x122238, roughness: 0.52, metalness: 0.16 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x89b4eb,
      transparent: true,
      opacity: 0.2,
      roughness: 0.12,
      metalness: 0.28,
      depthWrite: false,
    });
    const rugMat = new THREE.MeshStandardMaterial({
      map: rugMaps.map,
      normalMap: rugMaps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const cobwebMat = new THREE.MeshBasicMaterial({
      map: cobwebTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bloodMat = new THREE.MeshStandardMaterial({
      map: bloodTex,
      transparent: true,
      roughness: 0.28,
      metalness: 0.08,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd08a });
    const waxMat = new THREE.MeshStandardMaterial({ color: 0xa69b84, roughness: 0.72 });
    const spineMats = [
      new THREE.MeshStandardMaterial({ color: 0x450e0e, roughness: 0.68 }),
      new THREE.MeshStandardMaterial({ color: 0x14203d, roughness: 0.68 }),
      new THREE.MeshStandardMaterial({ color: 0x0f301e, roughness: 0.68 }),
    ];

    // Shared Furniture & Gothic Architectural Geometries
    const rugGeo = new THREE.PlaneGeometry(5.8, 5.8);
    const decalGeo = new THREE.PlaneGeometry(2.2, 2.2);
    const pageGeo = new THREE.PlaneGeometry(0.32, 0.42);
    const cobwebGeo = new THREE.PlaneGeometry(2.2, 2.2);
    const deskTopGeo = new THREE.BoxGeometry(2.1, 0.12, 1.15);
    const deskLegGeo = new THREE.BoxGeometry(0.12, 0.76, 0.12);
    const lampStemGeo = new THREE.CylinderGeometry(0.05, 0.09, 0.36, 8);
    const lampShadeGeo = new THREE.BoxGeometry(0.32, 0.16, 0.2);
    const chairSeatGeo = new THREE.BoxGeometry(0.86, 0.24, 0.84);
    const chairBackGeo = new THREE.BoxGeometry(0.86, 0.78, 0.18);
    const chairArmGeo = new THREE.BoxGeometry(0.16, 0.34, 0.78);
    const sideTableGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12);
    const sideStemGeo = new THREE.CylinderGeometry(0.08, 0.18, 0.66, 8);
    const cartFrameGeo = new THREE.BoxGeometry(1.4, 0.08, 0.72);
    const cartHandleGeo = new THREE.BoxGeometry(0.08, 0.92, 0.72);
    const wheelGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10);
    const bookPropGeo = new THREE.BoxGeometry(0.28, 0.08, 0.38);
    const ladderRailGeo = new THREE.BoxGeometry(0.07, 4.1, 0.07);
    const ladderRungGeo = new THREE.BoxGeometry(0.56, 0.05, 0.06);
    const vitrineBaseGeo = new THREE.BoxGeometry(1.1, 1.05, 1.1);
    const vitrineGlassGeo = new THREE.BoxGeometry(0.94, 0.78, 0.94);
    const artifactGeo = new THREE.OctahedronGeometry(0.18, 0);
    const crateGeo = new THREE.BoxGeometry(0.95, 0.78, 0.95);
    const pedestalGeo = new THREE.BoxGeometry(0.82, 1.15, 0.82);
    const bustHeadGeo = new THREE.SphereGeometry(0.2, 10, 10);
    const bustBodyGeo = new THREE.CylinderGeometry(0.15, 0.24, 0.35, 8);
    const globeStandGeo = new THREE.CylinderGeometry(0.09, 0.28, 1.05, 10);
    const globeSphereGeo = new THREE.SphereGeometry(0.36, 14, 14);
    const globeRingGeo = new THREE.TorusGeometry(0.42, 0.025, 8, 24);
    const candleStandGeo = new THREE.CylinderGeometry(0.05, 0.22, 1.7, 8);
    const candleCrossGeo = new THREE.BoxGeometry(0.68, 0.05, 0.05);
    const waxBodyGeo = new THREE.CylinderGeometry(0.04, 0.045, 0.18, 6);
    const candleTipGeo = new THREE.ConeGeometry(0.032, 0.09, 6);
    const chandChainGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6);
    const chandRingGeo = new THREE.TorusGeometry(1.05, 0.05, 8, 20);
    const chandSpokeGeo = new THREE.BoxGeometry(2.1, 0.04, 0.04);
    const archPillarGeo = new THREE.BoxGeometry(0.58, 5.2, 0.68);
    const archTopGeo = new THREE.BoxGeometry(6.8, 0.72, 0.68);
    const archCorbelGeo = new THREE.BoxGeometry(0.45, 1.15, 0.56);
    const archKeystoneGeo = new THREE.BoxGeometry(0.62, 0.88, 0.76);

    const sharedGeos: THREE.BufferGeometry[] = [
      floorGeo, shelfGeo, shelfTrimGeo, shelfBaseGeo, pillarGeo, pillarPlinthGeo, pillarCapGeo,
      rugGeo, decalGeo, pageGeo, cobwebGeo, deskTopGeo, deskLegGeo,
      lampStemGeo, lampShadeGeo, chairSeatGeo, chairBackGeo, chairArmGeo,
      sideTableGeo, sideStemGeo, cartFrameGeo, cartHandleGeo, wheelGeo,
      bookPropGeo, ladderRailGeo, ladderRungGeo, vitrineBaseGeo, vitrineGlassGeo,
      artifactGeo, crateGeo, pedestalGeo, bustHeadGeo, bustBodyGeo,
      globeStandGeo, globeSphereGeo, globeRingGeo, candleStandGeo,
      candleCrossGeo, waxBodyGeo, candleTipGeo, chandChainGeo, chandRingGeo, chandSpokeGeo,
      archPillarGeo, archTopGeo, archCorbelGeo, archKeystoneGeo, beamConeGeo, dustGeo, mistGeo,
    ];
    const sharedMats: THREE.Material[] = [
      floorMat, ceilingMat, shelfMat, pillarMat, oakMat, mahoganyMat, velvetMat,
      ironMat, brassMat, emeraldLampMat, parchmentMat, stoneMat, crateMat,
      globeMat, glassMat, rugMat, cobwebMat, bloodMat, flameMat, waxMat,
      beamConeMat, dustMat, mistMat, ...spineMats,
    ];
    const sharedTexs: THREE.Texture[] = [
      flashGoboTex,
      floorMaps.map, floorMaps.normalMap, floorMaps.roughnessMap,
      ceilingMaps.map, ceilingMaps.normalMap, ceilingMaps.roughnessMap,
      timberMaps.map, timberMaps.normalMap, timberMaps.roughnessMap,
      stoneMaps.map, stoneMaps.normalMap, stoneMaps.roughnessMap,
      shelfMaps.map, shelfMaps.normalMap, shelfMaps.roughnessMap,
      rugMaps.map, rugMaps.normalMap,
      cobwebTex, bloodTex, dustTex, mistTex,
    ];

    // GPU Post-Processing Pipeline (Composer + subtle bloom + gothic film grade & vignette)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let horrorPass: ShaderPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.26, 0.42, 0.88);
      composer.addPass(bloomPass);
      horrorPass = new ShaderPass(HorrorPostShader);
      composer.addPass(horrorPass);
      composer.addPass(new OutputPass());
    }

    const addStudyDesk = (grp: THREE.Group, lx: number, lz: number, rotY: number) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      unit.rotation.y = rotY;
      const top = new THREE.Mesh(deskTopGeo, mahoganyMat);
      top.position.y = 0.82;
      unit.add(top);
      [
        [-0.92, -0.45],
        [0.92, -0.45],
        [-0.92, 0.45],
        [0.92, 0.45],
      ].forEach(([dx, dz]) => {
        const leg = new THREE.Mesh(deskLegGeo, oakMat);
        leg.position.set(dx, 0.38, dz);
        unit.add(leg);
      });
      const stem = new THREE.Mesh(lampStemGeo, brassMat);
      stem.position.set(-0.62, 1.05, -0.25);
      const shade = new THREE.Mesh(lampShadeGeo, emeraldLampMat);
      shade.position.set(-0.62, 1.24, -0.25);
      const ledger = new THREE.Mesh(bookPropGeo, parchmentMat);
      ledger.scale.set(1.3, 0.5, 1.1);
      ledger.position.set(0.12, 0.9, 0.08);
      const stackA = new THREE.Mesh(bookPropGeo, spineMats[0]);
      stackA.position.set(0.65, 0.92, -0.15);
      const stackB = new THREE.Mesh(bookPropGeo, spineMats[1]);
      stackB.position.set(0.65, 1.0, -0.15);
      stackB.rotation.y = 0.25;
      unit.add(stem, shade, ledger, stackA, stackB);
      grp.add(unit);
    };

    const addReadingCorner = (grp: THREE.Group, lx: number, lz: number, rotY: number, tipped = false) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      unit.rotation.y = rotY;
      const chair = new THREE.Group();
      const seat = new THREE.Mesh(chairSeatGeo, velvetMat);
      seat.position.set(-0.35, 0.34, 0);
      const back = new THREE.Mesh(chairBackGeo, velvetMat);
      back.position.set(-0.35, 0.72, -0.34);
      const armL = new THREE.Mesh(chairArmGeo, oakMat);
      armL.position.set(-0.75, 0.52, 0);
      const armR = new THREE.Mesh(chairArmGeo, oakMat);
      armR.position.set(0.05, 0.52, 0);
      chair.add(seat, back, armL, armR);
      if (tipped) {
        chair.rotation.z = 0.28;
        chair.position.y = 0.14;
      }
      const sTop = new THREE.Mesh(sideTableGeo, mahoganyMat);
      sTop.position.set(0.7, 0.68, 0.15);
      const sLeg = new THREE.Mesh(sideStemGeo, oakMat);
      sLeg.position.set(0.7, 0.33, 0.15);
      const wax = new THREE.Mesh(waxBodyGeo, waxMat);
      wax.position.set(0.7, 0.81, 0.15);
      const candle = new THREE.Mesh(candleTipGeo, flameMat);
      candle.position.set(0.7, 0.94, 0.15);
      unit.add(chair, sTop, sLeg, wax, candle);
      grp.add(unit);
    };

    const addBookCart = (grp: THREE.Group, lx: number, lz: number, rotY: number) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      unit.rotation.y = rotY;
      const bTray = new THREE.Mesh(cartFrameGeo, mahoganyMat);
      bTray.position.y = 0.32;
      const tTray = new THREE.Mesh(cartFrameGeo, mahoganyMat);
      tTray.position.y = 0.84;
      const hL = new THREE.Mesh(cartHandleGeo, oakMat);
      hL.position.set(-0.68, 0.52, 0);
      const hR = new THREE.Mesh(cartHandleGeo, oakMat);
      hR.position.set(0.68, 0.52, 0);
      unit.add(bTray, tTray, hL, hR);
      [
        [-0.55, -0.28],
        [0.55, -0.28],
        [-0.55, 0.28],
        [0.55, 0.28],
      ].forEach(([wx, wz]) => {
        const wh = new THREE.Mesh(wheelGeo, ironMat);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(wx, 0.12, wz);
        unit.add(wh);
      });
      for (let b = 0; b < 4; b++) {
        const bk = new THREE.Mesh(bookPropGeo, spineMats[b % spineMats.length]);
        bk.position.set(-0.36 + b * 0.24, 0.94, 0);
        bk.rotation.y = (b % 2 === 0 ? 1 : -1) * 0.15;
        unit.add(bk);
      }
      grp.add(unit);
    };

    const addDisplayVitrine = (grp: THREE.Group, lx: number, lz: number) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      const base = new THREE.Mesh(vitrineBaseGeo, mahoganyMat);
      base.position.y = 0.52;
      const glass = new THREE.Mesh(vitrineGlassGeo, glassMat);
      glass.position.y = 1.44;
      glass.renderOrder = 2;
      const relic = new THREE.Mesh(artifactGeo, brassMat);
      relic.position.y = 1.32;
      unit.add(base, glass, relic);
      grp.add(unit);
    };

    const addGlobeStand = (grp: THREE.Group, lx: number, lz: number) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      const stand = new THREE.Mesh(globeStandGeo, mahoganyMat);
      stand.position.y = 0.52;
      const ring = new THREE.Mesh(globeRingGeo, brassMat);
      ring.position.y = 1.38;
      ring.rotation.z = 0.35;
      const sphere = new THREE.Mesh(globeSphereGeo, globeMat);
      sphere.position.y = 1.38;
      unit.add(stand, ring, sphere);
      grp.add(unit);
    };

    const addCandelabra = (grp: THREE.Group, lx: number, lz: number) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      const pole = new THREE.Mesh(candleStandGeo, ironMat);
      pole.position.y = 0.85;
      const arm = new THREE.Mesh(candleCrossGeo, ironMat);
      arm.position.y = 1.65;
      unit.add(pole, arm);
      [-0.28, 0, 0.28].forEach((cx, idx) => {
        const yOff = idx === 1 ? 1.75 : 1.67;
        const wax = new THREE.Mesh(waxBodyGeo, waxMat);
        wax.position.set(cx, yOff, 0);
        const tip = new THREE.Mesh(candleTipGeo, flameMat);
        tip.position.set(cx, yOff + 0.13, 0);
        unit.add(wax, tip);
      });
      grp.add(unit);
    };

    const addCrateStack = (grp: THREE.Group, lx: number, lz: number, rotY: number) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      unit.rotation.y = rotY;
      const c1 = new THREE.Mesh(crateGeo, crateMat);
      c1.position.y = 0.39;
      const b1 = new THREE.Mesh(bookPropGeo, spineMats[0]);
      b1.position.set(-0.14, 0.82, 0.08);
      const b2 = new THREE.Mesh(bookPropGeo, spineMats[2]);
      b2.position.set(0.18, 0.82, -0.1);
      b2.rotation.y = 0.4;
      unit.add(c1, b1, b2);
      grp.add(unit);
    };

    const addBustPedestal = (grp: THREE.Group, lx: number, lz: number) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      const ped = new THREE.Mesh(pedestalGeo, stoneMat);
      ped.position.y = 0.57;
      const body = new THREE.Mesh(bustBodyGeo, stoneMat);
      body.position.y = 1.32;
      const head = new THREE.Mesh(bustHeadGeo, stoneMat);
      head.position.y = 1.66;
      unit.add(ped, body, head);
      grp.add(unit);
    };

    const addLeaningLadder = (grp: THREE.Group, lx: number, lz: number, rotY: number) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      unit.rotation.y = rotY;
      const tilt = new THREE.Group();
      tilt.rotation.x = 0.26;
      const rL = new THREE.Mesh(ladderRailGeo, oakMat);
      rL.position.set(-0.28, 2.0, 0);
      const rR = new THREE.Mesh(ladderRailGeo, oakMat);
      rR.position.set(0.28, 2.0, 0);
      tilt.add(rL, rR);
      for (let i = 0; i < 7; i++) {
        const rung = new THREE.Mesh(ladderRungGeo, oakMat);
        rung.position.set(0, 0.55 + i * 0.5, 0);
        tilt.add(rung);
      }
      unit.add(tilt);
      grp.add(unit);
    };

    const addChandelier = (grp: THREE.Group): THREE.Group => {
      const unit = new THREE.Group();
      unit.position.set(0, 5.45, 0);
      const chain = new THREE.Mesh(chandChainGeo, ironMat);
      chain.position.y = 0.05;
      const ring = new THREE.Mesh(chandRingGeo, ironMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.6;
      const spokeA = new THREE.Mesh(chandSpokeGeo, ironMat);
      spokeA.position.y = -0.6;
      const spokeB = new THREE.Mesh(chandSpokeGeo, ironMat);
      spokeB.position.y = -0.6;
      spokeB.rotation.y = Math.PI / 2;
      unit.add(chain, ring, spokeA, spokeB);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const wax = new THREE.Mesh(waxBodyGeo, waxMat);
        wax.position.set(Math.cos(a) * 1.05, -0.5, Math.sin(a) * 1.05);
        const tip = new THREE.Mesh(candleTipGeo, flameMat);
        tip.position.set(Math.cos(a) * 1.05, -0.37, Math.sin(a) * 1.05);
        unit.add(wax, tip);
      }
      grp.add(unit);
      return unit;
    };

    const addGothicArch = (grp: THREE.Group, lx: number, lz: number, rotY: number) => {
      const unit = new THREE.Group();
      unit.position.set(lx, 0, lz);
      unit.rotation.y = rotY;
      const pL = new THREE.Mesh(archPillarGeo, stoneMat);
      pL.position.set(-3.1, 2.6, 0);
      pL.castShadow = true;
      pL.receiveShadow = true;
      const pR = new THREE.Mesh(archPillarGeo, stoneMat);
      pR.position.set(3.1, 2.6, 0);
      pR.castShadow = true;
      pR.receiveShadow = true;
      const beam = new THREE.Mesh(archTopGeo, stoneMat);
      beam.position.set(0, 5.45, 0);
      const corbL = new THREE.Mesh(archCorbelGeo, stoneMat);
      corbL.position.set(-2.55, 4.65, 0);
      corbL.rotation.z = -0.45;
      const corbR = new THREE.Mesh(archCorbelGeo, stoneMat);
      corbR.position.set(2.55, 4.65, 0);
      corbR.rotation.z = 0.45;
      const keystone = new THREE.Mesh(archKeystoneGeo, stoneMat);
      keystone.position.set(0, 5.42, 0);
      unit.add(pL, pR, beam, corbL, corbR, keystone);
      grp.add(unit);
    };

    interface BoxCollider {
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
    }

    interface BookSpot {
      x: number;
      y: number;
      z: number;
      rotY: number;
    }

    interface CandleLightPos {
      x: number;
      y: number;
      z: number;
      phase: number;
    }

    interface ChunkData {
      key: string;
      cx: number;
      cz: number;
      group: THREE.Group;
      colliders: BoxCollider[];
      bookSpots: BookSpot[];
      candleSources: CandleLightPos[];
      chandelier?: THREE.Group;
    }

    const chunks = new Map<string, ChunkData>();

    const buildChunk = (cx: number, cz: number): ChunkData => {
      const grp = new THREE.Group();
      const baseX = cx * CHUNK_SIZE;
      const baseZ = cz * CHUNK_SIZE;
      grp.position.set(baseX, 0, baseZ);

      const colliders: BoxCollider[] = [];
      const bookSpots: BookSpot[] = [];
      const candleSources: CandleLightPos[] = [];

      const addCollider = (lx: number, lz: number, hx: number, hz: number) => {
        colliders.push({
          minX: baseX + lx - hx,
          maxX: baseX + lx + hx,
          minZ: baseZ + lz - hz,
          maxZ: baseZ + lz + hz,
        });
      };

      const addCornerSpot = (lx: number, ly: number, lz: number, rotY = 0) => {
        bookSpots.push({
          x: baseX + lx,
          y: ly,
          z: baseZ + lz,
          rotY,
        });
      };

      const addCandleSource = (lx: number, ly: number, lz: number, phase = 0) => {
        candleSources.push({
          x: baseX + lx,
          y: ly,
          z: baseZ + lz,
          phase,
        });
      };

      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      grp.add(floor);

      const ceil = new THREE.Mesh(floorGeo, ceilingMat);
      ceil.rotation.x = Math.PI / 2;
      ceil.position.y = 6.2;
      grp.add(ceil);

      // Corner oak structural pillars with plinths, capitals & upper cobwebs
      [
        [-7.5, -7.5, 0.78],
        [7.5, -7.5, -0.78],
        [-7.5, 7.5, 2.35],
        [7.5, 7.5, -2.35],
      ].forEach(([px, pz, webRot], idx) => {
        const pil = new THREE.Mesh(pillarGeo, pillarMat);
        pil.position.set(px, 3.1, pz);
        pil.castShadow = true;
        pil.receiveShadow = true;
        const plinth = new THREE.Mesh(pillarPlinthGeo, oakMat);
        plinth.position.set(px, 0.22, pz);
        const cap = new THREE.Mesh(pillarCapGeo, oakMat);
        cap.position.set(px, 6.02, pz);
        grp.add(pil, plinth, cap);
        addCollider(px, pz, 0.56, 0.56);

        if (hashChunk(cx, cz, 10 + idx) > 0.3) {
          const web = new THREE.Mesh(cobwebGeo, cobwebMat);
          web.position.set(px * 0.88, 5.1, pz * 0.88);
          web.rotation.y = webRot;
          grp.add(web);
        }
      });

      const h = hashChunk(cx, cz, 1);
      const h2 = hashChunk(cx, cz, 2);
      const h3 = hashChunk(cx, cz, 3);
      const isSpawnChunk = cx === 0 && cz === 0;
      const pattern = isSpawnChunk ? 0 : Math.floor(h * 5);

      const shelfCoords: [number, number, boolean][] = [];
      if (pattern === 0) {
        shelfCoords.push([-4.2, -3.8, false], [4.2, -3.8, false], [-4.2, 3.8, false], [4.2, 3.8, false]);
      } else if (pattern === 1) {
        shelfCoords.push([-4.2, 0, false], [4.2, 0, false], [0, -4.6, true], [0, 4.6, true]);
      } else if (pattern === 2) {
        shelfCoords.push([-4.5, -4.2, true], [4.5, 4.2, true], [-4.2, 4.2, false], [4.2, -4.2, false]);
      } else if (pattern === 3) {
        shelfCoords.push([0, -3.8, false], [0, 3.8, false], [-5.2, 0, true], [5.2, 0, true]);
      } else {
        shelfCoords.push([-4.4, -4.4, false], [4.4, 4.4, false], [-4.4, 4.4, true], [4.4, -4.4, true]);
      }

      shelfCoords.forEach(([lx, lz, rot90], idx) => {
        const shelf = new THREE.Mesh(shelfGeo, shelfMat);
        shelf.position.set(lx, 2.15, lz);
        if (rot90) shelf.rotation.y = Math.PI / 2;
        shelf.castShadow = true;
        shelf.receiveShadow = true;

        const cornice = new THREE.Mesh(shelfTrimGeo, oakMat);
        cornice.position.set(lx, 4.38, lz);
        if (rot90) cornice.rotation.y = Math.PI / 2;

        const shelfPlinth = new THREE.Mesh(shelfBaseGeo, oakMat);
        shelfPlinth.position.set(lx, 0.08, lz);
        if (rot90) shelfPlinth.rotation.y = Math.PI / 2;

        grp.add(shelf, cornice, shelfPlinth);
        addCollider(lx, lz, rot90 ? 2.35 : 0.65, rot90 ? 0.65 : 2.35);

        if ((idx === 0 && h2 > 0.35) || (idx === 2 && h3 > 0.55)) {
          const offsetX = rot90 ? 0.4 : 0.85;
          const offsetZ = rot90 ? 0.85 : 0.4;
          addLeaningLadder(grp, lx + offsetX, lz + offsetZ, rot90 ? 0 : Math.PI / 2);
        }
      });

      // Gothic archway ribs framing chunk borders
      if (!isSpawnChunk && h > 0.35) {
        addGothicArch(grp, 0, -8.7, 0);
        addCollider(-3.1, -8.7, 0.35, 0.38);
        addCollider(3.1, -8.7, 0.35, 0.38);
      }

      // Rug & Ceiling Chandelier
      if (h2 > 0.42 || isSpawnChunk) {
        const rug = new THREE.Mesh(rugGeo, rugMat);
        rug.rotation.x = -Math.PI / 2;
        rug.position.y = 0.02;
        rug.receiveShadow = true;
        grp.add(rug);
      }
      let chandelier: THREE.Group | undefined;
      if (h3 > 0.4 || isSpawnChunk) {
        chandelier = addChandelier(grp);
        addCandleSource(0, 4.9, 0, cx * 1.3 + cz * 0.7);
      }

      // Unsettling floor details: dried blood smudges, scattered torn pages & dropped books
      if (!isSpawnChunk && h > 0.52) {
        const stain = new THREE.Mesh(decalGeo, bloodMat);
        stain.rotation.x = -Math.PI / 2;
        stain.rotation.z = h2 * Math.PI * 2;
        stain.position.set((h3 - 0.5) * 4.5, 0.03, (h2 - 0.5) * 4.5);
        grp.add(stain);
      }
      for (let p = 0; p < 3; p++) {
        if (hashChunk(cx, cz, 20 + p) > 0.45) {
          const pg = new THREE.Mesh(pageGeo, parchmentMat);
          pg.rotation.x = -Math.PI / 2;
          pg.rotation.z = hashChunk(cx, cz, 30 + p) * Math.PI * 2;
          pg.position.set(
            (hashChunk(cx, cz, 40 + p) - 0.5) * 11,
            0.035,
            (hashChunk(cx, cz, 50 + p) - 0.5) * 11
          );
          grp.add(pg);
        }
      }
      if (!isSpawnChunk && h2 > 0.6) {
        const dropped = new THREE.Mesh(bookPropGeo, spineMats[Math.floor(h3 * 3) % spineMats.length]);
        dropped.position.set((h - 0.5) * 6, 0.04, (h2 - 0.5) * 6);
        dropped.rotation.y = h3 * Math.PI;
        grp.add(dropped);
      }

      // Rich Corner Furniture & Book Anchor Spots
      if (h2 < 0.52) {
        addStudyDesk(grp, -6.1, -6.2, Math.PI * 0.25);
        addCollider(-6.1, -6.2, 1.05, 0.9);
        addCornerSpot(-6.1, 0.96, -6.2, Math.PI * 0.25);
      } else {
        addReadingCorner(grp, -6.2, -6.2, Math.PI * 0.25, h3 > 0.68);
        addCollider(-6.2, -6.2, 0.9, 0.9);
        addCornerSpot(-5.65, 0.82, -5.85, 0.4);
      }

      if (h3 < 0.55) {
        addBookCart(grp, 6.2, -6.1, -Math.PI * 0.25);
        addCollider(6.2, -6.1, 0.8, 0.65);
        addCornerSpot(6.2, 0.98, -6.1, -0.4);
      } else {
        addCrateStack(grp, 6.2, -6.2, 0.4);
        addCollider(6.2, -6.2, 0.6, 0.6);
        addCornerSpot(6.2, 0.88, -6.2, 0.7);
      }

      if (h < 0.5) {
        addGlobeStand(grp, -6.2, 6.2);
        addCollider(-6.2, 6.2, 0.5, 0.5);
        addCandelabra(grp, -7.0, 5.2);
        addCandleSource(-7.0, 1.85, 5.2, cx + cz + 1.1);
        addCornerSpot(-5.4, 0.45, 6.35, 1.1);
      } else {
        addDisplayVitrine(grp, -6.2, 6.2);
        addCollider(-6.2, 6.2, 0.65, 0.65);
        addCornerSpot(-6.2, 1.16, 5.3, 0.2);
      }

      if (h2 > 0.35) {
        addBustPedestal(grp, 6.2, 6.2);
        addCollider(6.2, 6.2, 0.52, 0.52);
        addCrateStack(grp, 5.2, 6.5, -0.5);
        addCollider(5.2, 6.5, 0.58, 0.58);
        addCornerSpot(5.2, 0.88, 6.5, -0.5);
      } else {
        addStudyDesk(grp, 6.1, 6.2, -Math.PI * 0.75);
        addCollider(6.1, 6.2, 1.05, 0.9);
        addCornerSpot(6.1, 0.96, 6.2, -Math.PI * 0.75);
      }

      addCandelabra(grp, 0, -7.2);
      addCandleSource(0, 1.85, -7.2, cx * 0.5 + cz * 1.9);
      if (!isSpawnChunk && h > 0.62) {
        addBookCart(grp, 0, 0, h3 * Math.PI);
        addCollider(0, 0, 0.8, 0.55);
        addCornerSpot(0, 0.98, 0, h3 * Math.PI);
      } else if (!isSpawnChunk && h < 0.28) {
        addDisplayVitrine(grp, 0, 0);
        addCollider(0, 0, 0.65, 0.65);
      }

      addCornerSpot(-6.5, 0.48, 0.2, 0.9);
      addCornerSpot(6.5, 0.48, -0.2, -0.8);

      scene.add(grp);
      return { key: `${cx},${cz}`, cx, cz, group: grp, colliders, bookSpots, candleSources, chandelier };
    };

    const updateChunks = (px: number, pz: number) => {
      const pcx = Math.round(px / CHUNK_SIZE);
      const pcz = Math.round(pz / CHUNK_SIZE);
      const needed = new Set<string>();
      for (let dx = -ACTIVE_RADIUS; dx <= ACTIVE_RADIUS; dx++) {
        for (let dz = -ACTIVE_RADIUS; dz <= ACTIVE_RADIUS; dz++) {
          const cx = pcx + dx;
          const cz = pcz + dz;
          const k = `${cx},${cz}`;
          needed.add(k);
          if (!chunks.has(k)) {
            chunks.set(k, buildChunk(cx, cz));
          }
        }
      }
      for (const [k, ch] of chunks.entries()) {
        if (!needed.has(k)) {
          scene.remove(ch.group);
          chunks.delete(k);
        }
      }
    };

    const player = {
      x: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      stamina: 100,
      flashlightOn: true,
      bobPhase: 0,
      flickerTimer: 0,
    };

    updateChunks(0, 0);

    const isBlocked = (x: number, z: number, pad = 0.46) => {
      for (const ch of chunks.values()) {
        for (const c of ch.colliders) {
          if (x + pad > c.minX && x - pad < c.maxX && z + pad > c.minZ && z - pad < c.maxZ) {
            return true;
          }
        }
      }
      return false;
    };

    interface ActiveBook {
      mesh: THREE.Group;
      hitMesh: THREE.Mesh;
      coverMat: THREE.MeshStandardMaterial;
      runeMat: THREE.MeshStandardMaterial;
      light: THREE.PointLight;
      x: number;
      baseY: number;
      z: number;
      phase: number;
    }

    const activeBooks: ActiveBook[] = [];
    const bookHitMeshes: THREE.Mesh[] = [];
    const MAX_CONCURRENT_BOOKS = 3;
    let booksCollected = 0;

    const placeBookInCorner = (book: ActiveBook, minDist: number, maxDist: number) => {
      const candidates: BookSpot[] = [];
      for (const ch of chunks.values()) {
        for (const spot of ch.bookSpots) {
          const d = Math.hypot(spot.x - player.x, spot.z - player.z);
          if (d < minDist || d > maxDist) continue;
          const tooCloseToOther = activeBooks.some(
            (other) => other !== book && other.mesh.visible && Math.hypot(other.x - spot.x, other.z - spot.z) < 5.0
          );
          if (!tooCloseToOther) {
            candidates.push(spot);
          }
        }
      }

      if (candidates.length > 0) {
        const chosen = candidates[Math.floor(Math.random() * candidates.length)];
        book.x = chosen.x;
        book.baseY = chosen.y;
        book.z = chosen.z;
        book.mesh.position.set(chosen.x, chosen.y, chosen.z);
        book.mesh.rotation.y = chosen.rotY;
        book.light.position.set(chosen.x, chosen.y + 0.25, chosen.z);
        return;
      }

      for (let tries = 0; tries < 30; tries++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = minDist + Math.random() * (maxDist - minDist);
        const bx = player.x + Math.cos(ang) * dist;
        const bz = player.z + Math.sin(ang) * dist;
        if (!isBlocked(bx, bz, 0.7)) {
          book.x = bx;
          book.baseY = 0.65;
          book.z = bz;
          book.mesh.position.set(bx, 0.65, bz);
          book.light.position.set(bx, 0.9, bz);
          return;
        }
      }
    };

    for (let i = 0; i < MAX_CONCURRENT_BOOKS; i++) {
      const { grp, hitMesh, coverMat, runeMat } = buildBookMesh();
      // Subtle eerie candlelight glow so dark corners aren't arcade-neon bright
      const light = new THREE.PointLight(0x991b1b, 0.95, 4.2, 2.0);
      scene.add(grp, light);
      const bk: ActiveBook = {
        mesh: grp,
        hitMesh,
        coverMat,
        runeMat,
        light,
        x: 0,
        baseY: 0.9,
        z: 0,
        phase: i * 2.1,
      };
      hitMesh.userData.bookRef = bk;
      bookHitMeshes.push(hitMesh);
      placeBookInCorner(bk, 7 + i * 4, 22 + i * 5);
      activeBooks.push(bk);
    }

    // The DLC keeps the library rules, replacing only the original pursuer.
    const stalkerModel = isLilyEscape ? buildCaretakerGhostMesh() : buildStalkerMesh();
    const stalkerMesh = stalkerModel.grp;
    stalkerMesh.visible = false;
    stalkerMesh.position.set(999, 0, 999);
    scene.add(stalkerMesh);

    const stalker = {
      active: false,
      x: 999,
      z: 999,
      teleportTimer: 4,
      exposure: 0,
    };

    const relocateStalker = (booksCount: number) => {
      const diffFactor = Math.max(0, booksCount - 2) / 9;
      const minDist = THREE.MathUtils.lerp(22, 8.5, diffFactor);
      const maxDist = THREE.MathUtils.lerp(30, 14.5, diffFactor);
      for (let tries = 0; tries < 25; tries++) {
        const behindBias = Math.random() < 0.45 ? Math.PI : 0;
        const ang = player.yaw + behindBias + (Math.random() - 0.5) * 1.4;
        const d = minDist + Math.random() * (maxDist - minDist);
        const sx = player.x - Math.sin(ang) * d;
        const sz = player.z - Math.cos(ang) * d;
        if (!isBlocked(sx, sz, 0.5)) {
          stalker.x = sx;
          stalker.z = sz;
          stalkerMesh.position.set(sx, 0, sz);
          stalkerMesh.visible = true;
          return;
        }
      }
    };

    let status: 'playing' | 'won' | 'lost' = 'playing';
    let elapsedSec = 0;
    let lastHudUpdate = 0;
    let terminalHudSynced = false;
    const raycaster = new THREE.Raycaster();

    const syncHud = (dangerNorm: number, aimedAtBook: boolean, isFlickering: boolean) => {
      terminalHudSynced = status !== 'playing';
      lastHudUpdate = performance.now();
      setHud({
        books: booksCollected,
        booksGoal,
        stamina: Math.round(player.stamina),
        flashlightOn: player.flashlightOn,
        dangerLevel: Math.round(dangerNorm * 100),
        stalkerActive: stalker.active,
        aimedAtBook,
        flickering: isFlickering,
        status,
        elapsedSec: Math.round(elapsedSec),
      });
    };

    const collectBook = (bk: ActiveBook) => {
      if (status !== 'playing' || !bk.mesh.visible) return;
      booksCollected += 1;
      // Brief atmospheric dip flicker on pickup
      player.flickerTimer = 0.35;

      if (booksCollected >= STALKER_AWAKE_AT && !stalker.active) {
        stalker.active = true;
        relocateStalker(booksCollected);
      } else if (stalker.active && booksCollected < booksGoal) {
        stalker.teleportTimer = Math.min(stalker.teleportTimer, 1.4);
      }

      if (booksCollected >= booksGoal) {
        status = 'won';
        soundEngine.stopSlenderTerror();
        soundEngine.playSlenderLibraryVictory();
        try {
          if (document.pointerLockElement) document.exitPointerLock?.();
        } catch {}
        syncHud(0, false, false);
        onRecordResultRef.current(booksGoal, Math.round(elapsedSec), true);
        return;
      }

      soundEngine.playSlenderBookPickup(booksCollected);
      const remaining = booksGoal - booksCollected;
      if (remaining < activeBooks.length) {
        bk.x = 9999;
        bk.z = 9999;
        bk.mesh.visible = false;
        bk.light.intensity = 0;
      } else {
        placeBookInCorner(bk, 11, 28);
      }
    };

    const raycastBookAtNdc = (ndcX: number, ndcY: number, maxReach = 6.2): ActiveBook | null => {
      _ndcVec.set(ndcX, ndcY);
      raycaster.setFromCamera(_ndcVec, camera);
      raycaster.far = maxReach;
      const hits = raycaster.intersectObjects(bookHitMeshes, false);
      for (const hit of hits) {
        const bk = hit.object.userData.bookRef as ActiveBook | undefined;
        if (bk && bk.mesh.visible) {
          return bk;
        }
      }
      return null;
    };

    const tryInteractCenterBook = (): boolean => {
      const aimed = raycastBookAtNdc(0, 0, 5.5);
      if (aimed) {
        collectBook(aimed);
        return true;
      }
      const lookX = -Math.sin(player.yaw);
      const lookZ = -Math.cos(player.yaw);
      let best: { bk: ActiveBook; dist: number } | null = null;
      for (const bk of activeBooks) {
        if (!bk.mesh.visible) continue;
        const dx = bk.x - player.x;
        const dz = bk.z - player.z;
        const d = Math.hypot(dx, dz);
        if (d < 3.6) {
          const dot = (dx * lookX + dz * lookZ) / Math.max(0.01, d);
          if (dot > 0.55 && (!best || d < best.dist)) {
            best = { bk, dist: d };
          }
        }
      }
      if (best) {
        collectBook(best.bk);
        return true;
      }
      return false;
    };

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        if (!e.repeat && (status === 'playing' || pausedRef.current)) {
          setPaused((p) => !p);
        }
        return;
      }
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyE' ||
        e.code === 'KeyF' ||
        e.code === 'KeyQ' ||
        e.code === 'Space' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight'
      ) {
        setKeyboardActive(true);
      }
      keys.add(e.code);
      if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat && !pausedRef.current && status === 'playing') {
        e.preventDefault();
        touchControlRef.current.grabQueued = true;
      }
      if (e.code === 'KeyF' && !e.repeat && !pausedRef.current && status === 'playing') {
        touchControlRef.current.flashlightToggleQueued = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => {
      keys.clear();
      mouseDragging = false;
      touchControlRef.current.moveX = 0;
      touchControlRef.current.moveZ = 0;
      touchControlRef.current.sprint = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let mouseDragging = false;
    let pointerDownPos: { x: number; y: number; collectedOnDown: boolean } | null = null;

    const getCanvasNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        y: -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (pausedRef.current || status !== 'playing') {
        mouseDragging = false;
        return;
      }
      if (document.pointerLockElement === renderer.domElement || mouseDragging) {
        player.yaw -= e.movementX * 0.0028;
        player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0022, -0.75, 0.75);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || status !== 'playing' || pausedRef.current) return;
      if (e.pointerType === 'mouse') {
        setKeyboardActive(true);
      }
      mouseDragging = e.pointerType === 'mouse';

      let collectedOnDown = false;
      if (document.pointerLockElement === renderer.domElement) {
        const bk = raycastBookAtNdc(0, 0, 5.8);
        if (bk) {
          collectBook(bk);
          collectedOnDown = true;
        }
      } else if (e.pointerType === 'mouse') {
        const ndc = getCanvasNdc(e.clientX, e.clientY);
        const bk = raycastBookAtNdc(ndc.x, ndc.y, 6.2);
        if (bk) {
          collectBook(bk);
          collectedOnDown = true;
        } else if (!isTouchInputRef.current) {
          try {
            const lockPromise = renderer.domElement.requestPointerLock?.() as unknown as
              | Promise<void>
              | undefined;
            if (lockPromise && typeof lockPromise.catch === 'function') {
              lockPromise.catch(() => {});
            }
          } catch {}
        }
      }

      pointerDownPos = { x: e.clientX, y: e.clientY, collectedOnDown };
    };

    const onPointerUp = (e: PointerEvent) => {
      mouseDragging = false;
      if (!pointerDownPos || pointerDownPos.collectedOnDown || status !== 'playing') {
        pointerDownPos = null;
        return;
      }
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;

      if (moved < 12 && document.pointerLockElement !== renderer.domElement) {
        const ndc = getCanvasNdc(e.clientX, e.clientY);
        const bk = raycastBookAtNdc(ndc.x, ndc.y, 6.4);
        if (bk) {
          collectBook(bk);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('mousemove', onMouseMove);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(220, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      const aspect = w / h;
      camera.fov = aspect < 0.78 ? 86 : aspect < 1 ? 78 : 70;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      if (composer) {
        composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
    };
    onResize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObs?.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const gpTracker = new GamepadButtonTracker();
    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let prevTimeMs = performance.now();

    const step = (dt: number) => {
      const pad = getActiveGamepad();
      if (pad && gpTracker.justPressed(pad, 9)) {
        soundEngine.playUiClick();
        setPaused((p) => !p);
      }

      if (status !== 'playing') {
        if (!terminalHudSynced) {
          syncHud(0, false, false);
        }
        return;
      }
      if (pausedRef.current) return;

      elapsedSec += dt;
      if (player.flickerTimer > 0) player.flickerTimer = Math.max(0, player.flickerTimer - dt);

      if (touchControlRef.current.lookDeltaX !== 0 || touchControlRef.current.lookDeltaY !== 0) {
        player.yaw -= touchControlRef.current.lookDeltaX * 0.0045;
        player.pitch = THREE.MathUtils.clamp(
          player.pitch - touchControlRef.current.lookDeltaY * 0.0035,
          -0.75,
          0.75
        );
        touchControlRef.current.lookDeltaX = 0;
        touchControlRef.current.lookDeltaY = 0;
      }

      if (keys.has('KeyQ') || keys.has('ArrowLeft')) player.yaw += 2.1 * dt;
      if (keys.has('ArrowRight')) player.yaw -= 2.1 * dt;

      let moveF = 0;
      let moveR = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) moveF += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveF -= 1;
      if (keys.has('KeyA')) moveR -= 1;
      if (keys.has('KeyD')) moveR += 1;

      if (Math.abs(touchControlRef.current.moveZ) > 0.05) moveF -= touchControlRef.current.moveZ;
      if (Math.abs(touchControlRef.current.moveX) > 0.05) moveR += touchControlRef.current.moveX;

      let sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchControlRef.current.sprint;

      if (pad) {
        const lx = pad.axes[0] ?? 0;
        const ly = pad.axes[1] ?? 0;
        const rx = pad.axes[2] ?? 0;
        const ry = pad.axes[3] ?? 0;
        if (Math.abs(lx) > 0.2) moveR += lx;
        if (Math.abs(ly) > 0.2) moveF -= ly;
        if (gpTracker.isHeld(pad, 12)) moveF += 1;
        if (gpTracker.isHeld(pad, 13)) moveF -= 1;
        if (gpTracker.isHeld(pad, 14)) moveR -= 1;
        if (gpTracker.isHeld(pad, 15)) moveR += 1;

        if (Math.abs(rx) > 0.18) player.yaw -= rx * 2.5 * dt;
        if (Math.abs(ry) > 0.18) {
          player.pitch = THREE.MathUtils.clamp(player.pitch - ry * 1.9 * dt, -0.75, 0.75);
        }
        if (gpTracker.isHeld(pad, 1) || gpTracker.isHeld(pad, 4) || gpTracker.isHeld(pad, 7)) {
          sprinting = true;
        }
        if (gpTracker.justPressed(pad, 0) || gpTracker.justPressed(pad, 5)) {
          touchControlRef.current.grabQueued = true;
        }
        if (gpTracker.justPressed(pad, 2) || gpTracker.justPressed(pad, 3)) {
          touchControlRef.current.flashlightToggleQueued = true;
        }
      }

      if (touchControlRef.current.flashlightToggleQueued) {
        touchControlRef.current.flashlightToggleQueued = false;
        player.flashlightOn = !player.flashlightOn;
        soundEngine.playUiClick();
      }

      const moving = Math.hypot(moveF, moveR) > 0.1;
      const canSprint = sprinting && moving && player.stamina > 4;
      if (canSprint) {
        player.stamina = Math.max(0, player.stamina - 24 * dt);
      } else {
        player.stamina = Math.min(100, player.stamina + 16 * dt);
      }

      if (moving) {
        const len = Math.hypot(moveF, moveR);
        const nf = moveF / len;
        const nr = moveR / len;
        const speed = canSprint ? 7.2 : 4.15;
        const sinY = Math.sin(player.yaw);
        const cosY = Math.cos(player.yaw);
        const vx = (-sinY * nf + cosY * nr) * speed * dt;
        const vz = (-cosY * nf - sinY * nr) * speed * dt;

        if (!isBlocked(player.x + vx, player.z)) player.x += vx;
        if (!isBlocked(player.x, player.z + vz)) player.z += vz;

        player.bobPhase += dt * (canSprint ? 13 : 8.5);
        soundEngine.playFootstep(canSprint);
        updateChunks(player.x, player.z);
      }

      // Keep dust & creeping low mist drifting gently around player
      dustPoints.position.set(player.x, 0, player.z);
      dustPoints.rotation.y += dt * 0.035;
      mistPoints.position.set(player.x, 0, player.z);
      mistPoints.rotation.y -= dt * 0.022;

      // Update pooled warm flickering candle PointLights & subtle chandelier draft sway
      const closestCandles: { distSq: number; src: CandleLightPos }[] = [];
      for (const ch of chunks.values()) {
        if (ch.chandelier) {
          ch.chandelier.rotation.z = Math.sin(elapsedSec * 0.85 + ch.cx) * 0.028;
          ch.chandelier.rotation.x = Math.cos(elapsedSec * 0.65 + ch.cz) * 0.022;
        }
        for (const src of ch.candleSources) {
          const dSq = (src.x - player.x) ** 2 + (src.z - player.z) ** 2;
          if (dSq < 484) {
            closestCandles.push({ distSq: dSq, src });
          }
        }
      }
      closestCandles.sort((a, b) => a.distSq - b.distSq);
      for (let i = 0; i < candleLightPool.length; i++) {
        const pl = candleLightPool[i];
        const pick = closestCandles[i]?.src;
        if (pick) {
          const flick =
            0.54 +
            Math.sin(elapsedSec * 7.2 + pick.phase) * 0.14 +
            Math.cos(elapsedSec * 13.7 + pick.phase * 1.7) * 0.08;
          pl.position.set(pick.x, pick.y, pick.z);
          pl.intensity = Math.max(0.25, flick);
        } else {
          pl.intensity = 0;
        }
      }

      // Manual interaction (NO auto-pickup)
      if (touchControlRef.current.grabQueued) {
        touchControlRef.current.grabQueued = false;
        tryInteractCenterBook();
        if (status !== 'playing') return;
      }

      const aimedBook = raycastBookAtNdc(0, 0, 5.8);
      for (const bk of activeBooks) {
        if (!bk.mesh.visible) continue;
        bk.phase += dt * 1.8;
        bk.mesh.rotation.y += dt * 0.55;
        bk.mesh.position.y = bk.baseY + Math.sin(bk.phase) * 0.032;
        const isAimed = bk === aimedBook;
        bk.coverMat.emissiveIntensity = isAimed ? 1.1 : 0.3;
        bk.runeMat.emissiveIntensity = isAimed ? 1.75 : 0.58;
        bk.light.intensity = isAimed ? 1.55 : 0.55 + Math.sin(bk.phase * 1.7) * 0.12;

        const d = Math.hypot(bk.x - player.x, bk.z - player.z);
        if (d > 48) {
          placeBookInCorner(bk, 12, 29);
        }
      }

      // Stalker AI (Dormant until 2 books, more oppressive & suffocating each book)
      let proximity = 0;
      let lookingAtStalker = false;

      if (booksCollected >= STALKER_AWAKE_AT && stalker.active) {
        const tier = Math.min(1, Math.max(0, booksCollected - STALKER_AWAKE_AT) / Math.max(1, booksGoal - STALKER_AWAKE_AT));
        fog.density = THREE.MathUtils.lerp(0.088, 0.142, tier);

        stalker.teleportTimer -= dt;
        const distToPlayer = Math.hypot(stalker.x - player.x, stalker.z - player.z);

        if (stalker.teleportTimer <= 0 || distToPlayer > 36) {
          stalker.teleportTimer = THREE.MathUtils.lerp(10.5, 3.6, tier);
          relocateStalker(booksCollected);
        }

        const dx = player.x - stalker.x;
        const dz = player.z - stalker.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.2) {
          const creepSpeed = THREE.MathUtils.lerp(2.15, 5.25, tier) * STALKER_SPEED_SCALE;
          stalker.x += (dx / dist) * creepSpeed * dt;
          stalker.z += (dz / dist) * creepSpeed * dt;
          stalkerMesh.position.set(stalker.x, 0, stalker.z);
          stalkerMesh.lookAt(player.x, 0, player.z);
        }

        // Writhing tendril & unsettling head-twitch animation
        stalkerModel.tendrils.forEach((td) => {
          td.rotation.z =
            (td.userData.baseRotZ as number) +
            Math.sin(elapsedSec * 4.2 + (td.userData.phase as number)) * 0.18;
        });
        stalkerModel.head.rotation.z = Math.sin(elapsedSec * 9.5) > 0.88 ? 0.26 : Math.sin(elapsedSec * 1.8) * 0.06;

        const lookX = -Math.sin(player.yaw);
        const lookZ = -Math.cos(player.yaw);
        const toStalkerX = (stalker.x - player.x) / Math.max(0.01, dist);
        const toStalkerZ = (stalker.z - player.z) / Math.max(0.01, dist);
        const dot = lookX * toStalkerX + lookZ * toStalkerZ;
        lookingAtStalker = dot > 0.72 && dist < 24;

        proximity = THREE.MathUtils.clamp(1 - (dist - 2.0) / 18.0, 0, 1);

        if (dist < 1.85) {
          stalker.exposure = 1;
        } else if (lookingAtStalker && dist < 14) {
          stalker.exposure = Math.min(1, stalker.exposure + (0.22 + tier * 0.25) * dt);
        } else if (dist < 6.5) {
          stalker.exposure = Math.min(1, stalker.exposure + 0.16 * dt);
        } else {
          stalker.exposure = Math.max(0, stalker.exposure - 0.18 * dt);
        }

        if (stalker.exposure >= 1) {
          status = 'lost';
          soundEngine.stopSlenderTerror();
          soundEngine.playSlenderJumpScare();
          try {
            if (document.pointerLockElement) document.exitPointerLock?.();
          } catch {}
          syncHud(1, false, true);
          onRecordResultRef.current(booksCollected, Math.round(elapsedSec), false);
          return;
        }
      }

      if (status === 'playing') {
        soundEngine.startOrUpdateSlenderTerror(
          Math.max(proximity, stalker.exposure),
          lookingAtStalker
        );
      }

      // Camera breathing + footsteps bob + terror tremble
      const dangerNorm = Math.max(proximity, stalker.exposure);
      const shakeAmt = proximity * 0.04 + (lookingAtStalker ? 0.036 : 0);
      const bobY = Math.sin(player.bobPhase) * 0.05 + Math.sin(elapsedSec * 1.4) * 0.012;
      camera.position.set(
        player.x + (Math.random() - 0.5) * shakeAmt,
        1.68 + bobY + (Math.random() - 0.5) * shakeAmt,
        player.z + (Math.random() - 0.5) * shakeAmt
      );
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;

      _fwdVec.set(0, 0, -1).applyEuler(camera.rotation);
      flashlight.position.set(camera.position.x, camera.position.y - 0.14, camera.position.z);
      flashSpill.position.copy(flashlight.position);
      _targetVec.copy(camera.position).addScaledVector(_fwdVec, 11);
      flashTarget.position.lerp(_targetVec, Math.min(1, 1 - Math.exp(-15 * dt)));

      beamCone.position.copy(flashlight.position);
      beamCone.lookAt(flashTarget.position);
      closeFill.position.copy(camera.position);

      if (horrorPass) {
        horrorPass.uniforms.uTime.value = elapsedSec;
        horrorPass.uniforms.uDanger.value = dangerNorm;
      }

      // Flashlight realistic sputter & stalker interference
      let isFlickering = false;
      if (!player.flashlightOn) {
        flashlight.intensity = 0;
        flashSpill.intensity = 0;
        beamCone.visible = false;
      } else {
        beamCone.visible = true;
        if (player.flickerTimer > 0 && Math.random() < 0.65) {
          flashlight.intensity = 4 + Math.random() * 18;
          flashSpill.intensity = 1.2;
          beamConeMat.opacity = 0.01;
          isFlickering = true;
        } else if (proximity > 0.35 && Math.random() < proximity * 0.42) {
          flashlight.intensity = Math.random() < 0.4 ? 1.5 : 10 + Math.random() * 20;
          flashSpill.intensity = flashlight.intensity > 8 ? 2.8 : 0.4;
          beamConeMat.opacity = flashlight.intensity > 8 ? 0.018 : 0.004;
          isFlickering = true;
        } else {
          flashlight.intensity = 58;
          flashSpill.intensity = 5.5;
          beamConeMat.opacity = 0.024;
        }
      }

      const now = performance.now();
      if (now - lastHudUpdate > 75 || (status !== 'playing' && !terminalHudSynced)) {
        syncHud(dangerNorm, Boolean(aimedBook), isFlickering);
      }
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext | WebGLRenderingContext;
      if (!('fenceSync' in gl) || typeof gl.fenceSync !== 'function') {
        timeoutId = window.setTimeout(cb, 32);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const dt = Math.min(0.05, Math.max(0.008, (nowMs - prevTimeMs) / 1000));
      prevTimeMs = nowMs;
      step(dt);
      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick();
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      soundEngine.stopSlenderTerror();
      try {
        if (document.pointerLockElement) document.exitPointerLock?.();
      } catch {}
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      resizeObs?.disconnect();

      sharedGeos.forEach((g) => g.dispose());
      sharedMats.forEach((m) => m.dispose());
      sharedTexs.forEach((tx) => tx.dispose());

      activeBooks.forEach((b) => {
        b.mesh.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            (o as THREE.Mesh).geometry.dispose();
            const m = (o as THREE.Mesh).material;
            if (Array.isArray(m)) m.forEach((x) => x.dispose());
            else m.dispose();
          }
        });
      });

      stalkerMesh.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          (o as THREE.Mesh).geometry.dispose();
          const m = (o as THREE.Mesh).material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m.dispose();
        }
      });

      bloomPass?.dispose();
      composer?.dispose();
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      container.innerHTML = '';
    };
  }, [runSeed, isLilyEscape]);

  const lookTouchRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const movePadRef = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const dsLookPointerRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const dsMovePointerRef = useRef<{ id: number; cx: number; cy: number } | null>(null);

  const isDualWindowSplit = ds.active && !ds.externalDisplayActive;
  const isHorizSplit = isDualWindowSplit && ds.orientation === 'horizontal';

  return (
    <div
      className={`relative w-full h-[100dvh] bg-[#020204] overflow-hidden select-none flex ${
        isHorizSplit ? 'flex-row' : 'flex-col'
      } ${isDualWindowSplit ? '' : 'pb-[env(safe-area-inset-bottom)]'}`}
    >
      {/* Top Screen (or Full Viewport on Single-Screen / Display 0 External Mode) */}
      <div
        style={
          isDualWindowSplit
            ? isHorizSplit
              ? { width: ds.topPanePx, height: '100%' }
              : { height: ds.topPanePx }
            : undefined
        }
        className={
          isDualWindowSplit
            ? `${isHorizSplit ? 'h-full' : 'w-full'} shrink-0 flex flex-col overflow-hidden relative bg-[#020204]`
            : 'w-full flex-1 min-h-0 flex flex-col overflow-hidden relative'
        }
      >
        {/* Top Bar */}
        {!(introOpen || (isLilyEscape && hud.status !== 'playing')) && <div
          className={`relative z-20 flex flex-wrap items-center justify-between gap-2 px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] bg-[#09070d]/95 border-b border-[#241b28] shrink-0 ${
            isDualWindowSplit ? 'py-1.5 pt-[max(0.25rem,env(safe-area-inset-top))]' : 'py-2.5 pt-[max(0.5rem,env(safe-area-inset-top))]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                soundEngine.playUiClick();
                handleBack();
              }}
              className="min-h-[36px] px-3 py-1.5 bg-[#14101a] hover:bg-[#1f1828] border border-[#32273c] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.backHub}
            </button>
            <span
              className={`font-display text-sm sm:text-base text-[#f5f0ea] ${
                isDualWindowSplit ? 'inline truncate max-w-[175px]' : 'hidden sm:inline'
              }`}
            >
              {lilyEscapeCopy?.title ?? t.cards.slender_library.title}
            </span>
          </div>

          {!ds.active && (
            <div className="flex items-center gap-2 sm:gap-3 text-xs font-mono-tabular">
              <div className="bg-[#120e17] border border-amber-800/60 px-3 py-1 text-amber-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {t.slender.books}: <strong className="text-white">{hud.books}</strong> / {hud.booksGoal}
                </span>
              </div>
              <div className="bg-[#120e17] border border-zinc-800 px-2.5 py-1 text-cyan-300">
                {t.slender.stamina}: {hud.stamina}%
              </div>
              {hud.stalkerActive && hud.dangerLevel > 28 && (
                <div className="bg-red-950/95 border border-red-600 px-2.5 py-1 text-red-200 font-bold">
                  {t.slender.dangerNear}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                soundEngine.playUiClick();
                setPaused((p) => !p);
              }}
              aria-label={pauseLabel}
              className="min-h-[36px] px-2.5 py-1.5 bg-[#14101a] hover:bg-[#1f1828] border border-[#32273c] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
            {!isLilyEscape && <button
              onClick={() => {
                soundEngine.playUiClick();
                handleRestart();
              }}
              className="min-h-[36px] px-3 py-1.5 bg-[#14101a] hover:bg-[#1f1828] border border-[#32273c] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.restart}</span>
            </button>}
          </div>
        </div>}

        {/* Centered 3D Viewport */}
        <div
          className="relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden touch-none"
          onTouchStart={(e) => {
            if (paused || hud.status !== 'playing') return;
            if (controlMode === 'touch') {
              setKeyboardActive(false);
            }
            for (let i = 0; i < e.changedTouches.length; i++) {
              const touch = e.changedTouches[i];
              if ((isDualWindowSplit || touch.clientX > window.innerWidth * 0.42) && !lookTouchRef.current) {
                lookTouchRef.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
              }
            }
          }}
          onTouchMove={(e) => {
            if (paused || hud.status !== 'playing') return;
            for (let i = 0; i < e.changedTouches.length; i++) {
              const touch = e.changedTouches[i];
              if (lookTouchRef.current && touch.identifier === lookTouchRef.current.id) {
                touchControlRef.current.lookDeltaX += touch.clientX - lookTouchRef.current.x;
                touchControlRef.current.lookDeltaY += touch.clientY - lookTouchRef.current.y;
                lookTouchRef.current.x = touch.clientX;
                lookTouchRef.current.y = touch.clientY;
              }
            }
          }}
          onTouchEnd={(e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
              if (lookTouchRef.current && e.changedTouches[i].identifier === lookTouchRef.current.id) {
                lookTouchRef.current = null;
              }
            }
          }}
          onTouchCancel={() => {
            lookTouchRef.current = null;
          }}
        >
          <div ref={mountRef} className="w-full h-full flex items-center justify-center cursor-crosshair" />
          {introOpen && lilyEscapeCopy && (
            <div className="absolute inset-0 z-40 bg-[#050408]/95 flex items-center justify-center p-5 sm:p-8">
              <div ref={endModalRef} className="max-w-xl w-full border border-fuchsia-700/60 bg-[#100c14] p-6 sm:p-9 text-center space-y-5 shadow-2xl shadow-fuchsia-950/30">
                <BookOpen className="w-10 h-10 text-fuchsia-300 mx-auto" />
                <p className="text-xs uppercase tracking-[.2em] text-fuchsia-300">{lilyEscapeCopy.subtitle}</p>
                <h1 className="font-display text-3xl sm:text-4xl text-white">{lilyEscapeCopy.title}</h1>
                <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">{lilyEscapeCopy.story}</p>
                <button data-gp-item="true" onClick={handleStartLilyEscape} className="min-h-[48px] px-8 py-3 bg-fuchsia-900 hover:bg-fuchsia-800 border border-fuchsia-400 text-white font-semibold cursor-pointer">
                  {lilyEscapeCopy.startButton}
                </button>
              </div>
            </div>
          )}
          {webglError && (
            <div className="absolute inset-0 z-30 bg-[#09070d]/95 flex flex-col items-center justify-center p-6 text-center gap-4">
              <div className="font-display text-xl text-red-300">{t.cards.slender_library.title}</div>
              <p className="text-sm text-zinc-300 max-w-md">WebGL 3D</p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleRestart}
                  className="min-h-[42px] px-4 py-2 bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-semibold text-white cursor-pointer"
                >
                  {t.restart}
                </button>
                <button
                  onClick={handleBack}
                  className="min-h-[42px] px-4 py-2 bg-[#1a1621] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {t.backHub}
                </button>
              </div>
            </div>
          )}

          {/* Permanent Oppressive Horror Vignette + Proximity Static/Blood Dread */}
          {hud.status === 'playing' && !paused && (
            <div
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background:
                  hud.dangerLevel > 4
                    ? `radial-gradient(circle, transparent 28%, rgba(${
                        Math.round((hud.dangerLevel / 100) * 115)
                      }, 4, 8, ${0.55 + (hud.dangerLevel / 100) * 0.35}) 100%)`
                    : 'radial-gradient(circle, transparent 36%, rgba(0, 0, 0, 0.72) 100%)',
                boxShadow: `inset 0 0 ${48 + hud.dangerLevel * 1.15}px rgba(0,0,0,0.95)`,
                opacity: hud.flickering ? 0.96 : 1,
              }}
            />
          )}

          {/* Minimal Center Crosshair */}
          {hud.status === 'playing' && !paused && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
              <div
                className={`rounded-full transition-all duration-100 ${
                  hud.aimedAtBook
                    ? 'w-2.5 h-2.5 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                    : 'w-1.5 h-1.5 bg-white/70 shadow'
                }`}
              />
            </div>
          )}

          {/* Single-screen Touch Move Pad & Action Buttons */}
          {!ds.active && showTouchControls && hud.status === 'playing' && !paused && (
            <>
              <div
                onTouchStart={(e) => {
                  e.stopPropagation();
                  const tc = e.changedTouches[0];
                  movePadRef.current = { id: tc.identifier, cx: tc.clientX, cy: tc.clientY };
                }}
                onTouchMove={(e) => {
                  e.stopPropagation();
                  if (!movePadRef.current) return;
                  for (let i = 0; i < e.changedTouches.length; i++) {
                    const tc = e.changedTouches[i];
                    if (tc.identifier === movePadRef.current.id) {
                      const dx = THREE.MathUtils.clamp((tc.clientX - movePadRef.current.cx) / 36, -1, 1);
                      const dz = THREE.MathUtils.clamp((tc.clientY - movePadRef.current.cy) / 36, -1, 1);
                      touchControlRef.current.moveX = dx;
                      touchControlRef.current.moveZ = dz;
                    }
                  }
                }}
                onTouchEnd={(e) => {
                  e.stopPropagation();
                  movePadRef.current = null;
                  touchControlRef.current.moveX = 0;
                  touchControlRef.current.moveZ = 0;
                }}
                onTouchCancel={(e) => {
                  e.stopPropagation();
                  movePadRef.current = null;
                  touchControlRef.current.moveX = 0;
                  touchControlRef.current.moveZ = 0;
                }}
                className={`absolute left-3 sm:left-4 z-20 rounded-full bg-black/55 border border-zinc-700 flex items-center justify-center text-[10px] text-zinc-400 touch-none ${
                  layout === 'tablet'
                    ? 'bottom-5 w-32 h-32'
                    : isLandscapePhone
                      ? 'bottom-3 w-22 h-22'
                      : 'bottom-4 w-24 h-24'
                }`}
              >
                MOVE
              </div>

              <div
                onTouchStart={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                className={`absolute right-3 sm:right-4 z-20 flex flex-col gap-2 ${
                  layout === 'tablet' ? 'bottom-5' : isLandscapePhone ? 'bottom-3' : 'bottom-4'
                }`}
              >
                <button
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    touchControlRef.current.grabQueued = true;
                  }}
                  className={`bg-amber-900/85 active:bg-amber-700 border border-amber-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 touch-none ${
                    layout === 'tablet' ? 'min-h-[52px] px-4' : 'min-h-[44px] px-3.5'
                  }`}
                >
                  <Hand className="w-4 h-4" />
                  {t.slender.grab}
                </button>
                <div className="flex gap-2">
                  <button
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      touchControlRef.current.flashlightToggleQueued = true;
                    }}
                    className={`bg-black/75 active:bg-zinc-800 border border-zinc-600 text-xs text-zinc-200 flex items-center justify-center gap-1 touch-none ${
                      layout === 'tablet' ? 'min-h-[50px] px-4' : 'min-h-[44px] px-3'
                    }`}
                  >
                    <Flashlight className="w-4 h-4" />
                  </button>
                  <button
                    onPointerDown={() => {
                      touchControlRef.current.sprint = true;
                    }}
                    onPointerUp={() => {
                      touchControlRef.current.sprint = false;
                    }}
                    onPointerCancel={() => {
                      touchControlRef.current.sprint = false;
                    }}
                    onPointerLeave={() => {
                      touchControlRef.current.sprint = false;
                    }}
                    className={`bg-red-900/85 active:bg-red-700 border border-red-500 text-xs font-semibold text-white touch-none ${
                      layout === 'tablet' ? 'min-h-[50px] px-4' : 'min-h-[44px] px-3'
                    }`}
                  >
                    {t.slender.sprint}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* One failure choice screen for Lily's DLC; original minigame endings stay unchanged. */}
          {hud.status !== 'playing' && !paused && (
            isLilyEscape && lilyEscapeCopy ? (
              <div className="fixed inset-0 z-[100] bg-[#050408]/95 flex items-center justify-center p-5 sm:p-8">
                <div ref={endModalRef} className={`max-w-md w-full border ${hud.status === 'won' ? 'border-emerald-600/70' : 'border-red-700/70'} bg-[#100c14] p-7 sm:p-9 text-center space-y-5 shadow-2xl`}>
                  {hud.status === 'won' ? <Trophy className="w-12 h-12 text-emerald-300 mx-auto" /> : <Eye className="w-12 h-12 text-red-400 mx-auto" />}
                  <h2 className="font-display text-2xl sm:text-3xl text-white">
                    {hud.status === 'won' ? lilyEscapeCopy.curseEndedTitle : lilyEscapeCopy.gameOverTitle}
                  </h2>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    {hud.status === 'won' ? lilyEscapeCopy.curseEndedText : lilyEscapeCopy.caughtText}
                  </p>
                  {hud.status === 'lost' ? (
                    <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
                      <button data-gp-item="true" onClick={handleRestart} className="min-h-[46px] px-6 py-3 bg-red-900 hover:bg-red-800 border border-red-400 text-white font-semibold cursor-pointer">{lilyEscapeCopy.retryButton}</button>
                      <button data-gp-item="true" onClick={handleBack} className="min-h-[46px] px-6 py-3 bg-[#17121c] hover:bg-[#211a27] border border-zinc-600 text-zinc-200 cursor-pointer">{lilyEscapeCopy.giveUpButton}</button>
                    </div>
                  ) : (
                    <button data-gp-item="true" onClick={handleBack} className="min-h-[46px] px-6 py-3 bg-emerald-900 hover:bg-emerald-800 border border-emerald-400 text-white font-semibold cursor-pointer">{lilyEscapeCopy.returnButton}</button>
                  )}
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 z-30 bg-black/90 flex items-center justify-center p-2.5 sm:p-4">
                <div ref={!isDualWindowSplit ? endModalRef : undefined} className="max-w-sm w-full bg-[#0e0a12] border border-red-800/75 p-4 sm:p-6 text-center space-y-3.5 sm:space-y-4 max-h-[94%] overflow-y-auto">
                  <div className="flex justify-center">{hud.status === 'won' ? <Trophy className="w-10 h-10 text-amber-400" /> : <Eye className="w-10 h-10 text-red-500" />}</div>
                  <h2 className="font-display text-2xl text-white">{hud.status === 'won' ? t.slender.winTitle : t.slender.loseTitle}</h2>
                  <p className="text-xs text-zinc-300 leading-relaxed">{hud.status === 'won' ? t.slender.winDesc : t.slender.loseDesc}</p>
                  <div className="text-xs font-mono-tabular text-amber-300">{t.slender.books}: {hud.books} / {hud.booksGoal} · {hud.elapsedSec}s</div>
                  {!isDualWindowSplit && (
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                      <button data-gp-item="true" onClick={() => { soundEngine.playUiClick(); handleBack(); }} className="min-h-[42px] px-4 py-2 bg-[#17121c] border border-zinc-700 text-xs text-zinc-200 cursor-pointer">{t.backHub}</button>
                      <button data-gp-item="true" onClick={() => { soundEngine.playUiClick(); handleRestart(); }} className="min-h-[42px] px-4 py-2 bg-[#17121c] border border-red-500 text-xs font-semibold text-white cursor-pointer">{t.restart}</button>
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* Dual-Screen Hinge + Bottom Companion Screen */}
      {isDualWindowSplit && (
        <>
          <div
            style={isHorizSplit ? { width: ds.hingePx, height: '100%' } : { height: ds.hingePx }}
            className={`${isHorizSplit ? 'border-x' : 'w-full border-y'} shrink-0 bg-black border-zinc-900`}
          />
          <div
            style={
              isHorizSplit
                ? { width: ds.bottomPanePx, height: '100%' }
                : { height: ds.bottomPanePx }
            }
            className={`${
              isHorizSplit ? 'h-full' : 'w-full'
            } shrink-0 flex flex-col justify-between gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:py-2 bg-[#09070d] overflow-y-auto pb-[env(safe-area-inset-bottom)]`}
          >
            {/* Telemetry & Threat Alert Strip */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono-tabular shrink-0">
              <div className="bg-[#120e17] border border-amber-800/60 px-2.5 py-1 text-amber-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {t.slender.books}: <strong className="text-white">{hud.books}</strong> / {hud.booksGoal}
                </span>
              </div>
              <div className="bg-[#120e17] border border-zinc-800 px-2.5 py-1 text-cyan-300">
                {t.slender.stamina}: {hud.stamina}%
              </div>
              <div
                className={`border px-2.5 py-1 flex items-center gap-1 ${
                  hud.flashlightOn
                    ? 'bg-amber-950/60 border-amber-600/70 text-amber-200'
                    : 'bg-[#120e17] border-zinc-800 text-zinc-400'
                }`}
              >
                <Flashlight className="w-3 h-3" />
                <span>{hud.flashlightOn ? 'ON' : 'OFF'}</span>
              </div>
              {hud.stalkerActive && hud.dangerLevel > 28 && (
                <div className="bg-red-950/95 border border-red-600 px-2.5 py-1 text-red-200 font-bold">
                  {t.slender.dangerNear}
                </div>
              )}
            </div>

            {hud.status !== 'playing' && !paused ? (
              <div
                ref={endModalRef}
                className="flex-1 flex flex-wrap items-center justify-center gap-2.5"
              >
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    handleBack();
                  }}
                  className="min-h-[44px] px-4 py-2 bg-[#17121c] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {t.backHub}
                </button>
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    handleRestart();
                  }}
                  className="min-h-[44px] px-4 py-2 bg-[#17121c] border border-red-500 text-xs font-semibold text-white cursor-pointer"
                >
                  {t.restart}
                </button>
              </div>
            ) : (
              /* Bottom Controls: Virtual Move Pad + Look Touchpad + Action Buttons */
              <div className="flex-1 min-h-0 flex items-center justify-between gap-2.5">
                {/* Left Virtual Move Pad */}
                <div
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    const rect = e.currentTarget.getBoundingClientRect();
                    const cx = rect.left + rect.width / 2;
                    const cy = rect.top + rect.height / 2;
                    dsMovePointerRef.current = { id: e.pointerId, cx, cy };
                    touchControlRef.current.moveX = THREE.MathUtils.clamp((e.clientX - cx) / 36, -1, 1);
                    touchControlRef.current.moveZ = THREE.MathUtils.clamp((e.clientY - cy) / 36, -1, 1);
                  }}
                  onPointerMove={(e) => {
                    if (!dsMovePointerRef.current || dsMovePointerRef.current.id !== e.pointerId) return;
                    touchControlRef.current.moveX = THREE.MathUtils.clamp(
                      (e.clientX - dsMovePointerRef.current.cx) / 36,
                      -1,
                      1
                    );
                    touchControlRef.current.moveZ = THREE.MathUtils.clamp(
                      (e.clientY - dsMovePointerRef.current.cy) / 36,
                      -1,
                      1
                    );
                  }}
                  onPointerUp={() => {
                    dsMovePointerRef.current = null;
                    touchControlRef.current.moveX = 0;
                    touchControlRef.current.moveZ = 0;
                  }}
                  onPointerCancel={() => {
                    dsMovePointerRef.current = null;
                    touchControlRef.current.moveX = 0;
                    touchControlRef.current.moveZ = 0;
                  }}
                  className="w-24 h-24 shrink-0 rounded-full bg-black/75 border border-zinc-700 flex items-center justify-center text-[10px] tracking-wider text-zinc-400 touch-none cursor-pointer"
                >
                  MOVE
                </div>

                {/* Center Drag-to-Look Camera Pad */}
                <div
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    dsLookPointerRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
                  }}
                  onPointerMove={(e) => {
                    if (!dsLookPointerRef.current || dsLookPointerRef.current.id !== e.pointerId) return;
                    touchControlRef.current.lookDeltaX += e.clientX - dsLookPointerRef.current.x;
                    touchControlRef.current.lookDeltaY += e.clientY - dsLookPointerRef.current.y;
                    dsLookPointerRef.current.x = e.clientX;
                    dsLookPointerRef.current.y = e.clientY;
                  }}
                  onPointerUp={() => {
                    dsLookPointerRef.current = null;
                  }}
                  onPointerCancel={() => {
                    dsLookPointerRef.current = null;
                  }}
                  className="flex-1 h-full max-h-[116px] bg-[#120e18] border border-[#2c2236] flex items-center justify-center text-[11px] uppercase tracking-widest text-zinc-400 touch-none cursor-crosshair select-none"
                >
                  <Eye className="w-4 h-4 mr-1.5 text-zinc-500" />
                  LOOK
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    onClick={() => {
                      touchControlRef.current.grabQueued = true;
                    }}
                    className="min-h-[44px] px-3.5 bg-amber-900/90 active:bg-amber-700 border border-amber-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 touch-none cursor-pointer"
                  >
                    <Hand className="w-4 h-4" />
                    {t.slender.grab}
                  </button>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        touchControlRef.current.flashlightToggleQueued = true;
                      }}
                      className="min-h-[44px] px-3 bg-black/80 active:bg-zinc-800 border border-zinc-600 text-xs text-zinc-200 flex items-center justify-center touch-none cursor-pointer"
                    >
                      <Flashlight className="w-4 h-4" />
                    </button>
                    <button
                      onPointerDown={() => {
                        touchControlRef.current.sprint = true;
                      }}
                      onPointerUp={() => {
                        touchControlRef.current.sprint = false;
                      }}
                      onPointerCancel={() => {
                        touchControlRef.current.sprint = false;
                      }}
                      onPointerLeave={() => {
                        touchControlRef.current.sprint = false;
                      }}
                      className="min-h-[44px] px-3 bg-red-900/90 active:bg-red-700 border border-red-500 text-xs font-semibold text-white touch-none cursor-pointer"
                    >
                      {t.slender.sprint}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <MinigamePauseModal
        open={paused && !introOpen}
        title={lilyEscapeCopy?.title ?? t.cards.slender_library.title}
        pauseHeading={pauseLabel}
        resumeLabel={resumeLabel}
        restartLabel={t.restart}
        backHubLabel={t.backHub}
        onResume={() => setPaused(false)}
        onRestart={handleRestart}
        onBackHub={handleBack}
      />
    </div>
  );
};
