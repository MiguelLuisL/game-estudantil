import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Flag, Pause, RotateCcw, Trophy } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { MinigameBundle } from '../../i18n/minigameTranslations';
import { ControlMode, Gender } from '../../types/game';
import { useDualScreen, useViewportLayout } from '../../utils/deviceLayout';
import { GamepadButtonTracker, getActiveGamepad, useGamepadConnected } from '../../utils/gamepad';
import {
  publishDualScreenState,
  readLastDualScreenState,
  subscribeDualScreenCommands,
} from '../../utils/dualScreenBridge';
import { useGamepadNav } from '../../utils/useGamepadNav';
import { MinigamePauseModal } from './MinigamePauseModal';

interface Kart3DGameProps {
  t: MinigameBundle;
  gender: Gender;
  controlMode?: ControlMode;
  wonLevels?: number[];
  pauseLabel?: string;
  resumeLabel?: string;
  onBack: () => void;
  onRecordWin: (levelIndex: number, timeSec: number) => void;
}

type HorrorTheme =
  | 'school_courtyard'
  | 'cemetery'
  | 'cursed_woods'
  | 'asylum_ward'
  | 'blood_lake'
  | 'catacombs'
  | 'forbidden_library'
  | 'boiler_hell'
  | 'crimson_cathedral'
  | 'final_abyss';

interface LevelSpec {
  id: number;
  horrorTheme: HorrorTheme;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  sunColor: number;
  sunIntensity: number;
  moonColor: number;
  groundColorA: string;
  groundColorB: string;
  curbColorA: string;
  curbColorB: string;
  barrierAccent: number;
  lampColor: number;
  roadWidth: number;
  aiSpeedBase: number;
  boostCount: number;
  waypoints: [number, number, number][];
}

const LEVELS: LevelSpec[] = [
  {
    id: 0,
    // 1. Midnight School Courtyard
    horrorTheme: 'school_courtyard',
    skyColor: 0x0b1022,
    fogColor: 0x101730,
    fogDensity: 0.0036,
    hemiSky: 0x6f8cd6,
    hemiGround: 0x18241d,
    sunColor: 0xcbd5ff,
    sunIntensity: 1.55,
    moonColor: 0xe2e8f0,
    groundColorA: '#17231e',
    groundColorB: '#121b18',
    curbColorA: '#dc2626',
    curbColorB: '#cbd5e1',
    barrierAccent: 0xdc2626,
    lampColor: 0xfef08a,
    roadWidth: 14.0,
    aiSpeedBase: 37,
    boostCount: 4,
    waypoints: [
      // Intro layout: one readable front straight, a broad right sweeper, a tighter
      // lower hairpin, then a flowing left-right section before returning to the grid.
      [0, 0, 76],
      [42, 0, 76],
      [78, 0, 64],
      [96, 0, 34],
      [94, 0, 0],
      [72, 0, -26],
      [32, 0, -34],
      [8, 0, -50],
      [-4, 0, -80],
      [-38, 0, -92],
      [-76, 0, -78],
      [-92, 0, -48],
      [-84, 0, -12],
      [-96, 0, 24],
      [-72, 0, 58],
      [-38, 0, 72],
    ],
  },
  {
    id: 1,
    // 2. Misty Cemetery
    horrorTheme: 'cemetery',
    skyColor: 0x12161f,
    fogColor: 0x1c232d,
    fogDensity: 0.0046,
    hemiSky: 0x8ea3bd,
    hemiGround: 0x1c211e,
    sunColor: 0xdbeafe,
    sunIntensity: 1.35,
    moonColor: 0xcbd5e1,
    groundColorA: '#1e2421',
    groundColorB: '#161b19',
    curbColorA: '#64748b',
    curbColorB: '#1e293b',
    barrierAccent: 0x38bdf8,
    lampColor: 0x67e8f9,
    roadWidth: 13.4,
    aiSpeedBase: 40,
    boostCount: 4,
    waypoints: [
      [0, 0, 82],
      [56, 0, 82],
      [96, 0, 52],
      [84, 0, 8],
      [98, 0, -38],
      [62, 0, -82],
      [10, 0, -62],
      [-40, 0, -88],
      [-88, 0, -62],
      [-96, 0, -12],
      [-62, 0, 18],
      [-90, 0, 54],
      [-58, 0, 82],
    ],
  },
  {
    id: 2,
    // 3. Whispering Cursed Woods
    horrorTheme: 'cursed_woods',
    skyColor: 0x0e1410,
    fogColor: 0x161f16,
    fogDensity: 0.0048,
    hemiSky: 0x6f8f72,
    hemiGround: 0x141a10,
    sunColor: 0xfdba74,
    sunIntensity: 1.45,
    moonColor: 0xfef3c7,
    groundColorA: '#172315',
    groundColorB: '#111a0f',
    curbColorA: '#f59e0b',
    curbColorB: '#1c1917',
    barrierAccent: 0xf59e0b,
    lampColor: 0xfbbf24,
    roadWidth: 12.8,
    aiSpeedBase: 42,
    boostCount: 5,
    waypoints: [
      [0, 0, 86],
      [60, 0, 86],
      [102, 0, 56],
      [92, 0, 12],
      [54, 0, -10],
      [90, 0, -48],
      [66, 0, -90],
      [16, 0, -76],
      [-22, 0, -98],
      [-74, 0, -78],
      [-98, 0, -30],
      [-56, 0, 4],
      [-96, 0, 44],
      [-64, 0, 82],
    ],
  },
  {
    id: 3,
    // 4. Abandoned Asylum Ward
    horrorTheme: 'asylum_ward',
    skyColor: 0x081316,
    fogColor: 0x0e1f22,
    fogDensity: 0.0046,
    hemiSky: 0x5ea8a5,
    hemiGround: 0x13191b,
    sunColor: 0xccfbf1,
    sunIntensity: 1.38,
    moonColor: 0x99f6e4,
    groundColorA: '#1b2426',
    groundColorB: '#131b1c',
    curbColorA: '#14b8a6',
    curbColorB: '#f1f5f9',
    barrierAccent: 0x14b8a6,
    lampColor: 0x5eead4,
    roadWidth: 12.4,
    aiSpeedBase: 44,
    boostCount: 5,
    waypoints: [
      [0, 0, 88],
      [64, 0, 88],
      [104, 0, 62],
      [104, 0, 12],
      [62, 0, -14],
      [102, 0, -56],
      [74, 0, -96],
      [16, 0, -96],
      [-14, 0, -68],
      [-66, 0, -96],
      [-104, 0, -60],
      [-96, 0, -8],
      [-58, 0, 22],
      [-100, 0, 52],
      [-68, 0, 88],
    ],
  },
  {
    id: 4,
    // 5. Blood Lake (Lake Street Nightmare)
    horrorTheme: 'blood_lake',
    skyColor: 0x1a060b,
    fogColor: 0x260911,
    fogDensity: 0.0042,
    hemiSky: 0xb91c1c,
    hemiGround: 0x1a090d,
    sunColor: 0xfca5a5,
    sunIntensity: 1.45,
    moonColor: 0xef4444,
    groundColorA: '#231015',
    groundColorB: '#180a0e',
    curbColorA: '#e11d48',
    curbColorB: '#0f172a',
    barrierAccent: 0xe11d48,
    lampColor: 0xf87171,
    roadWidth: 12.0,
    aiSpeedBase: 46,
    boostCount: 5,
    waypoints: [
      [0, 0, 92],
      [68, 0, 92],
      [112, 0, 58],
      [110, 0, 6],
      [74, 0, -32],
      [96, 0, -78],
      [48, 0, -104],
      [0, 0, -74],
      [-52, 0, -102],
      [-104, 0, -72],
      [-106, 0, -18],
      [-68, 0, 14],
      [-104, 0, 54],
      [-68, 0, 90],
    ],
  },
  {
    id: 5,
    // 6. Cursed Catacombs & Crypt
    horrorTheme: 'catacombs',
    skyColor: 0x0c080a,
    fogColor: 0x140d0e,
    fogDensity: 0.005,
    hemiSky: 0xa16207,
    hemiGround: 0x160f0d,
    sunColor: 0xfed7aa,
    sunIntensity: 1.32,
    moonColor: 0xfb923c,
    groundColorA: '#1c1715',
    groundColorB: '#14100e',
    curbColorA: '#ea580c',
    curbColorB: '#e7e5e4',
    barrierAccent: 0xea580c,
    lampColor: 0xfb923c,
    roadWidth: 11.8,
    aiSpeedBase: 48,
    boostCount: 5,
    waypoints: [
      [0, 0, 94],
      [62, 0, 94],
      [106, 0, 64],
      [102, 0, 14],
      [56, 0, 2],
      [98, 0, -44],
      [78, 0, -98],
      [22, 0, -102],
      [-14, 0, -70],
      [-58, 0, -104],
      [-106, 0, -68],
      [-102, 0, -16],
      [-64, 0, 16],
      [-102, 0, 58],
      [-64, 0, 94],
    ],
  },
  {
    id: 6,
    // 7. Forbidden Infinite Library
    horrorTheme: 'forbidden_library',
    skyColor: 0x090716,
    fogColor: 0x110c24,
    fogDensity: 0.0044,
    hemiSky: 0x7c3aed,
    hemiGround: 0x130d1e,
    sunColor: 0xddd6fe,
    sunIntensity: 1.38,
    moonColor: 0xc084fc,
    groundColorA: '#1a1329',
    groundColorB: '#120d1d',
    curbColorA: '#9333ea',
    curbColorB: '#fde047',
    barrierAccent: 0xa855f7,
    lampColor: 0xfde047,
    roadWidth: 11.5,
    aiSpeedBase: 50,
    boostCount: 6,
    waypoints: [
      [0, 0, 96],
      [76, 0, 96],
      [118, 0, 68],
      [118, 0, 20],
      [76, 0, -2],
      [114, 0, -42],
      [92, 0, -96],
      [24, 0, -96],
      [-24, 0, -76],
      [-86, 0, -96],
      [-118, 0, -54],
      [-108, 0, -4],
      [-66, 0, 24],
      [-114, 0, 60],
      [-76, 0, 96],
    ],
  },
  {
    id: 7,
    // 8. Hell Boilers Factory
    horrorTheme: 'boiler_hell',
    skyColor: 0x190905,
    fogColor: 0x261008,
    fogDensity: 0.0046,
    hemiSky: 0xea580c,
    hemiGround: 0x1c0d07,
    sunColor: 0xfdba74,
    sunIntensity: 1.5,
    moonColor: 0xf97316,
    groundColorA: '#24140e',
    groundColorB: '#190d09',
    curbColorA: '#facc15',
    curbColorB: '#18181b',
    barrierAccent: 0xf97316,
    lampColor: 0xfdba74,
    roadWidth: 11.2,
    aiSpeedBase: 52,
    boostCount: 6,
    waypoints: [
      [0, 0, 98],
      [72, 0, 98],
      [116, 0, 64],
      [110, 0, 12],
      [62, 0, -10],
      [108, 0, -58],
      [68, 0, -106],
      [12, 0, -84],
      [-26, 0, -110],
      [-86, 0, -94],
      [-118, 0, -44],
      [-74, 0, -8],
      [-114, 0, 42],
      [-74, 0, 94],
    ],
  },
  {
    id: 8,
    // 9. Crimson Moon Cathedral
    horrorTheme: 'crimson_cathedral',
    skyColor: 0x14040a,
    fogColor: 0x210710,
    fogDensity: 0.0044,
    hemiSky: 0xe11d48,
    hemiGround: 0x17090f,
    sunColor: 0xfecdd3,
    sunIntensity: 1.4,
    moonColor: 0xf43f5e,
    groundColorA: '#1d121a',
    groundColorB: '#140c12',
    curbColorA: '#be123c',
    curbColorB: '#f8fafc',
    barrierAccent: 0xf43f5e,
    lampColor: 0xfda4af,
    roadWidth: 11.0,
    aiSpeedBase: 54,
    boostCount: 6,
    waypoints: [
      [0, 0, 102],
      [78, 0, 102],
      [122, 0, 66],
      [122, 0, 10],
      [72, 0, -16],
      [112, 0, -64],
      [68, 0, -110],
      [12, 0, -88],
      [-22, 0, -114],
      [-84, 0, -100],
      [-122, 0, -50],
      [-78, 0, -12],
      [-120, 0, 38],
      [-78, 0, 96],
    ],
  },
  {
    id: 9,
    // 10. Final Abyssal Cataclysm GP
    horrorTheme: 'final_abyss',
    skyColor: 0x05030a,
    fogColor: 0x0c0617,
    fogDensity: 0.0042,
    hemiSky: 0x9333ea,
    hemiGround: 0x140716,
    sunColor: 0xf5d0fe,
    sunIntensity: 1.45,
    moonColor: 0xdc2626,
    groundColorA: '#130c1c',
    groundColorB: '#0b0711',
    curbColorA: '#dc2626',
    curbColorB: '#9333ea',
    barrierAccent: 0xdc2626,
    lampColor: 0xe879f9,
    roadWidth: 10.7,
    aiSpeedBase: 56,
    boostCount: 7,
    waypoints: [
      [0, 0, 108],
      [82, 0, 108],
      [128, 0, 72],
      [124, 0, 14],
      [72, 0, -12],
      [118, 0, -66],
      [74, 0, -116],
      [18, 0, -90],
      [-24, 0, -118],
      [-90, 0, -102],
      [-126, 0, -48],
      [-78, 0, -10],
      [-122, 0, 42],
      [-82, 0, 102],
    ],
  },
];


function buildKartScareLandmark(theme: HorrorTheme, accentColor: number): THREE.Group {
  const group = new THREE.Group();
  const shadow = new THREE.MeshBasicMaterial({ color: 0x08060d, transparent: true, opacity: 0.92 });
  const glow = new THREE.MeshBasicMaterial({ color: accentColor });
  const bone = new THREE.MeshStandardMaterial({ color: 0xc8c1b4, roughness: 0.92 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, position: [number, number, number], scale = 1) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.setScalar(scale);
    group.add(mesh);
    return mesh;
  };

  // Each circuit gets its own quick roadside apparition rather than a generic jump-scare prop.
  switch (theme) {
    case 'school_courtyard': {
      add(new THREE.ConeGeometry(1.15, 3.8, 7), shadow, [0, 1.9, 0]);
      add(new THREE.SphereGeometry(0.58, 10, 8), shadow, [0, 4.05, 0.08]);
      add(new THREE.BoxGeometry(1.8, 0.16, 0.2), glow, [0, 3.45, 0.48]);
      break;
    }
    case 'cemetery': {
      add(new THREE.BoxGeometry(2.2, 3.5, 0.42), bone, [0, 1.8, 0]);
      add(new THREE.BoxGeometry(0.28, 1.9, 0.5), glow, [0, 3.35, 0]);
      add(new THREE.BoxGeometry(1.4, 0.25, 0.5), glow, [0, 3.75, 0]);
      add(new THREE.SphereGeometry(0.34, 8, 8), shadow, [0, 3.95, 0.28]);
      break;
    }
    case 'cursed_woods': {
      add(new THREE.CylinderGeometry(0.5, 0.9, 5.2, 7), shadow, [0, 2.6, 0]);
      [-1, 1].forEach((side) => {
        const branch = add(new THREE.CylinderGeometry(0.13, 0.24, 2.8, 5), shadow, [side * 1.25, 2.9, 0]);
        branch.rotation.z = side * 0.74;
      });
      add(new THREE.SphereGeometry(0.17, 8, 8), glow, [-0.3, 3.75, 0.5]);
      add(new THREE.SphereGeometry(0.17, 8, 8), glow, [0.3, 3.75, 0.5]);
      break;
    }
    case 'asylum_ward': {
      add(new THREE.BoxGeometry(1.5, 4.2, 0.9), shadow, [0, 2.1, 0]);
      add(new THREE.SphereGeometry(0.66, 10, 8), bone, [0, 4.35, 0.1]);
      for (let bar = -2; bar <= 2; bar++) add(new THREE.CylinderGeometry(0.055, 0.055, 1.8, 5), glow, [bar * 0.22, 4.3, 0.62]);
      break;
    }
    case 'blood_lake': {
      add(new THREE.SphereGeometry(1.25, 10, 8), shadow, [0, 0.8, 0]);
      for (let finger = -2; finger <= 2; finger++) {
        const claw = add(new THREE.CylinderGeometry(0.09, 0.16, 2.8 - Math.abs(finger) * 0.32, 5), glow, [finger * 0.36, 2.2, 0]);
        claw.rotation.z = -finger * 0.14;
      }
      break;
    }
    case 'catacombs': {
      add(new THREE.SphereGeometry(1.05, 10, 8), bone, [0, 3.7, 0]);
      add(new THREE.BoxGeometry(1.05, 0.72, 0.82), bone, [0, 2.85, 0.12]);
      add(new THREE.SphereGeometry(0.2, 8, 8), shadow, [-0.38, 3.85, 0.88]);
      add(new THREE.SphereGeometry(0.2, 8, 8), shadow, [0.38, 3.85, 0.88]);
      for (let rib = -2; rib <= 2; rib++) add(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 5), glow, [rib * 0.28, 1.5, 0]);
      break;
    }
    case 'forbidden_library': {
      add(new THREE.BoxGeometry(1.45, 0.18, 2.2), shadow, [-0.78, 2.2, 0]);
      add(new THREE.BoxGeometry(1.45, 0.18, 2.2), glow, [0.78, 2.2, 0]);
      add(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 6), shadow, [0, 3.5, 0]);
      for (let page = -1; page <= 1; page++) add(new THREE.PlaneGeometry(1.1, 1.55), bone, [page * 0.95, 3.9 + Math.abs(page) * 0.25, 0.1]);
      break;
    }
    case 'boiler_hell': {
      add(new THREE.CylinderGeometry(0.8, 1.5, 3.3, 8), shadow, [0, 1.55, 0]);
      add(new THREE.ConeGeometry(1.0, 3.8, 7), glow, [0, 4.9, 0]);
      add(new THREE.SphereGeometry(0.48, 8, 8), shadow, [0, 2.6, 0.8]);
      break;
    }
    case 'crimson_cathedral': {
      add(new THREE.SphereGeometry(0.72, 10, 8), bone, [0, 3.7, 0]);
      [-1, 1].forEach((side) => {
        const wing = add(new THREE.ConeGeometry(1.2, 3.8, 6), shadow, [side * 1.4, 2.7, -0.12]);
        wing.rotation.z = side * -0.56;
        const horn = add(new THREE.ConeGeometry(0.32, 1.5, 5), glow, [side * 0.55, 4.7, 0.15]);
        horn.rotation.z = side * -0.24;
      });
      break;
    }
    case 'final_abyss': {
      add(new THREE.ConeGeometry(1.75, 5.2, 8), shadow, [0, 2.6, 0]);
      add(new THREE.SphereGeometry(0.8, 12, 10), glow, [0, 4.5, 0.45]);
      add(new THREE.SphereGeometry(0.34, 10, 8), shadow, [0, 4.5, 1.1]);
      for (let shard = 0; shard < 5; shard++) {
        const piece = add(new THREE.OctahedronGeometry(0.42), glow, [Math.cos(shard * 1.25) * 1.5, 2.2 + (shard % 3) * 0.9, Math.sin(shard * 1.25) * 0.8]);
        piece.rotation.set(shard, shard * 0.7, 0.3);
      }
      break;
    }
  }
  return group;
}

const TOTAL_LAPS = 3;

// Pre-allocated scratch vectors for zero GC pressure in the animation loop
const _vUp = new THREE.Vector3(0, 1, 0);
const _vRight = new THREE.Vector3();
const _vAim = new THREE.Vector3();
const _vRel = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();

function createCarbonFiberTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 64;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d')!;

  const rghCanvas = document.createElement('canvas');
  rghCanvas.width = size;
  rghCanvas.height = size;
  const rCtx = rghCanvas.getContext('2d')!;

  cCtx.fillStyle = '#14171f';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#5a5a5a';
  rCtx.fillRect(0, 0, size, size);

  const cell = 8;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const alt = ((x / cell + y / cell) % 2) === 0;
      cCtx.fillStyle = alt ? '#232834' : '#0f1218';
      cCtx.fillRect(x, y, cell, cell / 2);
      cCtx.fillStyle = alt ? '#181b24' : '#2a303f';
      cCtx.fillRect(x, y + cell / 2, cell, cell / 2);

      rCtx.fillStyle = alt ? '#3c3c3c' : '#787878';
      rCtx.fillRect(x, y, cell, cell / 2);
    }
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  map.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(rghCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 8);
  roughnessMap.anisotropy = maxAniso;

  return { map, roughnessMap };
}

function createTireTreadTexture(accentCss: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#111216';
  ctx.fillRect(0, 0, 128, 256);

  // Diagonal racing tread grooves
  ctx.strokeStyle = '#07080b';
  ctx.lineWidth = 4;
  for (let y = 0; y < 256; y += 20) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(54, y + 10);
    ctx.moveTo(112, y);
    ctx.lineTo(74, y + 10);
    ctx.stroke();
  }
  // Center water channel & worn rubber sheen
  ctx.fillStyle = '#181a20';
  ctx.fillRect(56, 0, 16, 256);
  // Subtle racing sidewall accent stripe
  ctx.fillStyle = accentCss;
  ctx.fillRect(4, 0, 5, 256);
  ctx.fillRect(119, 0, 5, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createDashDisplayTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#040812';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 60);

  // RPM shift LEDs
  const ledColors = ['#22c55e', '#22c55e', '#22c55e', '#eab308', '#eab308', '#ef4444', '#ef4444'];
  ledColors.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(10 + i * 16, 8, 12, 8);
  });
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('198 RPM', 64, 48);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAsphaltTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d')!;

  const rghCanvas = document.createElement('canvas');
  rghCanvas.width = size;
  rghCanvas.height = size;
  const rCtx = rghCanvas.getContext('2d')!;

  cCtx.fillStyle = '#20222a';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c4c4c4';
  rCtx.fillRect(0, 0, size, size);

  const leftGroove = cCtx.createLinearGradient(size * 0.16, 0, size * 0.42, 0);
  leftGroove.addColorStop(0, 'rgba(8,10,14,0)');
  leftGroove.addColorStop(0.5, 'rgba(8,10,14,0.38)');
  leftGroove.addColorStop(1, 'rgba(8,10,14,0)');
  cCtx.fillStyle = leftGroove;
  cCtx.fillRect(size * 0.16, 0, size * 0.26, size);

  const rightGroove = cCtx.createLinearGradient(size * 0.58, 0, size * 0.84, 0);
  rightGroove.addColorStop(0, 'rgba(8,10,14,0)');
  rightGroove.addColorStop(0.5, 'rgba(8,10,14,0.38)');
  rightGroove.addColorStop(1, 'rgba(8,10,14,0)');
  cCtx.fillStyle = rightGroove;
  cCtx.fillRect(size * 0.58, 0, size * 0.26, size);

  rCtx.fillStyle = 'rgba(105,105,105,0.45)';
  rCtx.fillRect(size * 0.23, 0, size * 0.12, size);
  rCtx.fillRect(size * 0.65, 0, size * 0.12, size);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + (i % 3);
    const bright = i % 3 === 0;
    cCtx.fillStyle = bright ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.16)';
    cCtx.fillRect(x, y, w, w);
    rCtx.fillStyle = bright ? 'rgba(235,235,235,0.22)' : 'rgba(135,135,135,0.22)';
    rCtx.fillRect(x, y, w, w);
  }

  cCtx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  cCtx.fillRect(10, 0, 12, size);
  cCtx.fillRect(size - 22, 0, 12, size);

  cCtx.fillStyle = 'rgba(226, 232, 240, 0.25)';
  for (let i = 0; i < 4; i++) {
    cCtx.fillRect(size / 2 - 3, i * 128 + 20, 6, 56);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 64);
  map.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(rghCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 64);
  roughnessMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(rghCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 64);
  bumpMap.anisotropy = maxAniso;

  return { map, roughnessMap, bumpMap };
}

function createCurbTexture(curbA: string, curbB: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const segs = 4;
  const h = 512 / segs;
  for (let i = 0; i < segs; i++) {
    ctx.fillStyle = i % 2 === 0 ? curbA : curbB;
    ctx.fillRect(0, i * h, 128, h);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(8, i * h + 14, 24, h * 0.4);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, i * h, 128, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 105);
  tex.anisotropy = maxAniso;
  return tex;
}

function createTurfTexture(colorA: string, colorB: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = colorB;
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 512, 32);
  }
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  tex.anisotropy = maxAniso;
  return tex;
}

function createGravelTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3c3733';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const tone = 42 + (i % 50);
    ctx.fillStyle = `rgb(${tone + 8}, ${tone + 4}, ${tone})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 70);
  tex.anisotropy = maxAniso;
  return tex;
}

function createFinishTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const size = 16;
  for (let y = 0; y < 64; y += size) {
    for (let x = 0; x < 256; x += size) {
      ctx.fillStyle = (x / size + y / size) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBannerTexture(label: string, bgHex: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 768, 128);
  // Mario Kart style checkered end caps
  const sq = 16;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(col * sq, row * sq, sq, sq);
      ctx.fillRect(768 - (col + 1) * sq, row * sq, sq, sq);
    }
  }
  ctx.fillStyle = accentHex;
  ctx.fillRect(64, 0, 640, 14);
  ctx.fillRect(64, 114, 640, 14);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), 384, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createNumberPlateTexture(num: string, accent: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 112, 112);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(num, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.78)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.44)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

interface KartBuild {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  driverHead: THREE.Group;
  frontWheels: THREE.Group[];
  spinWheels: THREE.Group[];
  steeringWheel: THREE.Group;
  flames: THREE.Mesh[];
  brakeLightMat: THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
}

function buildKartMesh(
  bodyHex: number,
  accentHex: number,
  numberText: string,
  isFemale: boolean,
  isPlayer: boolean,
  shadowTex: THREE.CanvasTexture,
  carbonTex: { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture },
  dashTex: THREE.CanvasTexture,
  maxAniso: number
): KartBuild {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const paintColor = new THREE.Color(bodyHex);
  const accentColor = new THREE.Color(accentHex);

  // Ground contact shadow plane
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 4.35),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.056;
  group.add(contactShadow);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    metalness: 0.62,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    metalness: 0.45,
    roughness: 0.24,
    clearcoat: 0.9,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.88,
    roughness: 0.24,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    map: carbonTex.map,
    roughnessMap: carbonTex.roughnessMap,
    color: 0xffffff,
    metalness: 0.3,
    roughness: 0.42,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.95,
    roughness: 0.12,
  });
  const burntPipeMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    metalness: 0.94,
    roughness: 0.18,
    iridescence: 0.8,
  });
  const tireTex = createTireTreadTexture(`#${accentColor.getHexString()}`, maxAniso);
  const tireMat = new THREE.MeshStandardMaterial({
    map: tireTex,
    roughness: 0.84,
    metalness: 0.04,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.9,
    roughness: 0.22,
  });
  const brakeCaliperMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.45,
    roughness: 0.28,
  });
  const grilleMat = new THREE.MeshStandardMaterial({
    color: 0x090b10,
    metalness: 0.6,
    roughness: 0.72,
  });

  // 1. Carbon Undertray Floor Pan & Rear Aero Venturi Diffuser Strakes
  const floorTray = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.09, 2.86), carbonMat);
  floorTray.position.set(0, 0.23, 0.04);
  floorTray.castShadow = true;
  bodyGroup.add(floorTray);

  const diffuserBase = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.42), carbonMat);
  diffuserBase.position.set(0, 0.24, 1.38);
  diffuserBase.rotation.x = -0.22;
  bodyGroup.add(diffuserBase);
  [-0.52, -0.18, 0.18, 0.52].forEach((fx) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.44), carbonMat);
    fin.position.set(fx, 0.22, 1.42);
    bodyGroup.add(fin);
  });

  // 2. Tubular Steel Racing Chassis + Front Double-Wishbone Suspension Arms + Rear Live Axle
  [-0.56, 0.56].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 2.9, 8), steelMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(x, 0.3, 0.02);
    bodyGroup.add(rail);
  });
  [-1, 1].forEach((side) => {
    // Upper and lower front A-arms connecting chassis frame to wheel hubs
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 6), steelMat);
    upperArm.rotation.z = Math.PI / 2;
    upperArm.position.set(side * 0.72, 0.42, -1.08);
    bodyGroup.add(upperArm);

    const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.66, 6), steelMat);
    lowerArm.rotation.z = Math.PI / 2;
    lowerArm.position.set(side * 0.72, 0.3, -1.08);
    bodyGroup.add(lowerArm);
  });
  const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.26, 10), chromeMat);
  rearAxle.rotation.z = Math.PI / 2;
  rearAxle.position.set(0, 0.42, 1.04);
  bodyGroup.add(rearAxle);

  // Sculpted Front Aero Crash Bumper with wraparound winglet tips & Haunted Skull Crest
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 0.3), carbonMat);
  frontBumper.position.set(0, 0.29, -1.84);
  frontBumper.castShadow = true;
  bodyGroup.add(frontBumper);
  const bumperGlowStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.065, 0.06),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );
  bumperGlowStrip.position.set(0, 0.29, -1.99);
  bodyGroup.add(bumperGlowStrip);
  [-0.98, 0.98].forEach((x) => {
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.42), paintMat);
    winglet.position.set(x, 0.34, -1.72);
    bodyGroup.add(winglet);
  });

  // 3. Sculpted Extruded Nosecone Fairing + Nassau Cowl + Racing Number Plate + Horror Bat/Skull Crest
  const noseShape = new THREE.Shape();
  noseShape.moveTo(-0.62, 0);
  noseShape.lineTo(0.62, 0);
  noseShape.lineTo(0.42, 1.15);
  noseShape.lineTo(-0.42, 1.15);
  noseShape.closePath();
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  noseGeo.rotateX(Math.PI / 2 + 0.14);
  const noseMesh = new THREE.Mesh(noseGeo, paintMat);
  noseMesh.position.set(0, 0.6, -1.68);
  noseMesh.castShadow = true;
  bodyGroup.add(noseMesh);

  // Haunted Skull & Bat Crest on Nosecone
  const skullMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.15 });
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 0.56, -1.74);
  const skullDome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skullMat);
  crestGroup.add(skullDome);
  [-0.048, 0.048].forEach((ex) => {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 6, 6),
      new THREE.MeshBasicMaterial({ color: accentHex })
    );
    eye.position.set(ex, 0.015, -0.105);
    crestGroup.add(eye);
  });
  [-1, 1].forEach((side) => {
    const batWing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.09), accentMat);
    batWing.position.set(side * 0.2, 0.02, 0.02);
    batWing.rotation.z = side * -0.28;
    crestGroup.add(batWing);
  });
  bodyGroup.add(crestGroup);

  // Nassau upper steering cowl
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.36, 0.46), paintMat);
  cowl.position.set(0, 0.7, -0.82);
  cowl.rotation.x = -0.32;
  cowl.castShadow = true;
  bodyGroup.add(cowl);

  const plateTex = createNumberPlateTexture(numberText, `#${accentColor.getHexString()}`, maxAniso);
  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.46),
    new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.32 })
  );
  plateMesh.rotation.x = -Math.PI / 2 + 0.24;
  plateMesh.position.set(0, 0.675, -1.16);
  bodyGroup.add(plateMesh);

  // Dual LED Projector Headlights + Additive Ground Beam (plus real SpotLight for player!)
  [-0.62, 0.62].forEach((x) => {
    const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.12), carbonMat);
    hlHousing.position.set(x, 0.38, -1.87);
    bodyGroup.add(hlHousing);
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.09, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    hl.position.set(x, 0.38, -1.91);
    bodyGroup.add(hl);
  });
  if (isPlayer) {
    const headSpot = new THREE.SpotLight(0xfef9c3, 22, 58, Math.PI / 4.0, 0.65, 1.45);
    headSpot.position.set(0, 0.72, -1.85);
    headSpot.target.position.set(0, 0.1, -18);
    bodyGroup.add(headSpot);
    bodyGroup.add(headSpot.target);
  }

  // 4. Sculpted Chunky Mario-Kart Sidepods + Recessed Intake + Neon Trim Rails
  const podShape = new THREE.Shape();
  podShape.moveTo(0, 0);
  podShape.lineTo(1.66, 0);
  podShape.lineTo(1.5, 0.41);
  podShape.lineTo(0.22, 0.36);
  podShape.closePath();
  const podGeo = new THREE.ExtrudeGeometry(podShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.055,
    bevelSegments: 2,
  });
  podGeo.rotateY(Math.PI / 2);

  [-1.06, 0.68].forEach((x) => {
    const pod = new THREE.Mesh(podGeo, paintMat);
    pod.position.set(x, 0.24, 0.82);
    pod.castShadow = true;
    bodyGroup.add(pod);
  });
  // Side intake grilles & glowing racing accent stripes
  [-0.86, 0.86].forEach((x) => {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.06), grilleMat);
    intake.position.set(x, 0.44, -0.78);
    bodyGroup.add(intake);
  });
  [-1.1, 1.1].forEach((x) => {
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.11, 1.42),
      new THREE.MeshBasicMaterial({ color: accentHex })
    );
    trim.position.set(x, 0.46, 0.04);
    bodyGroup.add(trim);
  });

  // 5. Rear Engine Block + Anodized Head + Dual Flared Mario-Kart Mega-Pipes + Dual-Layer Turbo Flames
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.46, 0.54), steelMat);
  engineBlock.position.set(0.38, 0.56, 0.88);
  engineBlock.castShadow = true;
  bodyGroup.add(engineBlock);

  const cylinderHead = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.32, 12), chromeMat);
  cylinderHead.position.set(0.38, 0.88, 0.86);
  bodyGroup.add(cylinderHead);

  const airFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 10), accentMat);
  airFilter.rotation.x = Math.PI / 2;
  airFilter.position.set(-0.38, 0.64, 0.94);
  bodyGroup.add(airFilter);

  const flames: THREE.Mesh[] = [];
  [-0.44, 0.44].forEach((exX) => {
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.72, 12), burntPipeMat);
    muffler.rotation.x = Math.PI / 2 - 0.34;
    muffler.rotation.z = exX > 0 ? -0.18 : 0.18;
    muffler.position.set(exX, 0.72, 1.36);
    bodyGroup.add(muffler);

    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 14), chromeMat);
    rimRing.rotation.x = -0.34;
    rimRing.position.set(exX * 1.08, 0.84, 1.69);
    bodyGroup.add(rimRing);

    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 1.35, 10),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0 })
    );
    outerFlame.rotation.x = Math.PI / 2 - 0.25;
    outerFlame.position.set(exX * 1.12, 0.92, 2.2);
    bodyGroup.add(outerFlame);
    flames.push(outerFlame);

    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.95, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
    );
    innerFlame.rotation.x = Math.PI / 2 - 0.25;
    innerFlame.position.set(exX * 1.1, 0.88, 2.04);
    bodyGroup.add(innerFlame);
    flames.push(innerFlame);
  });

  const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
  const rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), brakeLightMat);
  rainLight.position.set(0, 0.52, 1.48);
  bodyGroup.add(rainLight);

  // 6. Dual-Plane Carbon Rear Wing + Neon Accent Bar + Painted Endplates
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.09, 0.46), carbonMat);
  mainWing.position.set(0, 1.28, 1.32);
  mainWing.rotation.x = 0.14;
  mainWing.castShadow = true;
  bodyGroup.add(mainWing);

  const flapWing = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.07, 0.24), accentMat);
  flapWing.position.set(0, 1.38, 1.46);
  flapWing.rotation.x = 0.28;
  bodyGroup.add(flapWing);

  const wingLightBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.045, 0.06),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );
  wingLightBar.position.set(0, 1.38, 1.58);
  bodyGroup.add(wingLightBar);

  [-1.02, 1.02].forEach((x) => {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.4, 0.62), paintMat);
    endplate.position.set(x, 1.29, 1.34);
    bodyGroup.add(endplate);
  });
  [-0.48, 0.48].forEach((x) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.16), steelMat);
    strut.position.set(x, 0.92, 1.28);
    bodyGroup.add(strut);
  });

  // 7. Molded Bucket Seat + Harnesses + Steering Hub (Clean Axial Spin!) + Digital Dash
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.7, 0.16), carbonMat);
  seatBack.position.set(0, 0.74, 0.44);
  seatBack.rotation.x = -0.22;
  bodyGroup.add(seatBack);

  [-0.36, 0.36].forEach((bx) => {
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.38), carbonMat);
    bolster.position.set(bx, 0.62, 0.26);
    bodyGroup.add(bolster);
  });

  const steerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.64, 8), steelMat);
  steerShaft.rotation.x = Math.PI / 3;
  steerShaft.position.set(0, 0.72, -0.78);
  bodyGroup.add(steerShaft);

  // Nested steering hub so .rotation.z spins wheel cleanly around column axis!
  const steeringHub = new THREE.Group();
  steeringHub.position.set(0, 0.9, -0.54);
  steeringHub.rotation.x = -Math.PI / 4;
  bodyGroup.add(steeringHub);

  const steeringRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 10, 18), carbonMat);
  steeringHub.add(steeringRim);
  const steeringCross = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.035), steelMat);
  steeringHub.add(steeringCross);
  const dashScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.09),
    new THREE.MeshBasicMaterial({ map: dashTex })
  );
  dashScreen.position.set(0, 0.04, 0.025);
  steeringHub.add(dashScreen);

  // 8. Expressive Mario-Kart Scale Driver + Animated Turning Head & Horror Visor Glow
  const suitMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0xbe123c : 0x1e293b,
    roughness: 0.58,
  });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.48), suitMat);
  torso.position.set(0, 0.9, 0.14);
  torso.rotation.x = 0.1;
  torso.castShadow = true;
  bodyGroup.add(torso);

  [-0.17, 0.17].forEach((hx) => {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.58, 0.5), accentMat);
    belt.position.set(hx, 0.92, 0.14);
    belt.rotation.x = 0.1;
    bodyGroup.add(belt);
  });

  [-0.38, 0.38].forEach((x) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.56, 8), suitMat);
    arm.rotation.x = Math.PI / 2 - 0.18;
    arm.rotation.z = x > 0 ? 0.34 : -0.34;
    arm.position.set(x * 0.76, 0.98, -0.22);
    bodyGroup.add(arm);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), accentMat);
    glove.position.set(x * 0.56, 0.94, -0.5);
    bodyGroup.add(glove);
  });

  const driverHead = new THREE.Group();
  driverHead.position.set(0, 1.42, 0.1);
  bodyGroup.add(driverHead);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 20, 16),
    new THREE.MeshPhysicalMaterial({
      color: accentColor,
      metalness: 0.42,
      roughness: 0.14,
      clearcoat: 1.0,
    })
  );
  helmet.castShadow = true;
  driverHead.add(helmet);

  const helmetSpoiler = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.25), paintMat);
  helmetSpoiler.position.set(0, 0.32, 0.14);
  helmetSpoiler.rotation.x = 0.25;
  driverHead.add(helmetSpoiler);

  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.398, 0.398, 0.19, 18, 1, false, Math.PI * 0.62, Math.PI * 0.76),
    new THREE.MeshPhysicalMaterial({
      color: 0x090d16,
      metalness: 0.92,
      roughness: 0.06,
      clearcoat: 1.0,
      iridescence: 0.75,
    })
  );
  driverHead.add(visor);

  // Subtle glowing visor slit eyes for horror arcade flair
  [-0.11, 0.11].forEach((ex) => {
    const vEye = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.038, 0.04),
      new THREE.MeshBasicMaterial({ color: isPlayer ? 0xfef08a : 0x38bdf8 })
    );
    vEye.position.set(ex, 0.01, -0.395);
    driverHead.add(vEye);
  });

  if (isFemale) {
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.42 })
    );
    ribbon.position.set(0, -0.04, 0.38);
    driverHead.add(ribbon);
  }

  // 9. Four Chunky Mario-Kart Wide Slick Wheels + Glowing Rim Rings + Calipers
  const frontWheels: THREE.Group[] = [];
  const spinWheels: THREE.Group[] = [];

  const wheelDefs: { x: number; y: number; z: number; r: number; w: number; front: boolean }[] = [
    { x: -1.12, y: 0.4, z: -1.1, r: 0.4, w: 0.4, front: true },
    { x: 1.12, y: 0.4, z: -1.1, r: 0.4, w: 0.4, front: true },
    { x: -1.2, y: 0.48, z: 1.06, r: 0.48, w: 0.58, front: false },
    { x: 1.2, y: 0.48, z: 1.06, r: 0.48, w: 0.58, front: false },
  ];

  wheelDefs.forEach((wd) => {
    const pivot = new THREE.Group();
    pivot.position.set(wd.x, wd.y, wd.z);

    // Roll group rotates cleanly around local X axis (axle)
    const rollGroup = new THREE.Group();

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wd.r, wd.r, wd.w, 22), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    rollGroup.add(tire);

    const rimBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(wd.r * 0.65, wd.r * 0.65, wd.w + 0.02, 16),
      chromeMat
    );
    rimBarrel.rotation.z = Math.PI / 2;
    rollGroup.add(rimBarrel);

    // Neon glowing rim ring for Mario Kart arcade readability at night
    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(wd.r * 0.62, 0.024, 6, 16),
      new THREE.MeshBasicMaterial({ color: accentHex })
    );
    rimRing.rotation.y = Math.PI / 2;
    rimRing.position.x = wd.x > 0 ? wd.w * 0.5 + 0.015 : -(wd.w * 0.5 + 0.015);
    rollGroup.add(rimRing);

    // 6 radial alloy spokes so wheel rotation is visibly crisp at all speeds!
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(wd.w + 0.04, wd.r * 1.18, 0.06),
        steelMat
      );
      spoke.rotation.x = (s * Math.PI) / 3;
      rollGroup.add(spoke);
    }

    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(wd.r * 0.25, wd.r * 0.25, wd.w + 0.06, 10),
      accentMat
    );
    hubCap.rotation.z = Math.PI / 2;
    rollGroup.add(hubCap);

    // Metallic cross-drilled brake rotor inside inner barrel
    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(wd.r * 0.54, wd.r * 0.54, 0.045, 16),
      rotorMat
    );
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = wd.x > 0 ? -wd.w * 0.42 : wd.w * 0.42;
    rollGroup.add(rotor);

    // Fixed brake caliper stays upright on pivot knuckle
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.19, 0.14), brakeCaliperMat);
    caliper.position.set(wd.x > 0 ? -wd.w * 0.42 : wd.w * 0.42, 0.06, 0.1);
    pivot.add(caliper);

    pivot.add(rollGroup);
    group.add(pivot);
    spinWheels.push(rollGroup);
    if (wd.front) {
      frontWheels.push(pivot);
    }
  });

  return {
    group,
    bodyGroup,
    driverHead,
    frontWheels,
    spinWheels,
    steeringWheel: steeringHub,
    flames,
    brakeLightMat,
    textures: [plateTex, tireTex],
  };
}

function buildClosedRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  innerOffset: number,
  outerOffset: number,
  yInner: number,
  yOuter: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = (i % segments) / segments;
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u).normalize();
    _vRight.crossVectors(tan, _vUp).normalize();

    const ix = pt.x + _vRight.x * innerOffset;
    const iz = pt.z + _vRight.z * innerOffset;
    const ox = pt.x + _vRight.x * outerOffset;
    const oz = pt.z + _vRight.z * outerOffset;

    positions.push(ix, yInner, iz);
    positions.push(ox, yOuter, oz);

    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, i / segments);
    uvs.push(1, i / segments);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildBarrierWallGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  offset: number,
  height: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = (i % segments) / segments;
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u).normalize();
    _vRight.crossVectors(tan, _vUp).normalize();

    const bx = pt.x + _vRight.x * offset;
    const bz = pt.z + _vRight.z * offset;

    positions.push(bx, 0.06, bz);
    positions.push(bx, 0.06 + height, bz);
    uvs.push(i / segments, 0);
    uvs.push(i / segments, 1);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, b, c);
    indices.push(b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const Kart3DGame: React.FC<Kart3DGameProps> = ({
  t,
  gender,
  controlMode,
  wonLevels = [],
  pauseLabel = 'Pause',
  resumeLabel = 'Resume',
  onBack,
  onRecordWin,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const endModalRef = useRef<HTMLDivElement | null>(null);
  const [levelIdx, setLevelIdx] = useState(0);
  const [runSeed, setRunSeed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const onRecordWinRef = useRef(onRecordWin);
  onRecordWinRef.current = onRecordWin;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const trackLabelsRef = useRef(t.kart.levels);
  trackLabelsRef.current = t.kart.levels;

  const [sessionWonLevels, setSessionWonLevels] = useState<number[]>(wonLevels);
  useEffect(() => {
    setSessionWonLevels((prev) => Array.from(new Set([...prev, ...wonLevels])));
  }, [wonLevels]);
  const wonSet = useMemo(() => new Set(sessionWonLevels), [sessionWonLevels]);

  const [hud, setHud] = useState({
    lap: 1,
    position: 1,
    speedKmh: 0,
    elapsed: 0,
    countdown: 3,
    finished: false,
    won: false,
    nitroCharge: 100,
  });
  const [autoNextSec, setAutoNextSec] = useState<number | null>(null);

  const touchStateRef = useRef({ left: false, right: false, gas: false, brake: false, boost: false });
  const { layout, isLandscapePhone, isTouchDevice } = useViewportLayout();
  const ds = useDualScreen();
  const gamepadConnected = useGamepadConnected();
  const showTouchControls =
    controlMode !== 'keyboard' &&
    controlMode !== 'gamepad' &&
    !gamepadConnected &&
    (isTouchDevice || layout !== 'pc');

  const handleBack = useCallback(() => {
    soundEngine.stopKartAudio();
    onBackRef.current();
  }, []);

  const handleRestart = useCallback(() => {
    setAutoNextSec(null);
    setPaused(false);
    setRunSeed((s) => s + 1);
  }, []);

  const handleAdvanceLevel = useCallback(() => {
    setAutoNextSec(null);
    setPaused(false);
    setLevelIdx((i) => Math.min(LEVELS.length - 1, i + 1));
    setRunSeed((s) => s + 1);
  }, []);

  // Automatically advance to the next horror level whenever the player wins (1st place)!
  useEffect(() => {
    if (!hud.finished || !hud.won || paused || levelIdx >= LEVELS.length - 1) {
      setAutoNextSec(null);
      return;
    }
    setAutoNextSec(3);
  }, [hud.finished, hud.won, levelIdx, paused]);

  useEffect(() => {
    if (autoNextSec === null || autoNextSec <= 0 || paused) return;
    const timer = window.setTimeout(() => {
      setAutoNextSec((s) => (s !== null && s > 0 ? s - 1 : s));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [autoNextSec, paused]);

  useEffect(() => {
    if (autoNextSec === 0 && !paused) {
      handleAdvanceLevel();
    }
  }, [autoNextSec, paused, handleAdvanceLevel]);

  useGamepadNav({
    active: hud.finished && !paused,
    containerRef: endModalRef,
    onBack: handleBack,
    onStart: hud.won && levelIdx < LEVELS.length - 1 ? handleAdvanceLevel : handleRestart,
  });

  useEffect(() => {
    if (paused || hud.finished) {
      touchStateRef.current = { left: false, right: false, gas: false, brake: false, boost: false };
    }
    if (paused) {
      soundEngine.stopKartAudio();
    } else if (!hud.finished) {
      soundEngine.startKartAudio();
    }
  }, [paused, hud.finished]);

  useEffect(() => {
    return subscribeDualScreenCommands((cmd) => {
      if (cmd.type !== 'minigame_action' || cmd.minigame !== 'kart3d') return;
      if (cmd.action === 'pause') {
        setPaused((p) => !p);
      } else if (cmd.action === 'restart') {
        handleRestart();
      } else if (cmd.action === 'back') {
        handleBack();
      } else if (cmd.action === 'level' && typeof cmd.value === 'number') {
        const nextIdx = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(cmd.value)));
        setAutoNextSec(null);
        setLevelIdx(nextIdx);
        setPaused(false);
        setRunSeed((s) => s + 1);
      } else if (cmd.action === 'left' || cmd.action === 'right' || cmd.action === 'brake') {
        touchStateRef.current[cmd.action] = Boolean(cmd.value);
      } else if (cmd.action === 'gas') {
        const activeGas = Boolean(cmd.value);
        touchStateRef.current.gas = activeGas;
        touchStateRef.current.boost = activeGas;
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
        id: 'kart3d',
        paused,
        ended: hud.finished,
        title: t.cards.kart3d.title,
        kartLevelIdx: levelIdx,
        stats: [
          { label: t.kart.lap, value: `${hud.lap}/${TOTAL_LAPS}`, tone: 'amber' },
          { label: t.kart.position, value: `${hud.position}/4`, tone: 'emerald' },
          { label: t.kart.speed, value: `${hud.speedKmh} km/h`, tone: 'cyan' },
          { label: t.kart.time, value: `${hud.elapsed}s`, tone: 'purple' },
        ],
      },
    });
  }, [ds.externalDisplayActive, hud, levelIdx, paused, t]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    touchStateRef.current = { left: false, right: false, gas: false, brake: false, boost: false };
    setHud({
      lap: 1,
      position: 1,
      speedKmh: 0,
      elapsed: 0,
      countdown: 3,
      finished: false,
      won: false,
      nitroCharge: 100,
    });

    const spec = LEVELS[levelIdx];
    const trackLabel = trackLabelsRef.current[levelIdx] ?? `GP ${levelIdx + 1}`;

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
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.margin = '0 auto';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(spec.skyColor);
    scene.fog = new THREE.FogExp2(spec.fogColor, spec.fogDensity);
    let disposed = false;
    let panoramaTexture: THREE.Texture | null = null;
    // The opening circuit gets a bespoke schoolyard skyline; the track and props
    // remain real 3D geometry in front of this distant panoramic backdrop.
    if (spec.horrorTheme === 'school_courtyard') {
      new THREE.TextureLoader().load(
        '/assets/kart_schoolyard_panorama.jpg',
        (texture) => {
          if (disposed) {
            texture.dispose();
            return;
          }
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.mapping = THREE.EquirectangularReflectionMapping;
          panoramaTexture = texture;
          scene.background = texture;
        }
      );
    }

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
    }

    const aspect0 = width / height;
    const initFov = aspect0 < 0.78 ? 82 : aspect0 < 1 ? 74 : 64;
    const camera = new THREE.PerspectiveCamera(initFov, aspect0, 0.25, 580);

    // Horror 3-Point Night Rig + Sky Moon (lifted fill so Mario-Kart colors pop in horror atmosphere)
    const hemi = new THREE.HemisphereLight(spec.hemiSky, spec.hemiGround, 1.1);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(spec.sunColor, spec.sunIntensity);
    sun.position.set(80, 120, 60);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      const shadowRes = 'ontouchstart' in window || width < 1180 ? 1024 : 2048;
      sun.shadow.mapSize.set(shadowRes, shadowRes);
      sun.shadow.camera.left = -165;
      sun.shadow.camera.right = 165;
      sun.shadow.camera.top = 165;
      sun.shadow.camera.bottom = -165;
      sun.shadow.camera.far = 360;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.02;
    }
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight(spec.lampColor, 0.45);
    rimLight.position.set(-90, 55, -90);
    scene.add(rimLight);

    // Eerie Horizon Moon (unaffected by fog so it looms over the horror circuit)
    const moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(22, 20, 16),
      new THREE.MeshBasicMaterial({ color: spec.moonColor, fog: false })
    );
    moonDisc.position.set(-180, 118, -240);
    scene.add(moonDisc);
    const moonHalo = new THREE.Mesh(
      new THREE.RingGeometry(24, 38, 28),
      new THREE.MeshBasicMaterial({
        color: spec.moonColor,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        fog: false,
      })
    );
    moonHalo.position.copy(moonDisc.position);
    moonHalo.lookAt(0, 0, 0);
    scene.add(moonHalo);

    // Ground Turf / Lake Surface extending into horizon fog
    const turfTex = createTurfTexture(spec.groundColorA, spec.groundColorB, maxAniso);
    const groundMat = new THREE.MeshStandardMaterial({
      map: turfTex,
      roughness: spec.horrorTheme === 'blood_lake' ? 0.22 : 0.92,
      metalness: spec.horrorTheme === 'blood_lake' ? 0.35 : 0.03,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(860, 860), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Build closed Catmull-Rom karting circuit
    const pts = spec.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.48);
    const SAMPLE_N = 300;
    const splinePoints: THREE.Vector3[] = [];
    const splineTangents: THREE.Vector3[] = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (let i = 0; i < SAMPLE_N; i++) {
      const u = i / SAMPLE_N;
      const p = curve.getPointAt(u);
      splinePoints.push(p);
      splineTangents.push(curve.getTangentAt(u).normalize());
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }

    const halfRoad = spec.roadWidth / 2;

    // 1. Gravel & Runoff Safety Apron (y = 0.02)
    const gravelTex = createGravelTexture(maxAniso);
    const apronMat = new THREE.MeshStandardMaterial({
      map: gravelTex,
      roughness: 0.95,
      metalness: 0.02,
    });
    const apronMesh = new THREE.Mesh(
      buildClosedRibbonGeometry(curve, 340, -halfRoad - 3.6, halfRoad + 3.6, 0.02, 0.02),
      apronMat
    );
    apronMesh.receiveShadow = true;
    scene.add(apronMesh);

    // 2. Main Racing Asphalt Track Ribbon (y = 0.045)
    const asphalt = createAsphaltTextures(maxAniso);
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphalt.map,
      roughnessMap: asphalt.roughnessMap,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.032,
      roughness: 0.82,
      metalness: 0.08,
    });
    const roadMesh = new THREE.Mesh(
      buildClosedRibbonGeometry(curve, 340, -halfRoad, halfRoad, 0.045, 0.045),
      roadMat
    );
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // 3. 3D Sloped Apex Curbs (y = 0.05..0.11)
    const curbTex = createCurbTexture(spec.curbColorA, spec.curbColorB, maxAniso);
    const curbMat = new THREE.MeshStandardMaterial({
      map: curbTex,
      roughness: 0.68,
      metalness: 0.08,
    });
    const leftCurbMesh = new THREE.Mesh(
      buildClosedRibbonGeometry(curve, 340, -halfRoad - 1.15, -halfRoad + 0.12, 0.11, 0.052),
      curbMat
    );
    leftCurbMesh.receiveShadow = true;
    const rightCurbMesh = new THREE.Mesh(
      buildClosedRibbonGeometry(curve, 340, halfRoad - 0.12, halfRoad + 1.15, 0.052, 0.11),
      curbMat
    );
    rightCurbMesh.receiveShadow = true;
    scene.add(leftCurbMesh, rightCurbMesh);

    // 4. Trackside Steel Guardrail Barriers & Posts
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.65,
      roughness: 0.42,
      side: THREE.DoubleSide,
    });
    const barrierTrimMat = new THREE.MeshStandardMaterial({
      color: spec.barrierAccent,
      roughness: 0.45,
      metalness: 0.25,
      side: THREE.DoubleSide,
    });
    const outerBarrier = new THREE.Mesh(
      buildBarrierWallGeometry(curve, 320, halfRoad + 3.45, 0.78),
      barrierMat
    );
    const innerBarrier = new THREE.Mesh(
      buildBarrierWallGeometry(curve, 320, -halfRoad - 3.45, 0.78),
      barrierMat
    );
    const outerTopRail = new THREE.Mesh(
      buildBarrierWallGeometry(curve, 320, halfRoad + 3.42, 0.24),
      barrierTrimMat
    );
    outerTopRail.position.y = 0.68;
    const innerTopRail = new THREE.Mesh(
      buildBarrierWallGeometry(curve, 320, -halfRoad - 3.42, 0.24),
      barrierTrimMat
    );
    innerTopRail.position.y = 0.68;
    scene.add(outerBarrier, innerBarrier, outerTopRail, innerTopRail);

    const postCount = 160;
    const postInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.95, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 }),
      postCount * 2
    );
    let pIdx = 0;
    for (let i = 0; i < postCount; i++) {
      const u = i / postCount;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      _vRight.crossVectors(tan, _vUp).normalize();
      const ang = Math.atan2(tan.x, tan.z);
      [-1, 1].forEach((side) => {
        _dummyObj.position.set(
          pt.x + _vRight.x * side * (halfRoad + 3.55),
          0.48,
          pt.z + _vRight.z * side * (halfRoad + 3.55)
        );
        _dummyObj.rotation.set(0, ang, 0);
        _dummyObj.scale.set(1, 1, 1);
        _dummyObj.updateMatrix();
        postInst.setMatrixAt(pIdx++, _dummyObj.matrix);
      });
    }
    postInst.instanceMatrix.needsUpdate = true;
    postInst.computeBoundingSphere();
    scene.add(postInst);

    // 5. Finish Line, Starting Grid Boxes, Overhead Gantry & 5 FIA Start Lights
    const finishTex = createFinishTexture(maxAniso);
    const bannerTex = createBannerTexture(
      `HORROR GP ${levelIdx + 1}/10 · ${trackLabel.replace(/^\d+\s*·\s*/, '')}`,
      '#0b0912',
      spec.curbColorA,
      maxAniso
    );
    const startPt = curve.getPointAt(0);
    const startTan = curve.getTangentAt(0).normalize();
    const finishAngle = Math.atan2(startTan.x, startTan.z);

    const finishStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.roadWidth - 0.6, 2.8),
      new THREE.MeshStandardMaterial({
        map: finishTex,
        roughness: 0.65,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    finishStrip.rotation.x = -Math.PI / 2;
    finishStrip.rotation.z = finishAngle;
    finishStrip.position.set(startPt.x, 0.06, startPt.z);
    scene.add(finishStrip);

    const gridMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.62,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const startRight = new THREE.Vector3().crossVectors(startTan, _vUp).normalize();
    [
      { lane: -2.4, back: -4.4 },
      { lane: 2.4, back: -4.4 },
      { lane: -2.4, back: -9.2 },
      { lane: 2.4, back: -9.2 },
    ].forEach((slot) => {
      const box = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.25), gridMat);
      const bp = startPt
        .clone()
        .addScaledVector(startTan, slot.back - 1.5)
        .addScaledVector(startRight, slot.lane);
      box.rotation.x = -Math.PI / 2;
      box.rotation.z = finishAngle;
      box.position.set(bp.x, 0.058, bp.z);
      scene.add(box);
    });

    const gantry = new THREE.Group();
    gantry.position.set(startPt.x, 0, startPt.z);
    gantry.rotation.y = finishAngle;
    const gantrySteelMat = new THREE.MeshStandardMaterial({ color: 0x16141f, metalness: 0.72, roughness: 0.34 });
    [-halfRoad - 1.8, halfRoad + 1.8].forEach((gx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.0, 1.15), gantrySteelMat);
      col.position.set(gx, 3.5, 0);
      col.castShadow = true;
      gantry.add(col);
    });
    const bridgeBeam = new THREE.Mesh(
      new THREE.BoxGeometry(spec.roadWidth + 4.4, 1.5, 1.15),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.42, metalness: 0.22 })
    );
    bridgeBeam.position.set(0, 6.2, 0);
    bridgeBeam.castShadow = true;
    gantry.add(bridgeBeam);

    const startLightMats: THREE.MeshBasicMaterial[] = [];
    for (let l = 0; l < 5; l++) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.24), gantrySteelMat);
      pod.position.set(-2.2 + l * 1.1, 5.2, -0.58);
      const bMat = new THREE.MeshBasicMaterial({ color: 0x3f1215 });
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 14), bMat);
      bulb.rotation.x = Math.PI / 2;
      bulb.position.set(0, 0, -0.14);
      pod.add(bulb);
      gantry.add(pod);
      startLightMats.push(bMat);
    }

    // Swinging Gothic Pumpkin / Spirit Lanterns on Gantry Posts
    const gantryLanterns: THREE.Group[] = [];
    [-halfRoad - 1.2, halfRoad + 1.2].forEach((lx) => {
      const lGrp = new THREE.Group();
      lGrp.position.set(lx, 5.6, 0);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), gantrySteelMat);
      cord.position.y = -0.45;
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 8),
        new THREE.MeshStandardMaterial({
          color: spec.lampColor,
          emissive: spec.lampColor,
          emissiveIntensity: 0.9,
          roughness: 0.35,
        })
      );
      globe.position.y = -1.0;
      lGrp.add(cord, globe);
      gantry.add(lGrp);
      gantryLanterns.push(lGrp);
    });
    scene.add(gantry);

    // 6. Haunted School / Crypt Grandstand & Race Control Complex along Front Straight
    const pitComplex = new THREE.Group();
    pitComplex.position.set(startPt.x, 0, startPt.z);
    pitComplex.rotation.y = finishAngle;

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x241e29, roughness: 0.85 });
    const darkRoofMat = new THREE.MeshStandardMaterial({ color: 0x110e18, metalness: 0.45, roughness: 0.4 });
    const stand = new THREE.Group();
    stand.position.set(-halfRoad - 9.8, 0, -6);
    for (let step = 0; step < 5; step++) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 32), stoneMat);
      tier.position.set(-step * 1.4, 0.4 + step * 0.75, 0);
      tier.castShadow = true;
      tier.receiveShadow = true;
      stand.add(tier);
      // Glowing eerie spirit lanterns along empty haunted stands
      for (let sp = -12; sp <= 12; sp += 6) {
        const wisp = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.55, 0.32),
          new THREE.MeshBasicMaterial({ color: spec.lampColor })
        );
        wisp.position.set(-step * 1.4, 1.05 + step * 0.75, sp + (step % 2) * 1.2);
        stand.add(wisp);
      }
    }
    const standRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.35, 34), darkRoofMat);
    standRoof.position.set(-3.2, 6.4, 0);
    standRoof.rotation.z = 0.14;
    standRoof.castShadow = true;
    stand.add(standRoof);
    pitComplex.add(stand);

    const watchTower = new THREE.Group();
    watchTower.position.set(halfRoad + 9.4, 0, -8);
    const towerBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 10.5, 6.8), stoneMat);
    towerBody.position.set(0, 5.25, 0);
    towerBody.castShadow = true;
    watchTower.add(towerBody);
    const towerSpire = new THREE.Mesh(new THREE.ConeGeometry(5.2, 6.2, 4), darkRoofMat);
    towerSpire.position.set(0, 13.6, 0);
    towerSpire.rotation.y = Math.PI / 4;
    watchTower.add(towerSpire);
    const towerWindow = new THREE.Mesh(
      new THREE.BoxGeometry(7.05, 1.5, 4.2),
      new THREE.MeshBasicMaterial({ color: spec.lampColor })
    );
    towerWindow.position.set(0, 8.6, 0);
    watchTower.add(towerWindow);
    pitComplex.add(watchTower);
    scene.add(pitComplex);

    // 7. Animated Mario-Kart Boost Chevron Pads & Collectable Respawning Horror Turbo Crystals
    const boostPads: { pos: THREE.Vector3; grp: THREE.Group; ring: THREE.Mesh }[] = [];
    const boostPadMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const boostCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const boostRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    for (let b = 0; b < spec.boostCount; b++) {
      const u = ((b + 1) / (spec.boostCount + 1)) * 0.9;
      const bPt = curve.getPointAt(u);
      const bTan = curve.getTangentAt(u).normalize();
      _vRight.crossVectors(bTan, _vUp).normalize();
      const offset = b % 2 === 0 ? -spec.roadWidth * 0.2 : spec.roadWidth * 0.2;
      const pos = bPt.clone().addScaledVector(_vRight, offset);
      const padGrp = new THREE.Group();
      padGrp.position.set(pos.x, 0.07, pos.z);
      padGrp.rotation.y = Math.atan2(bTan.x, bTan.z);

      const basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.04, 4.2), boostPadMat);
      padGrp.add(basePlate);
      [-1.0, 0, 1.0].forEach((cz) => {
        const chev = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.055, 0.55), boostCoreMat);
        chev.position.set(0, 0.015, cz);
        padGrp.add(chev);
      });
      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 6, 16), boostRingMat);
      haloRing.rotation.x = Math.PI / 2;
      haloRing.position.y = 0.28;
      padGrp.add(haloRing);

      scene.add(padGrp);
      boostPads.push({ pos, grp: padGrp, ring: haloRing });
    }

    const boostOrbs: { pos: THREE.Vector3; grp: THREE.Group; cooldown: number; phase: number }[] = [];
    const orbCrystalMat = new THREE.MeshPhysicalMaterial({
      color: spec.lampColor,
      emissive: spec.lampColor,
      emissiveIntensity: 0.7,
      roughness: 0.15,
      metalness: 0.3,
      clearcoat: 1.0,
    });
    const orbRingMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.75 });
    for (let c = 0; c < 6; c++) {
      const u = ((c + 0.5) / 6) * 0.88 + 0.06;
      const cPt = curve.getPointAt(u);
      const cTan = curve.getTangentAt(u).normalize();
      _vRight.crossVectors(cTan, _vUp).normalize();
      const laneOff = c % 2 === 0 ? spec.roadWidth * 0.16 : -spec.roadWidth * 0.16;
      const pos = cPt.clone().addScaledVector(_vRight, laneOff);
      const grp = new THREE.Group();
      grp.position.set(pos.x, 1.15, pos.z);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), orbCrystalMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 6, 16), orbRingMat);
      ring.rotation.x = Math.PI / 3;
      grp.add(crystal, ring);
      scene.add(grp);
      boostOrbs.push({ pos, grp, cooldown: 0, phase: c * 1.1 });
    }

    // 8. Trackside Floodlight Poles & Painted Tire Stacks
    const lampCount = 18;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.78, roughness: 0.34 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: spec.lampColor });
    for (let i = 0; i < lampCount; i++) {
      const u = i / lampCount;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      _vRight.crossVectors(tan, _vUp).normalize();
      const side = i % 2 === 0 ? 1 : -1;
      const lp = pt.clone().addScaledVector(_vRight, side * (halfRoad + 4.8));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 8.4, 8), poleMat);
      pole.position.set(lp.x, 4.2, lp.z);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 0.85), bulbMat);
      arm.position.set(lp.x - _vRight.x * side * 0.6, 8.3, lp.z - _vRight.z * side * 0.6);
      arm.rotation.y = Math.atan2(tan.x, tan.z);
      scene.add(pole, arm);
    }

    const tireStackGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.9, 10);
    const tireStackMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });
    const tireInst = new THREE.InstancedMesh(tireStackGeo, tireStackMat, 76);
    const tireColorA = new THREE.Color(spec.curbColorA);
    const tireColorB = new THREE.Color(0x18181b);
    for (let i = 0; i < 76; i++) {
      const u = (i / 76 + 0.04) % 1;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      _vRight.crossVectors(tan, _vUp).normalize();
      const side = i % 2 === 0 ? 1 : -1;
      _dummyObj.position.set(
        pt.x + _vRight.x * side * (halfRoad + 2.8),
        0.45,
        pt.z + _vRight.z * side * (halfRoad + 2.8)
      );
      _dummyObj.rotation.set(0, 0, 0);
      _dummyObj.scale.set(1, 1, 1);
      _dummyObj.updateMatrix();
      tireInst.setMatrixAt(i, _dummyObj.matrix);
      tireInst.setColorAt(i, i % 3 === 0 ? tireColorA : tireColorB);
    }
    tireInst.instanceMatrix.needsUpdate = true;
    if (tireInst.instanceColor) tireInst.instanceColor.needsUpdate = true;
    tireInst.computeBoundingSphere();
    scene.add(tireInst);

    // 8B. Horror Theme Trackside Scenery & Overhead Gothic Arches (InstancedMesh)
    const isNearTrack = (x: number, z: number, minDist: number) => {
      for (let i = 0; i < SAMPLE_N; i += 2) {
        const dx = splinePoints[i].x - x;
        const dz = splinePoints[i].z - z;
        if (dx * dx + dz * dz < minDist * minDist) return true;
      }
      return false;
    };

    const propCoords: { x: number; z: number; s: number; rot: number }[] = [];
    for (let k = 0; k < 230; k++) {
      const ang = (k / 230) * Math.PI * 2 + (k % 7) * 0.13;
      const rad = 22 + ((k * 47) % 210);
      const tx = Math.cos(ang) * rad * 1.25;
      const tz = Math.sin(ang) * rad * 1.25;
      if (isNearTrack(tx, tz, halfRoad + 13.5)) continue;
      propCoords.push({ x: tx, z: tz, s: 0.85 + (k % 5) * 0.14, rot: k * 0.85 });
    }

    if (propCoords.length > 0) {
      if (spec.horrorTheme === 'cemetery') {
        // Tombstones + Glowing Cyan Wisps + Crosses
        const slabInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1.4, 2.5, 0.45),
          new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 }),
          propCoords.length
        );
        const wispInst = new THREE.InstancedMesh(
          new THREE.SphereGeometry(0.28, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0x67e8f9 }),
          Math.min(60, propCoords.length)
        );
        propCoords.forEach((pc, i) => {
          _dummyObj.position.set(pc.x, 1.25 * pc.s, pc.z);
          _dummyObj.rotation.set(((i % 5) - 2) * 0.05, pc.rot, ((i % 3) - 1) * 0.07);
          _dummyObj.scale.setScalar(pc.s);
          _dummyObj.updateMatrix();
          slabInst.setMatrixAt(i, _dummyObj.matrix);
          if (i < 60) {
            _dummyObj.position.set(pc.x, 3.0 * pc.s, pc.z);
            _dummyObj.scale.setScalar(1);
            _dummyObj.updateMatrix();
            wispInst.setMatrixAt(i, _dummyObj.matrix);
          }
        });
        slabInst.instanceMatrix.needsUpdate = true;
        wispInst.instanceMatrix.needsUpdate = true;
        slabInst.computeBoundingSphere();
        wispInst.computeBoundingSphere();
        scene.add(slabInst, wispInst);
      } else if (spec.horrorTheme === 'forbidden_library') {
        // Towering Crooked Haunted Oak Bookshelves + Arcane Lanterns
        const shelfInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(3.2, 9.5, 1.4),
          new THREE.MeshStandardMaterial({ color: 0x2e1a12, roughness: 0.88 }),
          propCoords.length
        );
        const bookGlowInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(2.6, 0.5, 1.48),
          new THREE.MeshBasicMaterial({ color: 0xfde047 }),
          Math.min(70, propCoords.length)
        );
        propCoords.forEach((pc, i) => {
          _dummyObj.position.set(pc.x, 4.75 * pc.s, pc.z);
          _dummyObj.rotation.set(0, pc.rot, ((i % 5) - 2) * 0.03);
          _dummyObj.scale.setScalar(pc.s);
          _dummyObj.updateMatrix();
          shelfInst.setMatrixAt(i, _dummyObj.matrix);
          if (i < 70) {
            _dummyObj.position.set(pc.x, 5.2 * pc.s, pc.z);
            _dummyObj.updateMatrix();
            bookGlowInst.setMatrixAt(i, _dummyObj.matrix);
          }
        });
        shelfInst.instanceMatrix.needsUpdate = true;
        bookGlowInst.instanceMatrix.needsUpdate = true;
        shelfInst.computeBoundingSphere();
        bookGlowInst.computeBoundingSphere();
        scene.add(shelfInst, bookGlowInst);
      } else if (spec.horrorTheme === 'boiler_hell' || spec.horrorTheme === 'asylum_ward') {
        // Industrial Hell Smokestacks / Ruined Asylum Towers with glowing furnace slits
        const stackInst = new THREE.InstancedMesh(
          spec.horrorTheme === 'boiler_hell'
            ? new THREE.CylinderGeometry(1.1, 1.5, 11.0, 10)
            : new THREE.BoxGeometry(3.6, 8.5, 3.6),
          new THREE.MeshStandardMaterial({
            color: spec.horrorTheme === 'boiler_hell' ? 0x3b1f16 : 0x273235,
            roughness: 0.78,
            metalness: 0.42,
          }),
          propCoords.length
        );
        const ventInst = new THREE.InstancedMesh(
          new THREE.BoxGeometry(1.6, 0.65, 1.6),
          new THREE.MeshBasicMaterial({
            color: spec.horrorTheme === 'boiler_hell' ? 0xf97316 : 0x5eead4,
          }),
          Math.min(65, propCoords.length)
        );
        propCoords.forEach((pc, i) => {
          const h = spec.horrorTheme === 'boiler_hell' ? 5.5 : 4.25;
          _dummyObj.position.set(pc.x, h * pc.s, pc.z);
          _dummyObj.rotation.set(0, pc.rot, 0);
          _dummyObj.scale.setScalar(pc.s);
          _dummyObj.updateMatrix();
          stackInst.setMatrixAt(i, _dummyObj.matrix);
          if (i < 65) {
            _dummyObj.position.set(pc.x, 2.2 * pc.s, pc.z);
            _dummyObj.updateMatrix();
            ventInst.setMatrixAt(i, _dummyObj.matrix);
          }
        });
        stackInst.instanceMatrix.needsUpdate = true;
        ventInst.instanceMatrix.needsUpdate = true;
        stackInst.computeBoundingSphere();
        ventInst.computeBoundingSphere();
        scene.add(stackInst, ventInst);
      } else if (
        spec.horrorTheme === 'catacombs' ||
        spec.horrorTheme === 'crimson_cathedral' ||
        spec.horrorTheme === 'final_abyss' ||
        spec.horrorTheme === 'blood_lake'
      ) {
        // Ritual Obsidian Monoliths / Skull Braziers with Glowing Runes
        const obeliskInst = new THREE.InstancedMesh(
          new THREE.ConeGeometry(1.35, 9.2, 4),
          new THREE.MeshStandardMaterial({ color: 0x16111c, roughness: 0.55, metalness: 0.35 }),
          propCoords.length
        );
        const runeInst = new THREE.InstancedMesh(
          new THREE.SphereGeometry(0.42, 8, 8),
          new THREE.MeshBasicMaterial({ color: spec.lampColor }),
          Math.min(75, propCoords.length)
        );
        propCoords.forEach((pc, i) => {
          _dummyObj.position.set(pc.x, 4.6 * pc.s, pc.z);
          _dummyObj.rotation.set(0, pc.rot, 0);
          _dummyObj.scale.setScalar(pc.s);
          _dummyObj.updateMatrix();
          obeliskInst.setMatrixAt(i, _dummyObj.matrix);
          if (i < 75) {
            _dummyObj.position.set(pc.x, 9.5 * pc.s, pc.z);
            _dummyObj.scale.setScalar(1);
            _dummyObj.updateMatrix();
            runeInst.setMatrixAt(i, _dummyObj.matrix);
          }
        });
        obeliskInst.instanceMatrix.needsUpdate = true;
        runeInst.instanceMatrix.needsUpdate = true;
        obeliskInst.computeBoundingSphere();
        runeInst.computeBoundingSphere();
        scene.add(obeliskInst, runeInst);
      } else {
        // Dead Gnarled Horror Woods / Midnight Schoolyard Trees + Glowing Lanterns
        const trunkInst = new THREE.InstancedMesh(
          new THREE.CylinderGeometry(0.35, 0.62, 3.6, 7),
          new THREE.MeshStandardMaterial({ color: 0x261812, roughness: 0.94 }),
          propCoords.length
        );
        const crownInst = new THREE.InstancedMesh(
          new THREE.ConeGeometry(2.4, 6.6, 7),
          new THREE.MeshStandardMaterial({ color: 0x11241a, roughness: 0.9 }),
          propCoords.length
        );
        propCoords.forEach((pc, i) => {
          _dummyObj.position.set(pc.x, 1.8 * pc.s, pc.z);
          _dummyObj.rotation.set(((i % 3) - 1) * 0.04, pc.rot, 0);
          _dummyObj.scale.setScalar(pc.s);
          _dummyObj.updateMatrix();
          trunkInst.setMatrixAt(i, _dummyObj.matrix);

          _dummyObj.position.set(pc.x, 5.6 * pc.s, pc.z);
          _dummyObj.updateMatrix();
          crownInst.setMatrixAt(i, _dummyObj.matrix);
        });
        trunkInst.instanceMatrix.needsUpdate = true;
        crownInst.instanceMatrix.needsUpdate = true;
        trunkInst.computeBoundingSphere();
        crownInst.computeBoundingSphere();
        scene.add(trunkInst, crownInst);
      }
    }

    // Track-spanning Gothic Arches for Cathedral, Catacombs & Final Abyss!
    if (
      spec.horrorTheme === 'crimson_cathedral' ||
      spec.horrorTheme === 'catacombs' ||
      spec.horrorTheme === 'final_abyss'
    ) {
      const archStoneMat = new THREE.MeshStandardMaterial({ color: 0x1e141f, roughness: 0.78 });
      const archGlowMat = new THREE.MeshBasicMaterial({ color: spec.barrierAccent });
      for (let a = 1; a <= 10; a++) {
        const u = (a / 11) * 0.92 + 0.04;
        const pt = curve.getPointAt(u);
        const tan = curve.getTangentAt(u).normalize();
        const archGrp = new THREE.Group();
        archGrp.position.set(pt.x, 0, pt.z);
        archGrp.rotation.y = Math.atan2(tan.x, tan.z);

        [-halfRoad - 2.6, halfRoad + 2.6].forEach((ax) => {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.2, 1.4), archStoneMat);
          pillar.position.set(ax, 4.1, 0);
          archGrp.add(pillar);
        });
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(spec.roadWidth + 6.4, 1.2, 1.45), archStoneMat);
        lintel.position.set(0, 8.4, 0);
        archGrp.add(lintel);

        const runeBar = new THREE.Mesh(new THREE.BoxGeometry(spec.roadWidth + 4.4, 0.28, 1.52), archGlowMat);
        runeBar.position.set(0, 8.0, 0);
        archGrp.add(runeBar);
        scene.add(archGrp);
      }
    }

    // Every themed circuit has a signature roadside scare, staged away from the racing line.
    const scareU = 0.56;
    const scareTrackPoint = curve.getPointAt(scareU);
    const scareTrackTangent = curve.getTangentAt(scareU).normalize();
    const scareSideVector = new THREE.Vector3().crossVectors(scareTrackTangent, _vUp).normalize();
    const scareSide = levelIdx % 2 === 0 ? 1 : -1;
    const scareLandmark = buildKartScareLandmark(spec.horrorTheme, spec.lampColor);
    const scareBasePosition = scareTrackPoint.clone().addScaledVector(scareSideVector, scareSide * (halfRoad + 8.5));
    const scareRevealPosition = scareBasePosition.clone().addScaledVector(scareSideVector, -scareSide * 4.2);
    scareLandmark.position.copy(scareBasePosition);
    scareLandmark.rotation.y = Math.atan2(scareTrackTangent.x, scareTrackTangent.z);
    scareLandmark.scale.setScalar(0.01);
    scareLandmark.visible = false;
    scene.add(scareLandmark);

    // 9. Spawn Player + 3 AI Racing Karts
    const shadowTex = createContactShadowTexture();
    const carbonTex = createCarbonFiberTextures(maxAniso);
    const dashTex = createDashDisplayTexture(maxAniso);

    interface RacerState {
      isPlayer: boolean;
      build: KartBuild;
      pos: THREE.Vector3;
      heading: number;
      speed: number;
      steerVisual: number;
      rollVisual: number;
      pitchVisual: number;
      lap: number;
      passedHalfway: boolean;
      splineIdx: number;
      totalProgress: number;
      finished: boolean;
      finishTime: number;
      finishRank?: number;
      aiLaneOffset: number;
      aiSkill: number;
      boostTimer: number;
    }

    const racers: RacerState[] = [];
    const rightVec = new THREE.Vector3().crossVectors(startTan, _vUp).normalize();
    const initialHeading = Math.atan2(startTan.x, startTan.z);

    const configs = [
      { isPlayer: true, body: 0xdc2626, accent: 0xfef08a, num: '01', female: gender === 'female', lane: -2.4, back: -4.4, skill: 1.0 },
      { isPlayer: false, body: 0x2563eb, accent: 0xe0f2fe, num: '04', female: false, lane: 2.4, back: -4.4, skill: 0.94 },
      { isPlayer: false, body: 0x059669, accent: 0xd1fae5, num: '07', female: true, lane: -2.4, back: -9.2, skill: 1.0 },
      { isPlayer: false, body: 0x9333ea, accent: 0xf3e8ff, num: '12', female: false, lane: 2.4, back: -9.2, skill: 1.05 },
    ];

    configs.forEach((cfg) => {
      const built = buildKartMesh(
        cfg.body,
        cfg.accent,
        cfg.num,
        cfg.female,
        cfg.isPlayer,
        shadowTex,
        carbonTex,
        dashTex,
        maxAniso
      );
      const startPos = startPt
        .clone()
        .addScaledVector(startTan, cfg.back)
        .addScaledVector(rightVec, cfg.lane);
      built.group.position.copy(startPos);
      built.group.rotation.y = initialHeading + Math.PI;
      scene.add(built.group);
      racers.push({
        isPlayer: cfg.isPlayer,
        build: built,
        pos: startPos,
        heading: initialHeading,
        speed: 0,
        steerVisual: 0,
        rollVisual: 0,
        pitchVisual: 0,
        lap: 1,
        passedHalfway: false,
        splineIdx: SAMPLE_N - 3,
        totalProgress: -0.02,
        finished: false,
        finishTime: 0,
        aiLaneOffset: cfg.lane * 0.7,
        aiSkill: cfg.skill,
        boostTimer: 0,
      });
    });

    const player = racers[0];

    // Pooled Tire Drift / Boost Smoke & Arcade Sparks Particles (zero runtime allocations!)
    const SMOKE_N = 44;
    const smokeGeo = new THREE.SphereGeometry(0.24, 6, 6);
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
    });
    const smokeInst = new THREE.InstancedMesh(smokeGeo, smokeMat, SMOKE_N);
    smokeInst.frustumCulled = false;
    const smokePool = Array.from({ length: SMOKE_N }, () => ({
      x: 0,
      y: -20,
      z: 0,
      vy: 0,
      life: 0,
      scale: 0.01,
    }));
    const sparkColorCyan = new THREE.Color(0x38bdf8);
    const sparkColorGold = new THREE.Color(0xfbbf24);
    const sparkColorSmoke = new THREE.Color(0xcbd5e1);
    let smokeCursor = 0;
    for (let i = 0; i < SMOKE_N; i++) {
      _dummyObj.position.set(0, -20, 0);
      _dummyObj.scale.setScalar(0.01);
      _dummyObj.updateMatrix();
      smokeInst.setMatrixAt(i, _dummyObj.matrix);
      smokeInst.setColorAt(i, sparkColorSmoke);
    }
    smokeInst.instanceMatrix.needsUpdate = true;
    if (smokeInst.instanceColor) smokeInst.instanceColor.needsUpdate = true;
    scene.add(smokeInst);

    const emitSmoke = (x: number, y: number, z: number, scale = 1, kind: 'smoke' | 'gold' | 'cyan' = 'smoke') => {
      const idx = smokeCursor;
      const p = smokePool[idx];
      smokeCursor = (smokeCursor + 1) % SMOKE_N;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vy = 0.8 + Math.random() * 0.7;
      p.life = 0.44;
      p.scale = scale;
      smokeInst.setColorAt(idx, kind === 'cyan' ? sparkColorCyan : kind === 'gold' ? sparkColorGold : sparkColorSmoke);
      if (smokeInst.instanceColor) smokeInst.instanceColor.needsUpdate = true;
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (!e.repeat && (!player.finished || pausedRef.current)) {
          setPaused((p) => !p);
        }
        return;
      }
      keys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => {
      keys.clear();
      touchStateRef.current = { left: false, right: false, gas: false, brake: false, boost: false };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(220, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      const aspect = w / h;
      camera.fov = aspect < 0.78 ? 82 : aspect < 1 ? 74 : 64;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    onResize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObs?.observe(container);

    const updateRacerProgress = (r: RacerState, raceTime: number) => {
      let bestIdx = r.splineIdx;
      let bestDistSq = Infinity;
      for (let off = -22; off <= 28; off++) {
        const idx = (r.splineIdx + off + SAMPLE_N) % SAMPLE_N;
        const p = splinePoints[idx];
        const dx = p.x - r.pos.x;
        const dz = p.z - r.pos.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
        }
      }
      const prevIdx = r.splineIdx;
      r.splineIdx = bestIdx;
      const u = bestIdx / SAMPLE_N;
      if (u > 0.4 && u < 0.68) {
        r.passedHalfway = true;
      }
      if (prevIdx > SAMPLE_N * 0.8 && bestIdx < SAMPLE_N * 0.2 && r.passedHalfway) {
        r.passedHalfway = false;
        r.lap += 1;
        if (r.lap > TOTAL_LAPS && !r.finished) {
          r.finished = true;
          r.finishTime = raceTime;
          r.finishRank = racers.filter((o) => o !== r && o.finished).length + 1;
          if (r.isPlayer) {
            soundEngine.stopKartAudio();
            if (r.finishRank === 1) {
              soundEngine.playMinigameVictory();
              setSessionWonLevels((prev) => (prev.includes(levelIdx) ? prev : [...prev, levelIdx]));
              onRecordWinRef.current(levelIdx, Math.round(raceTime));
            } else {
              soundEngine.playKartLap();
            }
          }
        } else if (r.isPlayer) {
          soundEngine.playKartLap();
        }
      }
      // Keep racers sitting behind start line on Lap 1 negative rather than wrapping to +0.99!
      const lapFraction = r.lap === 1 && !r.passedHalfway && bestIdx > SAMPLE_N * 0.72 ? u - 1 : u;
      r.totalProgress = (r.lap - 1) + lapFraction;
    };

    const drawMinimap = () => {
      const mc = minimapCanvasRef.current;
      if (!mc) return;
      const ctx = mc.getContext('2d');
      if (!ctx) return;
      const W = mc.width;
      const H = mc.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(10, 10, 15, 0.82)';
      ctx.fillRect(0, 0, W, H);

      const spanX = Math.max(40, maxX - minX);
      const spanZ = Math.max(40, maxZ - minZ);
      const scale = Math.min((W - 18) / spanX, (H - 18) / spanZ);
      const midX = (minX + maxX) / 2;
      const midZ = (minZ + maxZ) / 2;
      const cx = W / 2;
      const cy = H / 2;

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      splinePoints.forEach((p, i) => {
        const sx = cx + (p.x - midX) * scale;
        const sy = cy + (p.z - midZ) * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.stroke();

      racers.forEach((r) => {
        ctx.fillStyle = r.isPlayer ? '#ef4444' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(
          cx + (r.pos.x - midX) * scale,
          cy + (r.pos.z - midZ) * scale,
          r.isPlayer ? 4.5 : 3,
          0,
          Math.PI * 2
        );
        ctx.fill();
      });
    };

    const gpTracker = new GamepadButtonTracker();
    let rafId = 0;
    let timeoutId = 0;
    let countdownSec = 3;
    let countdownTimer = 0;
    let raceElapsed = 0;
    let nitroCharge = 100;
    let lastHudUpdate = 0;
    let terminalHudSynced = false;
    let bumpCooldown = 0;
    let scareTriggeredLap = 0;
    let scareTimeRemaining = 0;
    let scareSequenceActive = false;
    let camShake = 0;
    let smokeTimer = 0;
    let prevTimeMs = performance.now();

    soundEngine.startKartAudio();
    soundEngine.playKartCountdown(false);

    const stepSimulation = (dt: number) => {
      const pad = getActiveGamepad();
      if (pad) {
        if (gpTracker.justPressed(pad, 9)) {
          soundEngine.playUiClick();
          setPaused((p) => !p);
        }
        if (!pausedRef.current && !player.finished && gpTracker.justPressed(pad, 4)) {
          soundEngine.playUiClick();
          setAutoNextSec(null);
          setLevelIdx((i) => (i + 1) % LEVELS.length);
          setRunSeed((s) => s + 1);
          return;
        }
      }

      if (pausedRef.current) return;

      startLightMats.forEach((mat, idx) => {
        if (countdownSec === 3 && idx < 2) mat.color.setHex(0xef4444);
        else if (countdownSec === 2 && idx < 4) mat.color.setHex(0xef4444);
        else if (countdownSec === 1) mat.color.setHex(0xef4444);
        else if (countdownSec === 0) mat.color.setHex(0x10b981);
      });

      if (countdownSec > 0) {
        countdownTimer += dt;
        if (countdownTimer >= 0.85) {
          countdownTimer = 0;
          countdownSec -= 1;
          soundEngine.playKartCountdown(countdownSec === 0);
        }
      } else if (!player.finished) {
        raceElapsed += dt;
      }

      if (bumpCooldown > 0) bumpCooldown -= dt;
      camShake = Math.max(0, camShake - dt * 2.5);
      smokeTimer -= dt;

      let gpSteer = 0;
      let gpGas = false;
      let gpBrake = false;
      let gpBoost = false;
      if (pad) {
        const ax = pad.axes[0] ?? 0;
        if (Math.abs(ax) > 0.16) gpSteer = -ax;
        if (pad.buttons[14]?.pressed) gpSteer = 1;
        if (pad.buttons[15]?.pressed) gpSteer = -1;
        gpGas = !!pad.buttons[0]?.pressed || (pad.buttons[7]?.value ?? 0) > 0.22;
        gpBrake = !!pad.buttons[1]?.pressed || (pad.buttons[6]?.value ?? 0) > 0.22;
        gpBoost = !!pad.buttons[2]?.pressed || !!pad.buttons[3]?.pressed || !!pad.buttons[5]?.pressed;
      }

      const touch = touchStateRef.current;

      racers.forEach((r) => {
        if (r.boostTimer > 0) r.boostTimer -= dt;

        if (countdownSec > 0) {
          if (r.isPlayer) {
            const revving = keys.has('KeyW') || keys.has('ArrowUp') || touch.gas || gpGas;
            soundEngine.updateKartAudio(revving ? 0.42 : 0.08, revving, false, 0);
          }
          return;
        }

        let targetSteer = 0;
        let isAccel = false;
        let isBrake = false;

        if (r.isPlayer && !r.finished) {
          isAccel = keys.has('KeyW') || keys.has('ArrowUp') || touch.gas || gpGas;
          isBrake = keys.has('KeyS') || keys.has('ArrowDown') || touch.brake || gpBrake;
          if (keys.has('KeyA') || keys.has('ArrowLeft') || touch.left) targetSteer += 1;
          if (keys.has('KeyD') || keys.has('ArrowRight') || touch.right) targetSteer -= 1;
          if (Math.abs(gpSteer) > 0.1) targetSteer = gpSteer;

          const wantsBoost = keys.has('Space') || touch.boost || gpBoost;
          if (wantsBoost && nitroCharge > 8 && isAccel) {
            if (r.boostTimer <= 0) soundEngine.playKartBoost();
            r.boostTimer = 0.26;
            nitroCharge = Math.max(0, nitroCharge - dt * 46);
          } else {
            nitroCharge = Math.min(100, nitroCharge + dt * 15);
          }

          const maxSpd = r.boostTimer > 0 ? 69 : 51;
          if (isAccel) {
            r.speed += (r.boostTimer > 0 ? 53 : 34) * dt;
          } else if (isBrake) {
            r.speed -= 45 * dt;
          } else {
            r.speed *= Math.pow(0.48, dt);
          }
          r.speed = THREE.MathUtils.clamp(r.speed, -15, maxSpd);

          const turnFactor = Math.min(1, Math.abs(r.speed) / 13) * (r.speed >= 0 ? 1 : -1);
          r.heading += targetSteer * 2.25 * turnFactor * dt;

          const speedRatio = Math.abs(r.speed) / 51;
          const drift = Math.abs(targetSteer) > 0.35 && r.speed > 26 ? Math.abs(targetSteer) * speedRatio : 0;
          soundEngine.updateKartAudio(speedRatio, isAccel, r.boostTimer > 0, drift);

          if ((drift > 0.35 || r.boostTimer > 0) && smokeTimer <= 0) {
            smokeTimer = 0.042;
            const sinH = Math.sin(r.heading);
            const cosH = Math.cos(r.heading);
            const sparkKind = r.boostTimer > 0 ? 'cyan' : drift > 0.6 ? 'gold' : 'smoke';
            emitSmoke(
              r.pos.x - sinH * 1.2 - cosH * 0.95,
              0.25,
              r.pos.z - cosH * 1.2 + sinH * 0.95,
              r.boostTimer > 0 ? 1.3 : 0.85,
              sparkKind
            );
            emitSmoke(
              r.pos.x - sinH * 1.2 + cosH * 0.95,
              0.25,
              r.pos.z - cosH * 1.2 - sinH * 0.95,
              r.boostTimer > 0 ? 1.3 : 0.85,
              sparkKind
            );
          }
        } else {
          const targetIdx = (r.splineIdx + 8) % SAMPLE_N;
          const pt = splinePoints[targetIdx];
          const tan = splineTangents[targetIdx];
          _vRight.crossVectors(tan, _vUp).normalize();
          _vAim.copy(pt).addScaledVector(_vRight, r.aiLaneOffset);
          const desiredAngle = Math.atan2(_vAim.x - r.pos.x, _vAim.z - r.pos.z);
          let diff = desiredAngle - r.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          targetSteer = THREE.MathUtils.clamp(diff * 2.4, -1, 1);
          r.heading += THREE.MathUtils.clamp(diff * 3.6, -2.5, 2.5) * dt;

          const targetSpeed =
            (r.finished ? 26 : spec.aiSpeedBase * r.aiSkill) + (r.boostTimer > 0 ? 14 : 0);
          r.speed += (targetSpeed - r.speed) * Math.min(1, dt * 2.5);
        }

        r.pos.x += Math.sin(r.heading) * r.speed * dt;
        r.pos.z += Math.cos(r.heading) * r.speed * dt;

        const nearPt = splinePoints[r.splineIdx];
        const nearTan = splineTangents[r.splineIdx];
        _vRight.crossVectors(nearTan, _vUp).normalize();
        _vRel.copy(r.pos).sub(nearPt);
        const lat = _vRel.dot(_vRight);

        const onCurb = Math.abs(lat) > halfRoad * 0.84 && Math.abs(lat) < halfRoad + 1.2;
        if (r.isPlayer && onCurb && Math.abs(r.speed) > 12) {
          soundEngine.playKartCurbRumble();
          camShake = Math.max(camShake, 0.055);
        }

        const maxLat = halfRoad + 2.35;
        if (Math.abs(lat) > maxLat) {
          const excess = lat - Math.sign(lat) * maxLat;
          r.pos.addScaledVector(_vRight, -excess * 0.94);
          r.speed *= 0.8;
          if (r.isPlayer && bumpCooldown <= 0) {
            bumpCooldown = 0.35;
            soundEngine.playKartBump();
            camShake = Math.max(camShake, 0.18);
          }
        }

        boostPads.forEach((bp) => {
          if (r.pos.distanceToSquared(bp.pos) < 11.5) {
            if (r.boostTimer <= 0.1 && r.isPlayer) soundEngine.playKartBoost();
            r.boostTimer = 1.15;
          }
        });

        boostOrbs.forEach((orb) => {
          if (orb.cooldown <= 0 && r.pos.distanceToSquared(orb.pos) < 7.5) {
            orb.cooldown = 6.0;
            orb.grp.visible = false;
            r.boostTimer = Math.max(r.boostTimer, 0.95);
            if (r.isPlayer) {
              nitroCharge = Math.min(100, nitroCharge + 35);
              soundEngine.playKartBoost();
              emitSmoke(orb.pos.x, 0.8, orb.pos.z, 1.8, 'gold');
            }
          }
        });

        updateRacerProgress(r, raceElapsed);

        r.steerVisual = THREE.MathUtils.damp(r.steerVisual, targetSteer * 0.42, 12, dt);
        const targetRoll = targetSteer * Math.min(1, Math.abs(r.speed) / 40) * 0.075;
        const targetPitch = isBrake ? 0.045 : r.boostTimer > 0 ? -0.045 : isAccel ? -0.025 : 0;
        r.rollVisual = THREE.MathUtils.damp(r.rollVisual, targetRoll, 9, dt);
        r.pitchVisual = THREE.MathUtils.damp(r.pitchVisual, targetPitch, 8, dt);

        r.build.group.position.copy(r.pos);
        r.build.group.rotation.y = r.heading + Math.PI;
        r.build.bodyGroup.rotation.z = r.rollVisual;
        r.build.bodyGroup.rotation.x = r.pitchVisual;
        r.build.driverHead.rotation.y = r.steerVisual * 0.72;
        r.build.driverHead.rotation.z = -r.steerVisual * 0.25;
        r.build.steeringWheel.rotation.z = r.steerVisual * 1.9;
        r.build.brakeLightMat.color.setHex(isBrake ? 0xff2b3a : 0x991b1b);

        r.build.frontWheels.forEach((pivot) => {
          pivot.rotation.y = r.steerVisual;
        });
        r.build.spinWheels.forEach((w) => {
          w.rotation.x -= r.speed * dt * 1.15;
        });
        const flameOp = r.boostTimer > 0 ? 0.92 : 0;
        const flamePulse = 0.88 + Math.sin(raceElapsed * 38) * 0.22;
        r.build.flames.forEach((fl) => {
          (fl.material as THREE.MeshBasicMaterial).opacity = flameOp;
          fl.scale.set(1, flamePulse, 1);
        });
      });

      // A short, non-colliding apparition jumps out once each lap, with visuals keyed to the track.
      if (!player.finished && raceElapsed > 0 && scareTriggeredLap !== player.lap && player.pos.distanceToSquared(scareBasePosition) < 24 * 24) {
        scareTriggeredLap = player.lap;
        scareSequenceActive = true;
        scareTimeRemaining = 0.78;
        scareLandmark.visible = true;
        scareLandmark.position.copy(scareBasePosition);
        scareLandmark.scale.setScalar(0.08);
        camShake = Math.max(camShake, 0.48);
        soundEngine.playVintageJumpscare();
      }
      if (scareSequenceActive) {
        scareTimeRemaining = Math.max(0, scareTimeRemaining - dt);
        const reveal = 1 - scareTimeRemaining / 0.78;
        const pop = Math.min(1, reveal * 5);
        const settle = reveal > 0.62 ? 1 - (reveal - 0.62) / 0.38 : 1;
        scareLandmark.position.lerpVectors(scareBasePosition, scareRevealPosition, pop);
        scareLandmark.position.y = Math.sin(reveal * Math.PI) * 0.55;
        scareLandmark.scale.setScalar(Math.max(0.01, (0.08 + settle * 1.12) * Math.min(1, reveal * 7)));
        scareLandmark.rotation.y = Math.atan2(player.pos.x - scareLandmark.position.x, player.pos.z - scareLandmark.position.z);
        if (scareTimeRemaining <= 0) {
          scareSequenceActive = false;
          scareLandmark.visible = false;
          scareLandmark.scale.setScalar(0.01);
        }
      }

      // Animate gantry lanterns, boost pads & spinning crystals
      const animClock = performance.now() * 0.001;
      gantryLanterns.forEach((glGrp, gi) => {
        glGrp.rotation.z = Math.sin(animClock * 2.2 + gi * Math.PI) * 0.14;
      });
      boostPads.forEach((bp, bi) => {
        bp.ring.scale.setScalar(1 + Math.sin(animClock * 5 + bi) * 0.12);
      });
      boostOrbs.forEach((orb) => {
        if (orb.cooldown > 0) {
          orb.cooldown = Math.max(0, orb.cooldown - dt);
          if (orb.cooldown === 0) orb.grp.visible = true;
        }
        if (orb.grp.visible) {
          orb.grp.rotation.y += dt * 2.4;
          orb.grp.position.y = 1.15 + Math.sin(animClock * 3.4 + orb.phase) * 0.22;
        }
      });

      // Update pooled smoke instanced mesh
      for (let i = 0; i < SMOKE_N; i++) {
        const p = smokePool[i];
        if (p.life > 0) {
          p.life = Math.max(0, p.life - dt);
          p.y += p.vy * dt;
          const sc = p.scale * (1.2 - p.life);
          _dummyObj.position.set(p.x, p.y, p.z);
          _dummyObj.scale.setScalar(Math.max(0.01, sc));
        } else {
          _dummyObj.position.set(0, -20, 0);
          _dummyObj.scale.setScalar(0.01);
        }
        _dummyObj.updateMatrix();
        smokeInst.setMatrixAt(i, _dummyObj.matrix);
      }
      smokeInst.instanceMatrix.needsUpdate = true;

      // Kart-to-kart gentle collision separation
      for (let i = 0; i < racers.length; i++) {
        for (let j = i + 1; j < racers.length; j++) {
          const a = racers[i];
          const b = racers[j];
          const dx = b.pos.x - a.pos.x;
          const dz = b.pos.z - a.pos.z;
          const dSq = dx * dx + dz * dz;
          if (dSq > 0.001 && dSq < 6.2) {
            const d = Math.sqrt(dSq);
            const push = (2.49 - d) * 0.5;
            const nx = dx / d;
            const nz = dz / d;
            a.pos.x -= nx * push;
            a.pos.z -= nz * push;
            b.pos.x += nx * push;
            b.pos.z += nz * push;
            if ((a.isPlayer || b.isPlayer) && bumpCooldown <= 0) {
              bumpCooldown = 0.4;
              soundEngine.playKartBump();
              camShake = Math.max(camShake, 0.14);
            }
          }
        }
      }

      const camBack = 7.8 + (player.boostTimer > 0 ? 1.3 : 0);
      _camTarget.set(
        player.pos.x - Math.sin(player.heading) * camBack,
        3.65 + (Math.random() - 0.5) * camShake,
        player.pos.z - Math.cos(player.heading) * camBack
      );
      const dampPos = 1 - Math.exp(-8.5 * dt);
      camera.position.lerp(_camTarget, dampPos);

      _lookTarget.set(
        player.pos.x + Math.sin(player.heading) * 7.5,
        1.25,
        player.pos.z + Math.cos(player.heading) * 7.5
      );
      camera.lookAt(_lookTarget);

      const desiredFov =
        63 + Math.min(10, (Math.abs(player.speed) / 55) * 8) + (player.boostTimer > 0 ? 4 : 0);
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 6, dt);
        camera.updateProjectionMatrix();
      }

      const now = performance.now();
      if (now - lastHudUpdate > 90 || (player.finished && !terminalHudSynced)) {
        lastHudUpdate = now;
        if (player.finished) terminalHudSynced = true;
        drawMinimap();
        const sorted = [...racers].sort((a, b) => {
          if (a.finished && b.finished) return (a.finishRank ?? 999) - (b.finishRank ?? 999);
          if (a.finished) return -1;
          if (b.finished) return 1;
          return b.totalProgress - a.totalProgress;
        });
        const rank = player.finished
          ? (player.finishRank ?? sorted.indexOf(player) + 1)
          : sorted.indexOf(player) + 1;
        setHud({
          lap: Math.min(TOTAL_LAPS, player.lap),
          position: rank,
          speedKmh: Math.round(Math.abs(player.speed) * 3.1),
          elapsed: Math.round(raceElapsed),
          countdown: countdownSec,
          finished: player.finished,
          won: player.finished && rank === 1,
          nitroCharge: Math.round(nitroCharge),
        });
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
      stepSimulation(dt);
      renderer.render(scene, camera);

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
      if (panoramaTexture) {
        panoramaTexture.dispose();
        panoramaTexture = null;
      }
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      soundEngine.stopKartAudio();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      resizeObs?.disconnect();

      racers.forEach((r) => {
        r.build.textures.forEach((tx) => tx.dispose());
      });
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      carbonTex.map.dispose();
      carbonTex.roughnessMap.dispose();
      dashTex.dispose();
      turfTex.dispose();
      gravelTex.dispose();
      asphalt.map.dispose();
      asphalt.roughnessMap.dispose();
      asphalt.bumpMap.dispose();
      curbTex.dispose();
      finishTex.dispose();
      bannerTex.dispose();
      shadowTex.dispose();
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      container.innerHTML = '';
    };
  }, [gender, levelIdx, runSeed]);

  const setTouch = (key: keyof typeof touchStateRef.current, val: boolean) => {
    touchStateRef.current[key] = val;
  };

  const isDualWindowSplit = ds.active && !ds.externalDisplayActive;
  const isHorizSplit = isDualWindowSplit && ds.orientation === 'horizontal';
  const activeTrackName = t.kart.levels[levelIdx] ?? `GP ${levelIdx + 1}`;
  const isGrandChampion = hud.finished && hud.won && levelIdx === LEVELS.length - 1;

  const selectTrack = (idx: number) => {
    soundEngine.playUiClick();
    setAutoNextSec(null);
    setLevelIdx(idx);
    setPaused(false);
    setRunSeed((s) => s + 1);
  };

  return (
    <div
      className={`relative w-full h-[100dvh] bg-[#07070b] overflow-hidden select-none flex ${
        isHorizSplit ? 'flex-row' : 'flex-col'
      } ${isDualWindowSplit ? '' : 'pb-[env(safe-area-inset-bottom)]'}`}
    >
      {/* Top Screen */}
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
            ? `${isHorizSplit ? 'h-full' : 'w-full'} shrink-0 flex flex-col overflow-hidden relative bg-[#07070b]`
            : 'w-full flex-1 min-h-0 flex flex-col overflow-hidden relative'
        }
      >
        {/* Top Bar */}
        <div
          className={`relative z-20 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] bg-[#0c0a10] border-b border-[#2e2632] shrink-0 ${
            isDualWindowSplit
              ? 'py-1.5 pt-[max(0.25rem,env(safe-area-inset-top))]'
              : 'py-2 pt-[max(0.5rem,env(safe-area-inset-top))]'
          }`}
        >
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => {
                soundEngine.playUiClick();
                handleBack();
              }}
              className="min-h-[34px] px-2.5 sm:px-3 py-1 bg-[#17131d] hover:bg-[#231d2b] border border-[#3a303f] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.backHub}
            </button>
            <span
              className={`font-display text-xs sm:text-sm text-[#f5f0ea] truncate ${
                isDualWindowSplit ? 'max-w-[160px]' : 'hidden lg:inline max-w-[200px]'
              }`}
            >
              {activeTrackName}
            </span>
          </div>

          {/* 10 Horror Level Selector Strip */}
          {!ds.active && (
            <div className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5">
              <button
                onClick={() => selectTrack((levelIdx - 1 + LEVELS.length) % LEVELS.length)}
                className="min-h-[32px] px-1.5 bg-[#141118] hover:bg-[#1f1a26] border border-[#2d2531] text-zinc-300 cursor-pointer shrink-0"
                aria-label="Prev track"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {LEVELS.map((lvl, idx) => {
                const isWon = wonSet.has(idx);
                const isActive = levelIdx === idx;
                return (
                  <button
                    key={lvl.id}
                    data-testid={`kart-stage-btn-${idx + 1}`}
                    onClick={() => selectTrack(idx)}
                    title={t.kart.levels[idx]}
                    className={`min-h-[32px] min-w-[30px] px-2 py-1 text-[11px] font-mono-tabular border cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 transition-colors shrink-0 ${
                      isActive
                        ? 'bg-red-900 border-red-400 text-white font-bold'
                        : isWon
                          ? 'bg-emerald-950/60 border-emerald-600/70 text-emerald-200 hover:bg-emerald-900/70'
                          : 'bg-[#141118] border-[#2d2531] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>{idx + 1}</span>
                    {isWon && <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
              <button
                onClick={() => selectTrack((levelIdx + 1) % LEVELS.length)}
                className="min-h-[32px] px-1.5 bg-[#141118] hover:bg-[#1f1a26] border border-[#2d2531] text-zinc-300 cursor-pointer shrink-0"
                aria-label="Next track"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                soundEngine.playUiClick();
                setPaused((p) => !p);
              }}
              aria-label={pauseLabel}
              className="min-h-[34px] px-2.5 py-1 bg-[#17131d] hover:bg-[#231d2b] border border-[#3a303f] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                soundEngine.playUiClick();
                handleRestart();
              }}
              className="min-h-[34px] px-2.5 sm:px-3 py-1 bg-[#17131d] hover:bg-[#231d2b] border border-[#3a303f] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.restart}</span>
            </button>
          </div>
        </div>

        {/* 3D Canvas Viewport */}
        <div className="relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
          <div ref={mountRef} className="w-full h-full flex items-center justify-center" />
          {webglError && (
            <div className="absolute inset-0 z-30 bg-[#09070d]/95 flex flex-col items-center justify-center p-6 text-center gap-4">
              <div className="font-display text-xl text-red-300">{t.cards.kart3d.title}</div>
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

          {!ds.active && (
            <>
              <div className="pointer-events-none absolute top-2 left-[max(0.5rem,env(safe-area-inset-left))] sm:top-3 sm:left-3 z-10 flex flex-wrap gap-1.5 sm:gap-2 max-w-[calc(100%-96px)] sm:max-w-[70%]">
                <div className="bg-black/80 border border-red-800/70 px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-mono-tabular text-red-200">
                  {activeTrackName}
                </div>
                <div className="bg-black/80 border border-zinc-700/80 px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-mono-tabular text-zinc-100">
                  <span className="text-zinc-400 mr-1">{t.kart.lap}:</span>
                  <span className="text-amber-300 font-bold">{hud.lap}/{TOTAL_LAPS}</span>
                </div>
                <div className="bg-black/80 border border-zinc-700/80 px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-mono-tabular text-zinc-100">
                  <span className="text-zinc-400 mr-1">{t.kart.position}:</span>
                  <span className="text-emerald-400 font-bold">{hud.position}/4</span>
                </div>
                <div className="bg-black/80 border border-zinc-700/80 px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-mono-tabular text-zinc-100">
                  <span className="text-zinc-400 mr-1 hidden sm:inline">{t.kart.speed}:</span>
                  <span className="text-cyan-300 font-bold">{hud.speedKmh} km/h</span>
                </div>
                <div className="bg-black/80 border border-zinc-700/80 px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-mono-tabular text-zinc-100">
                  <span>{hud.elapsed}s</span>
                </div>
              </div>

              <div className="pointer-events-none absolute top-2 right-[max(0.5rem,env(safe-area-inset-right))] sm:top-3 sm:right-3 z-10 border border-zinc-700/80 bg-black/80 p-1">
                <canvas
                  ref={minimapCanvasRef}
                  width={104}
                  height={96}
                  className={`block ${
                    layout === 'smartphone' && !isLandscapePhone
                      ? 'w-[76px] h-[70px]'
                      : isLandscapePhone
                        ? 'w-[84px] h-[76px]'
                        : 'w-[104px] h-[96px]'
                  }`}
                />
                <div className="mt-1 h-1.5 w-full bg-zinc-800">
                  <div
                    className="h-full bg-cyan-400 transition-all"
                    style={{ width: `${hud.nitroCharge}%` }}
                  />
                </div>
              </div>
            </>
          )}

          {hud.countdown > 0 && !paused && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-10">
              <div className="text-xs uppercase tracking-widest text-amber-300 mb-1">
                {activeTrackName}
              </div>
              <div className="font-display text-6xl sm:text-7xl text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
                {hud.countdown}
              </div>
            </div>
          )}

          {!ds.active && showTouchControls && !hud.finished && !paused && (
            <div className="absolute bottom-3 inset-x-3 z-20 flex items-end justify-between pointer-events-none">
              <div className="flex gap-2 pointer-events-auto">
                <button
                  onPointerDown={() => setTouch('left', true)}
                  onPointerUp={() => setTouch('left', false)}
                  onPointerCancel={() => setTouch('left', false)}
                  onPointerLeave={() => setTouch('left', false)}
                  className={`bg-black/80 active:bg-red-900 border border-zinc-600 text-xs font-semibold text-white touch-none ${
                    layout === 'tablet' ? 'min-w-[82px] min-h-[64px]' : 'min-w-[68px] min-h-[56px]'
                  }`}
                >
                  {t.kart.steerLeft}
                </button>
                <button
                  onPointerDown={() => setTouch('right', true)}
                  onPointerUp={() => setTouch('right', false)}
                  onPointerCancel={() => setTouch('right', false)}
                  onPointerLeave={() => setTouch('right', false)}
                  className={`bg-black/80 active:bg-red-900 border border-zinc-600 text-xs font-semibold text-white touch-none ${
                    layout === 'tablet' ? 'min-w-[82px] min-h-[64px]' : 'min-w-[68px] min-h-[56px]'
                  }`}
                >
                  {t.kart.steerRight}
                </button>
              </div>
              <div className="flex gap-2 pointer-events-auto">
                <button
                  onPointerDown={() => setTouch('brake', true)}
                  onPointerUp={() => setTouch('brake', false)}
                  onPointerCancel={() => setTouch('brake', false)}
                  onPointerLeave={() => setTouch('brake', false)}
                  className={`bg-black/80 active:bg-amber-900 border border-zinc-600 text-xs font-semibold text-amber-200 touch-none ${
                    layout === 'tablet' ? 'min-w-[76px] min-h-[64px]' : 'min-w-[62px] min-h-[56px]'
                  }`}
                >
                  {t.kart.brake}
                </button>
                <button
                  onPointerDown={() => {
                    setTouch('gas', true);
                    setTouch('boost', true);
                  }}
                  onPointerUp={() => {
                    setTouch('gas', false);
                    setTouch('boost', false);
                  }}
                  onPointerCancel={() => {
                    setTouch('gas', false);
                    setTouch('boost', false);
                  }}
                  onPointerLeave={() => {
                    setTouch('gas', false);
                    setTouch('boost', false);
                  }}
                  className={`bg-red-900/90 active:bg-red-700 border border-red-500 text-xs font-bold text-white touch-none ${
                    layout === 'tablet' ? 'min-w-[94px] min-h-[64px]' : 'min-w-[78px] min-h-[56px]'
                  }`}
                >
                  {t.kart.gas}
                </button>
              </div>
            </div>
          )}

          {/* Finish Modal */}
          {hud.finished && !paused && (
            <div className="absolute inset-0 z-30 bg-black/85 flex items-center justify-center p-2.5 sm:p-4">
              <div
                ref={!isDualWindowSplit ? endModalRef : undefined}
                className="max-w-sm w-full bg-[#0e0c12] border border-[#3a2f3d] p-4 sm:p-6 text-center space-y-3.5 sm:space-y-4 max-h-[94%] overflow-y-auto"
              >
                <div className="flex justify-center text-amber-400">
                  {hud.won ? <Trophy className="w-10 h-10" /> : <Flag className="w-10 h-10" />}
                </div>
                <h2 className="font-display text-2xl text-white">
                  {isGrandChampion ? t.kart.champTitle : t.kart.finishedTitle}
                </h2>
                <p className="text-sm text-zinc-300">
                  {isGrandChampion ? t.kart.champMsg : hud.won ? t.kart.victoryMsg : t.kart.loseMsg}
                </p>
                <div className="text-xs font-mono-tabular text-zinc-400">
                  {activeTrackName} · #{hud.position} · {hud.elapsed}s
                </div>
                {autoNextSec !== null && levelIdx < LEVELS.length - 1 && (
                  <div className="text-xs font-mono-tabular text-emerald-300">
                    {t.kart.autoNextMsg
                      .replace('{next}', `${levelIdx + 2}`)
                      .replace('{sec}', `${autoNextSec}`)}
                  </div>
                )}
                {!isDualWindowSplit && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    <button
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playUiClick();
                        handleBack();
                      }}
                      className="min-h-[42px] px-4 py-2 bg-[#1a1621] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                    >
                      {t.backHub}
                    </button>
                    <button
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playUiClick();
                        handleRestart();
                      }}
                      className="min-h-[42px] px-4 py-2 bg-[#1a1621] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                    >
                      {t.restart}
                    </button>
                    {hud.won && levelIdx < LEVELS.length - 1 && (
                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          handleAdvanceLevel();
                        }}
                        className="min-h-[42px] px-4 py-2 bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-semibold text-white cursor-pointer"
                      >
                        {t.kart.nextLevel}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dual-Screen Hinge + Bottom Companion Screen */}
      {isDualWindowSplit && (
        <>
          <div
            style={isHorizSplit ? { width: ds.hingePx, height: '100%' } : { height: ds.hingePx }}
            className={`${isHorizSplit ? 'h-full border-x' : 'w-full border-y'} shrink-0 bg-black border-zinc-900`}
          />
          <div
            style={
              isHorizSplit
                ? { width: ds.bottomPanePx, height: '100%' }
                : { height: ds.bottomPanePx }
            }
            className={`${
              isHorizSplit ? 'h-full' : 'w-full'
            } shrink-0 flex flex-col justify-between gap-1.5 px-2.5 py-1.5 sm:py-2 bg-[#0c0a11] overflow-y-auto pb-[env(safe-area-inset-bottom)]`}
          >
            {/* 10 Track Selector Tabs */}
            <div className="flex items-center justify-start sm:justify-center gap-1 overflow-x-auto shrink-0">
              {LEVELS.map((lvl, idx) => {
                const isWon = wonSet.has(idx);
                return (
                  <button
                    key={lvl.id}
                    onClick={() => selectTrack(idx)}
                    title={t.kart.levels[idx]}
                    className={`min-h-[30px] px-2 py-1 text-[11px] font-mono-tabular border cursor-pointer whitespace-nowrap flex items-center gap-1 transition-colors shrink-0 ${
                      levelIdx === idx
                        ? 'bg-red-900 border-red-500 text-white font-semibold'
                        : isWon
                          ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
                          : 'bg-[#141118] border-[#2d2531] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>{levelIdx === idx ? t.kart.levels[idx] : `${idx + 1}`}</span>
                    {isWon && <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 flex-1 min-h-0">
              <div className="grid grid-cols-2 gap-1.5 flex-1 text-[11px] font-mono-tabular">
                <div className="bg-black/80 border border-zinc-700/80 px-2.5 py-1.5 text-zinc-100">
                  <span className="text-zinc-400 mr-1">{t.kart.lap}:</span>
                  <span className="text-amber-300 font-bold">{hud.lap}/{TOTAL_LAPS}</span>
                </div>
                <div className="bg-black/80 border border-zinc-700/80 px-2.5 py-1.5 text-zinc-100">
                  <span className="text-zinc-400 mr-1">{t.kart.position}:</span>
                  <span className="text-emerald-400 font-bold">{hud.position}/4</span>
                </div>
                <div className="bg-black/80 border border-zinc-700/80 px-2.5 py-1.5 text-zinc-100">
                  <span className="text-zinc-400 mr-1">{t.kart.speed}:</span>
                  <span className="text-cyan-300 font-bold">{hud.speedKmh} km/h</span>
                </div>
                <div className="bg-black/80 border border-zinc-700/80 px-2.5 py-1.5 text-zinc-100">
                  <span className="text-zinc-400 mr-1">{t.kart.time}:</span>
                  <span className="text-zinc-100 font-bold">{hud.elapsed}s</span>
                </div>
              </div>

              <div className="border border-zinc-700/80 bg-black/85 p-1 shrink-0 flex flex-col items-center">
                <canvas
                  ref={minimapCanvasRef}
                  width={104}
                  height={96}
                  className="block w-[86px] h-[72px]"
                />
                <div className="mt-1 h-1.5 w-full bg-zinc-800">
                  <div
                    className="h-full bg-cyan-400 transition-all"
                    style={{ width: `${hud.nitroCharge}%` }}
                  />
                </div>
              </div>
            </div>

            {hud.finished && !paused ? (
              <div
                ref={endModalRef}
                className="flex flex-wrap items-center justify-center gap-2 shrink-0 py-1"
              >
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    handleBack();
                  }}
                  className="min-h-[44px] px-4 py-2 bg-[#1a1621] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {t.backHub}
                </button>
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    handleRestart();
                  }}
                  className="min-h-[44px] px-4 py-2 bg-[#1a1621] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {t.restart}
                </button>
                {hud.won && levelIdx < LEVELS.length - 1 && (
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      handleAdvanceLevel();
                    }}
                    className="min-h-[44px] px-4 py-2 bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    {t.kart.nextLevel}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 shrink-0">
                <div className="flex gap-2">
                  <button
                    onPointerDown={() => setTouch('left', true)}
                    onPointerUp={() => setTouch('left', false)}
                    onPointerCancel={() => setTouch('left', false)}
                    onPointerLeave={() => setTouch('left', false)}
                    className="min-w-[74px] min-h-[52px] bg-[#16121d] active:bg-red-900 border border-zinc-600 text-xs font-semibold text-white touch-none cursor-pointer"
                  >
                    {t.kart.steerLeft}
                  </button>
                  <button
                    onPointerDown={() => setTouch('right', true)}
                    onPointerUp={() => setTouch('right', false)}
                    onPointerCancel={() => setTouch('right', false)}
                    onPointerLeave={() => setTouch('right', false)}
                    className="min-w-[74px] min-h-[52px] bg-[#16121d] active:bg-red-900 border border-zinc-600 text-xs font-semibold text-white touch-none cursor-pointer"
                  >
                    {t.kart.steerRight}
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    onPointerDown={() => setTouch('brake', true)}
                    onPointerUp={() => setTouch('brake', false)}
                    onPointerCancel={() => setTouch('brake', false)}
                    onPointerLeave={() => setTouch('brake', false)}
                    className="min-w-[68px] min-h-[52px] bg-[#16121d] active:bg-amber-900 border border-zinc-600 text-xs font-semibold text-amber-200 touch-none cursor-pointer"
                  >
                    {t.kart.brake}
                  </button>
                  <button
                    onPointerDown={() => {
                      setTouch('gas', true);
                      setTouch('boost', true);
                    }}
                    onPointerUp={() => {
                      setTouch('gas', false);
                      setTouch('boost', false);
                    }}
                    onPointerCancel={() => {
                      setTouch('gas', false);
                      setTouch('boost', false);
                    }}
                    onPointerLeave={() => {
                      setTouch('gas', false);
                      setTouch('boost', false);
                    }}
                    className="min-w-[88px] min-h-[52px] bg-red-900/95 active:bg-red-700 border border-red-500 text-xs font-bold text-white touch-none cursor-pointer"
                  >
                    {t.kart.gas}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <MinigamePauseModal
        open={paused}
        title={t.cards.kart3d.title}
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
