import React, { RefObject } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Candy,
  Car,
  Crosshair,
  Footprints,
  Ghost,
  Skull,
  Orbit,
  Volume2,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { MinigameBundle } from '../../i18n/minigameTranslations';
import { getTimeAparcer1984Lore } from '../../i18n/timeAparcer1984Lore';
import { Language, MinigameId, MinigameRecords } from '../../types/game';
import { useViewportLayout } from '../../utils/deviceLayout';

interface MinigamesHubProps {
  t: MinigameBundle;
  language: Language;
  records?: MinigameRecords;
  containerRef: RefObject<HTMLDivElement | null>;
  onSelectMinigame: (id: MinigameId) => void;
  onOpenTimeAparcerLore: () => void;
  onBack: () => void;
}

export const MinigamesHub: React.FC<MinigamesHubProps> = ({
  t,
  language,
  records,
  containerRef,
  onSelectMinigame,
  onOpenTimeAparcerLore,
  onBack,
}) => {
  const { layout, width, height, isLandscapePhone } = useViewportLayout();
  const storyCopy = getTimeAparcer1984Lore(language);
  const timeAparcerLoreUnlocked = (records?.timeAparcerBestScore ?? 0) >= 100;
  const deviceLabel = layout === 'pc' ? 'PC' : layout === 'tablet' ? 'Tablet' : 'Smartphone';

  const items: {
    id: MinigameId;
    icon: React.ReactNode;
    accent: string;
    recordText: string;
  }[] = [
    {
      id: 'kart3d',
      icon: <Car className="w-5 h-5 text-cyan-300" />,
      accent: 'border-cyan-800/60 hover:border-cyan-500/80',
      recordText:
        records?.kartLevelsWon && records.kartLevelsWon.length > 0
          ? `${records.kartLevelsWon.length}/10`
          : t.noRecord,
    },
    {
      id: 'candy_hunt',
      icon: <Candy className="w-5 h-5 text-pink-300" />,
      accent: 'border-pink-800/60 hover:border-pink-500/80',
      recordText: records?.candyBestScore ? `${records.candyBestScore}` : t.noRecord,
    },
    {
      id: 'spooky_tetris',
      icon: <Ghost className="w-5 h-5 text-purple-300" />,
      accent: 'border-purple-800/60 hover:border-purple-500/80',
      recordText: records?.tetrisBestScore ? `${records.tetrisBestScore}` : t.noRecord,
    },
    {
      id: 'endless_runner',
      icon: <Footprints className="w-5 h-5 text-red-400" />,
      accent: 'border-red-800/60 hover:border-red-500/80',
      recordText: records?.runnerBestDistance ? `${records.runnerBestDistance}m` : t.noRecord,
    },
    {
      id: 'angry_haunt',
      icon: <Crosshair className="w-5 h-5 text-amber-300" />,
      accent: 'border-amber-800/60 hover:border-amber-500/80',
      recordText: records?.angryBestScore ? `${records.angryBestScore}` : t.noRecord,
    },
    {
      id: 'time_aparcer_1984',
      icon: <Orbit className="w-5 h-5 text-cyan-300" />,
      accent: 'border-cyan-800/60 hover:border-cyan-500/80',
      recordText: records?.timeAparcerBestScore ? `${records.timeAparcerBestScore}` : t.noRecord,
    },
    {
      id: 'crishdoom',
      icon: <Skull className="w-5 h-5 text-red-300" />,
      accent: 'border-red-900/70 hover:border-red-500/80',
      recordText: records?.crishdoomBestScore ? `${records.crishdoomBestScore}` : t.noRecord,
    },
  ];

  const maxW = layout === 'pc' ? 'max-w-5xl' : layout === 'tablet' ? 'max-w-3xl' : 'max-w-lg';

  return (
    <div
      ref={containerRef}
      className="w-full h-[100dvh] bg-[#07060a] overflow-y-auto overflow-x-hidden"
    >
      <div className="min-h-full w-full flex items-center justify-center pt-[max(0.875rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] sm:p-8">
      <div className={`w-full mx-auto ${maxW} space-y-5 sm:space-y-6 pb-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29222d] pb-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl text-[#f5f0ea]">{t.hubTitle}</h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1 flex flex-wrap items-center gap-2">
              <span>{t.hubSubtitle}</span>
              <span className="inline-flex items-center gap-1 bg-[#110f15] border border-[#2f2834] px-2 py-0.5 text-[11px] font-mono-tabular text-emerald-300">
                Auto · {deviceLabel} ({width}×{height})
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-emerald-400/90 text-xs">
                <Volume2 className="w-3.5 h-3.5" />
                {t.soundActive}
              </span>
            </p>
          </div>
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
            className="min-h-[44px] px-4 py-2 bg-[#141118] hover:bg-[#1f1b26] border border-[#332a36] text-sm text-zinc-200 flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.backMenu}
          </button>
        </div>

        <div
          className={`grid gap-3 sm:gap-4 ${
            layout === 'pc'
              ? 'grid-cols-3'
              : layout === 'tablet' || isLandscapePhone
                ? 'grid-cols-2'
                : 'grid-cols-1'
          }`}
        >
          {items.map((item, idx) => {
            const card = t.cards[item.id];
            return (
              <button
                key={item.id}
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  onSelectMinigame(item.id);
                }}
                className={`group text-left bg-[#0e0c12] hover:bg-[#16131d] border ${item.accent} p-4 sm:p-5 transition-colors cursor-pointer flex flex-col justify-between gap-4`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono-tabular text-zinc-500">
                        0{idx + 1}
                      </span>
                      {item.icon}
                    </div>
                    <span className="text-[11px] font-mono-tabular text-amber-300/90 bg-[#18141f] border border-[#2f273a] px-2 py-0.5 whitespace-nowrap">
                      {card.badge}
                    </span>
                  </div>

                  <h2 className="font-display text-lg text-[#f5f0ea] group-hover:text-white">
                    {card.title}
                  </h2>
                  <p className="text-xs text-zinc-400 leading-relaxed">{card.subtitle}</p>
                </div>

                <div className="flex items-center justify-between border-t border-[#241e29] pt-3 text-xs">
                  <span className="text-zinc-400 font-mono-tabular">
                    {t.bestScore}: <span className="text-zinc-200">{item.recordText}</span>
                  </span>
                  <span className="font-semibold text-red-400 group-hover:text-red-300 whitespace-nowrap">
                    {t.playBtn} →
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {timeAparcerLoreUnlocked && (
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onOpenTimeAparcerLore();
            }}
            className="group flex w-full items-center gap-4 border border-amber-300/35 bg-gradient-to-r from-[#21170d] via-[#17141b] to-[#0e1520] p-4 text-left shadow-[0_0_32px_rgba(251,191,36,.08)] transition hover:border-amber-200/70 hover:from-[#30200d] sm:p-5"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-amber-200/30 bg-amber-950/50 text-amber-200">
              <BookOpen className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-base text-amber-100 sm:text-lg">{storyCopy.archiveTitle}</span>
              <span className="mt-1 block text-xs leading-relaxed text-zinc-300">{storyCopy.archiveDescription}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-amber-300 transition group-hover:translate-x-1" />
          </button>
        )}
      </div>
      </div>
    </div>
  );
};
