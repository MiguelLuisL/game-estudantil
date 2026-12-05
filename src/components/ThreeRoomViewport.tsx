import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { ControlMode, Gender, RoomDefinition, RoomId } from '../types/game';
import { TranslationDict } from '../i18n/translations';
import { isTileInCutout } from '../game/pixelEnvironment';
import { ROOMS, TILE_SIZE } from '../game/worldData';
import {
  createCeilingTexture,
  createDecayedFloorPbrSet,
  createDecayedWallPbrSet,
  createFrostedGlassTexture,
  createVolumetricBeamTexture,
} from '../game/threeHorrorTextures';
import {
  addCorridorHorrorArchitecture,
  buildDustMotePoints,
  buildFirstPersonFlashlightRig,
  buildLockerPeekRig,
  buildRealisticActor3D,
  buildRealisticProp3D,
  buildWhiteDayDoor3D,
  DoorVisualMeta,
  resolveInteractItemId,
} from '../game/threeHorrorBuilder';
import { DoorOpen, EyeOff, KeyRound, Lock, Package, Sparkles } from 'lucide-react';

export interface ThreeViewportSimSnapshot {
  roomId: RoomId;
  playerX: number;
  playerY: number;
  playerAngle: number;
  cameraPitch: number;
  playerMoving: boolean;
  isHiding: boolean;
  hp: number;
  sanity: number;
  stalkerRoom: RoomId;
  stalkerX: number;
  stalkerY: number;
  stalkerChasing: boolean;
  stalkerDistance: number;
  stalkerStunTimer: number;
  illusionTimer: number;
  illusionStalkerX: number;
  illusionStalkerY: number;
  unlockedFlags: Set<string>;
  collectedIds: Set<string>;
  pistolBeam: { x1: number; y1: number; x2: number; y2: number; timer: number } | null;
  shakeTimer: number;
  shakeIntensity: number;
}

interface AimTargetHud {
  kind: 'door' | 'locked' | 'stairs' | 'secret' | 'locker' | 'item' | 'inspect';
  title: string;
  subtitle?: string;
  inRange: boolean;
}

interface ThreeRoomViewportProps {
  simRef: React.MutableRefObject<ThreeViewportSimSnapshot>;
  t: TranslationDict;
  gender: Gender;
  controlMode: ControlMode;
  uiBlocked: boolean;
  nearbyPrompt: string | null;
  stalkerVariant?: 'default' | 'blonde_ghost' | 'red_girl' | 'wl_janitor';
  activeCheats?: Set<string>;
  onAction?: () => void;
}

const HorrorAtmosphereShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uDanger: { value: 0 },
    uVignette: { value: 0.42 },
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
    uniform float uVignette;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 center = vUv - 0.5;
      float dist = length(center);

      // Subtle survival horror chromatic split when stalker danger is high
      float aberr = (0.0007 + uDanger * 0.0028) * dist;
      float r = texture2D(tDiffuse, vUv - center * aberr).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv + center * aberr).b;
      vec3 col = vec3(r, g, b);

      // Sickly cold-olive horror film tint on shadows
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, col * vec3(0.92, 1.02, 0.94), smoothstep(0.45, 0.02, lum) * 0.38);

      // Subtle animated 35mm film grain
      float grain = (hash12(vUv * 640.0 + fract(uTime) * 37.0) - 0.5) * (0.032 + uDanger * 0.025);
      col += grain;

      // Vignette + slight crimson danger pulse
      float vig = smoothstep(0.84, 0.24, dist);
      float vigStrength = mix(uVignette, 1.0, vig);
      col *= vigStrength;
      col.r += uDanger * pow(dist, 1.8) * 0.24;

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const ThreeRoomViewport: React.FC<ThreeRoomViewportProps> = ({
  simRef,
  t,
  gender,
  controlMode,
  uiBlocked,
  nearbyPrompt,
  stalkerVariant = 'default',
  onAction,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [aimTarget, setAimTarget] = useState<AimTargetHud | null>(null);

  const tRef = useRef(t);
  tRef.current = t;
  const genderRef = useRef(gender);
  genderRef.current = gender;
  const variantRef = useRef(stalkerVariant);
  variantRef.current = stalkerVariant;
  const controlModeRef = useRef(controlMode);
  controlModeRef.current = controlMode;
  const uiBlockedRef = useRef(uiBlocked);
  uiBlockedRef.current = uiBlocked;
  const nearbyPromptRef = useRef(nearbyPrompt);
  nearbyPromptRef.current = nearbyPrompt;
  const onActionRef = useRef(onAction);
  onActionRef.current = onAction;

  // Release pointer lock automatically when any menu/dialogue/modal opens
  useEffect(() => {
    if (uiBlocked && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore browser exit errors
      }
    }
  }, [uiBlocked]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL unavailable on this device. Switch to 2D mode in Options.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w0 = Math.max(320, container.clientWidth);
    const h0 = Math.max(180, container.clientHeight);
    renderer.setSize(w0, h0, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.28;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(66, w0 / h0, 0.08, 95);
    camera.rotation.order = 'YXZ';
    scene.add(camera);

    // Core survival horror lighting rig
    const hemi = new THREE.HemisphereLight(0x526b62, 0x0b0c0a, 0.34);
    scene.add(hemi);

    // Subtle close ambient bounce light so nearby hands/doorways aren't pitch black voids
    const bounceLight = new THREE.PointLight(0xd9c79e, 0.75, 4.2, 1.8);
    bounceLight.position.set(0.18, -0.08, -0.25);
    camera.add(bounceLight);

    // Main First-Person Tactical Flashlight SpotLight attached to camera
    const flashlight = new THREE.SpotLight(0xffe7ba, 26, 22, Math.PI / 4.8, 0.62, 1.35);
    flashlight.castShadow = !isSoftwareGl;
    flashlight.shadow.mapSize.set(1024, 1024);
    flashlight.shadow.camera.near = 0.15;
    flashlight.shadow.camera.far = 22;
    flashlight.shadow.bias = -0.0004;
    flashlight.shadow.normalBias = 0.02;
    flashlight.position.set(0.24, -0.2, -0.24);
    flashlight.target.position.set(0, -0.04, -6);
    camera.add(flashlight);
    camera.add(flashlight.target);

    // Foreground first-person hand + ribbed flashlight + volumetric beam cone
    const beamTex = createVolumetricBeamTexture();
    const fpFlashlight = buildFirstPersonFlashlightRig(beamTex);
    fpFlashlight.root.position.set(0.29, -0.24, -0.44);
    fpFlashlight.root.rotation.set(0.03, 0.06, 0.02);
    camera.add(fpFlashlight.root);

    // Locker louver peek overlay when hiding inside a locker
    const lockerPeekRig = buildLockerPeekRig();
    camera.add(lockerPeekRig);

    // Suspended dust motes inside the air
    const dustPoints = buildDustMotePoints(180);
    scene.add(dustPoints);

    // Dynamic Stalker Actor (realistic 1984 Male Janitor / Blonde Ghost / Red Girl)
    const stalkerActor = buildRealisticActor3D({
      role:
        variantRef.current === 'blonde_ghost'
          ? 'blonde_ghost'
          : variantRef.current === 'red_girl'
            ? 'red_girl'
            : variantRef.current === 'wl_janitor'
              ? 'wl_janitor'
              : 'janitor_ghost',
    });
    stalkerActor.group.visible = false;
    scene.add(stalkerActor.group);

    // Laser/pistol beam mesh in 3D space
    const pistolLineMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
    });
    const pistolBeamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1, 6),
      pistolLineMat
    );
    pistolBeamMesh.visible = false;
    scene.add(pistolBeamMesh);

    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const frostedTex = createFrostedGlassTexture(renderer);
    const disposables: Array<{ dispose: () => void }> = [];
    const flickerLights: Array<{ light: THREE.PointLight; base: number; seed: number }> = [];
    const itemGlints: THREE.Mesh[] = [];
    const doorMetas: DoorVisualMeta[] = [];
    const animatedActors: Array<{
      rig: ReturnType<typeof buildRealisticActor3D>;
      baseY: number;
      seed: number;
    }> = [];
    let builtRoomKey = '';

    const clearRoomGeometry = () => {
      while (roomGroup.children.length > 0) {
        roomGroup.remove(roomGroup.children[0]);
      }
      flickerLights.length = 0;
      itemGlints.length = 0;
      doorMetas.length = 0;
      animatedActors.length = 0;
      for (const d of disposables) {
        d.dispose();
      }
      disposables.length = 0;
    };

    const rebuildRoom = (room: RoomDefinition) => {
      clearRoomGeometry();
      const isMorningHome = room.id.startsWith('es5_home_');
      const isBasement =
        room.id === 'basement' ||
        room.id.includes('crypt') ||
        room.id.includes('boiler') ||
        room.id.includes('secret_');
      const bgHex = isMorningHome ? 0xdbeafe : 0x050706;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, isMorningHome ? 0.012 : isBasement ? 0.085 : 0.072);

      hemi.intensity = isMorningHome
        ? 1.45
        : Math.max(0.18, 0.56 - (room.ambientDarkness ?? 0.72) * 0.42);
      hemi.color.setHex(isMorningHome ? 0xfff8eb : 0x526b62);
      hemi.groundColor.setHex(isMorningHome ? 0x6b5a4b : 0x0b0d0b);

      const wallMode = isMorningHome
        ? 'morning_home'
        : isBasement
          ? 'basement'
          : 'horror_school';

      const floorSet = createDecayedFloorPbrSet(
        renderer,
        room.floorStyle,
        isMorningHome,
        Math.max(1, room.width / 2),
        Math.max(1, room.height / 2)
      );
      const wallSet = createDecayedWallPbrSet(renderer, wallMode, 1.5, 1);
      const ceilingTex = createCeilingTexture(
        renderer,
        isMorningHome,
        Math.max(1, room.width / 2),
        Math.max(1, room.height / 2)
      );
      disposables.push(
        floorSet.map,
        floorSet.bumpMap,
        floorSet.roughnessMap,
        wallSet.map,
        wallSet.bumpMap,
        wallSet.roughnessMap,
        ceilingTex
      );

      const floorMat = new THREE.MeshStandardMaterial({
        map: floorSet.map,
        bumpMap: floorSet.bumpMap,
        bumpScale: 0.025,
        roughnessMap: floorSet.roughnessMap,
        roughness: 0.88,
        metalness: 0.06,
      });
      const wallMat = new THREE.MeshStandardMaterial({
        map: wallSet.map,
        bumpMap: wallSet.bumpMap,
        bumpScale: 0.032,
        roughnessMap: wallSet.roughnessMap,
        roughness: 0.92,
        metalness: 0.04,
      });
      const ceilingMat = new THREE.MeshStandardMaterial({
        map: ceilingTex,
        roughness: 0.94,
        metalness: 0.04,
      });
      const pipeMat = new THREE.MeshStandardMaterial({
        color: isMorningHome ? 0x5a4635 : 0x262928,
        roughness: 0.56,
        metalness: 0.68,
      });
      const doorMat = new THREE.MeshStandardMaterial({
        color: isMorningHome ? 0x875d3b : 0x2a1d15,
        roughness: 0.72,
        metalness: 0.12,
      });
      const doorFrameMat = new THREE.MeshStandardMaterial({
        color: isMorningHome ? 0x523724 : 0x161918,
        roughness: 0.8,
        metalness: 0.15,
      });
      const paperMat = new THREE.MeshStandardMaterial({
        color: 0xc2baa6,
        roughness: 0.92,
      });
      const clothMat = new THREE.MeshStandardMaterial({
        color: 0x797f79,
        roughness: 0.96,
      });
      disposables.push(
        floorMat,
        wallMat,
        ceilingMat,
        pipeMat,
        doorMat,
        doorFrameMat,
        paperMat,
        clothMat
      );

      const WALL_HEIGHT = 2.85;

      // Walkable tiled floor honoring room cutoutBlocks
      const tileGeo = new THREE.PlaneGeometry(1, 1);
      disposables.push(tileGeo);
      const tileCoords: Array<[number, number]> = [];
      for (let ty = 1; ty < room.height - 1; ty++) {
        for (let tx = 1; tx < room.width - 1; tx++) {
          if (!isTileInCutout(room, tx, ty)) {
            tileCoords.push([tx, ty]);
          }
        }
      }
      const floorInst = new THREE.InstancedMesh(tileGeo, floorMat, Math.max(1, tileCoords.length));
      floorInst.receiveShadow = true;
      const mat4 = new THREE.Matrix4();
      const rotX = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
      tileCoords.forEach(([tx, ty], idx) => {
        mat4.makeTranslation(tx + 0.5, 0, ty + 0.5).multiply(rotX);
        floorInst.setMatrixAt(idx, mat4);
      });
      floorInst.computeBoundingSphere();
      roomGroup.add(floorInst);

      // Full 4-sided enclosed perimeter & interior cutout walls (true 360° 1st-person enclosure)
      const wallCoords: Array<[number, number]> = [];
      for (let ty = 0; ty < room.height; ty++) {
        for (let tx = 0; tx < room.width; tx++) {
          const isPerim = tx === 0 || tx === room.width - 1 || ty === 0 || ty === room.height - 1;
          if (isPerim || isTileInCutout(room, tx, ty)) {
            wallCoords.push([tx, ty]);
          }
        }
      }
      const wallGeo = new THREE.BoxGeometry(1, WALL_HEIGHT, 1);
      disposables.push(wallGeo);
      const wallInst = new THREE.InstancedMesh(wallGeo, wallMat, Math.max(1, wallCoords.length));
      wallInst.castShadow = !isSoftwareGl;
      wallInst.receiveShadow = true;
      wallCoords.forEach(([tx, ty], idx) => {
        mat4.makeTranslation(tx + 0.5, WALL_HEIGHT / 2, ty + 0.5);
        wallInst.setMatrixAt(idx, mat4);
      });
      wallInst.computeBoundingSphere();
      roomGroup.add(wallInst);

      // Architectural ceiling, beams, exposed pipes, fluorescent fixtures, and floor clutter
      addCorridorHorrorArchitecture({
        room,
        roomGroup,
        isMorningHome,
        isSoftwareGl,
        wallCeilingY: WALL_HEIGHT,
        ceilingMat,
        pipeMat,
        paperMat,
        clothMat,
        flickerLights,
        disposables,
      });

      // White Day frosted-glass doors, stairwell alcoves, secret portals & readable 3D destination plaques
      const tr = tRef.current;
      for (const door of room.doors) {
        if (door.secretFlag && !simRef.current.unlockedFlags.has(door.secretFlag)) {
          continue;
        }
        const isLocked = Boolean(door.lockedBy && !simRef.current.unlockedFlags.has(door.id));
        const roomTitle =
          door.id === 'es2_f2_to_f3_trap'
            ? tr.story?.es2_f3_stairs_label || tr.rooms[door.targetRoom]
            : tr.rooms[door.targetRoom] || door.labelKey;
        const lockedText = door.lockedBy
          ? tr.items[door.lockedBy]?.name || String(door.lockedBy)
          : '';
        const doorBuild = buildWhiteDayDoor3D({
          door,
          room,
          roomTitle,
          lockedText,
          stairsTag: 'STAIRS / EXIT',
          secretTag: tr.hudSecrets || 'SECRET',
          openTag: room.floor ? `PISO ${room.floor}` : 'DOOR',
          isLocked,
          isMorningHome,
          renderer,
          frostedTex,
          disposables,
        });
        if (doorBuild) {
          roomGroup.add(doorBuild.group);
          doorMetas.push(doorBuild.meta);
        }
      }

      // Sculpted realistic multi-part furniture, school props & visible physical 3D items
      for (const prop of room.props) {
        const mesh = buildRealisticProp3D(
          prop,
          room,
          simRef.current.unlockedFlags,
          simRef.current.collectedIds,
          itemGlints
        );
        if (mesh) {
          mesh.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              disposables.push(child.geometry);
              const mats = Array.isArray(child.material) ? child.material : [child.material];
              for (const m of mats) {
                disposables.push(m);
                if ('map' in m && m.map instanceof THREE.Texture) {
                  disposables.push(m.map);
                }
              }
            }
          });
          roomGroup.add(mesh);
        }
      }

      // Dynamic story NPCs with White Day Korean school uniforms
      const npcsToPlace: Array<{ x: number; y: number; shirt: number; hair: number; female: boolean }> = [];
      const flags = simRef.current.unlockedFlags;
      if (room.id === 'f3_lounge' && !flags.has('yumo_died')) {
        npcsToPlace.push({ x: 5, y: 8, shirt: 0x1e293b, hair: 0xe2e8f0, female: true });
      } else if (room.id === 'es5_f2_hall') {
        npcsToPlace.push({ x: 7.2, y: 6, shirt: 0x1e293b, hair: 0xe2e8f0, female: true });
      } else if (room.id === 'es5_home_downstairs') {
        npcsToPlace.push({ x: 9.5, y: 9.2, shirt: 0x881337, hair: 0x362019, female: true });
      } else if (room.id === 'wl_main_foyer' || room.id === 'wl_inner_sanctum') {
        npcsToPlace.push({
          x: room.id === 'wl_inner_sanctum' ? 11 : 9,
          y: room.id === 'wl_inner_sanctum' ? 8 : 6.5,
          shirt: 0x1e293b,
          hair: 0x362019,
          female: true,
        });
      } else if (room.id === 'ls_f3_hall' || room.id === 'ls_infirmary') {
        npcsToPlace.push({
          x: room.id === 'ls_f3_hall' ? 11 : 11.8,
          y: room.id === 'ls_f3_hall' ? 4.2 : 2.8,
          shirt: 0x1e293b,
          hair: 0xebd27a,
          female: true,
        });
      }

      npcsToPlace.forEach((npc, idx) => {
        const npcObj = buildRealisticActor3D({
          role: 'npc',
          colorShirt: npc.shirt,
          colorHair: npc.hair,
          isFemaleNpc: npc.female,
        });
        npcObj.group.position.set(npc.x, 0, npc.y);
        npcObj.group.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            disposables.push(child.geometry);
            if (!Array.isArray(child.material)) disposables.push(child.material);
          }
        });
        animatedActors.push({ rig: npcObj, baseY: 0, seed: idx * 2.1 });
        roomGroup.add(npcObj.group);
      });

      // Selective dim atmospheric room lights (capped <= 3 so flashlight dominates contrast)
      room.lights.slice(0, 3).forEach((l, idx) => {
        const pt = new THREE.PointLight(
          l.color,
          isMorningHome ? 2.1 : 1.05,
          Math.max(4, l.radius / 32),
          1.7
        );
        pt.position.set(l.x, 2.35, l.y);
        roomGroup.add(pt);
        if (l.flicker || !isMorningHome) {
          flickerLights.push({ light: pt, base: pt.intensity, seed: idx * 3.1 });
        }
      });
    };

    // Optional GPU post-processing pipeline (strictly bypassed on software WebGL)
    let composer: EffectComposer | null = null;
    let atmoPass: ShaderPass | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(w0, h0), 0.24, 0.38, 0.88);
      composer.addPass(bloomPass);
      atmoPass = new ShaderPass(HorrorAtmosphereShader);
      composer.addPass(atmoPass);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
      if (composer) {
        composer.setSize(rect.width, rect.height);
      }
      if (bloomPass) {
        bloomPass.resolution.set(rect.width, rect.height);
      }
    });
    resizeObserver.observe(container);

    // First-person look listeners: PointerLock + fallback drag-to-look + touch right-half look
    let draggingMouse = false;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let lookTouchId: number | null = null;
    let lastTouchX = 0;
    let lastTouchY = 0;
    let swayYawVel = 0;
    let swayPitchVel = 0;
    let bobPhase = 0;

    const applyLookDelta = (dx: number, dy: number, sens = 0.0026) => {
      if (uiBlockedRef.current || simRef.current.isHiding) return;
      simRef.current.playerAngle += dx * sens;
      simRef.current.cameraPitch = THREE.MathUtils.clamp(
        (simRef.current.cameraPitch || 0) - dy * sens,
        -0.58,
        0.58
      );
      swayYawVel = THREE.MathUtils.clamp(swayYawVel - dx * 0.0007, -0.09, 0.09);
      swayPitchVel = THREE.MathUtils.clamp(swayPitchVel + dy * 0.0007, -0.08, 0.08);
    };

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement;
      setPointerLocked(locked);
    };

    const onMouseDown = (ev: MouseEvent) => {
      if (uiBlockedRef.current) return;
      if (controlModeRef.current === 'keyboard') {
        if (document.pointerLockElement === renderer.domElement) {
          if (ev.button === 0 && onActionRef.current) {
            onActionRef.current();
          }
          return;
        }
        draggingMouse = true;
        lastMouseX = ev.clientX;
        lastMouseY = ev.clientY;
        try {
          const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') {
            res.catch(() => undefined);
          }
        } catch {
          // Pointer lock may be unavailable inside sandboxed iframes; drag look remains active
        }
      }
    };

    const onMouseMove = (ev: MouseEvent) => {
      if (uiBlockedRef.current || controlModeRef.current !== 'keyboard') return;
      if (document.pointerLockElement === renderer.domElement) {
        applyLookDelta(ev.movementX, ev.movementY, 0.0025);
      } else if (draggingMouse) {
        const dx = ev.clientX - lastMouseX;
        const dy = ev.clientY - lastMouseY;
        lastMouseX = ev.clientX;
        lastMouseY = ev.clientY;
        applyLookDelta(dx, dy, 0.0042);
      }
    };

    const onMouseUp = () => {
      draggingMouse = false;
    };

    const onTouchStart = (ev: TouchEvent) => {
      if (uiBlockedRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      for (let i = 0; i < ev.changedTouches.length; i++) {
        const t = ev.changedTouches[i];
        // Right half of viewport handles camera look so left stick never conflicts
        if (lookTouchId === null && t.clientX - rect.left >= rect.width * 0.42) {
          lookTouchId = t.identifier;
          lastTouchX = t.clientX;
          lastTouchY = t.clientY;
          break;
        }
      }
    };

    const onTouchMove = (ev: TouchEvent) => {
      if (lookTouchId === null || uiBlockedRef.current) return;
      for (let i = 0; i < ev.changedTouches.length; i++) {
        const t = ev.changedTouches[i];
        if (t.identifier === lookTouchId) {
          const dx = t.clientX - lastTouchX;
          const dy = t.clientY - lastTouchY;
          lastTouchX = t.clientX;
          lastTouchY = t.clientY;
          applyLookDelta(dx, dy, 0.0052);
          break;
        }
      }
    };

    const onTouchEnd = (ev: TouchEvent) => {
      for (let i = 0; i < ev.changedTouches.length; i++) {
        if (ev.changedTouches[i].identifier === lookTouchId) {
          lookTouchId = null;
          break;
        }
      }
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      builtRoomKey = '';
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    const clock = new THREE.Clock();
    const camFwd = new THREE.Vector3();
    const toTargetVec = new THREE.Vector3();
    let lastAimKey = '';
    let lastAimCheck = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const sim = simRef.current;
      const room = ROOMS[sim.roomId];
      const tr = tRef.current;

      const stateHash = `${sim.roomId}|${sim.collectedIds.size}|${sim.unlockedFlags.size}|${tr.gameTitle}`;
      if (stateHash !== builtRoomKey) {
        builtRoomKey = stateHash;
        rebuildRoom(room);
      }

      const px = sim.playerX / TILE_SIZE;
      const pz = sim.playerY / TILE_SIZE;
      const isMorningHome = room.id.startsWith('es5_home_');

      // Head-bob & breathing motion in first person
      if (sim.playerMoving && !sim.isHiding) {
        bobPhase += dt * 10.5;
      }
      const bobY = sim.playerMoving && !sim.isHiding ? Math.sin(bobPhase) * 0.042 : Math.sin(elapsed * 1.8) * 0.008;
      const bobX = sim.playerMoving && !sim.isHiding ? Math.cos(bobPhase * 0.5) * 0.025 : 0;

      const shakeX = sim.shakeTimer > 0 ? (Math.random() - 0.5) * 0.05 * Math.min(2, sim.shakeIntensity / 6) : 0;
      const shakeY = sim.shakeTimer > 0 ? (Math.random() - 0.5) * 0.05 * Math.min(2, sim.shakeIntensity / 6) : 0;

      // Exact first-person camera transform synced with sim.playerAngle & sim.cameraPitch
      const eyeHeight = sim.isHiding ? 1.24 : 1.48;
      camera.position.set(px + bobX + shakeX, eyeHeight + bobY + shakeY, pz);
      camera.rotation.y = -Math.PI / 2 - sim.playerAngle;
      camera.rotation.x = sim.isHiding ? 0 : sim.cameraPitch || 0;
      camera.rotation.z = sim.playerMoving && !sim.isHiding ? Math.cos(bobPhase * 0.5) * 0.012 : 0;

      // Locker hiding louvers vs. hand-held flashlight viewmodel
      lockerPeekRig.visible = sim.isHiding;
      fpFlashlight.root.visible = !sim.isHiding;

      swayYawVel = THREE.MathUtils.damp(swayYawVel, 0, 10, dt);
      swayPitchVel = THREE.MathUtils.damp(swayPitchVel, 0, 10, dt);
      fpFlashlight.root.position.set(
        0.29 + bobX * 0.7 + swayYawVel * 0.35,
        -0.24 + bobY * 0.8 + swayPitchVel * 0.35,
        -0.44
      );
      fpFlashlight.root.rotation.set(
        0.03 + bobY * 0.6 + swayPitchVel,
        0.06 + swayYawVel,
        0.02
      );

      // Flashlight terror flicker when sanity is low or stalker is near
      const stalkerDistFactor =
        sim.stalkerRoom === sim.roomId && !sim.stalkerStunTimer
          ? THREE.MathUtils.clamp(1 - sim.stalkerDistance / 340, 0, 1)
          : 0;
      const flickerWave =
        stalkerDistFactor > 0.25 || sim.sanity < 35
          ? 0.65 + 0.35 * Math.sin(elapsed * 29) * Math.cos(elapsed * 17)
          : 1;
      const baseIntensity = sim.isHiding ? 0 : isMorningHome ? 5.5 : 27;
      flashlight.intensity = baseIntensity * flickerWave;
      fpFlashlight.beamCone.visible = !sim.isHiding && !isMorningHome;
      fpFlashlight.lensMat.emissiveIntensity = sim.isHiding ? 0 : 2.1 * flickerWave;
      bounceLight.intensity = sim.isHiding ? 0.14 : isMorningHome ? 0.9 : 0.72 * flickerWave;

      // Dust motes gently follow player's vicinity
      dustPoints.position.set(Math.floor(px / 4) * 4, 0, Math.floor(pz / 4) * 4);
      dustPoints.rotation.y = elapsed * 0.03;
      dustPoints.visible = !isMorningHome;

      // Subtle floating rotation on physical uncollected item glints
      for (let gi = 0; gi < itemGlints.length; gi++) {
        const gl = itemGlints[gi];
        gl.rotation.y = elapsed * 2.2 + gi;
        gl.position.y = 0.22 + Math.sin(elapsed * 3.1 + gi) * 0.035;
      }

      // Live First-Person Crosshair Aim Target Resolver (~15Hz throttle to eliminate React churn)
      if (!sim.isHiding && !uiBlockedRef.current && elapsed - lastAimCheck > 0.065) {
        lastAimCheck = elapsed;
        camera.getWorldDirection(camFwd);

        let bestScore = -1;
        let resolved: AimTargetHud | null = null;

        // 1. Check doors up to 4.6m ahead so players can identify destination rooms before entering
        for (const dm of doorMetas) {
          toTargetVec.set(dm.centerX - px, dm.centerY - eyeHeight, dm.centerZ - pz);
          const dist = toTargetVec.length();
          if (dist > 4.6) continue;
          toTargetVec.normalize();
          const dot = camFwd.dot(toTargetVec);
          if (dot < 0.85) continue;
          const score = dot * 2.5 - dist * 0.12;
          if (score > bestScore) {
            bestScore = score;
            const d = dm.door;
            const isLocked = Boolean(d.lockedBy && !sim.unlockedFlags.has(d.id));
            const roomName =
              d.id === 'es2_f2_to_f3_trap'
                ? tr.story?.es2_f3_stairs_label || tr.rooms[d.targetRoom]
                : tr.rooms[d.targetRoom] || d.labelKey;
            const keyName = d.lockedBy ? tr.items[d.lockedBy]?.name || String(d.lockedBy) : '';
            resolved = {
              kind: isLocked ? 'locked' : dm.kind === 'stairs' ? 'stairs' : dm.kind === 'secret' ? 'secret' : 'door',
              title: roomName,
              subtitle: isLocked ? `🔒 ${keyName}` : dm.kind === 'secret' ? tr.hudSecrets : undefined,
              inRange: dist <= 1.95,
            };
          }
        }

        // 2. Check interactive props (hide lockers, physical collectibles, secret triggers)
        for (const prop of room.props) {
          if (!prop.interactId && !prop.isHideSpot && !prop.isSecretTrigger) continue;
          const tx = prop.x + prop.w / 2;
          const tz = prop.y + prop.h / 2;
          toTargetVec.set(tx - px, 1.0 - eyeHeight, tz - pz);
          const dist = toTargetVec.length();
          if (dist > 3.6) continue;
          toTargetVec.normalize();
          const dot = camFwd.dot(toTargetVec);
          if (dot < 0.87) continue;
          const score = dot * 2.4 - dist * 0.14;
          if (score > bestScore) {
            bestScore = score;
            const itemId = resolveInteractItemId(prop.interactId);
            const uncollected = Boolean(prop.interactId && !sim.collectedIds.has(prop.interactId));
            if (prop.isHideSpot) {
              resolved = {
                kind: 'locker',
                title: tr.hudHiding || 'Cacifo',
                inRange: dist <= 1.85,
              };
            } else if (itemId && uncollected) {
              resolved = {
                kind: 'item',
                title: tr.items[itemId]?.name || String(itemId),
                inRange: dist <= 1.85,
              };
            } else if (prop.isSecretTrigger) {
              resolved = {
                kind: 'secret',
                title: nearbyPromptRef.current || tr.hudSecrets || 'Segredo',
                inRange: dist <= 1.85,
              };
            } else if (nearbyPromptRef.current) {
              resolved = {
                kind: 'inspect',
                title: nearbyPromptRef.current,
                inRange: dist <= 1.85,
              };
            }
          }
        }

        if (!resolved && nearbyPromptRef.current) {
          resolved = { kind: 'inspect', title: nearbyPromptRef.current, inRange: true };
        }

        const nextKey = resolved
          ? `${resolved.kind}|${resolved.title}|${resolved.subtitle || ''}|${resolved.inRange}`
          : '';
        if (nextKey !== lastAimKey) {
          lastAimKey = nextKey;
          setAimTarget(resolved);
        }
      } else if ((sim.isHiding || uiBlockedRef.current) && lastAimKey !== '') {
        lastAimKey = '';
        setAimTarget(null);
      }

      // Subtle FOV widening while moving
      const targetFov = sim.isHiding ? 48 : sim.playerMoving ? 68 : 65;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
        camera.updateProjectionMatrix();
      }

      // Sync 3D 1984 Male Janitor Stalker & other pursuers
      const showStalker = sim.stalkerRoom === sim.roomId || sim.illusionTimer > 0;
      stalkerActor.group.visible = showStalker;
      if (showStalker) {
        const sx = (sim.illusionTimer > 0 ? sim.illusionStalkerX : sim.stalkerX) / TILE_SIZE;
        const sz = (sim.illusionTimer > 0 ? sim.illusionStalkerY : sim.stalkerY) / TILE_SIZE;
        const stalkerBob = sim.stalkerStunTimer > 0 ? 0 : Math.abs(Math.sin(elapsed * 6.5)) * 0.035;
        stalkerActor.group.position.set(sx, stalkerBob, sz);
        stalkerActor.group.rotation.y = Math.atan2(px - sx, pz - sz);

        const stride = sim.stalkerStunTimer > 0 ? 0 : Math.sin(elapsed * (sim.stalkerChasing ? 9.5 : 5.5)) * 0.42;
        if (stalkerActor.limbL && stalkerActor.limbR) {
          stalkerActor.limbL.rotation.x = stride;
          stalkerActor.limbR.rotation.x = -stride;
        }
        if (stalkerActor.armL) {
          stalkerActor.armL.rotation.x = -stride * 0.5;
        }
        if (stalkerActor.lanternGroup) {
          stalkerActor.lanternGroup.rotation.z = Math.sin(elapsed * 4.5) * 0.16;
        }
        if (stalkerActor.lantern) {
          stalkerActor.lantern.color.setHex(
            sim.stalkerStunTimer > 0 ? 0x38bdf8 : sim.stalkerChasing ? 0xef4444 : 0xd97706
          );
          stalkerActor.lantern.intensity = 2.8 + Math.sin(elapsed * 11) * 0.65;
        }
      }

      // Subtle idle breathing for NPCs
      for (const act of animatedActors) {
        if (act.rig.head) {
          act.rig.head.rotation.y = Math.sin(elapsed * 1.1 + act.seed) * 0.16;
        }
      }

      // Sync pistol tracer beam in 3D space
      if (sim.pistolBeam && sim.pistolBeam.timer > 0) {
        const x1 = sim.pistolBeam.x1 / TILE_SIZE;
        const z1 = sim.pistolBeam.y1 / TILE_SIZE;
        const x2 = sim.pistolBeam.x2 / TILE_SIZE;
        const z2 = sim.pistolBeam.y2 / TILE_SIZE;
        const len = Math.max(0.2, Math.hypot(x2 - x1, z2 - z1));
        pistolBeamMesh.visible = true;
        pistolBeamMesh.scale.set(1, len, 1);
        pistolBeamMesh.position.set((x1 + x2) / 2, 1.25, (z1 + z2) / 2);
        pistolBeamMesh.rotation.set(Math.PI / 2, 0, -Math.atan2(z2 - z1, x2 - x1) + Math.PI / 2);
      } else {
        pistolBeamMesh.visible = false;
      }

      // Fluorescent & horror light sputtering
      for (const fl of flickerLights) {
        const glitch = Math.sin(elapsed * 23 + fl.seed) * Math.sin(elapsed * 7 + fl.seed * 2);
        fl.light.intensity = fl.base * (glitch > 0.65 ? 0.25 : 0.92 + 0.14 * Math.sin(elapsed * 9 + fl.seed));
      }

      if (composer && atmoPass && !isSoftwareGl) {
        atmoPass.uniforms.uTime.value = elapsed;
        atmoPass.uniforms.uDanger.value = THREE.MathUtils.clamp(
          stalkerDistFactor * (sim.stalkerChasing ? 1.0 : 0.55) + (sim.sanity < 35 ? 0.3 : 0),
          0,
          1
        );
        atmoPass.uniforms.uVignette.value = isMorningHome ? 0.85 : 0.38;
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (document.pointerLockElement === renderer.domElement) {
        try {
          document.exitPointerLock();
        } catch {
          // ignore
        }
      }
      clearRoomGeometry();
      if (composer) {
        composer.dispose();
      }
      beamTex.dispose();
      frostedTex.dispose();
      dustPoints.geometry.dispose();
      (dustPoints.material as THREE.Material).dispose();
      pistolBeamMesh.geometry.dispose();
      pistolLineMat.dispose();
      fpFlashlight.root.traverse((c) => {
        if (c instanceof THREE.Mesh) {
          c.geometry.dispose();
          if (!Array.isArray(c.material)) c.material.dispose();
        }
      });
      lockerPeekRig.traverse((c) => {
        if (c instanceof THREE.Mesh) {
          c.geometry.dispose();
          if (!Array.isArray(c.material)) c.material.dispose();
        }
      });
      stalkerActor.group.traverse((c) => {
        if (c instanceof THREE.Mesh) {
          c.geometry.dispose();
          if (!Array.isArray(c.material)) c.material.dispose();
        }
      });
      envTex.dispose();
      renderer.dispose();
    };
  }, [simRef]);

  return (
    <div className="relative w-full h-full bg-[#050706] select-none">
      <div ref={mountRef} className="w-full h-full cursor-crosshair" />

      {/* First-Person Reticle + Live Target Distinction Banner (Door -> Room / Locked / Locker / Pickup / Secret) */}
      {!webglError && !contextLost && !uiBlocked && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div
            className={`transition-all duration-150 ${
              aimTarget?.inRange || nearbyPrompt
                ? 'w-3.5 h-3.5 rounded-full border-2 border-amber-300 bg-amber-300/35'
                : aimTarget
                  ? 'w-2.5 h-2.5 rounded-full border border-emerald-300/80 bg-emerald-300/20'
                  : 'w-1.5 h-1.5 rounded-full bg-white/65'
            }`}
          />
          {aimTarget && (
            <div
              className={`mt-3 px-2.5 py-1 border text-[11px] font-medium flex items-center gap-1.5 shadow-lg ${
                aimTarget.kind === 'locked'
                  ? 'bg-red-950/90 border-red-500/70 text-red-100'
                  : aimTarget.kind === 'secret'
                    ? 'bg-purple-950/90 border-purple-400/70 text-purple-100'
                    : aimTarget.kind === 'locker'
                      ? 'bg-slate-950/90 border-sky-400/70 text-sky-100'
                      : aimTarget.kind === 'item'
                        ? 'bg-amber-950/90 border-amber-400/80 text-amber-100'
                        : 'bg-zinc-950/90 border-emerald-500/60 text-zinc-100'
              }`}
            >
              {aimTarget.kind === 'locked' ? (
                <Lock className="w-3.5 h-3.5 text-red-400 shrink-0" />
              ) : aimTarget.kind === 'secret' ? (
                <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
              ) : aimTarget.kind === 'locker' ? (
                <EyeOff className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              ) : aimTarget.kind === 'item' ? (
                <Package className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              ) : aimTarget.kind === 'door' || aimTarget.kind === 'stairs' ? (
                <DoorOpen className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              ) : (
                <KeyRound className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
              )}
              <span>{aimTarget.title}</span>
              {aimTarget.subtitle && (
                <span className="text-[10px] opacity-85 border-l border-white/20 pl-1.5">
                  {aimTarget.subtitle}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Subtle First-Person Look Hint when mouse not locked */}
      {!webglError && !contextLost && !uiBlocked && controlMode === 'keyboard' && !pointerLocked && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 px-2.5 py-0.5 bg-black/55 border border-white/10 text-[10px] text-zinc-300 whitespace-nowrap">
          Mouse · WASD
        </div>
      )}

      {(webglError || contextLost) && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 p-4 text-center">
          <p className="text-sm text-amber-200 max-w-sm">
            {webglError || 'Restoring 3D GPU context...'}
          </p>
        </div>
      )}
    </div>
  );
};
