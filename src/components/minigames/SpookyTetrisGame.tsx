import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Ghost, Pause, RotateCcw, Trophy } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { MinigameBundle } from '../../i18n/minigameTranslations';
import { ControlMode } from '../../types/game';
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

interface SpookyTetrisGameProps {
  t: MinigameBundle;
  controlMode?: ControlMode;
  pauseLabel?: string;
  resumeLabel?: string;
  onBack: () => void;
  onRecordScore: (score: number) => void;
}

const COLS = 10;
const ROWS = 20;
const CELL = 28;
const BOARD_W = COLS * CELL;
const BOARD_H = ROWS * CELL;

const TETRIS_PHASES = [
  { targetLines: 4 },
  { targetLines: 6 },
  { targetLines: 8 },
  { targetLines: 10 },
  { targetLines: 12 },
  { targetLines: 14 },
  { targetLines: 16 },
  { targetLines: 20 },
];

type PieceKey = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

interface PieceSpec {
  shape: number[][];
  color: string;
  glow: string;
  eyeColor: string;
}

const PIECES: Record<PieceKey, PieceSpec> = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: '#22d3ee',
    glow: 'rgba(34,211,238,0.45)',
    eyeColor: '#082f49',
  },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#facc15',
    glow: 'rgba(250,204,21,0.45)',
    eyeColor: '#451a03',
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#c084fc',
    glow: 'rgba(192,132,252,0.5)',
    eyeColor: '#2e1065',
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    color: '#4ade80',
    glow: 'rgba(74,222,128,0.45)',
    eyeColor: '#052e16',
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    color: '#fb7185',
    glow: 'rgba(251,113,133,0.48)',
    eyeColor: '#4c0519',
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#60a5fa',
    glow: 'rgba(96,165,250,0.45)',
    eyeColor: '#172554',
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: '#fb923c',
    glow: 'rgba(251,146,60,0.45)',
    eyeColor: '#431407',
  },
};

function drawGhostCell(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  color: string,
  eyeColor: string,
  timeMs: number,
  lookDir: number,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const x = px + 1.5;
  const y = py + 1.5;
  const w = size - 3;
  const h = size - 3;
  const wave = Math.sin(timeMs * 0.008 + px * 0.25) * 1.3;

  // Ghost silhouette: domed head + flowing 3-scallop tattered skirt
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.42, w * 0.46, Math.PI, 0);
  ctx.lineTo(x + w * 0.96, y + h * 0.88 + wave);
  ctx.quadraticCurveTo(x + w * 0.8, y + h * 1.02, x + w * 0.66, y + h * 0.84);
  ctx.quadraticCurveTo(x + w * 0.5, y + h * 1.03 - wave, x + w * 0.34, y + h * 0.84);
  ctx.quadraticCurveTo(x + w * 0.2, y + h * 1.02, x + w * 0.04, y + h * 0.88 - wave);
  ctx.closePath();
  ctx.fill();

  // Inner spectral highlight
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.36, y + h * 0.28, w * 0.14, h * 0.1, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Spooky eyes & tiny mouth
  const eyeShift = lookDir * 1.4;
  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.34 + eyeShift, y + h * 0.44, w * 0.1, h * 0.13, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.66 + eyeShift, y + h * 0.44, w * 0.1, h * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny eerie pupils
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * 0.31 + eyeShift, y + h * 0.4, 2, 2);
  ctx.fillRect(x + w * 0.63 + eyeShift, y + h * 0.4, 2, 2);

  // Ghost "O" mouth
  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5 + eyeShift * 0.5, y + h * 0.66, w * 0.09, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export const SpookyTetrisGame: React.FC<SpookyTetrisGameProps> = ({
  t,
  controlMode,
  pauseLabel = 'Pause',
  resumeLabel = 'Resume',
  onBack,
  onRecordScore,
}) => {
  const boardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardBoxRef = useRef<HTMLDivElement | null>(null);
  const endModalRef = useRef<HTMLDivElement | null>(null);
  const nextCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const holdCanvasRef = useRef<HTMLCanvasElement | null>(null);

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

  const phaseCfg = TETRIS_PHASES[stageIdx] ?? TETRIS_PHASES[0];

  const [hud, setHud] = useState({
    score: 0,
    lines: 0,
    level: 1,
    targetLines: phaseCfg.targetLines,
    gameOver: false,
    won: false,
  });

  const actionQueueRef = useRef<('left' | 'right' | 'down' | 'rotate' | 'rotateCCW' | 'drop' | 'hold')[]>([]);
  const { layout, isLandscapePhone, isTouchDevice } = useViewportLayout();
  const ds = useDualScreen();
  const gamepadConnected = useGamepadConnected();
  const showTouchControls =
    controlMode !== 'keyboard' &&
    controlMode !== 'gamepad' &&
    !gamepadConnected &&
    (isTouchDevice || layout !== 'pc');
  const fittedBoard = useAspectFitBox(boardBoxRef, BOARD_W / BOARD_H, 4);

  const handleRestart = useCallback(() => {
    setAutoNextSec(null);
    setPaused(false);
    setRunSeed((s) => s + 1);
  }, []);

  const handleNextStage = useCallback(() => {
    setAutoNextSec(null);
    setPaused(false);
    setStageIdx((s) => Math.min(TETRIS_PHASES.length - 1, s + 1));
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
    if (!hud.gameOver || !hud.won || paused || stageIdx >= TETRIS_PHASES.length - 1) {
      setAutoNextSec(null);
      return;
    }
    setAutoNextSec(3);
  }, [hud.gameOver, hud.won, paused, stageIdx]);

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
    active: hud.gameOver && !paused,
    containerRef: endModalRef,
    onBack,
    onStart: hud.won && stageIdx < TETRIS_PHASES.length - 1 ? handleNextStage : handleRestart,
  });

  useEffect(() => {
    soundEngine.setTetrisMusicPaused(paused || hud.gameOver);
  }, [paused, hud.gameOver]);

  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    const lang = readLastDualScreenState()?.language ?? 'pt-PT';
    publishDualScreenState({
      ts: Date.now(),
      language: lang,
      screen: 'MINIGAME_PLAY',
      minigame: {
        id: 'spooky_tetris',
        paused,
        ended: hud.gameOver,
        title: t.cards.spooky_tetris.title,
        stats: [
          { label: t.stageLabel, value: `${stageIdx + 1}/${TETRIS_PHASES.length}`, tone: 'purple' },
          { label: t.tetris.score, value: String(hud.score), tone: 'amber' },
          { label: t.tetris.lines, value: `${hud.lines}/${hud.targetLines}`, tone: 'cyan' },
        ],
      },
    });
  }, [
    ds.externalDisplayActive,
    paused,
    hud.gameOver,
    hud.score,
    hud.lines,
    hud.targetLines,
    stageIdx,
    t.cards.spooky_tetris.title,
    t.stageLabel,
    t.tetris.score,
    t.tetris.lines,
  ]);

  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    return subscribeDualScreenCommands((cmd) => {
      if (cmd.type !== 'minigame_action' || cmd.minigame !== 'spooky_tetris') return;
      if (
        cmd.action === 'left' ||
        cmd.action === 'right' ||
        cmd.action === 'down' ||
        cmd.action === 'rotate' ||
        cmd.action === 'drop' ||
        cmd.action === 'hold'
      ) {
        actionQueueRef.current.push(cmd.action);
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
    const boardCanvas = boardCanvasRef.current;
    if (!boardCanvas) return;
    const ctx = boardCanvas.getContext('2d');
    if (!ctx) return;

    const cfg = TETRIS_PHASES[stageIdx] ?? TETRIS_PHASES[0];
    actionQueueRef.current.length = 0;
    setHud({
      score: 0,
      lines: 0,
      level: stageIdx + 1,
      targetLines: cfg.targetLines,
      gameOver: false,
      won: false,
    });
    soundEngine.startTetrisMusic(stageIdx + 1);

    type CellData = { color: string; eyeColor: string } | null;
    const grid: CellData[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(null));

    let bag: PieceKey[] = [];
    const nextFromBag = (): PieceKey => {
      if (bag.length === 0) {
        bag = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      return bag.pop()!;
    };

    const cloneMatrix = (m: number[][]) => m.map((r) => [...r]);

    let nextKey: PieceKey = nextFromBag();
    let holdKey: PieceKey | null = null;
    let canHold = true;
    let score = 0;
    let linesCleared = 0;
    let level = stageIdx + 1;
    let gameOver = false;
    let won = false;
    let lookDir = 0;
    let shakeTimer = 0;

    interface ActivePiece {
      key: PieceKey;
      matrix: number[][];
      x: number;
      y: number;
    }

    const particles: { x: number; y: number; vx: number; vy: number; color: string; life: number }[] = [];

    const collides = (mat: number[][], ox: number, oy: number) => {
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          const gx = ox + c;
          const gy = oy + r;
          if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
          if (gy >= 0 && grid[gy][gx]) return true;
        }
      }
      return false;
    };

    const spawnPiece = (specificKey?: PieceKey): ActivePiece => {
      const k = specificKey ?? nextKey;
      if (!specificKey) nextKey = nextFromBag();
      const mat = cloneMatrix(PIECES[k].shape);
      const startX = Math.floor((COLS - mat[0].length) / 2);
      const topRowEmpty = mat[0].every((v) => v === 0);
      const startY = topRowEmpty ? -1 : 0;
      const p: ActivePiece = { key: k, matrix: mat, x: startX, y: startY };
      if (collides(p.matrix, p.x, p.y)) {
        gameOver = true;
        won = false;
        soundEngine.stopTetrisMusic();
        soundEngine.playMinigameFail();
        onRecordScoreRef.current(score);
      }
      return p;
    };

    let active = spawnPiece();

    const rotateCW = (mat: number[][]) => {
      const N = mat.length;
      const out = Array.from({ length: N }, () => Array(N).fill(0));
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          out[c][N - 1 - r] = mat[r][c];
        }
      }
      return out;
    };

    const rotateCCW = (mat: number[][]) => {
      const N = mat.length;
      const out = Array.from({ length: N }, () => Array(N).fill(0));
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          out[N - 1 - c][r] = mat[r][c];
        }
      }
      return out;
    };

    const lockPiece = () => {
      const spec = PIECES[active.key];
      for (let r = 0; r < active.matrix.length; r++) {
        for (let c = 0; c < active.matrix[r].length; c++) {
          if (!active.matrix[r][c]) continue;
          const gy = active.y + r;
          const gx = active.x + c;
          if (gy >= 0 && gy < ROWS && gx >= 0 && gx < COLS) {
            grid[gy][gx] = { color: spec.color, eyeColor: spec.eyeColor };
          }
        }
      }
      soundEngine.playTetrisDrop();

      // Clear completed rows
      let clearedNow = 0;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (grid[r].every((cell) => cell !== null)) {
          for (let c = 0; c < COLS; c++) {
            const cellColor = grid[r][c]?.color || '#ffffff';
            for (let p = 0; p < 3; p++) {
              particles.push({
                x: c * CELL + CELL / 2,
                y: r * CELL + CELL / 2,
                vx: (Math.random() - 0.5) * 160,
                vy: (Math.random() - 0.8) * 180,
                color: cellColor,
                life: 0.65,
              });
            }
          }
          grid.splice(r, 1);
          grid.unshift(Array(COLS).fill(null));
          clearedNow++;
          r++;
        }
      }

      if (clearedNow > 0) {
        const table = [0, 100, 300, 500, 800];
        score += (table[clearedNow] ?? 800) * level;
        linesCleared += clearedNow;
        level = stageIdx + 1 + Math.floor(linesCleared / 10);
        soundEngine.setTetrisMusicLevel(level);
        if (clearedNow >= 4) shakeTimer = 0.25;
        soundEngine.playTetrisClear(clearedNow);
        if (linesCleared >= cfg.targetLines) {
          score += (stageIdx + 1) * 250;
          gameOver = true;
          won = true;
          soundEngine.stopTetrisMusic();
          soundEngine.playMinigameVictory();
          onRecordScoreRef.current(score);
          return;
        }
      }

      canHold = true;
      active = spawnPiece();
    };

    const performAction = (act: 'left' | 'right' | 'down' | 'rotate' | 'rotateCCW' | 'drop' | 'hold') => {
      if (gameOver || pausedRef.current) return;
      if (act === 'left') {
        if (!collides(active.matrix, active.x - 1, active.y)) {
          active.x -= 1;
          lookDir = -1;
          soundEngine.playTetrisMove();
        }
      } else if (act === 'right') {
        if (!collides(active.matrix, active.x + 1, active.y)) {
          active.x += 1;
          lookDir = 1;
          soundEngine.playTetrisMove();
        }
      } else if (act === 'down') {
        if (!collides(active.matrix, active.x, active.y + 1)) {
          active.y += 1;
          score += 1;
        } else {
          lockPiece();
        }
      } else if (act === 'rotate' || act === 'rotateCCW') {
        const rotated = act === 'rotate' ? rotateCW(active.matrix) : rotateCCW(active.matrix);
        const kicks = [0, -1, 1, -2, 2];
        for (const k of kicks) {
          if (!collides(rotated, active.x + k, active.y)) {
            active.matrix = rotated;
            active.x += k;
            soundEngine.playTetrisRotate();
            break;
          }
        }
      } else if (act === 'drop') {
        let dropped = 0;
        while (!collides(active.matrix, active.x, active.y + 1)) {
          active.y += 1;
          dropped++;
        }
        score += dropped * 2;
        lockPiece();
      } else if (act === 'hold' && canHold) {
        canHold = false;
        soundEngine.playTetrisRotate();
        if (holdKey === null) {
          holdKey = active.key;
          active = spawnPiece();
        } else {
          const prev = holdKey;
          holdKey = active.key;
          active = spawnPiece(prev);
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (!e.repeat && (!gameOver || pausedRef.current)) {
          setPaused((p) => !p);
        }
        return;
      }
      if (pausedRef.current || gameOver) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        actionQueueRef.current.push('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        actionQueueRef.current.push('right');
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        actionQueueRef.current.push('down');
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyX') {
        e.preventDefault();
        if (!e.repeat) actionQueueRef.current.push('rotate');
      } else if (e.code === 'KeyZ') {
        e.preventDefault();
        if (!e.repeat) actionQueueRef.current.push('rotateCCW');
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) actionQueueRef.current.push('drop');
      } else if (e.code === 'KeyC' || e.code === 'ShiftLeft') {
        e.preventDefault();
        if (!e.repeat) actionQueueRef.current.push('hold');
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const drawMiniPiece = (targetCanvas: HTMLCanvasElement | null, key: PieceKey | null, timeMs: number) => {
      if (!targetCanvas) return;
      const mctx = targetCanvas.getContext('2d');
      if (!mctx) return;
      mctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      if (!key) return;
      const spec = PIECES[key];
      const mat = spec.shape;
      const cell = 18;
      // Compute bounding box of active cells
      let minC = 4, maxC = -1, minR = 4, maxR = -1;
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (mat[r][c]) {
            minC = Math.min(minC, c);
            maxC = Math.max(maxC, c);
            minR = Math.min(minR, r);
            maxR = Math.max(maxR, r);
          }
        }
      }
      const pw = (maxC - minC + 1) * cell;
      const ph = (maxR - minR + 1) * cell;
      const ox = (targetCanvas.width - pw) / 2 - minC * cell;
      const oy = (targetCanvas.height - ph) / 2 - minR * cell;
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (mat[r][c]) {
            drawGhostCell(mctx, ox + c * cell, oy + r * cell, cell, spec.color, spec.eyeColor, timeMs, 0);
          }
        }
      }
    };

    const gpTracker = new GamepadButtonTracker();
    let lastTime = performance.now();
    let dropAccum = 0;
    let lastHudSync = 0;
    let terminalHudSynced = false;
    let gpHorizDir: -1 | 0 | 1 = 0;
    let gpHorizTimer = 0;
    let gpDownTimer = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const pad = getActiveGamepad();
      if (pad) {
        if (gpTracker.justPressed(pad, 9)) {
          soundEngine.playUiClick();
          setPaused((p) => !p);
        }

        if (!gameOver && !pausedRef.current) {
          const ax = pad.axes[0] ?? 0;
          const ay = pad.axes[1] ?? 0;
          const moveDir: -1 | 0 | 1 =
            gpTracker.isHeld(pad, 14) || ax < -0.55
              ? -1
              : gpTracker.isHeld(pad, 15) || ax > 0.55
                ? 1
                : 0;

          if (moveDir !== 0) {
            if (moveDir !== gpHorizDir) {
              gpHorizDir = moveDir;
              gpHorizTimer = 0.17; // Initial DAS delay
              actionQueueRef.current.push(moveDir < 0 ? 'left' : 'right');
            } else {
              gpHorizTimer -= dt;
              if (gpHorizTimer <= 0) {
                gpHorizTimer = 0.065; // Smooth ARR auto-repeat
                actionQueueRef.current.push(moveDir < 0 ? 'left' : 'right');
              }
            }
          } else {
            gpHorizDir = 0;
            gpHorizTimer = 0;
          }

          if (gpTracker.isHeld(pad, 13) || ay > 0.55) {
            gpDownTimer -= dt;
            if (gpDownTimer <= 0) {
              gpDownTimer = 0.055;
              actionQueueRef.current.push('down');
            }
          } else {
            gpDownTimer = 0;
          }

          if (gpTracker.justPressed(pad, 0) || gpTracker.justPressed(pad, 12)) {
            actionQueueRef.current.push('rotate');
          }
          if (gpTracker.justPressed(pad, 1)) {
            actionQueueRef.current.push('rotateCCW');
          }
          if (gpTracker.justPressed(pad, 2) || gpTracker.justPressed(pad, 7)) {
            actionQueueRef.current.push('drop');
          }
          if (gpTracker.justPressed(pad, 3) || gpTracker.justPressed(pad, 4) || gpTracker.justPressed(pad, 5)) {
            actionQueueRef.current.push('hold');
          }
        }
      }

      if (!pausedRef.current) {
        while (actionQueueRef.current.length > 0) {
          const act = actionQueueRef.current.shift()!;
          performAction(act);
        }

        if (!gameOver) {
          const fallInterval = Math.max(0.11, 0.78 - (level - 1) * 0.065);
          dropAccum += dt;
          if (dropAccum >= fallInterval) {
            dropAccum = 0;
            if (!collides(active.matrix, active.x, active.y + 1)) {
              active.y += 1;
            } else {
              lockPiece();
            }
          }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 320 * dt;
          pt.life -= dt;
          if (pt.life <= 0) particles.splice(i, 1);
        }
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      } else {
        actionQueueRef.current.length = 0;
      }

      // Render spooky board
      ctx.save();
      if (shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
      }
      ctx.fillStyle = '#07060d';
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);

      // Subtle haunted grid lines
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.12)';
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * CELL, 0);
        ctx.lineTo(c * CELL, BOARD_H);
        ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * CELL);
        ctx.lineTo(BOARD_W, r * CELL);
        ctx.stroke();
      }

      // Locked ghost cells
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = grid[r][c];
          if (cell) {
            drawGhostCell(ctx, c * CELL, r * CELL, CELL, cell.color, cell.eyeColor, now, 0, 0.92);
          }
        }
      }

      if (!gameOver) {
        // Compute ghost drop shadow position
        let ghostY = active.y;
        while (!collides(active.matrix, active.x, ghostY + 1)) {
          ghostY++;
        }
        const spec = PIECES[active.key];
        for (let r = 0; r < active.matrix.length; r++) {
          for (let c = 0; c < active.matrix[r].length; c++) {
            if (active.matrix[r][c] && ghostY + r >= 0) {
              drawGhostCell(
                ctx,
                (active.x + c) * CELL,
                (ghostY + r) * CELL,
                CELL,
                spec.color,
                spec.eyeColor,
                now,
                lookDir,
                0.2
              );
            }
          }
        }

        // Draw active ghost-shaped piece
        for (let r = 0; r < active.matrix.length; r++) {
          for (let c = 0; c < active.matrix[r].length; c++) {
            if (active.matrix[r][c] && active.y + r >= 0) {
              drawGhostCell(
                ctx,
                (active.x + c) * CELL,
                (active.y + r) * CELL,
                CELL,
                spec.color,
                spec.eyeColor,
                now,
                lookDir,
                1
              );
            }
          }
        }
      }

      // Spectral particles on clear
      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      drawMiniPiece(nextCanvasRef.current, nextKey, now);
      drawMiniPiece(holdCanvasRef.current, holdKey, now);

      if (now - lastHudSync > 80 || (gameOver && !terminalHudSynced)) {
        lastHudSync = now;
        if (gameOver) terminalHudSynced = true;
        setHud({ score, lines: linesCleared, level, targetLines: cfg.targetLines, gameOver, won });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      soundEngine.stopTetrisMusic();
    };
  }, [runSeed, stageIdx]);

  const queueAct = (a: 'left' | 'right' | 'down' | 'rotate' | 'drop' | 'hold') => {
    if (pausedRef.current || hud.gameOver) return;
    actionQueueRef.current.push(a);
  };

  if (ds.active) {
    return (
      <div
        className={`relative w-full h-[100dvh] bg-[#06050b] flex ${
          !ds.externalDisplayActive && ds.orientation === 'horizontal' ? 'flex-row' : 'flex-col'
        } overflow-hidden select-none`}
      >
        {/* Top Screen: Header + 10x20 Ghost Board */}
        <div
          style={
            ds.externalDisplayActive
              ? { width: '100%', height: '100%' }
              : ds.orientation === 'horizontal'
                ? { width: ds.topPanePx, height: '100%' }
                : { height: ds.topPanePx, width: '100%' }
          }
          className="relative shrink-0 flex flex-col overflow-hidden bg-[#06050b]"
        >
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#0e0b16] border-b border-[#2e2440] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  onBack();
                }}
                className="min-h-[34px] px-2.5 py-1 bg-[#181326] hover:bg-[#231b37] border border-[#3a2f52] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t.backHub}
              </button>
              <span className="font-display text-sm text-purple-200 flex items-center gap-1.5 truncate">
                <Ghost className="w-4 h-4 text-cyan-300 shrink-0" />
                {t.stageLabel} {stageIdx + 1}/{TETRIS_PHASES.length}
              </span>
            </div>
            <div className="flex items-center gap-1 overflow-x-auto max-w-[42vw]">
              {TETRIS_PHASES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => selectStage(i)}
                  data-testid={`tetris-stage-btn-${i + 1}`}
                  className={`min-h-[28px] min-w-[26px] px-1.5 text-[11px] font-mono-tabular border cursor-pointer shrink-0 ${
                    stageIdx === i
                      ? 'bg-purple-800 border-purple-400 text-white font-bold'
                      : 'bg-[#181326] border-[#3a2f52] text-zinc-400 hover:text-white'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  setPaused((p) => !p);
                }}
                aria-label={pauseLabel}
                className="min-h-[34px] px-2.5 py-1 bg-[#181326] hover:bg-[#231b37] border border-[#3a2f52] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  handleRestart();
                }}
                className="min-h-[34px] px-2.5 py-1 bg-[#181326] hover:bg-[#231b37] border border-[#3a2f52] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={boardBoxRef}
            className="relative flex-1 min-h-0 flex items-center justify-center p-1.5 overflow-hidden"
          >
            <canvas
              ref={boardCanvasRef}
              width={BOARD_W}
              height={BOARD_H}
              style={
                fittedBoard.width && fittedBoard.height
                  ? { width: fittedBoard.width, height: fittedBoard.height }
                  : undefined
              }
              className="block max-h-full max-w-full aspect-[1/2] border-2 border-purple-700/70 shadow-[0_0_28px_rgba(139,92,246,0.22)]"
            />
            {hud.gameOver && !paused && (
              <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-3">
                <div
                  ref={endModalRef}
                  className="w-full max-w-xs bg-[#110c1b] border border-purple-500/70 p-4 text-center space-y-3 max-h-[94%] overflow-y-auto"
                >
                  {hud.won && (
                    <div className="flex justify-center">
                      <Trophy className="w-8 h-8 text-amber-400" />
                    </div>
                  )}
                  <h2 className="font-display text-xl text-white">
                    {hud.won
                      ? stageIdx === TETRIS_PHASES.length - 1
                        ? t.allStagesClearTitle
                        : t.stageClearTitle
                      : t.tetris.gameOver}
                  </h2>
                  <div className="text-sm font-mono-tabular text-amber-300">
                    {t.tetris.score}: {hud.score} · {t.tetris.lines}: {hud.lines}/{hud.targetLines}
                  </div>
                  {hud.won && autoNextSec !== null && stageIdx < TETRIS_PHASES.length - 1 && (
                    <div className="text-xs font-mono-tabular text-emerald-300">
                      {t.autoNextStageMsg
                        .replace('{next}', `${stageIdx + 2}`)
                        .replace('{sec}', `${autoNextSec}`)}
                    </div>
                  )}
                  {ds.externalDisplayActive && (
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          onBack();
                        }}
                        className="min-h-[42px] px-4 py-2 bg-[#1a1428] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                      >
                        {t.backHub}
                      </button>
                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          handleRestart();
                        }}
                        className="min-h-[42px] px-4 py-2 bg-[#1a1428] border border-purple-400 text-xs font-semibold text-white cursor-pointer"
                      >
                        {t.restart}
                      </button>
                      {hud.won && stageIdx < TETRIS_PHASES.length - 1 && (
                        <button
                          data-gp-item="true"
                          onClick={() => {
                            soundEngine.playUiClick();
                            handleNextStage();
                          }}
                          className="min-h-[42px] px-4 py-2 bg-purple-800 hover:bg-purple-700 border border-purple-300 text-xs font-semibold text-white cursor-pointer"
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

        {/* Hinge + Bottom Screen: Hold + Stats + Next + Arcade Pad */}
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
              className={`shrink-0 bg-[#0a0812] ${
                ds.orientation === 'horizontal' ? 'border-l border-[#29203a]' : ''
              } p-2 sm:p-2.5 flex flex-col justify-between gap-1.5 sm:gap-2 overflow-y-auto`}
            >
              <div className="grid grid-cols-3 gap-2 shrink-0">
                <div className="bg-[#0e0b16] border border-[#32274a] p-1.5 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-400">{t.tetris.hold}</div>
                  <canvas ref={holdCanvasRef} width={76} height={46} className="mx-auto block" />
                </div>
                <div className="bg-[#0e0b16] border border-[#32274a] px-2.5 py-1.5 text-xs font-mono-tabular flex flex-col justify-center space-y-0.5">
                  <div className="flex justify-between gap-1">
                    <span className="text-zinc-400">{t.tetris.score}</span>
                    <span className="text-amber-300 font-bold">{hud.score}</span>
                  </div>
                  <div className="flex justify-between gap-1">
                    <span className="text-zinc-400">{t.tetris.lines}</span>
                    <span className="text-cyan-300 font-bold">{hud.lines}/{hud.targetLines}</span>
                  </div>
                  <div className="flex justify-between gap-1">
                    <span className="text-zinc-400">{t.stageLabel}</span>
                    <span className="text-purple-300 font-bold">{stageIdx + 1}/{TETRIS_PHASES.length}</span>
                  </div>
                </div>
                <div className="bg-[#0e0b16] border border-[#32274a] p-1.5 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-400">{t.tetris.next}</div>
                  <canvas ref={nextCanvasRef} width={76} height={46} className="mx-auto block" />
                </div>
              </div>

              {hud.gameOver && !paused ? (
                <div className="flex-1 min-h-0 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    onClick={() => {
                      soundEngine.playUiClick();
                      onBack();
                    }}
                    className="flex-1 min-w-[100px] min-h-[52px] bg-[#1a1428] hover:bg-[#231b37] border-2 border-zinc-600 text-sm font-semibold text-zinc-100 cursor-pointer"
                  >
                    {t.backHub}
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.playUiClick();
                      handleRestart();
                    }}
                    className="flex-1 min-w-[100px] min-h-[52px] bg-[#1a1428] hover:bg-[#231b37] border-2 border-purple-400 text-sm font-bold text-white cursor-pointer"
                  >
                    {t.restart}
                  </button>
                  {hud.won && stageIdx < TETRIS_PHASES.length - 1 && (
                    <button
                      onClick={() => {
                        soundEngine.playUiClick();
                        handleNextStage();
                      }}
                      className="flex-1 min-w-[120px] min-h-[52px] bg-purple-800 hover:bg-purple-700 border-2 border-purple-300 text-sm font-bold text-white cursor-pointer"
                    >
                      {t.nextStageLabel}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex-1 min-h-0 grid grid-cols-3 gap-2">
                  <button
                    onPointerDown={() => queueAct('left')}
                    className="min-h-[44px] bg-[#1a1428] active:bg-purple-900 border border-purple-700/60 text-base font-bold text-white touch-none cursor-pointer"
                  >
                    {t.tetris.left}
                  </button>
                  <button
                    onPointerDown={() => queueAct('down')}
                    className="min-h-[44px] bg-[#1a1428] active:bg-purple-900 border border-purple-700/60 text-base font-bold text-white touch-none cursor-pointer"
                  >
                    {t.tetris.down}
                  </button>
                  <button
                    onPointerDown={() => queueAct('right')}
                    className="min-h-[44px] bg-[#1a1428] active:bg-purple-900 border border-purple-700/60 text-base font-bold text-white touch-none cursor-pointer"
                  >
                    {t.tetris.right}
                  </button>
                  <button
                    onPointerDown={() => queueAct('rotate')}
                    className="min-h-[44px] bg-purple-900/80 active:bg-purple-700 border border-purple-500 text-xs sm:text-sm font-semibold text-white touch-none cursor-pointer"
                  >
                    {t.tetris.rotate}
                  </button>
                  <button
                    onPointerDown={() => queueAct('drop')}
                    className="min-h-[44px] bg-cyan-900/80 active:bg-cyan-700 border border-cyan-500 text-xs sm:text-sm font-semibold text-white touch-none cursor-pointer"
                  >
                    {t.tetris.drop}
                  </button>
                  <button
                    onPointerDown={() => queueAct('hold')}
                    className="min-h-[44px] bg-[#1a1428] active:bg-zinc-800 border border-zinc-600 text-xs sm:text-sm text-zinc-200 touch-none cursor-pointer"
                  >
                    {t.tetris.holdBtn}
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        <MinigamePauseModal
          open={paused}
          title={t.cards.spooky_tetris.title}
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
    <div className="relative w-full h-[100dvh] bg-[#06050b] flex flex-col overflow-hidden select-none pb-[env(safe-area-inset-bottom)]">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 px-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] py-2 sm:py-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] bg-[#0e0b16] border-b border-[#2e2440] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
            className="min-h-[38px] px-2.5 sm:px-3 py-1.5 bg-[#181326] hover:bg-[#231b37] border border-[#3a2f52] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.backHub}
          </button>
          <span className="font-display text-sm sm:text-base text-purple-200 hidden md:flex items-center gap-1.5 truncate">
            <Ghost className="w-4 h-4 text-cyan-300 shrink-0" />
            {t.cards.spooky_tetris.title}
          </span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto max-w-full">
          <span className="text-[11px] font-mono-tabular text-zinc-400 hidden lg:inline mr-1">
            {t.stageLabel}:
          </span>
          {TETRIS_PHASES.map((_, i) => (
            <button
              key={i}
              onClick={() => selectStage(i)}
              data-testid={`tetris-stage-btn-${i + 1}`}
              className={`min-h-[30px] min-w-[26px] px-1.5 py-0.5 text-[11px] font-mono-tabular border cursor-pointer shrink-0 ${
                stageIdx === i
                  ? 'bg-purple-800 border-purple-400 text-white font-bold'
                  : 'bg-[#181326] border-[#3a2f52] text-zinc-400 hover:text-white'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              soundEngine.playUiClick();
              setPaused((p) => !p);
            }}
            aria-label={pauseLabel}
            className="min-h-[38px] px-2.5 py-1.5 bg-[#181326] hover:bg-[#231b37] border border-[#3a2f52] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              soundEngine.playUiClick();
              handleRestart();
            }}
            className="min-h-[38px] px-2.5 sm:px-3 py-1.5 bg-[#181326] hover:bg-[#231b37] border border-[#3a2f52] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.restart}
          </button>
        </div>
      </div>

      {/* Responsive Play Area tailored for Smartphone Portrait, Smartphone Landscape, Tablet, and PC */}
      <div
        className={`flex-1 min-h-0 flex items-center justify-center overflow-hidden ${
          isLandscapePhone
            ? 'flex-row gap-3 px-3 py-2'
            : layout === 'smartphone'
              ? 'flex-col gap-2 px-2.5 py-2'
              : 'flex-row gap-5 lg:gap-7 p-4'
        }`}
      >
        {/* Smartphone Portrait Compact HUD Strip (Hold + Stats + Next always visible) */}
        {layout === 'smartphone' && !isLandscapePhone ? (
          <div className="w-full max-w-xs grid grid-cols-3 gap-1.5 shrink-0">
            <div className="bg-[#0e0b16] border border-[#32274a] px-2 py-1 text-center">
              <div className="text-[10px] uppercase tracking-wider text-zinc-400">
                {t.tetris.hold}
              </div>
              <canvas ref={holdCanvasRef} width={72} height={44} className="mx-auto block" />
            </div>
            <div className="bg-[#0e0b16] border border-[#32274a] px-2 py-1 text-[11px] font-mono-tabular flex flex-col justify-center space-y-0.5">
              <div className="flex justify-between gap-1">
                <span className="text-zinc-400">{t.tetris.score}</span>
                <span className="text-amber-300 font-bold">{hud.score}</span>
              </div>
              <div className="flex justify-between gap-1">
                <span className="text-zinc-400">{t.tetris.lines}</span>
                <span className="text-cyan-300 font-bold">{hud.lines}/{hud.targetLines}</span>
              </div>
              <div className="flex justify-between gap-1">
                <span className="text-zinc-400">{t.stageLabel}</span>
                <span className="text-purple-300 font-bold">{stageIdx + 1}/{TETRIS_PHASES.length}</span>
              </div>
            </div>
            <div className="bg-[#0e0b16] border border-[#32274a] px-2 py-1 text-center">
              <div className="text-[10px] uppercase tracking-wider text-zinc-400">
                {t.tetris.next}
              </div>
              <canvas ref={nextCanvasRef} width={72} height={44} className="mx-auto block" />
            </div>
          </div>
        ) : (
          /* Hold + Stats Left Column (Tablet, PC, Landscape Phone) */
          <div className="flex flex-col items-stretch gap-2.5 shrink-0">
            <div className="bg-[#0e0b16] border border-[#32274a] px-3 py-2 text-center min-w-[92px]">
              <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
                {t.tetris.hold}
              </div>
              <canvas
                ref={holdCanvasRef}
                width={isLandscapePhone ? 72 : 84}
                height={isLandscapePhone ? 48 : 64}
                className="mx-auto block"
              />
            </div>
            <div className="bg-[#0e0b16] border border-[#32274a] px-3 py-2 text-xs font-mono-tabular space-y-1 min-w-[92px]">
              <div>
                <span className="text-zinc-400">{t.tetris.score}: </span>
                <span className="text-amber-300 font-bold">{hud.score}</span>
              </div>
              <div>
                <span className="text-zinc-400">{t.tetris.lines}: </span>
                <span className="text-cyan-300 font-bold">{hud.lines}/{hud.targetLines}</span>
              </div>
              <div>
                <span className="text-zinc-400">{t.stageLabel}: </span>
                <span className="text-purple-300 font-bold">{stageIdx + 1}/{TETRIS_PHASES.length}</span>
              </div>
            </div>
          </div>
        )}

        {/* Main 10x20 Ghost Board — scales proportionally & strictly centered */}
        <div
          ref={boardBoxRef}
          className="relative flex-1 min-h-0 flex items-center justify-center w-full max-w-[460px] h-full overflow-hidden"
        >
          <canvas
            ref={boardCanvasRef}
            width={BOARD_W}
            height={BOARD_H}
            style={
              fittedBoard.width && fittedBoard.height
                ? { width: fittedBoard.width, height: fittedBoard.height }
                : undefined
            }
            className="block max-h-full max-w-full aspect-[1/2] border-2 border-purple-700/70 shadow-[0_0_32px_rgba(139,92,246,0.22)]"
          />

          {hud.gameOver && !paused && (
            <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-2.5 sm:p-4">
              <div
                ref={endModalRef}
                className="w-full max-w-xs bg-[#110c1b] border border-purple-500/70 p-4 sm:p-5 text-center space-y-3 max-h-[92dvh] overflow-y-auto"
              >
                {hud.won && (
                  <div className="flex justify-center">
                    <Trophy className="w-9 h-9 text-amber-400" />
                  </div>
                )}
                <h2 className="font-display text-xl text-white">
                  {hud.won
                    ? stageIdx === TETRIS_PHASES.length - 1
                      ? t.allStagesClearTitle
                      : t.stageClearTitle
                    : t.tetris.gameOver}
                </h2>
                <div className="text-sm font-mono-tabular text-amber-300">
                  {t.tetris.score}: {hud.score} · {t.tetris.lines}: {hud.lines}/{hud.targetLines}
                </div>
                {hud.won && autoNextSec !== null && stageIdx < TETRIS_PHASES.length - 1 && (
                  <div className="text-xs font-mono-tabular text-emerald-300">
                    {t.autoNextStageMsg
                      .replace('{next}', `${stageIdx + 2}`)
                      .replace('{sec}', `${autoNextSec}`)}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      onBack();
                    }}
                    className="min-h-[42px] px-4 py-2 bg-[#1a1428] border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
                  >
                    {t.backHub}
                  </button>
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      handleRestart();
                    }}
                    className="min-h-[42px] px-4 py-2 bg-[#1a1428] border border-purple-400 text-xs font-semibold text-white cursor-pointer"
                  >
                    {t.restart}
                  </button>
                  {hud.won && stageIdx < TETRIS_PHASES.length - 1 && (
                    <button
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playUiClick();
                        handleNextStage();
                      }}
                      className="min-h-[42px] px-4 py-2 bg-purple-800 hover:bg-purple-700 border border-purple-300 text-xs font-semibold text-white cursor-pointer"
                    >
                      {t.nextStageLabel}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Next Piece (+ Side Controls in Landscape Phone) */}
        {(layout !== 'smartphone' || isLandscapePhone) && (
          <div className="flex flex-col gap-2.5 shrink-0">
            <div className="bg-[#0e0b16] border border-[#32274a] px-3 py-2 text-center min-w-[96px]">
              <div className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
                {t.tetris.next}
              </div>
              <canvas
                ref={nextCanvasRef}
                width={isLandscapePhone ? 72 : 88}
                height={isLandscapePhone ? 50 : 72}
                className="mx-auto block"
              />
            </div>

            {showTouchControls && isLandscapePhone && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onPointerDown={() => queueAct('left')}
                  className="min-w-[46px] min-h-[42px] bg-[#1a1428] border border-purple-700/60 text-sm text-white touch-none"
                >
                  {t.tetris.left}
                </button>
                <button
                  onPointerDown={() => queueAct('right')}
                  className="min-w-[46px] min-h-[42px] bg-[#1a1428] border border-purple-700/60 text-sm text-white touch-none"
                >
                  {t.tetris.right}
                </button>
                <button
                  onPointerDown={() => queueAct('down')}
                  className="min-w-[46px] min-h-[42px] bg-[#1a1428] border border-purple-700/60 text-sm text-white touch-none"
                >
                  {t.tetris.down}
                </button>
                <button
                  onPointerDown={() => queueAct('rotate')}
                  className="min-h-[42px] px-2 bg-purple-900/80 border border-purple-500 text-xs font-semibold text-white touch-none"
                >
                  {t.tetris.rotate}
                </button>
                <button
                  onPointerDown={() => queueAct('drop')}
                  className="min-h-[42px] px-2 bg-cyan-900/80 border border-cyan-500 text-xs font-semibold text-white touch-none"
                >
                  {t.tetris.drop}
                </button>
                <button
                  onPointerDown={() => queueAct('hold')}
                  className="min-h-[42px] px-2 bg-[#1a1428] border border-zinc-600 text-xs text-zinc-200 touch-none"
                >
                  {t.tetris.holdBtn}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls Bar (Portrait Smartphone & Tablet) */}
      {showTouchControls && !isLandscapePhone && (
        <div className="px-2 pb-2 pt-1 grid grid-cols-3 sm:flex sm:items-center sm:justify-center gap-1.5 bg-[#0b0812] border-t border-[#261d36] shrink-0">
          <button
            onPointerDown={() => queueAct('left')}
            className="min-h-[40px] sm:min-h-[46px] sm:min-w-[56px] bg-[#1a1428] active:bg-purple-900 border border-purple-700/60 text-sm text-white touch-none"
          >
            {t.tetris.left}
          </button>
          <button
            onPointerDown={() => queueAct('down')}
            className="min-h-[40px] sm:min-h-[46px] sm:min-w-[56px] bg-[#1a1428] active:bg-purple-900 border border-purple-700/60 text-sm text-white touch-none"
          >
            {t.tetris.down}
          </button>
          <button
            onPointerDown={() => queueAct('right')}
            className="min-h-[40px] sm:min-h-[46px] sm:min-w-[56px] bg-[#1a1428] active:bg-purple-900 border border-purple-700/60 text-sm text-white touch-none"
          >
            {t.tetris.right}
          </button>
          <button
            onPointerDown={() => queueAct('rotate')}
            className="min-h-[40px] sm:min-h-[46px] px-3 bg-purple-900/80 active:bg-purple-700 border border-purple-500 text-xs font-semibold text-white touch-none"
          >
            {t.tetris.rotate}
          </button>
          <button
            onPointerDown={() => queueAct('drop')}
            className="min-h-[40px] sm:min-h-[46px] px-3 bg-cyan-900/80 active:bg-cyan-700 border border-cyan-500 text-xs font-semibold text-white touch-none"
          >
            {t.tetris.drop}
          </button>
          <button
            onPointerDown={() => queueAct('hold')}
            className="min-h-[40px] sm:min-h-[46px] px-3 bg-[#1a1428] active:bg-zinc-800 border border-zinc-600 text-xs text-zinc-200 touch-none"
          >
            {t.tetris.holdBtn}
          </button>
        </div>
      )}

      <MinigamePauseModal
        open={paused}
        title={t.cards.spooky_tetris.title}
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
};
