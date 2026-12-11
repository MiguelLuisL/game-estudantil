import React, { useRef } from 'react';
import {
  X,
  Shield,
  Key,
  BookOpen,
  HeartPulse,
  Smartphone,
  Sword,
  Crosshair,
  Backpack,
  Trash2,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CHEAT_TRANSLATIONS } from '../i18n/cheatTranslations';
import { EXPANSION_UI_TEXT } from '../i18n/expansionTranslations';
import { TranslationDict } from '../i18n/translations';
import { InventoryItem, ItemId, Language } from '../types/game';
import { useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

interface InventoryModalProps {
  items: InventoryItem[];
  language: Language;
  t: TranslationDict;
  backpackUsed?: number;
  backpackMax?: number;
  backpackTier?: number;
  onDiscardItem?: (id: ItemId) => void;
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
  'backpack_tier_1',
  'backpack_tier_2',
]);
const CONSUMABLE_ITEMS = new Set<ItemId>([
  'bandage',
  'calming_pill',
  'medkit',
  'cafeteria_coffee',
  'vending_soda',
  'school_bento',
  'energy_snack',
]);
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
  backpackUsed,
  backpackMax = 12,
  backpackTier = 0,
  onDiscardItem,
  onUseItem,
  onOpenSmartphone,
  onOpenRedDiary,
  onClose,
}) => {
  const ct = CHEAT_TRANSLATIONS[language];
  const ui = EXPANSION_UI_TEXT[language];
  const modalRef = useRef<HTMLDivElement | null>(null);
  const { layout, isLandscapePhone } = useViewportLayout();

  useGamepadNav({
    active: true,
    containerRef: modalRef,
    onBack: onClose,
  });

  const modalMaxWidth =
    layout === 'pc' ? 'max-w-md' : layout === 'tablet' ? 'max-w-md' : 'max-w-[92vw]';

  const backpackItems = items.filter((i) => CONSUMABLE_ITEMS.has(i.id) && i.quantity > 0);
  const keyringItems = items.filter((i) => !CONSUMABLE_ITEMS.has(i.id) && i.quantity > 0);
  const totalConsumables =
    backpackUsed ?? backpackItems.reduce((sum, item) => sum + item.quantity, 0);

  const renderItemIcon = (id: ItemId, size = 'w-4 h-4') => {
    if (id === 'cheat_smartphone') return <Smartphone className={`${size} text-purple-400`} />;
    if (id === 'ls_infinite_pistol') return <Crosshair className={`${size} text-sky-300`} />;
    if (id === 'backpack_tier_1' || id === 'backpack_tier_2') {
      return <Backpack className={`${size} text-amber-300`} />;
    }
    if (id === 'knight_sword' || id === 'es4_knight_sword' || id === 'es5_purifying_sword') {
      return <Sword className={`${size} text-cyan-300`} />;
    }
    if (PASSIVE_ITEMS.has(id)) return <Shield className={`${size} text-amber-400`} />;
    if (CONSUMABLE_ITEMS.has(id)) return <HeartPulse className={`${size} text-emerald-400`} />;
    if (CLUE_ITEMS.has(id)) return <BookOpen className={`${size} text-sky-400`} />;
    return <Key className={`${size} text-amber-300`} />;
  };



  const renderSingleRow = (item: InventoryItem) => {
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
        className="flex items-center justify-between gap-2.5 p-2 sm:p-2.5 bg-[#151319] border border-[#2a242b]"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 text-red-400 shrink-0">{renderItemIcon(item.id)}</div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f3eee8]">
              <span className="truncate">{info.name}</span>
              {item.quantity > 1 && (
                <span className="font-mono-tabular text-[11px] text-amber-300">×{item.quantity}</span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug line-clamp-2">
              {info.desc}
            </p>
            <div className="text-[10px] text-zinc-500 mt-0.5">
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

        <div className="flex items-center gap-1.5 shrink-0">
          {isPhone && (
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
                onOpenSmartphone();
              }}
              className="min-h-[36px] px-3 py-1.5 text-[11px] font-semibold bg-purple-900/80 hover:bg-purple-800 text-white border border-purple-500/70 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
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
              className="min-h-[36px] px-3 py-1.5 text-[11px] font-semibold bg-sky-900/85 hover:bg-sky-800 text-white border border-sky-400/70 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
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
              className="min-h-[36px] px-3 py-1.5 text-[11px] font-semibold bg-red-950/90 hover:bg-red-900 text-red-100 border border-red-500/70 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
            >
              {t.redDiaryReadAction}
            </button>
          )}

          {isConsumable && (
            <>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playItemPickup();
                  onUseItem(item.id);
                }}
                className="min-h-[36px] px-3 py-1.5 text-[11px] font-semibold bg-red-900/80 hover:bg-red-800 text-white border border-red-700/60 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
              >
                {t.useItem}
              </button>
              {onDiscardItem && (
                <button
                  data-gp-item="true"
                  onClick={() => onDiscardItem(item.id)}
                  className="min-h-[36px] px-2 py-1.5 text-[11px] text-zinc-300 bg-[#1a1620] hover:bg-[#251f2d] border border-[#3a3144] shrink-0 cursor-pointer transition-colors"
                  title={ui.discardOne}
                  aria-label={ui.discardOne}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center p-2 sm:p-4 pointer-events-auto">
      <div
        ref={modalRef}
        className={`w-full ${modalMaxWidth} bg-[#0d0c10] border border-[#3a3238] ${
          isLandscapePhone ? 'p-2.5 max-h-[88%]' : 'p-3.5 sm:p-4 max-h-[78%]'
        } flex flex-col shadow-2xl`}
      >
        <div className="flex items-center justify-between border-b border-[#272227] pb-2 mb-2.5">
          <div className="flex items-center gap-2">
            <Backpack className="w-4 h-4 text-amber-300" />
            <h2 className="font-display text-sm sm:text-base text-[#f3eee8] tracking-wide">
              {t.inventoryTitle}
            </h2>
            <span className="text-[11px] font-mono-tabular text-zinc-400">
              ({items.reduce((sum, i) => sum + i.quantity, 0)})
            </span>
          </div>
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
            aria-label={t.back}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="py-8 text-center text-xs text-zinc-400">{t.inventoryEmpty}</div>
        ) : (
          <div className="overflow-y-auto space-y-3 pr-1">
            {backpackItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-300/90 border-b border-[#27222b] pb-1">
                  <span>{ui.backpackSection}{backpackTier > 0 ? ` · T${backpackTier}` : ''}</span>
                  <span className={`font-mono-tabular ${totalConsumables >= backpackMax ? 'text-red-300' : 'text-zinc-400'}`}>
                    {totalConsumables}/{backpackMax}
                  </span>
                </div>
                {backpackItems.map(renderSingleRow)}
              </div>
            )}

            {keyringItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300/90 border-b border-[#27222b] pb-1">
                  {ui.keyringSection}
                </div>
                {keyringItems.map(renderSingleRow)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
