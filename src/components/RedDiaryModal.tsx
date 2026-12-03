import React, { useEffect, useRef } from 'react';
import { BookOpen, CheckCircle2, Clock, Package, Search, Skull, Volume2, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';
import { TranslationDict } from '../i18n/translations';
import { ItemId, RedDiaryEntry } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

export const RED_CURSE_BODY_PARTS: ItemId[] = [
  'rc_part_left_arm',
  'rc_part_left_leg',
  'rc_part_torso',
  'rc_part_right_leg',
  'rc_part_right_arm',
  'rc_part_head',
];

interface RedDiaryModalProps {
  t: TranslationDict;
  deathCount: number;
  entries: RedDiaryEntry[];
  placedParts: ItemId[];
  carriedItemIds: ItemId[];
  onClose: () => void;
}

export const RedDiaryModal: React.FC<RedDiaryModalProps> = ({
  t,
  deathCount,
  entries,
  placedParts,
  carriedItemIds,
  onClose,
}) => {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const { layout, isLandscapePhone } = useViewportLayout();
  const ds = useDualScreen();

  useGamepadNav({
    active: true,
    containerRef: modalRef,
    onBack: onClose,
  });

  const placedSet = new Set(placedParts);
  const carriedSet = new Set(carriedItemIds);
  const chronological = [...entries].reverse();

  useEffect(() => {
    const latest = chronological[0];
    if (latest) {
      voiceEngine.speak(`${latest.cause}. ${latest.hint}`, 'narrator', 'scared', 'male');
    } else {
      voiceEngine.speak(t.redDiaryEmpty, 'narrator', 'neutral', 'male');
    }
    return () => voiceEngine.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderChecklist = () => (
    <div className="bg-[#120b0e] border border-red-900/50 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-red-200">{t.redDiaryPartsStatus}</span>
        <span className="font-mono-tabular text-red-300 font-bold">
          {placedSet.size} / 6
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {RED_CURSE_BODY_PARTS.map((partId) => {
          const inCoffin = placedSet.has(partId);
          const carried = !inCoffin && carriedSet.has(partId);
          const itemLabel = t.items[partId]?.name ?? partId;
          return (
            <div
              key={partId}
              className={`px-2 py-1.5 border text-[11px] flex items-center justify-between gap-1.5 min-w-0 ${
                inCoffin
                  ? 'bg-emerald-950/45 border-emerald-600/55 text-emerald-200'
                  : carried
                    ? 'bg-amber-950/45 border-amber-500/60 text-amber-200'
                    : 'bg-[#0b0709] border-red-950/70 text-zinc-400'
              }`}
            >
              <span className="truncate font-medium">{itemLabel}</span>
              {inCoffin ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : carried ? (
                <Package className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              ) : (
                <Search className="w-3 h-3 text-zinc-500 shrink-0" />
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[10px] text-zinc-400 pt-0.5">
        <span className="flex items-center gap-1 text-emerald-300">
          <CheckCircle2 className="w-3 h-3" /> {t.redDiaryStatusCoffin}
        </span>
        <span className="flex items-center gap-1 text-amber-300">
          <Package className="w-3 h-3" /> {t.redDiaryStatusCarried}
        </span>
        <span className="flex items-center gap-1 text-zinc-400">
          <Search className="w-3 h-3" /> {t.redDiaryStatusMissing}
        </span>
      </div>
    </div>
  );

  const renderEntries = () => (
    <div className="space-y-2.5">
      {chronological.length === 0 ? (
        <div className="py-8 px-4 bg-[#100a0c] border border-red-950/60 text-center space-y-2">
          <BookOpen className="w-7 h-7 text-red-400/70 mx-auto" />
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-md mx-auto">
            {t.redDiaryEmpty}
          </p>
        </div>
      ) : (
        chronological.map((entry) => (
          <div
            key={`${entry.loop}-${entry.roomId}`}
            className="p-3 bg-[#130b0e] border border-red-900/55 space-y-1.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-red-300 font-semibold">
                <Skull className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span className="font-mono-tabular">
                  {t.redDiaryLoopBadge.replace('{loop}', String(entry.loop))}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono-tabular text-zinc-400">
                  {entry.placedCount}/6 · {t.rooms[entry.roomId] ?? entry.roomId}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    voiceEngine.speak(`${entry.cause}. ${entry.hint}`, 'narrator', 'scared', 'male');
                  }}
                  aria-label={t.voiceReplay}
                  className="p-1 bg-[#1e1217] hover:bg-red-950 border border-red-800/60 text-red-200 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="text-xs text-zinc-300 leading-relaxed">
              <span className="text-red-300/85 font-semibold">{t.redDiaryCauseLabel}: </span>
              <span>{entry.cause}</span>
            </div>
            <div className="text-xs text-amber-200/90 leading-relaxed bg-[#1a0f13] border-l-2 border-red-500 px-2.5 py-1.5">
              <span className="text-red-300 font-semibold">{t.redDiaryHintLabel}: </span>
              <span>{entry.hint}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );

  if (ds.active) {
    return (
      <div className="fixed inset-0 z-50 bg-[#060406] flex flex-col overflow-hidden pointer-events-auto">
        <div
          style={{ height: ds.topPanePx }}
          className="shrink-0 flex flex-col justify-between p-3.5 sm:p-5 bg-gradient-to-b from-[#1a0b10] to-[#080507] overflow-y-auto gap-3"
        >
          <div className="flex items-center justify-between border-b border-red-950 pb-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-5 h-5 text-red-400 shrink-0" />
              <h2 className="font-display text-base sm:text-lg text-[#f5ecec] truncate">
                {t.redDiaryTitle}
              </h2>
            </div>
            <span className="text-xs font-mono-tabular text-red-300 shrink-0 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              00:00 · {t.hudDeathLoop} #{deathCount + 1}
            </span>
          </div>
          {renderChecklist()}
        </div>

        <div style={{ height: ds.hingePx }} className="shrink-0 bg-[#040305] border-y border-zinc-900" />

        <div
          style={{ height: ds.bottomPanePx }}
          ref={modalRef}
          className="shrink-0 bg-[#0a0608] p-2.5 sm:p-3 flex flex-col gap-2 overflow-hidden"
        >
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">{renderEntries()}</div>
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="shrink-0 min-h-[42px] w-full py-2 bg-[#1a0d12] hover:bg-red-950/70 border border-red-900/60 text-xs sm:text-sm text-zinc-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <X className="w-4 h-4" />
            {t.back}
          </button>
        </div>
      </div>
    );
  }

  const modalMaxWidth =
    layout === 'pc' ? 'max-w-2xl' : layout === 'tablet' ? 'max-w-xl' : 'max-w-md';

  return (
    <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-2.5 sm:p-5 pointer-events-auto">
      <div
        ref={modalRef}
        className={`w-full ${modalMaxWidth} bg-[#0d080b] border border-red-800/65 ${
          isLandscapePhone ? 'p-3 max-h-[96%]' : 'p-4 sm:p-6 max-h-[92%]'
        } flex flex-col gap-3 shadow-2xl`}
      >
        <div className="flex items-center justify-between border-b border-red-950/70 pb-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 bg-red-950/75 border border-red-700/60 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-red-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl text-[#f5ecec] truncate">
                {t.redDiaryTitle}
              </h2>
              <div className="text-[11px] font-mono-tabular text-red-300/90">
                00:00 · {t.hudDeathLoop} #{deathCount + 1} · {placedSet.size}/6
              </div>
            </div>
          </div>
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
            aria-label={t.back}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="shrink-0">{renderChecklist()}</div>

        <div className="flex-1 min-h-0 overflow-y-auto pr-1">{renderEntries()}</div>
      </div>
    </div>
  );
};
