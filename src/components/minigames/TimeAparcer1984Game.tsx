import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, BookOpen, Heart, Pause, Play, RotateCcw, Rocket, Volume2, X } from 'lucide-react';
import { Language } from '../../types/game';
import { soundEngine } from '../../audio/soundEngine';
import { GamepadButtonTracker, getActiveGamepad, readGamepadMoveVector } from '../../utils/gamepad';
import { safeGetStorageItem, safeSetStorageItem } from '../../utils/safeStorage';

interface TimeAparcer1984GameProps {
  language: Language;
  historyUnlocked: boolean;
  onBack: () => void;
  onRecordScore: (score: number) => void;
}

const TARGET_SCORE = 100;
const COPY = {
  pt: {
    controls: 'Mover: ← → / A-D · Disparar: Espaço · Gamepad: analógico/D-pad, A/RT', score: 'Pontos', best: 'Recorde', lives: 'Vidas',
    wave: 'Onda', pause: 'Pausa', resume: 'Continuar', restart: 'Recomeçar', back: 'Sair',
    history: 'História', locked: 'Faz 100 pontos para desbloquear a história', unlocked: 'História desbloqueada!',
    gameOver: 'A linha temporal foi invadida', tryAgain: 'Tenta outra vez', ready: 'Agarra no teu caça e protege 1984',
    graphicsError: 'Não foi possível iniciar os gráficos 3D neste dispositivo. Tenta novamente ou regressa ao menu.',
    moveLeft: 'Esquerda', moveRight: 'Direita', fire: 'Disparar', creator: 'Criado por MestreTuga',
    chapters: [
      { title: 'O sinal de 1984', body: 'Numa noite sem estrelas, um sinal atravessou o ruído de um velho ecrã: 1984. Não era uma chamada de socorro comum. Cada número repetia-se como um eco vindo de outro tempo, e pequenas naves surgiram no horizonte.' },
      { title: 'A batalha temporal', body: 'Os invasores, conhecidos como Ecos, tentavam apagar os fragmentos que mantinham a linha temporal estável. A bordo de um caça de luz azul, o piloto enfrenta vagas de naves e recolhe energia para impedir que o ano desapareça. Cada inimigo derrotado devolve um fragmento ao sinal.' },
      { title: 'A missão', body: 'A batalha não termina com uma única vitória: a missão é resistir, aprender os movimentos da formação e alcançar pelo menos 100 pontos. Ao chegar ao centésimo ponto, o sinal estabiliza, os Ecos perdem a ligação com a nossa época e o ano deixa de estar em risco. A transmissão fica finalmente nítida: não era uma invasão sem motivo, mas um pedido para que alguém se lembrasse de 1984. O arquivo da História abre-se e guarda o relato completo da missão.' },
      { title: 'MestreTuga e a criação', body: 'MestreTuga é o criador de Time Aparcer 1984. A criação começou com a vontade de juntar a ação arcade de esquivar e disparar, inspirada nos clássicos de invasores espaciais, a uma apresentação tridimensional e a um mistério preso ao ano de 1984. A ideia passou a um protótipo com uma formação inimiga, um caça controlado pelo jogador e vagas de adversários. Na versão do jogo, a arena, as naves e os projéteis são construídos com geometria 3D; depois foram acrescentados os controlos, o sistema de pontos, as vidas e a condição dos 100 pontos que revela a história. Assim nasceu esta pequena aventura de ficção científica, assinada por MestreTuga.' },
    ],
  },
  en: {
    controls: 'Move: ← → / A-D · Fire: Space · Gamepad: stick/D-pad, A/RT', score: 'Score', best: 'Best', lives: 'Lives',
    wave: 'Wave', pause: 'Pause', resume: 'Resume', restart: 'Restart', back: 'Exit',
    history: 'Story', locked: 'Reach 100 points to unlock the story', unlocked: 'Story unlocked!',
    gameOver: 'The timeline was breached', tryAgain: 'Try again', ready: 'Take the fighter and defend 1984',
    graphicsError: '3D graphics could not start on this device. Try again or return to the menu.',
    moveLeft: 'Left', moveRight: 'Right', fire: 'Fire', creator: 'Created by MestreTuga',
    chapters: [
      { title: 'The 1984 signal', body: 'On a starless night, a signal cut through the static of an old screen: 1984. It was no ordinary distress call. Each digit repeated like an echo from another time, and strange ships appeared on the horizon.' },
      { title: 'The temporal battle', body: 'The invaders, known as Echoes, are trying to erase the fragments holding the timeline together. At the controls of a blue-lit fighter, the pilot faces waves of ships and gathers energy before the year vanishes. Every enemy defeated restores a piece of the signal.' },
      { title: 'The mission', body: 'The battle is not over after a single victory: survive, learn the formation’s movements, and score at least 100 points. At the hundredth point, the signal stabilizes, the Echoes lose their link to our era, and the year is no longer in danger. The transmission becomes clear at last: it was not a pointless invasion, but a plea for someone to remember 1984. The Story archive opens and preserves the full mission.' },
      { title: 'MestreTuga and its creation', body: 'MestreTuga is the creator of Time Aparcer 1984. The project began with the idea of combining the dodge-and-shoot action of classic space-invader arcades with a three-dimensional presentation and a mystery tied to 1984. That idea became a prototype with an advancing enemy formation, a player-controlled fighter, and waves of attackers. In the game, the arena, ships, and projectiles are built from 3D geometry; controls, scoring, lives, and the 100-point story unlock were added around that core. This is how the small science-fiction adventure signed by MestreTuga took shape.' },
    ],
  },
} as const;

const STAR_COUNT = 260;
const ENEMIES_PER_WAVE = 12;
const PLAYER_Z = 4.8;

type Enemy = { mesh: THREE.Group; alive: boolean; x: number; z: number; phase: number };
type Shot = { mesh: THREE.Mesh; x: number; z: number; fromPlayer: boolean };

export const TimeAparcer1984Game: React.FC<TimeAparcer1984GameProps> = ({
  language,
  historyUnlocked,
  onBack,
  onRecordScore,
}) => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const onRecordScoreRef = useRef(onRecordScore);
  onRecordScoreRef.current = onRecordScore;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [showStory, setShowStory] = useState(false);
  const [runSeed, setRunSeed] = useState(0);
  const [storyAvailable, setStoryAvailable] = useState(historyUnlocked);
  const [touchDevice, setTouchDevice] = useState(false);
  const [graphicsUnavailable, setGraphicsUnavailable] = useState(false);
  const t = language === 'pt-PT' || language === 'pt-BR' ? COPY.pt : COPY.en;
  const pausedRef = useRef(false);
  const overRef = useRef(false);
  const showStoryRef = useRef(false);
  const bestScoreRef = useRef(0);
  const inputRef = useRef({ left: false, right: false, fire: false });
  const gamepadInputRef = useRef({ left: false, right: false, fire: false });

  pausedRef.current = paused;
  overRef.current = gameOver;
  showStoryRef.current = showStory;
  bestScoreRef.current = bestScore;

  useEffect(() => {
    try {
      const value = Number(safeGetStorageItem('time-aparcer-1984-best') || 0);
      if (Number.isFinite(value)) { bestScoreRef.current = value; setBestScore(value); }
    } catch { /* local storage may be unavailable */ }
  }, []);

  useEffect(() => {
    const coarsePointer=window.matchMedia('(pointer: coarse)');
    const detect=()=>setTouchDevice(navigator.maxTouchPoints>0||coarsePointer.matches);
    detect();
    coarsePointer.addEventListener('change',detect);
    return()=>coarsePointer.removeEventListener('change',detect);
  },[]);

  const restart = useCallback(() => {
    setScore(0);
    setLives(3);
    setWave(1);
    setGameOver(false);
    overRef.current = false;
    setPaused(false);
    pausedRef.current = false;
    setShowStory(false);
    inputRef.current = { left: false, right: false, fire: false };
    gamepadInputRef.current = { left: false, right: false, fire: false };
    setRunSeed((value) => value + 1);
  }, []);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    setGraphicsUnavailable(false);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      setGraphicsUnavailable(true);
      return;
    }
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setGraphicsUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setClearColor(0x050713, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.replaceChildren(renderer.domElement);
    renderer.domElement.className = 'absolute inset-0 h-full w-full touch-none';

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050713, 0.018);
    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 100);
    camera.position.set(0, 9.5, 15.8);
    camera.lookAt(0, 0, -2.1);
    scene.add(new THREE.HemisphereLight(0x9cbaff, 0x101227, 2.1));
    const keyLight = new THREE.DirectionalLight(0x9edcff, 3.2);
    keyLight.position.set(-3, 9, 7);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x9b5cff, 16, 26);
    rimLight.position.set(0, 3, -7);
    scene.add(rimLight);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 36, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x080d21, metalness: 0.3, roughness: 0.72, transparent: true, opacity: 0.66 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.72, -4);
    scene.add(floor);
    const grid = new THREE.GridHelper(26, 26, 0x253d80, 0x141d45);
    grid.position.set(0, -0.69, -4);
    scene.add(grid);

    const starPositions = new Float32Array(STAR_COUNT * 3);
    for (let i = 0; i < STAR_COUNT; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 28;
      starPositions[i * 3 + 1] = Math.random() * 9 + 0.1;
      starPositions[i * 3 + 2] = -18 + Math.random() * 31;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xb5d8ff, size: 0.09, transparent: true, opacity: 0.9 }));
    scene.add(stars);

    const ship = new THREE.Group();
    const shipCoreMat = new THREE.MeshStandardMaterial({ color: 0x68e5ff, emissive: 0x087da6, emissiveIntensity: 1.6, metalness: 0.65, roughness: 0.28 });
    const shipWingMat = new THREE.MeshStandardMaterial({ color: 0x536dff, emissive: 0x281b9d, emissiveIntensity: 1.4, metalness: 0.55, roughness: 0.3 });
    const shipCore = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.5, 5), shipCoreMat);
    shipCore.rotation.x = -Math.PI / 2;
    ship.add(shipCore);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, 0.54), shipWingMat);
    wing.position.set(0, 0, 0.22);
    ship.add(wing);
    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshStandardMaterial({ color: 0xc3fbff, emissive: 0x00aaff, emissiveIntensity: 2.5 }));
    cockpit.scale.set(0.65, 0.55, 1.2);
    cockpit.position.set(0, 0.19, -0.12);
    ship.add(cockpit);
    ship.position.set(0, 0.12, PLAYER_Z);
    scene.add(ship);

    const enemies: Enemy[] = [];
    const shots: Shot[] = [];
    const enemyRoot = new THREE.Group();
    scene.add(enemyRoot);
    const enemyMaterial = new THREE.MeshStandardMaterial({ color: 0xff547d, emissive: 0x9c103d, emissiveIntensity: 1.35, metalness: 0.4, roughness: 0.34 });
    const enemyWingMaterial = new THREE.MeshStandardMaterial({ color: 0xffbc62, emissive: 0x6f2600, emissiveIntensity: 1.3, metalness: 0.5, roughness: 0.35 });
    const enemyBodyGeometry = new THREE.OctahedronGeometry(0.48, 0);
    const enemyWingGeometry = new THREE.TetrahedronGeometry(0.46, 0);
    const enemyEyeGeometry = new THREE.SphereGeometry(0.09, 8, 6);
    const enemyEyeMaterial = new THREE.MeshBasicMaterial({ color: 0xfff3d1 });
    const createEnemy = (x: number, z: number, phase: number) => {
      const group = new THREE.Group();
      const body = new THREE.Mesh(enemyBodyGeometry, enemyMaterial);
      body.scale.set(1, 0.52, 1.16);
      group.add(body);
      const wings = new THREE.Mesh(enemyWingGeometry, enemyWingMaterial);
      wings.scale.set(1.55, 0.38, 0.52);
      wings.position.z = 0.12;
      group.add(wings);
      const eye = new THREE.Mesh(enemyEyeGeometry, enemyEyeMaterial);
      eye.position.set(0, 0.14, 0.35);
      group.add(eye);
      group.position.set(x, 0.12, z);
      enemyRoot.add(group);
      enemies.push({ mesh: group, alive: true, x, z, phase });
    };

    const addWave = (waveNumber: number) => {
      enemies.length = 0;
      enemyRoot.clear();
      const spacingX = 2.25;
      const rows = 3;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 4; col++) {
          const x = (col - 1.5) * spacingX;
          createEnemy(x, -7.5 - row * 1.2, row * 0.9 + col * 0.42 + waveNumber * 0.35);
        }
      }
    };
    addWave(1);

    const projectileGeometry = new THREE.CapsuleGeometry(0.085, 0.42, 3, 6);
    const playerShotMaterial = new THREE.MeshBasicMaterial({ color: 0x73f5ff });
    const enemyShotMaterial = new THREE.MeshBasicMaterial({ color: 0xff587f });
    const spawnShot = (x: number, z: number, fromPlayer: boolean) => {
      const mesh = new THREE.Mesh(projectileGeometry, fromPlayer ? playerShotMaterial : enemyShotMaterial);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, 0.13, z);
      scene.add(mesh);
      shots.push({ mesh, x, z, fromPlayer });
    };

    let playerX = 0;
    let fireCooldown = 0;
    let enemyFireCooldown = 1.1;
    let waveNumber = 1;
    let score = 0;
    let lives = 3;
    let animationFrame = 0;
    let lastTime = performance.now();
    const gamepadTracker = new GamepadButtonTracker();
    const clock = new THREE.Clock();
    const clampX = (x: number) => Math.max(-10.2, Math.min(10.2, x));
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (['arrowleft', 'arrowright', ' ', 'a', 'd'].includes(key)) event.preventDefault();
      if (key === 'arrowleft' || key === 'a') inputRef.current.left = true;
      if (key === 'arrowright' || key === 'd') inputRef.current.right = true;
      if (key === ' ') inputRef.current.fire = true;
      if (key === 'escape') setPaused((value) => !value);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') inputRef.current.left = false;
      if (key === 'arrowright' || key === 'd') inputRef.current.right = false;
      if (key === ' ') inputRef.current.fire = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const tick = () => {
      animationFrame = requestAnimationFrame(tick);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const time = clock.getElapsedTime();
      const pad = getActiveGamepad();
      if (pad) {
        const startPressed=gamepadTracker.justPressed(pad,9);
        const confirmPressed=gamepadTracker.justPressed(pad,0);
        const backPressed=gamepadTracker.justPressed(pad,1);
        if(startPressed){if(overRef.current)restart();else if(!showStoryRef.current)setPaused(value=>!value);}
        if(overRef.current&&confirmPressed)restart();
        if(backPressed){if(showStoryRef.current)setShowStory(false);else onBackRef.current();}
        else if(showStoryRef.current&&confirmPressed)setShowStory(false);
        const moveVector=readGamepadMoveVector(pad,0.24);
        gamepadInputRef.current.left=moveVector.x<-.15;
        gamepadInputRef.current.right=moveVector.x>.15;
        gamepadInputRef.current.fire = Boolean(pad.buttons[0]?.pressed || pad.buttons[5]?.pressed || pad.buttons[7]?.pressed);
      } else {
        gamepadInputRef.current = { left: false, right: false, fire: false };
      }
      if (!pausedRef.current && !overRef.current && !showStoryRef.current) {
        const move = (inputRef.current.right || gamepadInputRef.current.right ? 1 : 0) - (inputRef.current.left || gamepadInputRef.current.left ? 1 : 0);
        playerX = clampX(playerX + move * dt * 12);
        ship.position.x += (playerX - ship.position.x) * Math.min(1, dt * 14);
        ship.rotation.z = -move * 0.15;
        fireCooldown -= dt;
        if ((inputRef.current.fire || gamepadInputRef.current.fire) && fireCooldown <= 0) {
          spawnShot(playerX, PLAYER_Z - 0.8, true);
          soundEngine.playPistolShot();
          fireCooldown = 0.23;
        }
        enemyFireCooldown -= dt;
        if (enemyFireCooldown <= 0) {
          const living = enemies.filter((enemy) => enemy.alive);
          if (living.length) {
            const shooter = living[Math.floor(Math.random() * living.length)];
            spawnShot(shooter.mesh.position.x, shooter.mesh.position.z + 0.45, false);
          }
          enemyFireCooldown = Math.max(0.42, 1.35 - waveNumber * 0.06);
        }

        const formationOffset = Math.sin(time * (0.65 + waveNumber * 0.04)) * 1.4;
        for (const enemy of enemies) {
          if (!enemy.alive) continue;
          enemy.mesh.position.x = enemy.x + formationOffset + Math.sin(time * 1.5 + enemy.phase) * 0.22;
          enemy.mesh.position.y = 0.1 + Math.sin(time * 2 + enemy.phase) * 0.17;
          enemy.mesh.rotation.y = Math.sin(time * 1.1 + enemy.phase) * 0.24;
        }
        for (let i = shots.length - 1; i >= 0; i--) {
          const shot = shots[i];
          shot.z += shot.fromPlayer ? -dt * 23 : dt * 9;
          shot.mesh.position.z = shot.z;
          if (shot.fromPlayer) {
            const hit = enemies.find((enemy) => enemy.alive && Math.abs(enemy.mesh.position.x - shot.x) < 0.72 && Math.abs(enemy.mesh.position.z - shot.z) < 0.85);
            if (hit) {
              hit.alive = false;
              enemyRoot.remove(hit.mesh);
              scene.remove(shot.mesh);
              shots.splice(i, 1);
              score += 10;
              setScore(score);
              const newBest = Math.max(score, bestScoreRef.current);
              if (newBest > bestScoreRef.current) {
                bestScoreRef.current = newBest;
                setBestScore(newBest);
                safeSetStorageItem('time-aparcer-1984-best', String(newBest));
              }
              onRecordScoreRef.current(score);
              if (score >= TARGET_SCORE) setStoryAvailable(true);
              if (enemies.every((enemy) => !enemy.alive)) {
                waveNumber++;
                setWave(waveNumber);
                addWave(waveNumber);
              }
              continue;
            }
          } else if (Math.abs(shot.x - playerX) < 0.85 && shot.z >= PLAYER_Z - 0.5 && shot.z <= PLAYER_Z + 0.4) {
            scene.remove(shot.mesh);
            shots.splice(i, 1);
            lives--;
            setLives(lives);
            if (lives <= 0) {
              overRef.current = true;
              setGameOver(true);
              setPaused(false);
            }
            continue;
          }
          if (shot.z < -18 || shot.z > 9) {
            scene.remove(shot.mesh);
            shots.splice(i, 1);
          }
        }
        stars.rotation.y += dt * 0.012;
        stars.position.z = Math.sin(time * 0.2) * 0.4;
      }
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.LineSegments) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [runSeed, restart]);

  useEffect(() => {
    if (score < TARGET_SCORE || storyAvailable) return;
    setStoryAvailable(true);
  }, [score, storyAvailable]);

  const setControl = (key: 'left' | 'right' | 'fire', value: boolean) => {
    inputRef.current[key] = value;
  };

  const storyContent = (
    <div className="space-y-4">
      {t.chapters.map((chapter) => (
        <section key={chapter.title} className="border-l-2 border-cyan-400/70 pl-4">
          <h3 className="font-display text-lg text-cyan-100">{chapter.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-zinc-300">{chapter.body}</p>
        </section>
      ))}
      <p className="border-t border-white/10 pt-3 text-xs uppercase tracking-[0.22em] text-amber-200">{t.creator}</p>
    </div>
  );

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#050713] text-white select-none">
      <div ref={canvasHostRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/85 via-black/35 to-transparent p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pb-8">
        <div className="pointer-events-auto mx-auto flex max-w-6xl items-start justify-between gap-2">
          <div className="flex gap-2">
            <button onClick={onBack} className="flex min-h-10 items-center gap-2 border border-white/15 bg-black/55 px-3 text-sm hover:bg-black/80"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">{t.back}</span></button>
            <button onClick={() => setPaused((value) => !value)} className="flex min-h-10 items-center gap-2 border border-white/15 bg-black/55 px-3 text-sm hover:bg-black/80"><Pause className="h-4 w-4" /><span className="hidden sm:inline">{t.pause}</span></button>
          </div>
          <div className="text-center">
            <h1 className="font-display text-base text-cyan-100 drop-shadow-[0_0_12px_#00d9ff] sm:text-2xl">TIME APARCER 1984</h1>
            <p className="hidden text-[10px] text-zinc-400 sm:block">{t.controls}</p>
          </div>
          <div className="flex gap-2 text-xs sm:text-sm">
            <div className="border border-cyan-400/30 bg-black/55 px-2 py-1.5"><span className="text-zinc-400">{t.score} </span><b className="font-mono text-cyan-200">{score}</b><span className="text-zinc-500"> / {TARGET_SCORE}</span></div>
            <div className="hidden border border-amber-400/25 bg-black/55 px-2 py-1.5 sm:block"><span className="text-zinc-400">{t.best} </span><b className="font-mono text-amber-200">{bestScore}</b></div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute left-3 top-20 z-10 flex flex-col gap-2 sm:left-6">
        <div className="flex items-center gap-1.5 rounded border border-rose-400/25 bg-black/45 px-2 py-1 text-sm text-rose-200"><span>{t.lives}</span>{Array.from({ length: 3 }, (_, index) => <Heart key={index} className={`h-3.5 w-3.5 ${index < lives ? 'fill-rose-400 text-rose-400' : 'text-zinc-700'}`} />)}</div>
        <div className="rounded border border-white/10 bg-black/45 px-2 py-1 text-xs text-zinc-300">{t.wave} {wave}</div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex flex-col items-center gap-2 pb-[env(safe-area-inset-bottom)]">
        {storyAvailable && <button onClick={() => setShowStory(true)} className="pointer-events-auto flex min-h-11 items-center gap-2 border border-amber-300/60 bg-amber-950/80 px-5 font-semibold text-amber-100 shadow-[0_0_24px_rgba(251,191,36,0.25)] hover:bg-amber-900"><BookOpen className="h-4 w-4" />{t.history}</button>}
        <div className={`pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 px-4 ${touchDevice ? '' : 'xl:hidden'}`}>
          <button aria-label={t.moveLeft} onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setControl('left', true); }} onPointerUp={() => setControl('left', false)} onPointerLeave={() => setControl('left', false)} onPointerCancel={() => setControl('left', false)} className="h-14 w-16 touch-none rounded-lg border border-cyan-300/30 bg-slate-950/70 text-2xl">◀</button>
          <button aria-label={t.fire} onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setControl('fire', true); }} onPointerUp={() => setControl('fire', false)} onPointerLeave={() => setControl('fire', false)} onPointerCancel={() => setControl('fire', false)} className="flex h-14 flex-1 touch-none rounded-lg items-center justify-center gap-2 border border-rose-300/40 bg-rose-950/65 font-bold text-rose-100"><Rocket className="h-5 w-5" />{t.fire}</button>
          <button aria-label={t.moveRight} onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setControl('right', true); }} onPointerUp={() => setControl('right', false)} onPointerLeave={() => setControl('right', false)} onPointerCancel={() => setControl('right', false)} className="h-14 w-16 touch-none rounded-lg border border-cyan-300/30 bg-slate-950/70 text-2xl">▶</button>
        </div>
      </div>

      {!storyAvailable && <div className="pointer-events-none absolute bottom-24 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/10 bg-black/45 px-4 py-2 text-center text-xs text-zinc-300 sm:bottom-8">{t.locked}</div>}

      {(paused || gameOver) && !showStory && <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"><section className="w-full max-w-sm space-y-4 border border-cyan-300/35 bg-[#080b18]/95 p-6 text-center shadow-[0_0_55px_rgba(34,211,238,0.16)]"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-950/50"><Rocket className="h-6 w-6 text-cyan-200" /></div><h2 className="font-display text-2xl text-white">{gameOver ? t.gameOver : t.pause}</h2>{gameOver && <p className="text-sm text-zinc-300">{t.score}: {score} · {t.best}: {bestScore}</p>}<div className="flex flex-wrap justify-center gap-2"><button onClick={() => { if (gameOver) restart(); else setPaused(false); }} className="flex min-h-11 items-center gap-2 border border-cyan-300/40 bg-cyan-950/60 px-4 text-sm font-semibold text-cyan-100"><Play className="h-4 w-4" />{gameOver ? t.tryAgain : t.resume}</button><button onClick={restart} className="flex min-h-11 items-center gap-2 border border-white/15 bg-white/5 px-4 text-sm"><RotateCcw className="h-4 w-4" />{t.restart}</button>{storyAvailable && <button onClick={() => setShowStory(true)} className="flex min-h-11 items-center gap-2 border border-amber-300/40 bg-amber-950/40 px-4 text-sm text-amber-100"><BookOpen className="h-4 w-4" />{t.history}</button>}<button onClick={onBack} className="flex min-h-11 items-center gap-2 border border-white/15 bg-white/5 px-4 text-sm"><ArrowLeft className="h-4 w-4" />{t.back}</button></div></section></div>}

      {showStory && <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"><article className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto border border-amber-300/35 bg-[#090b16]/95 p-5 shadow-[0_0_65px_rgba(251,191,36,0.13)] sm:p-8"><button onClick={() => setShowStory(false)} aria-label="Close story" className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center border border-white/15 bg-black/40"><X className="h-5 w-5" /></button><div className="mb-5 flex items-center gap-3"><BookOpen className="h-7 w-7 text-amber-200" /><div><p className="text-xs uppercase tracking-[0.28em] text-amber-300">{t.unlocked}</p><h2 className="font-display text-2xl text-white sm:text-3xl">TIME APARCER 1984</h2></div></div>{storyContent}</article></div>}

      {graphicsUnavailable && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#03040b]/95 p-4 backdrop-blur-sm">
          <section role="alert" className="w-full max-w-md space-y-4 border border-amber-300/35 bg-[#080b18] p-6 text-center shadow-[0_0_55px_rgba(34,211,238,0.16)]">
            <h2 className="font-display text-xl text-amber-100">TIME APARCER 1984</h2>
            <p className="text-sm leading-relaxed text-zinc-300">{t.graphicsError}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={restart} className="min-h-11 border border-cyan-300/40 bg-cyan-950/60 px-4 text-sm font-semibold text-cyan-100">{t.tryAgain}</button>
              <button onClick={onBack} className="min-h-11 border border-white/15 bg-white/5 px-4 text-sm text-white">{t.back}</button>
            </div>
          </section>
        </div>
      )}

      <div className="pointer-events-none absolute right-3 top-20 z-10 hidden items-center gap-1 text-[10px] text-zinc-500 sm:flex"><Volume2 className="h-3 w-3" />{t.ready}</div>
    </main>
  );
};
