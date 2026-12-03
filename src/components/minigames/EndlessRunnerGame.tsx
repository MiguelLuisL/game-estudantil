import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Footprints, Pause, RotateCcw, Shield } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { MinigameBundle } from '../../i18n/minigameTranslations';
import { ControlMode, Gender } from '../../types/game';
import { useDualScreen, useViewportLayout } from '../../utils/deviceLayout';
import {
  publishDualScreenState,
  readLastDualScreenState,
  subscribeDualScreenCommands,
} from '../../utils/dualScreenBridge';
import {
  GamepadButtonTracker,
  getActiveGamepad,
  useAspectFitBox,
  useGamepadConnected,
} from '../../utils/gamepad';
import { useGamepadNav } from '../../utils/useGamepadNav';
import { MinigamePauseModal } from './MinigamePauseModal';

interface EndlessRunnerGameProps {
  t: MinigameBundle;
  gender: Gender;
  controlMode?: ControlMode;
  pauseLabel?: string;
  resumeLabel?: string;
  onBack: () => void;
  onRecordDistance: (distMeters: number) => void;
}

const VIEW_W = 860;
const VIEW_H = 440;
const GROUND_Y = 360;

const RUNNER_SECTORS = [
  { startDist: 0, startMult: 1.0, skyTop: '#040611', skyMid: '#0d1126', skyBot: '#1a1633', horizon: '#2b1930' },
  { startDist: 140, startMult: 1.22, skyTop: '#070515', skyMid: '#150d2b', skyBot: '#25153c', horizon: '#3b1838' },
  { startDist: 300, startMult: 1.44, skyTop: '#0c0512', skyMid: '#1b0b22', skyBot: '#30102d', horizon: '#4c162b' },
  { startDist: 480, startMult: 1.66, skyTop: '#11040b', skyMid: '#260816', skyBot: '#3e0d20', horizon: '#5f1422' },
  { startDist: 680, startMult: 1.88, skyTop: '#160307', skyMid: '#31060c', skyBot: '#4c0a12', horizon: '#751218' },
];

type ObstacleKind =
  | 'barrier_low'
  | 'turnstile'
  | 'spikes'
  | 'crate_tall'
  | 'train_car'
  | 'barrier_high'
  | 'overhead_sign'
  | 'steam_pipe'
  | 'flying_skull';

interface Obstacle {
  kind: ObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  walkableTop?: boolean;
  variant?: number;
}

interface Pickup {
  kind: 'orb' | 'shield' | 'magnet';
  x: number;
  y: number;
  collected: boolean;
  phase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

export const EndlessRunnerGame: React.FC<EndlessRunnerGameProps> = ({
  t,
  gender,
  controlMode,
  pauseLabel = 'Pause',
  resumeLabel = 'Resume',
  onBack,
  onRecordDistance,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arenaBoxRef = useRef<HTMLDivElement | null>(null);
  const endModalRef = useRef<HTMLDivElement | null>(null);
  const [startStageIdx, setStartStageIdx] = useState(0);
  const [runSeed, setRunSeed] = useState(0);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const onRecordDistanceRef = useRef(onRecordDistance);
  onRecordDistanceRef.current = onRecordDistance;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  const [hud, setHud] = useState({
    stageIdx: 0,
    distance: 0,
    speedMult: 1.0,
    orbs: 0,
    hasShield: false,
    magnetActive: false,
    speedAlert: false,
    stageAlert: false,
    crashed: false,
  });
  const crashedRef = useRef(false);
  crashedRef.current = hud.crashed;

  const inputRef = useRef({
    jumpQueued: false,
    duckHeld: false,
    slideTimer: 0,
    landSlideQueued: false,
  });
  const swipeStartRef = useRef<{ id: number; y: number; handled: boolean } | null>(null);

  useEffect(() => {
    if (paused) {
      inputRef.current.duckHeld = false;
      swipeStartRef.current = null;
    }
  }, [paused]);

  const triggerSlide = useCallback((hold = false) => {
    inputRef.current.slideTimer = 0.68;
    inputRef.current.landSlideQueued = true;
    if (hold) {
      inputRef.current.duckHeld = true;
    }
  }, []);

  const triggerJump = useCallback(() => {
    inputRef.current.slideTimer = 0;
    inputRef.current.duckHeld = false;
    inputRef.current.landSlideQueued = false;
    inputRef.current.jumpQueued = true;
  }, []);

  const { layout, isLandscapePhone, isTouchDevice } = useViewportLayout();
  const ds = useDualScreen();
  const gamepadConnected = useGamepadConnected();
  const showTouchControls =
    !ds.active &&
    controlMode !== 'keyboard' &&
    controlMode !== 'gamepad' &&
    !gamepadConnected &&
    (isTouchDevice || layout !== 'pc');
  const fittedSize = useAspectFitBox(
    arenaBoxRef,
    VIEW_W / VIEW_H,
    ds.active ? 4 : layout === 'smartphone' ? 6 : 14
  );

  const handleRestart = useCallback(() => {
    inputRef.current.jumpQueued = false;
    inputRef.current.duckHeld = false;
    inputRef.current.slideTimer = 0;
    inputRef.current.landSlideQueued = false;
    setPaused(false);
    setRunSeed((s) => s + 1);
  }, []);

  const selectStage = useCallback((idx: number) => {
    soundEngine.playUiClick();
    inputRef.current.jumpQueued = false;
    inputRef.current.duckHeld = false;
    inputRef.current.slideTimer = 0;
    inputRef.current.landSlideQueued = false;
    setStartStageIdx(idx);
    setPaused(false);
    setRunSeed((s) => s + 1);
  }, []);

  useGamepadNav({
    active: hud.crashed && !paused,
    containerRef: endModalRef,
    onBack,
    onStart: handleRestart,
  });

  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    const lang = readLastDualScreenState()?.language ?? 'pt-PT';
    publishDualScreenState({
      ts: Date.now(),
      language: lang,
      screen: 'MINIGAME_PLAY',
      minigame: {
        id: 'endless_runner',
        paused,
        ended: hud.crashed,
        title: t.cards.endless_runner.title,
        runnerStatus: hud.hasShield ? 'SHIELD' : hud.magnetActive ? 'MAGNET' : '2.5D',
        stats: [
          { label: t.runner.distance, value: `${hud.distance}m`, tone: 'amber' },
          { label: t.runner.speed, value: `x${hud.speedMult.toFixed(1)}`, tone: 'cyan' },
          { label: t.runner.orbs, value: String(hud.orbs), tone: 'emerald' },
        ],
      },
    });
  }, [
    ds.externalDisplayActive,
    paused,
    hud.crashed,
    hud.distance,
    hud.speedMult,
    hud.orbs,
    hud.hasShield,
    hud.magnetActive,
    t.cards.endless_runner.title,
    t.runner.distance,
    t.runner.speed,
    t.runner.orbs,
  ]);

  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    return subscribeDualScreenCommands((cmd) => {
      if (cmd.type !== 'minigame_action' || cmd.minigame !== 'endless_runner') return;
      if (cmd.action === 'jump') {
        if (!crashedRef.current && !pausedRef.current) triggerJump();
      } else if (cmd.action === 'slide' || cmd.action === 'duck_down') {
        if (!crashedRef.current && !pausedRef.current) triggerSlide(true);
      } else if (cmd.action === 'slide_release' || cmd.action === 'duck_up') {
        inputRef.current.duckHeld = false;
      } else if (cmd.action === 'pause') {
        setPaused((p) => !p);
      } else if (cmd.action === 'restart') {
        handleRestart();
      } else if (cmd.action === 'back') {
        onBackRef.current();
      }
    });
  }, [ds.externalDisplayActive, triggerJump, triggerSlide, handleRestart]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const startSector = RUNNER_SECTORS[startStageIdx] ?? RUNNER_SECTORS[0];
    inputRef.current = {
      jumpQueued: false,
      duckHeld: false,
      slideTimer: 0,
      landSlideQueued: false,
    };
    setHud({
      stageIdx: startStageIdx,
      distance: startSector.startDist,
      speedMult: startSector.startMult,
      orbs: 0,
      hasShield: false,
      magnetActive: false,
      speedAlert: false,
      stageAlert: false,
      crashed: false,
    });

    const player = {
      x: 136,
      y: GROUND_Y,
      vy: 0,
      jumpsLeft: 2,
      ducking: false,
      invuln: 0,
      onTrain: false,
      squashY: 1,
    };

    let activeSectorIdx = startStageIdx;
    let distance = startSector.startDist;
    let aliveTime = (startSector.startMult - 1.0) / 0.04;
    let speedMult = startSector.startMult;
    let lastTier = Math.floor(speedMult * 2);
    let speedAlertTimer = 0;
    let stageAlertTimer = 0;
    let orbs = 0;
    let orbCombo = 0;
    let orbComboTimer = 0;
    let hasShield = false;
    let magnetTimer = 0;
    let crashed = false;
    let spawnDist = 260;
    let bgScroll = 0;
    let shakeTimer = 0;
    let dustTimer = 0;
    let stalkerRecoil = 0;

    const obstacles: Obstacle[] = [];
    const pickups: Pickup[] = [];
    const particles: Particle[] = [];
    const popups: FloatingPopup[] = [];
    const afterimages: { x: number; y: number; ducking: boolean; alpha: number }[] = [];
    const shockwaves: { x: number; y: number; r: number; life: number; color: string }[] = [];

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      color: string,
      vxMin: number,
      vxMax: number,
      vyMin: number,
      vyMax: number,
      rBase = 3.2
    ) => {
      for (let i = 0; i < count; i++) {
        const life = 0.25 + Math.random() * 0.35;
        particles.push({
          x,
          y,
          vx: vxMin + Math.random() * (vxMax - vxMin),
          vy: vyMin + Math.random() * (vyMax - vyMin),
          r: rBase * (0.7 + Math.random() * 0.7),
          color,
          life,
          maxLife: life,
        });
      }
    };

    const spawnCoinArc = (startX: number, baseY: number, count: number, spacing: number, arcHeight: number) => {
      for (let i = 0; i < count; i++) {
        const norm = count === 1 ? 0.5 : i / (count - 1);
        const arc = Math.sin(norm * Math.PI) * arcHeight;
        pickups.push({
          kind: 'orb',
          x: startX + i * spacing,
          y: baseY - arc,
          collected: false,
          phase: i * 0.55,
        });
      }
    };

    const spawnObstaclePattern = () => {
      const startX = VIEW_W + 60;
      const roll = Math.random();
      const earlyRun = aliveTime < 5;

      // Balanced pattern pool: jumpable barriers, walkable subway train cars, and slide-under hazards
      if (!earlyRun && roll < 0.17) {
        // Subway Train Car with walkable rooftop + coin line on top!
        const w = 195 + Math.floor(Math.random() * 65);
        const h = 88;
        obstacles.push({
          kind: 'train_car',
          x: startX,
          y: GROUND_Y - h,
          w,
          h,
          walkableTop: true,
          variant: Math.floor(Math.random() * 3),
        });
        // Coin streak along train rooftop
        const count = Math.floor((w - 30) / 36);
        for (let i = 0; i < count; i++) {
          pickups.push({
            kind: 'orb',
            x: startX + 26 + i * 36,
            y: GROUND_Y - h - 26,
            collected: false,
            phase: i * 0.5,
          });
        }
        return w + 90;
      }

      if (roll < 0.31) {
        // Jumpable: Subway Yellow/Black Construction Barrier
        obstacles.push({
          kind: 'barrier_low',
          x: startX,
          y: GROUND_Y - 46,
          w: 44,
          h: 46,
        });
        if (Math.random() < 0.85) {
          spawnCoinArc(startX - 24, GROUND_Y - 62, 5, 24, 52);
        }
        return 60;
      }

      if (roll < 0.44) {
        // Jumpable: Metro Ticket Turnstile
        obstacles.push({
          kind: 'turnstile',
          x: startX,
          y: GROUND_Y - 52,
          w: 52,
          h: 52,
        });
        if (Math.random() < 0.8) {
          spawnCoinArc(startX - 18, GROUND_Y - 68, 4, 26, 46);
        }
        return 64;
      }

      if (roll < 0.56) {
        // Slide-Under: Hanging Overhead Station Gantry Sign (strictly slide under)
        const bottomEdge = GROUND_Y - 37;
        obstacles.push({
          kind: 'overhead_sign',
          x: startX,
          y: 0,
          w: 84,
          h: bottomEdge,
          variant: Math.floor(Math.random() * 3),
        });
        // Low coins inviting a clean slide
        spawnCoinArc(startX - 12, GROUND_Y - 18, 4, 30, 0);
        return 96;
      }

      if (roll < 0.69) {
        // Slide-Under: Suspended Yellow/Black Crossbar Gate
        obstacles.push({
          kind: 'barrier_high',
          x: startX,
          y: GROUND_Y - 84,
          w: 62,
          h: 46, // bottom at GROUND_Y - 38 -> sliding height 30px fits right under!
        });
        spawnCoinArc(startX - 6, GROUND_Y - 18, 3, 30, 0);
        return 74;
      }

      if (roll < 0.80) {
        // Slide-Under: Overhead Steam Tunnel Pipe
        const bottomEdge = GROUND_Y - 37;
        obstacles.push({
          kind: 'steam_pipe',
          x: startX,
          y: 0,
          w: 66,
          h: bottomEdge,
        });
        spawnCoinArc(startX - 8, GROUND_Y - 18, 3, 28, 0);
        return 78;
      }

      if (roll < 0.89) {
        // Slide-Under or High-Jump: Spectral Flying Skull
        obstacles.push({
          kind: 'flying_skull',
          x: startX,
          y: GROUND_Y - 68,
          w: 44,
          h: 34,
        });
        if (Math.random() < 0.7) {
          spawnCoinArc(startX - 8, GROUND_Y - 18, 3, 28, 0);
        }
        return 58;
      }

      if (roll < 0.95) {
        // Jumpable: Electrified Rail Spikes
        obstacles.push({
          kind: 'spikes',
          x: startX,
          y: GROUND_Y - 32,
          w: 58,
          h: 32,
        });
        spawnCoinArc(startX - 18, GROUND_Y - 52, 4, 26, 48);
        return 70;
      }

      // Jumpable + Walkable Top: Double Stacked Freight Crates
      obstacles.push({
        kind: 'crate_tall',
        x: startX,
        y: GROUND_Y - 72,
        w: 48,
        h: 72,
        walkableTop: true,
      });
      spawnCoinArc(startX - 10, GROUND_Y - 96, 3, 28, 34);
      return 60;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (!e.repeat && (!crashed || pausedRef.current)) {
          setPaused((p) => !p);
        }
      } else if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !pausedRef.current && !crashed) {
        e.preventDefault();
        if (!e.repeat) {
          inputRef.current.slideTimer = 0;
          inputRef.current.duckHeld = false;
          inputRef.current.landSlideQueued = false;
          inputRef.current.jumpQueued = true;
        }
      } else if ((e.code === 'ArrowDown' || e.code === 'KeyS') && !pausedRef.current && !crashed) {
        e.preventDefault();
        if (!e.repeat) {
          inputRef.current.slideTimer = 0.68;
          inputRef.current.landSlideQueued = true;
        }
        inputRef.current.duckHeld = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        inputRef.current.duckHeld = false;
      }
    };
    const onBlur = () => {
      inputRef.current.duckHeld = false;
      swipeStartRef.current = null;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    const gpTracker = new GamepadButtonTracker();
    let lastTime = performance.now();
    let lastHudSync = 0;
    let terminalHudSynced = false;
    let rafId = 0;
    let gpStickUpPrev = false;
    let gpDuckHeld = false;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const pad = getActiveGamepad();
      if (pad) {
        if (gpTracker.justPressed(pad, 9)) {
          soundEngine.playUiClick();
          setPaused((p) => !p);
        }
        if (!pausedRef.current && !crashed) {
          const jumpHit =
            gpTracker.justPressed(pad, 0) ||
            gpTracker.justPressed(pad, 2) ||
            gpTracker.justPressed(pad, 3) ||
            gpTracker.justPressed(pad, 5) ||
            gpTracker.justPressed(pad, 7) ||
            gpTracker.justPressed(pad, 12);
          const stickUp = (pad.axes[1] ?? 0) < -0.6;
          if (jumpHit || (stickUp && !gpStickUpPrev)) {
            inputRef.current.slideTimer = 0;
            inputRef.current.duckHeld = false;
            inputRef.current.landSlideQueued = false;
            inputRef.current.jumpQueued = true;
          }
          gpStickUpPrev = stickUp;

          const dPressed =
            gpTracker.isHeld(pad, 1) ||
            gpTracker.isHeld(pad, 4) ||
            gpTracker.isHeld(pad, 6) ||
            gpTracker.isHeld(pad, 13) ||
            (pad.axes[1] ?? 0) > 0.55;
          if (dPressed && !gpDuckHeld) {
            inputRef.current.slideTimer = 0.68;
            inputRef.current.landSlideQueued = true;
          }
          if (dPressed !== gpDuckHeld) {
            gpDuckHeld = dPressed;
            inputRef.current.duckHeld = dPressed;
          }
        }
      }

      if (!crashed && !pausedRef.current) {
        aliveTime += dt;
        speedMult = 1.0 + aliveTime * 0.04;
        const currentSpeed = 365 * speedMult;
        const tier = Math.floor(speedMult * 2);
        if (tier > lastTier) {
          lastTier = tier;
          speedAlertTimer = 1.8;
          soundEngine.playRunnerSpeedUp();
        }
        if (speedAlertTimer > 0) speedAlertTimer -= dt;
        if (stageAlertTimer > 0) stageAlertTimer -= dt;
        if (player.invuln > 0) player.invuln -= dt;
        if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
        if (orbComboTimer > 0) {
          orbComboTimer = Math.max(0, orbComboTimer - dt);
          if (orbComboTimer === 0) orbCombo = 0;
        }
        stalkerRecoil = Math.max(0, stalkerRecoil - dt * 1.8);
        player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

        if (inputRef.current.slideTimer > 0) {
          inputRef.current.slideTimer = Math.max(0, inputRef.current.slideTimer - dt);
        }

        const prevDuck = player.ducking;
        player.ducking = inputRef.current.duckHeld || inputRef.current.slideTimer > 0;
        if (player.ducking && !prevDuck) {
          soundEngine.playRunnerSlide();
          player.squashY = 0.85;
          if (player.y >= GROUND_Y - 2 || player.onTrain) {
            spawnParticles(player.x - 10, player.y - 4, 8, '#fbbf24', -160, -40, -70, -10, 2.5);
          }
        }

        if (inputRef.current.jumpQueued) {
          inputRef.current.jumpQueued = false;
          if (player.jumpsLeft > 0) {
            const isDouble = player.jumpsLeft === 1;
            player.vy = isDouble ? -600 : -665;
            player.jumpsLeft -= 1;
            player.ducking = false;
            player.squashY = isDouble ? 1.18 : 1.14;
            inputRef.current.duckHeld = false;
            inputRef.current.slideTimer = 0;
            inputRef.current.landSlideQueued = false;
            soundEngine.playRunnerJump(isDouble);
            shockwaves.push({
              x: player.x + 6,
              y: player.y - 3,
              r: 6,
              life: 0.28,
              color: isDouble ? '#38bdf8' : '#cbd5e1',
            });
            spawnParticles(
              player.x,
              player.y - 4,
              isDouble ? 11 : 7,
              isDouble ? '#38bdf8' : '#cbd5e1',
              -95,
              65,
              -85,
              25,
              isDouble ? 3.5 : 2.8
            );
          }
        }

        const prevY = player.y;
        const grav = player.ducking && player.y < GROUND_Y ? 3500 : 1950;
        player.vy += grav * dt;
        player.y += player.vy * dt;

        // Check walkable rooftops (train cars & tall freight crates) before falling to main track
        let landedOnSurface = false;
        let activeSurfaceY = GROUND_Y;

        for (const o of obstacles) {
          if (!o.walkableTop) continue;
          const nextOx = o.x - currentSpeed * dt;
          if (player.x + 12 > nextOx && player.x - 12 < nextOx + o.w) {
            if (prevY <= o.y + 14 && player.y >= o.y && player.vy >= 0) {
              activeSurfaceY = Math.min(activeSurfaceY, o.y);
              landedOnSurface = true;
            }
          }
        }

        if (player.y >= activeSurfaceY) {
          if (player.vy > 220) {
            player.squashY = 0.82;
            shockwaves.push({
              x: player.x + 6,
              y: activeSurfaceY - 2,
              r: 5,
              life: 0.24,
              color: landedOnSurface ? '#fbbf24' : '#94a3b8',
            });
            spawnParticles(player.x, activeSurfaceY - 2, 6, '#94a3b8', -100, 45, -75, -10, 2.5);
          }
          player.y = activeSurfaceY;
          player.vy = 0;
          player.jumpsLeft = 2;
          player.onTrain = landedOnSurface && activeSurfaceY < GROUND_Y;
          if (inputRef.current.landSlideQueued) {
            inputRef.current.landSlideQueued = false;
            inputRef.current.slideTimer = Math.max(inputRef.current.slideTimer, 0.58);
          }
        } else {
          player.onTrain = false;
        }

        // Running / sliding dust & friction sparks trail
        dustTimer -= dt;
        if (dustTimer <= 0) {
          if (speedMult >= 1.25 || player.jumpsLeft === 0) {
            afterimages.push({ x: player.x, y: player.y, ducking: player.ducking, alpha: 0.36 });
            if (afterimages.length > 5) afterimages.shift();
          }
          if (player.y >= GROUND_Y - 2 || player.onTrain) {
            dustTimer = player.ducking ? 0.038 : 0.095;
            spawnParticles(
              player.x - 14,
              player.y - 3,
              player.ducking ? 2 : 1,
              player.ducking ? '#fde047' : 'rgba(203, 213, 225, 0.55)',
              -145,
              -55,
              player.ducking ? -65 : -35,
              -5,
              player.ducking ? 2.4 : 3
            );
          } else {
            dustTimer = 0.08;
          }
        }

        distance += (currentSpeed * dt) / 28;
        bgScroll += currentSpeed * dt;

        // Spawn obstacles & occasional power-ups
        spawnDist -= currentSpeed * dt;
        if (spawnDist <= 0) {
          const extraWidth = spawnObstaclePattern();
          const gapBase = Math.max(255, 365 - speedMult * 16);
          spawnDist = extraWidth + gapBase + Math.random() * 145;

          // Power-up spawn between patterns
          const pwRoll = Math.random();
          if (!hasShield && pwRoll < 0.12) {
            pickups.push({
              kind: 'shield',
              x: VIEW_W + 60 + extraWidth + 115,
              y: GROUND_Y - 84,
              collected: false,
              phase: 0,
            });
          } else if (magnetTimer <= 0.5 && pwRoll >= 0.12 && pwRoll < 0.22) {
            pickups.push({
              kind: 'magnet',
              x: VIEW_W + 60 + extraWidth + 115,
              y: GROUND_Y - 92,
              collected: false,
              phase: 0,
            });
          }
        }

        const pH = player.ducking ? 30 : 62;
        const pW = player.ducking ? 34 : 26;
        const px1 = player.x - pW / 2 + 4;
        const py1 = player.y - pH + 4;
        const px2 = player.x + pW / 2 - 4;
        const py2 = player.y - 4;

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          o.x -= currentSpeed * dt;
          if (o.x + o.w < -60) {
            obstacles.splice(i, 1);
            continue;
          }

          // Ignore collision if safely standing/running above walkable obstacle top
          if (o.walkableTop && player.y <= o.y + 4) {
            continue;
          }

          if (
            player.invuln <= 0 &&
            px1 < o.x + o.w - 5 &&
            px2 > o.x + 5 &&
            py1 < o.y + o.h - 4 &&
            py2 > o.y + 4
          ) {
            if (hasShield) {
              hasShield = false;
              player.invuln = 1.25;
              shakeTimer = 0.22;
              stalkerRecoil = 1.0;
              spawnParticles(player.x, player.y - pH / 2, 18, '#38bdf8', -220, 220, -220, 120, 4);
              obstacles.splice(i, 1);
              soundEngine.playRunnerShieldBreak();
            } else {
              crashed = true;
              shakeTimer = 0.35;
              spawnParticles(player.x, player.y - pH / 2, 22, '#f87171', -240, 240, -260, 140, 4.2);
              soundEngine.playHitDamage();
              soundEngine.playMinigameFail();
              onRecordDistanceRef.current(Math.floor(distance));
            }
          }
        }

        for (let i = pickups.length - 1; i >= 0; i--) {
          const pk = pickups[i];
          pk.x -= currentSpeed * dt;
          pk.phase += dt * 7;

          // Coin magnet pull
          if (pk.kind === 'orb' && magnetTimer > 0 && !pk.collected) {
            const dx = player.x - pk.x;
            const dy = player.y - pH / 2 - pk.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 245 && dist > 1) {
              const pull = Math.min(dist, 680 * dt);
              pk.x += (dx / dist) * pull;
              pk.y += (dy / dist) * pull;
            }
          }

          if (pk.x < -40 || pk.collected) {
            pickups.splice(i, 1);
            continue;
          }
          if (Math.hypot(player.x - pk.x, player.y - pH / 2 - pk.y) < 34) {
            pk.collected = true;
            if (pk.kind === 'shield') {
              hasShield = true;
              stalkerRecoil = 0.7;
              soundEngine.playItemPickup();
              spawnParticles(pk.x, pk.y, 14, '#38bdf8', -130, 130, -130, 130, 3.2);
              popups.push({ x: pk.x, y: pk.y - 10, vy: -55, text: 'SHIELD', color: '#38bdf8', life: 0.75 });
            } else if (pk.kind === 'magnet') {
              magnetTimer = 7.5;
              stalkerRecoil = 0.7;
              soundEngine.playRunnerMagnet();
              spawnParticles(pk.x, pk.y, 16, '#e879f9', -150, 150, -150, 150, 3.4);
              popups.push({ x: pk.x, y: pk.y - 10, vy: -55, text: 'MAGNET', color: '#f0abfc', life: 0.8 });
            } else {
              orbs += 1;
              orbCombo = Math.min(4, orbCombo + 1);
              orbComboTimer = 1.45;
              const bonusMeters = orbCombo >= 3 ? 10 : orbCombo === 2 ? 7 : 5;
              distance += bonusMeters;
              soundEngine.playCandyCollect(orbs % 6, orbCombo >= 3);
              spawnParticles(pk.x, pk.y, 7, '#fbbf24', -95, 95, -125, 40, 2.7);
              popups.push({
                x: pk.x,
                y: pk.y - 8,
                vy: -52,
                text: orbCombo >= 2 ? `+${bonusMeters}m ×${orbCombo}` : `+${bonusMeters}m`,
                color: orbCombo >= 3 ? '#f472b6' : '#fde047',
                life: 0.62,
              });
            }
          }
        }

        // Automatic sector progression based on distance milestones
        for (let k = RUNNER_SECTORS.length - 1; k >= 0; k--) {
          if (distance >= RUNNER_SECTORS[k].startDist) {
            if (k > activeSectorIdx) {
              activeSectorIdx = k;
              stageAlertTimer = 2.0;
              soundEngine.playRunnerSpeedUp();
            }
            break;
          }
        }
      }

      // Update particles, shockwaves, afterimages & floating popups
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 420 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 110 * dt;
        sw.life -= dt;
        if (sw.life <= 0) shockwaves.splice(i, 1);
      }
      for (let i = afterimages.length - 1; i >= 0; i--) {
        const af = afterimages[i];
        af.x -= 280 * dt;
        af.alpha -= dt * 1.4;
        if (af.alpha <= 0) afterimages.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const pp = popups[i];
        pp.y += pp.vy * dt;
        pp.life -= dt;
        if (pp.life <= 0) popups.splice(i, 1);
      }

      // ==================== RENDER OBLIQUE 2.5D SUBWAY-STYLE WORLD ====================
      ctx.save();
      if (shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }

      // Oblique 2.5D Three-Quarter Depth Projection Vector (recedes up-right into tunnel depth)
      const DX = 24;
      const DY = -16;

      // 1. Atmospheric Twilight / Blood-Eclipse Sky + Stars + Drifting Clouds + Shaded Moon
      const dreadFactor = Math.min(1, (speedMult - 1.0) / 1.15);
      const secPal = RUNNER_SECTORS[activeSectorIdx] ?? RUNNER_SECTORS[0];
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      skyGrad.addColorStop(0, secPal.skyTop);
      skyGrad.addColorStop(0.42, secPal.skyMid);
      skyGrad.addColorStop(0.78, secPal.skyBot);
      skyGrad.addColorStop(1, secPal.horizon);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      if (speedAlertTimer > 1.45) {
        ctx.fillStyle = `rgba(220, 38, 38, ${((speedAlertTimer - 1.45) * 0.45).toFixed(2)})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      for (let i = 0; i < 36; i++) {
        const sx = ((i * 197 + 41) % (VIEW_W - 20)) + 10;
        const sy = ((i * 89 + 19) % 165) + 12;
        const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.002 + i * 1.7));
        ctx.fillStyle = `rgba(226, 232, 240, ${twinkle.toFixed(2)})`;
        ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1.3, i % 4 === 0 ? 2 : 1.3);
      }

      const moonX = 708;
      const moonY = 74;
      const moonCorona = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 146);
      moonCorona.addColorStop(0, dreadFactor > 0.5 ? 'rgba(248, 113, 113, 0.42)' : 'rgba(226, 232, 240, 0.36)');
      moonCorona.addColorStop(0.35, dreadFactor > 0.5 ? 'rgba(185, 28, 28, 0.18)' : 'rgba(148, 163, 184, 0.14)');
      moonCorona.addColorStop(0.7, 'rgba(139, 92, 246, 0.06)');
      moonCorona.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = moonCorona;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 146, 0, Math.PI * 2);
      ctx.fill();

      const moonBody = ctx.createRadialGradient(moonX - 8, moonY - 9, 4, moonX, moonY, 28);
      moonBody.addColorStop(0, dreadFactor > 0.5 ? '#fecaca' : '#f8fafc');
      moonBody.addColorStop(0.65, dreadFactor > 0.5 ? '#ef4444' : '#cbd5e1');
      moonBody.addColorStop(1, dreadFactor > 0.5 ? '#7f1d1d' : '#64748b');
      ctx.fillStyle = moonBody;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 27, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(100, 116, 139, 0.28)';
      ctx.beginPath();
      ctx.arc(moonX - 8, moonY - 3, 6.5, 0, Math.PI * 2);
      ctx.arc(moonX + 9, moonY + 7, 5, 0, Math.PI * 2);
      ctx.arc(moonX + 5, moonY - 10, 3.5, 0, Math.PI * 2);
      ctx.fill();

      const cloudScroll = (bgScroll * 0.08) % 360;
      for (let x = -cloudScroll - 120; x < VIEW_W + 360; x += 360) {
        const cg = ctx.createLinearGradient(x, 60, x, 130);
        cg.addColorStop(0, 'rgba(148, 163, 184, 0.11)');
        cg.addColorStop(1, 'rgba(30, 41, 59, 0.02)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(x + 90, 92, 85, 18, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 150, 86, 62, 22, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 215, 96, 75, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Parallax 2.5D Extruded City & Gothic School Skyline (0.16x)
      const cityScroll = (bgScroll * 0.16) % 280;
      for (let x = -cityScroll - 60; x < VIEW_W + 280; x += 280) {
        const bGrad = ctx.createLinearGradient(x, 120, x, GROUND_Y);
        bGrad.addColorStop(0, '#14152c');
        bGrad.addColorStop(1, '#080811');

        // Left apartment block with 2.5D extruded side depth
        ctx.fillStyle = '#090915';
        ctx.beginPath();
        ctx.moveTo(x + 62, 192);
        ctx.lineTo(x + 76, 182);
        ctx.lineTo(x + 76, GROUND_Y);
        ctx.lineTo(x + 62, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = bGrad;
        ctx.fillRect(x, 192, 62, 168);
        ctx.fillStyle = '#23264a';
        ctx.beginPath();
        ctx.moveTo(x - 2, 192);
        ctx.lineTo(x + 12, 182);
        ctx.lineTo(x + 78, 182);
        ctx.lineTo(x + 64, 192);
        ctx.closePath();
        ctx.fill();

        // Gothic clocktower with 2.5D side wall & pyramidal spire
        ctx.fillStyle = '#080813';
        ctx.beginPath();
        ctx.moveTo(x + 124, 152);
        ctx.lineTo(x + 140, 141);
        ctx.lineTo(x + 140, GROUND_Y);
        ctx.lineTo(x + 124, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = bGrad;
        ctx.fillRect(x + 68, 152, 56, 208);

        ctx.fillStyle = '#181a36';
        ctx.beginPath();
        ctx.moveTo(x + 64, 152);
        ctx.lineTo(x + 96, 114);
        ctx.lineTo(x + 128, 152);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0d0e20';
        ctx.beginPath();
        ctx.moveTo(x + 128, 152);
        ctx.lineTo(x + 96, 114);
        ctx.lineTo(x + 142, 142);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(253, 224, 71, 0.38)';
        ctx.beginPath();
        ctx.arc(x + 96, 140, 6.5, 0, Math.PI * 2);
        ctx.fill();

        // Adjacent 2.5D towers
        ctx.fillStyle = '#070710';
        ctx.fillRect(x + 206, 194, 12, 166);
        ctx.fillRect(x + 268, 160, 12, 200);
        ctx.fillStyle = bGrad;
        ctx.fillRect(x + 132, 204, 74, 156);
        ctx.fillRect(x + 212, 170, 56, 190);

        ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
        for (const wy of [168, 194, 220]) {
          ctx.fillRect(x + 79, wy, 10, 14);
          ctx.fillRect(x + 102, wy, 10, 14);
        }
        ctx.fillStyle = 'rgba(248, 113, 113, 0.18)';
        ctx.fillRect(x + 148, 224, 12, 16);
        ctx.fillRect(x + 174, 224, 12, 16);
        ctx.fillRect(x + 226, 190, 11, 16);
      }

      const hazeGrad = ctx.createLinearGradient(0, 210, 0, GROUND_Y);
      hazeGrad.addColorStop(0, 'rgba(30, 27, 56, 0)');
      hazeGrad.addColorStop(1, 'rgba(42, 24, 52, 0.48)');
      ctx.fillStyle = hazeGrad;
      ctx.fillRect(0, 210, VIEW_W, GROUND_Y - 210);

      // 3. Midground 2.5D Steel Viaduct Canopy, Depth Ribs & Dual Catenary Wires (0.42x)
      const archScroll = (bgScroll * 0.42) % 220;
      const beamGrad = ctx.createLinearGradient(0, 16, 0, 48);
      beamGrad.addColorStop(0, '#0c0a18');
      beamGrad.addColorStop(0.55, '#1d1734');
      beamGrad.addColorStop(1, '#2f2750');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, 16, VIEW_W, 32);

      for (let x = -archScroll; x < VIEW_W + 220; x += 220) {
        // 2.5D Perspective ceiling cross-rib receding back-right
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.34)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 11, 48);
        ctx.lineTo(x + 42, 18);
        ctx.stroke();

        // 2.5D I-beam steel column with side bevel
        ctx.fillStyle = '#0b0915';
        ctx.beginPath();
        ctx.moveTo(x + 22, 34);
        ctx.lineTo(x + 32, 26);
        ctx.lineTo(x + 32, GROUND_Y - 14);
        ctx.lineTo(x + 22, GROUND_Y);
        ctx.closePath();
        ctx.fill();

        const colGrad = ctx.createLinearGradient(x, 0, x + 22, 0);
        colGrad.addColorStop(0, '#141124');
        colGrad.addColorStop(0.35, '#2b2447');
        colGrad.addColorStop(1, '#0d0b19');
        ctx.fillStyle = colGrad;
        ctx.fillRect(x, 34, 22, GROUND_Y - 34);

        ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 22, 86);
        ctx.lineTo(x + 58, 48);
        ctx.moveTo(x, 86);
        ctx.lineTo(x - 36, 48);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 11, 46);
        ctx.quadraticCurveTo(x + 121, 70, x + 231, 46);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.beginPath();
        ctx.moveTo(x + 11, 56);
        ctx.lineTo(x + 231, 56);
        ctx.stroke();
      }

      // 4. 2.5D Glazed Subway Station Wall, Recessed Columns & Volumetric Lamps (0.72x)
      const wallScroll = (bgScroll * 0.72) % 280;
      const wallTop = 205;
      const farPlatformY = GROUND_Y + DY; // y = 344 (recessed rear platform edge)
      const wallGrad = ctx.createLinearGradient(0, wallTop, 0, farPlatformY);
      wallGrad.addColorStop(0, '#1a1529');
      wallGrad.addColorStop(0.55, '#130f1e');
      wallGrad.addColorStop(1, '#0a0811');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, wallTop, VIEW_W, farPlatformY - wallTop);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      for (let ty = wallTop + 18; ty < farPlatformY; ty += 18) {
        ctx.beginPath();
        ctx.moveTo(0, ty);
        ctx.lineTo(VIEW_W, ty);
        ctx.stroke();
      }
      ctx.fillStyle = '#312642';
      ctx.fillRect(0, wallTop, VIEW_W, 4);

      for (let x = -wallScroll; x < VIEW_W + 280; x += 280) {
        // 2.5D Pillar with side face
        ctx.fillStyle = '#0c0913';
        ctx.beginPath();
        ctx.moveTo(x + 44, 72);
        ctx.lineTo(x + 56, 64);
        ctx.lineTo(x + 56, farPlatformY - 8);
        ctx.lineTo(x + 44, farPlatformY);
        ctx.closePath();
        ctx.fill();

        const pilGrad = ctx.createLinearGradient(x + 14, 0, x + 44, 0);
        pilGrad.addColorStop(0, '#2c243c');
        pilGrad.addColorStop(0.5, '#1d1729');
        pilGrad.addColorStop(1, '#100c18');
        ctx.fillStyle = pilGrad;
        ctx.fillRect(x + 14, 72, 30, farPlatformY - 72);
        ctx.fillStyle = '#47395e';
        ctx.fillRect(x + 12, 72, 34, 8);
        ctx.fillRect(x + 12, farPlatformY - 12, 34, 12);

        const coneGrad = ctx.createLinearGradient(x + 29, 94, x + 29, GROUND_Y);
        coneGrad.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
        coneGrad.addColorStop(0.6, 'rgba(251, 191, 36, 0.07)');
        coneGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(x + 20, 96);
        ctx.lineTo(x + 38, 96);
        ctx.lineTo(x + 96, GROUND_Y);
        ctx.lineTo(x - 36, GROUND_Y);
        ctx.closePath();
        ctx.fill();

        const lampHalo = ctx.createRadialGradient(x + 29, 94, 2, x + 29, 94, 48);
        lampHalo.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
        lampHalo.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = lampHalo;
        ctx.beginPath();
        ctx.arc(x + 29, 94, 48, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 19, 86, 20, 4);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(x + 22, 90, 14, 6);

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 92, wallTop + 26, 132, 52);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 92, wallTop + 26, 132, 52);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + 100, wallTop + 34, 28, 10);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + 134, wallTop + 36, 78, 5);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 134, wallTop + 47, 56, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 100, wallTop + 60, 114, 4);
      }

      // 5. True 2.5D Perspective Dual-Rail Subway Trench, Timber Sleepers & Ballast Bed (1.0x)
      const trackScroll = bgScroll % 64;
      // Rear Platform Curb & Sunken Track Apron
      ctx.fillStyle = '#332942';
      ctx.fillRect(0, farPlatformY - 4, VIEW_W, 5);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, farPlatformY - 4, VIEW_W, 2.2);

      const bedGrad = ctx.createLinearGradient(0, farPlatformY, 0, VIEW_H);
      bedGrad.addColorStop(0, '#120e18');
      bedGrad.addColorStop(0.28, '#1e1826');
      bedGrad.addColorStop(0.7, '#151019');
      bedGrad.addColorStop(1, '#08060a');
      ctx.fillStyle = bedGrad;
      ctx.fillRect(0, farPlatformY, VIEW_W, VIEW_H - farPlatformY);

      // Far Steel Rail (receding parallel track behind runner)
      const farRailGrad = ctx.createLinearGradient(0, farPlatformY + 2, 0, farPlatformY + 8);
      farRailGrad.addColorStop(0, '#cbd5e1');
      farRailGrad.addColorStop(0.5, '#64748b');
      farRailGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = farRailGrad;
      ctx.fillRect(0, farPlatformY + 2, VIEW_W, 5);

      // Diagonal 2.5D Perspective Creosote Timber Sleepers & Tie Plates bridging Far Rail <-> Near Rail
      for (let x = -trackScroll; x < VIEW_W + 84; x += 64) {
        // Ballast stones
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.fillRect(x + 42, farPlatformY + 11, 5, 2.5);
        ctx.fillRect(x + 54, GROUND_Y + 14, 6, 3);
        ctx.fillRect(x + 40, GROUND_Y + 34, 5, 3);

        // 2.5D Diagonal sleeper body sweeping down-left in oblique projection
        const sleeperGrad = ctx.createLinearGradient(x + 28, farPlatformY + 4, x - 12, GROUND_Y + 22);
        sleeperGrad.addColorStop(0, '#5a3a2a');
        sleeperGrad.addColorStop(0.55, '#3b241a');
        sleeperGrad.addColorStop(1, '#1d110c');
        ctx.fillStyle = sleeperGrad;
        ctx.beginPath();
        ctx.moveTo(x + 24, farPlatformY + 4);
        ctx.lineTo(x + 48, farPlatformY + 4);
        ctx.lineTo(x + 14, GROUND_Y + 28);
        ctx.lineTo(x - 14, GROUND_Y + 28);
        ctx.closePath();
        ctx.fill();

        // Sleeper bevel thickness side
        ctx.fillStyle = '#180d08';
        ctx.beginPath();
        ctx.moveTo(x + 14, GROUND_Y + 28);
        ctx.lineTo(x + 48, farPlatformY + 4);
        ctx.lineTo(x + 48, farPlatformY + 9);
        ctx.lineTo(x + 14, GROUND_Y + 33);
        ctx.closePath();
        ctx.fill();

        // Far & Near steel tie-plates + spikes
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 25, farPlatformY + 3, 18, 4);
        ctx.fillRect(x + 1, GROUND_Y - 1, 20, 5);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + 4, GROUND_Y, 3, 2);
        ctx.fillRect(x + 15, GROUND_Y, 3, 2);
      }

      // Near Running Steel Rail + Front Concrete Platform Apron
      const railGrad = ctx.createLinearGradient(0, GROUND_Y - 1, 0, GROUND_Y + 10);
      railGrad.addColorStop(0, '#f8fafc');
      railGrad.addColorStop(0.3, '#94a3b8');
      railGrad.addColorStop(0.75, '#334155');
      railGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = railGrad;
      ctx.fillRect(0, GROUND_Y - 1, VIEW_W, 10);

      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, GROUND_Y + 24, VIEW_W, 5);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(0, GROUND_Y + 24, VIEW_W, 1.5);
      const apronGrad = ctx.createLinearGradient(0, GROUND_Y + 29, 0, VIEW_H);
      apronGrad.addColorStop(0, '#1b1623');
      apronGrad.addColorStop(0.5, '#120f1a');
      apronGrad.addColorStop(1, '#08060d');
      ctx.fillStyle = apronGrad;
      ctx.fillRect(0, GROUND_Y + 29, VIEW_W, VIEW_H - (GROUND_Y + 29));

      // Wet platform specular reflections from station lamps + drifting spectral rail fog
      for (let x = -wallScroll; x < VIEW_W + 280; x += 280) {
        const reflGrad = ctx.createRadialGradient(x + 29, GROUND_Y + 52, 4, x + 29, GROUND_Y + 52, 56);
        reflGrad.addColorStop(0, 'rgba(253, 224, 71, 0.16)');
        reflGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = reflGrad;
        ctx.fillRect(x - 30, GROUND_Y + 30, 120, 48);
      }

      const mistScroll = (bgScroll * 1.15) % 320;
      for (let mx = -mistScroll - 100; mx < VIEW_W + 320; mx += 320) {
        const mistGrad = ctx.createRadialGradient(mx + 140, GROUND_Y + 6, 10, mx + 140, GROUND_Y + 6, 140);
        mistGrad.addColorStop(0, dreadFactor > 0.5 ? 'rgba(220, 38, 38, 0.14)' : 'rgba(148, 163, 184, 0.13)');
        mistGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.ellipse(mx + 140, GROUND_Y + 8, 145, 24, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Oblique 2.5D Extruded Pickups (Coins with 3D rim, Shield & Magnet)
      pickups.forEach((pk) => {
        ctx.save();
        ctx.translate(pk.x + 8, pk.y + DY * 0.35 + Math.sin(pk.phase) * 3);
        if (pk.kind === 'shield') {
          const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
          halo.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
          halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();

          // 2.5D Shield extrusion back plate
          ctx.fillStyle = '#075985';
          ctx.beginPath();
          ctx.moveTo(4, -15);
          ctx.lineTo(15, -9);
          ctx.lineTo(13, 4);
          ctx.lineTo(4, 11);
          ctx.lineTo(-5, 4);
          ctx.lineTo(-7, -9);
          ctx.closePath();
          ctx.fill();

          const shGrad = ctx.createLinearGradient(-10, -12, 10, 12);
          shGrad.addColorStop(0, '#7dd3fc');
          shGrad.addColorStop(1, '#0284c7');
          ctx.fillStyle = shGrad;
          ctx.beginPath();
          ctx.moveTo(0, -13);
          ctx.lineTo(11, -7);
          ctx.lineTo(9, 6);
          ctx.lineTo(0, 13);
          ctx.lineTo(-9, 6);
          ctx.lineTo(-11, -7);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (pk.kind === 'magnet') {
          const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
          halo.addColorStop(0, 'rgba(232, 121, 249, 0.55)');
          halo.addColorStop(1, 'rgba(232, 121, 249, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(4, -2, 8, Math.PI, 0, false);
          ctx.stroke();

          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 5.5;
          ctx.beginPath();
          ctx.arc(0, 1, 8, Math.PI, 0, false);
          ctx.stroke();
          ctx.fillStyle = '#f1f5f9';
          ctx.fillRect(-10.5, 1, 5.5, 6.5);
          ctx.fillRect(5, 1, 5.5, 6.5);
        } else {
          const spinW = Math.max(3, Math.abs(Math.cos(pk.phase * 0.7)) * 10);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.fill();

          // Thick 2.5D extruded coin cylinder edge
          ctx.fillStyle = '#92400e';
          ctx.beginPath();
          ctx.ellipse(3.2, -1.5, spinW, 10.5, 0, 0, Math.PI * 2);
          ctx.fill();

          const coinGrad = ctx.createLinearGradient(-spinW, -10, spinW, 10);
          coinGrad.addColorStop(0, '#fef08a');
          coinGrad.addColorStop(0.5, '#f59e0b');
          coinGrad.addColorStop(1, '#b45309');
          ctx.fillStyle = coinGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, spinW, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, spinW * 0.55, 6.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });

      // 7. True 2.5D Extruded Obstacles (Top + Side Depth + Perspective Track Shadows)
      obstacles.forEach((o) => {
        ctx.save();
        // Projected 2.5D shadow spanning across both near & far steel rails
        if (o.y + o.h >= GROUND_Y - 2) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
          ctx.beginPath();
          ctx.moveTo(o.x - 4, GROUND_Y + 5);
          ctx.lineTo(o.x + o.w + 4, GROUND_Y + 5);
          ctx.lineTo(o.x + o.w + DX + 6, GROUND_Y + DY + 4);
          ctx.lineTo(o.x + DX - 4, GROUND_Y + DY + 4);
          ctx.closePath();
          ctx.fill();
        } else if (
          o.kind === 'overhead_sign' ||
          o.kind === 'barrier_high' ||
          o.kind === 'steam_pipe' ||
          o.kind === 'flying_skull'
        ) {
          // 2.5D Floor clearance shadow guide across track width
          ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
          ctx.beginPath();
          ctx.moveTo(o.x + 2, GROUND_Y + 2);
          ctx.lineTo(o.x + o.w - 2, GROUND_Y + 2);
          ctx.lineTo(o.x + o.w + DX - 2, GROUND_Y + DY + 2);
          ctx.lineTo(o.x + DX + 2, GROUND_Y + DY + 2);
          ctx.closePath();
          ctx.fill();
        }

        if (o.kind === 'train_car') {
          const palettes = [
            { roof: '#f87171', top: '#dc2626', mid: '#991b1b', bot: '#450a0a', side: '#5c0e0e', stripe: '#fbbf24' },
            { roof: '#60a5fa', top: '#2563eb', mid: '#1e40af', bot: '#172554', side: '#111c44', stripe: '#38bdf8' },
            { roof: '#a78bfa', top: '#7c3aed', mid: '#5b21b6', bot: '#2e1065', side: '#230b4d', stripe: '#f472b6' },
          ];
          const pal = palettes[(o.variant ?? 0) % palettes.length];
          const tdx = DX * 1.15;
          const tdy = DY * 1.15;

          // Far-side bogie wheels on rear rail
          ctx.fillStyle = '#090d16';
          for (const wx of [o.x + 28 + tdx, o.x + o.w - 28 + tdx]) {
            ctx.beginPath();
            ctx.arc(wx, o.y + o.h - 6 + tdy, 7, 0, Math.PI * 2);
            ctx.fill();
          }

          // 2.5D Right Rear End Face (depth extrusion)
          ctx.fillStyle = pal.side;
          ctx.beginPath();
          ctx.moveTo(o.x + o.w, o.y + 10);
          ctx.lineTo(o.x + o.w + tdx, o.y + 10 + tdy);
          ctx.lineTo(o.x + o.w + tdx, o.y + o.h - 12 + tdy);
          ctx.lineTo(o.x + o.w, o.y + o.h - 12);
          ctx.closePath();
          ctx.fill();

          // 2.5D Walkable Corrugated Rooftop Deck (visible 3D roof plane!)
          const roofPlane = ctx.createLinearGradient(o.x, o.y + tdy, o.x, o.y);
          roofPlane.addColorStop(0, '#cbd5e1');
          roofPlane.addColorStop(0.5, '#e2e8f0');
          roofPlane.addColorStop(1, '#94a3b8');
          ctx.fillStyle = roofPlane;
          ctx.beginPath();
          ctx.moveTo(o.x + 14, o.y);
          ctx.lineTo(o.x + 14 + tdx, o.y + tdy);
          ctx.lineTo(o.x + o.w - 6 + tdx, o.y + tdy);
          ctx.lineTo(o.x + o.w - 6, o.y);
          ctx.closePath();
          ctx.fill();

          // Roof safety ribs & Extruded 2.5D HVAC Units
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(o.x + 18 + tdx * 0.5, o.y + tdy * 0.5);
          ctx.lineTo(o.x + o.w - 8 + tdx * 0.5, o.y + tdy * 0.5);
          ctx.stroke();

          for (const hvacX of [o.x + 52, o.x + o.w - 88]) {
            const hx = hvacX + tdx * 0.36;
            const hy = o.y + tdy * 0.36;
            ctx.fillStyle = '#334155';
            ctx.fillRect(hx, hy - 5, 32, 6);
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.moveTo(hx, hy - 5);
            ctx.lineTo(hx + 8, hy - 10);
            ctx.lineTo(hx + 40, hy - 10);
            ctx.lineTo(hx + 32, hy - 5);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.moveTo(hx + 32, hy - 5);
            ctx.lineTo(hx + 40, hy - 10);
            ctx.lineTo(hx + 40, hy - 4);
            ctx.lineTo(hx + 32, hy + 1);
            ctx.closePath();
            ctx.fill();
          }

          // Near cast-iron undercarriage & brushed bogie wheels
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(o.x + 8, o.y + o.h - 15, o.w - 16, 13);
          for (const wx of [o.x + 28, o.x + 56, o.x + o.w - 56, o.x + o.w - 28]) {
            const wGrad = ctx.createRadialGradient(wx - 2, o.y + o.h - 8, 1, wx, o.y + o.h - 6, 9);
            wGrad.addColorStop(0, '#94a3b8');
            wGrad.addColorStop(0.6, '#475569');
            wGrad.addColorStop(1, '#1e293b');
            ctx.fillStyle = wGrad;
            ctx.beginPath();
            ctx.arc(wx, o.y + o.h - 6, 8.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          // Main metallic car shell front face
          const shellGrad = ctx.createLinearGradient(0, o.y, 0, o.y + o.h - 12);
          shellGrad.addColorStop(0, pal.top);
          shellGrad.addColorStop(0.55, pal.mid);
          shellGrad.addColorStop(1, pal.bot);
          ctx.fillStyle = shellGrad;
          ctx.beginPath();
          ctx.moveTo(o.x + 14, o.y);
          ctx.lineTo(o.x + o.w - 6, o.y);
          ctx.lineTo(o.x + o.w, o.y + 10);
          ctx.lineTo(o.x + o.w, o.y + o.h - 12);
          ctx.lineTo(o.x, o.y + o.h - 12);
          ctx.lineTo(o.x, o.y + 24);
          ctx.closePath();
          ctx.fill();

          // Sloped 2.5D nose hood rim
          ctx.fillStyle = pal.roof;
          ctx.beginPath();
          ctx.moveTo(o.x, o.y + 24);
          ctx.lineTo(o.x + 14, o.y);
          ctx.lineTo(o.x + 14 + tdx, o.y + tdy);
          ctx.lineTo(o.x + tdx, o.y + 24 + tdy);
          ctx.closePath();
          ctx.fill();

          // Livery stripe wrapping onto right depth side
          ctx.fillStyle = pal.stripe;
          ctx.fillRect(o.x + 2, o.y + o.h * 0.56, o.w - 4, 8);
          ctx.beginPath();
          ctx.moveTo(o.x + o.w, o.y + o.h * 0.56);
          ctx.lineTo(o.x + o.w + tdx, o.y + o.h * 0.56 + tdy);
          ctx.lineTo(o.x + o.w + tdx, o.y + o.h * 0.56 + 8 + tdy);
          ctx.lineTo(o.x + o.w, o.y + o.h * 0.56 + 8);
          ctx.closePath();
          ctx.fill();

          // Front Windshield + Diagonal Reflection
          ctx.fillStyle = '#090f1d';
          ctx.beginPath();
          ctx.moveTo(o.x + 4, o.y + 24);
          ctx.lineTo(o.x + 26, o.y + 12);
          ctx.lineTo(o.x + 26, o.y + 42);
          ctx.lineTo(o.x + 4, o.y + 42);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
          ctx.beginPath();
          ctx.moveTo(o.x + 8, o.y + 25);
          ctx.lineTo(o.x + 18, o.y + 17);
          ctx.lineTo(o.x + 21, o.y + 17);
          ctx.lineTo(o.x + 11, o.y + 39);
          ctx.closePath();
          ctx.fill();

          // Volumetric glowing headlight sweeping trackbed
          const beam = ctx.createLinearGradient(o.x, o.y + 52, o.x - 105, o.y + 68);
          beam.addColorStop(0, 'rgba(254, 240, 138, 0.58)');
          beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(o.x, o.y + 47);
          ctx.lineTo(o.x - 105, o.y + 18);
          ctx.lineTo(o.x - 105, o.y + 84);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#fef9c3';
          ctx.fillRect(o.x - 2, o.y + 45, 6, 8);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(o.x + o.w - 3, o.y + 16, 4, 7);

          for (let wx = o.x + 38; wx < o.x + o.w - 28; wx += 36) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(wx, o.y + 17, 25, 25);
            const winGrad = ctx.createLinearGradient(wx, o.y + 18, wx + 22, o.y + 40);
            winGrad.addColorStop(0, 'rgba(125, 211, 252, 0.34)');
            winGrad.addColorStop(1, 'rgba(30, 58, 138, 0.14)');
            ctx.fillStyle = winGrad;
            ctx.fillRect(wx + 2, o.y + 19, 21, 21);
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
            ctx.lineWidth = 1;
            ctx.strokeRect(wx, o.y + 17, 25, 25);
          }
        } else if (o.kind === 'barrier_low') {
          const bdx = 18;
          const bdy = -12;
          // Rear steel legs on far rail
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(o.x + 5 + bdx, o.y + 10 + bdy, 7, o.h - 10);
          ctx.fillRect(o.x + o.w - 12 + bdx, o.y + 10 + bdy, 7, o.h - 10);

          // Front legs
          const legGrad = ctx.createLinearGradient(o.x, o.y, o.x, o.y + o.h);
          legGrad.addColorStop(0, '#64748b');
          legGrad.addColorStop(1, '#1e293b');
          ctx.fillStyle = legGrad;
          ctx.fillRect(o.x + 5, o.y + 10, 7, o.h - 10);
          ctx.fillRect(o.x + o.w - 12, o.y + 10, 7, o.h - 10);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(o.x + 2, o.y + o.h - 5, 13, 5);
          ctx.fillRect(o.x + o.w - 15, o.y + o.h - 5, 13, 5);

          // 2.5D Extruded Top & Side faces of hazard barrier board
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(o.x, o.y + 4);
          ctx.lineTo(o.x + bdx, o.y + 4 + bdy);
          ctx.lineTo(o.x + o.w + bdx, o.y + 4 + bdy);
          ctx.lineTo(o.x + o.w, o.y + 4);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#854d0e';
          ctx.beginPath();
          ctx.moveTo(o.x + o.w, o.y + 4);
          ctx.lineTo(o.x + o.w + bdx, o.y + 4 + bdy);
          ctx.lineTo(o.x + o.w + bdx, o.y + 27 + bdy);
          ctx.lineTo(o.x + o.w, o.y + 27);
          ctx.closePath();
          ctx.fill();

          const boardGrad = ctx.createLinearGradient(0, o.y + 4, 0, o.y + 27);
          boardGrad.addColorStop(0, '#fde047');
          boardGrad.addColorStop(1, '#ca8a04');
          ctx.fillStyle = boardGrad;
          ctx.fillRect(o.x, o.y + 4, o.w, 23);
          ctx.save();
          ctx.beginPath();
          ctx.rect(o.x, o.y + 4, o.w, 23);
          ctx.clip();
          ctx.fillStyle = '#111827';
          for (let sx = -20; sx < o.w + 20; sx += 14) {
            ctx.beginPath();
            ctx.moveTo(o.x + sx, o.y + 4);
            ctx.lineTo(o.x + sx + 8, o.y + 4);
            ctx.lineTo(o.x + sx, o.y + 27);
            ctx.lineTo(o.x + sx - 8, o.y + 27);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1;
          ctx.strokeRect(o.x + 0.5, o.y + 4.5, o.w - 1, 22);

          const beaconHalo = ctx.createRadialGradient(o.x + o.w / 2 + 8, o.y - 2, 1, o.x + o.w / 2 + 8, o.y - 2, 18);
          beaconHalo.addColorStop(0, 'rgba(239, 68, 68, 0.75)');
          beaconHalo.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = beaconHalo;
          ctx.beginPath();
          ctx.arc(o.x + o.w / 2 + 8, o.y - 2, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f87171';
          ctx.beginPath();
          ctx.arc(o.x + o.w / 2 + 8, o.y - 2, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.kind === 'turnstile') {
          const tdx = 20;
          const tdy = -13;
          // 2.5D Rear cabinet on far rail + Side face
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(o.x + 4 + tdx, o.y + 6 + tdy, o.w - 8, o.h - 6);
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.moveTo(o.x + 2, o.y + 2);
          ctx.lineTo(o.x + 2 + tdx, o.y + 2 + tdy);
          ctx.lineTo(o.x + o.w - 2 + tdx, o.y + 2 + tdy);
          ctx.lineTo(o.x + o.w - 2, o.y + 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.moveTo(o.x + o.w - 4, o.y + 6);
          ctx.lineTo(o.x + o.w - 4 + tdx, o.y + 6 + tdy);
          ctx.lineTo(o.x + o.w - 4 + tdx, o.y + o.h + tdy);
          ctx.lineTo(o.x + o.w - 4, o.y + o.h);
          ctx.closePath();
          ctx.fill();

          const steel = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y);
          steel.addColorStop(0, '#64748b');
          steel.addColorStop(0.4, '#cbd5e1');
          steel.addColorStop(0.7, '#475569');
          steel.addColorStop(1, '#1e293b');
          ctx.fillStyle = '#334155';
          ctx.fillRect(o.x + 4, o.y + 6, 15, o.h - 6);
          ctx.fillRect(o.x + o.w - 19, o.y + 6, 15, o.h - 6);
          ctx.fillStyle = steel;
          ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, 9);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(o.x + 8, o.y + 3, o.w - 16, 4);

          ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.fillRect(o.x + 17, o.y + 18, o.w - 34, 8);
          ctx.fillStyle = '#fca5a5';
          ctx.fillRect(o.x + 17, o.y + 18, o.w - 34, 2);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(o.x + 19, o.y + 31, o.w - 38, 4);
        } else if (o.kind === 'barrier_high') {
          const bdx = 22;
          const bdy = -14;
          // Far & Near support pillars
          ctx.fillStyle = 'rgba(71, 85, 105, 0.52)';
          ctx.fillRect(o.x + 3 + bdx, o.y + o.h + bdy, 5, GROUND_Y - (o.y + o.h));
          ctx.fillRect(o.x + o.w - 8 + bdx, o.y + o.h + bdy, 5, GROUND_Y - (o.y + o.h));
          ctx.fillStyle = 'rgba(100, 116, 139, 0.65)';
          ctx.fillRect(o.x + 3, o.y + o.h, 5, GROUND_Y - (o.y + o.h));
          ctx.fillRect(o.x + o.w - 8, o.y + o.h, 5, GROUND_Y - (o.y + o.h));

          // 2.5D Extruded Top & Side faces
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(o.x, o.y);
          ctx.lineTo(o.x + bdx, o.y + bdy);
          ctx.lineTo(o.x + o.w + bdx, o.y + bdy);
          ctx.lineTo(o.x + o.w, o.y);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#450a0a';
          ctx.beginPath();
          ctx.moveTo(o.x + o.w, o.y);
          ctx.lineTo(o.x + o.w + bdx, o.y + bdy);
          ctx.lineTo(o.x + o.w + bdx, o.y + o.h + bdy);
          ctx.lineTo(o.x + o.w, o.y + o.h);
          ctx.closePath();
          ctx.fill();

          const barGrad = ctx.createLinearGradient(0, o.y, 0, o.y + o.h);
          barGrad.addColorStop(0, '#dc2626');
          barGrad.addColorStop(0.35, '#991b1b');
          barGrad.addColorStop(1, '#450a0a');
          ctx.fillStyle = barGrad;
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(o.x + 3, o.y + 4, o.w - 6, 9);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(o.x + 4, o.y + 17, o.w - 8, o.h - 22);
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1);

          const bob = Math.sin(now * 0.01) * 2;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(o.x + o.w / 2 - 8, o.y + 25 + bob);
          ctx.lineTo(o.x + o.w / 2, o.y + 33 + bob);
          ctx.lineTo(o.x + o.w / 2 + 8, o.y + 25 + bob);
          ctx.stroke();
        } else if (o.kind === 'overhead_sign') {
          const signTop = o.h - 56;
          const sdx = 22;
          const sdy = -15;
          // Rear & front ceiling suspension struts
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(o.x + 12 + sdx, 0, 6, Math.max(0, signTop + sdy));
          ctx.fillRect(o.x + o.w - 18 + sdx, 0, 6, Math.max(0, signTop + sdy));
          const strutGrad = ctx.createLinearGradient(o.x + 12, 0, o.x + 18, 0);
          strutGrad.addColorStop(0, '#64748b');
          strutGrad.addColorStop(1, '#1e293b');
          ctx.fillStyle = strutGrad;
          ctx.fillRect(o.x + 12, 0, 6, signTop);
          ctx.fillRect(o.x + o.w - 18, 0, 6, signTop);

          // 2.5D Extruded Top & Right Side Box
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.moveTo(o.x, signTop);
          ctx.lineTo(o.x + sdx, signTop + sdy);
          ctx.lineTo(o.x + o.w + sdx, signTop + sdy);
          ctx.lineTo(o.x + o.w, signTop);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#020617';
          ctx.beginPath();
          ctx.moveTo(o.x + o.w, signTop);
          ctx.lineTo(o.x + o.w + sdx, signTop + sdy);
          ctx.lineTo(o.x + o.w + sdx, o.h + sdy);
          ctx.lineTo(o.x + o.w, o.h);
          ctx.closePath();
          ctx.fill();

          const signGrad = ctx.createLinearGradient(0, signTop, 0, o.h);
          signGrad.addColorStop(0, '#1e293b');
          signGrad.addColorStop(0.5, '#0f172a');
          signGrad.addColorStop(1, '#020617');
          ctx.fillStyle = signGrad;
          ctx.fillRect(o.x, signTop, o.w, 56);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.strokeRect(o.x + 1.5, signTop + 1.5, o.w - 3, 53);

          ctx.fillStyle = '#facc15';
          ctx.fillRect(o.x + 2, o.h - 10, o.w - 4, 8);
          ctx.fillStyle = '#111827';
          for (let sx = o.x + 6; sx < o.x + o.w - 8; sx += 14) {
            ctx.fillRect(sx, o.h - 10, 7, 8);
          }

          const bob = Math.sin(now * 0.011) * 2.5;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(o.x + o.w / 2 - 9, signTop + 18 + bob);
          ctx.lineTo(o.x + o.w / 2, signTop + 28 + bob);
          ctx.lineTo(o.x + o.w / 2 + 9, signTop + 18 + bob);
          ctx.stroke();
        } else if (o.kind === 'steam_pipe') {
          const pipeBottom = o.h;
          const pipeX = o.x + o.w / 2 - 15;
          // 2.5D Side Pipe Shadow Extension
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.moveTo(pipeX + 30, 0);
          ctx.lineTo(pipeX + 46, 0);
          ctx.lineTo(pipeX + 46, pipeBottom - 20);
          ctx.lineTo(pipeX + 30, pipeBottom - 12);
          ctx.closePath();
          ctx.fill();

          const pipeGrad = ctx.createLinearGradient(pipeX, 0, pipeX + 30, 0);
          pipeGrad.addColorStop(0, '#334155');
          pipeGrad.addColorStop(0.32, '#cbd5e1');
          pipeGrad.addColorStop(0.7, '#475569');
          pipeGrad.addColorStop(1, '#1e293b');
          ctx.fillStyle = pipeGrad;
          ctx.fillRect(pipeX, 0, 30, pipeBottom - 12);

          // 2.5D Side Valve Flange
          ctx.fillStyle = '#450a0a';
          ctx.beginPath();
          ctx.moveTo(o.x + o.w - 5, pipeBottom - 16);
          ctx.lineTo(o.x + o.w + 9, pipeBottom - 25);
          ctx.lineTo(o.x + o.w + 9, pipeBottom - 9);
          ctx.lineTo(o.x + o.w - 5, pipeBottom);
          ctx.closePath();
          ctx.fill();

          const flangeGrad = ctx.createLinearGradient(o.x + 5, 0, o.x + o.w - 5, 0);
          flangeGrad.addColorStop(0, '#7f1d1d');
          flangeGrad.addColorStop(0.4, '#dc2626');
          flangeGrad.addColorStop(1, '#450a0a');
          ctx.fillStyle = flangeGrad;
          ctx.fillRect(o.x + 5, pipeBottom - 16, o.w - 10, 16);
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(o.x + 5, pipeBottom - 16, o.w - 10, 16);

          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(o.x + 10, pipeBottom - 11, 4, 4);
          ctx.fillRect(o.x + o.w - 14, pipeBottom - 11, 4, 4);
          const puff = (Math.sin(now * 0.015 + o.x) + 1) * 0.5;
          ctx.fillStyle = `rgba(224, 242, 254, ${0.22 + puff * 0.25})`;
          ctx.beginPath();
          ctx.arc(o.x + o.w * 0.35, pipeBottom - 21, 7 + puff * 3, 0, Math.PI * 2);
          ctx.arc(o.x + o.w * 0.65, pipeBottom - 23, 6 + puff * 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.kind === 'flying_skull') {
          const cx = o.x + o.w / 2;
          const cy = o.y + o.h / 2 + Math.sin(now * 0.012 + o.x * 0.03) * 3;
          const glow = ctx.createRadialGradient(cx, cy, 4, cx + 10, cy, 30);
          glow.addColorStop(0, 'rgba(239, 68, 68, 0.45)');
          glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.ellipse(cx + 8, cy, 30, 16, 0, 0, Math.PI * 2);
          ctx.fill();

          // 2.5D Cranium depth back lobe
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(cx + 5, cy - 5, 14.5, 0, Math.PI * 2);
          ctx.fill();

          const boneGrad = ctx.createRadialGradient(cx - 4, cy - 6, 2, cx, cy, 18);
          boneGrad.addColorStop(0, '#f8fafc');
          boneGrad.addColorStop(0.7, '#cbd5e1');
          boneGrad.addColorStop(1, '#64748b');
          ctx.fillStyle = boneGrad;
          ctx.beginPath();
          ctx.arc(cx, cy - 2, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(cx - 8, cy + 7, 16, 7);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx - 5, cy + 10, 2, 4);
          ctx.fillRect(cx, cy + 10, 2, 4);
          ctx.fillRect(cx + 4, cy + 10, 2, 4);

          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(cx - 5, cy - 3, 3.6, 0, Math.PI * 2);
          ctx.arc(cx + 5, cy - 3, 3.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.kind === 'spikes') {
          const sdx = 16;
          const sdy = -10;
          const count = 4;
          const sw = o.w / count;
          // Rear row of 3D pyramid spikes on far rail
          for (let s = 0; s < count; s++) {
            const sx = o.x + s * sw + sdx;
            const sy = o.y + sdy;
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.moveTo(sx, sy + o.h);
            ctx.lineTo(sx + sw / 2, sy);
            ctx.lineTo(sx + sw / 2, sy + o.h);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.moveTo(sx + sw / 2, sy);
            ctx.lineTo(sx + sw, sy + o.h);
            ctx.lineTo(sx + sw / 2, sy + o.h);
            ctx.closePath();
            ctx.fill();
          }

          // Front row of sharp beveled 3D spikes
          ctx.fillStyle = '#334155';
          ctx.fillRect(o.x - 2, o.y + o.h - 4, o.w + 4, 4);
          for (let s = 0; s < count; s++) {
            const sx = o.x + s * sw;
            ctx.fillStyle = '#f1f5f9';
            ctx.beginPath();
            ctx.moveTo(sx, o.y + o.h);
            ctx.lineTo(sx + sw / 2, o.y);
            ctx.lineTo(sx + sw / 2, o.y + o.h);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.moveTo(sx + sw / 2, o.y);
            ctx.lineTo(sx + sw, o.y + o.h);
            ctx.lineTo(sx + sw / 2, o.y + o.h);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(sx + sw / 2, o.y + 4, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // 2.5D Isometric Cargo / Haunted Locker Stack with walkable top lid & shaded side face
          const cdx = 22;
          const cdy = -14;
          // 2.5D Walkable Top Lid
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.moveTo(o.x, o.y);
          ctx.lineTo(o.x + cdx, o.y + cdy);
          ctx.lineTo(o.x + o.w + cdx, o.y + cdy);
          ctx.lineTo(o.x + o.w, o.y);
          ctx.closePath();
          ctx.fill();
          // 2.5D Right Depth Side
          ctx.fillStyle = '#240b4d';
          ctx.beginPath();
          ctx.moveTo(o.x + o.w, o.y);
          ctx.lineTo(o.x + o.w + cdx, o.y + cdy);
          ctx.lineTo(o.x + o.w + cdx, o.y + o.h + cdy);
          ctx.lineTo(o.x + o.w, o.y + o.h);
          ctx.closePath();
          ctx.fill();

          const crateGrad = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h);
          crateGrad.addColorStop(0, '#6b21a8');
          crateGrad.addColorStop(0.5, '#4c1d95');
          crateGrad.addColorStop(1, '#2e1065');
          ctx.fillStyle = crateGrad;
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.strokeRect(o.x + 2, o.y + 2, o.w - 4, o.h / 2 - 3);
          ctx.strokeRect(o.x + 2, o.y + o.h / 2 + 1, o.w - 4, o.h / 2 - 3);
          ctx.strokeStyle = 'rgba(233, 213, 255, 0.32)';
          ctx.beginPath();
          ctx.moveTo(o.x + 4, o.y + 4);
          ctx.lineTo(o.x + o.w - 4, o.y + o.h / 2 - 3);
          ctx.moveTo(o.x + 4, o.y + o.h / 2 + 3);
          ctx.lineTo(o.x + o.w - 4, o.y + o.h - 4);
          ctx.stroke();
          ctx.fillStyle = '#f3e8ff';
          ctx.fillRect(o.x + 1, o.y, o.w - 2, 4);
        }
        ctx.restore();
      });

      // 7.5 Haunted Spectral Stalker Gliding Behind Runner (Atmospheric Pursuer)
      {
        const stalkerX = 44 - stalkerRecoil * 24 + Math.sin(now * 0.0045) * 7;
        const stalkerY = GROUND_Y - 12 + Math.sin(now * 0.006) * 6;
        const aura = ctx.createRadialGradient(stalkerX, stalkerY - 34, 4, stalkerX, stalkerY - 34, 58);
        aura.addColorStop(0, 'rgba(220, 38, 38, 0.44)');
        aura.addColorStop(0.55, 'rgba(88, 28, 135, 0.22)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(stalkerX, stalkerY - 34, 58, 0, Math.PI * 2);
        ctx.fill();

        // Tattered spectral cloak body
        ctx.fillStyle = '#09060d';
        ctx.beginPath();
        ctx.moveTo(stalkerX - 18, stalkerY + 4);
        ctx.quadraticCurveTo(stalkerX - 16, stalkerY - 58, stalkerX + 4, stalkerY - 64);
        ctx.quadraticCurveTo(stalkerX + 20, stalkerY - 52, stalkerX + 18, stalkerY - 2);
        ctx.lineTo(stalkerX + 7, stalkerY - 9 + Math.sin(now * 0.015) * 4);
        ctx.lineTo(stalkerX - 2, stalkerY + 2 + Math.cos(now * 0.015) * 4);
        ctx.lineTo(stalkerX - 10, stalkerY - 7);
        ctx.closePath();
        ctx.fill();

        // Glowing crimson eyes
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(stalkerX + 5, stalkerY - 49, 2.4, 0, Math.PI * 2);
        ctx.arc(stalkerX + 12, stalkerY - 49, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. Depth-Layered 2.5D Runner Character + Afterimages + Shockwaves + Ground Contact Shadow
      for (const sw of shockwaves) {
        const alpha = Math.max(0, sw.life / 0.28);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = alpha * 0.7;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(sw.x, sw.y, sw.r, sw.r * 0.28, -0.08, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const af of afterimages) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, af.alpha * 0.55);
        ctx.translate(af.x + 5, af.y + DY * 0.22);
        ctx.fillStyle = magnetTimer > 0 ? '#e879f9' : '#38bdf8';
        ctx.beginPath();
        if (af.ducking) {
          ctx.ellipse(-2, -14, 18, 9, -0.2, 0, Math.PI * 2);
        } else {
          ctx.ellipse(0, -30, 12, 24, 0.14, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }

      const shadowDist = Math.max(0, GROUND_Y - player.y);
      const shadowScale = Math.max(0.35, 1 - shadowDist / 220);
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.5 * shadowScale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(
        player.x + 7,
        (player.onTrain ? player.y : GROUND_Y) - 2,
        (player.ducking ? 25 : 19) * shadowScale,
        5 * shadowScale,
        -0.12,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.save();
      if (player.invuln > 0 && Math.floor(now / 80) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
      ctx.translate(player.x + 5, player.y + (player.onTrain ? DY * 0.28 : DY * 0.22));
      const stretchX = 1 / Math.sqrt(Math.max(0.72, player.squashY));
      ctx.scale(stretchX, player.squashY);

      if (hasShield) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, player.ducking ? -16 : -32, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (magnetTimer > 0) {
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.68)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, player.ducking ? -16 : -32, 42, now * 0.004, now * 0.004 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const blazerTop = gender === 'female' ? '#e11d48' : '#334155';
      const blazerBot = gender === 'female' ? '#881337' : '#0f172a';
      const hairColor = gender === 'female' ? '#2e1042' : '#090d16';
      const scarfColor = gender === 'female' ? '#fb7185' : '#38bdf8';

      if (player.ducking) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, -11);
        ctx.lineTo(18, -5);
        ctx.moveTo(-8, -9);
        ctx.lineTo(-19, -3);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(15, -8, 9, 4);
        ctx.fillRect(-23, -6, 8, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(15, -4, 9, 1.8);
        ctx.fillRect(-23, -2, 8, 1.8);

        ctx.save();
        ctx.translate(-6, -14);
        ctx.rotate(-0.95);
        const tGrad = ctx.createLinearGradient(-8, -12, 8, 10);
        tGrad.addColorStop(0, blazerTop);
        tGrad.addColorStop(1, blazerBot);
        ctx.fillStyle = tGrad;
        ctx.fillRect(-8, -12, 16, 22);
        ctx.fillStyle = scarfColor;
        ctx.fillRect(-20, -10, 14, 5);
        ctx.restore();

        const headGrad = ctx.createRadialGradient(-13, -24, 1, -11, -21, 9);
        headGrad.addColorStop(0, '#fde2d7');
        headGrad.addColorStop(1, '#d8a694');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(-11, -21, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-7, -23, 2.2, 2.2);
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.arc(-12, -23, 9, Math.PI * 0.8, Math.PI * 2.15);
        ctx.fill();
        if (gender === 'female') {
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(-21, -26, 7, 4);
        }
      } else {
        const airborne = player.y < GROUND_Y - 2 && !player.onTrain;
        const phase = now * 0.022 * speedMult;
        const stride = airborne ? 8 : Math.sin(phase) * 11;
        const bob = airborne ? -2 : Math.abs(Math.cos(phase)) * -2.5;
        const lean = airborne ? 0.12 : 0.18;

        ctx.save();
        ctx.translate(0, bob);
        ctx.rotate(lean);

        // Rear depth-darkened arm + leg
        ctx.strokeStyle = blazerBot;
        ctx.lineWidth = 4.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(2, -39);
        ctx.lineTo(-stride * 0.85 + 3, -25);
        ctx.stroke();

        ctx.strokeStyle = '#070b14';
        ctx.lineWidth = 5.6;
        ctx.beginPath();
        ctx.moveTo(2, -19);
        ctx.lineTo(2 - stride + 3, airborne ? -6 : -1);
        ctx.stroke();

        // Near leg + crisp sneakers
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 5.8;
        ctx.beginPath();
        ctx.moveTo(-2, -19);
        ctx.lineTo(-2 + stride, airborne ? -4 : 0);
        ctx.stroke();

        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(2 - stride, airborne ? -8 : -4.5, 10.5, 3.5);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-2 + stride - 3, airborne ? -6 : -3.5, 10.5, 3.5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-2 + stride - 3, airborne ? -2.5 : 0, 10.5, 1.5);
        ctx.fillRect(2 - stride, airborne ? -4.5 : -1, 10.5, 1.5);

        // 2.5D Fluttering multi-curve scarf behind shoulders
        const scarfWave = Math.sin(now * 0.025) * 3.5;
        ctx.fillStyle = scarfColor;
        ctx.beginPath();
        ctx.moveTo(-6, -42);
        ctx.quadraticCurveTo(-16, -44 + scarfWave * 0.5, -28, -39 + scarfWave);
        ctx.lineTo(-24, -33 + scarfWave);
        ctx.quadraticCurveTo(-14, -37 + scarfWave * 0.4, -6, -37);
        ctx.closePath();
        ctx.fill();

        // 2.5D Torso + side shoulder bevel + collar + backpack
        ctx.fillStyle = '#1e1b2e';
        ctx.fillRect(-14, -42, 5, 18);
        ctx.fillStyle = blazerBot;
        ctx.beginPath();
        ctx.moveTo(10, -44);
        ctx.lineTo(14, -46);
        ctx.lineTo(14, -21);
        ctx.lineTo(10, -18);
        ctx.closePath();
        ctx.fill();

        const torsoGrad = ctx.createLinearGradient(-10, -44, 10, -18);
        torsoGrad.addColorStop(0, blazerTop);
        torsoGrad.addColorStop(1, blazerBot);
        ctx.fillStyle = torsoGrad;
        ctx.fillRect(-10, -44, 20, 26);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(-4, -44);
        ctx.lineTo(4, -44);
        ctx.lineTo(1, -35);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-1, -31, 2, 2);
        ctx.fillRect(-1, -26, 2, 2);

        // Near lit arm
        ctx.strokeStyle = '#f2c8b8';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(-1, -39);
        ctx.lineTo(stride * 0.95, -24);
        ctx.stroke();

        const headGrad = ctx.createRadialGradient(-1, -55, 1.5, 1, -53, 10);
        headGrad.addColorStop(0, '#fde2d7');
        headGrad.addColorStop(1, '#d8a694');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(1, -53, 9.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(5, -55, 2.4, 2.8);

        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.arc(0, -56, 10, Math.PI * 0.82, Math.PI * 2.12);
        ctx.fill();
        if (gender === 'female') {
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(-10, -61, 8, 5);
        }
        ctx.restore();
      }
      ctx.restore();

      // 9. Particles & Floating Coin Popups
      particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      popups.forEach((pp) => {
        ctx.globalAlpha = Math.max(0, pp.life * 1.4);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y);
      });
      ctx.globalAlpha = 1;

      // 10. Speed lines + subtle atmospheric edge vignette
      if (speedMult >= 1.3) {
        const intensity = Math.min(0.45, (speedMult - 1.3) * 0.35);
        ctx.strokeStyle = `rgba(226, 232, 240, ${intensity})`;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 7; i++) {
          const ly = 32 + ((i * 57) % (GROUND_Y - 50));
          const lx = VIEW_W - (((now * 1.15 + i * 190) % (VIEW_W + 140)));
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + 78, ly);
          ctx.stroke();
        }
      }

      const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.38, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.68);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(4, 2, 10, ${(0.34 + dreadFactor * 0.22).toFixed(2)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Magnet active bar indicator on canvas
      if (magnetTimer > 0 && !crashed) {
        const bw = 110;
        const pct = Math.max(0, Math.min(1, magnetTimer / 7.5));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(14, 14, bw + 12, 18);
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(14, 14, bw + 12, 18);
        ctx.fillStyle = '#e879f9';
        ctx.fillRect(20, 19, bw * pct, 8);
      }

      ctx.restore();

      if (now - lastHudSync > 80 || (crashed && !terminalHudSynced)) {
        lastHudSync = now;
        if (crashed) terminalHudSynced = true;
        setHud({
          stageIdx: activeSectorIdx,
          distance: Math.floor(distance),
          speedMult: Number(speedMult.toFixed(1)),
          orbs,
          hasShield,
          magnetActive: magnetTimer > 0,
          speedAlert: speedAlertTimer > 0,
          stageAlert: stageAlertTimer > 0,
          crashed,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [gender, runSeed, startStageIdx]);

  const headerBar = (
    <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] py-1.5 sm:py-2 pt-[max(0.35rem,env(safe-area-inset-top))] bg-[#0e0b12] border-b border-[#31242b] shrink-0">
      <div className="flex items-center gap-2">
        <button
          onClick={() => {
            soundEngine.playUiClick();
            onBack();
          }}
          className="min-h-[34px] px-2.5 sm:px-3 py-1 bg-[#19131c] hover:bg-[#241b29] border border-[#3d2e39] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.backHub}
        </button>
        <span className="font-display text-sm sm:text-base text-red-200 hidden md:flex items-center gap-1.5">
          <Footprints className="w-4 h-4 text-red-400" />
          {t.cards.endless_runner.title} · 2.5D
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-mono-tabular">
        <div className="flex items-center gap-1">
          {RUNNER_SECTORS.map((_, i) => (
            <button
              key={i}
              onClick={() => selectStage(i)}
              data-testid={`runner-stage-btn-${i + 1}`}
              className={`min-h-[28px] min-w-[26px] px-1.5 border cursor-pointer shrink-0 ${
                hud.stageIdx === i
                  ? 'bg-red-900 border-red-400 text-white font-bold'
                  : 'bg-[#19131c] border-[#3d2e39] text-zinc-400 hover:text-white'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div className="bg-[#161119] border border-[#362832] px-2 py-1 text-zinc-100">
          {t.runner.distance}: <span className="text-amber-300 font-bold">{hud.distance}m</span>
        </div>
        <div className="bg-[#161119] border border-[#362832] px-2 py-1 text-cyan-300">
          x<span className="font-bold">{hud.speedMult.toFixed(1)}</span>
        </div>
        <div className="bg-[#161119] border border-[#362832] px-2 py-1 text-amber-300">
          {t.runner.orbs}: {hud.orbs}
        </div>
        {hud.hasShield && (
          <div className="bg-cyan-950 border border-cyan-500 px-2 py-1 text-cyan-300 flex items-center gap-1">
            <Shield className="w-3.5 h-3.5" />
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={() => {
            soundEngine.playUiClick();
            setPaused((p) => !p);
          }}
          aria-label={pauseLabel}
          className="min-h-[34px] px-2.5 py-1 bg-[#19131c] hover:bg-[#241b29] border border-[#3d2e39] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Pause className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            soundEngine.playUiClick();
            handleRestart();
          }}
          className="min-h-[34px] px-2.5 sm:px-3 py-1 bg-[#19131c] hover:bg-[#241b29] border border-[#3d2e39] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t.restart}</span>
        </button>
      </div>
    </div>
  );

  const stageArea = (
    <div
      ref={arenaBoxRef}
      className="relative flex-1 min-h-0 w-full flex items-center justify-center p-1.5 sm:p-3 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        width={VIEW_W}
        height={VIEW_H}
        style={
          fittedSize.width && fittedSize.height
            ? { width: fittedSize.width, height: fittedSize.height }
            : undefined
        }
        onPointerDown={(e) => {
          if (hud.crashed || paused) return;
          swipeStartRef.current = { id: e.pointerId, y: e.clientY, handled: false };
        }}
        onPointerMove={(e) => {
          const st = swipeStartRef.current;
          if (!st || st.id !== e.pointerId || st.handled || hud.crashed || paused) return;
          const dy = e.clientY - st.y;
          if (dy > 24) {
            st.handled = true;
            triggerSlide(true);
          } else if (dy < -22) {
            st.handled = true;
            triggerJump();
          }
        }}
        onPointerUp={(e) => {
          const st = swipeStartRef.current;
          if (st && st.id === e.pointerId && !st.handled && !hud.crashed && !paused) {
            triggerJump();
          }
          inputRef.current.duckHeld = false;
          swipeStartRef.current = null;
        }}
        onPointerCancel={() => {
          inputRef.current.duckHeld = false;
          swipeStartRef.current = null;
        }}
        className="block max-w-full max-h-full aspect-[860/440] border border-[#382631] shadow-2xl touch-none"
      />

      {(hud.speedAlert || hud.stageAlert) && !hud.crashed && !paused && (
        <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 bg-red-900/95 border border-red-400 px-4 py-1 text-xs font-bold tracking-wider text-white">
          {hud.stageAlert
            ? `${t.stageLabel} ${hud.stageIdx + 1}/${RUNNER_SECTORS.length}`
            : `${t.runner.speedUpAlert} x${hud.speedMult.toFixed(1)}`}
        </div>
      )}

      {showTouchControls && !ds.active && !hud.crashed && !paused && (
        <div
          className={`absolute inset-x-4 flex items-center justify-between pointer-events-none ${
            layout === 'tablet' ? 'bottom-5 px-2' : isLandscapePhone ? 'bottom-3' : 'bottom-4'
          }`}
        >
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerSlide(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              inputRef.current.duckHeld = false;
            }}
            onPointerCancel={() => {
              inputRef.current.duckHeld = false;
            }}
            onPointerLeave={() => {
              inputRef.current.duckHeld = false;
            }}
            className={`pointer-events-auto bg-black/80 active:bg-purple-900 border border-zinc-600 text-xs font-bold text-white touch-none ${
              layout === 'tablet' ? 'min-w-[116px] min-h-[60px]' : 'min-w-[92px] min-h-[54px]'
            }`}
          >
            {t.runner.duck}
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerJump();
            }}
            className={`pointer-events-auto bg-red-900/90 active:bg-red-700 border border-red-500 text-xs font-bold text-white touch-none ${
              layout === 'tablet' ? 'min-w-[116px] min-h-[60px]' : 'min-w-[92px] min-h-[54px]'
            }`}
          >
            {t.runner.jump}
          </button>
        </div>
      )}

      {hud.crashed && !paused && (
        <div className="absolute inset-0 z-20 bg-black/80 flex items-center justify-center p-3">
          <div
            ref={endModalRef}
            className="max-w-sm w-full bg-[#110c12] border border-red-800/70 p-4 sm:p-6 text-center space-y-3 max-h-full overflow-y-auto"
          >
            <h2 className="font-display text-xl sm:text-2xl text-red-400">{t.runner.crashedTitle}</h2>
            <div className="font-mono-tabular text-xs sm:text-sm text-zinc-200 space-y-1">
              <div>
                {t.runner.distance}: <span className="text-amber-300 font-bold">{hud.distance}m</span>
              </div>
              <div>
                {t.runner.speed}: x{hud.speedMult.toFixed(1)} · {t.runner.orbs}: {hud.orbs}
              </div>
            </div>
            {(!ds.active || ds.externalDisplayActive) && (
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onBack();
                  }}
                  className="min-h-[40px] px-4 py-2 bg-[#1a141d] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {t.backHub}
                </button>
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    handleRestart();
                  }}
                  className="min-h-[40px] px-5 py-2 bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-semibold text-white cursor-pointer"
                >
                  {t.restart}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {!ds.active && (
        <MinigamePauseModal
          open={paused}
          title={t.cards.endless_runner.title}
          pauseHeading={pauseLabel}
          resumeLabel={resumeLabel}
          restartLabel={t.restart}
          backHubLabel={t.backHub}
          onResume={() => setPaused(false)}
          onRestart={handleRestart}
          onBackHub={onBack}
        />
      )}
    </div>
  );

  if (ds.active) {
    return (
      <div
        className={`relative w-full h-[100dvh] bg-[#060609] flex ${
          !ds.externalDisplayActive && ds.orientation === 'horizontal' ? 'flex-row' : 'flex-col'
        } overflow-hidden select-none`}
      >
        <div
          style={
            ds.externalDisplayActive
              ? { width: '100%', height: '100%' }
              : ds.orientation === 'horizontal'
                ? { width: ds.topPanePx, height: '100%' }
                : { height: ds.topPanePx, width: '100%' }
          }
          className="shrink-0 flex flex-col overflow-hidden"
        >
          {headerBar}
          {stageArea}
        </div>
        {!ds.externalDisplayActive && (
          <>
            <div
              style={
                ds.orientation === 'horizontal'
                  ? { width: ds.hingePx, height: '100%' }
                  : { height: ds.hingePx, width: '100%' }
              }
              className="shrink-0 bg-[#040406] border-y border-zinc-900"
            />
            <div
              style={
                ds.orientation === 'horizontal'
                  ? { width: ds.bottomPanePx, height: '100%' }
                  : { height: ds.bottomPanePx, width: '100%' }
              }
              className={`shrink-0 bg-[#0b0910] ${
                ds.orientation === 'horizontal' ? 'border-l border-[#261e2b]' : ''
              } p-3 flex flex-col gap-3 overflow-y-auto`}
            >
              <div className="grid grid-cols-4 gap-2 text-center font-mono-tabular text-xs shrink-0">
                <div className="bg-[#15111b] border border-[#302438] p-2">
                  <div className="text-[10px] text-zinc-400 uppercase">{t.runner.distance}</div>
                  <div className="text-sm font-bold text-amber-300">{hud.distance}m</div>
                </div>
                <div className="bg-[#15111b] border border-[#302438] p-2">
                  <div className="text-[10px] text-zinc-400 uppercase">{t.runner.speed}</div>
                  <div className="text-sm font-bold text-cyan-300">x{hud.speedMult.toFixed(1)}</div>
                </div>
                <div className="bg-[#15111b] border border-[#302438] p-2">
                  <div className="text-[10px] text-zinc-400 uppercase">{t.runner.orbs}</div>
                  <div className="text-sm font-bold text-amber-200">{hud.orbs}</div>
                </div>
                <div className="bg-[#15111b] border border-[#302438] p-2">
                  <div className="text-[10px] text-zinc-400 uppercase">Status</div>
                  <div className="text-[11px] font-bold text-purple-300 truncate">
                    {hud.hasShield ? 'SHIELD' : hud.magnetActive ? 'MAGNET' : '2.5D'}
                  </div>
                </div>
              </div>

              {hud.crashed && !paused ? (
                <div className="flex-1 min-h-[110px] grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onBack();
                    }}
                    className="w-full h-full bg-[#1a141d] hover:bg-[#241b29] border-2 border-zinc-600 text-zinc-100 font-display text-base flex items-center justify-center cursor-pointer"
                  >
                    {t.backHub}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      handleRestart();
                    }}
                    className="w-full h-full bg-red-900/95 hover:bg-red-800 border-2 border-red-400 text-white font-display text-base flex items-center justify-center cursor-pointer"
                  >
                    {t.restart}
                  </button>
                </div>
              ) : (
                <div className="flex-1 min-h-[110px] grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (!hud.crashed && !paused) triggerSlide(true);
                    }}
                    onPointerUp={() => {
                      inputRef.current.duckHeld = false;
                    }}
                    onPointerCancel={() => {
                      inputRef.current.duckHeld = false;
                    }}
                    onPointerLeave={() => {
                      inputRef.current.duckHeld = false;
                    }}
                    className="w-full h-full bg-indigo-950/80 active:bg-purple-800 border-2 border-indigo-500/75 text-white font-display text-lg tracking-wider flex flex-col items-center justify-center gap-1 touch-none cursor-pointer"
                  >
                    <span>{t.runner.duck}</span>
                    <span className="text-[11px] font-mono-tabular text-indigo-200/80">1-TAP SLIDE (↓)</span>
                  </button>

                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (!hud.crashed && !paused) triggerJump();
                    }}
                    className="w-full h-full bg-red-950/90 active:bg-red-700 border-2 border-red-500 text-white font-display text-lg tracking-wider flex flex-col items-center justify-center gap-1 touch-none cursor-pointer"
                  >
                    <span>{t.runner.jump}</span>
                    <span className="text-[11px] font-mono-tabular text-red-200/80">DOUBLE JUMP (↑)</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        <MinigamePauseModal
          open={paused}
          title={t.cards.endless_runner.title}
          pauseHeading={pauseLabel}
          resumeLabel={resumeLabel}
          restartLabel={t.restart}
          backHubLabel={t.backHub}
          onResume={() => setPaused(false)}
          onRestart={handleRestart}
          onBackHub={onBack}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-[100dvh] bg-[#060609] flex flex-col overflow-hidden select-none pb-[env(safe-area-inset-bottom)]">
      {headerBar}
      {stageArea}
    </div>
  );
};
