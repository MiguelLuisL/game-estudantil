import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Candy, Pause, RotateCcw, Sparkles, Trophy, Zap } from 'lucide-react';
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

interface CandyHuntGameProps {
  t: MinigameBundle;
  gender: Gender;
  controlMode?: ControlMode;
  pauseLabel?: string;
  resumeLabel?: string;
  onBack: () => void;
  onRecordScore: (score: number) => void;
}

type CandyKind = 'strawberry' | 'caramel' | 'lollipop' | 'golden' | 'skull' | 'magnet';

interface CandyEntity {
  id: number;
  kind: CandyKind;
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  ttl: number;
  bobOffset: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface CandyStageDef {
  durationSec: number;
  targetScore: number;
  maxEntities: number;
  spawnInterval: number;
  skullChance: number;
  skullSpeed: number;
}

const ARENA_W = 860;
const ARENA_H = 520;

const CANDY_STAGES: CandyStageDef[] = [
  { durationSec: 45, targetScore: 300, maxEntities: 12, spawnInterval: 0.72, skullChance: 0.16, skullSpeed: 56 },
  { durationSec: 50, targetScore: 550, maxEntities: 14, spawnInterval: 0.65, skullChance: 0.21, skullSpeed: 74 },
  { durationSec: 55, targetScore: 850, maxEntities: 16, spawnInterval: 0.58, skullChance: 0.25, skullSpeed: 90 },
  { durationSec: 60, targetScore: 1200, maxEntities: 18, spawnInterval: 0.52, skullChance: 0.29, skullSpeed: 108 },
  { durationSec: 65, targetScore: 1650, maxEntities: 20, spawnInterval: 0.46, skullChance: 0.33, skullSpeed: 126 },
];

export const CandyHuntGame: React.FC<CandyHuntGameProps> = ({
  t,
  gender,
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
  const [autoNextSec, setAutoNextSec] = useState<number | null>(null);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const onRecordScoreRef = useRef(onRecordScore);
  onRecordScoreRef.current = onRecordScore;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  const stageCfg = CANDY_STAGES[stageIdx] ?? CANDY_STAGES[0];

  const [hud, setHud] = useState({
    score: 0,
    timeLeft: stageCfg.durationSec,
    combo: 1,
    collected: 0,
    magnetSec: 0,
    finished: false,
    won: false,
  });

  const touchTargetRef = useRef<{ x: number; y: number } | null>(null);
  const dashTriggerRef = useRef(false);
  const { layout, isTouchDevice } = useViewportLayout();
  const ds = useDualScreen();
  const gamepadConnected = useGamepadConnected();
  const showTouchControls =
    controlMode !== 'keyboard' &&
    controlMode !== 'gamepad' &&
    !gamepadConnected &&
    (isTouchDevice || layout !== 'pc');
  const fittedSize = useAspectFitBox(arenaBoxRef, ARENA_W / ARENA_H, layout === 'smartphone' ? 6 : 14);

  const handleRestart = useCallback(() => {
    setAutoNextSec(null);
    setPaused(false);
    setRunSeed((s) => s + 1);
  }, []);

  const handleNextStage = useCallback(() => {
    setAutoNextSec(null);
    setPaused(false);
    setStageIdx((s) => Math.min(CANDY_STAGES.length - 1, s + 1));
    setRunSeed((s) => s + 1);
  }, []);

  const selectStage = useCallback((idx: number) => {
    soundEngine.playUiClick();
    setAutoNextSec(null);
    setStageIdx(idx);
    setPaused(false);
    setRunSeed((s) => s + 1);
  }, []);

  useEffect(() => {
    if (!hud.finished || !hud.won || paused || stageIdx >= CANDY_STAGES.length - 1) {
      setAutoNextSec(null);
      return;
    }
    setAutoNextSec(3);
  }, [hud.finished, hud.won, paused, stageIdx]);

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
    active: hud.finished && !paused,
    containerRef: endModalRef,
    onBack,
    onStart: hud.won && stageIdx < CANDY_STAGES.length - 1 ? handleNextStage : handleRestart,
  });

  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    const lang = readLastDualScreenState()?.language ?? 'pt-PT';
    const m = Math.floor(hud.timeLeft / 60);
    const s = hud.timeLeft % 60;
    publishDualScreenState({
      ts: Date.now(),
      language: lang,
      screen: 'MINIGAME_PLAY',
      minigame: {
        id: 'candy_hunt',
        paused,
        ended: hud.finished,
        title: t.cards.candy_hunt.title,
        stats: [
          { label: t.candy.timeLeft, value: `${m}:${String(s).padStart(2, '0')}`, tone: 'amber' },
          { label: t.candy.score, value: String(hud.score), tone: 'rose' },
          { label: t.candy.collected, value: `${hud.collected} (x${hud.combo})`, tone: 'emerald' },
        ],
      },
    });
  }, [
    ds.externalDisplayActive,
    paused,
    hud.finished,
    hud.timeLeft,
    hud.score,
    hud.collected,
    hud.combo,
    t.cards.candy_hunt.title,
    t.candy.timeLeft,
    t.candy.score,
    t.candy.collected,
  ]);

  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    return subscribeDualScreenCommands((cmd) => {
      if (cmd.type !== 'minigame_action' || cmd.minigame !== 'candy_hunt') return;
      if (cmd.action === 'stop') {
        touchTargetRef.current = null;
      } else if (cmd.action === 'move') {
        const dx = cmd.dx ?? 0;
        const dy = cmd.dy ?? 0;
        if (dx === 0 && dy === 0) {
          touchTargetRef.current = null;
        } else {
          touchTargetRef.current = { x: dx * ARENA_W, y: dy * ARENA_H };
        }
      } else if (cmd.action === 'dash') {
        dashTriggerRef.current = true;
      } else if (cmd.action === 'pause') {
        setPaused((p) => !p);
      } else if (cmd.action === 'restart') {
        handleRestart();
      } else if (cmd.action === 'back') {
        onBackRef.current();
      }
    });
  }, [ds.externalDisplayActive, handleRestart]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cfg = CANDY_STAGES[stageIdx] ?? CANDY_STAGES[0];
    touchTargetRef.current = null;
    dashTriggerRef.current = false;
    setHud({
      score: 0,
      timeLeft: cfg.durationSec,
      combo: 1,
      collected: 0,
      magnetSec: 0,
      finished: false,
      won: false,
    });

    const player = {
      x: ARENA_W / 2,
      y: ARENA_H / 2,
      vx: 0,
      vy: 0,
      radius: 17,
      facingX: 1,
      dashTimer: 0,
      dashCooldown: 0,
      hurtFlash: 0,
    };

    const candies: CandyEntity[] = [];
    const popups: FloatingPopup[] = [];
    let nextId = 1;
    let score = 0;
    let collected = 0;
    let combo = 1;
    let comboDecayTimer = 0;
    let timeLeft = cfg.durationSec;
    let lastWholeSec = cfg.durationSec;
    let magnetTimer = 0;
    let spawnAccum = 0;
    let finished = false;
    let won = false;

    const spawnEntity = () => {
      const roll = Math.random();
      let kind: CandyKind = 'strawberry';
      if (roll > 0.94) kind = 'golden';
      else if (roll > 0.89) kind = 'magnet';
      else if (roll > 0.89 - cfg.skullChance) kind = 'skull';
      else if (roll > 0.45) kind = 'lollipop';
      else if (roll > 0.22) kind = 'caramel';

      const pad = 42;
      const minSafeDist = kind === 'skull' ? 125 : 70;
      let x = pad + Math.random() * (ARENA_W - pad * 2);
      let y = pad + Math.random() * (ARENA_H - pad * 2);
      for (let tries = 0; tries < 15; tries++) {
        if (Math.hypot(x - player.x, y - player.y) >= minSafeDist) break;
        x = pad + Math.random() * (ARENA_W - pad * 2);
        y = pad + Math.random() * (ARENA_H - pad * 2);
      }
      const drift = kind === 'skull' ? cfg.skullSpeed : kind === 'golden' ? 46 : 14;
      const ang = Math.random() * Math.PI * 2;
      candies.push({
        id: nextId++,
        kind,
        x,
        y,
        radius: kind === 'golden' ? 15 : kind === 'skull' ? 16 : 13,
        vx: Math.cos(ang) * drift,
        vy: Math.sin(ang) * drift,
        ttl: kind === 'golden' ? 6.5 : 13,
        bobOffset: Math.random() * Math.PI * 2,
      });
    };

    for (let i = 0; i < cfg.maxEntities - 1; i++) spawnEntity();

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (!e.repeat && (!finished || pausedRef.current)) {
          setPaused((p) => !p);
        }
        return;
      }
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }
      keys.add(e.code);
      if (e.code === 'Space' && !e.repeat && !pausedRef.current && !finished) {
        dashTriggerRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => {
      keys.clear();
      touchTargetRef.current = null;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    const gpTracker = new GamepadButtonTracker();
    let lastTime = performance.now();
    let lastHudSync = 0;
    let terminalHudSynced = false;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const pad = getActiveGamepad();
      if (pad && gpTracker.justPressed(pad, 9)) {
        soundEngine.playUiClick();
        setPaused((p) => !p);
      }

      if (!finished && !pausedRef.current) {
        timeLeft = Math.max(0, timeLeft - dt);
        const whole = Math.ceil(timeLeft);
        if (whole !== lastWholeSec) {
          lastWholeSec = whole;
          if (whole <= 10 && whole > 0) {
            soundEngine.playTimerTick(whole <= 3);
          }
        }
        if (timeLeft <= 0) {
          finished = true;
          won = score >= cfg.targetScore;
          if (won) {
            soundEngine.playMinigameVictory();
          } else {
            soundEngine.playMinigameFail();
          }
          onRecordScoreRef.current(score);
        }

        if (comboDecayTimer > 0) {
          comboDecayTimer -= dt;
          if (comboDecayTimer <= 0) combo = 1;
        }
        if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
        if (player.dashTimer > 0) player.dashTimer -= dt;
        if (player.dashCooldown > 0) player.dashCooldown -= dt;
        if (player.hurtFlash > 0) player.hurtFlash -= dt;

        // Movement input (Keyboard + Gamepad Stick & D-Pad + Touch)
        let ix = 0;
        let iy = 0;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) iy -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) iy += 1;

        if (pad) {
          const ax = pad.axes[0] ?? 0;
          const ay = pad.axes[1] ?? 0;
          if (Math.abs(ax) > 0.2) ix += ax;
          if (Math.abs(ay) > 0.2) iy += ay;
          if (gpTracker.isHeld(pad, 14)) ix -= 1;
          if (gpTracker.isHeld(pad, 15)) ix += 1;
          if (gpTracker.isHeld(pad, 12)) iy -= 1;
          if (gpTracker.isHeld(pad, 13)) iy += 1;
          if (
            gpTracker.justPressed(pad, 0) ||
            gpTracker.justPressed(pad, 2) ||
            gpTracker.justPressed(pad, 5) ||
            gpTracker.justPressed(pad, 7)
          ) {
            dashTriggerRef.current = true;
          }
        }

        if (ix === 0 && iy === 0 && touchTargetRef.current) {
          const dx = touchTargetRef.current.x - player.x;
          const dy = touchTargetRef.current.y - player.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 10) {
            ix = dx / dist;
            iy = dy / dist;
          }
        }

        const mag = Math.hypot(ix, iy);
        if (mag > 0.01) {
          ix /= mag;
          iy /= mag;
          player.facingX = ix >= 0 ? 1 : -1;
        }

        if (dashTriggerRef.current) {
          dashTriggerRef.current = false;
          if (player.dashCooldown <= 0) {
            player.dashTimer = 0.22;
            player.dashCooldown = 1.1;
            soundEngine.playRunnerSlide();
          }
        }

        const spd = player.dashTimer > 0 ? 520 : 275;
        player.x = Math.max(24, Math.min(ARENA_W - 24, player.x + ix * spd * dt));
        player.y = Math.max(24, Math.min(ARENA_H - 24, player.y + iy * spd * dt));

        // Spawn candies periodically
        spawnAccum += dt;
        if (spawnAccum >= cfg.spawnInterval && candies.length < cfg.maxEntities) {
          spawnAccum = 0;
          spawnEntity();
        }

        // Update candies + pickups
        for (let i = candies.length - 1; i >= 0; i--) {
          const c = candies[i];
          c.ttl -= dt;
          if (c.ttl <= 0) {
            candies.splice(i, 1);
            continue;
          }

          if (magnetTimer > 0 && c.kind !== 'skull') {
            const dx = player.x - c.x;
            const dy = player.y - c.y;
            const d = Math.hypot(dx, dy);
            if (d > 1 && d < 220) {
              c.x += (dx / d) * 260 * dt;
              c.y += (dy / d) * 260 * dt;
            }
          }

          c.x += c.vx * dt;
          c.y += c.vy * dt;
          if (c.x < 26 || c.x > ARENA_W - 26) c.vx *= -1;
          if (c.y < 26 || c.y > ARENA_H - 26) c.vy *= -1;

          const dist = Math.hypot(player.x - c.x, player.y - c.y);
          if (dist < player.radius + c.radius + 4) {
            candies.splice(i, 1);
            if (c.kind === 'skull') {
              score = Math.max(0, score - 35);
              combo = 1;
              player.hurtFlash = 0.35;
              soundEngine.playCandyTrap();
              popups.push({ x: c.x, y: c.y, text: '-35!', color: '#f87171', life: 0.9 });
            } else if (c.kind === 'magnet') {
              magnetTimer = 6.5;
              soundEngine.playCandyCollect(combo + 2, true);
              popups.push({ x: c.x, y: c.y, text: 'MAGNET!', color: '#38bdf8', life: 1.0 });
            } else {
              const basePts =
                c.kind === 'golden' ? 100 : c.kind === 'lollipop' ? 40 : c.kind === 'caramel' ? 25 : 15;
              const pts = basePts * combo;
              score += pts;
              collected += 1;
              combo = Math.min(5, combo + 1);
              comboDecayTimer = 2.6;
              soundEngine.playCandyCollect(combo, c.kind === 'golden');
              popups.push({
                x: c.x,
                y: c.y,
                text: `+${pts}`,
                color: c.kind === 'golden' ? '#fde047' : '#f472b6',
                life: 0.9,
              });
              if (!finished && score >= cfg.targetScore) {
                finished = true;
                won = true;
                soundEngine.playMinigameVictory();
                onRecordScoreRef.current(score);
              }
            }
          }
        }
      }

      if (!pausedRef.current) {
        for (let i = popups.length - 1; i >= 0; i--) {
          popups[i].y -= 28 * dt;
          popups[i].life -= dt;
          if (popups[i].life <= 0) popups.splice(i, 1);
        }
      }

      // Render Haunted School Candy Courtyard
      ctx.fillStyle = '#0d0914';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Subtle checkerboard stone tiles
      ctx.fillStyle = '#140f1d';
      for (let gx = 0; gx < ARENA_W; gx += 44) {
        for (let gy = 0; gy < ARENA_H; gy += 44) {
          if (((gx / 44 + gy / 44) & 1) === 0) {
            ctx.fillRect(gx, gy, 44, 44);
          }
        }
      }

      // Arena border candles glow
      ctx.strokeStyle = '#4c1d95';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, ARENA_W - 20, ARENA_H - 20);

      // Magnet aura
      if (magnetTimer > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(player.x, player.y, 65 + Math.sin(now * 0.01) * 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw Candies & Skulls
      candies.forEach((c) => {
        const bob = Math.sin(now * 0.005 + c.bobOffset) * 3;
        ctx.save();
        ctx.translate(c.x, c.y + bob);

        if (c.kind === 'skull') {
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(0, -2, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(-7, 5, 14, 7);
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(-4.5, -2, 3, 0, Math.PI * 2);
          ctx.arc(4.5, -2, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (c.kind === 'magnet') {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(0, 0, 10, Math.PI, 0);
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-12, 0, 5, 8);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(7, 0, 5, 8);
        } else if (c.kind === 'golden') {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fffbeb';
          ctx.fillRect(-3, -7, 4, 4);
        } else if (c.kind === 'lollipop') {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-1.5, 4, 3, 14);
          ctx.fillStyle = '#a855f7';
          ctx.beginPath();
          ctx.arc(0, -2, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fbcfe8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, -2, 6, 0, Math.PI * 1.5);
          ctx.stroke();
        } else {
          // Wrapped candy
          const col = c.kind === 'caramel' ? '#fb923c' : '#ec4899';
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(-16, -6);
          ctx.lineTo(-9, 0);
          ctx.lineTo(-16, 6);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(16, -6);
          ctx.lineTo(9, 0);
          ctx.lineTo(16, 6);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(0, 0, 10, 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Draw Player Sprite matching gender
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.fillStyle = player.hurtFlash > 0 ? '#ef4444' : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 7, 0, Math.PI * 2);
      ctx.fill();

      // Body / outfit
      ctx.fillStyle = gender === 'female' ? '#9f1239' : '#1e293b';
      ctx.fillRect(-10, -2, 20, 16);
      // Head
      ctx.fillStyle = '#f5d0c5';
      ctx.beginPath();
      ctx.arc(0, -8, 10, 0, Math.PI * 2);
      ctx.fill();
      // Hair
      ctx.fillStyle = gender === 'female' ? '#2e1065' : '#0f172a';
      ctx.beginPath();
      ctx.arc(0, -11, 10.5, Math.PI, Math.PI * 2);
      ctx.fill();
      if (gender === 'female') {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-6, -19, 12, 4);
      }
      // Eyes
      ctx.fillStyle = '#111827';
      ctx.fillRect(player.facingX * 2 - 4, -8, 2.5, 3);
      ctx.fillRect(player.facingX * 2 + 2, -8, 2.5, 3);
      ctx.restore();

      // Floating Score Popups
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      popups.forEach((p) => {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      });
      ctx.globalAlpha = 1;

      if (now - lastHudSync > 80 || (finished && !terminalHudSynced)) {
        lastHudSync = now;
        if (finished) terminalHudSynced = true;
        setHud({
          score,
          timeLeft: Math.ceil(timeLeft),
          combo,
          collected,
          magnetSec: Math.ceil(magnetTimer),
          finished,
          won,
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
  }, [gender, runSeed, stageIdx]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (paused || hud.finished) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = ARENA_W / rect.width;
    const scaleY = ARENA_H / rect.height;
    touchTargetRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const mins = Math.floor(hud.timeLeft / 60);
  const secs = hud.timeLeft % 60;
  const formattedTime = `${mins}:${String(secs).padStart(2, '0')}`;

  if (ds.active) {
    return (
      <div
        className={`relative w-full h-[100dvh] bg-[#07060b] flex ${
          !ds.externalDisplayActive && ds.orientation === 'horizontal' ? 'flex-row' : 'flex-col'
        } overflow-hidden select-none`}
      >
        {/* Top Screen: Header + Candy Arena */}
        <div
          style={
            ds.externalDisplayActive
              ? { width: '100%', height: '100%' }
              : ds.orientation === 'horizontal'
                ? { width: ds.topPanePx, height: '100%' }
                : { height: ds.topPanePx, width: '100%' }
          }
          className="relative shrink-0 flex flex-col overflow-hidden bg-[#07060b]"
        >
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#0e0b14] border-b border-[#2e2438] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  onBack();
                }}
                className="min-h-[34px] px-2.5 py-1 bg-[#191422] hover:bg-[#241d31] border border-[#3a2f47] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t.backHub}
              </button>
              <span className="font-display text-sm text-pink-200 truncate">
                {t.cards.candy_hunt.title}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  setPaused((p) => !p);
                }}
                aria-label={pauseLabel}
                className="min-h-[34px] px-2.5 py-1 bg-[#191422] hover:bg-[#241d31] border border-[#3a2f47] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  handleRestart();
                }}
                className="min-h-[34px] px-2.5 py-1 bg-[#191422] hover:bg-[#241d31] border border-[#3a2f47] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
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
              width={ARENA_W}
              height={ARENA_H}
              style={
                fittedSize.width && fittedSize.height
                  ? { width: fittedSize.width, height: fittedSize.height }
                  : undefined
              }
              onPointerDown={(e) => {
                if (paused || hud.finished) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                handlePointer(e);
              }}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pointerType === 'touch') handlePointer(e);
              }}
              onPointerUp={() => {
                touchTargetRef.current = null;
              }}
              onPointerCancel={() => {
                touchTargetRef.current = null;
              }}
              className="block max-w-full max-h-full aspect-[860/520] border border-[#3a2c47] shadow-2xl touch-none cursor-crosshair"
            />

            {hud.finished && !paused && (
              <div className="absolute inset-0 z-20 bg-black/80 flex items-center justify-center p-3">
                <div
                  ref={endModalRef}
                  className="max-w-sm w-full bg-[#100c16] border border-pink-700/60 p-4 text-center space-y-3 max-h-[94%] overflow-y-auto"
                >
                  <div className="flex justify-center text-pink-400">
                    {hud.won ? <Trophy className="w-8 h-8 text-amber-400" /> : <Candy className="w-8 h-8" />}
                  </div>
                  <h2 className="font-display text-xl text-white">
                    {hud.won
                      ? stageIdx === CANDY_STAGES.length - 1
                        ? t.allStagesClearTitle
                        : t.stageClearTitle
                      : t.candy.timesUpTitle}
                  </h2>
                  <div className="flex items-center justify-center gap-6 py-1 font-mono-tabular">
                    <div>
                      <div className="text-xs text-zinc-400">{t.candy.score}</div>
                      <div className="text-xl font-bold text-amber-300 flex items-center gap-1">
                        <Sparkles className="w-4 h-4" />
                        {hud.score} / {stageCfg.targetScore}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-400">{t.candy.collected}</div>
                      <div className="text-xl font-bold text-pink-300">{hud.collected}</div>
                    </div>
                  </div>
                  {autoNextSec !== null && hud.won && stageIdx < CANDY_STAGES.length - 1 && (
                    <div className="text-xs font-mono-tabular text-emerald-300">
                      {t.autoNextStageMsg
                        .replace('{next}', `${stageIdx + 2}`)
                        .replace('{sec}', `${autoNextSec}`)}
                    </div>
                  )}
                  {ds.externalDisplayActive && (
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onBack();
                        }}
                        className="min-h-[42px] px-4 py-2 bg-[#1b1524] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                      >
                        {t.backHub}
                      </button>
                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          handleRestart();
                        }}
                        className="min-h-[42px] px-4 py-2 bg-[#1b1524] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                      >
                        {t.restart}
                      </button>
                      {hud.won && stageIdx < CANDY_STAGES.length - 1 && (
                        <button
                          data-gp-item="true"
                          onClick={() => {
                            soundEngine.playUiClick();
                            handleNextStage();
                          }}
                          className="min-h-[42px] px-5 py-2 bg-pink-800 hover:bg-pink-700 border border-pink-400 text-xs font-semibold text-white cursor-pointer"
                        >
                          {t.nextStageLabel}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Hinge + Bottom Screen: Stats + Bottom-Screen Touchpad + Dash */}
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
              className={`shrink-0 bg-[#0a0810] ${
                ds.orientation === 'horizontal' ? 'border-l border-[#29203a]' : ''
              } p-2 sm:p-2.5 flex flex-col gap-1.5 sm:gap-2 overflow-y-auto`}
            >
              <div className="flex items-center gap-1 overflow-x-auto shrink-0">
                {CANDY_STAGES.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => selectStage(idx)}
                    className={`min-h-[30px] px-2 py-0.5 text-[11px] border cursor-pointer whitespace-nowrap ${
                      stageIdx === idx
                        ? 'bg-pink-900 border-pink-400 text-white font-semibold'
                        : 'bg-[#15101e] border-[#342840] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t.stageLabel} {idx + 1}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center font-mono-tabular text-xs shrink-0">
                <div className="bg-[#15101e] border border-[#342840] py-1.5 px-1 text-amber-300">
                  <div className="text-[10px] text-zinc-400">{t.candy.timeLeft}</div>
                  <div className={`font-bold ${hud.timeLeft <= 15 ? 'text-red-400' : ''}`}>{formattedTime}</div>
                </div>
                <div className="bg-[#15101e] border border-[#342840] py-1.5 px-1 text-pink-300">
                  <div className="text-[10px] text-zinc-400">{t.targetLabel}</div>
                  <div className="font-bold">{hud.score}/{stageCfg.targetScore}</div>
                </div>
                <div className="bg-[#15101e] border border-[#342840] py-1.5 px-1 text-emerald-300">
                  <div className="text-[10px] text-zinc-400">COMBO</div>
                  <div className="font-bold">x{hud.combo}</div>
                </div>
                <div className="bg-[#15101e] border border-[#342840] py-1.5 px-1 text-cyan-300">
                  <div className="text-[10px] text-zinc-400">{t.candy.collected}</div>
                  <div className="font-bold">{hud.magnetSec > 0 ? `${hud.magnetSec}s` : hud.collected}</div>
                </div>
              </div>

              {hud.finished && !paused ? (
                <div className="flex-1 min-h-0 flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      soundEngine.playUiClick();
                      onBack();
                    }}
                    className="flex-1 min-h-[52px] bg-[#1b1524] hover:bg-[#241d31] border-2 border-zinc-600 text-xs font-semibold text-zinc-100 cursor-pointer"
                  >
                    {t.backHub}
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.playUiClick();
                      handleRestart();
                    }}
                    className="flex-1 min-h-[52px] bg-[#1b1524] hover:bg-[#241d31] border-2 border-zinc-600 text-xs font-semibold text-zinc-100 cursor-pointer"
                  >
                    {t.restart}
                  </button>
                  {hud.won && stageIdx < CANDY_STAGES.length - 1 && (
                    <button
                      onClick={() => {
                        soundEngine.playUiClick();
                        handleNextStage();
                      }}
                      className="flex-1 min-h-[52px] bg-pink-800 hover:bg-pink-700 border-2 border-pink-400 text-xs font-bold text-white cursor-pointer"
                    >
                      {t.nextStageLabel}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex-1 min-h-0 flex gap-2.5">
                  <div
                    onPointerDown={(e) => {
                      if (paused || hud.finished) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      const rect = e.currentTarget.getBoundingClientRect();
                      touchTargetRef.current = {
                        x: ((e.clientX - rect.left) / rect.width) * ARENA_W,
                        y: ((e.clientY - rect.top) / rect.height) * ARENA_H,
                      };
                    }}
                    onPointerMove={(e) => {
                      if (paused || hud.finished) return;
                      if (e.buttons > 0 || e.pointerType === 'touch') {
                        const rect = e.currentTarget.getBoundingClientRect();
                        touchTargetRef.current = {
                          x: ((e.clientX - rect.left) / rect.width) * ARENA_W,
                          y: ((e.clientY - rect.top) / rect.height) * ARENA_H,
                        };
                      }
                    }}
                    onPointerUp={() => {
                      touchTargetRef.current = null;
                    }}
                    onPointerCancel={() => {
                      touchTargetRef.current = null;
                    }}
                    className="flex-1 bg-[#130e1c] border-2 border-pink-800/60 flex flex-col items-center justify-center text-center p-2 touch-none cursor-crosshair"
                  >
                    <Candy className="w-7 h-7 text-pink-400/75 mb-1" />
                    <span className="text-xs font-semibold text-pink-200">{t.cards.candy_hunt.title}</span>
                    <span className="text-[10px] text-zinc-400">{t.candy.dash} / Move</span>
                  </div>

                  <button
                    onPointerDown={() => {
                      if (!paused && !hud.finished) dashTriggerRef.current = true;
                    }}
                    className="w-32 sm:w-40 bg-purple-900/90 active:bg-purple-700 border-2 border-purple-400 text-sm font-bold text-white flex flex-col items-center justify-center gap-1.5 cursor-pointer touch-none shrink-0"
                  >
                    <Zap className="w-6 h-6 text-amber-300" />
                    <span>{t.candy.dash}</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        <MinigamePauseModal
          open={paused}
          title={t.cards.candy_hunt.title}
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
    <div className="relative w-full h-[100dvh] bg-[#07060b] flex flex-col overflow-hidden select-none pb-[env(safe-area-inset-bottom)]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] py-2 pt-[max(0.5rem,env(safe-area-inset-top))] bg-[#0e0b14] border-b border-[#2e2438] shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
            className="min-h-[36px] px-2.5 sm:px-3 py-1 bg-[#191422] hover:bg-[#241d31] border border-[#3a2f47] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.backHub}
          </button>
          <span className="font-display text-sm sm:text-base text-pink-200 hidden md:inline">
            {t.cards.candy_hunt.title}
          </span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto max-w-full">
          {CANDY_STAGES.map((_, idx) => (
            <button
              key={idx}
              onClick={() => selectStage(idx)}
              className={`min-h-[32px] px-2 py-1 text-[11px] border cursor-pointer whitespace-nowrap ${
                stageIdx === idx
                  ? 'bg-pink-900 border-pink-400 text-white font-semibold'
                  : 'bg-[#16111f] border-[#362b42] text-zinc-400 hover:text-white'
              }`}
            >
              {t.stageLabel} {idx + 1}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-mono-tabular">
          <div className="bg-[#16111f] border border-[#362b42] px-2 py-1 text-amber-300">
            {t.candy.timeLeft}: <span className={hud.timeLeft <= 15 ? 'text-red-400 font-bold' : ''}>{formattedTime}</span>
          </div>
          <div className="bg-[#16111f] border border-[#362b42] px-2 py-1 text-pink-300">
            {t.candy.score}: <span className="font-bold">{hud.score}</span> / {stageCfg.targetScore}
          </div>
          <div className="bg-[#16111f] border border-[#362b42] px-2 py-1 text-emerald-300">
            x{hud.combo}
          </div>
          {hud.magnetSec > 0 && (
            <div className="bg-cyan-950/80 border border-cyan-500/60 px-2 py-1 text-cyan-300">
              {t.candy.magnetActive} {hud.magnetSec}s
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
            className="min-h-[36px] px-2.5 py-1 bg-[#191422] hover:bg-[#241d31] border border-[#3a2f47] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              soundEngine.playUiClick();
              handleRestart();
            }}
            className="min-h-[36px] px-2.5 sm:px-3 py-1 bg-[#191422] hover:bg-[#241d31] border border-[#3a2f47] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.restart}</span>
          </button>
        </div>
      </div>

      {/* Centered Adaptive Arena */}
      <div
        ref={arenaBoxRef}
        className="relative flex-1 min-h-0 w-full flex items-center justify-center p-1.5 sm:p-3 overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          style={
            fittedSize.width && fittedSize.height
              ? { width: fittedSize.width, height: fittedSize.height }
              : undefined
          }
          onPointerDown={(e) => {
            if (paused || hud.finished) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            handlePointer(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'touch') handlePointer(e);
          }}
          onPointerUp={() => {
            touchTargetRef.current = null;
          }}
          onPointerCancel={() => {
            touchTargetRef.current = null;
          }}
          className="block max-w-full max-h-full aspect-[860/520] border border-[#3a2c47] shadow-2xl touch-none cursor-crosshair"
        />

        {/* Dash Touch Button (Smartphone / Tablet without Gamepad) */}
        {showTouchControls && !hud.finished && !paused && (
          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              dashTriggerRef.current = true;
            }}
            className={`absolute bottom-4 right-4 z-10 bg-purple-900/90 active:bg-purple-700 border border-purple-400 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer touch-none ${
              layout === 'tablet' ? 'min-h-[56px] px-5 py-2.5' : 'min-h-[48px] px-4 py-2'
            }`}
          >
            <Zap className="w-4 h-4 text-amber-300" />
            {t.candy.dash}
          </button>
        )}

        {hud.finished && !paused && (
          <div className="absolute inset-0 z-20 bg-black/80 flex items-center justify-center p-2.5 sm:p-4">
            <div
              ref={endModalRef}
              className="max-w-sm w-full bg-[#100c16] border border-pink-700/60 p-4 sm:p-6 text-center space-y-3.5 sm:space-y-4 max-h-[92dvh] overflow-y-auto"
            >
              <div className="flex justify-center text-pink-400">
                {hud.won ? <Trophy className="w-10 h-10 text-amber-400" /> : <Candy className="w-10 h-10" />}
              </div>
              <h2 className="font-display text-2xl text-white">
                {hud.won
                  ? stageIdx === CANDY_STAGES.length - 1
                    ? t.allStagesClearTitle
                    : t.stageClearTitle
                  : t.candy.timesUpTitle}
              </h2>
              <p className="text-xs text-zinc-400">
                {t.stageLabel} {stageIdx + 1} · {t.targetLabel}: {stageCfg.targetScore}
              </p>
              <div className="flex items-center justify-center gap-6 py-2 font-mono-tabular">
                <div>
                  <div className="text-xs text-zinc-400">{t.candy.score}</div>
                  <div className="text-2xl font-bold text-amber-300 flex items-center gap-1">
                    <Sparkles className="w-4 h-4" />
                    {hud.score}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400">{t.candy.collected}</div>
                  <div className="text-2xl font-bold text-pink-300">{hud.collected}</div>
                </div>
              </div>
              {autoNextSec !== null && hud.won && stageIdx < CANDY_STAGES.length - 1 && (
                <div className="text-xs font-mono-tabular text-emerald-300">
                  {t.autoNextStageMsg
                    .replace('{next}', `${stageIdx + 2}`)
                    .replace('{sec}', `${autoNextSec}`)}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    onBack();
                  }}
                  className="min-h-[42px] px-4 py-2 bg-[#1b1524] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {t.backHub}
                </button>
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    handleRestart();
                  }}
                  className="min-h-[42px] px-4 py-2 bg-[#1b1524] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                >
                  {t.restart}
                </button>
                {hud.won && stageIdx < CANDY_STAGES.length - 1 && (
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      handleNextStage();
                    }}
                    className="min-h-[42px] px-5 py-2 bg-pink-800 hover:bg-pink-700 border border-pink-400 text-xs font-semibold text-white cursor-pointer"
                  >
                    {t.nextStageLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <MinigamePauseModal
          open={paused}
          title={t.cards.candy_hunt.title}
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
