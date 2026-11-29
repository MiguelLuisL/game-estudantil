import React, { RefObject, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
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
import { EXTRA_CHAPTERS, EXTRA_TRANSLATIONS } from '../i18n/extraTranslations';
import { TranslationDict } from '../i18n/translations';
import {
  Difficulty,
  EndingId,
  ExtraChapterId,
  GameSaveSlot,
  Language,
  SavedProgress,
} from '../types/game';
import { useViewportLayout } from '../utils/deviceLayout';

interface ExtraStoryMenuScreenProps {
  language: Language;
  t: TranslationDict;
  progress: SavedProgress;
  extraSaves: Partial<Record<ExtraChapterId, GameSaveSlot>>;
  containerRef: RefObject<HTMLDivElement | null>;
  recentVictory: { id: ExtraChapterId; time: number } | null;
  onDismissVictory: () => void;
  onPlayExtra: (extraId: ExtraChapterId, difficulty: Difficulty) => void;
  onContinueExtra: (extraId: ExtraChapterId) => void;
  onBack: () => void;
}

const QUICK_OR_STANDARD_ENDINGS: EndingId[] = ['neutral', 'bad', 'good', 'sacrifice'];
const SELECTABLE_DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'nightmare'];

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ExtraStoryMenuScreen: React.FC<ExtraStoryMenuScreenProps> = ({
  language,
  t,
  progress,
  extraSaves,
  containerRef,
  recentVictory,
  onDismissVictory,
  onPlayExtra,
  onContinueExtra,
  onBack,
}) => {
  const [selectedDiff, setSelectedDiff] = useState<Difficulty>('medium');
  const et = EXTRA_TRANSLATIONS[language];
  const { layout } = useViewportLayout();
  const isTrueEndingCleared = progress.unlockedEndings.includes('secret');
  const validIds = new Set<ExtraChapterId>(EXTRA_CHAPTERS.map((c) => c.id));
  const completedExtras = new Set<ExtraChapterId>(
    (progress.completedExtras ?? []).filter((id): id is ExtraChapterId => validIds.has(id))
  );
  const clearedQuickCount = QUICK_OR_STANDARD_ENDINGS.filter((e) =>
    progress.unlockedEndings.includes(e)
  ).length;

  const containerMaxW =
    layout === 'pc' ? 'max-w-2xl' : layout === 'tablet' ? 'max-w-xl' : 'max-w-lg';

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
                  <Crown className="w-5 h-5 text-purple-400 shrink-0" />
                ) : (
                  <Lock className="w-5 h-5 text-red-400 shrink-0" />
                )}
                <h1 className="font-display text-xl sm:text-3xl text-[#f5f0ea] truncate">
                  {et.screenTitle}
                </h1>
              </div>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">{et.screenSubtitle}</p>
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

          {/* Victory Banner if just completed */}
          {recentVictory && et.chapters[recentVictory.id] && (
            <div className="bg-purple-950/35 border border-purple-500/70 p-4 sm:p-5 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-purple-300">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {et.victoryBadge} · {formatDuration(recentVictory.time)}
                </span>
              </div>
              <h2 className="font-display text-base sm:text-lg text-[#f5f0ea]">
                {et.chapters[recentVictory.id].victoryTitle}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {et.chapters[recentVictory.id].victoryEpilogue}
              </p>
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
                    {et.lockedTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{et.lockedDesc}</p>
                  <p className="text-xs text-amber-300/95 leading-relaxed font-medium">
                    {et.quickEndingsWarning}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-[#0b090d] border border-red-900/50 p-3 flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs text-zinc-300 truncate">{et.trueEndingLabel}</span>
                  <span className="text-xs font-mono-tabular font-semibold text-red-400 shrink-0">
                    0 / 1
                  </span>
                </div>
                <div className="bg-[#0b090d] border border-[#2a222b] p-3 flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs text-zinc-400 truncate">{et.quickEndingsLabel}</span>
                  <span className="text-xs font-mono-tabular text-zinc-400 shrink-0">
                    {clearedQuickCount} / 4
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Extra Story Chapters */}
          <div className="space-y-4">
            {EXTRA_CHAPTERS.map((meta) => {
              const ch = et.chapters[meta.id];
              const isCleared = completedExtras.has(meta.id);
              const bestSec = progress.extraBestTimes?.[meta.id];
              const savedRun = extraSaves[meta.id];
              const diffLabel = t.difficulties[selectedDiff].name;
              const accentBorder = !isTrueEndingCleared
                ? 'border-[#272028] opacity-75'
                : 'border-purple-700/70';

              return (
                <article
                  key={meta.id}
                  className={`bg-[#0e0c11] border ${accentBorder} p-4 sm:p-6 flex flex-col justify-between gap-4 min-w-0`}
                >
                  <div className="space-y-2.5 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-purple-300 flex items-center gap-1.5 min-w-0">
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {ch.chapterTag} · {ch.subtitle}
                        </span>
                      </div>
                      {!isTrueEndingCleared ? (
                        <Lock className="w-4 h-4 text-zinc-500 shrink-0" />
                      ) : isCleared ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-purple-400 shrink-0" />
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
                    <div className="space-y-2 text-xs">
                      {isTrueEndingCleared ? (
                        <>
                          <div className="flex items-center justify-between gap-2 text-zinc-400">
                            <span>{et.difficultyLabel}:</span>
                            <span
                              className={`font-semibold ${
                                selectedDiff === 'nightmare'
                                  ? 'text-red-300'
                                  : selectedDiff === 'hard'
                                    ? 'text-amber-300'
                                    : selectedDiff === 'easy'
                                      ? 'text-emerald-300'
                                      : 'text-zinc-200'
                              }`}
                            >
                              {diffLabel}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                            {SELECTABLE_DIFFICULTIES.map((diffOpt) => {
                              const active = selectedDiff === diffOpt;
                              return (
                                <button
                                  key={diffOpt}
                                  type="button"
                                  data-gp-item="true"
                                  onClick={() => {
                                    soundEngine.playUiClick();
                                    setSelectedDiff(diffOpt);
                                  }}
                                  className={`min-h-[38px] px-2 py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap truncate ${
                                    active
                                      ? diffOpt === 'nightmare'
                                        ? 'bg-red-950/90 border-red-500 text-red-100'
                                        : diffOpt === 'hard'
                                          ? 'bg-amber-950/85 border-amber-500 text-amber-100'
                                          : diffOpt === 'easy'
                                            ? 'bg-emerald-950/85 border-emerald-500 text-emerald-100'
                                            : 'bg-[#251f29] border-purple-400 text-white'
                                      : 'bg-[#141118] border-[#2c242e] text-zinc-400 hover:text-zinc-200'
                                  }`}
                                >
                                  {t.difficulties[diffOpt].name}
                                </button>
                              );
                            })}
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center justify-between gap-2 text-zinc-400">
                          <span>{et.difficultyLabel}:</span>
                          <span className="font-semibold text-zinc-200">{diffLabel}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 text-zinc-400 pt-1">
                        <span>{et.objectiveLabel}:</span>
                        <span className="text-zinc-200 text-right truncate">{ch.objectiveHud}</span>
                      </div>

                      {typeof bestSec === 'number' && (
                        <div className="flex items-center justify-between gap-2 text-emerald-300">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            {et.bestTimeLabel}:
                          </span>
                          <span className="font-mono-tabular font-semibold">
                            {formatDuration(bestSec)}
                          </span>
                        </div>
                      )}

                      {isTrueEndingCleared && savedRun && (
                        <div className="mt-1 p-2.5 bg-sky-950/35 border border-sky-500/45 text-[11px] space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-sky-300 font-semibold">
                            <span className="flex items-center gap-1">
                              <Save className="w-3 h-3 shrink-0" />
                              {et.savedCheckpointLabel}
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
                              onContinueExtra(meta.id);
                            }}
                            className="min-h-[44px] w-full px-4 py-2.5 text-sm font-semibold text-white bg-sky-800/90 hover:bg-sky-700 border border-sky-400/75 flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Play className="w-4 h-4 shrink-0" />
                            <span>{et.continueButton}</span>
                          </button>
                        )}
                        <button
                          data-gp-item="true"
                          onClick={() => {
                            onPlayExtra(meta.id, selectedDiff);
                          }}
                          className={`min-h-[44px] w-full px-4 py-2.5 text-sm font-semibold text-white border flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                            savedRun
                              ? 'bg-[#17131d] hover:bg-[#231d2b] border-[#382f3b] text-zinc-200'
                              : 'bg-purple-900/85 hover:bg-purple-800 border-purple-500/75'
                          }`}
                        >
                          {savedRun ? (
                            <RotateCcw className="w-4 h-4 shrink-0" />
                          ) : (
                            <Play className="w-4 h-4 shrink-0" />
                          )}
                          <span>{isCleared ? et.replayButton : et.playButton}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="min-h-[44px] w-full px-4 py-2 bg-[#141118] border border-[#2b232d] text-xs text-zinc-500 flex items-center justify-center gap-2">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>{et.menuLockedTag}</span>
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
