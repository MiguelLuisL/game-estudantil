import React, { useEffect, useRef, useState } from 'react';
import { Pause } from 'lucide-react';
import * as THREE from 'three';
import { soundEngine } from '../audio/soundEngine';
import { ROOMS, TILE_SIZE } from '../game/worldData';
import { TranslationDict } from '../i18n/translations';
import { GameSettings, RoomId } from '../types/game';

interface FirstPerson3DViewProps {
  simRef: React.RefObject<any>;
  roomId: RoomId;
  settings: GameSettings;
  t: TranslationDict;
  hp: number;
  sanity: number;
  stalkerDistance: number;
  stalkerVisible: boolean;
  onClose: () => void;
  onPause: () => void;
  onAction: () => void;
  isBlocked: (roomId: RoomId, x: number, y: number, radius?: number) => boolean;
}

export const FirstPerson3DView: React.FC<FirstPerson3DViewProps> = ({
  simRef,
  roomId,
  settings,
  t,
  hp,
  sanity,
  stalkerDistance,
  stalkerVisible,
  onClose,
  onPause,
  onAction,
  isBlocked,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);
  const [flashlightOn, setFlashlightOn] = useState<boolean>(true);
  const [hiding, setHiding] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [touchDevice, setTouchDevice] = useState(false);
  const hidingRef = useRef(false);
  const touchKeysRef = useRef<Record<string, boolean>>({});
  const flashlightRef = useRef<THREE.SpotLight | null>(null);

  useEffect(() => {
    setTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Software WebGL detection
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const room = ROOMS[roomId] || ROOMS['atrium'];
    const roomW = room.width * TILE_SIZE;
    const roomH = room.height * TILE_SIZE;

    // 2. Scene, Camera, Renderer setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030206);
    scene.fog = new THREE.FogExp2(0x030206, 0.022);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(72, width / height, 0.04, 90);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 3. Creepy Atmosphere Lighting
    const ambientLight = new THREE.AmbientLight(0x0a0812, 0.16);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x151c24, 0x040305, 0.22);
    scene.add(hemiLight);
    // World data uses 48-pixel tiles; scale them to plausible real-world meters for believable lighting.
    const world = new THREE.Group();
    world.scale.setScalar(0.02);
    scene.add(world);

    // Focused, high-candela torch beam: 1 map tile corresponds to just under one metre.
    const flashlight = new THREE.SpotLight(0xffedc7, 1400, 14, Math.PI / 5.5, 0.82, 1.8);
    flashlight.castShadow = !isSoftwareGl;
    flashlightRef.current = flashlight;
    if (flashlight.shadow) {
      flashlight.shadow.mapSize.width = 1024;
      flashlight.shadow.mapSize.height = 1024;
      flashlight.shadow.bias = -0.001;
    }
    camera.add(flashlight);
    flashlight.position.set(0.35, -0.25, 0);
    flashlight.target.position.set(0.35, -0.25, -12);
    camera.add(flashlight.target);
    scene.add(camera);

    // 4. Player Glove & Flashlight Mesh in Hand
    const gloveGroup = new THREE.Group();
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.9,
      metalness: 0.05,
    });
    const handGeo = new THREE.BoxGeometry(0.32, 0.32, 0.75);
    const handMesh = new THREE.Mesh(handGeo, gloveMat);
    handMesh.position.set(0.42, -0.42, -0.8);
    handMesh.rotation.set(0.12, -0.18, 0.28);
    gloveGroup.add(handMesh);

    const torchMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.85,
    });
    const torchGeo = new THREE.CylinderGeometry(0.07, 0.08, 0.45, 16);
    const torchMesh = new THREE.Mesh(torchGeo, torchMat);
    torchMesh.rotation.x = Math.PI / 2;
    torchMesh.position.set(0.42, -0.35, -0.9);
    gloveGroup.add(torchMesh);
    camera.add(gloveGroup);

    // 5. Room Geometry
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 256;
    floorCanvas.height = 256;
    const fCtx = floorCanvas.getContext('2d')!;
    const floorPalette: Record<string, [string, string]> = {
      marble: ['#383936', '#626158'],
      wood: ['#33251d', '#493329'],
      stone: ['#343a37', '#4b504a'],
      tile: ['#41473e', '#6c6a59'],
      checker: ['#343a35', '#747263'],
      carpet_dots: ['#27272b', '#333138'],
      gym_court: ['#343f35', '#484c3e'],
    };
    const [floorA, floorB] = floorPalette[room.floorStyle] ?? floorPalette.stone;
    fCtx.fillStyle = '#111411';
    fCtx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const x = col * 128 + 3;
        const y = row * 128 + 3;
        const checker = room.floorStyle === 'tile' || room.floorStyle === 'checker' || room.floorStyle === 'gym_court';
        fCtx.fillStyle = checker ? ((row + col) % 2 ? floorA : floorB) : (row % 2 ? floorB : floorA);
        fCtx.fillRect(x, y, 122, 122);
        if (room.floorStyle === 'wood') {
          fCtx.strokeStyle = 'rgba(12,8,6,0.55)';
          fCtx.lineWidth = 2;
          for (let plank = 1; plank < 5; plank++) {
            const yy = y + plank * 24;
            fCtx.beginPath(); fCtx.moveTo(x, yy); fCtx.lineTo(x + 122, yy); fCtx.stroke();
            fCtx.beginPath(); fCtx.moveTo(x + (plank % 2) * 40, yy - 24); fCtx.lineTo(x + (plank % 2) * 40, yy); fCtx.stroke();
          }
        } else {
          fCtx.strokeStyle = 'rgba(5,8,7,0.62)';
          fCtx.lineWidth = 3;
          fCtx.strokeRect(x, y, 122, 122);
          fCtx.strokeStyle = 'rgba(210,210,190,0.12)';
          fCtx.lineWidth = 1;
          fCtx.strokeRect(x + 4, y + 4, 114, 114);
        }
      }
    }
    // Scuffed grout, small chips and dirt keep the repeating floor from looking synthetic.
    for (let speck = 0; speck < 220; speck++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      fCtx.fillStyle = `rgba(5,6,5,${Math.random() * 0.18})`;
      fCtx.fillRect(x, y, 1 + Math.random() * 6, 1 + Math.random() * 2);
    }
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(room.width / 2, room.height / 2);
    floorTex.colorSpace = THREE.SRGBColorSpace;

    const floorGeo = new THREE.PlaneGeometry(roomW, roomH);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(roomW / 2, 0, roomH / 2);
    floor.receiveShadow = true;
    world.add(floor);

    const wallHeight = 160;
    const ceilingCanvas = document.createElement('canvas');
    ceilingCanvas.width = 256;
    ceilingCanvas.height = 256;
    const ceilingCtx = ceilingCanvas.getContext('2d')!;
    ceilingCtx.fillStyle = '#080b0a';
    ceilingCtx.fillRect(0, 0, 256, 256);
    ceilingCtx.strokeStyle = 'rgba(115,127,118,0.28)';
    ceilingCtx.lineWidth = 3;
    for (let tile = 0; tile <= 4; tile++) {
      const pos = tile * 64;
      ceilingCtx.beginPath(); ceilingCtx.moveTo(pos, 0); ceilingCtx.lineTo(pos, 256); ceilingCtx.stroke();
      ceilingCtx.beginPath(); ceilingCtx.moveTo(0, pos); ceilingCtx.lineTo(256, pos); ceilingCtx.stroke();
    }
    const ceilingTex = new THREE.CanvasTexture(ceilingCanvas);
    ceilingTex.wrapS = THREE.RepeatWrapping;
    ceilingTex.wrapT = THREE.RepeatWrapping;
    ceilingTex.repeat.set(room.width / 4, room.height / 4);
    const ceilingMat = new THREE.MeshStandardMaterial({ map: ceilingTex, color: 0x777b79, roughness: 0.95 });
    const ceiling = new THREE.Mesh(floorGeo, ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(roomW / 2, wallHeight, roomH / 2);
    world.add(ceiling);

    const wallCanvas = document.createElement('canvas');
    wallCanvas.width = 256;
    wallCanvas.height = 256;
    const wallCtx = wallCanvas.getContext('2d')!;
    const wallGradient = wallCtx.createLinearGradient(0, 0, 0, 256);
    wallGradient.addColorStop(0, '#323a35');
    wallGradient.addColorStop(0.55, '#303832');
    wallGradient.addColorStop(0.56, '#202824');
    wallGradient.addColorStop(1, '#19211e');
    wallCtx.fillStyle = wallGradient;
    wallCtx.fillRect(0, 0, 256, 256);
    for (let stain = 0; stain < 90; stain++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const radius = 2 + Math.random() * 22;
      wallCtx.fillStyle = `rgba(${stain % 3 === 0 ? '8,16,12' : '105,108,90'},${0.025 + Math.random() * 0.08})`;
      wallCtx.beginPath(); wallCtx.ellipse(x, y, radius, radius * (0.4 + Math.random()), Math.random(), 0, Math.PI * 2); wallCtx.fill();
    }
    wallCtx.strokeStyle = 'rgba(5,10,8,0.58)';
    wallCtx.lineWidth = 3;
    wallCtx.beginPath(); wallCtx.moveTo(0, 144); wallCtx.lineTo(256, 144); wallCtx.stroke();
    for (let tile = 0; tile <= 8; tile++) {
      const x = tile * 32;
      wallCtx.beginPath(); wallCtx.moveTo(x, 145); wallCtx.lineTo(x, 256); wallCtx.stroke();
    }
    wallCtx.strokeStyle = 'rgba(163,165,143,0.15)';
    wallCtx.lineWidth = 1;
    for (let tile = 0; tile <= 4; tile++) {
      const y = 145 + tile * 27;
      wallCtx.beginPath(); wallCtx.moveTo(0, y); wallCtx.lineTo(256, y); wallCtx.stroke();
    }
    const wallTex = new THREE.CanvasTexture(wallCanvas);
    wallTex.wrapS = THREE.RepeatWrapping;
    wallTex.wrapT = THREE.RepeatWrapping;
    const makeWallMaterial = (repeat: number) => {
      const texture = wallTex.clone();
      texture.repeat.set(repeat, 1);
      texture.needsUpdate = true;
      texture.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: texture, color: 0x858b7e, roughness: 0.96, side: THREE.DoubleSide });
    };
    const wallHeightMaterial = makeWallMaterial(room.width / 4);
    const sideWallMaterial = makeWallMaterial(room.height / 4);

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, wallHeight), wallHeightMaterial);
    northWall.position.set(roomW / 2, wallHeight / 2, 0);
    world.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, wallHeight), wallHeightMaterial);
    southWall.position.set(roomW / 2, wallHeight / 2, roomH);
    southWall.rotation.y = Math.PI;
    world.add(southWall);

    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(roomH, wallHeight), sideWallMaterial);
    westWall.position.set(0, wallHeight / 2, roomH / 2);
    westWall.rotation.y = Math.PI / 2;
    world.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(roomH, wallHeight), sideWallMaterial);
    eastWall.position.set(roomW, wallHeight / 2, roomH / 2);
    eastWall.rotation.y = -Math.PI / 2;
    world.add(eastWall);

    // Reuse each room's authored lamps for ambient pools of sickly school light.
    const roomLights: { light: THREE.PointLight; intensity: number; flicker: boolean; phase: number }[] = [];
    room.lights.forEach((roomLight, index) => {
      const rgb = roomLight.color.match(/[\d.]+/g)?.map(Number) ?? [155, 168, 150, 0.2];
      const lightColor = new THREE.Color(`rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`);
      const alpha = rgb[3] ?? 0.2;
      const intensity = 150 + alpha * 650;
      const point = new THREE.PointLight(lightColor, intensity, roomLight.radius * 2.1 * 0.02, 1.8);
      point.position.set(roomLight.x * TILE_SIZE, wallHeight - 12, roomLight.y * TILE_SIZE);
      point.castShadow = false;
      world.add(point);
      const fixture = new THREE.Mesh(
        new THREE.BoxGeometry(34, 3, 12),
        new THREE.MeshStandardMaterial({ color: 0x9b9d8c, emissive: lightColor, emissiveIntensity: 0.28, roughness: 0.5 })
      );
      fixture.position.copy(point.position).y = wallHeight - 3;
      world.add(fixture);
      roomLights.push({ light: point, intensity, flicker: Boolean(roomLight.flicker), phase: index * 1.73 });
    });

    // 6. Props
    room.props.forEach((prop) => {
      const px = (prop.x + prop.w * 0.5) * TILE_SIZE;
      const pz = (prop.y + prop.h * 0.5) * TILE_SIZE;
      const pw = prop.w * TILE_SIZE * 0.85;
      const pd = prop.h * TILE_SIZE * 0.85;
      const tallProps = ['medicine_cabinet', 'vending_machine', 'refrigerator', 'chalkboard', 'fuse_box', 'fire_cabinet', 'server_rack', 'copier_machine', 'boiler', 'water_fountain'];
      const ph = prop.type.includes('shelf') || prop.type.includes('locker') || prop.type.includes('clock') || tallProps.includes(prop.type) ? 120 : 50;

      const isWallArt = ['school_photo_wall', 'portrait', 'portrait_secret', 'easel_painting', 'easel_secret', 'past_mirror', 'chalkboard', 'scratched_blackboard', 'bulletin_board', 'wall_poster', 'blood_code_wall', 'blood_handprints_wall', 'wall_clock', 'window_moon', 'window_blinds', 'sunlit_window', 'escape_window'].includes(prop.type);
      const pMat = new THREE.MeshStandardMaterial({
        color: prop.type.includes('blood') ? 0x550a0a : prop.type.includes('desk') ? 0x382417 : 0x1a1a1e,
        roughness: 0.7,
      });
      const pMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), pMat);
      pMesh.position.set(px, ph / 2, pz);
      pMesh.castShadow = true;
      pMesh.receiveShadow = true;
      pMesh.visible = !isWallArt;
      world.add(pMesh);

      if (isWallArt) {
        const nearestWall = Math.min(px, roomW - px, pz, roomH - pz);
        const wallSide = nearestWall === pz ? 'north' : nearestWall === roomH - pz ? 'south' : nearestWall === px ? 'west' : 'east';
        const wallLength = wallSide === 'north' || wallSide === 'south' ? pw : pd;
        const photoCount = prop.type === 'school_photo_wall' ? 3 : 1;
        const isBoard = ['chalkboard', 'scratched_blackboard', 'bulletin_board', 'wall_poster', 'blood_code_wall', 'blood_handprints_wall'].includes(prop.type);
        const isWindow = ['window_moon', 'window_blinds', 'sunlit_window', 'escape_window'].includes(prop.type);
        const artW = isBoard
          ? Math.max(40, Math.min(240, wallLength * 0.92))
          : photoCount === 1
            ? Math.max(34, Math.min(76, wallLength * 0.9))
            : Math.max(27, Math.min(48, wallLength / photoCount * 0.76));
        const artH = isBoard
          ? Math.max(48, Math.min(110, (prop.h > 1.3 ? prop.h * TILE_SIZE * 0.78 : 74)))
          : photoCount === 1 ? artW * 1.25 : 62;
        const artBack = new THREE.MeshStandardMaterial({ color: 0x5d4935, roughness: 0.85 });

        for (let portrait = 0; portrait < photoCount; portrait++) {
          const artCanvas = document.createElement('canvas');
          artCanvas.width = isBoard ? 256 : 128;
          artCanvas.height = 160;
          const art = artCanvas.getContext('2d');
          if (art) {
            if (isBoard) art.scale(2, 1);
            const backgrounds = ['#68645c', '#565e5a', '#55575e'];
            const gradient = art.createLinearGradient(0, 0, 128, 160);
            gradient.addColorStop(0, prop.type === 'school_photo_wall' ? backgrounds[portrait] : '#17151a');
            gradient.addColorStop(1, portrait === 2 ? '#21171a' : '#343638');
            art.fillStyle = gradient;
            art.fillRect(0, 0, 128, 160);
            if (prop.type === 'school_photo_wall') {
              const students = 4;
              for (let student = 0; student < students; student++) {
                const sx = 22 + student * 25;
                const missing = portrait === 2 && student === 2;
                const headY = 48 + (student % 2) * 5;
                art.fillStyle = missing ? '#0c0a0d' : '#a89c86';
                art.beginPath(); art.ellipse(sx, headY, 8, 10, 0, 0, Math.PI * 2); art.fill();
                art.fillStyle = missing ? '#100c10' : ['#333d3d', '#59443e', '#34414b', '#49433a'][(student + portrait) % 4];
                art.beginPath(); art.moveTo(sx - 13, 140); art.lineTo(sx - 10, headY + 12); art.lineTo(sx + 10, headY + 12); art.lineTo(sx + 14, 140); art.fill();
                if (missing && Math.sin(performance.now() / 500) > 0.1) {
                  art.fillStyle = '#cf1828'; art.fillRect(sx - 5, headY - 1, 3, 2); art.fillRect(sx + 3, headY - 1, 3, 2);
                }
              }
              if (portrait === 2) {
                art.strokeStyle = 'rgba(12,8,10,0.9)'; art.lineWidth = 3;
                art.beginPath(); art.moveTo(40, 12); art.lineTo(68, 73); art.lineTo(56, 151); art.stroke();
              }
            } else if (isBoard) {
              if (prop.type === 'chalkboard' || prop.type === 'scratched_blackboard') {
                art.fillStyle = '#1c2b26'; art.fillRect(0, 0, 128, 160);
                art.strokeStyle = 'rgba(205,212,188,0.68)'; art.lineWidth = 2;
                for (let line = 0; line < 7; line++) {
                  const yy = 27 + line * 17;
                  art.beginPath(); art.moveTo(14, yy); art.lineTo(76 + (line % 3) * 13, yy - (line % 2) * 3); art.stroke();
                  if (line % 2 === 0) { art.beginPath(); art.arc(103, yy, 7, 0, Math.PI * 1.6); art.stroke(); }
                }
                if (prop.type === 'scratched_blackboard') {
                  art.strokeStyle = 'rgba(110,12,22,0.85)'; art.lineWidth = 4;
                  art.beginPath(); art.moveTo(23, 30); art.lineTo(108, 130); art.moveTo(96, 23); art.lineTo(42, 142); art.stroke();
                }
              } else if (prop.type === 'bulletin_board') {
                art.fillStyle = '#604432'; art.fillRect(0, 0, 128, 160);
                for (let note = 0; note < 6; note++) {
                  const nx = 12 + (note % 3) * 38;
                  const ny = 17 + Math.floor(note / 3) * 60;
                  art.fillStyle = ['#c2b79d', '#a9b0a6', '#9c8e7e'][note % 3];
                  art.fillRect(nx, ny, 29, 46);
                  art.fillStyle = '#282522';
                  for (let rule = 0; rule < 4; rule++) art.fillRect(nx + 4, ny + 12 + rule * 7, 20 - (rule % 2) * 5, 1);
                  art.fillStyle = '#8b1c2a'; art.beginPath(); art.arc(nx + 14, ny + 4, 3, 0, Math.PI * 2); art.fill();
                }
              } else if (prop.type === 'blood_handprints_wall') {
                art.fillStyle = '#282a27'; art.fillRect(0, 0, 128, 160);
                art.fillStyle = 'rgba(86,9,18,0.9)';
                for (const handX of [36, 88]) {
                  art.beginPath(); art.ellipse(handX, 91, 16, 23, -0.2, 0, Math.PI * 2); art.fill();
                  for (let finger = 0; finger < 4; finger++) art.fillRect(handX - 13 + finger * 8, 45 + (finger % 2) * 4, 5, 39);
                  art.fillRect(handX - 31, 75, 12, 29);
                }
              } else {
                art.fillStyle = '#c6bca2'; art.fillRect(0, 0, 128, 160);
                art.fillStyle = '#312b29'; art.beginPath(); art.ellipse(64, 55, 24, 31, 0, 0, Math.PI * 2); art.fill();
                art.fillStyle = '#292726'; art.fillRect(38, 90, 52, 56);
                art.fillStyle = '#6f1b25'; art.fillRect(44, 111, 40, 4);
                art.fillStyle = '#282421';
                for (let textLine = 0; textLine < 5; textLine++) art.fillRect(19, 132 + textLine * 4, 90 - textLine * 7, 1);
              }
            } else if (isWindow) {
              const glass = art.createLinearGradient(0, 0, 128, 160);
              glass.addColorStop(0, '#152738'); glass.addColorStop(0.55, '#253e4b'); glass.addColorStop(1, '#596b63');
              art.fillStyle = glass; art.fillRect(0, 0, 128, 160);
              art.fillStyle = 'rgba(6,12,20,0.42)'; art.fillRect(10, 12, 108, 136);
              art.strokeStyle = '#a18a63'; art.lineWidth = 7; art.strokeRect(8, 10, 112, 140);
              art.strokeStyle = 'rgba(178,190,181,0.62)'; art.lineWidth = 4;
              art.beginPath(); art.moveTo(64, 12); art.lineTo(64, 148); art.moveTo(10, 80); art.lineTo(118, 80); art.stroke();
              if (prop.type === 'window_moon') {
                art.fillStyle = '#d4d1b4'; art.beginPath(); art.arc(88, 43, 17, 0, Math.PI * 2); art.fill();
                art.fillStyle = '#172631'; art.beginPath(); art.arc(96, 38, 16, 0, Math.PI * 2); art.fill();
              }
              if (prop.type === 'window_blinds') {
                art.fillStyle = 'rgba(170,175,157,0.5)';
                for (let blind = 0; blind < 8; blind++) art.fillRect(12, 23 + blind * 15, 104, 5);
              }
            } else if (prop.type === 'wall_clock') {
              art.fillStyle = '#231c18'; art.fillRect(0, 0, 128, 160);
              art.fillStyle = '#c1b69b'; art.beginPath(); art.arc(64, 78, 46, 0, Math.PI * 2); art.fill();
              art.strokeStyle = '#33271c'; art.lineWidth = 3; art.beginPath(); art.arc(64, 78, 40, 0, Math.PI * 2); art.stroke();
              for (let mark = 0; mark < 12; mark++) {
                const angle = mark * Math.PI / 6;
                art.beginPath(); art.moveTo(64 + Math.sin(angle) * 31, 78 - Math.cos(angle) * 31); art.lineTo(64 + Math.sin(angle) * 36, 78 - Math.cos(angle) * 36); art.stroke();
              }
              art.lineWidth = 4; art.beginPath(); art.moveTo(64, 78); art.lineTo(64, 51); art.moveTo(64, 78); art.lineTo(83, 89); art.stroke();
            } else {
              art.fillStyle = '#09090c';
              art.beginPath(); art.ellipse(64, 57, 28, 36, 0, 0, Math.PI * 2); art.fill();
              art.fillStyle = '#100e12';
              art.beginPath(); art.moveTo(22, 156); art.quadraticCurveTo(25, 94, 64, 92); art.quadraticCurveTo(104, 96, 108, 156); art.fill();
              art.fillStyle = '#a7192a';
              art.fillRect(48, 54, 9, 3); art.fillRect(72, 54, 9, 3);
            }
            for (let grain = 0; grain < 180; grain++) {
              art.fillStyle = `rgba(235,225,205,${Math.random() * 0.09})`;
              art.fillRect(Math.random() * 128, Math.random() * 160, 1, 1);
            }
            art.strokeStyle = '#9a7d56'; art.lineWidth = 6; art.strokeRect(5, 5, 118, 150);
          }
          const texture = new THREE.CanvasTexture(artCanvas);
          texture.colorSpace = THREE.SRGBColorSpace;
          const frame = new THREE.Mesh(new THREE.BoxGeometry(artW + 8, artH + 8, 4), artBack);
          const image = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.92 }));
          const spacing = wallLength / photoCount;
          const offset = (portrait - (photoCount - 1) / 2) * spacing;
          const alongX = wallSide === 'north' || wallSide === 'south';
          if (wallSide === 'north') {
            frame.position.set(px + offset, 105, 4); image.position.set(px + offset, 105, 6.5);
          } else if (wallSide === 'south') {
            frame.position.set(px + offset, 105, roomH - 4); image.position.set(px + offset, 105, roomH - 6.5); frame.rotation.y = Math.PI; image.rotation.y = Math.PI;
          } else if (wallSide === 'west') {
            frame.position.set(4, 105, pz + offset); image.position.set(6.5, 105, pz + offset); frame.rotation.y = Math.PI / 2; image.rotation.y = Math.PI / 2;
          } else {
            frame.position.set(roomW - 4, 105, pz + offset); image.position.set(roomW - 6.5, 105, pz + offset); frame.rotation.y = -Math.PI / 2; image.rotation.y = -Math.PI / 2;
          }
          if (!alongX && photoCount > 1) {
            frame.position.x = wallSide === 'west' ? 4 : roomW - 4;
          }
          world.add(frame, image);
        }
      }

      if (prop.type.includes('locker')) {
        const lockerFront = new THREE.Group();
        const lockerWidth = Math.max(24, Math.min(74, (Math.min(px, roomW - px) < Math.min(pz, roomH - pz) ? pd : pw) * 0.88));
        const front = new THREE.Mesh(
          new THREE.BoxGeometry(lockerWidth, ph * 0.9, 2),
          new THREE.MeshStandardMaterial({ color: 0x34363c, roughness: 0.78, metalness: 0.35 })
        );
        front.position.y = ph / 2;
        lockerFront.add(front);
        const ventMaterial = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.9 });
        for (let vent = 0; vent < 3; vent++) {
          const slit = new THREE.Mesh(new THREE.BoxGeometry(lockerWidth * 0.42, 2, 3), ventMaterial);
          slit.position.set(0, ph * 0.72 - vent * 6, 2);
          lockerFront.add(slit);
        }
        const handle = new THREE.Mesh(
          new THREE.BoxGeometry(3, 13, 4),
          new THREE.MeshStandardMaterial({ color: 0x8b775d, metalness: 0.7, roughness: 0.35 })
        );
        handle.position.set(lockerWidth * 0.31, ph * 0.48, 3);
        lockerFront.add(handle);
        const northDistance = pz;
        const southDistance = roomH - pz;
        const westDistance = px;
        const eastDistance = roomW - px;
        const minDistance = Math.min(northDistance, southDistance, westDistance, eastDistance);
        if (minDistance === northDistance) {
          lockerFront.position.set(px, 0, pz + pd / 2 + 1.5);
        } else if (minDistance === southDistance) {
          lockerFront.position.set(px, 0, pz - pd / 2 - 1.5);
          lockerFront.rotation.y = Math.PI;
        } else if (minDistance === westDistance) {
          lockerFront.position.set(px + pw / 2 + 1.5, 0, pz);
          lockerFront.rotation.y = Math.PI / 2;
        } else {
          lockerFront.position.set(px - pw / 2 - 1.5, 0, pz);
          lockerFront.rotation.y = -Math.PI / 2;
        }
        world.add(lockerFront);
      }

      if (prop.type === 'bloodstain') {
        pMesh.visible = false;
        const stainCanvas = document.createElement('canvas');
        stainCanvas.width = 64;
        stainCanvas.height = 64;
        const stainCtx = stainCanvas.getContext('2d');
        if (stainCtx) {
          stainCtx.fillStyle = 'rgba(45,5,9,0.72)';
          stainCtx.beginPath(); stainCtx.ellipse(32, 32, 26, 19, 0.25, 0, Math.PI * 2); stainCtx.fill();
          for (let drop = 0; drop < 12; drop++) {
            stainCtx.fillStyle = `rgba(75,8,14,${0.35 + Math.random() * 0.45})`;
            stainCtx.beginPath(); stainCtx.ellipse(8 + Math.random() * 48, 8 + Math.random() * 48, 2 + Math.random() * 5, 1 + Math.random() * 4, Math.random(), 0, Math.PI * 2); stainCtx.fill();
          }
        }
        const stainTexture = new THREE.CanvasTexture(stainCanvas);
        const stain = new THREE.Mesh(
          new THREE.CircleGeometry(Math.max(pw, pd) * 0.62, 24),
          new THREE.MeshBasicMaterial({ map: stainTexture, transparent: true, opacity: 0.82, depthWrite: false })
        );
        stain.rotation.x = -Math.PI / 2;
        stain.position.set(px, 0.3, pz);
        world.add(stain);
      }

      const addBox = (width: number, height: number, depth: number, x: number, y: number, z: number, color: number, roughness = 0.85) => {
        const part = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(2, width), Math.max(2, height), Math.max(2, depth)),
          new THREE.MeshStandardMaterial({ color, roughness })
        );
        part.position.set(x, y, z);
        part.castShadow = true;
        part.receiveShadow = true;
        world.add(part);
        return part;
      };

      if (prop.type === 'bed' || prop.type === 'bunk_bed') {
        pMesh.visible = false;
        const frameColor = 0x34383a;
        const mattressColor = prop.type === 'bed' ? 0x77776d : 0x555b58;
        for (const xSign of [-1, 1]) {
          for (const zSign of [-1, 1]) {
            addBox(4, 23, 4, px + xSign * pw * 0.39, 12, pz + zSign * pd * 0.39, frameColor);
          }
        }
        addBox(pw * 0.96, 5, pd * 0.9, px, 22, pz, frameColor);
        const levels = prop.type === 'bunk_bed' ? [36, 92] : [34];
        levels.forEach((level, index) => {
          addBox(pw * 0.88, 14, pd * 0.78, px, level, pz, mattressColor);
          addBox(pw * 0.32, 8, pd * 0.24, px - pw * 0.24, level + 10, pz - pd * 0.24, 0xb9b8aa);
          addBox(pw * 0.92, 3, 3, px, level + 14, pz - pd * 0.43, 0x4b4d48);
          if (prop.type === 'bunk_bed' && index === 0) {
            addBox(3, 48, 3, px + pw * 0.48, level + 31, pz - pd * 0.3, frameColor);
            addBox(pw * 0.93, 4, pd * 0.9, px, 71, pz, frameColor);
          }
        });
      }

      if (['desk', 'director_desk', 'reception_desk', 'computer_desk', 'lab_table', 'cafeteria_table', 'kitchen_counter', 'serving_counter', 'coffee_table'].includes(prop.type)) {
        pMesh.visible = false;
        const tabletop = prop.type.includes('reception') || prop.type.includes('counter') ? 0x35271f : 0x493628;
        addBox(pw, 10, pd, px, 37, pz, tabletop);
        for (const xSign of [-1, 1]) {
          for (const zSign of [-1, 1]) {
            addBox(4, 34, 4, px + xSign * pw * 0.4, 17, pz + zSign * pd * 0.38, 0x272421);
          }
        }
        if (prop.type === 'computer_desk') {
          addBox(pw * 0.38, 22, 3, px, 58, pz - pd * 0.2, 0x111719);
          addBox(pw * 0.32, 2, 2, px, 47, pz + pd * 0.18, 0x777e78);
        }
      }

      if (prop.type.includes('bookshelf')) {
        const shelfColor = 0x31261e;
        for (let level = 0; level < 4; level++) {
          const y = 22 + level * 25;
          addBox(pw * 0.94, 4, pd * 0.9, px, y, pz, shelfColor);
          let bookX = px - pw * 0.4;
          const rowBooks = 4;
          for (let book = 0; book < rowBooks; book++) {
            const bookW = pw * 0.15;
            const colors = [0x5c342c, 0x465044, 0x5b5040, 0x343c49];
            const spine = addBox(bookW, 16 + ((book + level) % 3) * 3, pd * 0.45, bookX + bookW / 2, y + 10, pz + pd * 0.12, colors[(book + level) % colors.length]);
            spine.rotation.z = book % 2 ? 0.04 : -0.03;
            bookX += bookW + pw * 0.035;
          }
        }
      }

      if (prop.type === 'chair' || prop.type === 'locker_bench') {
        pMesh.visible = false;
        const seat = prop.type === 'chair' ? 0x45372b : 0x34383a;
        addBox(pw * 0.88, 6, pd * 0.78, px, 26, pz, seat);
        for (const xSign of [-1, 1]) {
          for (const zSign of [-1, 1]) addBox(3, 24, 3, px + xSign * pw * 0.36, 12, pz + zSign * pd * 0.3, 0x292725);
        }
        if (prop.type === 'chair') addBox(pw * 0.82, 27, 5, px, 42, pz - pd * 0.34, seat);
      }

      if (prop.type === 'vending_machine') {
        pMesh.visible = false;
        addBox(pw * 0.86, ph * 0.72, 5, px, ph * 0.52, pz + pd * 0.5, 0x16242b);
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 3; col++) {
            addBox(pw * 0.16, 7, 2, px - pw * 0.25 + col * pw * 0.25, ph * 0.78 - row * 13, pz + pd * 0.56, [0x85715a, 0x314b50, 0x70504b][(row + col) % 3]);
          }
        }
        addBox(pw * 0.14, 6, 2, px + pw * 0.28, ph * 0.31, pz + pd * 0.56, 0xb6b5a0);
      }
    });

    // 7. Doors
    room.doors.forEach((door) => {
      const dx = (door.x + door.w * 0.5) * TILE_SIZE;
      const dz = (door.y + door.h * 0.5) * TILE_SIZE;
      const doorMat = new THREE.MeshStandardMaterial({ color: 0x1f1109, roughness: 0.8 });
      const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(door.w * TILE_SIZE * 0.9, 130, 12), doorMat);
      doorMesh.position.set(dx, 65, dz);
      world.add(doorMesh);
    });

    // A pale silhouette and dim red eyes make the existing stalker visible in first person.
    const stalkerGroup = new THREE.Group();
    const stalkerMaterial = new THREE.MeshStandardMaterial({ color: 0x151116, roughness: 1, emissive: 0x160006 });
    const stalkerBody = new THREE.Mesh(new THREE.CapsuleGeometry(20, 52, 4, 8), stalkerMaterial);
    stalkerBody.position.y = 48;
    stalkerGroup.add(stalkerBody);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xff1a33 });
    const eyeGeometry = new THREE.SphereGeometry(3.5, 8, 8);
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-7, 62, -17);
    rightEye.position.set(7, 62, -17);
    stalkerGroup.add(leftEye, rightEye);
    stalkerGroup.visible = false;
    world.add(stalkerGroup);

    // 8. Player Controls
    const sim = simRef.current;
    let pX = sim && Number.isFinite(sim.playerX) ? sim.playerX : roomW / 2;
    let pZ = sim && Number.isFinite(sim.playerY) ? sim.playerY : roomH / 2;
    let pYaw = sim && Number.isFinite(sim.playerAngle) ? -sim.playerAngle - Math.PI / 2 : 0;
    let pPitch = 0;
    const collides = (x: number, z: number) => isBlocked(roomId, x, z, 15);

    camera.position.set(pX * 0.02, 1.6, pZ * 0.02);

    const keysPressed: Record<string, boolean> = {};
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysPressed[e.code] = true;
      if (e.code === 'KeyF' && !e.repeat) {
        setFlashlightOn((prev) => {
          const next = !prev;
          flashlight.intensity = next ? 1400 : 0;
          soundEngine.playUiClick();
          return next;
        });
      }
      if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
        e.preventDefault();
        onAction();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.code] = false;
    };
    const handleWindowBlur = () => {
      Object.keys(keysPressed).forEach((code) => { keysPressed[code] = false; });
      Object.keys(touchKeysRef.current).forEach((code) => { touchKeysRef.current[code] = false; });
    };

    let isMouseDown = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const handleMouseDown = (e: MouseEvent) => {
      isMouseDown = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    };

    const handleMouseUp = () => {
      isMouseDown = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      let movementX = e.movementX;
      let movementY = e.movementY;
      if (document.pointerLockElement !== renderer.domElement && isMouseDown) {
        movementX = e.clientX - lastMouseX;
        movementY = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
      }
      if (document.pointerLockElement === renderer.domElement || isMouseDown) {
        pYaw -= movementX * 0.003;
        pPitch -= movementY * 0.003;
        pPitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, pPitch));
      }
    };

    const handleClick = () => {
      if (document.pointerLockElement !== renderer.domElement && !('ontouchstart' in window)) {
        renderer.domElement.requestPointerLock();
      }
    };
    const handlePointerLockChange = () => {
      renderer.domElement.style.cursor = document.pointerLockElement === renderer.domElement ? 'none' : 'crosshair';
    };
    const handleTouchLook = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      const previous = (handleTouchLook as any).previous as { x: number; y: number } | undefined;
      if (previous) {
        pYaw -= (touch.clientX - previous.x) * 0.006;
        pPitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, pPitch - (touch.clientY - previous.y) * 0.006));
      }
      (handleTouchLook as any).previous = { x: touch.clientX, y: touch.clientY };
    };
    const clearTouchLook = () => { (handleTouchLook as any).previous = undefined; };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    renderer.domElement.addEventListener('click', handleClick);
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.addEventListener('touchstart', handleTouchLook, { passive: true });
    renderer.domElement.addEventListener('touchmove', handleTouchLook, { passive: true });
    renderer.domElement.addEventListener('touchend', clearTouchLook);
    document.addEventListener('pointerlockchange', handlePointerLockChange);

    const clock = new THREE.Clock();
    let animationFrameId = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const dt = Math.min(0.1, clock.getDelta());
      const flickerTime = performance.now() / 1000;
      roomLights.forEach(({ light, intensity, flicker, phase }) => {
        if (flicker) {
          const wobble = 0.88 + Math.sin(flickerTime * 13 + phase) * 0.08;
          light.intensity = intensity * wobble;
        }
      });
      const activeSim = simRef.current;
      if (activeSim?.roomId !== roomId) {
        renderer.render(scene, camera);
        return;
      }

      const moveSpeed = 160 * dt;
      let dx = 0;
      let dz = 0;
      if (keysPressed['KeyW'] || keysPressed['ArrowUp'] || touchKeysRef.current['KeyW']) {
        dz -= Math.cos(pYaw) * moveSpeed;
        dx -= Math.sin(pYaw) * moveSpeed;
      }
      if (keysPressed['KeyS'] || keysPressed['ArrowDown'] || touchKeysRef.current['KeyS']) {
        dz += Math.cos(pYaw) * moveSpeed;
        dx += Math.sin(pYaw) * moveSpeed;
      }
      if (keysPressed['KeyA'] || keysPressed['ArrowLeft'] || touchKeysRef.current['KeyA']) {
        dx -= Math.cos(pYaw) * moveSpeed;
        dz += Math.sin(pYaw) * moveSpeed;
      }
      if (keysPressed['KeyD'] || keysPressed['ArrowRight'] || touchKeysRef.current['KeyD']) {
        dx += Math.cos(pYaw) * moveSpeed;
        dz -= Math.sin(pYaw) * moveSpeed;
      }

      const nowHiding = Boolean(activeSim?.isHiding);
      if (nowHiding !== hidingRef.current) {
        hidingRef.current = nowHiding;
        setHiding(nowHiding);
      }
      const previousX = pX;
      const previousZ = pZ;
      const nextX = pX + dx;
      const nextZ = pZ + dz;
      const minX = TILE_SIZE + 16;
      const maxX = (room.width - 1) * TILE_SIZE - 16;
      const minZ = TILE_SIZE + 16;
      const maxZ = (room.height - 1) * TILE_SIZE - 16;
      if (!nowHiding) {
        if (nextX >= minX && nextX <= maxX && !collides(nextX, pZ)) pX = nextX;
        if (nextZ >= minZ && nextZ <= maxZ && !collides(pX, nextZ)) pZ = nextZ;
      }

      if (simRef.current) {
        simRef.current.playerX = pX;
        simRef.current.playerY = pZ;
        simRef.current.playerAngle = -pYaw - Math.PI / 2;
        const movedX = pX - previousX;
        const movedZ = pZ - previousZ;
        simRef.current.playerMoving = !nowHiding && Math.hypot(movedX, movedZ) > 0.25;
        simRef.current.stalkerPlayerVx = dt > 0 ? movedX / dt : 0;
        simRef.current.stalkerPlayerVy = dt > 0 ? movedZ / dt : 0;
        if (simRef.current.playerMoving) soundEngine.playFootstep(false);
      }

      const cameraBob = activeSim?.playerMoving && !nowHiding ? Math.sin(clock.elapsedTime * 11) * 0.025 : 0;
      camera.position.set(pX * 0.02, 1.6 + cameraBob, pZ * 0.02);
      camera.rotation.set(0, 0, 0);
      camera.rotation.y = pYaw;
      camera.rotation.x = pPitch;
      if (stalkerVisible && activeSim && activeSim.stalkerRoom === roomId) {
        stalkerGroup.visible = !activeSim.isHiding;
        stalkerGroup.position.set(activeSim.stalkerX * 0.02, 0, activeSim.stalkerY * 0.02);
        stalkerGroup.lookAt(pX * 0.02, 1.1, pZ * 0.02);
      } else {
        stalkerGroup.visible = false;
      }

      const matchedProp = room.props.find((p) => {
        const px = (p.x + p.w * 0.5) * TILE_SIZE;
        const pz = (p.y + p.h * 0.5) * TILE_SIZE;
        return Boolean(p.interactId) && Math.hypot(pX - px, pZ - pz) < 85;
      });
      const matchedDoor = room.doors.find((d) => {
        const dx = (d.x + d.w * 0.5) * TILE_SIZE;
        const dz = (d.y + d.h * 0.5) * TILE_SIZE;
        return (!d.secretFlag || activeSim?.unlockedFlags?.has(d.secretFlag)) && Math.hypot(pX - dx, pZ - dz) < 95;
      });

      if (matchedProp) {
        setNearbyPrompt(t.story?.inspect || 'Pressionar [E] para inspecionar');
      } else if (matchedDoor) {
        setNearbyPrompt(t.story?.door_enter || 'Pressionar [E] para entrar');
      } else {
        setNearbyPrompt(null);
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement) {
        renderer.domElement.removeEventListener('click', handleClick);
        renderer.domElement.removeEventListener('touchstart', handleTouchLook);
        renderer.domElement.removeEventListener('touchmove', handleTouchLook);
        renderer.domElement.removeEventListener('touchend', clearTouchLook);
        document.removeEventListener('pointerlockchange', handlePointerLockChange);
        if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((material) => {
          const map = (material as THREE.MeshStandardMaterial).map;
          if (map) map.dispose();
          material.dispose();
        });
      });
      renderer.dispose();
      flashlightRef.current = null;
    };
  }, [roomId, isBlocked, onAction, simRef]);

  if (webglError) {
    return (
      <div className="absolute inset-0 z-50 bg-[#050507] flex items-center justify-center p-6 text-center">
        <div className="max-w-md border border-rose-900/70 bg-black/90 p-6 text-zinc-200">
          <h2 className="text-lg font-bold text-rose-200">Modo 3D indisponível</h2>
          <p className="mt-2 text-sm text-zinc-400">Este dispositivo não conseguiu iniciar WebGL. O jogo e a tua posição foram mantidos; podes continuar em 2D.</p>
          <button type="button" onClick={onClose} className="mt-5 px-4 py-2 border border-zinc-600 bg-zinc-900 text-sm">Voltar ao jogo</button>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50 bg-black flex flex-col select-none">
      <div ref={containerRef} className="flex-1 w-full h-full relative cursor-crosshair">
        <div className="absolute top-3 left-3 right-3 z-20 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 pointer-events-none">
          <div className="flex min-w-0 w-[min(46vw,13rem)] flex-col gap-1.5">
            <div className="flex min-w-0 items-center gap-2 rounded-md border border-slate-700/80 bg-black/90 px-2.5 py-2 text-xs font-semibold text-slate-100 shadow-lg backdrop-blur sm:text-sm">
              <span className="h-2 w-2 shrink-0 rounded-full bg-red-600 animate-pulse" />
              <span className="min-w-0 flex-1 truncate" title={t.rooms[roomId]}>{t.rooms[roomId]}</span>
            </div>
            <div className="w-full rounded border border-slate-700/70 bg-black/90 px-2.5 py-2 font-mono-tabular text-[10px] text-slate-100 shadow-lg">
              <div className="flex items-center gap-2"><span className="w-7 shrink-0 text-red-300">HP</span><div className="h-1.5 flex-1 overflow-hidden rounded bg-zinc-900"><div className="h-full bg-red-600 transition-[width]" style={{ width: `${Math.min(100, Math.max(0, hp))}%` }} /></div><span className="w-6 text-right">{hp}</span></div>
              <div className="mt-1.5 flex items-center gap-2"><span className="w-7 shrink-0 text-sky-300">SAN</span><div className="h-1.5 flex-1 overflow-hidden rounded bg-zinc-900"><div className={`h-full transition-[width] ${sanity < 35 ? 'bg-red-500' : 'bg-sky-400'}`} style={{ width: `${Math.min(100, Math.max(0, sanity))}%` }} /></div><span className="w-6 text-right">{sanity}</span></div>
            </div>
            {!hiding && stalkerDistance < 330 && <div className="w-fit rounded border border-red-600 bg-red-950/95 px-2 py-1 text-[10px] text-red-200 animate-pulse">PERIGO · {Math.round(stalkerDistance)}px</div>}
          </div>
          <div className="flex shrink-0 gap-1 pointer-events-auto">
            <button
              type="button"
              aria-label={flashlightOn ? 'Desligar lanterna' : 'Ligar lanterna'}
              title={flashlightOn ? 'Desligar lanterna (F)' : 'Ligar lanterna (F)'}
              onClick={() => setFlashlightOn((prev) => {
                const next = !prev;
                if (flashlightRef.current) flashlightRef.current.intensity = next ? 1400 : 0;
                soundEngine.playUiClick();
                return next;
              })}
              className="h-10 w-10 rounded-md border border-amber-700/70 bg-amber-950/95 text-amber-100 shadow-lg hover:bg-amber-900 sm:w-auto sm:px-3 sm:text-xs"
            >
              <span aria-hidden="true" className="sm:hidden">☼</span>
              <span className="hidden sm:inline">{flashlightOn ? 'Lanterna' : 'Lanterna off'}</span>
            </button>
            <button
              type="button"
              aria-label="Pausar jogo"
              title="Pausar jogo"
              onClick={() => { onClose(); onPause(); }}
              className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-600 bg-slate-900/95 text-white shadow-lg hover:bg-slate-800"
            >
              <Pause className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Voltar ao modo 2D"
              title="Voltar ao modo 2D"
              onClick={onClose}
              className="h-10 w-10 rounded-md border border-slate-600 bg-slate-900/95 text-white shadow-lg hover:bg-slate-800 sm:w-auto sm:px-3 sm:text-xs"
            >
              <span aria-hidden="true" className="sm:hidden">↩</span>
              <span className="hidden sm:inline">Voltar ao 2D</span>
            </button>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{ background: 'radial-gradient(ellipse at center, transparent 18%, rgba(0,0,0,0.12) 42%, rgba(0,0,0,0.7) 100%)' }}
        />
        {!hiding && <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/75 shadow-[0_0_5px_2px_rgba(255,255,255,0.25)]" />}

        {hiding ? (
          <div className="absolute inset-0 z-[15] bg-black/90 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-rose-900 text-sm sm:text-base tracking-[0.35em]">CACIFO FECHADO</span>
            <span className="mt-3 text-zinc-400 text-xs sm:text-sm">Estás escondido. Pressiona E para sair — ouve os passos.</span>
          </div>
        ) : nearbyPrompt && (
          <div className="absolute bottom-24 left-1/2 z-20 transform -translate-x-1/2 bg-slate-900/95 border border-amber-500/70 px-6 py-2.5 rounded-xl text-amber-200 text-sm font-bold shadow-2xl backdrop-blur animate-pulse pointer-events-none">
            {nearbyPrompt}
          </div>
        )}

        <div className="absolute bottom-4 left-4 right-4 z-20 flex items-center justify-center pointer-events-none">
          <div className="bg-black/90 border border-slate-800 px-4 py-2 rounded-xl text-slate-400 text-xs shadow-xl backdrop-blur flex items-center gap-4">
            <span>Arraste para olhar</span>
            <span>WASD / Setas: mover</span>
            <span>F: lanterna</span>
            <span>E: interagir / esconder</span>
          </div>
        </div>

        <div className="absolute bottom-20 right-4 z-30 grid grid-cols-3 gap-1" style={{ display: touchDevice ? 'grid' : 'none' }}>
          {[
            { code: 'KeyW', label: '↑', col: 2, row: 1 },
            { code: 'KeyA', label: '←', col: 1, row: 2 },
            { code: 'KeyS', label: '↓', col: 2, row: 2 },
            { code: 'KeyD', label: '→', col: 3, row: 2 },
          ].map((key) => (
            <button
              key={key.code}
              type="button"
              aria-label={`Mover ${key.label}`}
              onPointerDown={(e) => { e.preventDefault(); touchKeysRef.current[key.code] = true; }}
              onPointerUp={() => { touchKeysRef.current[key.code] = false; }}
              onPointerCancel={() => { touchKeysRef.current[key.code] = false; }}
              onPointerLeave={() => { touchKeysRef.current[key.code] = false; }}
              style={{ gridColumn: key.col, gridRow: key.row, touchAction: 'none' }}
              className="w-12 h-12 rounded-lg bg-black/75 border border-slate-500/70 text-white text-xl active:bg-rose-950/90"
            >
              {key.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onAction}
            className="absolute -left-16 bottom-1 min-h-12 px-3 rounded-lg bg-rose-950/85 border border-rose-700/70 text-white text-xs font-bold"
          >
            INTERAGIR
          </button>
        </div>
      </div>
    </div>
  );
};
