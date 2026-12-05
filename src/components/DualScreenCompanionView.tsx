import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  BookOpen,
  Candy,
  Crosshair,
  Eye,
  Flashlight,
  Hand,
  Heart,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { TILE_SIZE, ROOMS } from '../game/worldData';
import { MINIGAME_TRANSLATIONS } from '../i18n/minigameTranslations';
import { TRANSLATIONS } from '../i18n/translations';
import { Language } from '../types/game';
import {
  BridgeStorySnapshot,
  DUAL_SCREEN_COPY,
  DualScreenStateSnapshot,
  sendCompanionHeartbeat,
  sendDualScreenCommand,
  subscribeDualScreenState,
} from '../utils/dualScreenBridge';
import { DialogueBox } from './DialogueBox';
import { TouchControls } from './TouchControls';

const CompanionRadarMap: React.FC<{ story: BridgeStorySnapshot; label: string }> = ({
  story,
  label,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    const room = ROOMS[story.roomId];
    if (!c || !room) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const cw = c.width;
    const ch = c.height;
    ctx.fillStyle = '#09080f';
    ctx.fillRect(0, 0, cw, ch);

    const mapW = room.width * TILE_SIZE;
    const mapH = room.height * TILE_SIZE;
    const pad = 8;
    const scale = Math.min((cw - pad * 2) / mapW, (ch - pad * 2) / mapH);
    const ox = (cw - mapW * scale) / 2;
    const oy = (ch - mapH * scale) / 2;

    ctx.fillStyle = '#15121d';
    ctx.fillRect(ox, oy, mapW * scale, mapH * scale);

    if (room.floorZones) {
      for (const z of room.floorZones) {
        const zx = ox + z.x * TILE_SIZE * scale;
        const zy = oy + z.y * TILE_SIZE * scale;
        const zw = z.w * TILE_SIZE * scale;
        const zh = z.h * TILE_SIZE * scale;
        if (z.style === 'checker') {
          ctx.fillStyle = '#252230';
        } else if (z.style === 'wood') {
          ctx.fillStyle = '#2b1d17';
        } else if (z.style === 'carpet_dots') {
          ctx.fillStyle = '#1d2228';
        } else if (z.style === 'marble') {
          ctx.fillStyle = '#1e1b29';
        } else if (z.style === 'tile') {
          ctx.fillStyle = '#1a202c';
        } else {
          ctx.fillStyle = '#191722';
        }
        ctx.fillRect(zx, zy, zw, zh);
      }
    }

    ctx.strokeStyle = '#52465a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox, oy, mapW * scale, mapH * scale);

    if (room.cutoutBlocks) {
      ctx.fillStyle = '#09080f';
      for (const b of room.cutoutBlocks) {
        ctx.fillRect(
          ox + b.x * TILE_SIZE * scale,
          oy + b.y * TILE_SIZE * scale,
          b.w * TILE_SIZE * scale,
          b.h * TILE_SIZE * scale
        );
      }
    }

    for (const prop of room.props) {
      const px = ox + prop.x * TILE_SIZE * scale;
      const py = oy + prop.y * TILE_SIZE * scale;
      const pw = Math.max(2, prop.w * TILE_SIZE * scale);
      const ph = Math.max(2, prop.h * TILE_SIZE * scale);
      if (prop.isHideSpot) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.fillRect(px, py, pw, ph);
      } else if (prop.solid) {
        ctx.fillStyle = '#2d2638';
        ctx.fillRect(px, py, pw, ph);
      }
    }

    for (const door of room.doors) {
      const dx = ox + door.x * TILE_SIZE * scale;
      const dy = oy + door.y * TILE_SIZE * scale;
      const dw = Math.max(4, door.w * TILE_SIZE * scale);
      const dh = Math.max(4, door.h * TILE_SIZE * scale);
      ctx.fillStyle = door.lockedBy ? '#ef4444' : '#f59e0b';
      ctx.fillRect(dx, dy, dw, dh);
    }

    if (!story.invisible && story.stalkerRoom === story.roomId) {
      const sx = ox + story.stalkerX * scale;
      const sy = oy + story.stalkerY * scale;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    const plx = ox + story.playerX * scale;
    const ply = oy + story.playerY * scale;
    ctx.save();
    ctx.translate(plx, ply);
    ctx.rotate(story.playerAngle);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(5.5, 0);
    ctx.lineTo(-4, -3.5);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(-4, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [story]);

  return (
    <div className="relative w-full h-full bg-[#09080f] border border-[#2d2534] overflow-hidden flex flex-col">
      <div className="px-2 py-1 text-[10px] font-mono-tabular uppercase tracking-wider text-indigo-300 bg-[#120f1a] border-b border-[#251f2d] flex items-center justify-between gap-1 shrink-0">
        <span className="truncate">{label}</span>
        <span className="text-amber-300/90 shrink-0">{ROOMS[story.roomId]?.doors.length ?? 0}</span>
      </div>
      <canvas ref={canvasRef} width={260} height={140} className="w-full flex-1 min-h-0 block" />
    </div>
  );
};

export const DualScreenCompanionView: React.FC<{ fallbackLanguage: Language }> = ({
  fallbackLanguage,
}) => {
  const [snap, setSnap] = useState<DualScreenStateSnapshot | null>(null);
  const slenderMovePtr = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const slenderLookPtr = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    sendCompanionHeartbeat(true);
    const hbId = window.setInterval(() => {
      sendCompanionHeartbeat(true);
    }, 350);
    const unsub = subscribeDualScreenState((next) => setSnap(next));
    const onUnload = () => sendCompanionHeartbeat(false);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.clearInterval(hbId);
      window.removeEventListener('beforeunload', onUnload);
      sendCompanionHeartbeat(false);
      unsub();
    };
  }, []);

  const lang = snap?.language ?? fallbackLanguage;
  const t = TRANSLATIONS[lang];
  const mt = MINIGAME_TRANSLATIONS[lang];
  const dc = DUAL_SCREEN_COPY[lang];

  if (!snap) {
    return (
      <div className="w-full h-[100dvh] bg-[#08070c] text-[#f3eee8] flex flex-col items-center justify-center p-5 text-center gap-3 select-none">
        <Layers className="w-10 h-10 text-indigo-400 animate-pulse" />
        <h1 className="font-display text-xl text-indigo-100">{dc.companionWaitingTitle}</h1>
        <p className="text-xs text-zinc-400 max-w-sm leading-relaxed">{dc.companionWaitingDesc}</p>
      </div>
    );
  }

  // Story Gameplay Companion Deck
  if ((snap.screen === 'PLAYING' || snap.screen === 'PAUSED') && snap.story) {
    const st = snap.story;
    const mins = Math.floor(st.elapsedSeconds / 60);
    const secs = st.elapsedSeconds % 60;
    const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    return (
      <div className="w-full h-[100dvh] bg-[#09080f] text-[#f3eee8] flex flex-col p-2.5 gap-2 overflow-hidden select-none">
        {/* Header Bar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-[#100d18] border border-[#2c2336] px-3 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xs font-semibold text-[#efe8df] truncate">
              {t.rooms[st.roomId] ?? st.roomId}
            </span>
            <span className="font-mono-tabular text-[11px] text-zinc-400">{formattedTime}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <Heart className={`w-3.5 h-3.5 ${st.isIllusion ? 'text-purple-400' : 'text-red-400'}`} />
              <div className="w-14 h-1.5 bg-zinc-900 overflow-hidden">
                <div
                  className={`h-full origin-left ${st.isIllusion ? 'bg-purple-500' : 'bg-red-600'}`}
                  style={{ transform: `scaleX(${st.hp / 100})` }}
                />
              </div>
              <span className="font-mono-tabular text-[10px]">{st.hp}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className={`w-3.5 h-3.5 ${st.isIllusion ? 'text-purple-300' : 'text-sky-300'}`} />
              <div className="w-14 h-1.5 bg-zinc-900 overflow-hidden">
                <div
                  className={`h-full origin-left ${st.isIllusion ? 'bg-purple-500' : st.sanity < 35 ? 'bg-red-500' : 'bg-sky-400'}`}
                  style={{ transform: `scaleX(${st.sanity / 100})` }}
                />
              </div>
              <span className="font-mono-tabular text-[10px]">{st.sanity}</span>
            </div>
            <button
              onClick={() => sendDualScreenCommand({ type: 'story_inventory' })}
              className="min-h-[36px] px-2.5 py-1 bg-[#181422] hover:bg-[#241e33] border border-[#3d324a] text-xs flex items-center gap-1 cursor-pointer"
              aria-label={t.inventoryTitle}
            >
              <Backpack className="w-3.5 h-3.5 text-amber-300" />
            </button>
            {st.hasSmartphone && (
              <button
                onClick={() => sendDualScreenCommand({ type: 'story_smartphone' })}
                className="min-h-[36px] px-2.5 py-1 bg-purple-950/85 hover:bg-purple-900 border border-purple-500/60 text-xs flex items-center gap-1 cursor-pointer"
                aria-label="Smartphone"
              >
                <Smartphone className="w-3.5 h-3.5 text-purple-300" />
              </button>
            )}
            <button
              onClick={() => sendDualScreenCommand({ type: 'story_pause' })}
              className="min-h-[36px] px-2.5 py-1 bg-[#181422] hover:bg-[#241e33] border border-[#3d324a] text-xs flex items-center gap-1 cursor-pointer"
              aria-label={t.hudPause}
            >
              <Pause className="w-3.5 h-3.5 text-zinc-200" />
            </button>
          </div>
        </div>

        {/* Trap QTE */}
        {st.trapQteActive && !st.dialogue && !st.isPaused && (
          <div className="shrink-0 bg-[#1a0a10] border border-red-500 px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-xs font-bold text-red-200 mb-1">
                <span>{t.trapQteTitle}</span>
                <span className="font-mono-tabular text-amber-300">{st.trapQteTimeLeft.toFixed(1)}s</span>
              </div>
              <div className="h-1.5 w-full bg-zinc-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-amber-400 origin-left"
                  style={{ transform: `scaleX(${Math.min(1, st.trapQteProgress / 100)})` }}
                />
              </div>
            </div>
            <button
              onClick={() => sendDualScreenCommand({ type: 'story_trap_tap' })}
              className="min-h-[42px] px-4 bg-red-700 hover:bg-red-600 text-white font-bold text-xs border border-red-400 cursor-pointer shrink-0"
            >
              {t.trapQteAction}
            </button>
          </div>
        )}

        {/* Pause Quick Resume Bar */}
        {st.isPaused ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-4 bg-[#0d0b14] border border-[#2c2336]">
            <h2 className="font-display text-2xl text-[#f5f0ea]">{t.pauseTitle}</h2>
            <button
              onClick={() => sendDualScreenCommand({ type: 'app_pause_resume' })}
              className="min-h-[46px] w-full max-w-xs py-3 bg-red-900 hover:bg-red-800 border border-red-500 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              {t.resume}
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex gap-2.5 overflow-hidden">
            {st.dialogue ? (
              <DialogueBox
                inlineDualScreen
                line={st.dialogue}
                playerName={st.playerName}
                playerGender={st.playerGender}
                playerHp={st.hp}
                playerSanity={st.sanity}
                isDanger={st.stalkerDistance < 330 && !st.isHiding && !st.invisible}
                controlMode="touch"
                voiceEnabled={false}
                t={t}
                onAdvance={() => sendDualScreenCommand({ type: 'story_dialogue_advance' })}
                onChoice={(actionId) =>
                  sendDualScreenCommand({ type: 'story_dialogue_choice', actionId })
                }
              />
            ) : (
              <>
                <div className="w-[45%] min-w-0 flex flex-col gap-2">
                  <div className="flex-1 min-h-0">
                    <CompanionRadarMap story={st} label={t.dualScreenMapLabel} />
                  </div>
                  <div className="shrink-0 grid grid-cols-3 gap-1.5">
                    <button
                      disabled={st.bandageCount <= 0}
                      onClick={() =>
                        sendDualScreenCommand({ type: 'story_use_item', itemId: 'bandage' })
                      }
                      className="min-h-[38px] px-1.5 bg-[#14111d] hover:bg-[#1e192c] disabled:opacity-40 border border-red-800/60 text-xs text-red-200 font-mono-tabular cursor-pointer"
                    >
                      +HP ({st.bandageCount})
                    </button>
                    <button
                      disabled={st.pillCount <= 0}
                      onClick={() =>
                        sendDualScreenCommand({ type: 'story_use_item', itemId: 'calming_pill' })
                      }
                      className="min-h-[38px] px-1.5 bg-[#14111d] hover:bg-[#1e192c] disabled:opacity-40 border border-sky-800/60 text-xs text-sky-200 font-mono-tabular cursor-pointer"
                    >
                      +SAN ({st.pillCount})
                    </button>
                    <button
                      disabled={st.medkitCount <= 0}
                      onClick={() =>
                        sendDualScreenCommand({ type: 'story_use_item', itemId: 'medkit' })
                      }
                      className="min-h-[38px] px-1.5 bg-[#14111d] hover:bg-[#1e192c] disabled:opacity-40 border border-emerald-800/60 text-xs text-emerald-200 font-mono-tabular cursor-pointer"
                    >
                      MED ({st.medkitCount})
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-w-0 bg-[#0d0b14] border border-[#2a2234] flex items-center justify-center overflow-hidden">
                  <TouchControls
                    inlineDualScreen
                    t={t}
                    hasSmartphone={st.hasSmartphone}
                    hasInfinitePistol={st.hasInfinitePistol}
                    pistolReady={st.pistolReady}
                    onMoveVector={(dx, dy) =>
                      sendDualScreenCommand({ type: 'story_move', dx, dy })
                    }
                    onSprintChange={(active) =>
                      sendDualScreenCommand({ type: 'story_sprint', active })
                    }
                    onInteract={() =>
                      sendDualScreenCommand({
                        type: st.trapQteActive ? 'story_trap_tap' : 'story_interact',
                      })
                    }
                    onFirePistol={() => sendDualScreenCommand({ type: 'story_pistol' })}
                    onOpenSmartphone={() =>
                      sendDualScreenCommand({ type: 'story_smartphone' })
                    }
                    onPause={() => sendDualScreenCommand({ type: 'story_pause' })}
                  />
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  // Minigame Companion Deck
  if (snap.screen === 'MINIGAME_PLAY' && snap.minigame) {
    const mg = snap.minigame;
    const cmd = (action: string, extra?: { value?: number | boolean; dx?: number; dy?: number }) =>
      sendDualScreenCommand({ type: 'minigame_action', minigame: mg.id, action, ...extra });

    return (
      <div className="w-full h-[100dvh] bg-[#0a0811] text-[#f3eee8] flex flex-col p-2.5 gap-2 overflow-hidden select-none">
        {/* Top Minigame Strip */}
        <div className="shrink-0 flex items-center justify-between gap-2 bg-[#120e1c] border border-[#2f2542] px-3 py-1.5">
          <span className="font-display text-sm text-purple-200 truncate">{mg.title}</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => cmd('pause')}
              className="min-h-[34px] px-2.5 bg-[#1b1526] border border-[#3a2e4f] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => cmd('restart')}
              className="min-h-[34px] px-2.5 bg-[#1b1526] border border-[#3a2e4f] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => cmd('back')}
              className="min-h-[34px] px-2.5 bg-[#1b1526] border border-[#3a2e4f] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Telemetry Cards */}
        {mg.stats.length > 0 && (
          <div
            className={`grid gap-1.5 text-center font-mono-tabular text-xs shrink-0 ${
              mg.stats.length === 3 ? 'grid-cols-3' : 'grid-cols-4'
            }`}
          >
            {mg.stats.map((s, idx) => (
              <div key={idx} className="bg-[#15111e] border border-[#322642] p-1.5">
                <div className="text-[10px] text-zinc-400 uppercase truncate">{s.label}</div>
                <div className="text-sm font-bold text-amber-300 truncate">{s.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Pause or Ended Bottom Action Buttons */}
        {mg.paused || mg.ended ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2.5 bg-[#0f0c17] border border-[#342848] p-4">
            <div className="text-xs font-mono-tabular uppercase tracking-wider text-amber-300">
              {mg.paused ? dc.minigamePausedTitle : mg.title}
            </div>
            <div className="w-full max-w-xs flex flex-col gap-2">
              {mg.paused && (
                <button
                  onClick={() => cmd('pause')}
                  className="min-h-[44px] w-full bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  {t.resume}
                </button>
              )}
              <button
                onClick={() => cmd('restart')}
                className="min-h-[44px] w-full bg-[#1a1526] hover:bg-[#261f38] border border-purple-600/70 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {mt.restart}
              </button>
              <button
                onClick={() => cmd('back')}
                className="min-h-[44px] w-full bg-[#120e1a] hover:bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {mt.backHub}
              </button>
            </div>
          </div>
        ) : mg.id === 'endless_runner' ? (
          <div className="flex-1 min-h-0 grid grid-cols-2 gap-3">
            <button
              onPointerDown={() => cmd('slide', { value: true })}
              onPointerUp={() => cmd('slide_release')}
              onPointerCancel={() => cmd('slide_release')}
              onPointerLeave={() => cmd('slide_release')}
              className="w-full h-full bg-indigo-950/80 active:bg-purple-800 border-2 border-indigo-500/75 text-white font-display text-lg flex flex-col items-center justify-center gap-1 touch-none cursor-pointer"
            >
              <span>{mt.runner.duck}</span>
              <span className="text-[11px] font-mono-tabular text-indigo-200/80">1-TAP SLIDE (↓)</span>
            </button>
            <button
              onPointerDown={() => cmd('jump')}
              className="w-full h-full bg-red-950/90 active:bg-red-700 border-2 border-red-500 text-white font-display text-lg flex flex-col items-center justify-center gap-1 touch-none cursor-pointer"
            >
              <span>{mt.runner.jump}</span>
              <span className="text-[11px] font-mono-tabular text-red-200/80">DOUBLE JUMP (↑)</span>
            </button>
          </div>
        ) : mg.id === 'spooky_tetris' ? (
          <div className="flex-1 min-h-0 grid grid-cols-3 gap-2">
            <button onPointerDown={() => cmd('left')} className="min-h-[46px] bg-[#1a1428] active:bg-purple-900 border border-purple-700/60 text-base font-bold text-white touch-none cursor-pointer">{mt.tetris.left}</button>
            <button onPointerDown={() => cmd('down')} className="min-h-[46px] bg-[#1a1428] active:bg-purple-900 border border-purple-700/60 text-base font-bold text-white touch-none cursor-pointer">{mt.tetris.down}</button>
            <button onPointerDown={() => cmd('right')} className="min-h-[46px] bg-[#1a1428] active:bg-purple-900 border border-purple-700/60 text-base font-bold text-white touch-none cursor-pointer">{mt.tetris.right}</button>
            <button onPointerDown={() => cmd('rotate')} className="min-h-[46px] bg-purple-900/80 active:bg-purple-700 border border-purple-500 text-xs font-semibold text-white touch-none cursor-pointer">{mt.tetris.rotate}</button>
            <button onPointerDown={() => cmd('drop')} className="min-h-[46px] bg-cyan-900/80 active:bg-cyan-700 border border-cyan-500 text-xs font-semibold text-white touch-none cursor-pointer">{mt.tetris.drop}</button>
            <button onPointerDown={() => cmd('hold')} className="min-h-[46px] bg-[#1a1428] active:bg-zinc-800 border border-zinc-600 text-xs text-zinc-200 touch-none cursor-pointer">{mt.tetris.holdBtn}</button>
          </div>
        ) : mg.id === 'kart3d' ? (
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-start sm:justify-center gap-1 overflow-x-auto shrink-0 pb-0.5">
              {mt.kart.levels.map((lvlName, idx) => (
                <button
                  key={idx}
                  onClick={() => cmd('level', { value: idx })}
                  title={lvlName}
                  className={`min-h-[32px] px-2 py-1 text-[11px] border cursor-pointer whitespace-nowrap shrink-0 ${
                    mg.kartLevelIdx === idx
                      ? 'bg-red-900 border-red-500 text-white font-semibold'
                      : 'bg-[#141118] border-[#2d2531] text-zinc-400 hover:text-white'
                  }`}
                >
                  {mg.kartLevelIdx === idx ? lvlName : `${idx + 1}`}
                </button>
              ))}
            </div>
            <div className="flex-1 flex items-center justify-between gap-2">
              <div className="flex gap-2 h-full">
                <button
                  onPointerDown={() => cmd('left', { value: true })}
                  onPointerUp={() => cmd('left', { value: false })}
                  onPointerCancel={() => cmd('left', { value: false })}
                  className="min-w-[82px] h-full bg-[#16121d] active:bg-red-900 border border-zinc-600 text-xs font-semibold text-white touch-none cursor-pointer"
                >
                  {mt.kart.steerLeft}
                </button>
                <button
                  onPointerDown={() => cmd('right', { value: true })}
                  onPointerUp={() => cmd('right', { value: false })}
                  onPointerCancel={() => cmd('right', { value: false })}
                  className="min-w-[82px] h-full bg-[#16121d] active:bg-red-900 border border-zinc-600 text-xs font-semibold text-white touch-none cursor-pointer"
                >
                  {mt.kart.steerRight}
                </button>
              </div>
              <div className="flex gap-2 h-full">
                <button
                  onPointerDown={() => cmd('brake', { value: true })}
                  onPointerUp={() => cmd('brake', { value: false })}
                  onPointerCancel={() => cmd('brake', { value: false })}
                  className="min-w-[74px] h-full bg-[#16121d] active:bg-amber-900 border border-zinc-600 text-xs font-semibold text-amber-200 touch-none cursor-pointer"
                >
                  {mt.kart.brake}
                </button>
                <button
                  onPointerDown={() => cmd('gas', { value: true })}
                  onPointerUp={() => cmd('gas', { value: false })}
                  onPointerCancel={() => cmd('gas', { value: false })}
                  className="min-w-[96px] h-full bg-red-900/95 active:bg-red-700 border border-red-500 text-xs font-bold text-white touch-none cursor-pointer"
                >
                  {mt.kart.gas}
                </button>
              </div>
            </div>
          </div>
        ) : mg.id === 'candy_hunt' ? (
          <div className="flex-1 min-h-0 flex gap-2.5">
            <div
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                const r = e.currentTarget.getBoundingClientRect();
                cmd('move', {
                  dx: (e.clientX - r.left) / Math.max(1, r.width),
                  dy: (e.clientY - r.top) / Math.max(1, r.height),
                });
              }}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pointerType === 'touch') {
                  const r = e.currentTarget.getBoundingClientRect();
                  cmd('move', {
                    dx: (e.clientX - r.left) / Math.max(1, r.width),
                    dy: (e.clientY - r.top) / Math.max(1, r.height),
                  });
                }
              }}
              onPointerUp={() => cmd('stop')}
              onPointerCancel={() => cmd('stop')}
              className="flex-1 bg-[#130e1c] border-2 border-pink-800/60 flex flex-col items-center justify-center text-center p-2 touch-none cursor-crosshair"
            >
              <Candy className="w-7 h-7 text-pink-400/75 mb-1" />
              <span className="text-xs font-semibold text-pink-200">{mt.cards.candy_hunt.title}</span>
              <span className="text-[10px] text-zinc-400">{mt.candy.dash} / Move</span>
            </div>
            <button
              onPointerDown={() => cmd('dash')}
              className="w-36 bg-purple-900/90 active:bg-purple-700 border-2 border-purple-400 text-sm font-bold text-white flex flex-col items-center justify-center gap-1.5 cursor-pointer touch-none shrink-0"
            >
              <Zap className="w-6 h-6 text-amber-300" />
              <span>{mt.candy.dash}</span>
            </button>
          </div>
        ) : mg.id === 'angry_haunt' ? (
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-2">
            <div className="grid grid-cols-4 gap-1.5 shrink-0">
              {[0, 1, 2, 3].map((idx) => (
                <button
                  key={idx}
                  onClick={() => cmd('stage', { value: idx })}
                  className={`min-h-[38px] px-2 py-1 text-xs border cursor-pointer truncate ${
                    mg.angryStageIdx === idx
                      ? 'bg-red-900 border-red-500 text-white font-semibold'
                      : 'bg-[#14111b] border-zinc-700 text-zinc-400 hover:text-white'
                  }`}
                >
                  {mt.angry.stage} {idx + 1}
                </button>
              ))}
            </div>
            <button
              disabled={!mg.angryInFlight}
              onClick={() => cmd('ability')}
              className="flex-1 min-h-[52px] bg-amber-900/85 hover:bg-amber-800 disabled:opacity-45 border-2 border-amber-400/75 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer touch-none"
            >
              <Crosshair className="w-5 h-5 text-amber-200" />
              <span>{mt.angry.tapAbilityHint}</span>
            </button>
          </div>
        ) : (
          /* slender_library */
          <div className="flex-1 min-h-0 flex items-center justify-between gap-2.5">
            <div
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                const r = e.currentTarget.getBoundingClientRect();
                slenderMovePtr.current = {
                  id: e.pointerId,
                  cx: r.left + r.width / 2,
                  cy: r.top + r.height / 2,
                };
                cmd('move', {
                  dx: Math.max(-1, Math.min(1, (e.clientX - slenderMovePtr.current.cx) / 36)),
                  dy: Math.max(-1, Math.min(1, (e.clientY - slenderMovePtr.current.cy) / 36)),
                });
              }}
              onPointerMove={(e) => {
                if (!slenderMovePtr.current || slenderMovePtr.current.id !== e.pointerId) return;
                cmd('move', {
                  dx: Math.max(-1, Math.min(1, (e.clientX - slenderMovePtr.current.cx) / 36)),
                  dy: Math.max(-1, Math.min(1, (e.clientY - slenderMovePtr.current.cy) / 36)),
                });
              }}
              onPointerUp={() => {
                slenderMovePtr.current = null;
                cmd('move', { dx: 0, dy: 0 });
              }}
              onPointerCancel={() => {
                slenderMovePtr.current = null;
                cmd('move', { dx: 0, dy: 0 });
              }}
              className="w-28 h-28 shrink-0 rounded-full bg-black/75 border border-zinc-700 flex items-center justify-center text-[10px] tracking-wider text-zinc-400 touch-none cursor-pointer"
            >
              MOVE
            </div>

            <div
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                slenderLookPtr.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (!slenderLookPtr.current || slenderLookPtr.current.id !== e.pointerId) return;
                cmd('look', {
                  dx: e.clientX - slenderLookPtr.current.x,
                  dy: e.clientY - slenderLookPtr.current.y,
                });
                slenderLookPtr.current.x = e.clientX;
                slenderLookPtr.current.y = e.clientY;
              }}
              onPointerUp={() => {
                slenderLookPtr.current = null;
              }}
              onPointerCancel={() => {
                slenderLookPtr.current = null;
              }}
              className="flex-1 h-full bg-[#120e18] border border-[#2c2236] flex items-center justify-center text-[11px] uppercase tracking-widest text-zinc-400 touch-none cursor-crosshair"
            >
              <Eye className="w-4 h-4 mr-1.5 text-zinc-500" />
              LOOK
            </div>

            <div className="flex flex-col gap-2 shrink-0">
              <button
                onClick={() => cmd('grab')}
                className="min-h-[46px] px-4 bg-amber-900/90 active:bg-amber-700 border border-amber-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 touch-none cursor-pointer"
              >
                <Hand className="w-4 h-4" />
                {mt.slender.grab}
              </button>
              <div className="flex gap-1.5">
                <button
                  onClick={() => cmd('flashlight')}
                  className="min-h-[44px] px-3 bg-black/80 active:bg-zinc-800 border border-zinc-600 text-xs text-zinc-200 flex items-center justify-center touch-none cursor-pointer"
                >
                  <Flashlight className="w-4 h-4" />
                </button>
                <button
                  onPointerDown={() => cmd('sprint', { value: true })}
                  onPointerUp={() => cmd('sprint', { value: false })}
                  onPointerCancel={() => cmd('sprint', { value: false })}
                  className="min-h-[44px] px-3 bg-red-900/90 active:bg-red-700 border border-red-500 text-xs font-semibold text-white touch-none cursor-pointer"
                >
                  {mt.slender.sprint}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Menu / Overview Companion Screen
  return (
    <div className="w-full h-[100dvh] bg-[#08070d] text-[#f3eee8] flex flex-col justify-between p-4 select-none">
      <div className="flex items-center justify-between border-b border-[#282132] pb-2.5">
        <div className="flex items-center gap-2 text-indigo-300">
          <Layers className="w-4 h-4" />
          <span className="text-xs font-semibold tracking-wider uppercase">{dc.companionConnectedTitle}</span>
        </div>
        <button
          onClick={() => sendDualScreenCommand({ type: 'app_toggle_mute' })}
          className="min-h-[36px] px-2.5 bg-[#15111d] border border-[#32293e] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <VolumeX className="w-3.5 h-3.5 opacity-60" />
        </button>
      </div>

      <div className="my-auto text-center space-y-2.5 max-w-sm mx-auto">
        <BookOpen className="w-9 h-9 text-indigo-400 mx-auto" />
        <h2 className="font-display text-xl text-[#f5f0ea]">{t.gameTitle}</h2>
        <p className="text-xs text-zinc-400 leading-relaxed">{dc.companionTouchHint}</p>
      </div>

      <div className="flex items-center justify-center gap-2 border-t border-[#282132] pt-2.5">
        <span className="text-[11px] font-mono-tabular text-zinc-400">{t.dualScreenSupported}</span>
      </div>
    </div>
  );
};
