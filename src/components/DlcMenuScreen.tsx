import React, { RefObject, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { DLC_CHAPTERS, DLC_TRANSLATIONS } from '../i18n/dlcTranslations';
import { TranslationDict } from '../i18n/translations';
import {
  Difficulty,
  DlcChapterId,
  EndingId,
  GameSaveSlot,
  Language,
  SavedProgress,
} from '../types/game';
import { useViewportLayout } from '../utils/deviceLayout';

interface DlcMenuScreenProps {
  language: Language;
  t: TranslationDict;
  progress: SavedProgress;
  playerName?: string;
  dlcSaves: Partial<Record<DlcChapterId, GameSaveSlot>>;
  containerRef: RefObject<HTMLDivElement | null>;
  recentVictory: { id: DlcChapterId; time: number } | null;
  onDismissVictory: () => void;
  onPlayDlc: (dlcId: DlcChapterId, difficulty?: Difficulty) => void;
  onContinueDlc: (dlcId: DlcChapterId) => void;
  onBack: () => void;
}

const QUICK_OR_STANDARD_ENDINGS: EndingId[] = ['neutral', 'bad', 'good', 'sacrifice'];
const LS_SELECTABLE_DIFFICULTIES: Array<'medium' | 'hard' | 'nightmare'> = [
  'medium',
  'hard',
  'nightmare',
];

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const DlcMenuScreen: React.FC<DlcMenuScreenProps> = ({
  language,
  t,
  progress,
  playerName = 'Renato',
  dlcSaves,
  containerRef,
  recentVictory,
  onDismissVictory,
  onPlayDlc,
  onContinueDlc,
  onBack,
}) => {
  const [selectedDiffs, setSelectedDiffs] = useState<
    Record<DlcChapterId, 'medium' | 'hard' | 'nightmare'>
  >({
    dlc_lake_street: 'medium',
    dlc_red_curse: 'medium',
    dlc_final_game: 'medium',
    dlc_white_labyrinth: 'medium',
  });
  const dt = DLC_TRANSLATIONS[language];
  const { layout } = useViewportLayout();
  const isTrueEndingCleared = progress.unlockedEndings.includes('secret');
  const validIds = new Set<DlcChapterId>(DLC_CHAPTERS.map((c) => c.id));
  const completedDlcs = new Set<DlcChapterId>(
    (progress.completedDlcs ?? []).filter((id): id is DlcChapterId => validIds.has(id))
  );
  const clearedQuickCount = QUICK_OR_STANDARD_ENDINGS.filter((e) =>
    progress.unlockedEndings.includes(e)
  ).length;

  const containerMaxW =
    layout === 'pc' ? 'max-w-5xl' : layout === 'tablet' ? 'max-w-3xl' : 'max-w-lg';

  return (
    <div
      ref={containerRef}
      className="w-full h-[100dvh] bg-[#070709] overflow-y-auto overflow-x-hidden"
    >
      <div className="min-h-full w-full flex items-center justify-center px-3.5 py-5 sm:p-8 lg:p-10">
        <div className={`w-full ${containerMaxW} space-y-5 sm:space-y-6`}>
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#272128] pb-3.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {isTrueEndingCleared ? (
                  <Crown className="w-5 h-5 text-amber-400 shrink-0" />
                ) : (
                  <Lock className="w-5 h-5 text-red-400 shrink-0" />
                )}
                <h1 className="font-display text-xl sm:text-3xl text-[#f5f0ea] truncate">
                  {dt.screenTitle}
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">{dt.screenSubtitle}</p>
            </div>

            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onDismissVictory();
                onBack();
              }}
              className="min-h-[44px] px-4 py-2 bg-[#141118] hover:bg-[#1f1b24] border border-[#322931] text-sm text-zinc-200 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{t.back}</span>
            </button>
          </div>

          {/* DLC Victory Banner if just completed */}
          {recentVictory && dt.chapters[recentVictory.id] && (
            <div className="bg-emerald-950/35 border border-emerald-500/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-emerald-300">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {dt.victoryBadge} · {formatDuration(recentVictory.time)}
                  </span>
                </div>
                <h2 className="font-display text-base sm:text-lg text-[#f5f0ea]">
                  {dt.chapters[recentVictory.id].victoryTitle}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {dt.chapters[recentVictory.id].victoryEpilogue.replace('{name}', playerName)}
                </p>
              </div>
            </div>
          )}

          {/* Unlock Status (only shown as lock warning when locked) */}
          {!isTrueEndingCleared && (
            <div className="bg-[#120b0f] border border-red-800/75 p-4 sm:p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-red-950/90 border border-red-700/70 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5 text-red-400" />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <h2 className="font-display text-base sm:text-lg text-red-200">
                    {dt.lockedTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{dt.lockedDesc}</p>
                  <p className="text-xs text-amber-300/95 leading-relaxed font-medium">
                    {dt.quickEndingsWarning}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-[#0b090d] border border-red-900/50 p-3 flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs text-zinc-300 truncate">{dt.trueEndingLabel}</span>
                  <span className="text-xs font-mono-tabular font-semibold text-red-400 shrink-0">
                    0 / 1
                  </span>
                </div>
                <div className="bg-[#0b090d] border border-[#2a222b] p-3 flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs text-zinc-400 truncate">{dt.quickEndingsLabel}</span>
                  <span className="text-xs font-mono-tabular text-zinc-400 shrink-0">
                    {clearedQuickCount} / 4
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* DLC Chapters Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {DLC_CHAPTERS.map((meta) => {
              const ch = dt.chapters[meta.id];
              const isCleared = completedDlcs.has(meta.id);
              const bestSec = progress.dlcBestTimes?.[meta.id];
              const savedRun = dlcSaves[meta.id];
              const activeDiff = selectedDiffs[meta.id] ?? 'medium';
              const diffLabel = t.difficulties[activeDiff].name;
              const isRedCurse = meta.id === 'dlc_red_curse';
              const isFinalGame = meta.id === 'dlc_final_game';
              const isWhiteLabyrinth = meta.id === 'dlc_white_labyrinth';

              const accentBorder = !isTrueEndingCleared
                ? 'border-[#272028] opacity-75'
                : isWhiteLabyrinth
                  ? 'border-sky-500/75'
                  : isFinalGame
                    ? 'border-emerald-700/75'
                    : isRedCurse
                      ? 'border-red-700/75'
                      : 'border-amber-700/70';

              return (
                <article
                  key={meta.id}
                  className={`bg-[#0e0c11] border ${accentBorder} p-4 sm:p-6 flex flex-col justify-between gap-4 min-w-0`}
                >
                  <div className="space-y-2.5 min-w-0">
                    <div className="relative w-full aspect-video overflow-hidden border border-[#2a232b] bg-[#140e16]">
                      {isWhiteLabyrinth ? (
                        <svg
                          viewBox="0 0 640 360"
                          className="w-full h-full object-cover"
                          aria-label={ch.title}
                        >
                          <defs>
                            <radialGradient id="wlMoonGlow" cx="50%" cy="28%" r="52%">
                              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.88" />
                              <stop offset="48%" stopColor="#0284c7" stopOpacity="0.34" />
                              <stop offset="100%" stopColor="#050811" stopOpacity="1" />
                            </radialGradient>
                          </defs>
                          <rect width="640" height="360" fill="#050811" />
                          <rect width="640" height="360" fill="url(#wlMoonGlow)" />
                          {/* Silver White Day Moon */}
                          <circle cx="320" cy="94" r="46" fill="#e0f2fe" opacity="0.92" />
                          <circle cx="320" cy="94" r="56" fill="none" stroke="#7dd3fc" strokeWidth="1.5" opacity="0.45" />
                          {/* Art Academy Gallery Window & Doors */}
                          <rect x="65" y="148" width="510" height="162" fill="#09111f" stroke="#1e3a5f" strokeWidth="2" />
                          <rect x="278" y="176" width="84" height="134" fill="#04070f" stroke="#38bdf8" strokeWidth="2" />
                          <circle cx="320" cy="212" r="22" fill="none" stroke="#bae6fd" strokeWidth="1.8" />
                          {/* 4 Elemental Talisman Runes around Sanctum */}
                          <circle cx="290" cy="212" r="6" fill="#4ade80" />
                          <circle cx="350" cy="212" r="6" fill="#fb923c" />
                          <circle cx="320" cy="182" r="6" fill="#facc15" />
                          <circle cx="320" cy="242" r="6" fill="#38bdf8" />
                          {/* Siko's Wooden Art Easel */}
                          <line x1="152" y1="168" x2="128" y2="306" stroke="#b45309" strokeWidth="4" />
                          <line x1="152" y1="168" x2="176" y2="306" stroke="#b45309" strokeWidth="4" />
                          <line x1="152" y1="162" x2="152" y2="298" stroke="#92400e" strokeWidth="3.5" />
                          <rect x="116" y="176" width="72" height="58" fill="#f8fafc" stroke="#7dd3fc" strokeWidth="2" />
                          <path d="M126 220 Q152 186 178 214" fill="none" stroke="#0284c7" strokeWidth="2.5" />
                          <circle cx="152" cy="198" r="7" fill="#38bdf8" opacity="0.85" />
                          {/* Milita's Lost Diary & White Day Gift Box */}
                          <rect x="444" y="246" width="56" height="62" rx="3" fill="#1e3a8a" stroke="#e0f2fe" strokeWidth="1.8" />
                          <line x1="454" y1="247" x2="454" y2="307" stroke="#0f172a" strokeWidth="3" />
                          <rect x="514" y="264" width="44" height="44" rx="4" fill="#f1f5f9" stroke="#38bdf8" strokeWidth="2" />
                          <line x1="536" y1="264" x2="536" y2="308" stroke="#0284c7" strokeWidth="4" />
                          <line x1="514" y1="286" x2="558" y2="286" stroke="#0284c7" strokeWidth="4" />
                          {/* Possessed Janitor silhouette at far corridor + 00:00 */}
                          <circle cx="468" cy="186" r="10" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
                          <path d="M452 198 L484 198 L490 242 L446 242 Z" fill="#0f172a" />
                          <circle cx="468" cy="186" r="3" fill="#facc15" />
                          <rect x="488" y="132" width="76" height="26" rx="3" fill="#060b14" stroke="#38bdf8" strokeWidth="1.5" />
                          <text x="526" y="150" textAnchor="middle" fill="#bae6fd" fontSize="13" fontFamily="monospace">
                            00:00
                          </text>
                        </svg>
                      ) : isFinalGame ? (
                        <svg
                          viewBox="0 0 640 360"
                          className="w-full h-full object-cover"
                          aria-label={ch.title}
                        >
                          <defs>
                            <radialGradient id="fgSawGlow" cx="50%" cy="46%" r="52%">
                              <stop offset="0%" stopColor="#dc2626" stopOpacity="0.45" />
                              <stop offset="60%" stopColor="#064e3b" stopOpacity="0.28" />
                              <stop offset="100%" stopColor="#050507" stopOpacity="1" />
                            </radialGradient>
                          </defs>
                          <rect width="640" height="360" fill="#050608" />
                          <rect width="640" height="360" fill="url(#fgSawGlow)" />
                          {/* Escola S. Julião facade */}
                          <rect x="70" y="130" width="500" height="175" fill="#0c0f12" stroke="#1f2937" strokeWidth="2" />
                          <polygon points="50,130 320,58 590,130" fill="#111827" stroke="#374151" strokeWidth="2" />
                          <rect x="275" y="198" width="90" height="107" fill="#050608" stroke="#dc2626" strokeWidth="2" />
                          {/* Glowing CRT monitor with Puppet */}
                          <rect x="242" y="102" width="156" height="84" rx="6" fill="#09090b" stroke="#34d399" strokeWidth="2.5" />
                          <ellipse cx="320" cy="140" rx="22" ry="25" fill="#f4f4f5" />
                          <circle cx="305" cy="145" r="5" fill="none" stroke="#dc2626" strokeWidth="2" />
                          <circle cx="335" cy="145" r="5" fill="none" stroke="#dc2626" strokeWidth="2" />
                          <circle cx="312" cy="134" r="4" fill="#09090b" />
                          <circle cx="312" cy="134" r="1.5" fill="#ef4444" />
                          <circle cx="328" cy="134" r="4" fill="#09090b" />
                          <circle cx="328" cy="134" r="1.5" fill="#ef4444" />
                          <polygon points="310,168 320,173 310,178" fill="#dc2626" />
                          <polygon points="330,168 320,173 330,178" fill="#dc2626" />
                          {/* Spinning saw blade */}
                          <circle cx="135" cy="248" r="38" fill="#52525b" stroke="#e4e4e7" strokeWidth="3" strokeDasharray="10 6" />
                          <circle cx="135" cy="248" r="10" fill="#dc2626" />
                          {/* Laser wires & clock 00:00 */}
                          <line x1="450" y1="215" x2="545" y2="215" stroke="#ef4444" strokeWidth="2.5" />
                          <line x1="450" y1="245" x2="545" y2="245" stroke="#ef4444" strokeWidth="2.5" />
                          <rect x="462" y="144" width="76" height="28" rx="3" fill="#09090b" stroke="#ef4444" strokeWidth="1.5" />
                          <text x="500" y="163" textAnchor="middle" fill="#fca5a5" fontSize="14" fontFamily="monospace">
                            00:00
                          </text>
                        </svg>
                      ) : isRedCurse ? (
                        <svg
                          viewBox="0 0 640 360"
                          className="w-full h-full object-cover"
                          aria-label={ch.title}
                        >
                          <defs>
                            <radialGradient id="rcBloodMoon" cx="50%" cy="32%" r="45%">
                              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.95" />
                              <stop offset="55%" stopColor="#991b1b" stopOpacity="0.6" />
                              <stop offset="100%" stopColor="#090306" stopOpacity="1" />
                            </radialGradient>
                          </defs>
                          <rect width="640" height="360" fill="#090306" />
                          <rect width="640" height="360" fill="url(#rcBloodMoon)" />
                          <circle cx="320" cy="112" r="62" fill="#dc2626" opacity="0.88" />
                          <circle cx="320" cy="112" r="56" fill="#7f1d1d" opacity="0.45" />
                          {/* School silhouette */}
                          <path
                            d="M40 270 L40 185 L180 185 L210 150 L430 150 L460 185 L600 185 L600 270 Z"
                            fill="#0d0609"
                          />
                          <rect x="275" y="110" width="90" height="50" fill="#0d0609" />
                          <circle cx="320" cy="134" r="14" fill="#18090e" stroke="#991b1b" strokeWidth="2" />
                          <text
                            x="320"
                            y="138"
                            textAnchor="middle"
                            fill="#fecaca"
                            fontSize="9"
                            fontFamily="monospace"
                          >
                            00:00
                          </text>
                          {/* Chapel Coffin */}
                          <path
                            d="M275 210 L365 210 L380 245 L356 328 L284 328 L260 245 Z"
                            fill="#1d0d10"
                            stroke="#b91c1c"
                            strokeWidth="2.5"
                          />
                          <line x1="320" y1="226" x2="320" y2="305" stroke="#ef4444" strokeWidth="2" opacity="0.8" />
                          <line x1="294" y1="252" x2="346" y2="252" stroke="#ef4444" strokeWidth="2" opacity="0.8" />
                          {/* Red silhouette */}
                          <circle cx="515" cy="198" r="13" fill="#b91c1c" />
                          <path d="M495 214 L535 214 L544 295 L486 295 Z" fill="#991b1b" />
                          <circle cx="510" cy="196" r="2" fill="#fef2f2" />
                          <circle cx="520" cy="196" r="2" fill="#fef2f2" />
                          {/* Crimson Diary */}
                          <rect x="92" y="255" width="54" height="68" rx="3" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1.5" />
                          <line x1="102" y1="256" x2="102" y2="322" stroke="#450a0a" strokeWidth="3" />
                        </svg>
                      ) : (
                        <img
                          src="/src/assets/images/lake_street_clean_1795557707792.jpg"
                          alt={ch.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center opacity-90"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0e0c11] via-transparent to-black/25 pointer-events-none" />
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-zinc-400">
                        {ch.subtitle}
                      </div>
                      {!isTrueEndingCleared ? (
                        <Lock className="w-4 h-4 text-zinc-500 shrink-0" />
                      ) : isCleared ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                    </div>

                    <h3 className="font-display text-lg sm:text-xl text-[#f5f0ea] leading-snug">
                      {ch.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                      {ch.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-[#231d25]">
                    <div className="space-y-1.5 text-xs">
                      {isTrueEndingCleared ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-zinc-400">
                            <span>{dt.difficultyLabel}:</span>
                            <span
                              className={`font-semibold ${
                                activeDiff === 'nightmare'
                                  ? 'text-red-300'
                                  : activeDiff === 'hard'
                                    ? 'text-amber-300'
                                    : 'text-zinc-200'
                              }`}
                            >
                              {diffLabel}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {LS_SELECTABLE_DIFFICULTIES.map((diffOpt) => {
                              const active = activeDiff === diffOpt;
                              return (
                                <button
                                  key={diffOpt}
                                  type="button"
                                  data-gp-item="true"
                                  onClick={() => {
                                    soundEngine.playUiClick();
                                    setSelectedDiffs((prev) => ({ ...prev, [meta.id]: diffOpt }));
                                  }}
                                  className={`min-h-[38px] px-2 py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap truncate ${
                                    active
                                      ? diffOpt === 'nightmare'
                                        ? 'bg-red-950/90 border-red-500 text-red-100'
                                        : diffOpt === 'hard'
                                          ? 'bg-amber-950/85 border-amber-500 text-amber-100'
                                          : 'bg-[#251f29] border-zinc-400 text-white'
                                      : 'bg-[#141118] border-[#2c242e] text-zinc-400 hover:text-zinc-200'
                                  }`}
                                >
                                  {t.difficulties[diffOpt].name}
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-[11px] text-zinc-400 leading-snug">
                            {(isWhiteLabyrinth
                              ? dt.whiteLabyrinthDifficultyHints
                              : isFinalGame
                                ? dt.finalGameDifficultyHints
                                : isRedCurse
                                  ? dt.redCurseDifficultyHints
                                  : dt.selectableDifficultyHints)[activeDiff]}
                          </p>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 text-zinc-400">
                          <span>{dt.difficultyLabel}:</span>
                          <span className="font-semibold text-zinc-200">{diffLabel}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 text-zinc-400">
                        <span>{dt.objectiveLabel}:</span>
                        <span className="text-zinc-200 text-right truncate">
                          {ch.objectiveHud.replace(
                            '{count}',
                            String(
                              isWhiteLabyrinth
                                ? (['wl_talisman_wood', 'wl_talisman_earth', 'wl_talisman_water', 'wl_talisman_fire'] as const).filter(
                                    (tid) => savedRun?.inventory?.some((item) => item.id === tid && item.quantity > 0)
                                  ).length
                                : isFinalGame
                                  ? (savedRun?.unlockedFlags.includes('fg_trial_1_done') ? 2 : 0) +
                                      (savedRun?.unlockedFlags.includes('fg_trial_2_done') ? 3 : 0) +
                                      (savedRun?.unlockedFlags.includes('fg_trial_3_done') ? 2 : 0) +
                                      (savedRun?.unlockedFlags.includes('fg_trial_4_done') ? 3 : 0) +
                                      (savedRun?.unlockedFlags.includes('fg_trial_5_done') ? 1 : 0)
                                  : savedRun?.rcPlacedParts?.length ?? 0
                            )
                          )}
                        </span>
                      </div>
                      {typeof bestSec === 'number' && (
                        <div className="flex items-center justify-between gap-2 text-emerald-300">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            {dt.bestTimeLabel}:
                          </span>
                          <span className="font-mono-tabular font-semibold">
                            {formatDuration(bestSec)}
                          </span>
                        </div>
                      )}
                      {meta.id === 'dlc_lake_street' && progress.lucyAmuletObtained && (
                        <div className="pt-1 text-[11px] text-sky-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span className="truncate">{dt.amuletUnlockedLabel}</span>
                        </div>
                      )}
                      {isTrueEndingCleared && savedRun && (
                        <div className="mt-1 p-2.5 bg-sky-950/35 border border-sky-500/45 text-[11px] space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-sky-300 font-semibold">
                            <span className="flex items-center gap-1">
                              <Save className="w-3 h-3 shrink-0" />
                              {dt.savedCheckpointLabel}
                            </span>
                            <span className="font-mono-tabular">
                              {formatDuration(Math.floor(savedRun.elapsedSeconds))}
                            </span>
                          </div>
                          <div className="text-zinc-300 truncate">
                            {t.rooms[savedRun.roomId] ?? savedRun.roomId} ·{' '}
                            {t.difficulties[savedRun.difficulty].name}
                          </div>
                        </div>
                      )}
                    </div>

                    {isTrueEndingCleared ? (
                      <div className="space-y-2">
                        {savedRun && (
                          <button
                            data-gp-item="true"
                            onClick={() => {
                              onContinueDlc(meta.id);
                            }}
                            className="min-h-[44px] w-full px-4 py-2.5 text-sm font-semibold text-white bg-sky-800/90 hover:bg-sky-700 border border-sky-400/75 flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Play className="w-4 h-4 shrink-0" />
                            <span>{dt.continueButton}</span>
                          </button>
                        )}
                        <button
                          data-gp-item="true"
                          onClick={() => {
                            onPlayDlc(meta.id, activeDiff);
                          }}
                          className={`min-h-[44px] w-full px-4 py-2.5 text-sm font-semibold text-white border flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                            savedRun
                              ? 'bg-[#17131d] hover:bg-[#231d2b] border-[#382f3b] text-zinc-200'
                              : 'bg-amber-900/80 hover:bg-amber-800 border-amber-500/70'
                          }`}
                        >
                          {savedRun ? (
                            <RotateCcw className="w-4 h-4 shrink-0" />
                          ) : (
                            <Play className="w-4 h-4 shrink-0" />
                          )}
                          <span>{isCleared ? dt.replayButton : dt.playButton}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="min-h-[44px] w-full px-4 py-2 bg-[#141118] border border-[#2b232d] text-xs text-zinc-500 flex items-center justify-center gap-2">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>{dt.menuLockedTag}</span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
