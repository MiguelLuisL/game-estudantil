import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../audio/soundEngine';
import { ROOMS, TILE_SIZE } from '../game/worldData';
import { TranslationDict } from '../i18n/translations';
import { GameSettings, RoomDoor, RoomId, WorldProp } from '../types/game';

interface FirstPerson3DViewProps {
  simRef: React.RefObject<any>;
  roomId: RoomId;
  settings: GameSettings;
  t: TranslationDict;
  onClose: () => void;
  onInteract: (prop: WorldProp) => void;
  onOpenDoor: (door: RoomDoor) => void;
}

export const FirstPerson3DView: React.FC<FirstPerson3DViewProps> = ({
  simRef,
  roomId,
  settings,
  t,
  onClose,
  onInteract,
  onOpenDoor,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);
  const [flashlightOn, setFlashlightOn] = useState<boolean>(true);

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
    scene.fog = new THREE.FogExp2(0x030206, 0.07);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 2000);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.75;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 3. Creepy Atmosphere Lighting
    const ambientLight = new THREE.AmbientLight(0x0a0812, 0.08);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x151c24, 0x040305, 0.12);
    scene.add(hemiLight);

    // Player Flashlight (dim and focused)
    const flashlight = new THREE.SpotLight(0xfef08a, 1.1, 320, Math.PI / 5.5, 0.85, 1.8);
    flashlight.castShadow = !isSoftwareGl;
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

      const pMat = new THREE.MeshStandardMaterial({
        color: prop.type.includes('blood') ? 0x550a0a : prop.type.includes('desk') ? 0x382417 : 0x1a1a1e,
        roughness: 0.7,
      });
      const pMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), pMat);
      pMesh.position.set(px, ph / 2, pz);
      pMesh.castShadow = true;
      pMesh.receiveShadow = true;
      scene.add(pMesh);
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

    // 8. Player Controls
    const sim = simRef.current;
    let pX = sim && Number.isFinite(sim.playerX) ? sim.playerX : roomW / 2;
    let pZ = sim && Number.isFinite(sim.playerY) ? sim.playerY : roomH / 2;
    let pYaw = 0;
    let pPitch = 0;

    camera.position.set(pX, 48, pZ);

    const keysPressed: Record<string, boolean> = {};
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed[e.code] = true;
      if (e.code === 'KeyF') {
        setFlashlightOn((prev) => {
          const next = !prev;
          flashlight.intensity = next ? 1.1 : 0;
          soundEngine.playUiClick();
          return next;
        });
      }
      if (e.code === 'KeyE') {
        const currentSim = simRef.current;
        if (currentSim) {
          const matchedProp = room.props.find((p) => {
            const px = (p.x + p.w * 0.5) * TILE_SIZE;
            const pz = (p.y + p.h * 0.5) * TILE_SIZE;
            return Math.hypot(pX - px, pZ - pz) < 85;
          });
          if (matchedProp && matchedProp.interactId) {
            onInteract(matchedProp);
          } else {
            const matchedDoor = room.doors.find((d) => {
              const dx = (d.x + d.w * 0.5) * TILE_SIZE;
              const dz = (d.y + d.h * 0.5) * TILE_SIZE;
              return Math.hypot(pX - dx, pZ - dz) < 95;
            });
            if (matchedDoor) {
              onOpenDoor(matchedDoor);
            }
          }
        }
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
      if (document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    renderer.domElement.addEventListener('click', handleClick);

    const clock = new THREE.Clock();
    let animationFrameId = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const dt = Math.min(0.1, clock.getDelta());

      const moveSpeed = 160 * dt;
      let dx = 0;
      let dz = 0;
      if (keysPressed['KeyW'] || keysPressed['ArrowUp']) {
        dz -= Math.cos(pYaw) * moveSpeed;
        dx -= Math.sin(pYaw) * moveSpeed;
      }
      if (keysPressed['KeyS'] || keysPressed['ArrowDown']) {
        dz += Math.cos(pYaw) * moveSpeed;
        dx += Math.sin(pYaw) * moveSpeed;
      }
      if (keysPressed['KeyA'] || keysPressed['ArrowLeft']) {
        dx -= Math.cos(pYaw) * moveSpeed;
        dz += Math.sin(pYaw) * moveSpeed;
      }
      if (keysPressed['KeyD'] || keysPressed['ArrowRight']) {
        dx += Math.cos(pYaw) * moveSpeed;
        dz -= Math.sin(pYaw) * moveSpeed;
      }

      pX = Math.max(35, Math.min(roomW - 35, pX + dx));
      pZ = Math.max(35, Math.min(roomH - 35, pZ + dz));

      if (simRef.current) {
        simRef.current.playerX = pX;
        simRef.current.playerY = pZ;
      }

      camera.position.set(pX, 48, pZ);
      camera.rotation.set(0, 0, 0);
      camera.rotation.y = pYaw;
      camera.rotation.x = pPitch;

      const matchedProp = room.props.find((p) => {
        const px = (p.x + p.w * 0.5) * TILE_SIZE;
        const pz = (p.y + p.h * 0.5) * TILE_SIZE;
        return Math.hypot(pX - px, pZ - pz) < 85;
      });
      const matchedDoor = room.doors.find((d) => {
        const dx = (d.x + d.w * 0.5) * TILE_SIZE;
        const dz = (d.y + d.h * 0.5) * TILE_SIZE;
        return Math.hypot(pX - dx, pZ - dz) < 95;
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
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }
      renderer.dispose();
    };
  }, [roomId]);

  return (
    <div className="absolute inset-0 z-50 bg-black flex flex-col select-none">
      <div ref={containerRef} className="flex-1 w-full h-full relative cursor-crosshair">
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
          <div className="bg-black/90 border border-slate-700/80 px-4 py-2 rounded-lg text-slate-200 text-sm font-semibold flex items-center gap-2 shadow-lg backdrop-blur">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse"></span>
            <span>MOD 3D PRIMEIRA PESSOA · SÉRIE HORROR</span>
          </div>
          <button
            onClick={onClose}
            className="pointer-events-auto bg-slate-800/90 hover:bg-slate-700 text-white font-bold px-4 py-2 rounded-lg border border-slate-600 transition shadow-lg text-sm flex items-center gap-2 cursor-pointer"
          >
            ← Voltar ao 2D / Jogo Principal
          </button>
        </div>

        {nearbyPrompt && (
          <div className="absolute bottom-24 left-1/2 transform -translate-x-1/2 bg-slate-900/95 border border-amber-500/70 px-6 py-2.5 rounded-xl text-amber-200 text-sm font-bold shadow-2xl backdrop-blur animate-bounce pointer-events-none">
            {nearbyPrompt}
          </div>
        )}

        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-center pointer-events-none">
          <div className="bg-black/90 border border-slate-800 px-6 py-2 rounded-xl text-slate-400 text-xs shadow-xl backdrop-blur flex items-center gap-6">
            <span>🖱️ Clique ou Arraste para Olhar</span>
            <span>⌨️ WASD / Setas: Mover</span>
            <span>💡 F: Lanterna (Luva Protetora)</span>
            <span>🚪 E: Inspecionar / Entrar</span>
          </div>
        </div>
      </div>
    </div>
  );
};
