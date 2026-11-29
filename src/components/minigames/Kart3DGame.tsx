import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowLeft, Flag, Pause, RotateCcw, Trophy } from 'lucide-react';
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
  pauseLabel?: string;
  resumeLabel?: string;
  onBack: () => void;
  onRecordWin: (levelIndex: number, timeSec: number) => void;
}

interface LevelSpec {
  id: number;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  sunColor: number;
  sunIntensity: number;
  groundColorA: string;
  groundColorB: string;
  curbColorA: string;
  curbColorB: string;
  barrierAccent: number;
  roadWidth: number;
  aiSpeedBase: number;
  boostCount: number;
  nightLights: boolean;
  waypoints: [number, number, number][];
}

const LEVELS: LevelSpec[] = [
  {
    id: 0,
    // Golden-Hour International Kartódromo
    skyColor: 0x2b3e5d,
    fogColor: 0x334766,
    fogDensity: 0.0028,
    hemiSky: 0x9ec5ff,
    hemiGround: 0x263d24,
    sunColor: 0xffdfad,
    sunIntensity: 2.1,
    groundColorA: '#233c22',
    groundColorB: '#1c321b',
    curbColorA: '#dc2626',
    curbColorB: '#f8fafc',
    barrierAccent: 0xdc2626,
    roadWidth: 13.5,
    aiSpeedBase: 39,
    boostCount: 4,
    nightLights: false,
    waypoints: [
      [0, 0, 74],
      [48, 0, 74],
      [82, 0, 56],
      [88, 0, 14],
      [62, 0, -14],
      [78, 0, -56],
      [44, 0, -82],
      [-6, 0, -68],
      [-52, 0, -82],
      [-86, 0, -52],
      [-76, 0, -6],
      [-92, 0, 34],
      [-62, 0, 70],
    ],
  },
  {
    id: 1,
    // Sunset Forest Technical Kartway
    skyColor: 0x1d2538,
    fogColor: 0x252b3f,
    fogDensity: 0.0033,
    hemiSky: 0x89a8d8,
    hemiGround: 0x1b2b1d,
    sunColor: 0xffb370,
    sunIntensity: 1.85,
    groundColorA: '#1b2d1f',
    groundColorB: '#142317',
    curbColorA: '#f59e0b',
    curbColorB: '#1e293b',
    barrierAccent: 0xf59e0b,
    roadWidth: 12.6,
    aiSpeedBase: 43,
    boostCount: 4,
    nightLights: true,
    waypoints: [
      [0, 0, 82],
      [56, 0, 82],
      [96, 0, 58],
      [98, 0, 12],
      [56, 0, -4],
      [88, 0, -44],
      [68, 0, -84],
      [14, 0, -76],
      [-18, 0, -96],
      [-72, 0, -76],
      [-94, 0, -28],
      [-54, 0, 2],
      [-94, 0, 42],
      [-64, 0, 78],
    ],
  },
  {
    id: 2,
    // Midnight Floodlit Crimson Arena
    skyColor: 0x0d0f1a,
    fogColor: 0x130e1c,
    fogDensity: 0.0038,
    hemiSky: 0x5c72a6,
    hemiGround: 0x191418,
    sunColor: 0xe2e8f0,
    sunIntensity: 1.4,
    groundColorA: '#1c181d',
    groundColorB: '#141115',
    curbColorA: '#e11d48',
    curbColorB: '#fde047',
    barrierAccent: 0xe11d48,
    roadWidth: 11.8,
    aiSpeedBase: 47,
    boostCount: 5,
    nightLights: true,
    waypoints: [
      [0, 0, 88],
      [62, 0, 88],
      [104, 0, 62],
      [108, 0, 14],
      [64, 0, -10],
      [96, 0, -54],
      [58, 0, -96],
      [8, 0, -72],
      [-26, 0, -102],
      [-84, 0, -82],
      [-104, 0, -30],
      [-60, 0, 4],
      [-98, 0, 48],
      [-64, 0, 84],
    ],
  },
  {
    id: 3,
    // Championship Night Endurance GP
    skyColor: 0x070812,
    fogColor: 0x0c0918,
    fogDensity: 0.004,
    hemiSky: 0x6b7fd1,
    hemiGround: 0x13111c,
    sunColor: 0xdbeafe,
    sunIntensity: 1.35,
    groundColorA: '#151320',
    groundColorB: '#100e18',
    curbColorA: '#9333ea',
    curbColorB: '#f1f5f9',
    barrierAccent: 0x9333ea,
    roadWidth: 11.2,
    aiSpeedBase: 51,
    boostCount: 5,
    nightLights: true,
    waypoints: [
      [0, 0, 94],
      [70, 0, 94],
      [114, 0, 66],
      [116, 0, 12],
      [66, 0, -8],
      [108, 0, -56],
      [72, 0, -104],
      [18, 0, -82],
      [-14, 0, -112],
      [-74, 0, -98],
      [-114, 0, -48],
      [-72, 0, -14],
      [-110, 0, 32],
      [-76, 0, 88],
    ],
  },
];

const TOTAL_LAPS = 3;

// Pre-allocated scratch vectors for zero GC pressure in the animation loop
const _vUp = new THREE.Vector3(0, 1, 0);
const _vRight = new THREE.Vector3();
const _vAim = new THREE.Vector3();
const _vRel = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();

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

  // Base tarmac
  cCtx.fillStyle = '#242730';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8'; // medium-rough tarmac
  rCtx.fillRect(0, 0, size, size);

  // Subtle rubbered racing lines (glossy & darker)
  const leftGroove = cCtx.createLinearGradient(size * 0.16, 0, size * 0.42, 0);
  leftGroove.addColorStop(0, 'rgba(10,12,16,0)');
  leftGroove.addColorStop(0.5, 'rgba(10,12,16,0.34)');
  leftGroove.addColorStop(1, 'rgba(10,12,16,0)');
  cCtx.fillStyle = leftGroove;
  cCtx.fillRect(size * 0.16, 0, size * 0.26, size);

  const rightGroove = cCtx.createLinearGradient(size * 0.58, 0, size * 0.84, 0);
  rightGroove.addColorStop(0, 'rgba(10,12,16,0)');
  rightGroove.addColorStop(0.5, 'rgba(10,12,16,0.34)');
  rightGroove.addColorStop(1, 'rgba(10,12,16,0)');
  cCtx.fillStyle = rightGroove;
  cCtx.fillRect(size * 0.58, 0, size * 0.26, size);

  // Glossy rubber tracks on roughness map
  rCtx.fillStyle = 'rgba(110,110,110,0.42)';
  rCtx.fillRect(size * 0.23, 0, size * 0.12, size);
  rCtx.fillRect(size * 0.65, 0, size * 0.12, size);

  // Mineral aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + (i % 3);
    const bright = i % 3 === 0;
    cCtx.fillStyle = bright ? 'rgba(255,255,255,0.048)' : 'rgba(0,0,0,0.14)';
    cCtx.fillRect(x, y, w, w);
    rCtx.fillStyle = bright ? 'rgba(235,235,235,0.22)' : 'rgba(140,140,140,0.22)';
    rCtx.fillRect(x, y, w, w);
  }

  // Crisp FIA outer white track edge lines
  cCtx.fillStyle = 'rgba(241, 245, 249, 0.92)';
  cCtx.fillRect(10, 0, 12, size);
  cCtx.fillRect(size - 22, 0, 12, size);

  // Subtle dashed center lane marker
  cCtx.fillStyle = 'rgba(226, 232, 240, 0.28)';
  for (let i = 0; i < 4; i++) {
    cCtx.fillRect(size / 2 - 3, i * 128 + 20, 6, 56);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 58);
  map.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(rghCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 58);
  roughnessMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(rghCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 58);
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
    // Scuff & rubber marks
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(8, i * h + 14, 24, h * 0.4);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, i * h, 128, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 95);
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
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.anisotropy = maxAniso;
  return tex;
}

function createGravelTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4a463f';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const tone = 55 + (i % 55);
    ctx.fillStyle = `rgb(${tone + 10}, ${tone + 5}, ${tone - 2})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 65);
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
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 114, 512, 14);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);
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
  grad.addColorStop(0, 'rgba(0,0,0,0.72)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.42)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

interface KartBuild {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  frontWheels: THREE.Group[];
  spinWheels: THREE.Mesh[];
  steeringWheel: THREE.Mesh;
  flame: THREE.Mesh;
  textures: THREE.Texture[];
}

function buildKartMesh(
  bodyHex: number,
  accentHex: number,
  numberText: string,
  isFemale: boolean,
  shadowTex: THREE.CanvasTexture,
  maxAniso: number
): KartBuild {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const paintColor = new THREE.Color(bodyHex);
  const accentColor = new THREE.Color(accentHex);

  // Ground contact shadow plane
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 4.1),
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
    metalness: 0.55,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    metalness: 0.4,
    roughness: 0.28,
    clearcoat: 0.85,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.88,
    roughness: 0.24,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    metalness: 0.25,
    roughness: 0.45,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.14,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x121318,
    metalness: 0.04,
    roughness: 0.86,
  });
  const brakeCaliperMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.4,
    roughness: 0.3,
  });

  // 1. Carbon Undertray Floor Pan
  const floorTray = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 2.75), carbonMat);
  floorTray.position.set(0, 0.24, 0.02);
  floorTray.castShadow = true;
  bodyGroup.add(floorTray);

  // 2. Tubular Steel Racing Chassis Rails + Front Crash Bumper
  [-0.56, 0.56].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.85, 8), steelMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(x, 0.31, 0.02);
    bodyGroup.add(rail);
  });
  const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.24, 10), chromeMat);
  rearAxle.rotation.z = Math.PI / 2;
  rearAxle.position.set(0, 0.44, 1.04);
  bodyGroup.add(rearAxle);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.22), carbonMat);
  frontBumper.position.set(0, 0.28, -1.78);
  frontBumper.castShadow = true;
  bodyGroup.add(frontBumper);

  // 3. Sculpted Extruded Nosecone Fairing + Number Plate Decal
  const noseShape = new THREE.Shape();
  noseShape.moveTo(-0.56, 0);
  noseShape.lineTo(0.56, 0);
  noseShape.lineTo(0.38, 1.05);
  noseShape.lineTo(-0.38, 1.05);
  noseShape.closePath();
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  noseGeo.rotateX(Math.PI / 2 + 0.14);
  const noseMesh = new THREE.Mesh(noseGeo, paintMat);
  noseMesh.position.set(0, 0.58, -1.62);
  noseMesh.castShadow = true;
  bodyGroup.add(noseMesh);

  const plateTex = createNumberPlateTexture(numberText, `#${accentColor.getHexString()}`, maxAniso);
  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.46),
    new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35 })
  );
  plateMesh.rotation.x = -Math.PI / 2 + 0.24;
  plateMesh.position.set(0, 0.65, -1.16);
  bodyGroup.add(plateMesh);

  // Dual LED front bumper lights
  [-0.58, 0.58].forEach((x) => {
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.08, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    hl.position.set(x, 0.34, -1.86);
    bodyGroup.add(hl);
  });

  // 4. Sculpted Aerodynamic Sidepods (Extruded bevels)
  const podShape = new THREE.Shape();
  podShape.moveTo(0, 0);
  podShape.lineTo(1.55, 0);
  podShape.lineTo(1.42, 0.34);
  podShape.lineTo(0.2, 0.3);
  podShape.closePath();
  const podGeo = new THREE.ExtrudeGeometry(podShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  podGeo.rotateY(Math.PI / 2);

  [-0.98, 0.66].forEach((x) => {
    const pod = new THREE.Mesh(podGeo, paintMat);
    pod.position.set(x, 0.24, 0.78);
    pod.castShadow = true;
    bodyGroup.add(pod);
  });
  // Side accent trim stripes
  [-1.01, 1.01].forEach((x) => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 1.32), accentMat);
    trim.position.set(x, 0.44, 0.04);
    bodyGroup.add(trim);
  });

  // 5. Rear Engine Block + Cooling Fins + Angled Exhaust Muffler + Rear Rain Light
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.48), steelMat);
  engineBlock.position.set(0.45, 0.56, 0.86);
  engineBlock.castShadow = true;
  bodyGroup.add(engineBlock);

  const cylinderHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.28, 12), chromeMat);
  cylinderHead.position.set(0.45, 0.85, 0.84);
  bodyGroup.add(cylinderHead);

  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.65, 12), chromeMat);
  muffler.rotation.x = Math.PI / 2 - 0.16;
  muffler.rotation.z = -0.18;
  muffler.position.set(0.5, 0.66, 1.32);
  bodyGroup.add(muffler);

  const rainLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xff1e2d })
  );
  rainLight.position.set(0, 0.48, 1.44);
  bodyGroup.add(rainLight);

  // Boost flame cone
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 1.15, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
  );
  flame.rotation.x = Math.PI / 2;
  flame.position.set(0.54, 0.72, 2.02);
  bodyGroup.add(flame);

  // 6. Dual-Plane Carbon Rear Wing + Aluminum Endplates
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 0.42), carbonMat);
  mainWing.position.set(0, 1.24, 1.32);
  mainWing.rotation.x = 0.14;
  mainWing.castShadow = true;
  bodyGroup.add(mainWing);

  const flapWing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.06, 0.2), accentMat);
  flapWing.position.set(0, 1.33, 1.44);
  flapWing.rotation.x = 0.28;
  bodyGroup.add(flapWing);

  [-0.94, 0.94].forEach((x) => {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.56), paintMat);
    endplate.position.set(x, 1.25, 1.34);
    bodyGroup.add(endplate);
  });
  [-0.46, 0.46].forEach((x) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.66, 0.14), steelMat);
    strut.position.set(x, 0.9, 1.28);
    bodyGroup.add(strut);
  });

  // 7. Bucket Seat, Steering Column & Animated Steering Wheel
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.16), carbonMat);
  seatBack.position.set(0, 0.72, 0.42);
  seatBack.rotation.x = -0.22;
  bodyGroup.add(seatBack);

  const steerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), steelMat);
  steerShaft.rotation.x = Math.PI / 3;
  steerShaft.position.set(0, 0.72, -0.78);
  bodyGroup.add(steerShaft);

  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 16), carbonMat);
  steeringWheel.position.set(0, 0.9, -0.54);
  steeringWheel.rotation.x = -Math.PI / 4;
  bodyGroup.add(steeringWheel);

  // 8. Racing Driver + Visored Helmet
  const suitMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0xbe123c : 0x1e293b,
    roughness: 0.62,
  });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.44), suitMat);
  torso.position.set(0, 0.88, 0.14);
  torso.rotation.x = 0.1;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Driver arms reaching steering wheel
  [-0.36, 0.36].forEach((x) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.56, 8), suitMat);
    arm.rotation.x = Math.PI / 2 - 0.18;
    arm.rotation.z = x > 0 ? 0.34 : -0.34;
    arm.position.set(x * 0.76, 0.96, -0.22);
    bodyGroup.add(arm);
  });

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 18, 14),
    new THREE.MeshPhysicalMaterial({
      color: accentColor,
      metalness: 0.35,
      roughness: 0.18,
      clearcoat: 1.0,
    })
  );
  helmet.position.set(0, 1.38, 0.1);
  helmet.castShadow = true;
  bodyGroup.add(helmet);

  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.345, 0.345, 0.16, 16, 1, false, Math.PI * 0.65, Math.PI * 0.7),
    new THREE.MeshPhysicalMaterial({
      color: 0x090d16,
      metalness: 0.95,
      roughness: 0.08,
      clearcoat: 1.0,
    })
  );
  visor.position.set(0, 1.38, 0.1);
  bodyGroup.add(visor);

  if (isFemale) {
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.12, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.45 })
    );
    ribbon.position.set(0, 1.32, 0.46);
    bodyGroup.add(ribbon);
  }

  // 9. Four Detailed Racing Slick Tires + Alloy Rims + Brake Calipers (Front Pivoting!)
  const frontWheels: THREE.Group[] = [];
  const spinWheels: THREE.Mesh[] = [];

  const wheelDefs: { x: number; y: number; z: number; r: number; w: number; front: boolean }[] = [
    { x: -1.04, y: 0.36, z: -1.08, r: 0.36, w: 0.34, front: true },
    { x: 1.04, y: 0.36, z: -1.08, r: 0.36, w: 0.34, front: true },
    { x: -1.12, y: 0.42, z: 1.04, r: 0.42, w: 0.5, front: false },
    { x: 1.12, y: 0.42, z: 1.04, r: 0.42, w: 0.5, front: false },
  ];

  wheelDefs.forEach((wd) => {
    const pivot = new THREE.Group();
    pivot.position.set(wd.x, wd.y, wd.z);

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wd.r, wd.r, wd.w, 20), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wd.r * 0.62, wd.r * 0.62, wd.w + 0.02, 14),
      chromeMat
    );
    tire.add(rim);

    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(wd.r * 0.24, wd.r * 0.24, wd.w + 0.05, 8),
      accentMat
    );
    tire.add(hubCap);

    // Brake caliper stays fixed inside wheel hub
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.14), brakeCaliperMat);
    caliper.position.set(wd.x > 0 ? -wd.w * 0.35 : wd.w * 0.35, 0.05, 0.08);
    pivot.add(caliper);

    pivot.add(tire);
    group.add(pivot);
    spinWheels.push(tire);
    if (wd.front) {
      frontWheels.push(pivot);
    }
  });

  return {
    group,
    bodyGroup,
    frontWheels,
    spinWheels,
    steeringWheel,
    flame,
    textures: [plateTex],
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
  const pausedRef = useRef(false);
  pausedRef.current = paused;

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
    onBack();
  }, [onBack]);

  const handleRestart = useCallback(() => {
    setPaused(false);
    setRunSeed((s) => s + 1);
  }, []);

  useGamepadNav({
    active: hud.finished && !paused,
    containerRef: endModalRef,
    onBack: handleBack,
    onStart: handleRestart,
  });

  useEffect(() => {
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

    const spec = LEVELS[levelIdx];

    // Software WebGL detection per renderer capability (freed immediately)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.margin = '0 auto';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(spec.skyColor);
    scene.fog = new THREE.FogExp2(spec.fogColor, spec.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const aspect0 = width / height;
    const initFov = aspect0 < 0.78 ? 82 : aspect0 < 1 ? 74 : 64;
    const camera = new THREE.PerspectiveCamera(initFov, aspect0, 0.25, 520);

    // 3-Point Stadium Lighting Rig
    const hemi = new THREE.HemisphereLight(spec.hemiSky, spec.hemiGround, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(spec.sunColor, spec.sunIntensity);
    sun.position.set(75, 115, 55);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      const shadowRes = 'ontouchstart' in window || width < 1180 ? 1024 : 2048;
      sun.shadow.mapSize.set(shadowRes, shadowRes);
      sun.shadow.camera.left = -155;
      sun.shadow.camera.right = 155;
      sun.shadow.camera.top = 155;
      sun.shadow.camera.bottom = -155;
      sun.shadow.camera.far = 320;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.02;
    }
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-80, 50, -90);
    scene.add(rimLight);

    // Ground Turf extending smoothly into horizon fog
    const turfTex = createTurfTexture(spec.groundColorA, spec.groundColorB, maxAniso);
    const groundMat = new THREE.MeshStandardMaterial({
      map: turfTex,
      roughness: 0.94,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Build closed Catmull-Rom karting circuit
    const pts = spec.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.48);
    const SAMPLE_N = 280;
    const splinePoints: THREE.Vector3[] = [];
    const splineTangents: THREE.Vector3[] = [];
    for (let i = 0; i < SAMPLE_N; i++) {
      const u = i / SAMPLE_N;
      splinePoints.push(curve.getPointAt(u));
      splineTangents.push(curve.getTangentAt(u).normalize());
    }

    const halfRoad = spec.roadWidth / 2;

    // 1. Gravel & Runoff Safety Apron (y = 0.02)
    const gravelTex = createGravelTexture(maxAniso);
    const apronMat = new THREE.MeshStandardMaterial({
      map: gravelTex,
      roughness: 0.96,
      metalness: 0.02,
    });
    const apronMesh = new THREE.Mesh(
      buildClosedRibbonGeometry(curve, 320, -halfRoad - 3.6, halfRoad + 3.6, 0.02, 0.02),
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
      bumpScale: 0.03,
      roughness: 0.84,
      metalness: 0.06,
    });
    const roadMesh = new THREE.Mesh(
      buildClosedRibbonGeometry(curve, 320, -halfRoad, halfRoad, 0.045, 0.045),
      roadMat
    );
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // 3. 3D Sloped Apex Curbs (Left & Right shoulders, y = 0.05..0.11)
    const curbTex = createCurbTexture(spec.curbColorA, spec.curbColorB, maxAniso);
    const curbMat = new THREE.MeshStandardMaterial({
      map: curbTex,
      roughness: 0.68,
      metalness: 0.06,
    });
    const leftCurbMesh = new THREE.Mesh(
      buildClosedRibbonGeometry(curve, 320, -halfRoad - 1.15, -halfRoad + 0.12, 0.11, 0.052),
      curbMat
    );
    leftCurbMesh.receiveShadow = true;
    const rightCurbMesh = new THREE.Mesh(
      buildClosedRibbonGeometry(curve, 320, halfRoad - 0.12, halfRoad + 1.15, 0.052, 0.11),
      curbMat
    );
    rightCurbMesh.receiveShadow = true;
    scene.add(leftCurbMesh, rightCurbMesh);

    // 4. Continuous Trackside Armco / TecPro Barriers
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.62,
      roughness: 0.38,
      side: THREE.DoubleSide,
    });
    const barrierTrimMat = new THREE.MeshStandardMaterial({
      color: spec.barrierAccent,
      roughness: 0.45,
      metalness: 0.2,
      side: THREE.DoubleSide,
    });
    const outerBarrier = new THREE.Mesh(
      buildBarrierWallGeometry(curve, 300, halfRoad + 3.45, 0.78),
      barrierMat
    );
    const innerBarrier = new THREE.Mesh(
      buildBarrierWallGeometry(curve, 300, -halfRoad - 3.45, 0.78),
      barrierMat
    );
    const outerTopRail = new THREE.Mesh(
      buildBarrierWallGeometry(curve, 300, halfRoad + 3.42, 0.24),
      barrierTrimMat
    );
    outerTopRail.position.y = 0.68;
    const innerTopRail = new THREE.Mesh(
      buildBarrierWallGeometry(curve, 300, -halfRoad - 3.42, 0.24),
      barrierTrimMat
    );
    innerTopRail.position.y = 0.68;
    scene.add(outerBarrier, innerBarrier, outerTopRail, innerTopRail);

    // Instanced Steel Barrier Posts along both edges
    const postCount = 150;
    const postGeo = new THREE.BoxGeometry(0.14, 0.95, 0.14);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.3 });
    const postInst = new THREE.InstancedMesh(postGeo, postMat, postCount * 2);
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
      `KARTÓDROMO SÃO SILVESTRE · GP ${levelIdx + 1}`,
      '#0f172a',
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

    // Starting Grid Chalk Boxes
    const gridMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.68,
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

    // Overhead Starting Bridge & 5 FIA Signal Lamps
    const gantry = new THREE.Group();
    gantry.position.set(startPt.x, 0, startPt.z);
    gantry.rotation.y = finishAngle;
    const gantrySteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.3 });
    [-halfRoad - 1.8, halfRoad + 1.8].forEach((gx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.8, 1.1), gantrySteelMat);
      col.position.set(gx, 3.4, 0);
      col.castShadow = true;
      gantry.add(col);
    });
    const bridgeBeam = new THREE.Mesh(
      new THREE.BoxGeometry(spec.roadWidth + 4.4, 1.45, 1.15),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45, metalness: 0.2 })
    );
    bridgeBeam.position.set(0, 6.1, 0);
    bridgeBeam.castShadow = true;
    gantry.add(bridgeBeam);

    const startLightMats: THREE.MeshBasicMaterial[] = [];
    for (let l = 0; l < 5; l++) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.24), gantrySteelMat);
      pod.position.set(-2.2 + l * 1.1, 5.15, -0.58);
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0x3f1215 });
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 14), bulbMat);
      bulb.rotation.x = Math.PI / 2;
      bulb.position.set(0, 0, -0.14);
      pod.add(bulb);
      gantry.add(pod);
      startLightMats.push(bulbMat);
    }
    scene.add(gantry);

    // 6. Trackside Grandstands, Pit Garages & Race Control Tower along Front Straight
    const pitComplex = new THREE.Group();
    pitComplex.position.set(startPt.x, 0, startPt.z);
    pitComplex.rotation.y = finishAngle;

    const standBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 });
    const crowdColors = [0xef4444, 0x3b82f6, 0xfacc15, 0xf8fafc, 0xa855f7];

    // Main Covered Grandstand (Left side of straight)
    const stand = new THREE.Group();
    stand.position.set(-halfRoad - 9.5, 0, -6);
    for (let step = 0; step < 5; step++) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 34), standBaseMat);
      tier.position.set(-step * 1.4, 0.4 + step * 0.75, 0);
      tier.castShadow = true;
      tier.receiveShadow = true;
      stand.add(tier);
      for (let sp = -14; sp <= 14; sp += 2.8) {
        const fan = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.65, 0.45),
          new THREE.MeshStandardMaterial({
            color: crowdColors[Math.abs(sp + step * 3) % crowdColors.length],
            roughness: 0.8,
          })
        );
        fan.position.set(-step * 1.4, 1.15 + step * 0.75, sp + (step % 2) * 0.6);
        stand.add(fan);
      }
    }
    const standRoof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.35, 35), roofMat);
    standRoof.position.set(-3.2, 6.4, 0);
    standRoof.rotation.z = 0.14;
    standRoof.castShadow = true;
    stand.add(standRoof);
    pitComplex.add(stand);

    // Pit Garages & Race Control Tower (Right side of straight)
    const pitBuilding = new THREE.Group();
    pitBuilding.position.set(halfRoad + 9.2, 0, -8);
    const pitWall = new THREE.Mesh(
      new THREE.BoxGeometry(7.4, 3.6, 30),
      new THREE.MeshStandardMaterial({ color: 0x1f2430, roughness: 0.7, metalness: 0.2 })
    );
    pitWall.position.set(0, 1.8, 0);
    pitWall.castShadow = true;
    pitBuilding.add(pitWall);

    for (let g = -11; g <= 11; g += 5.5) {
      const bay = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 2.5, 3.8),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
      );
      bay.position.set(-3.65, 1.35, g);
      pitBuilding.add(bay);
    }
    const controlTower = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 8.8, 6.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.3 })
    );
    controlTower.position.set(0.6, 4.4, -10);
    controlTower.castShadow = true;
    pitBuilding.add(controlTower);
    const glassDeck = new THREE.Mesh(
      new THREE.BoxGeometry(5.9, 1.6, 6.5),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.6, roughness: 0.1, clearcoat: 1 })
    );
    glassDeck.position.set(0.6, 7.6, -10);
    pitBuilding.add(glassDeck);
    pitComplex.add(pitBuilding);
    scene.add(pitComplex);

    // 7. Animated Boost Chevron Pads along the circuit
    const boostPads: { pos: THREE.Vector3; mesh: THREE.Mesh }[] = [];
    const boostMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (let b = 0; b < spec.boostCount; b++) {
      const u = ((b + 1) / (spec.boostCount + 1)) * 0.9;
      const bPt = curve.getPointAt(u);
      const bTan = curve.getTangentAt(u).normalize();
      _vRight.crossVectors(bTan, _vUp).normalize();
      const offset = b % 2 === 0 ? -spec.roadWidth * 0.2 : spec.roadWidth * 0.2;
      const pos = bPt.clone().addScaledVector(_vRight, offset);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.04, 4.0), boostMat);
      pad.position.set(pos.x, 0.068, pos.z);
      pad.rotation.y = Math.atan2(bTan.x, bTan.z);
      scene.add(pad);
      boostPads.push({ pos, mesh: pad });
    }

    // 8. Stadium Floodlight Poles & Tire Barrier Stacks (InstancedMesh)
    const lampCount = 16;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.78, roughness: 0.28 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: spec.nightLights ? 0xfef9c3 : 0xe2e8f0 });
    for (let i = 0; i < lampCount; i++) {
      const u = i / lampCount;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      _vRight.crossVectors(tan, _vUp).normalize();
      const side = i % 2 === 0 ? 1 : -1;
      const lp = pt.clone().addScaledVector(_vRight, side * (halfRoad + 4.8));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 8.2, 8), poleMat);
      pole.position.set(lp.x, 4.1, lp.z);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 0.85), bulbMat);
      arm.position.set(lp.x - _vRight.x * side * 0.6, 8.15, lp.z - _vRight.z * side * 0.6);
      arm.rotation.y = Math.atan2(tan.x, tan.z);
      scene.add(pole, arm);
    }

    // Painted Tire Barrier Stacks around bends
    const tireStackGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.9, 10);
    const tireStackMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
    const tireInst = new THREE.InstancedMesh(tireStackGeo, tireStackMat, 70);
    const tireColorA = new THREE.Color(spec.curbColorA);
    const tireColorB = new THREE.Color(0x18181b);
    for (let i = 0; i < 70; i++) {
      const u = (i / 70 + 0.04) % 1;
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

    // Surrounding Forest Trees via InstancedMesh (outside safe perimeter)
    const isNearTrack = (x: number, z: number, minDist: number) => {
      for (let i = 0; i < SAMPLE_N; i += 2) {
        const dx = splinePoints[i].x - x;
        const dz = splinePoints[i].z - z;
        if (dx * dx + dz * dz < minDist * minDist) return true;
      }
      return false;
    };

    const treeCoords: { x: number; z: number; s: number }[] = [];
    for (let k = 0; k < 220; k++) {
      const ang = (k / 220) * Math.PI * 2 + (k % 7) * 0.11;
      const rad = 28 + ((k * 43) % 195);
      const tx = Math.cos(ang) * rad * 1.25;
      const tz = Math.sin(ang) * rad * 1.25;
      if (isNearTrack(tx, tz, halfRoad + 14)) continue;
      treeCoords.push({ x: tx, z: tz, s: 0.85 + (k % 5) * 0.12 });
    }
    if (treeCoords.length > 0) {
      const trunkInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.35, 0.55, 3.0, 7),
        new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.92 }),
        treeCoords.length
      );
      const crownInst = new THREE.InstancedMesh(
        new THREE.ConeGeometry(2.6, 6.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x163826, roughness: 0.86 }),
        treeCoords.length
      );
      treeCoords.forEach((tc, i) => {
        _dummyObj.position.set(tc.x, 1.5 * tc.s, tc.z);
        _dummyObj.rotation.set(0, i * 0.7, 0);
        _dummyObj.scale.setScalar(tc.s);
        _dummyObj.updateMatrix();
        trunkInst.setMatrixAt(i, _dummyObj.matrix);

        _dummyObj.position.set(tc.x, 5.2 * tc.s, tc.z);
        _dummyObj.updateMatrix();
        crownInst.setMatrixAt(i, _dummyObj.matrix);
      });
      trunkInst.instanceMatrix.needsUpdate = true;
      crownInst.instanceMatrix.needsUpdate = true;
      trunkInst.computeBoundingSphere();
      crownInst.computeBoundingSphere();
      scene.add(trunkInst, crownInst);
    }

    // 9. Spawn Player + 3 AI Racing Karts
    const shadowTex = createContactShadowTexture();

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
      aiLaneOffset: number;
      aiSkill: number;
      boostTimer: number;
    }

    const racers: RacerState[] = [];
    const rightVec = new THREE.Vector3().crossVectors(startTan, _vUp).normalize();
    const initialHeading = Math.atan2(startTan.x, startTan.z);

    const configs = [
      { isPlayer: true, body: 0xdc2626, accent: 0xfef08a, num: '01', female: gender === 'female', lane: -2.4, back: -4.4, skill: 1.0 },
      { isPlayer: false, body: 0x2563eb, accent: 0xe0f2fe, num: '04', female: false, lane: 2.4, back: -4.4, skill: 0.95 },
      { isPlayer: false, body: 0x059669, accent: 0xd1fae5, num: '07', female: true, lane: -2.4, back: -9.2, skill: 1.01 },
      { isPlayer: false, body: 0x9333ea, accent: 0xf3e8ff, num: '12', female: false, lane: 2.4, back: -9.2, skill: 1.06 },
    ];

    configs.forEach((cfg) => {
      const built = buildKartMesh(cfg.body, cfg.accent, cfg.num, cfg.female, shadowTex, maxAniso);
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

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Keyboard & Resize listeners
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        setPaused((p) => !p);
        return;
      }
      keys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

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
          if (r.isPlayer) {
            soundEngine.stopKartAudio();
            const rank = racers.filter((o) => o !== r && o.finished).length + 1;
            soundEngine.playMinigameVictory();
            if (rank === 1) {
              onRecordWin(levelIdx, Math.round(raceTime));
            }
          }
        } else if (r.isPlayer) {
          soundEngine.playKartLap();
        }
      }
      r.totalProgress = (r.lap - 1) + u;
    };

    const drawMinimap = () => {
      const mc = minimapCanvasRef.current;
      if (!mc) return;
      const ctx = mc.getContext('2d');
      if (!ctx) return;
      const W = mc.width;
      const H = mc.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(10, 10, 15, 0.78)';
      ctx.fillRect(0, 0, W, H);

      const scale = 0.36;
      const cx = W / 2;
      const cy = H / 2;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      splinePoints.forEach((p, i) => {
        const sx = cx + p.x * scale;
        const sy = cy + p.z * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.stroke();

      racers.forEach((r) => {
        ctx.fillStyle = r.isPlayer ? '#ef4444' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(cx + r.pos.x * scale, cy + r.pos.z * scale, r.isPlayer ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const gpTracker = new GamepadButtonTracker();
    let disposed = false;
    let frameId = 0;
    let countdownSec = 3;
    let countdownTimer = 0;
    let raceElapsed = 0;
    let nitroCharge = 100;
    let lastHudUpdate = 0;
    let bumpCooldown = 0;
    let camShake = 0;
    const clock = new THREE.Clock();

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
          setLevelIdx((i) => (i + 1) % LEVELS.length);
          setRunSeed((s) => s + 1);
          return;
        }
      }

      if (pausedRef.current) return;

      // Update 5 FIA starting lights during countdown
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

      // Gamepad input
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

          const maxSpd = r.boostTimer > 0 ? 68 : 50;
          if (isAccel) {
            r.speed += (r.boostTimer > 0 ? 52 : 33) * dt;
          } else if (isBrake) {
            r.speed -= 44 * dt;
          } else {
            r.speed *= Math.pow(0.48, dt);
          }
          r.speed = THREE.MathUtils.clamp(r.speed, -15, maxSpd);

          const turnFactor = Math.min(1, Math.abs(r.speed) / 13) * (r.speed >= 0 ? 1 : -1);
          r.heading += targetSteer * 2.2 * turnFactor * dt;

          const speedRatio = Math.abs(r.speed) / 50;
          const drift = Math.abs(targetSteer) > 0.35 && r.speed > 26 ? Math.abs(targetSteer) * speedRatio : 0;
          soundEngine.updateKartAudio(speedRatio, isAccel, r.boostTimer > 0, drift);
        } else {
          // AI or finished autopilot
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

        // Advance kart position
        r.pos.x += Math.sin(r.heading) * r.speed * dt;
        r.pos.z += Math.cos(r.heading) * r.speed * dt;

        // Track boundary & curb rumble check
        const nearPt = splinePoints[r.splineIdx];
        const nearTan = splineTangents[r.splineIdx];
        _vRight.crossVectors(nearTan, _vUp).normalize();
        _vRel.copy(r.pos).sub(nearPt);
        const lat = _vRel.dot(_vRight);

        // On painted apex curbs
        const onCurb = Math.abs(lat) > halfRoad * 0.84 && Math.abs(lat) < halfRoad + 1.2;
        if (r.isPlayer && onCurb && Math.abs(r.speed) > 12) {
          soundEngine.playKartCurbRumble();
          camShake = Math.max(camShake, 0.055);
        }

        // Guardrail containment (smooth deflection with runoff margin)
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

        // Boost pad pickup
        boostPads.forEach((bp) => {
          if (r.pos.distanceToSquared(bp.pos) < 11) {
            if (r.boostTimer <= 0.1 && r.isPlayer) soundEngine.playKartBoost();
            r.boostTimer = 1.1;
          }
        });

        updateRacerProgress(r, raceElapsed);

        // Smooth wheel steering, suspension chassis roll/pitch, and wheel spin
        r.steerVisual = THREE.MathUtils.damp(r.steerVisual, targetSteer * 0.42, 12, dt);
        const targetRoll = targetSteer * Math.min(1, Math.abs(r.speed) / 40) * 0.065;
        const targetPitch = (isBrake ? 0.04 : isAccel ? -0.025 : 0);
        r.rollVisual = THREE.MathUtils.damp(r.rollVisual, targetRoll, 9, dt);
        r.pitchVisual = THREE.MathUtils.damp(r.pitchVisual, targetPitch, 8, dt);

        r.build.group.position.copy(r.pos);
        r.build.group.rotation.y = r.heading + Math.PI;
        r.build.bodyGroup.rotation.z = r.rollVisual;
        r.build.bodyGroup.rotation.x = r.pitchVisual;
        r.build.steeringWheel.rotation.y = r.steerVisual * 1.8;

        r.build.frontWheels.forEach((pivot) => {
          pivot.rotation.y = r.steerVisual;
        });
        r.build.spinWheels.forEach((w) => {
          w.rotation.x -= r.speed * dt * 1.15;
        });
        (r.build.flame.material as THREE.MeshBasicMaterial).opacity = r.boostTimer > 0 ? 0.88 : 0;
      });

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

      // Dynamic chase camera with speed-reactive FOV & exponential damping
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

      const desiredFov = 63 + Math.min(10, (Math.abs(player.speed) / 55) * 8) + (player.boostTimer > 0 ? 4 : 0);
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 6, dt);
        camera.updateProjectionMatrix();
      }

      // Update React HUD every ~90ms
      const now = performance.now();
      if (now - lastHudUpdate > 90 || player.finished) {
        lastHudUpdate = now;
        drawMinimap();
        const sorted = [...racers].sort((a, b) => b.totalProgress - a.totalProgress);
        const rank = sorted.indexOf(player) + 1;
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
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.008, clock.getDelta()));
      stepSimulation(dt);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      soundEngine.stopKartAudio();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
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
      turfTex.dispose();
      gravelTex.dispose();
      asphalt.map.dispose();
      asphalt.roughnessMap.dispose();
      asphalt.bumpMap.dispose();
      curbTex.dispose();
      finishTex.dispose();
      bannerTex.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [gender, levelIdx, onRecordWin, runSeed]);

  const setTouch = (key: keyof typeof touchStateRef.current, val: boolean) => {
    touchStateRef.current[key] = val;
  };

  const isDualWindowSplit = ds.active && !ds.externalDisplayActive;
  const isHorizSplit = isDualWindowSplit && ds.orientation === 'horizontal';

  return (
    <div
      className={`relative w-full h-[100dvh] bg-[#07070b] overflow-hidden select-none flex ${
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
            ? `${isHorizSplit ? 'h-full' : 'w-full'} shrink-0 flex flex-col overflow-hidden relative bg-[#07070b]`
            : 'w-full flex-1 min-h-0 flex flex-col overflow-hidden relative'
        }
      >
        {/* Top Bar */}
        <div
          className={`relative z-20 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] bg-[#0c0a10] border-b border-[#2e2632] shrink-0 ${
            isDualWindowSplit ? 'py-1.5 pt-[max(0.25rem,env(safe-area-inset-top))]' : 'py-2 pt-[max(0.5rem,env(safe-area-inset-top))]'
          }`}
        >
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => {
                soundEngine.playUiClick();
                handleBack();
              }}
              className="min-h-[34px] px-2.5 sm:px-3 py-1 bg-[#17131d] hover:bg-[#231d2b] border border-[#3a303f] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.backHub}
            </button>
            <span
              className={`font-display text-sm sm:text-base text-[#f5f0ea] ${
                isDualWindowSplit ? 'inline truncate max-w-[160px]' : 'hidden md:inline'
              }`}
            >
              {t.cards.kart3d.title}
            </span>
          </div>

          {/* 4 Level Selector Tabs (Top bar on single-screen; moves to Bottom screen on DS) */}
          {!ds.active && (
            <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto max-w-full">
              {LEVELS.map((lvl, idx) => (
                <button
                  key={lvl.id}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setLevelIdx(idx);
                    setPaused(false);
                    setRunSeed((s) => s + 1);
                  }}
                  className={`min-h-[34px] px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs border cursor-pointer whitespace-nowrap transition-colors ${
                    levelIdx === idx
                      ? 'bg-red-900 border-red-500 text-white font-semibold'
                      : 'bg-[#141118] border-[#2d2531] text-zinc-400 hover:text-white'
                  }`}
                >
                  {t.kart.levels[idx]}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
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

          {/* Single-screen HUD & Minimap (moved to Bottom Screen on DS) */}
          {!ds.active && (
            <>
              <div className="pointer-events-none absolute top-2 left-[max(0.5rem,env(safe-area-inset-left))] sm:top-3 sm:left-3 z-10 flex flex-wrap gap-1.5 sm:gap-2 max-w-[calc(100%-96px)] sm:max-w-[68%]">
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

          {/* Countdown Overlay */}
          {hud.countdown > 0 && !paused && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-10">
              <div className="text-xs uppercase tracking-widest text-amber-300 mb-1">
                {t.kart.raceStart}
              </div>
              <div className="font-display text-6xl sm:text-7xl text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
                {hud.countdown}
              </div>
            </div>
          )}

          {/* Single-screen On-Screen Pedals / Steering */}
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
                <h2 className="font-display text-2xl text-white">{t.kart.finishedTitle}</h2>
                <p className="text-sm text-zinc-300">
                  {hud.won ? t.kart.victoryMsg : t.kart.loseMsg}
                </p>
                <div className="text-xs font-mono-tabular text-zinc-400">
                  {t.kart.position}: #{hud.position} · {t.kart.time}: {hud.elapsed}s
                </div>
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
                    {levelIdx < LEVELS.length - 1 && (
                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          setLevelIdx((i) => Math.min(LEVELS.length - 1, i + 1));
                          handleRestart();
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
            {/* 4 Track Selector Tabs */}
            <div className="flex items-center justify-center gap-1.5 overflow-x-auto shrink-0">
              {LEVELS.map((lvl, idx) => (
                <button
                  key={lvl.id}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setLevelIdx(idx);
                    setPaused(false);
                    setRunSeed((s) => s + 1);
                  }}
                  className={`min-h-[30px] px-2.5 py-1 text-[11px] border cursor-pointer whitespace-nowrap transition-colors ${
                    levelIdx === idx
                      ? 'bg-red-900 border-red-500 text-white font-semibold'
                      : 'bg-[#141118] border-[#2d2531] text-zinc-400 hover:text-white'
                  }`}
                >
                  {t.kart.levels[idx]}
                </button>
              ))}
            </div>

            {/* Middle Telemetry & Live Track Minimap */}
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

            {/* Bottom Screen: Finish Actions or Tactile Arcade Pedals / Steering */}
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
                {levelIdx < LEVELS.length - 1 && (
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setLevelIdx((i) => Math.min(LEVELS.length - 1, i + 1));
                      handleRestart();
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
