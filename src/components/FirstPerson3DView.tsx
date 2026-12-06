import React, { useEffect, useRef, useState } from 'react';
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
  onClose: () => void;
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
  onClose,
  onAction,
  isBlocked,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);
  const [flashlightOn, setFlashlightOn] = useState<boolean>(true);
  const [hiding, setHiding] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const hidingRef = useRef(false);
  const touchKeysRef = useRef<Record<string, boolean>>({});
  const flashlightRef = useRef<THREE.SpotLight | null>(null);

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
    scene.fog = new THREE.FogExp2(0x030206, 0.012);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 2000);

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
    renderer.toneMappingExposure = 0.75;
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

    // Player Flashlight (dim and focused)
    const flashlight = new THREE.SpotLight(0xfef08a, 3.2, 480, Math.PI / 5.5, 0.85, 1.8);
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
    fCtx.fillStyle = room.floorStyle === 'wood' ? '#2b1a10' : room.floorStyle === 'marble' ? '#1c1c1e' : '#141820';
    fCtx.fillRect(0, 0, 256, 256);
    fCtx.strokeStyle = 'rgba(0,0,0,0.5)';
    fCtx.lineWidth = 4;
    fCtx.strokeRect(0, 0, 256, 256);
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(room.width, room.height);
    floorTex.colorSpace = THREE.SRGBColorSpace;

    const floorGeo = new THREE.PlaneGeometry(roomW, roomH);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(roomW / 2, 0, roomH / 2);
    floor.receiveShadow = true;
    scene.add(floor);

    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x050407, roughness: 0.95 });
    const ceiling = new THREE.Mesh(floorGeo, ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(roomW / 2, 160, roomH / 2);
    scene.add(ceiling);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.9 });
    const wallHeight = 160;

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, wallHeight), wallMat);
    northWall.position.set(roomW / 2, wallHeight / 2, 0);
    scene.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, wallHeight), wallMat);
    southWall.position.set(roomW / 2, wallHeight / 2, roomH);
    southWall.rotation.y = Math.PI;
    scene.add(southWall);

    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(roomH, wallHeight), wallMat);
    westWall.position.set(0, wallHeight / 2, roomH / 2);
    westWall.rotation.y = Math.PI / 2;
    scene.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(roomH, wallHeight), wallMat);
    eastWall.position.set(roomW, wallHeight / 2, roomH / 2);
    eastWall.rotation.y = -Math.PI / 2;
    scene.add(eastWall);

    // 6. Props
    room.props.forEach((prop) => {
      const px = (prop.x + prop.w * 0.5) * TILE_SIZE;
      const pz = (prop.y + prop.h * 0.5) * TILE_SIZE;
      const pw = prop.w * TILE_SIZE * 0.85;
      const pd = prop.h * TILE_SIZE * 0.85;
      const ph = prop.type.includes('shelf') || prop.type.includes('locker') || prop.type.includes('clock') ? 120 : 50;

      const isWallArt = ['school_photo_wall', 'portrait', 'portrait_secret', 'easel_painting', 'easel_secret', 'past_mirror'].includes(prop.type);
      const pMat = new THREE.MeshStandardMaterial({
        color: prop.type.includes('blood') ? 0x550a0a : prop.type.includes('desk') ? 0x382417 : 0x1a1a1e,
        roughness: 0.7,
      });
      const pMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), pMat);
      pMesh.position.set(px, ph / 2, pz);
      pMesh.castShadow = true;
      pMesh.receiveShadow = true;
      pMesh.visible = !isWallArt;
      scene.add(pMesh);

      if (isWallArt) {
        const artCanvas = document.createElement('canvas');
        artCanvas.width = 128;
        artCanvas.height = 160;
        const art = artCanvas.getContext('2d');
        if (art) {
          const gradient = art.createLinearGradient(0, 0, 128, 160);
          gradient.addColorStop(0, '#17151a');
          gradient.addColorStop(1, prop.type === 'school_photo_wall' ? '#414047' : '#241719');
          art.fillStyle = gradient;
          art.fillRect(0, 0, 128, 160);
          art.fillStyle = '#09090c';
          art.beginPath(); art.ellipse(64, 57, 28, 36, 0, 0, Math.PI * 2); art.fill();
          art.fillStyle = '#100e12';
          art.beginPath(); art.moveTo(22, 156); art.quadraticCurveTo(25, 94, 64, 92); art.quadraticCurveTo(104, 96, 108, 156); art.fill();
          art.fillStyle = '#a7192a';
          art.fillRect(48, 54, 9, 3); art.fillRect(72, 54, 9, 3);
          art.strokeStyle = '#8b745d'; art.lineWidth = 6; art.strokeRect(5, 5, 118, 150);
          art.strokeStyle = 'rgba(220,210,190,0.28)'; art.lineWidth = 1; art.strokeRect(12, 12, 104, 136);
        }
        const artTexture = new THREE.CanvasTexture(artCanvas);
        artTexture.colorSpace = THREE.SRGBColorSpace;
        const artW = Math.max(34, Math.min(76, pw * 0.9));
        const artH = artW * 1.25;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(artW + 8, artH + 8, 4), new THREE.MeshStandardMaterial({ color: 0x5d4935, roughness: 0.85 }));
        const image = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), new THREE.MeshBasicMaterial({ map: artTexture, side: THREE.DoubleSide }));
        const nearestWall = Math.min(px, roomW - px, pz, roomH - pz);
        if (nearestWall === pz) {
          frame.position.set(px, 108, 4); image.position.set(px, 108, 6.5);
        } else if (nearestWall === roomH - pz) {
          frame.position.set(px, 108, roomH - 4); image.position.set(px, 108, roomH - 6.5); frame.rotation.y = Math.PI; image.rotation.y = Math.PI;
        } else if (nearestWall === px) {
          frame.position.set(4, 108, pz); image.position.set(6.5, 108, pz); frame.rotation.y = Math.PI / 2; image.rotation.y = Math.PI / 2;
        } else {
          frame.position.set(roomW - 4, 108, pz); image.position.set(roomW - 6.5, 108, pz); frame.rotation.y = -Math.PI / 2; image.rotation.y = -Math.PI / 2;
        }
        scene.add(frame, image);
      }

      if (prop.type.includes('locker')) {
        const frontMaterial = new THREE.MeshStandardMaterial({ color: 0x34363c, roughness: 0.78, metalness: 0.35 });
        const front = new THREE.Mesh(new THREE.BoxGeometry(Math.max(18, pw * 0.88), ph * 0.9, 2), frontMaterial);
        front.position.set(px, ph / 2, pz + pd / 2 + 1.5);
        scene.add(front);
        const ventMaterial = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.9 });
        for (let vent = 0; vent < 3; vent++) {
          const slit = new THREE.Mesh(new THREE.BoxGeometry(Math.max(8, pw * 0.38), 2, 3), ventMaterial);
          slit.position.set(px, ph * 0.72 - vent * 6, pz + pd / 2 + 3);
          scene.add(slit);
        }
        const handle = new THREE.Mesh(
          new THREE.BoxGeometry(3, 13, 4),
          new THREE.MeshStandardMaterial({ color: 0x8b775d, metalness: 0.7, roughness: 0.35 })
        );
        handle.position.set(px + pw * 0.3, ph * 0.48, pz + pd / 2 + 4);
        scene.add(handle);
      }
    });

    // 7. Doors
    room.doors.forEach((door) => {
      const dx = (door.x + door.w * 0.5) * TILE_SIZE;
      const dz = (door.y + door.h * 0.5) * TILE_SIZE;
      const doorMat = new THREE.MeshStandardMaterial({ color: 0x1f1109, roughness: 0.8 });
      const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(door.w * TILE_SIZE * 0.9, 130, 12), doorMat);
      doorMesh.position.set(dx, 65, dz);
      scene.add(doorMesh);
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
    scene.add(stalkerGroup);

    // 8. Player Controls
    const sim = simRef.current;
    let pX = sim && Number.isFinite(sim.playerX) ? sim.playerX : roomW / 2;
    let pZ = sim && Number.isFinite(sim.playerY) ? sim.playerY : roomH / 2;
    let pYaw = sim && Number.isFinite(sim.playerAngle) ? sim.playerAngle : 0;
    let pPitch = 0;
    const collides = (x: number, z: number) => isBlocked(roomId, x, z, 15);

    camera.position.set(pX, 48, pZ);

    const keysPressed: Record<string, boolean> = {};
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysPressed[e.code] = true;
      if (e.code === 'KeyF') {
        setFlashlightOn((prev) => {
          const next = !prev;
          flashlight.intensity = next ? 3.2 : 0;
          soundEngine.playUiClick();
          return next;
        });
      }
      if (e.code === 'KeyE' || e.code === 'Space') {
        e.preventDefault();
        onAction();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.code] = false;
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
        simRef.current.playerAngle = pYaw;
        const movedX = pX - previousX;
        const movedZ = pZ - previousZ;
        simRef.current.playerMoving = !nowHiding && Math.hypot(movedX, movedZ) > 0.25;
        simRef.current.stalkerPlayerVx = dt > 0 ? movedX / dt : 0;
        simRef.current.stalkerPlayerVy = dt > 0 ? movedZ / dt : 0;
        if (simRef.current.playerMoving) soundEngine.playFootstep(false);
      }

      camera.position.set(pX, 48, pZ);
      camera.rotation.set(0, 0, 0);
      camera.rotation.y = pYaw;
      camera.rotation.x = pPitch;
      if (activeSim && activeSim.stalkerRoom === roomId) {
        stalkerGroup.visible = !activeSim.isHiding;
        stalkerGroup.position.set(activeSim.stalkerX, 0, activeSim.stalkerY);
        stalkerGroup.lookAt(pX, 20, pZ);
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
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex flex-col gap-1.5">
            <div className="bg-black/85 border border-slate-700/80 px-3 py-2 rounded-lg text-slate-200 text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-lg backdrop-blur w-fit">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
              <span>{t.rooms[roomId]} · PRIMEIRA PESSOA</span>
            </div>
            <div className="w-36 sm:w-48 bg-black/80 border border-slate-800/80 rounded px-2 py-1.5 space-y-1 text-[9px] font-mono-tabular text-slate-200 shadow-lg">
              <div className="flex items-center gap-2"><span className="w-5 text-red-300">HP</span><div className="h-1 flex-1 bg-zinc-900"><div className="h-full bg-red-600" style={{ width: `${Math.max(0, hp)}%` }} /></div><span>{hp}</span></div>
              <div className="flex items-center gap-2"><span className="w-5 text-sky-300">SAN</span><div className="h-1 flex-1 bg-zinc-900"><div className={`h-full ${sanity < 35 ? 'bg-red-500' : 'bg-sky-400'}`} style={{ width: `${Math.max(0, sanity)}%` }} /></div><span>{sanity}</span></div>
            </div>
            {!hiding && stalkerDistance < 330 && <div className="w-fit bg-red-950/90 border border-red-600 px-2 py-1 text-[10px] text-red-200 animate-pulse">PERIGO · {Math.round(stalkerDistance)}px</div>}
          </div>
          <div className="flex gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setFlashlightOn((prev) => {
                const next = !prev;
                if (flashlightRef.current) flashlightRef.current.intensity = next ? 3.2 : 0;
                soundEngine.playUiClick();
                return next;
              })}
              className="bg-amber-950/90 hover:bg-amber-900 text-amber-100 font-bold px-3 py-2 rounded-lg border border-amber-700/70 shadow-lg text-xs cursor-pointer"
            >
              {flashlightOn ? 'Lanterna: ligada' : 'Lanterna: desligada'}
            </button>
            <button
              onClick={onClose}
              className="bg-slate-800/90 hover:bg-slate-700 text-white font-bold px-3 py-2 rounded-lg border border-slate-600 shadow-lg text-xs sm:text-sm cursor-pointer"
            >
              Voltar ao 2D
            </button>
          </div>
        </div>

        {hiding ? (
          <div className="absolute inset-0 z-10 bg-black/90 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-rose-900 text-sm sm:text-base tracking-[0.35em]">CACIFO FECHADO</span>
            <span className="mt-3 text-zinc-400 text-xs sm:text-sm">Estás escondido. Pressiona E para sair — ouve os passos.</span>
          </div>
        ) : nearbyPrompt && (
          <div className="absolute bottom-24 left-1/2 transform -translate-x-1/2 bg-slate-900/95 border border-amber-500/70 px-6 py-2.5 rounded-xl text-amber-200 text-sm font-bold shadow-2xl backdrop-blur animate-pulse pointer-events-none">
            {nearbyPrompt}
          </div>
        )}

        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-center pointer-events-none">
          <div className="bg-black/90 border border-slate-800 px-4 py-2 rounded-xl text-slate-400 text-xs shadow-xl backdrop-blur flex items-center gap-4">
            <span>Arraste para olhar</span>
            <span>WASD / Setas: mover</span>
            <span>F: lanterna</span>
            <span>E: interagir / esconder</span>
          </div>
        </div>

        <div className="absolute bottom-20 right-4 grid grid-cols-3 gap-1 sm:hidden">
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
