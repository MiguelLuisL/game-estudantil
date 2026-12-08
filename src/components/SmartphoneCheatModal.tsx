import React, { useRef } from 'react';
import { Smartphone, X, Zap } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CHEAT_TRANSLATIONS } from '../i18n/cheatTranslations';
import { CheatId, Language } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

interface SmartphoneCheatModalProps {
  language: Language;
  activeCheats: Set<CheatId>;
  onToggleCheat: (id: CheatId) => void;
  onEnableAll: () => void;
  onDisableAll: () => void;
  onClose: () => void;
}

const ORDERED_CHEATS: { id: CheatId; oneShot?: boolean }[] = [
  { id: 'infinite_hp' },
  { id: 'super_speed' },
  { id: 'invisibility' },
  { id: 'infinite_sanity' },
  { id: 'night_vision' },
  { id: 'omni_flashlight' },
  { id: 'freeze_stalker' },
  { id: 'repel_stalker' },
  { id: 'silent_steps' },
  { id: 'noclip' },
  { id: 'unlock_all_doors', oneShot: true },
  { id: 'grant_all_seals', oneShot: true },
  { id: 'grant_all_keys', oneShot: true },
  { id: 'grant_secret_lore', oneShot: true },
  { id: 'instant_purify', oneShot: true },
  { id: 'stalker_radar' },
  { id: 'panic_immunity' },
  { id: 'auto_regen' },
  { id: 'teleport_atrium', oneShot: true },
  { id: 'god_aura' },
];

export const SmartphoneCheatModal: React.FC<SmartphoneCheatModalProps> = ({
  language,
  activeCheats,
  onToggleCheat,
  onEnableAll,
  onDisableAll,
  onClose,
}) => {
  const ct = CHEAT_TRANSLATIONS[language];
  const modalRef = useRef<HTMLDivElement | null>(null);
  const { layout, isLandscapePhone } = useViewportLayout();
  const ds = useDualScreen();

  useGamepadNav({
    active: true,
    containerRef: modalRef,
    onBack: onClose,
  });

  const frameSize =
    layout === 'pc'
      ? 'max-w-md h-[92%] max-h-[760px]'
      : layout === 'tablet'
        ? 'max-w-md h-[92%] max-h-[740px]'
        : isLandscapePhone
          ? 'max-w-lg h-[96%]'
          : 'max-w-sm h-[94%] max-h-[720px]';

  const cheatList = ORDERED_CHEATS.map(({ id, oneShot }) => {
    const info = ct.cheats[id];
    const isActive = activeCheats.has(id);

    return (
      <div
        key={id}
        className={`flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl border transition-colors ${
          isActive
            ? 'bg-purple-950/45 border-purple-500/70'
            : 'bg-[#121018] border-[#251f30]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="text-xs sm:text-sm font-semibold text-[#f3eee8] truncate">
            {info.name}
          </div>
          <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
            {info.desc}
          </p>
        </div>

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            onToggleCheat(id);
          }}
          className={`min-w-[74px] min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold border shrink-0 cursor-pointer transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
            oneShot
              ? 'bg-amber-950/70 hover:bg-amber-900 border-amber-500/60 text-amber-200'
              : isActive
                ? 'bg-emerald-900/80 border-emerald-500 text-emerald-100'
                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-400'
          }`}
        >
          {oneShot ? (
            <>
              <Zap className="w-3.5 h-3.5" />
              {ct.triggerNow}
            </>
          ) : isActive ? (
            ct.activeLabel
          ) : (
            'OFF'
          )}
        </button>
      </div>
    );
  });

  if (ds.active && !ds.externalDisplayActive) {
    return (
      <div className={`fixed inset-0 z-50 bg-[#08060d] flex ${ds.orientation === 'horizontal' ? 'flex-row' : 'flex-col'} overflow-hidden pointer-events-auto`}>
        {/* Top Screen: Smartphone Status Dashboard */}
        <div
          style={ds.orientation === 'horizontal' ? { width: ds.topPanePx, height: '100%' } : { height: ds.topPanePx, width: '100%' }}
          className="shrink-0 flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-[#170f26] to-[#08060d] overflow-y-auto"
        >
          <div className="w-12 h-12 rounded-2xl bg-purple-950 border border-purple-500/60 flex items-center justify-center mb-2">
            <Smartphone className="w-6 h-6 text-purple-300" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl text-white">{ct.smartphoneTitle}</h2>
          <p className="text-xs text-purple-300/85 mt-1 max-w-md">{ct.smartphoneSubtitle}</p>
          <div className="mt-3 px-3 py-1 bg-[#140f20] border border-purple-700/60 text-xs font-mono-tabular text-emerald-300">
            {ct.activeLabel}: {activeCheats.size}
          </div>
        </div>

        <div style={ds.orientation === 'horizontal' ? { width: ds.hingePx, height: '100%' } : { height: ds.hingePx, width: '100%' }} className={`shrink-0 bg-[#040406] ${ds.orientation === 'horizontal' ? 'border-x' : 'border-y'} border-zinc-900`} />

        {/* Bottom Screen: Bulk Controls + Scrollable List + Close */}
        <div
          style={ds.orientation === 'horizontal' ? { width: ds.bottomPanePx, height: '100%' } : { height: ds.bottomPanePx, width: '100%' }}
          ref={modalRef}
          className="shrink-0 bg-[#09080c] p-2.5 sm:p-3 flex flex-col gap-2 overflow-hidden"
        >
          <div className="shrink-0 flex items-center gap-2">
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playItemPickup();
                onEnableAll();
              }}
              className="flex-1 min-h-[38px] px-2.5 py-1.5 bg-purple-900/75 hover:bg-purple-800 border border-purple-500/50 rounded-lg text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              {ct.activateAll}
            </button>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onDisableAll();
              }}
              className="flex-1 min-h-[38px] px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg text-xs font-semibold text-zinc-300 cursor-pointer whitespace-nowrap"
            >
              {ct.deactivateAll}
            </button>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="min-w-[42px] min-h-[38px] px-2.5 bg-[#17131e] hover:bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-200 flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
            {cheatList}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-2 sm:p-5 pointer-events-auto">
      {/* Handheld Smartphone Bezel */}
      <div
        ref={modalRef}
        className={`w-full ${frameSize} bg-[#09080c] border-2 border-[#4c1d95]/70 rounded-3xl shadow-2xl flex flex-col overflow-hidden`}
      >
        {/* Top Phone Speaker & Header */}
        <div className="px-4 sm:px-5 pt-2.5 sm:pt-3 pb-3 bg-[#120e1c] border-b border-[#2e1e47] shrink-0">
          <div className="w-16 h-1 bg-zinc-700 rounded-full mx-auto mb-2.5" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-purple-950 border border-purple-500/50 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4 text-purple-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-white truncate">
                  {ct.smartphoneTitle}
                </h2>
                <p className="text-[11px] text-purple-300/80 truncate">
                  {ct.smartphoneSubtitle}
                </p>
              </div>
            </div>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Bulk Controls */}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playItemPickup();
                onEnableAll();
              }}
              className="min-h-[40px] px-3 py-1.5 bg-purple-900/70 hover:bg-purple-800 border border-purple-500/50 rounded-lg text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              {ct.activateAll}
            </button>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onDisableAll();
              }}
              className="min-h-[40px] px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg text-xs font-semibold text-zinc-300 cursor-pointer whitespace-nowrap"
            >
              {ct.deactivateAll}
            </button>
          </div>
        </div>

        {/* 20 Cheats List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
          {cheatList}
        </div>
      </div>
    </div>
  );
};
