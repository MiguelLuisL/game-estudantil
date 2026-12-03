import React, { useRef, useState } from 'react';
import { X, Shield, Key, BookOpen, HeartPulse, Smartphone, Sword, Crosshair, Backpack } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CHEAT_TRANSLATIONS } from '../i18n/cheatTranslations';
import { TranslationDict } from '../i18n/translations';
import { InventoryItem, ItemId, Language } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

interface InventoryModalProps {
  items: InventoryItem[];
  language: Language;
  t: TranslationDict;
  onUseItem: (id: ItemId) => void;
  onOpenSmartphone: () => void;
  onOpenRedDiary?: () => void;
  onClose: () => void;
}

const PASSIVE_ITEMS = new Set<ItemId>([
  'quiet_boots',
  'amber_amulet',
  'tactical_flashlight',
  'blessed_rosary',
  'shadow_cloak',
  'crystal_charm',
  'yumo_ribbon',
  'ls_lucy_ribbon',
  'ls_lucy_amulet',
  'es_tear_stone',
]);
const CONSUMABLE_ITEMS = new Set<ItemId>(['bandage', 'calming_pill', 'medkit']);
const CLUE_ITEMS = new Set<ItemId>([
  'diary_1',
  'diary_2',
  'diary_3',
  'fountain_code_note',
  'purification_clue',
  'ls_summoning_note',
  'ls_lab_diary',
  'ls_diary_1',
  'ls_diary_2',
  'ls_diary_3',
  'ls_diary_4',
  'ls_diary_5',
  'ls_diary_6',
  'es2_diary_1',
  'es2_diary_2',
  'es2_diary_3',
  'es2_diary_4',
  'es2_diary_5',
  'es2_diary_6',
  'es4_diary_note',
  'es5_keepsake',
  'rc_diary',
  'rc_old_note',
  'fg_phone_msg',
  'fg_janitor_clue',
]);

export const InventoryModal: React.FC<InventoryModalProps> = ({
  items,
  language,
  t,
  onUseItem,
  onOpenSmartphone,
  onOpenRedDiary,
  onClose,
}) => {
  const ct = CHEAT_TRANSLATIONS[language];
  const modalRef = useRef<HTMLDivElement | null>(null);
  const { layout, isLandscapePhone } = useViewportLayout();
  const ds = useDualScreen();
  const [selectedId, setSelectedId] = useState<ItemId | null>(items[0]?.id ?? null);

  useGamepadNav({
    active: true,
    containerRef: modalRef,
    onBack: onClose,
  });

  const modalMaxWidth =
    layout === 'pc' ? 'max-w-2xl' : layout === 'tablet' ? 'max-w-xl' : 'max-w-md';

  const renderItemIcon = (id: ItemId, size = 'w-4 h-4') => {
    if (id === 'cheat_smartphone') return <Smartphone className={`${size} text-purple-400`} />;
    if (id === 'ls_infinite_pistol') return <Crosshair className={`${size} text-sky-300`} />;
    if (id === 'knight_sword' || id === 'es4_knight_sword' || id === 'es5_purifying_sword') {
      return <Sword className={`${size} text-cyan-300`} />;
    }
    if (PASSIVE_ITEMS.has(id)) return <Shield className={`${size} text-amber-400`} />;
    if (CONSUMABLE_ITEMS.has(id)) return <HeartPulse className={`${size} text-emerald-400`} />;
    if (CLUE_ITEMS.has(id)) return <BookOpen className={`${size} text-sky-400`} />;
    return <Key className={`${size} text-amber-300`} />;
  };

  if (ds.active) {
    const inspected = items.find((i) => i.id === selectedId) ?? items[0] ?? null;
    const inspectedInfo = inspected ? t.items[inspected.id] : null;

    return (
      <div className="fixed inset-0 z-50 bg-[#07060a] flex flex-col overflow-hidden pointer-events-auto">
        {/* Top Screen: Inventory Title + Selected Item Lore Inspector */}
        <div
          style={{ height: ds.topPanePx }}
          className="shrink-0 flex flex-col justify-between p-3.5 sm:p-5 bg-gradient-to-b from-[#15111b] to-[#08070c] overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-[#2b2330] pb-2 shrink-0">
            <div className="flex items-center gap-2">
              <Backpack className="w-5 h-5 text-amber-300" />
              <h2 className="font-display text-lg sm:text-xl text-[#f3eee8] tracking-wide">
                {t.inventoryTitle}
              </h2>
            </div>
            <span className="text-xs font-mono-tabular text-zinc-400">{items.length}</span>
          </div>

          {inspected && inspectedInfo ? (
            <div className="my-auto max-w-lg mx-auto w-full bg-[#120f17] border border-[#3a303f] p-3.5 sm:p-4 flex items-start gap-3.5">
              <div className="w-11 h-11 bg-[#1b1622] border border-[#44374c] flex items-center justify-center shrink-0">
                {renderItemIcon(inspected.id, 'w-5 h-5')}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm sm:text-base font-semibold text-[#f3eee8]">
                  <span>{inspectedInfo.name}</span>
                  {inspected.quantity > 1 && (
                    <span className="font-mono-tabular text-xs text-amber-300">×{inspected.quantity}</span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 mt-1 leading-relaxed">
                  {inspectedInfo.desc}
                </p>
              </div>
            </div>
          ) : (
            <div className="my-auto text-center text-sm text-zinc-400">{t.inventoryEmpty}</div>
          )}
        </div>

        <div style={{ height: ds.hingePx }} className="shrink-0 bg-[#040406] border-y border-zinc-900" />

        {/* Bottom Screen: Touch List + Close */}
        <div
          style={{ height: ds.bottomPanePx }}
          ref={modalRef}
          className="shrink-0 bg-[#0b0a10] p-2.5 sm:p-3 flex flex-col gap-2 overflow-hidden"
        >
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
            {items.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                {t.inventoryEmpty}
              </div>
            ) : (
              items.map((item) => {
                const info = t.items[item.id];
                const isConsumable = CONSUMABLE_ITEMS.has(item.id);
                const isPhone = item.id === 'cheat_smartphone';
                const isPistol = item.id === 'ls_infinite_pistol';
                const isRedDiary = item.id === 'rc_diary';
                const active = inspected?.id === item.id;

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`flex items-center justify-between gap-2.5 p-2.5 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1b1623] border-amber-500/65'
                        : 'bg-[#141218] border-[#29232d]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {renderItemIcon(item.id)}
                      <span className="text-xs sm:text-sm font-semibold text-[#f3eee8] truncate">
                        {info.name}
                      </span>
                      {item.quantity > 1 && (
                        <span className="font-mono-tabular text-xs text-zinc-400 shrink-0">
                          ×{item.quantity}
                        </span>
                      )}
                    </div>

                    {isPhone && (
                      <button
                        data-gp-item="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          soundEngine.playUiClick();
                          onClose();
                          onOpenSmartphone();
                        }}
                        className="min-h-[38px] px-3 py-1.5 text-xs font-semibold bg-purple-900/85 hover:bg-purple-800 text-white border border-purple-500/70 shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        {ct.openSmartphone}
                      </button>
                    )}

                    {isPistol && (
                      <button
                        data-gp-item="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClose();
                          onUseItem(item.id);
                        }}
                        className="min-h-[38px] px-3 py-1.5 text-xs font-semibold bg-sky-900/85 hover:bg-sky-800 text-white border border-sky-400/70 shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        {t.hudShootPistol}
                      </button>
                    )}

                    {isRedDiary && onOpenRedDiary && (
                      <button
                        data-gp-item="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          soundEngine.playUiClick();
                          onClose();
                          onOpenRedDiary();
                        }}
                        className="min-h-[38px] px-3 py-1.5 text-xs font-semibold bg-red-950/90 hover:bg-red-900 text-red-100 border border-red-500/70 shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        {t.redDiaryReadAction}
                      </button>
                    )}

                    {isConsumable && (
                      <button
                        data-gp-item="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          soundEngine.playItemPickup();
                          onUseItem(item.id);
                        }}
                        className="min-h-[38px] px-3 py-1.5 text-xs font-semibold bg-red-900/85 hover:bg-red-800 text-white border border-red-700/60 shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        {t.useItem}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="shrink-0 min-h-[42px] w-full py-2 bg-[#17131d] hover:bg-[#231d2b] border border-[#3a303f] text-xs sm:text-sm text-zinc-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <X className="w-4 h-4" />
            {t.back}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-2.5 sm:p-5 pointer-events-auto">
      <div
        ref={modalRef}
        className={`w-full ${modalMaxWidth} bg-[#0d0c10] border border-[#3a3238] ${
          isLandscapePhone ? 'p-3 max-h-[96%]' : 'p-4 sm:p-6 max-h-[92%]'
        } flex flex-col`}
      >
        <div className="flex items-center justify-between border-b border-[#272227] pb-3 mb-3.5">
          <h2 className="font-display text-base sm:text-xl text-[#f3eee8] tracking-wide">
            {t.inventoryTitle}
          </h2>
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
            aria-label={t.back}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="py-10 text-center text-sm text-zinc-400">
            {t.inventoryEmpty}
          </div>
        ) : (
          <div className="overflow-y-auto space-y-2.5 pr-1">
            {items.map((item) => {
              const info = t.items[item.id];
              const isPassive = PASSIVE_ITEMS.has(item.id);
              const isConsumable = CONSUMABLE_ITEMS.has(item.id);
              const isClue = CLUE_ITEMS.has(item.id);
              const isPhone = item.id === 'cheat_smartphone';
              const isPistol = item.id === 'ls_infinite_pistol';
              const isRedDiary = item.id === 'rc_diary';

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 sm:gap-4 p-3 sm:p-3.5 bg-[#151319] border border-[#2a242b]"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 text-red-400 shrink-0">
                      {renderItemIcon(item.id)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#f3eee8]">
                        <span>{info.name}</span>
                        {item.quantity > 1 && (
                          <span className="font-mono-tabular text-xs text-zinc-400">
                            ×{item.quantity}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        {info.desc}
                      </p>
                      <div className="text-[11px] text-zinc-500 mt-1">
                        {isPhone
                          ? ct.smartphoneTitle
                          : isPassive
                            ? t.passiveArtifact
                            : isClue
                              ? t.clueItem
                              : isConsumable
                                ? t.useItem
                                : t.keyItem}
                      </div>
                    </div>
                  </div>

                  {isPhone && (
                    <button
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onClose();
                        onOpenSmartphone();
                      }}
                      className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-purple-900/80 hover:bg-purple-800 text-white border border-purple-500/70 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {ct.openSmartphone}
                    </button>
                  )}

                  {isPistol && (
                    <button
                      data-gp-item="true"
                      onClick={() => {
                        onClose();
                        onUseItem(item.id);
                      }}
                      className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-sky-900/85 hover:bg-sky-800 text-white border border-sky-400/70 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {t.hudShootPistol}
                    </button>
                  )}

                  {isRedDiary && onOpenRedDiary && (
                    <button
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onClose();
                        onOpenRedDiary();
                      }}
                      className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-red-950/90 hover:bg-red-900 text-red-100 border border-red-500/70 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {t.redDiaryReadAction}
                    </button>
                  )}

                  {isConsumable && (
                    <button
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playItemPickup();
                        onUseItem(item.id);
                      }}
                      className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-red-900/80 hover:bg-red-800 text-white border border-red-700/60 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {t.useItem}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
