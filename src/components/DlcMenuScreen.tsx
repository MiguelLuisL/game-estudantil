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

const DLC_COVER_IMAGES: Record<DlcChapterId, string> = {
  dlc_lake_street: '/src/assets/images/lake_street_clean_1795557707792.jpg',
  dlc_red_curse: '/src/assets/images/dlc_red_curse_realistic.jpg',
  dlc_final_game: '/src/assets/images/dlc_final_game_realistic.jpg',
  dlc_white_labyrinth: '/src/assets/images/dlc_white_labyrinth_realistic.jpg',
};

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
  onPlayLilyEscape: () => void;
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
  onPlayLilyEscape,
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
                      <img
                        src={DLC_COVER_IMAGES[meta.id]}
                        alt={ch.title}
                        loading="lazy"
                        className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
                      />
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
            <article className="bg-[#0e0c11] border border-fuchsia-700/70 p-4 sm:p-6 flex flex-col justify-between gap-4 min-w-0">
              <div className="space-y-3">
                <div className="relative w-full aspect-video overflow-hidden border border-fuchsia-900/60 bg-[#100b14]">
                  <img
                    src="/src/assets/images/dlc_lily_escape_library_cinematic.jpg"
                    alt={dt.lilyEscape.title}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e0c11]/85 via-transparent to-black/20" />
                </div>
                <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-fuchsia-300">{dt.lilyEscape.subtitle}</div>
                <h3 className="font-display text-lg sm:text-xl text-[#f5f0ea]">{dt.lilyEscape.title}</h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{dt.lilyEscape.description}</p>
              </div>
              {isTrueEndingCleared ? (
                <button
                  data-gp-item="true"
                  onClick={() => { soundEngine.playUiClick(); onPlayLilyEscape(); }}
                  className="min-h-[44px] w-full px-4 py-2.5 text-sm font-semibold text-white bg-fuchsia-900/80 hover:bg-fuchsia-800 border border-fuchsia-500/70 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4" />{dt.playButton}
                </button>
              ) : (
                <div className="min-h-[44px] w-full px-4 py-2 bg-[#141118] border border-[#2b232d] text-xs text-zinc-500 flex items-center justify-center gap-2">
                  <Lock className="w-3.5 h-3.5" />{dt.menuLockedTag}
                </div>
              )}
            </article>
          </div>
        </div>
      </div>
    </div>
  );
};
