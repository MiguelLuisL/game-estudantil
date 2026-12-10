import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Crosshair, Pause, RotateCcw, Trophy } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { MinigameBundle } from '../../i18n/minigameTranslations';
import { ControlMode } from '../../types/game';
import { useDualScreen, useViewportLayout } from '../../utils/deviceLayout';
import {
  GamepadButtonTracker,
  getActiveGamepad,
  useAspectFitBox,
  useGamepadConnected,
} from '../../utils/gamepad';
import {
  publishDualScreenState,
  readLastDualScreenState,
  subscribeDualScreenCommands,
} from '../../utils/dualScreenBridge';
import { useGamepadNav } from '../../utils/useGamepadNav';
import { MinigamePauseModal } from './MinigamePauseModal';

interface AngryHauntGameProps {
  t: MinigameBundle;
  controlMode?: ControlMode;
  pauseLabel?: string;
  resumeLabel?: string;
  onBack: () => void;
  onRecordScore: (score: number) => void;
}

const W = 900;
const H = 480;
const GROUND_Y = 420;
const SLING_X = 165;
const SLING_Y = 315;
const GRAVITY = 560;

type BirdType = 'crimson' | 'split' | 'heavy' | 'bomb';
type MaterialType = 'wood' | 'stone' | 'glass' | 'tnt';

interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  mat: MaterialType;
  hp: number;
  maxHp: number;
}

interface MaskTarget {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  alive: boolean;
}

interface Projectile {
  type: BirdType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  active: boolean;
  abilityUsed: boolean;
  ttl: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

interface StageDef {
  birds: BirdType[];
  blocks: Omit<Block, 'vx' | 'vy' | 'maxHp'>[];
  targets: Omit<MaskTarget, 'vx' | 'vy' | 'alive'>[];
}

const STAGES: StageDef[] = [
  {
    birds: ['crimson', 'split', 'crimson', 'heavy'],
    blocks: [
      { x: 590, y: GROUND_Y - 80, w: 22, h: 80, mat: 'wood', hp: 55 },
      { x: 690, y: GROUND_Y - 80, w: 22, h: 80, mat: 'wood', hp: 55 },
      { x: 580, y: GROUND_Y - 102, w: 142, h: 22, mat: 'wood', hp: 60 },
      { x: 625, y: GROUND_Y - 155, w: 18, h: 53, mat: 'glass', hp: 28 },
      { x: 668, y: GROUND_Y - 155, w: 18, h: 53, mat: 'glass', hp: 28 },
      { x: 616, y: GROUND_Y - 175, w: 80, h: 20, mat: 'wood', hp: 50 },
    ],
    targets: [
      { x: 650, y: GROUND_Y - 22, r: 20, hp: 32 },
      { x: 656, y: GROUND_Y - 122, r: 18, hp: 28 },
    ],
  },
  {
    birds: ['split', 'heavy', 'bomb', 'crimson'],
    blocks: [
      { x: 540, y: GROUND_Y - 75, w: 24, h: 75, mat: 'stone', hp: 95 },
      { x: 620, y: GROUND_Y - 75, w: 24, h: 75, mat: 'wood', hp: 55 },
      { x: 700, y: GROUND_Y - 75, w: 24, h: 75, mat: 'stone', hp: 95 },
      { x: 534, y: GROUND_Y - 96, w: 196, h: 21, mat: 'wood', hp: 65 },
      { x: 586, y: GROUND_Y - 40, w: 32, h: 40, mat: 'tnt', hp: 18 },
      { x: 560, y: GROUND_Y - 156, w: 20, h: 60, mat: 'glass', hp: 26 },
      { x: 680, y: GROUND_Y - 156, w: 20, h: 60, mat: 'glass', hp: 26 },
      { x: 552, y: GROUND_Y - 176, w: 158, h: 20, mat: 'wood', hp: 55 },
    ],
    targets: [
      { x: 672, y: GROUND_Y - 20, r: 19, hp: 30 },
      { x: 625, y: GROUND_Y - 116, r: 19, hp: 30 },
      { x: 625, y: GROUND_Y - 196, r: 17, hp: 25 },
    ],
  },
  {
    birds: ['heavy', 'bomb', 'split', 'crimson', 'bomb'],
    blocks: [
      { x: 500, y: GROUND_Y - 88, w: 24, h: 88, mat: 'stone', hp: 100 },
      { x: 590, y: GROUND_Y - 88, w: 24, h: 88, mat: 'stone', hp: 100 },
      { x: 494, y: GROUND_Y - 110, w: 126, h: 22, mat: 'stone', hp: 110 },
      { x: 680, y: GROUND_Y - 88, w: 22, h: 88, mat: 'wood', hp: 60 },
      { x: 775, y: GROUND_Y - 88, w: 22, h: 88, mat: 'stone', hp: 100 },
      { x: 674, y: GROUND_Y - 110, w: 130, h: 22, mat: 'wood', hp: 60 },
      { x: 628, y: GROUND_Y - 44, w: 36, h: 44, mat: 'tnt', hp: 18 },
      { x: 525, y: GROUND_Y - 175, w: 18, h: 65, mat: 'glass', hp: 28 },
      { x: 575, y: GROUND_Y - 175, w: 18, h: 65, mat: 'glass', hp: 28 },
      { x: 516, y: GROUND_Y - 195, w: 86, h: 20, mat: 'wood', hp: 50 },
    ],
    targets: [
      { x: 556, y: GROUND_Y - 20, r: 19, hp: 35 },
      { x: 736, y: GROUND_Y - 20, r: 19, hp: 35 },
      { x: 556, y: GROUND_Y - 130, r: 18, hp: 30 },
      { x: 736, y: GROUND_Y - 130, r: 18, hp: 30 },
    ],
  },
  {
    birds: ['split', 'bomb', 'heavy', 'bomb', 'crimson'],
    blocks: [
      { x: 490, y: GROUND_Y - 82, w: 22, h: 82, mat: 'stone', hp: 105 },
      { x: 575, y: GROUND_Y - 82, w: 22, h: 82, mat: 'wood', hp: 60 },
      { x: 484, y: GROUND_Y - 102, w: 118, h: 20, mat: 'stone', hp: 100 },
      { x: 660, y: GROUND_Y - 82, w: 22, h: 82, mat: 'wood', hp: 60 },
      { x: 750, y: GROUND_Y - 82, w: 22, h: 82, mat: 'stone', hp: 105 },
      { x: 654, y: GROUND_Y - 102, w: 124, h: 20, mat: 'stone', hp: 100 },
      { x: 608, y: GROUND_Y - 40, w: 36, h: 40, mat: 'tnt', hp: 16 },
      { x: 520, y: GROUND_Y - 172, w: 20, h: 70, mat: 'glass', hp: 28 },
      { x: 700, y: GROUND_Y - 172, w: 20, h: 70, mat: 'glass', hp: 28 },
      { x: 512, y: GROUND_Y - 194, w: 218, h: 22, mat: 'wood', hp: 68 },
      { x: 590, y: GROUND_Y - 252, w: 18, h: 58, mat: 'glass', hp: 26 },
      { x: 635, y: GROUND_Y - 252, w: 18, h: 58, mat: 'glass', hp: 26 },
      { x: 582, y: GROUND_Y - 272, w: 80, h: 20, mat: 'wood', hp: 50 },
    ],
    targets: [
      { x: 540, y: GROUND_Y - 20, r: 19, hp: 34 },
      { x: 715, y: GROUND_Y - 20, r: 19, hp: 34 },
      { x: 620, y: GROUND_Y - 124, r: 20, hp: 36 },
      { x: 620, y: GROUND_Y - 214, r: 18, hp: 30 },
    ],
  },
];

const BIRD_COLORS: Record<BirdType, string> = {
  crimson: '#e11d48',
  split: '#38bdf8',
  heavy: '#94a3b8',
  bomb: '#f97316',
};

export const AngryHauntGame: React.FC<AngryHauntGameProps> = ({
  t,
  controlMode,
  pauseLabel = 'Pause',
  resumeLabel = 'Resume',
  onBack,
  onRecordScore,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arenaBoxRef = useRef<HTMLDivElement | null>(null);
  const endModalRef = useRef<HTMLDivElement | null>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const [runSeed, setRunSeed] = useState(0);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const [hud, setHud] = useState({
    score: 0,
    targetsLeft: 0,
    birdsLeft: 0,
    inFlight: false,
    status: 'playing' as 'playing' | 'won' | 'lost',
  });
  const [autoNextSec, setAutoNextSec] = useState<number | null>(null);
  const onRecordScoreRef = useRef(onRecordScore);
  onRecordScoreRef.current = onRecordScore;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  const { layout } = useViewportLayout();
  const ds = useDualScreen();
  const gamepadConnected = useGamepadConnected();
  const showTouchControls = controlMode === 'touch';
  const fittedSize = useAspectFitBox(arenaBoxRef, W / H, layout === 'smartphone' ? 6 : 14);

  const dragRef = useRef<{ dragging: boolean; x: number; y: number }>({
    dragging: false,
    x: SLING_X,
    y: SLING_Y,
  });
  const gpAimRef = useRef<{ active: boolean; launchAngle: number; power: number }>({
    active: gamepadConnected,
    launchAngle: -0.58,
    power: 78,
  });
  const abilityTapRef = useRef(false);

  useEffect(() => {
    if (gamepadConnected) gpAimRef.current.active = true;
  }, [gamepadConnected]);

  useEffect(() => {
    if (paused) {
      dragRef.current = { dragging: false, x: SLING_X, y: SLING_Y };
      abilityTapRef.current = false;
    }
  }, [paused]);

  const handleRestart = useCallback(() => {
    setAutoNextSec(null);
    setPaused(false);
    setRunSeed((s) => s + 1);
  }, []);

  const handleNextStage = useCallback(() => {
    setAutoNextSec(null);
    setPaused(false);
    setStageIdx((s) => Math.min(STAGES.length - 1, s + 1));
    setRunSeed((s) => s + 1);
  }, []);

  // Automatically advance to the next stage whenever the current stage is cleared
  useEffect(() => {
    if (hud.status !== 'won' || paused || stageIdx >= STAGES.length - 1) {
      setAutoNextSec(null);
      return;
    }
    setAutoNextSec(3);
  }, [hud.status, paused, stageIdx]);

  useEffect(() => {
    if (autoNextSec === null || autoNextSec <= 0 || paused) return;
    const timer = window.setTimeout(() => {
      setAutoNextSec((s) => (s !== null && s > 0 ? s - 1 : s));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [autoNextSec, paused]);

  useEffect(() => {
    if (autoNextSec === 0 && !paused) {
      handleNextStage();
    }
  }, [autoNextSec, paused, handleNextStage]);

  useGamepadNav({
    active: hud.status !== 'playing' && !paused,
    containerRef: endModalRef,
    onBack,
    onStart: hud.status === 'won' && stageIdx < STAGES.length - 1 ? handleNextStage : handleRestart,
  });

  useEffect(() => {
    return subscribeDualScreenCommands((cmd) => {
      if (cmd.type !== 'minigame_action' || cmd.minigame !== 'angry_haunt') return;
      if (cmd.action === 'pause') {
        setPaused((p) => !p);
      } else if (cmd.action === 'restart') {
        handleRestart();
      } else if (cmd.action === 'back') {
        onBackRef.current();
      } else if (cmd.action === 'stage' && typeof cmd.value === 'number') {
        const nextIdx = Math.max(0, Math.min(STAGES.length - 1, Math.floor(cmd.value)));
        setAutoNextSec(null);
        setStageIdx(nextIdx);
        setPaused(false);
        setRunSeed((s) => s + 1);
      } else if (cmd.action === 'ability') {
        abilityTapRef.current = true;
      }
    });
  }, [handleRestart]);

  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    const lang = readLastDualScreenState()?.language ?? 'pt-PT';
    publishDualScreenState({
      ts: Date.now(),
      language: lang,
      screen: 'MINIGAME_PLAY',
      minigame: {
        id: 'angry_haunt',
        paused,
        ended: hud.status !== 'playing',
        title: t.cards.angry_haunt.title,
        angryStageIdx: stageIdx,
        angryInFlight: hud.inFlight && hud.status === 'playing',
        stats: [
          { label: t.angry.score, value: String(hud.score), tone: 'amber' },
          { label: t.angry.targets, value: String(hud.targetsLeft), tone: 'rose' },
          { label: t.angry.birdsLeft, value: String(hud.birdsLeft), tone: 'cyan' },
        ],
      },
    });
  }, [ds.externalDisplayActive, hud, paused, stageIdx, t]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const def = STAGES[stageIdx];
    const birdQueue: BirdType[] = [...def.birds];
    const blocks: Block[] = def.blocks.map((b) => ({ ...b, vx: 0, vy: 0, maxHp: b.hp }));
    const targets: MaskTarget[] = def.targets.map((tg) => ({ ...tg, vx: 0, vy: 0, alive: true }));
    const projectiles: Projectile[] = [];
    const particles: Particle[] = [];

    dragRef.current = { dragging: false, x: SLING_X, y: SLING_Y };
    abilityTapRef.current = false;
    setHud({
      score: 0,
      targetsLeft: targets.length,
      birdsLeft: birdQueue.length,
      inFlight: false,
      status: 'playing',
    });

    let score = 0;
    let status: 'playing' | 'won' | 'lost' = 'playing';
    let settleTimer = 0;
    let impactSoundCooldown = 0;

    const spawnBurst = (x: number, y: number, color: string, count = 12, speed = 170) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.3 + Math.random() * 0.7) * speed;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 45,
          color,
          size: 3 + Math.random() * 4,
          life: 0.7,
        });
      }
    };

    const explodeAt = (ex: number, ey: number, radius: number, power: number) => {
      settleTimer = 0;
      soundEngine.playHitDamage();
      spawnBurst(ex, ey, '#fb923c', 26, 280);
      blocks.forEach((b) => {
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        const d = Math.hypot(cx - ex, cy - ey);
        if (d < radius) {
          const factor = 1 - d / radius;
          b.hp -= power * factor;
          const ang = Math.atan2(cy - ey, cx - ex);
          b.vx += Math.cos(ang) * 260 * factor;
          b.vy += Math.sin(ang) * 260 * factor - 80;
        }
      });
      targets.forEach((tg) => {
        if (!tg.alive) return;
        const d = Math.hypot(tg.x - ex, tg.y - ey);
        if (d < radius) {
          tg.hp -= power * (1 - d / radius);
        }
      });
    };

    const triggerAbility = () => {
      const flying = projectiles.find((p) => p.active && !p.abilityUsed);
      if (!flying) return;
      flying.abilityUsed = true;
      if (flying.type === 'split') {
        soundEngine.playTetrisRotate();
        [-0.22, 0.22].forEach((angOff) => {
          const spd = Math.hypot(flying.vx, flying.vy);
          const ang = Math.atan2(flying.vy, flying.vx) + angOff;
          projectiles.push({
            type: 'split',
            x: flying.x,
            y: flying.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 11,
            active: true,
            abilityUsed: true,
            ttl: 4.5,
          });
        });
      } else if (flying.type === 'heavy') {
        soundEngine.playTetrisDrop();
        flying.vx *= 0.25;
        flying.vy = Math.max(flying.vy, 620);
      } else if (flying.type === 'bomb') {
        explodeAt(flying.x, flying.y, 130, 115);
        flying.active = false;
      } else {
        soundEngine.playRunnerJump(true);
        flying.vx *= 1.38;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (!e.repeat && (status === 'playing' || pausedRef.current)) {
          setPaused((p) => !p);
        }
      } else if (e.code === 'Space' && !e.repeat && !pausedRef.current && status === 'playing') {
        e.preventDefault();
        abilityTapRef.current = true;
      }
    };
    const onBlur = () => {
      dragRef.current = { dragging: false, x: SLING_X, y: SLING_Y };
      abilityTapRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);

    const gpTracker = new GamepadButtonTracker();
    let lastTime = performance.now();
    let lastHudSync = 0;
    let terminalHudSynced = false;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;

      const pad = getActiveGamepad();
      if (pad) {
        if (gpTracker.justPressed(pad, 9)) {
          soundEngine.playUiClick();
          setPaused((p) => !p);
        }
        if (!pausedRef.current && status === 'playing') {
          if (gpTracker.justPressed(pad, 4)) {
            soundEngine.playUiClick();
            setStageIdx((s) => (s - 1 + STAGES.length) % STAGES.length);
            setRunSeed((r) => r + 1);
          } else if (gpTracker.justPressed(pad, 5)) {
            soundEngine.playUiClick();
            setStageIdx((s) => (s + 1) % STAGES.length);
            setRunSeed((r) => r + 1);
          } else if (gpTracker.justPressed(pad, 2)) {
            soundEngine.playUiClick();
            setRunSeed((r) => r + 1);
          }

          const anyFlyingNow = projectiles.some((p) => p.active);
          if (!anyFlyingNow && birdQueue.length > 0 && !dragRef.current.dragging) {
            const axX = Math.abs(pad.axes[0] ?? 0) > 0.2 ? pad.axes[0] : Math.abs(pad.axes[2] ?? 0) > 0.2 ? pad.axes[2] : 0;
            const axY = Math.abs(pad.axes[1] ?? 0) > 0.2 ? pad.axes[1] : Math.abs(pad.axes[3] ?? 0) > 0.2 ? pad.axes[3] : 0;
            const dUp = gpTracker.isHeld(pad, 12);
            const dDown = gpTracker.isHeld(pad, 13);
            const dLeft = gpTracker.isHeld(pad, 14);
            const dRight = gpTracker.isHeld(pad, 15);

            const aimDeltaY = dUp ? -1 : dDown ? 1 : axY;
            const aimDeltaX = dLeft ? -1 : dRight ? 1 : axX;

            if (Math.abs(aimDeltaY) > 0.15 || Math.abs(aimDeltaX) > 0.15) {
              gpAimRef.current.active = true;
              // Up raises arc (more negative launchAngle), Right increases power
              gpAimRef.current.launchAngle = Math.max(
                -1.36,
                Math.min(-0.08, gpAimRef.current.launchAngle + aimDeltaY * 1.45 * dt)
              );
              gpAimRef.current.power = Math.max(
                36,
                Math.min(95, gpAimRef.current.power + aimDeltaX * 62 * dt)
              );
            }

            if (gpTracker.justPressed(pad, 0) || gpTracker.justPressed(pad, 7)) {
              gpAimRef.current.active = true;
              const type = birdQueue.shift()!;
              settleTimer = 0;
              soundEngine.playSlingshotLaunch();
              const vx = Math.cos(gpAimRef.current.launchAngle) * gpAimRef.current.power * 6.8;
              const vy = Math.sin(gpAimRef.current.launchAngle) * gpAimRef.current.power * 6.8;
              projectiles.push({
                type,
                x: SLING_X,
                y: SLING_Y,
                vx,
                vy,
                r: type === 'heavy' ? 19 : 14,
                active: true,
                abilityUsed: false,
                ttl: 6.5,
              });
            }
          } else if (anyFlyingNow) {
            if (gpTracker.justPressed(pad, 0) || gpTracker.justPressed(pad, 7)) {
              abilityTapRef.current = true;
            }
          }
        }
      }

      if (!pausedRef.current) {
        if (impactSoundCooldown > 0) impactSoundCooldown -= dt;

        if (abilityTapRef.current) {
          abilityTapRef.current = false;
          triggerAbility();
        }

      // Update projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        if (!p.active) continue;
        p.ttl -= dt;
        p.vy += GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.y + p.r >= GROUND_Y) {
          p.y = GROUND_Y - p.r;
          p.vy *= -0.45;
          p.vx *= 0.72;
          if (Math.abs(p.vy) < 40 && Math.abs(p.vx) < 30) {
            if (p.type === 'bomb' && !p.abilityUsed) {
              explodeAt(p.x, p.y, 125, 110);
              p.abilityUsed = true;
            }
            p.active = false;
          }
        }
        if (p.x > W + 80 || p.x < -80 || p.ttl <= 0) {
          p.active = false;
        }

        // Collide projectile vs blocks (with minimum-penetration separation)
        for (let bIdx = blocks.length - 1; bIdx >= 0; bIdx--) {
          if (!p.active) break;
          const b = blocks[bIdx];
          const closestX = Math.max(b.x, Math.min(p.x, b.x + b.w));
          const closestY = Math.max(b.y, Math.min(p.y, b.y + b.h));
          const dx = p.x - closestX;
          const dy = p.y - closestY;
          const distSq = dx * dx + dy * dy;
          if (distSq < p.r * p.r) {
            const speed = Math.hypot(p.vx, p.vy);
            const massMult = p.type === 'heavy' ? 1.8 : p.type === 'crimson' ? 1.15 : 0.95;
            const dmg = (speed / 12) * massMult;
            b.hp -= dmg;
            b.vx += p.vx * 0.42;
            b.vy += p.vy * 0.35;

            if (distSq > 0.0001) {
              const d = Math.sqrt(distSq);
              const nx = dx / d;
              const ny = dy / d;
              p.x += nx * (p.r - d + 0.5);
              p.y += ny * (p.r - d + 0.5);
              const vn = p.vx * nx + p.vy * ny;
              if (vn < 0) {
                p.vx -= 1.45 * vn * nx;
                p.vy -= 1.45 * vn * ny;
              }
              p.vx *= 0.78;
              p.vy *= 0.78;
            } else {
              p.vx *= -0.5;
              p.vy *= -0.45;
              p.x -= Math.sign(p.vx || 1) * (p.r * 0.5);
            }

            if (p.type === 'bomb' && !p.abilityUsed) {
              p.abilityUsed = true;
              explodeAt(p.x, p.y, 130, 115);
              p.active = false;
            } else if (impactSoundCooldown <= 0) {
              impactSoundCooldown = 0.06;
              const sndMat = b.mat === 'tnt' ? 'wood' : b.mat;
              soundEngine.playPhysicsImpact(sndMat, Math.min(1, speed / 500));
            }
            spawnBurst(closestX, closestY, b.mat === 'glass' ? '#bae6fd' : '#a16207', 6, 120);
          }
        }

        // Collide projectile vs targets
        targets.forEach((tg) => {
          if (!tg.alive) return;
          const dist = Math.hypot(p.x - tg.x, p.y - tg.y);
          if (dist < p.r + tg.r) {
            const speed = Math.hypot(p.vx, p.vy);
            tg.hp -= Math.max(18, speed / 9);
            tg.vx += p.vx * 0.4;
            tg.vy += p.vy * 0.4;
            p.vx *= 0.65;
          }
        });
      }

      // Block physics + settling + crush damage
      for (let i = blocks.length - 1; i >= 0; i--) {
        const b = blocks[i];
        b.vy += GRAVITY * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= Math.pow(0.25, dt);

        if (b.y + b.h >= GROUND_Y) {
          if (b.vy > 180) {
            b.hp -= (b.vy - 180) * 0.08;
            if (impactSoundCooldown <= 0) {
              impactSoundCooldown = 0.08;
              soundEngine.playPhysicsImpact(b.mat === 'tnt' ? 'wood' : b.mat, 0.5);
            }
          }
          b.y = GROUND_Y - b.h;
          b.vy = 0;
        }

        // Stack support against other blocks
        for (let j = 0; j < blocks.length; j++) {
          if (i === j) continue;
          const o = blocks[j];
          const horizOverlap = b.x < o.x + o.w - 4 && b.x + b.w > o.x + 4;
          if (horizOverlap && b.vy >= 0 && b.y + b.h >= o.y && b.y + b.h <= o.y + 24 && b.y < o.y) {
            if (b.vy > 190) {
              o.hp -= b.vy * 0.07;
              b.hp -= b.vy * 0.04;
            }
            b.y = o.y - b.h;
            b.vy = 0;
          }
        }

        // Block hitting targets
        targets.forEach((tg) => {
          if (!tg.alive) return;
          if (
            tg.x + tg.r > b.x &&
            tg.x - tg.r < b.x + b.w &&
            tg.y + tg.r > b.y &&
            tg.y - tg.r < b.y + b.h
          ) {
            const spd = Math.hypot(b.vx, b.vy);
            if (spd > 85) tg.hp -= spd * 0.16;
          }
        });

        if (b.hp <= 0) {
          if (b.mat === 'tnt') {
            blocks.splice(i, 1);
            explodeAt(b.x + b.w / 2, b.y + b.h / 2, 135, 115);
          } else {
            soundEngine.playPhysicsImpact(b.mat, 0.85);
            spawnBurst(
              b.x + b.w / 2,
              b.y + b.h / 2,
              b.mat === 'glass' ? '#7dd3fc' : b.mat === 'stone' ? '#94a3b8' : '#b45309',
              10,
              150
            );
            score += b.mat === 'stone' ? 120 : 80;
            blocks.splice(i, 1);
          }
        }
      }

      // Target gravity & defeat check
      targets.forEach((tg) => {
        if (!tg.alive) return;
        tg.vy += GRAVITY * dt;
        tg.x += tg.vx * dt;
        tg.y += tg.vy * dt;
        tg.vx *= Math.pow(0.2, dt);

        if (tg.y + tg.r >= GROUND_Y) {
          if (tg.vy > 170) tg.hp -= (tg.vy - 170) * 0.12;
          tg.y = GROUND_Y - tg.r;
          tg.vy = 0;
        }
        for (const b of blocks) {
          if (tg.x + tg.r > b.x + 2 && tg.x - tg.r < b.x + b.w - 2 && tg.vy >= 0 && tg.y + tg.r >= b.y && tg.y + tg.r <= b.y + 18) {
            tg.y = b.y - tg.r;
            tg.vy = 0;
          }
        }

        tg.x = Math.max(tg.r, tg.x);
        if (tg.hp <= 0 || tg.x > W + 40) {
          tg.alive = false;
          score += 500;
          soundEngine.playTargetPop();
          spawnBurst(tg.x, tg.y, '#e2e8f0', 14, 190);
        }
      });

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 360 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }

      // Check win / fail state after projectiles and collapsing debris finish settling
      const anyFlying = projectiles.some((p) => p.active);
      const anyDebrisMoving =
        blocks.some((b) => Math.hypot(b.vx, b.vy) > 22) ||
        targets.some((tg) => tg.alive && Math.hypot(tg.vx, tg.vy) > 22);
      if (anyFlying || anyDebrisMoving) {
        settleTimer = 0;
      } else {
        settleTimer += dt;
      }

      const targetsLeft = targets.filter((tg) => tg.alive).length;
      if (status === 'playing') {
        if (targetsLeft === 0) {
          status = 'won';
          score += birdQueue.length * 1000;
          soundEngine.playMinigameVictory();
          onRecordScoreRef.current(score);
        } else if (!anyFlying && birdQueue.length === 0 && settleTimer > 1.25) {
          status = 'lost';
          soundEngine.playMinigameFail();
        }
      }
      }

      const anyFlying = projectiles.some((p) => p.active);
      const targetsLeft = targets.filter((tg) => tg.alive).length;

      // Render Scene
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#090913');
      bg.addColorStop(1, '#1c1221');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Crescent moon + distant school roof silhouette
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(760, 74, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0c0b16';
      ctx.beginPath();
      ctx.arc(772, 68, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#120d19';
      ctx.fillRect(460, 290, 380, GROUND_Y - 290);
      ctx.beginPath();
      ctx.moveTo(450, 290);
      ctx.lineTo(650, 220);
      ctx.lineTo(850, 290);
      ctx.closePath();
      ctx.fill();

      // Ground
      ctx.fillStyle = '#1f291e';
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.fillStyle = '#365314';
      ctx.fillRect(0, GROUND_Y, W, 6);

      // Waiting birds queued on grass
      birdQueue.slice(1).forEach((bType, idx) => {
        ctx.fillStyle = BIRD_COLORS[bType];
        ctx.beginPath();
        ctx.arc(105 - idx * 30, GROUND_Y - 13, 12, 0, Math.PI * 2);
        ctx.fill();
      });

      // Slingshot Back Fork
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(SLING_X, GROUND_Y);
      ctx.lineTo(SLING_X, SLING_Y + 34);
      ctx.lineTo(SLING_X + 14, SLING_Y - 4);
      ctx.stroke();

      // Current bird loaded in slingshot (when none flying)
      const currentBird = !anyFlying && status === 'playing' ? birdQueue[0] : null;
      const gpStretch =
        gpAimRef.current.active && !dragRef.current.dragging
          ? {
              x: SLING_X - Math.cos(gpAimRef.current.launchAngle) * gpAimRef.current.power,
              y: SLING_Y - Math.sin(gpAimRef.current.launchAngle) * gpAimRef.current.power,
            }
          : null;
      const birdPos = dragRef.current.dragging
        ? { x: dragRef.current.x, y: dragRef.current.y }
        : gpStretch ?? { x: SLING_X, y: SLING_Y };

      if (currentBird) {
        // Elastic band back
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(SLING_X + 12, SLING_Y - 2);
        ctx.lineTo(birdPos.x, birdPos.y);
        ctx.stroke();

        // Aim trajectory preview while dragging OR using gamepad aim
        if (dragRef.current.dragging || gpStretch) {
          const vx = (SLING_X - birdPos.x) * 6.8;
          const vy = (SLING_Y - birdPos.y) * 6.8;
          ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
          for (let step = 1; step <= 14; step++) {
            const st = step * 0.08;
            const tx = birdPos.x + vx * st;
            const ty = birdPos.y + vy * st + 0.5 * GRAVITY * st * st;
            if (ty > GROUND_Y) break;
            ctx.beginPath();
            ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Loaded spirit orb
        ctx.fillStyle = BIRD_COLORS[currentBird];
        ctx.beginPath();
        ctx.arc(birdPos.x, birdPos.y, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(birdPos.x - 6, birdPos.y - 4, 4, 4);
        ctx.fillRect(birdPos.x + 2, birdPos.y - 4, 4, 4);
      }

      // Slingshot Front Fork & front elastic
      if (currentBird) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(SLING_X - 12, SLING_Y - 2);
        ctx.lineTo(birdPos.x, birdPos.y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(SLING_X, SLING_Y + 34);
      ctx.lineTo(SLING_X - 12, SLING_Y - 4);
      ctx.stroke();

      // Draw Blocks
      blocks.forEach((b) => {
        if (b.mat === 'tnt') {
          ctx.fillStyle = '#b91c1c';
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('TNT', b.x + b.w / 2, b.y + b.h / 2 + 4);
        } else {
          ctx.fillStyle =
            b.mat === 'glass' ? 'rgba(125, 211, 252, 0.55)' : b.mat === 'stone' ? '#64748b' : '#92400e';
          ctx.fillRect(b.x, b.y, b.w, b.h);
          ctx.strokeStyle =
            b.mat === 'glass' ? '#e0f2fe' : b.mat === 'stone' ? '#334155' : '#451a03';
          ctx.lineWidth = 2;
          ctx.strokeRect(b.x, b.y, b.w, b.h);
          // Damage crack
          if (b.hp < b.maxHp * 0.65) {
            ctx.strokeStyle = 'rgba(0,0,0,0.55)';
            ctx.beginPath();
            ctx.moveTo(b.x + 3, b.y + 4);
            ctx.lineTo(b.x + b.w - 4, b.y + b.h - 4);
            ctx.stroke();
          }
        }
      });

      // Draw Haunted Mask Targets
      targets.forEach((tg) => {
        if (!tg.alive) return;
        ctx.save();
        ctx.translate(tg.x, tg.y);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(0, 0, tg.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9f1239';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Spooky mask eyes & frown
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-6, -3, 3.5, 0, Math.PI * 2);
        ctx.arc(6, -3, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#be123c';
        ctx.beginPath();
        ctx.arc(0, 9, 6, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Draw Active Projectiles
      projectiles.forEach((p) => {
        if (!p.active) return;
        ctx.fillStyle = BIRD_COLORS[p.type];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x - 5, p.y - 4, 3.5, 3.5);
        ctx.fillRect(p.x + 2, p.y - 4, 3.5, 3.5);
      });

      // Particles
      particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      });
      ctx.globalAlpha = 1;

      if (now - lastHudSync > 85 || (status !== 'playing' && !terminalHudSynced)) {
        lastHudSync = now;
        if (status !== 'playing') terminalHudSynced = true;
        setHud({
          score,
          targetsLeft,
          birdsLeft: birdQueue.length,
          inFlight: anyFlying,
          status,
        });
      }

      // Expose launch function safely via canvas dataset closure if dragged & released
      (canvas as unknown as { __launch?: (vx: number, vy: number) => void }).__launch = (
        vx: number,
        vy: number
      ) => {
        if (anyFlying || birdQueue.length === 0 || status !== 'playing') return;
        const type = birdQueue.shift()!;
        settleTimer = 0;
        soundEngine.playSlingshotLaunch();
        projectiles.push({
          type,
          x: SLING_X,
          y: SLING_Y,
          vx,
          vy,
          r: type === 'heavy' ? 19 : 14,
          active: true,
          abilityUsed: false,
          ttl: 6.5,
        });
      };

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [runSeed, stageIdx]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (paused || hud.status !== 'playing') return;
    if (hud.inFlight) {
      abilityTapRef.current = true;
      return;
    }
    const pt = toCanvasCoords(e);
    if (Math.hypot(pt.x - SLING_X, pt.y - SLING_Y) < 95) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = { dragging: true, x: pt.x, y: pt.y };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.dragging) return;
    const pt = toCanvasCoords(e);
    const dx = pt.x - SLING_X;
    const dy = pt.y - SLING_Y;
    const dist = Math.hypot(dx, dy);
    const maxPull = 95;
    if (dist > maxPull) {
      dragRef.current.x = SLING_X + (dx / dist) * maxPull;
      dragRef.current.y = SLING_Y + (dy / dist) * maxPull;
    } else {
      dragRef.current.x = pt.x;
      dragRef.current.y = pt.y;
    }
    soundEngine.playSlingshotStretch();
  };

  const handlePointerUp = () => {
    if (!dragRef.current.dragging) return;
    const vx = (SLING_X - dragRef.current.x) * 6.8;
    const vy = (SLING_Y - dragRef.current.y) * 6.8;
    dragRef.current = { dragging: false, x: SLING_X, y: SLING_Y };
    if (Math.hypot(vx, vy) > 90) {
      const fn = (canvasRef.current as unknown as { __launch?: (vx: number, vy: number) => void })
        ?.__launch;
      fn?.(vx, vy);
    }
  };

  if (ds.active && !ds.externalDisplayActive) {
    const isHorizSplit = ds.orientation === 'horizontal';
    return (
      <div
        className={`relative w-full h-[100dvh] bg-[#07070d] flex ${
          isHorizSplit ? 'flex-row' : 'flex-col'
        } overflow-hidden select-none`}
      >
        {/* Top Screen: Header + Slingshot Arena */}
        <div
          style={isHorizSplit ? { width: ds.topPanePx, height: '100%' } : { height: ds.topPanePx }}
          className="relative shrink-0 flex flex-col overflow-hidden bg-[#07070d]"
        >
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#0e0b14] border-b border-[#31263c] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  onBack();
                }}
                className="min-h-[34px] px-2.5 py-1 bg-[#191321] hover:bg-[#241c30] border border-[#3c2f4d] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t.backHub}
              </button>
              <span className="font-display text-sm text-amber-200 flex items-center gap-1.5 truncate">
                <Crosshair className="w-4 h-4 text-red-400 shrink-0" />
                {t.cards.angry_haunt.title}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  setPaused((p) => !p);
                }}
                aria-label={pauseLabel}
                className="min-h-[34px] px-2.5 py-1 bg-[#191321] hover:bg-[#241c30] border border-[#3c2f4d] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  handleRestart();
                }}
                className="min-h-[34px] px-2.5 py-1 bg-[#191321] hover:bg-[#241c30] border border-[#3c2f4d] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={arenaBoxRef}
            className="relative flex-1 min-h-0 w-full flex items-center justify-center p-1.5 overflow-hidden"
          >
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              style={
                fittedSize.width && fittedSize.height
                  ? { width: fittedSize.width, height: fittedSize.height }
                  : undefined
              }
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="block max-w-full max-h-full aspect-[900/480] border border-[#3b2c49] shadow-2xl touch-none cursor-grab active:cursor-grabbing"
            />

            {hud.status !== 'playing' && !paused && (
              <div className="pointer-events-none absolute inset-0 z-20 bg-black/80 flex items-center justify-center p-3">
                <div className="max-w-sm w-full bg-[#100c16] border border-[#423254] p-4 text-center space-y-2">
                  {hud.status === 'won' && (
                    <div className="flex justify-center text-amber-400">
                      <Trophy className="w-8 h-8" />
                    </div>
                  )}
                  <h2 className="font-display text-xl text-white">
                    {hud.status === 'won' ? t.angry.stageClear : t.angry.stageFail}
                  </h2>
                  <div className="text-sm font-mono-tabular text-amber-300">
                    {t.angry.score}: {hud.score}
                  </div>
                  {autoNextSec !== null && stageIdx < STAGES.length - 1 && (
                    <div className="text-xs font-mono-tabular text-emerald-300">
                      {t.angry.autoNextMsg
                        .replace('{next}', `${stageIdx + 2}`)
                        .replace('{sec}', `${autoNextSec}`)}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Hinge */}
        <div
          style={isHorizSplit ? { width: ds.hingePx, height: '100%' } : { height: ds.hingePx }}
          className={`${isHorizSplit ? 'border-x' : 'border-y'} shrink-0 bg-[#040406] border-zinc-900`}
        />

        {/* Bottom Screen: Stage Switcher + Telemetry + Air Ability Button / Finish Actions */}
        <div
          style={isHorizSplit ? { width: ds.bottomPanePx, height: '100%' } : { height: ds.bottomPanePx }}
          className="shrink-0 bg-[#0a0811] p-2 sm:p-2.5 flex flex-col justify-between gap-1.5 sm:gap-2 overflow-y-auto"
        >
          <div className="grid grid-cols-4 gap-1.5 shrink-0">
            {STAGES.map((_, idx) => (
              <button
                key={idx}
                onClick={() => {
                  soundEngine.playUiClick();
                  setAutoNextSec(null);
                  setStageIdx(idx);
                  setPaused(false);
                  setRunSeed((s) => s + 1);
                }}
                className={`min-h-[38px] px-2 py-1 text-xs border cursor-pointer truncate ${
                  stageIdx === idx
                    ? 'bg-red-900 border-red-500 text-white font-semibold'
                    : 'bg-[#14111b] border-zinc-700 text-zinc-400 hover:text-white'
                }`}
              >
                {t.angry.stage} {idx + 1}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 text-center font-mono-tabular text-xs shrink-0">
            <div className="bg-[#16111e] border border-[#342a40] py-2 px-1 text-amber-300">
              <div className="text-[10px] text-zinc-400">{t.angry.score}</div>
              <div className="text-sm font-bold">{hud.score}</div>
            </div>
            <div className="bg-[#16111e] border border-[#342a40] py-2 px-1 text-rose-300">
              <div className="text-[10px] text-zinc-400">{t.angry.targets}</div>
              <div className="text-sm font-bold">{hud.targetsLeft}</div>
            </div>
            <div className="bg-[#16111e] border border-[#342a40] py-2 px-1 text-cyan-300">
              <div className="text-[10px] text-zinc-400">{t.angry.birdsLeft}</div>
              <div className="text-sm font-bold">{hud.birdsLeft}</div>
            </div>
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
                  onBack();
                }}
                className="min-h-[44px] px-4 py-2 bg-[#1a1523] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
              >
                {t.backHub}
              </button>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  handleRestart();
                }}
                className="min-h-[44px] px-4 py-2 bg-[#1a1523] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
              >
                {t.restart}
              </button>
              {hud.status === 'won' && stageIdx < STAGES.length - 1 && (
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    handleNextStage();
                  }}
                  className="min-h-[44px] px-5 py-2 bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-semibold text-white cursor-pointer"
                >
                  {t.angry.nextStage}
                </button>
              )}
            </div>
          ) : showTouchControls ? (
            <button
              disabled={!hud.inFlight || hud.status !== 'playing'}
              onClick={() => {
                abilityTapRef.current = true;
              }}
              className="flex-1 min-h-[48px] bg-amber-900/85 hover:bg-amber-800 active:scale-95 disabled:opacity-45 border-2 border-amber-400/75 text-white font-bold text-sm tracking-wide flex items-center justify-center gap-2 cursor-pointer touch-none"
            >
              <Crosshair className="w-5 h-5 text-amber-200" />
              <span>{t.angry.tapAbilityHint}</span>
            </button>
          ) : (
            <div className="flex-1 min-h-[48px] flex items-center justify-center border border-[#30263a] bg-[#111019] px-3 py-2 text-center text-xs leading-relaxed text-zinc-400">
              {t.angry.controlsHint}
            </div>
          )}
        </div>

        <MinigamePauseModal
          open={paused}
          title={t.cards.angry_haunt.title}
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
    <div className="relative w-full h-[100dvh] bg-[#07070d] flex flex-col overflow-hidden select-none pb-[env(safe-area-inset-bottom)]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] py-2 pt-[max(0.5rem,env(safe-area-inset-top))] bg-[#0e0b14] border-b border-[#31263c] shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
            className="min-h-[36px] px-2.5 sm:px-3 py-1 bg-[#191321] hover:bg-[#241c30] border border-[#3c2f4d] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.backHub}
          </button>
          <span className="font-display text-sm sm:text-base text-amber-200 hidden md:flex items-center gap-1.5">
            <Crosshair className="w-4 h-4 text-red-400" />
            {t.cards.angry_haunt.title}
          </span>
        </div>

        {/* 4 Stage Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto max-w-full">
          {STAGES.map((_, idx) => (
            <button
              key={idx}
              onClick={() => {
                soundEngine.playUiClick();
                setAutoNextSec(null);
                setStageIdx(idx);
                setPaused(false);
                setRunSeed((s) => s + 1);
              }}
              className={`min-h-[34px] px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs border cursor-pointer whitespace-nowrap ${
                stageIdx === idx
                  ? 'bg-red-900 border-red-500 text-white font-semibold'
                  : 'bg-[#14111b] border-zinc-700 text-zinc-400 hover:text-white'
              }`}
            >
              {t.angry.stage} {idx + 1}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs font-mono-tabular">
          <span className="bg-[#16111e] border border-[#342a40] px-2 py-1 text-amber-300">
            {t.angry.score}: {hud.score}
          </span>
          <span className="bg-[#16111e] border border-[#342a40] px-2 py-1 text-rose-300">
            {t.angry.targets}: {hud.targetsLeft}
          </span>
          <span className="bg-[#16111e] border border-[#342a40] px-2 py-1 text-cyan-300">
            {t.angry.birdsLeft}: {hud.birdsLeft}
          </span>
          <button
            onClick={() => {
              soundEngine.playUiClick();
              setPaused((p) => !p);
            }}
            aria-label={pauseLabel}
            className="min-h-[36px] px-2.5 py-1 bg-[#191321] hover:bg-[#241c30] border border-[#3c2f4d] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              soundEngine.playUiClick();
              handleRestart();
            }}
            className="min-h-[36px] px-2.5 sm:px-3 py-1 bg-[#191321] hover:bg-[#241c30] border border-[#3c2f4d] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Centered Adaptive Slingshot Arena */}
      <div
        ref={arenaBoxRef}
        className="relative flex-1 min-h-0 w-full flex items-center justify-center p-1.5 sm:p-3 overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          style={
            fittedSize.width && fittedSize.height
              ? { width: fittedSize.width, height: fittedSize.height }
              : undefined
          }
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block max-w-full max-h-full aspect-[900/480] border border-[#3b2c49] shadow-2xl touch-none cursor-grab active:cursor-grabbing"
        />

        {hud.status !== 'playing' && !paused && (
          <div className="absolute inset-0 z-20 bg-black/80 flex items-center justify-center p-2.5 sm:p-4">
            <div
              ref={endModalRef}
              className="max-w-sm w-full bg-[#100c16] border border-[#423254] p-4 sm:p-6 text-center space-y-3.5 sm:space-y-4 max-h-[92dvh] overflow-y-auto"
            >
              {hud.status === 'won' && (
                <div className="flex justify-center text-amber-400">
                  <Trophy className="w-10 h-10" />
                </div>
              )}
              <h2 className="font-display text-2xl text-white">
                {hud.status === 'won' ? t.angry.stageClear : t.angry.stageFail}
              </h2>
              <div className="text-sm font-mono-tabular text-amber-300">
                {t.angry.score}: {hud.score}
              </div>
              {autoNextSec !== null && stageIdx < STAGES.length - 1 && (
                <div className="text-xs font-mono-tabular text-emerald-300">
                  {t.angry.autoNextMsg
                    .replace('{next}', `${stageIdx + 2}`)
                    .replace('{sec}', `${autoNextSec}`)}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onBack();
                  }}
                  className="min-h-[42px] px-4 py-2 bg-[#1a1523] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {t.backHub}
                </button>
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    handleRestart();
                  }}
                  className="min-h-[42px] px-4 py-2 bg-[#1a1523] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {t.restart}
                </button>
                {hud.status === 'won' && stageIdx < STAGES.length - 1 && (
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      handleNextStage();
                    }}
                    className="min-h-[42px] px-5 py-2 bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    {t.angry.nextStage}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <MinigamePauseModal
          open={paused}
          title={t.cards.angry_haunt.title}
          pauseHeading={pauseLabel}
          resumeLabel={resumeLabel}
          restartLabel={t.restart}
          backHubLabel={t.backHub}
          onResume={() => setPaused(false)}
          onRestart={handleRestart}
          onBackHub={onBack}
        />
      </div>
    </div>
  );
};
