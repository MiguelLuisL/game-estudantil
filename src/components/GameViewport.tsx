import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Crosshair,
  EyeOff,
  Hand,
  Heart,
  Pause,
  Radar,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { renderGameCanvas } from '../game/canvasRenderer';
import { isTileInCutout } from '../game/pixelEnvironment';
import {
  computeRoomSteerTarget,
  findDoorPointTowardRoom,
  findLockerToInspect,
  findNextRoomStep,
  hasRoomLineOfSight,
} from '../game/stalkerAI';
import { ROOMS, TILE_SIZE } from '../game/worldData';
import { CHEAT_TRANSLATIONS } from '../i18n/cheatTranslations';
import { DLC_TRANSLATIONS } from '../i18n/dlcTranslations';
import { EXPANSION_UI_TEXT } from '../i18n/expansionTranslations';
import { EXTRA_TRANSLATIONS } from '../i18n/extraTranslations';
import { TranslationDict } from '../i18n/translations';
import {
  CheatId,
  DialogueLine,
  Difficulty,
  DlcChapterId,
  EndingId,
  ExtraChapterId,
  FinalGameEndingSummary,
  GameSaveSlot,
  GameSettings,
  HudSnapshot,
  InventoryItem,
  ItemId,
  PlayerProfile,
  RedCurseEndingSummary,
  RedDiaryEntry,
  RoomDoor,
  RoomId,
  WhiteDayEndingSummary,
  WorldProp,
} from '../types/game';
import { getCameraZoom, useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import {
  publishDualScreenState,
  subscribeDualScreenCommands,
} from '../utils/dualScreenBridge';
import {
  getActiveGamepad,
  isGamepadActionBlocked,
  isGamepadButtonActive,
  markGamepadActionConsumed,
  readGamepadMoveVector,
  useAspectFitBox,
} from '../utils/gamepad';
import { keyMatchesCode, normalizeInputBindings } from '../utils/controlsConfig';
import { DialogueBox } from './DialogueBox';
import { FountainCodeModal } from './FountainCodeModal';
import { InventoryModal } from './InventoryModal';
import { LockerCodeModal } from './LockerCodeModal';
import { RED_CURSE_BODY_PARTS, RedDiaryModal } from './RedDiaryModal';
import { RpgDuelModal } from './RpgDuelModal';
import { SawFighterModal } from './SawFighterModal';
import { SawPuzzleModal, SawTrialId } from './SawPuzzleModal';
import { SmartphoneCheatModal } from './SmartphoneCheatModal';
import { TouchControls } from './TouchControls';
import { WhiteDayPuzzleModal, WhiteDayTrialId } from './WhiteDayPuzzleModal';

const FirstPerson3DView = React.lazy(() =>
  import('./FirstPerson3DView').then((module) => ({ default: module.FirstPerson3DView }))
);

interface GameViewportProps {
  profile: PlayerProfile;
  settings: GameSettings;
  t: TranslationDict;
  isPaused: boolean;
  inventoryOpen: boolean;
  dlcChapter?: DlcChapterId | null;
  extraChapter?: ExtraChapterId | null;
  initialSave?: GameSaveSlot | null;
  smartphoneUnlocked?: boolean;
  saveGetterRef?: React.MutableRefObject<(() => GameSaveSlot | null) | null>;
  onSetInventoryOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onPause: () => void;
  onEnding: (ending: EndingId, elapsedSeconds: number) => void;
  onDlcComplete?: (
    dlcId: DlcChapterId,
    elapsedSeconds: number,
    rcSummary?: RedCurseEndingSummary,
    fgSummary?: FinalGameEndingSummary,
    wlSummary?: WhiteDayEndingSummary
  ) => void;
  onExtraComplete?: (extraId: ExtraChapterId, elapsedSeconds: number, secretsFound: number) => void;
  onGameOver: () => void;
  onReturnToStart?: () => void;
  onReturnToMenu?: () => void;
  onRecordProgress?: (update: {
    secrets?: string[];
    storyMilestones?: string[];
    smartphoneUnlocked?: boolean;
  }) => void;
}

// 0.00001% probability = 0.00001 / 100 = 0.0000001 (1 in 10,000,000)
const RAINBOW_BOOK_PROBABILITY = 0.0000001;

const DIFFICULTY_CFG: Record<
  Difficulty,
  {
    stalkerSpeed: number;
    maxChaseSpeed: number;
    patrolSpeed: number;
    stalkerSight: number;
    hearingRange: number;
    sanityDrain: number;
    damage: number;
    patrolSwitchSec: number;
    initialGraceSec: number;
    followDelay: number;
    maxPursuitHops: number;
  }
> = {
  easy: {
    stalkerSpeed: 98,
    maxChaseSpeed: 98,
    patrolSpeed: 57,
    stalkerSight: 230,
    hearingRange: 250,
    sanityDrain: 6.5,
    damage: 20,
    patrolSwitchSec: 28,
    initialGraceSec: 45,
    followDelay: 1.75,
    maxPursuitHops: 1,
  },
  medium: {
    stalkerSpeed: 135,
    maxChaseSpeed: 140,
    patrolSpeed: 80,
    stalkerSight: 290,
    hearingRange: 320,
    sanityDrain: 10.5,
    damage: 30,
    patrolSwitchSec: 22,
    initialGraceSec: 36,
    followDelay: 1.6,
    maxPursuitHops: 1,
  },
  hard: {
    stalkerSpeed: 176,
    maxChaseSpeed: 194,
    patrolSpeed: 118,
    stalkerSight: 400,
    hearingRange: 440,
    sanityDrain: 16.5,
    damage: 40,
    patrolSwitchSec: 13,
    initialGraceSec: 22,
    followDelay: 1.1,
    maxPursuitHops: 3,
  },
  nightmare: {
    stalkerSpeed: 198,
    maxChaseSpeed: 220,
    patrolSpeed: 142,
    stalkerSight: 485,
    hearingRange: 530,
    sanityDrain: 24.0,
    damage: 50,
    patrolSwitchSec: 8.5,
    initialGraceSec: 15,
    followDelay: 0.72,
    maxPursuitHops: 5,
  },
};

const MAIN_PATROL_ROOMS: RoomId[] = [
  'atrium',
  'classroom',
  'library',
  'infirmary',
  'lab',
  'director',
  'courtyard',
  'basement',
  'f2_corridor',
  'f2_art_room',
  'f2_music_archive',
  'f4_hallway',
  'f4_observatory',
  'f4_theater',
  'f4_library',
  'f5_gallery',
  'f5_archive_vault',
  'f5_clock_hall',
  'f6_attic',
  'f6_belfry',
  'cafeteria',
  'locker_hall',
  'student_lounge',
  'teachers_lounge',
  'computer_lab',
  'gymnasium',
  'locker_room',
  'school_bathrooms',
];

const LAKE_STREET_PATROL_ROOMS: RoomId[] = [
  'ls_entrance',
  'ls_corridor',
  'ls_cafeteria',
  'ls_classroom',
  'ls_f1_lab',
  'ls_bathroom',
  'ls_infirmary',
  'ls_art_wing',
  'ls_f2_hall',
  'ls_student_lounge',
  'ls_f2_bathroom',
  'ls_f4_hall',
  'ls_womens_bathroom',
  'ls_f5_lab',
  'ls_f6_dorms',
  'ls_f7_clock',
  'ls_f8_flooded',
  'ls_f9_theater',
  'ls_f10_chapel',
  'ls_f11_portraits',
  'ls_f12_observatory',
  'ls_f13_ward',
  'ls_f14_mirrors',
  'ls_f15_council',
  'ls_f16_power',
  'ls_f17_belfry',
  'ls_f18_ritual_hall',
  'ls_f19_antechamber',
  'ls_f20_mirror_sanctum',
];

const RED_CURSE_PATROL_ROOMS: RoomId[] = [
  'rc_chapel',
  'rc_corridor',
  'rc_cafeteria',
  'rc_lounge',
  'rc_library',
  'rc_gym',
  'rc_science_lab',
  'rc_infirmary',
  'rc_pool',
  'rc_rooftop',
];

const RC_PART_PICKUPS: Record<string, { itemId: ItemId; roomId: RoomId }> = {
  rc_pickup_left_arm: { itemId: 'rc_part_left_arm', roomId: 'rc_library' },
  rc_pickup_left_leg: { itemId: 'rc_part_left_leg', roomId: 'rc_gym' },
  rc_pickup_torso: { itemId: 'rc_part_torso', roomId: 'rc_science_lab' },
  rc_pickup_right_leg: { itemId: 'rc_part_right_leg', roomId: 'rc_infirmary' },
  rc_pickup_right_arm: { itemId: 'rc_part_right_arm', roomId: 'rc_pool' },
  rc_pickup_head: { itemId: 'rc_part_head', roomId: 'rc_rooftop' },
};

const FINAL_GAME_PATROL_ROOMS: RoomId[] = [
  'fg_west_corridor',
  'fg_cafeteria',
  'fg_trial_class',
  'fg_basement_traps',
  'fg_east_corridor',
  'fg_gas_lab',
  'fg_gym_arena',
  'fg_teacher_chamber',
];

function getFgSavedCount(flags: Set<string>): number {
  return (
    (flags.has('fg_trial_1_done') ? 2 : 0) +
    (flags.has('fg_trial_2_done') ? 3 : 0) +
    (flags.has('fg_trial_3_done') ? 2 : 0) +
    (flags.has('fg_trial_4_done') ? 3 : 0) +
    (flags.has('fg_trial_5_done') ? 1 : 0)
  );
}

const WHITE_DAY_PATROL_ROOMS: RoomId[] = [
  'wl_main_wing_1',
  'wl_locker_wing',
  'wl_art_classroom',
  'wl_sculpture_studio',
  'wl_main_wing_2',
  'wl_student_lounge',
  'wl_infirmary',
  'wl_fountain_pool',
  'wl_auditorium',
  'wl_boiler_basement',
];

function getWlTalismansCount(items: InventoryItem[]): number {
  const ids: ItemId[] = [
    'wl_talisman_wood',
    'wl_talisman_earth',
    'wl_talisman_water',
    'wl_talisman_fire',
  ];
  return ids.filter((id) => items.some((i) => i.id === id && i.quantity > 0)).length;
}

function getWlDiaryPagesCount(items: InventoryItem[]): number {
  const ids: ItemId[] = [
    'wl_diary_page_1',
    'wl_diary_page_2',
    'wl_diary_page_3',
    'wl_diary_page_4',
  ];
  return ids.filter((id) => items.some((i) => i.id === id && i.quantity > 0)).length;
}

const EXTRA_PATROL_ROOMS: RoomId[] = [
  'es_f3_lounge',
  'es_f3_dormitory',
  'es_f3_archive_north',
  'es_lib_1',
  'es_lib_2',
  'es_lib_3',
  'es_lib_4',
  'es_lib_5',
  'es_lib_6',
  'es_lib_7',
  'es_lib_8',
  'es_lib_9',
];

const EXTRA_2_PATROL_ROOMS: RoomId[] = [
  'es2_atrium',
  'es2_cafeteria',
  'es2_classroom',
  'es2_library',
  'es2_courtyard_annex',
  'es2_infirmary',
  'es2_boiler_annex',
  'es2_archive_west',
  'es2_janitor_quarters',
  'es2_director',
  'es2_f2_corridor',
  'es2_f2_study',
];

const EXTRA_4_PATROL_ROOMS: RoomId[] = [
  'es4_atrium',
  'es4_lounge',
  'es4_classroom',
  'es4_archive',
  'es4_director',
  'es4_basement',
  'es4_f2_hall',
  'es4_art_storage',
  'es4_f3_hall',
  'es4_f4_gallery',
];

const LS_TOILET_CANDIDATES: Array<{ x: number; y: number }> = [
  { x: 2, y: 3 },
  { x: 2, y: 8 },
  { x: 6, y: 13 },
  { x: 11, y: 13 },
  { x: 16, y: 13 },
  { x: 16, y: 6 },
];

const TOGGLEABLE_CHEATS: CheatId[] = [
  'infinite_hp',
  'super_speed',
  'invisibility',
  'infinite_sanity',
  'night_vision',
  'omni_flashlight',
  'freeze_stalker',
  'repel_stalker',
  'silent_steps',
  'noclip',
  'stalker_radar',
  'panic_immunity',
  'auto_regen',
  'god_aura',
];

const SUPPLY_ITEMS = new Set<ItemId>([
  'bandage',
  'calming_pill',
  'medkit',
  'cafeteria_coffee',
  'vending_soda',
  'school_bento',
  'energy_snack',
]);

function getBackpackLimits(tier: number): { maxSlots: number; maxStack: number } {
  if (tier >= 2) return { maxSlots: 24, maxStack: 6 };
  if (tier === 1) return { maxSlots: 16, maxStack: 5 };
  return { maxSlots: 12, maxStack: 3 };
}

function getBackpackUsed(items: InventoryItem[]): number {
  let total = 0;
  for (const item of items) {
    if (SUPPLY_ITEMS.has(item.id) && item.quantity > 0) {
      total += item.quantity;
    }
  }
  return total;
}

function getInitialItems(diff: Difficulty): InventoryItem[] {
  if (diff === 'easy') {
    return [
      { id: 'bandage', quantity: 2 },
      { id: 'calming_pill', quantity: 2 },
    ];
  }
  if (diff === 'medium') {
    return [
      { id: 'bandage', quantity: 1 },
      { id: 'calming_pill', quantity: 1 },
    ];
  }
  if (diff === 'hard') {
    return [{ id: 'bandage', quantity: 1 }];
  }
  return [];
}

function getDlcInitialSetup(
  dlcChapter: DlcChapterId | null | undefined,
  extraChapter: ExtraChapterId | null | undefined,
  diff: Difficulty
): {
  roomId: RoomId;
  items: InventoryItem[];
  flags: string[];
  stalkerRoom: RoomId;
  stalkerMode: 'patrol' | 'investigate' | 'chase' | 'search_locker';
} {
  if (extraChapter === 'extra_the_move') {
    return {
      roomId: 'es5_f2_hall',
      items: [
        { id: 'tactical_flashlight', quantity: 1 },
        ...getInitialItems(diff),
      ],
      flags: [],
      stalkerRoom: 'es5_f2_hall',
      stalkerMode: 'patrol',
    };
  }
  if (extraChapter === 'extra_year_1984') {
    return {
      roomId: 'es4_atrium',
      items: [
        { id: 'tactical_flashlight', quantity: 1 },
        ...getInitialItems(diff),
      ],
      flags: [],
      stalkerRoom: 'es4_basement',
      stalkerMode: 'patrol',
    };
  }
  if (extraChapter === 'extra_missing_1985') {
    return {
      roomId: 'es2_atrium',
      items: [
        { id: 'tactical_flashlight', quantity: 1 },
        ...getInitialItems(diff),
      ],
      flags: [],
      stalkerRoom: 'es2_library',
      stalkerMode: 'patrol',
    };
  }
  if (extraChapter === 'extra_yumo_request') {
    return {
      roomId: 'es_f3_lounge',
      items: [
        { id: 'tactical_flashlight', quantity: 1 },
        ...getInitialItems(diff),
      ],
      flags: [],
      stalkerRoom: 'es_lib_4',
      stalkerMode: 'patrol',
    };
  }
  if (dlcChapter === 'dlc_lake_street') {
    return {
      roomId: 'ls_entrance',
      items: [
        { id: 'tactical_flashlight', quantity: 1 },
        ...getInitialItems(diff),
      ],
      flags: [],
      stalkerRoom: 'ls_bathroom',
      stalkerMode: 'patrol',
    };
  }
  if (dlcChapter === 'dlc_red_curse') {
    return {
      roomId: 'rc_chapel',
      items: [
        { id: 'tactical_flashlight', quantity: 1 },
        { id: 'rc_diary', quantity: 1 },
        ...getInitialItems(diff),
      ],
      flags: [],
      stalkerRoom: 'rc_pool',
      stalkerMode: 'patrol',
    };
  }
  if (dlcChapter === 'dlc_final_game') {
    return {
      roomId: 'fg_foyer',
      items: [
        { id: 'tactical_flashlight', quantity: 1 },
        { id: 'fg_phone_msg', quantity: 1 },
        ...getInitialItems(diff),
      ],
      flags: [],
      stalkerRoom: 'fg_west_corridor',
      stalkerMode: 'patrol',
    };
  }
  if (dlcChapter === 'dlc_white_labyrinth') {
    return {
      roomId: 'wl_main_foyer',
      items: [
        { id: 'tactical_flashlight', quantity: 1 },
        { id: 'wl_milita_diary', quantity: 1 },
        { id: 'wl_white_day_gift', quantity: 1 },
        ...getInitialItems(diff),
      ],
      flags: [],
      stalkerRoom: 'wl_sculpture_studio',
      stalkerMode: 'patrol',
    };
  }
  return {
    roomId: 'atrium',
    items: getInitialItems(diff),
    flags: [],
    stalkerRoom: 'basement',
    stalkerMode: 'patrol',
  };
}

interface DualScreenRoomMapProps {
  simRef: React.MutableRefObject<{
    roomId: RoomId;
    playerX: number;
    playerY: number;
    playerAngle: number;
    stalkerRoom: RoomId;
    stalkerX: number;
    stalkerY: number;
    stalkerChasing: boolean;
  }>;
  roomId: RoomId;
  hasRadar: boolean;
  invisible: boolean;
  label: string;
}

const DualScreenRoomMap: React.FC<DualScreenRoomMapProps> = ({
  simRef,
  roomId,
  hasRadar,
  invisible,
  label,
}) => {
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let lastDraw = 0;
    const draw = (now: number) => {
      if (now - lastDraw >= 80) {
        lastDraw = now;
        const c = mapCanvasRef.current;
        const sim = simRef.current;
        const room = ROOMS[sim.roomId];
        if (c && room) {
          const ctx = c.getContext('2d');
          if (ctx) {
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

            // Floor, mixed floorZones & cutaway voids
            ctx.fillStyle = '#15121d';
            ctx.fillRect(ox, oy, mapW * scale, mapH * scale);
            if (room.floorZones) {
              for (const z of room.floorZones) {
                const zx = ox + z.x * TILE_SIZE * scale;
                const zy = oy + z.y * TILE_SIZE * scale;
                const zw = z.w * TILE_SIZE * scale;
                const zh = z.h * TILE_SIZE * scale;
                ctx.fillStyle =
                  z.style === 'checker'
                    ? '#252230'
                    : z.style === 'wood'
                      ? '#2b1d17'
                      : z.style === 'carpet_dots'
                        ? '#1d2228'
                        : z.style === 'marble'
                          ? '#1e1b29'
                          : z.style === 'tile'
                            ? '#1a202c'
                            : '#191722';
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

            // Solid props & hiding spots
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

            // Doors
            for (const door of room.doors) {
              const dx = ox + door.x * TILE_SIZE * scale;
              const dy = oy + door.y * TILE_SIZE * scale;
              const dw = Math.max(4, door.w * TILE_SIZE * scale);
              const dh = Math.max(4, door.h * TILE_SIZE * scale);
              ctx.fillStyle = door.lockedBy ? '#ef4444' : '#f59e0b';
              ctx.fillRect(dx, dy, dw, dh);
            }

            // Stalker indicator (same room or radar active)
            if (!invisible && (sim.stalkerRoom === sim.roomId || hasRadar)) {
              if (sim.stalkerRoom === sim.roomId) {
                const sx = ox + sim.stalkerX * scale;
                const sy = oy + sim.stalkerY * scale;
                const pulse = 3.2 + Math.sin(now / 140) * 1.1;
                ctx.fillStyle = '#ef4444';
                ctx.beginPath();
                ctx.arc(sx, sy, pulse, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            // Player directional chevron
            const plx = ox + sim.playerX * scale;
            const ply = oy + sim.playerY * scale;
            ctx.save();
            ctx.translate(plx, ply);
            ctx.rotate(sim.playerAngle);
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(5.5, 0);
            ctx.lineTo(-4, -3.5);
            ctx.lineTo(-2.5, 0);
            ctx.lineTo(-4, 3.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [hasRadar, invisible, roomId, simRef]);

  return (
    <div className="relative w-full h-full bg-[#09080f] border border-[#2d2534] overflow-hidden flex flex-col">
      <div className="px-2 py-0.5 text-[10px] font-mono-tabular uppercase tracking-wider text-indigo-300 bg-[#120f1a] border-b border-[#251f2d] flex items-center justify-between gap-1 shrink-0">
        <span className="truncate">{label}</span>
        <span className="text-amber-300/90 shrink-0">{ROOMS[roomId]?.doors.length ?? 0}</span>
      </div>
      <canvas ref={mapCanvasRef} width={220} height={120} className="w-full flex-1 min-h-0 block" />
    </div>
  );
};

export const GameViewport: React.FC<GameViewportProps> = ({
  profile,
  settings,
  t,
  isPaused,
  inventoryOpen,
  dlcChapter = null,
  extraChapter = null,
  initialSave = null,
  smartphoneUnlocked = false,
  saveGetterRef,
  onSetInventoryOpen,
  onPause,
  onEnding,
  onDlcComplete,
  onExtraComplete,
  onGameOver,
  onReturnToStart,
  onReturnToMenu,
  onRecordProgress,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageOuterRef = useRef<HTMLDivElement | null>(null);
  const stageBox16x9 = useAspectFitBox(stageOuterRef, 16 / 9, 0);
  const ct = CHEAT_TRANSLATIONS[settings.language];
  const dlcSetup = useRef(getDlcInitialSetup(dlcChapter, extraChapter, settings.difficulty)).current;
  const savedInit = useRef(
    initialSave && ROOMS[initialSave.roomId] ? initialSave : null
  ).current;
  const initRoomId = savedInit ? savedInit.roomId : dlcSetup.roomId;
  const initStalkerRoom =
    savedInit && ROOMS[savedInit.stalkerRoom] ? savedInit.stalkerRoom : dlcSetup.stalkerRoom;
  const baseInitItems = savedInit
    ? (Array.isArray(savedInit.inventory) ? savedInit.inventory : [])
        .filter(
          (i): i is InventoryItem =>
            Boolean(i) &&
            typeof i === 'object' &&
            typeof i.id === 'string' &&
            typeof i.quantity === 'number' &&
            Number.isFinite(i.quantity)
        )
        .map((i) => ({ ...i }))
    : dlcSetup.items;
  const shouldGrantUnlockedSmartphone =
    Boolean(smartphoneUnlocked) &&
    (settings.difficulty !== 'nightmare' || (!dlcChapter && !extraChapter)) &&
    !baseInitItems.some((i) => i.id === 'cheat_smartphone' && i.quantity > 0);
  const initItems: InventoryItem[] = shouldGrantUnlockedSmartphone
    ? [...baseInitItems, { id: 'cheat_smartphone', quantity: 1 }]
    : baseInitItems;
  const initSealsCount =
    dlcChapter === 'dlc_white_labyrinth'
      ? getWlTalismansCount(initItems)
      : dlcChapter === 'dlc_final_game'
        ? getFgSavedCount(new Set(savedInit?.unlockedFlags ?? []))
        : dlcChapter === 'dlc_red_curse'
          ? savedInit?.rcPlacedParts?.length ?? 0
          : dlcChapter === 'dlc_lake_street'
            ? savedInit?.unlockedFlags.includes('ls_curse_broken')
              ? 3
              : (initItems.some((i) => i.id === 'ls_consecrated_salt' && i.quantity > 0) ? 1 : 0) +
                (initItems.some((i) => i.id === 'ls_silver_shard' && i.quantity > 0) ? 1 : 0) +
                (initItems.some((i) => i.id === 'ls_black_candle' && i.quantity > 0) ? 1 : 0)
            : (initItems.some((i) => i.id === 'bronze_seal' && i.quantity > 0) ? 1 : 0) +
              (initItems.some((i) => i.id === 'silver_seal' && i.quantity > 0) ? 1 : 0) +
              (initItems.some((i) => i.id === 'gold_seal' && i.quantity > 0) ? 1 : 0);
  const { layout, isLandscapePhone } = useViewportLayout();
  const ds = useDualScreen();

  const [dialogueQueue, setDialogueQueue] = useState<DialogueLine[]>(() => {
    if (savedInit) {
      return Array.isArray(savedInit.dialogueQueue)
        ? savedInit.dialogueQueue.filter(
            (d): d is DialogueLine =>
              Boolean(d) && typeof d === 'object' && typeof d.text === 'string' && typeof d.speaker === 'string'
          )
        : [];
    }
    if (extraChapter === 'extra_the_move') {
      return [
        { speaker: 'narrator', text: t.story.es5_intro_1, emotion: 'scared' },
        { speaker: 'player', text: t.story.es5_intro_2, emotion: 'scared' },
        { speaker: 'narrator', text: t.story.es5_intro_3, emotion: 'determined' },
      ];
    }
    if (extraChapter === 'extra_year_1984') {
      return [
        { speaker: 'narrator', text: t.story.es4_intro_1, emotion: 'scared' },
        { speaker: 'mateus_1984', text: t.story.es4_intro_2, emotion: 'determined' },
        { speaker: 'narrator', text: t.story.es4_intro_3, emotion: 'scared' },
      ];
    }
    if (extraChapter === 'extra_missing_1985') {
      return [
        { speaker: 'narrator', text: t.story.es2_intro_1, emotion: 'scared' },
        { speaker: 'sebastian', text: t.story.es2_intro_2, emotion: 'determined' },
        { speaker: 'narrator', text: t.story.es2_intro_3, emotion: 'scared' },
      ];
    }
    if (extraChapter) {
      return [
        { speaker: 'yumo', text: t.story.es_intro_1, emotion: 'scared' },
        { speaker: 'player', text: t.story.es_intro_2, emotion: 'scared' },
        { speaker: 'yumo', text: t.story.es_intro_3, emotion: 'determined' },
      ];
    }
    if (dlcChapter === 'dlc_final_game') {
      return [
        { speaker: 'narrator', text: t.story.fg_intro_1, emotion: 'scared' },
        { speaker: 'narrator', text: t.story.fg_intro_2, emotion: 'scared' },
        { speaker: 'fg_puppet', text: t.story.fg_intro_3.replace('{name}', profile.name), emotion: 'menacing' },
        { speaker: 'player', text: t.story.fg_intro_4.replace('{name}', profile.name), emotion: 'determined' },
      ];
    }
    if (dlcChapter === 'dlc_white_labyrinth') {
      return [
        { speaker: 'narrator', text: t.story.wl_intro_1, emotion: 'scared' },
        { speaker: 'wl_milita', text: t.story.wl_intro_2, emotion: 'panicked' },
        { speaker: 'wl_spirit', text: t.story.wl_intro_3, emotion: 'menacing' },
        { speaker: 'player', text: t.story.wl_intro_4, emotion: 'determined' },
      ];
    }
    if (dlcChapter) {
      const ch = DLC_TRANSLATIONS[settings.language].chapters[dlcChapter];
      return ch.introLines.map((lineText, idx) => ({
        speaker: idx === 0 ? 'narrator' : 'player',
        text: lineText,
        emotion: idx === 0 ? 'scared' : 'determined',
      }));
    }
    return [
      { speaker: 'narrator', text: t.story.intro_1, emotion: 'scared' },
      { speaker: 'player', text: t.story.intro_2, emotion: 'determined' },
      { speaker: 'narrator', text: t.story.intro_3, emotion: 'scared' },
    ];
  });
  const [smartphoneOpen, setSmartphoneOpen] = useState(false);
  const [firstPerson3D, setFirstPerson3D] = useState(false);
  const [redDiaryOpen, setRedDiaryOpen] = useState(false);
  const [redLoopFlash, setRedLoopFlash] = useState(false);
  const [rcDeathCount, setRcDeathCount] = useState<number>(savedInit?.rcDeathCount ?? 0);
  const [rcDiaryEntries, setRcDiaryEntries] = useState<RedDiaryEntry[]>(() =>
    Array.isArray(savedInit?.rcDiaryEntries) ? savedInit.rcDiaryEntries : []
  );
  const [rcPlacedParts, setRcPlacedParts] = useState<ItemId[]>(() =>
    Array.isArray(savedInit?.rcPlacedParts) ? savedInit.rcPlacedParts : []
  );
  const [fountainCodeOpen, setFountainCodeOpen] = useState(false);
  const [lsCodeModalOpen, setLsCodeModalOpen] = useState(false);
  const [esCodeModalOpen, setEsCodeModalOpen] = useState(false);
  const [es4CodeModalOpen, setEs4CodeModalOpen] = useState(false);
  const [lockerCodeModal, setLockerCodeModal] = useState<{ id: string; code: string; hint: string } | null>(null);
  const [es5RpgBattleOpen, setEs5RpgBattleOpen] = useState(false);
  const [sawPuzzleTrial, setSawPuzzleTrial] = useState<SawTrialId | null>(null);
  const [sawFighterOpen, setSawFighterOpen] = useState(false);
  const [whiteDayPuzzleTrial, setWhiteDayPuzzleTrial] = useState<WhiteDayTrialId | null>(null);
  const [jumpscareActive, setJumpscareActive] = useState(false);
  const [es2BlackoutDeath, setEs2BlackoutDeath] = useState(false);
  const es2DeathTimerRef = useRef<number | null>(null);
  const [mirrorFlash, setMirrorFlash] = useState(false);
  const [pastActProgress, setPastActProgress] = useState(savedInit?.pastActProgress ?? 0);
  const [lsPastProgress, setLsPastProgress] = useState(savedInit?.lsPastProgress ?? 0);
  const [trapQte, setTrapQte] = useState<{ active: boolean; progress: number; timeLeft: number }>({
    active: false,
    progress: 0,
    timeLeft: 0,
  });
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const statusNoticeTimerRef = useRef<number | null>(null);
  const [activeCheats, setActiveCheats] = useState<Set<CheatId>>(
    () => new Set(savedInit?.activeCheats ?? [])
  );
  const [inventory, setInventory] = useState<InventoryItem[]>(() => initItems);
  const initHp =
    savedInit && typeof savedInit.hp === 'number' && Number.isFinite(savedInit.hp)
      ? Math.max(1, Math.min(100, savedInit.hp))
      : 100;
  const initSanity =
    savedInit && typeof savedInit.sanity === 'number' && Number.isFinite(savedInit.sanity)
      ? Math.max(0, Math.min(100, savedInit.sanity))
      : 100;
  const initPlayerX =
    savedInit && typeof savedInit.playerX === 'number' && Number.isFinite(savedInit.playerX)
      ? savedInit.playerX
      : ROOMS[initRoomId].spawnX * TILE_SIZE + TILE_SIZE / 2;
  const initPlayerY =
    savedInit && typeof savedInit.playerY === 'number' && Number.isFinite(savedInit.playerY)
      ? savedInit.playerY
      : ROOMS[initRoomId].spawnY * TILE_SIZE + TILE_SIZE / 2;
  const initPlayerAngle =
    savedInit && typeof savedInit.playerAngle === 'number' && Number.isFinite(savedInit.playerAngle)
      ? savedInit.playerAngle
      : -Math.PI / 2;
  const initElapsed =
    savedInit &&
    typeof savedInit.elapsedSeconds === 'number' &&
    Number.isFinite(savedInit.elapsedSeconds)
      ? Math.max(0, savedInit.elapsedSeconds)
      : 0;
  const initStalkerX =
    savedInit &&
    ROOMS[savedInit.stalkerRoom] &&
    typeof savedInit.stalkerX === 'number' &&
    Number.isFinite(savedInit.stalkerX)
      ? savedInit.stalkerX
      : extraChapter === 'extra_the_move'
        ? 14 * TILE_SIZE
        : ROOMS[initStalkerRoom].spawnX * TILE_SIZE + TILE_SIZE / 2;
  const initStalkerY =
    savedInit &&
    ROOMS[savedInit.stalkerRoom] &&
    typeof savedInit.stalkerY === 'number' &&
    Number.isFinite(savedInit.stalkerY)
      ? savedInit.stalkerY
      : extraChapter === 'extra_the_move'
        ? 6 * TILE_SIZE
        : ROOMS[initStalkerRoom].spawnY * TILE_SIZE + TILE_SIZE / 2;

  const initBackpackTier =
    savedInit && typeof savedInit.backpackTier === 'number' && Number.isFinite(savedInit.backpackTier)
      ? Math.max(0, Math.min(2, savedInit.backpackTier))
      : initItems.some((i) => i.id === 'backpack_tier_2' && i.quantity > 0)
        ? 2
        : initItems.some((i) => i.id === 'backpack_tier_1' && i.quantity > 0)
          ? 1
          : 0;

  const [hud, setHud] = useState<HudSnapshot>({
    hp: Math.round(initHp),
    maxHp: 100,
    sanity: Math.round(initSanity),
    maxSanity: 100,
    roomId: initRoomId,
    sealsCount: initSealsCount,
    secretsFound: savedInit?.secretsFound.length ?? 0,
    stalkerDistance: 999,
    stalkerRoom: initStalkerRoom,
    isChased: Boolean(savedInit?.stalkerChasing),
    isHiding: Boolean(savedInit?.isHiding),
    nearbyPrompt: null,
    elapsedSeconds: initElapsed,
    gamepadConnected: false,
    hasSmartphone: initItems.some((i) => i.id === 'cheat_smartphone' && i.quantity > 0),
    activeCheatCount: savedInit?.activeCheats?.length ?? 0,
    isIllusion: false,
    hasInfinitePistol: initItems.some((i) => i.id === 'ls_infinite_pistol' && i.quantity > 0),
    pistolCooldown: 0,
    stalkerStunTimer: savedInit?.stalkerStunTimer ?? 0,
    rcDeathsCount: savedInit?.rcDeathCount ?? 0,
    fgSavedCount: dlcChapter === 'dlc_final_game' ? initSealsCount : 0,
    backpackUsed: getBackpackUsed(initItems),
    backpackMax: getBackpackLimits(initBackpackTier).maxSlots,
    backpackTier: initBackpackTier,
  });

  const simRef = useRef({
    roomId: initRoomId,
    playerX: initPlayerX,
    playerY: initPlayerY,
    playerAngle: initPlayerAngle,
    playerMoving: false,
    camX: 0,
    camY: 0,
    camRoomId: null as RoomId | null,
    hp: initHp,
    sanity: initSanity,
    isHiding: Boolean(savedInit?.isHiding),
    stalkerSawHiding: false,
    invulnTimer: savedInit ? 1.0 : 0,
    hitstopTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    amuletUsed: Boolean(savedInit?.amuletUsed),
    warnedLowSanity: Boolean(savedInit?.warnedLowSanity),
    illusionTimer: 0,
    illusionCooldown: 14,
    illusionWarned: false,
    illusionBehindMode: false,
    illusionStalkerX: 0,
    illusionStalkerY: 0,
    elapsedSeconds: initElapsed,
    timeSec: 0,
    nextThunderSec: 20,
    ambientHorrorTimer: 18,
    rainbowBookSpawned: savedInit
      ? Boolean(savedInit.rainbowBookSpawned)
      : Math.random() < RAINBOW_BOOK_PROBABILITY,
    libraryExitCount:
      savedInit && typeof savedInit.libraryExitCount === 'number' && Number.isFinite(savedInit.libraryExitCount)
        ? savedInit.libraryExitCount
        : 0,
    // Stalker state (starts far away in basement with an initial grace window)
    stalkerRoom: initStalkerRoom,
    stalkerX: initStalkerX,
    stalkerY: initStalkerY,
    stalkerChasing: Boolean(savedInit?.stalkerChasing),
    stalkerMode:
      savedInit &&
      (savedInit.stalkerMode === 'patrol' ||
        savedInit.stalkerMode === 'chase' ||
        savedInit.stalkerMode === 'investigate' ||
        savedInit.stalkerMode === 'search_locker')
        ? savedInit.stalkerMode
        : dlcSetup.stalkerMode,
    stalkerDistance: 999,
    stalkerFollowRoom: null as RoomId | null,
    stalkerFollowTimer: 0,
    stalkerFollowSpawnX: 11 * TILE_SIZE,
    stalkerFollowSpawnY: 8 * TILE_SIZE,
    stalkerPatrolTimer:
      savedInit && Number.isFinite(savedInit.stalkerPatrolTimer)
        ? savedInit.stalkerPatrolTimer
        : dlcChapter || extraChapter
          ? 10
          : 26,
    stalkerTargetX: 11 * TILE_SIZE,
    stalkerTargetY: 10 * TILE_SIZE,
    stalkerLastKnownRoom:
      savedInit && savedInit.stalkerLastKnownRoom && ROOMS[savedInit.stalkerLastKnownRoom]
        ? savedInit.stalkerLastKnownRoom
        : dlcChapter || extraChapter
          ? initRoomId
          : (null as RoomId | null),
    stalkerLastKnownX:
      savedInit && Number.isFinite(savedInit.stalkerLastKnownX)
        ? savedInit.stalkerLastKnownX
        : ROOMS[initRoomId].spawnX * TILE_SIZE,
    stalkerLastKnownY:
      savedInit && Number.isFinite(savedInit.stalkerLastKnownY)
        ? savedInit.stalkerLastKnownY
        : ROOMS[initRoomId].spawnY * TILE_SIZE,
    stalkerSuspicion:
      savedInit && Number.isFinite(savedInit.stalkerSuspicion) ? savedInit.stalkerSuspicion : 0,
    stalkerChaseTime: 0,
    stalkerPursuitHops: 0,
    stalkerSearchTimer: 0,
    stalkerInspectingLockerId: null as string | null,
    stalkerInspectPauseTimer: 0,
    stalkerCheckedLockers: new Set<string>(),
    stalkerPlayerVx: 0,
    stalkerPlayerVy: 0,
    stalkerStunTimer: savedInit?.stalkerStunTimer ?? 0,
    lockerHideTimer: 0,
    blondeAmbushCooldown: savedInit?.blondeAmbushCooldown ?? 14,
    esRandomJumpscareTimer: 16 + Math.random() * 10,
    pistolCooldown: 0,
    pistolBeam: null as { x1: number; y1: number; x2: number; y2: number; timer: number } | null,
    nightmareTraps: savedInit && Array.isArray(savedInit.nightmareTraps)
      ? savedInit.nightmareTraps.map((nt) => ({ ...nt }))
      : ([] as Array<{ id: string; roomId: RoomId; x: number; y: number; active: boolean }>),
    trapSpawnTimer: savedInit?.trapSpawnTimer ?? 10,
    trappedBySnare: false,
    trapEscapeProgress: 0,
    trapTimeRemaining: 0,
    trapImmunityTimer: savedInit ? 2.0 : 0,
    lsNightmareToiletPos: savedInit?.lsNightmareToiletPos
      ? { ...savedInit.lsNightmareToiletPos }
      : LS_TOILET_CANDIDATES[Math.floor(Math.random() * LS_TOILET_CANDIDATES.length)],
    lucyX: savedInit?.lucyX ?? 5 * TILE_SIZE,
    lucyY: savedInit?.lucyY ?? 7 * TILE_SIZE,
    // DLC 2: Red Curse loop memory
    rcDeathCount: savedInit?.rcDeathCount ?? 0,
    rcDiaryEntries: (Array.isArray(savedInit?.rcDiaryEntries) ? savedInit.rcDiaryEntries : []) as RedDiaryEntry[],
    rcPlacedParts: new Set<ItemId>(Array.isArray(savedInit?.rcPlacedParts) ? savedInit.rcPlacedParts : []),
    // Progression
    collectedIds: new Set<string>(Array.isArray(savedInit?.collectedIds) ? savedInit.collectedIds : []),
    triggeredJumpscares: new Set<string>(Array.isArray(savedInit?.triggeredJumpscares) ? savedInit.triggeredJumpscares : []),
    jumpscareTimer: 0,
    unlockedFlags: new Set<string>(
      savedInit && Array.isArray(savedInit.unlockedFlags) ? savedInit.unlockedFlags : dlcSetup.flags
    ),
    secretsFound: new Set<string>(Array.isArray(savedInit?.secretsFound) ? savedInit.secretsFound : []),
    // Inputs
    keys: new Set<string>(),
    keyCodes: new Set<string>(),
    touchMove: { x: 0, y: 0 },
    touchSprint: false,
    mouseAimActive: false,
    mouseScreenX: 0,
    mouseScreenY: 0,
    prevGpButtons: new Set<number>(),
    backpackTier: initBackpackTier,
    speedBoostTimer:
      savedInit && typeof savedInit.speedBoostTimer === 'number' && Number.isFinite(savedInit.speedBoostTimer)
        ? Math.max(0, savedInit.speedBoostTimer)
        : 0,
    ended: false,
  });

  const isRoomSafe = useCallback((roomId: RoomId) => {
    const r = ROOMS[roomId];
    if (!r.isSafeRoom) return false;
    if (r.id.startsWith('f3_') && simRef.current.unlockedFlags.has('yumo_died')) {
      return false;
    }
    if (
      r.id === 'es_f3_lounge' &&
      simRef.current.unlockedFlags.has('es_book_taken') &&
      !simRef.current.unlockedFlags.has('es_ending_sequence')
    ) {
      return false;
    }
    if (r.id === 'es4_atrium' && simRef.current.unlockedFlags.has('es4_watcher_awakened')) {
      return false;
    }
    return true;
  }, []);

  const inventoryRef = useRef(inventory);
  inventoryRef.current = inventory;

  const activeCheatsRef = useRef(activeCheats);
  activeCheatsRef.current = activeCheats;

  const dialogueOpenRef = useRef(false);
  dialogueOpenRef.current = dialogueQueue.length > 0;

  const modalOpenRef = useRef(false);
  modalOpenRef.current =
    inventoryOpen ||
    smartphoneOpen ||
    redDiaryOpen ||
    fountainCodeOpen ||
    lsCodeModalOpen ||
    esCodeModalOpen ||
    es4CodeModalOpen ||
    lockerCodeModal !== null ||
    es5RpgBattleOpen ||
    sawPuzzleTrial !== null ||
    sawFighterOpen ||
    whiteDayPuzzleTrial !== null;

  const smartphoneOpenRef = useRef(false);
  smartphoneOpenRef.current = smartphoneOpen;

  const redDiaryOpenRef = useRef(false);
  redDiaryOpenRef.current = redDiaryOpen;

  const otherSubModalOpenRef = useRef(false);
  otherSubModalOpenRef.current =
    fountainCodeOpen ||
    lsCodeModalOpen ||
    esCodeModalOpen ||
    es4CodeModalOpen ||
    lockerCodeModal !== null ||
    es5RpgBattleOpen ||
    sawPuzzleTrial !== null ||
    sawFighterOpen ||
    whiteDayPuzzleTrial !== null;

  const pausedRef = useRef(false);
  pausedRef.current = isPaused;

  const tRef = useRef(t);
  tRef.current = t;

  const ctRef = useRef(ct);
  ctRef.current = ct;

  const onRecordProgressRef = useRef(onRecordProgress);
  onRecordProgressRef.current = onRecordProgress;
  const onDlcCompleteRef = useRef(onDlcComplete);
  onDlcCompleteRef.current = onDlcComplete;
  const onExtraCompleteRef = useRef(onExtraComplete);
  onExtraCompleteRef.current = onExtraComplete;
  const onEndingRef = useRef(onEnding);
  onEndingRef.current = onEnding;
  const onReturnToStartRef = useRef(onReturnToStart);
  onReturnToStartRef.current = onReturnToStart;
  const onReturnToMenuRef = useRef(onReturnToMenu);
  onReturnToMenuRef.current = onReturnToMenu;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const pastActProgressRef = useRef(pastActProgress);
  pastActProgressRef.current = pastActProgress;
  const lsPastProgressRef = useRef(lsPastProgress);
  lsPastProgressRef.current = lsPastProgress;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const difficultyRef = useRef(settings.difficulty);
  difficultyRef.current = settings.difficulty;
  const dlcChapterRef = useRef(dlcChapter);
  dlcChapterRef.current = dlcChapter;
  const extraChapterRef = useRef(extraChapter);
  extraChapterRef.current = extraChapter;
  const inputBindingsRef = useRef(normalizeInputBindings(settings.inputBindings));
  inputBindingsRef.current = normalizeInputBindings(settings.inputBindings);

  const dialogueQueueRef = useRef<DialogueLine[]>(dialogueQueue);
  dialogueQueueRef.current = dialogueQueue;

  useEffect(() => {
    if (!saveGetterRef) return;
    saveGetterRef.current = (): GameSaveSlot | null => {
      const sim = simRef.current;
      if (sim.ended) {
        return null;
      }
      const chapter = dlcChapterRef.current ?? null;
      const extra = extraChapterRef.current ?? null;
      return {
        version: 1,
        slotKey: extra ?? chapter ?? 'main',
        dlcChapter: chapter,
        extraChapter: extra,
        savedAt: new Date().toISOString(),
        difficulty: difficultyRef.current,
        profile: { ...profileRef.current },
        roomId: sim.roomId,
        playerX: sim.playerX,
        playerY: sim.playerY,
        playerAngle: sim.playerAngle,
        hp: sim.hp,
        sanity: sim.sanity,
        isHiding: sim.isHiding,
        amuletUsed: sim.amuletUsed,
        warnedLowSanity: sim.warnedLowSanity,
        rainbowBookSpawned: sim.rainbowBookSpawned,
        libraryExitCount: sim.libraryExitCount,
        elapsedSeconds: sim.elapsedSeconds,
        inventory: inventoryRef.current.map((item) => ({ ...item })),
        collectedIds: Array.from(sim.collectedIds),
        triggeredJumpscares: Array.from(sim.triggeredJumpscares),
        unlockedFlags: Array.from(sim.unlockedFlags),
        secretsFound: Array.from(sim.secretsFound),
        pastActProgress: pastActProgressRef.current,
        lsPastProgress: lsPastProgressRef.current,
        activeCheats: Array.from(activeCheatsRef.current),
        stalkerRoom: sim.stalkerRoom,
        stalkerX: sim.stalkerX,
        stalkerY: sim.stalkerY,
        stalkerMode: sim.stalkerMode,
        stalkerChasing: sim.stalkerChasing,
        stalkerSuspicion: sim.stalkerSuspicion,
        stalkerStunTimer: sim.stalkerStunTimer,
        stalkerLastKnownRoom: sim.stalkerLastKnownRoom,
        stalkerLastKnownX: sim.stalkerLastKnownX,
        stalkerLastKnownY: sim.stalkerLastKnownY,
        stalkerPatrolTimer: sim.stalkerPatrolTimer,
        blondeAmbushCooldown: sim.blondeAmbushCooldown,
        nightmareTraps: sim.nightmareTraps.map((nt) => ({ ...nt })),
        trapSpawnTimer: sim.trapSpawnTimer,
        lsNightmareToiletPos: { ...sim.lsNightmareToiletPos },
        lucyX: sim.lucyX,
        lucyY: sim.lucyY,
        rcDeathCount: sim.rcDeathCount,
        rcDiaryEntries: sim.rcDiaryEntries.map((e) => ({ ...e })),
        rcPlacedParts: Array.from(sim.rcPlacedParts),
        backpackTier: sim.backpackTier,
        speedBoostTimer: sim.speedBoostTimer,
        dialogueQueue: dialogueQueueRef.current.map((d) => ({ ...d })),
      };
    };
    return () => {
      saveGetterRef.current = null;
    };
  }, [saveGetterRef]);

  useEffect(() => {
    const sim = simRef.current;
    if (dialogueQueue.length === 1 && sim.unlockedFlags.has('ls_dlc1_ending_pending')) {
      sim.unlockedFlags.add('ls_lucy_vanished');
    }
    if (dialogueQueue.length === 2 && sim.unlockedFlags.has('es_ending_pending')) {
      soundEngine.playBellToll();
    }
    if (dialogueQueue.length === 0) {
      if (sim.unlockedFlags.has('yumo_dying_pending')) {
        sim.unlockedFlags.delete('yumo_dying_pending');
        sim.unlockedFlags.add('yumo_died');
        sim.stalkerRoom = 'f3_lounge';
        sim.stalkerX = 4 * TILE_SIZE;
        sim.stalkerY = 8 * TILE_SIZE;
        sim.stalkerChasing = true;
        sim.shakeTimer = 0.7;
        sim.shakeIntensity = 10;
        soundEngine.playChaseSting();
      }
      if (sim.unlockedFlags.has('ls_dlc1_ending_pending')) {
        sim.unlockedFlags.delete('ls_dlc1_ending_pending');
        sim.ended = true;
        soundEngine.playStartBell();
        if (onDlcCompleteRef.current) {
          onDlcCompleteRef.current('dlc_lake_street', Math.floor(sim.elapsedSeconds));
        } else {
          onEndingRef.current('secret', Math.floor(sim.elapsedSeconds));
        }
      }
      if (sim.unlockedFlags.has('rc_dlc2_ending_pending')) {
        sim.unlockedFlags.delete('rc_dlc2_ending_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playCertificateFanfare();
        if (onDlcCompleteRef.current) {
          onDlcCompleteRef.current('dlc_red_curse', Math.floor(sim.elapsedSeconds), {
            deaths: sim.rcDeathCount,
            diaryEntries: sim.rcDiaryEntries.map((e) => ({ ...e })),
            placedPartsCount: sim.rcPlacedParts.size,
          });
        }
      }
      if (sim.unlockedFlags.has('fg_fighter_pending')) {
        sim.unlockedFlags.delete('fg_fighter_pending');
        setSawFighterOpen(true);
        return;
      }
      if (sim.unlockedFlags.has('fg_dlc3_ending_pending')) {
        sim.unlockedFlags.delete('fg_dlc3_ending_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        const arrested = sim.unlockedFlags.has('fg_ending_arrested');
        if (arrested) {
          soundEngine.playCertificateFanfare();
        } else {
          soundEngine.playBellToll();
        }
        const fgSecrets = ['fg_secret_1', 'fg_secret_2', 'fg_secret_3'].filter((s) =>
          sim.secretsFound.has(s)
        ).length;
        if (onDlcCompleteRef.current) {
          onDlcCompleteRef.current('dlc_final_game', Math.floor(sim.elapsedSeconds), undefined, {
            mode: arrested ? 'stayed_fought_arrested' : 'escaped_uncaught',
            savedCount: getFgSavedCount(sim.unlockedFlags),
            secretsFound: fgSecrets,
            killerNameRevealed: sim.unlockedFlags.has('fg_killer_unmasked'),
          });
        }
        return;
      }
      if (sim.unlockedFlags.has('wl_dlc4_ending_pending')) {
        sim.unlockedFlags.delete('wl_dlc4_ending_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playCertificateFanfare();
        const dawnMode = sim.unlockedFlags.has('wl_ending_dawn');
        const wlSecrets = ['wl_secret_1', 'wl_secret_2', 'wl_secret_3'].filter((s) =>
          sim.secretsFound.has(s)
        ).length;
        const currentItems = inventoryRef.current;
        if (onDlcCompleteRef.current) {
          onDlcCompleteRef.current(
            'dlc_white_labyrinth',
            Math.floor(sim.elapsedSeconds),
            undefined,
            undefined,
            {
              mode: dawnMode ? 'dawn_together' : 'masterpiece_sealed',
              talismansCount: getWlTalismansCount(currentItems),
              diaryPagesCount: getWlDiaryPagesCount(currentItems),
              secretsFound: wlSecrets,
              giftDelivered:
                dawnMode && currentItems.some((i) => i.id === 'wl_white_day_gift' && i.quantity > 0),
            }
          );
        }
        return;
      }
      if (sim.unlockedFlags.has('es_ending_pending')) {
        sim.unlockedFlags.delete('es_ending_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playBellToll();
        if (onExtraCompleteRef.current && extraChapterRef.current) {
          onExtraCompleteRef.current(
            extraChapterRef.current,
            Math.floor(sim.elapsedSeconds),
            sim.secretsFound.size
          );
        }
      }
      if (sim.unlockedFlags.has('es_soul_devoured_pending')) {
        sim.unlockedFlags.delete('es_soul_devoured_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        onGameOverRef.current();
        return;
      }
      if (sim.unlockedFlags.has('es2_janitor_death_pending')) {
        sim.unlockedFlags.delete('es2_janitor_death_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playPainScream();
        setEs2BlackoutDeath(true);
        if (es2DeathTimerRef.current !== null) {
          window.clearTimeout(es2DeathTimerRef.current);
        }
        es2DeathTimerRef.current = window.setTimeout(() => {
          es2DeathTimerRef.current = null;
          if (onReturnToMenuRef.current) {
            onReturnToMenuRef.current();
          } else {
            onReturnToStartRef.current?.();
          }
        }, 3000);
        return;
      }
      if (sim.unlockedFlags.has('es2_window_ending_pending')) {
        sim.unlockedFlags.delete('es2_window_ending_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playStartBell();
        if (onExtraCompleteRef.current) {
          onExtraCompleteRef.current(
            'extra_missing_1985',
            Math.floor(sim.elapsedSeconds),
            sim.secretsFound.size
          );
        }
      }
      if (sim.unlockedFlags.has('es4_death_ending_pending')) {
        sim.unlockedFlags.delete('es4_death_ending_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playPainScream();
        setEs2BlackoutDeath(true);
        if (es2DeathTimerRef.current !== null) {
          window.clearTimeout(es2DeathTimerRef.current);
        }
        es2DeathTimerRef.current = window.setTimeout(() => {
          es2DeathTimerRef.current = null;
          if (onExtraCompleteRef.current) {
            onExtraCompleteRef.current(
              'extra_year_1984',
              Math.floor(sim.elapsedSeconds),
              sim.secretsFound.size
            );
          }
        }, 2600);
        return;
      }
      if (sim.unlockedFlags.has('es5_duel_modal_pending')) {
        sim.unlockedFlags.delete('es5_duel_modal_pending');
        setEs5RpgBattleOpen(true);
        return;
      }
      if (sim.unlockedFlags.has('es5_teleport_home_pending')) {
        sim.unlockedFlags.delete('es5_teleport_home_pending');
        soundEngine.stopAmbientDrone();
        soundEngine.playMirrorTransport();
        setMirrorFlash(true);
        window.setTimeout(() => setMirrorFlash(false), 450);
        sim.roomId = 'es5_home_upstairs';
        sim.playerX = ROOMS.es5_home_upstairs.spawnX * TILE_SIZE + TILE_SIZE / 2;
        sim.playerY = ROOMS.es5_home_upstairs.spawnY * TILE_SIZE + TILE_SIZE / 2;
        sim.playerAngle = Math.PI / 2;
        sim.isHiding = false;
        sim.sanity = 100;
        sim.stalkerChasing = false;
        sim.stalkerMode = 'patrol';
        pushDialogue([
          { speaker: 'narrator', text: tRef.current.story.es5_teleport_home_1, emotion: 'relieved' },
          { speaker: 'mother', text: tRef.current.story.es5_mother_call, emotion: 'relieved' },
        ]);
        return;
      }
      if (sim.unlockedFlags.has('es5_car_ending_pending')) {
        sim.unlockedFlags.delete('es5_car_ending_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playStartBell();
        if (onExtraCompleteRef.current) {
          onExtraCompleteRef.current(
            'extra_the_move',
            Math.floor(sim.elapsedSeconds),
            sim.secretsFound.size
          );
        }
        return;
      }
      if (sim.unlockedFlags.has('easy_f2_return_pending')) {
        sim.unlockedFlags.delete('easy_f2_return_pending');
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playBellToll();
        onReturnToStartRef.current?.();
      }
    }
  }, [dialogueQueue.length]);

  useEffect(() => {
    return () => {
      if (es2DeathTimerRef.current !== null) {
        window.clearTimeout(es2DeathTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const hasBronze = inventory.some((i) => i.id === 'bronze_seal' && i.quantity > 0);
    const hasSilver = inventory.some((i) => i.id === 'silver_seal' && i.quantity > 0);
    const hasGold = inventory.some((i) => i.id === 'gold_seal' && i.quantity > 0);
    if (hasBronze && hasSilver && hasGold) {
      onRecordProgressRef.current?.({ storyMilestones: ['seals_3'] });
    }
  }, [inventory]);

  const hasItem = useCallback((id: ItemId) => {
    return inventoryRef.current.some((i) => i.id === id && i.quantity > 0);
  }, []);

  const addItem = useCallback((id: ItemId, qty = 1, allowDuplicateKey = false) => {
    if (id === 'backpack_tier_1') {
      simRef.current.backpackTier = Math.max(simRef.current.backpackTier, 1);
    } else if (id === 'backpack_tier_2') {
      simRef.current.backpackTier = Math.max(simRef.current.backpackTier, 2);
    }
    setInventory((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      if (idx >= 0) {
        if (!allowDuplicateKey) return prev;
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [...prev, { id, quantity: qty }];
    });
  }, []);

  const firePistolRef = useRef<(ignoreModal?: boolean) => void>(() => {});

  const showStatusNotice = useCallback((msg: string, durationSec = 2.8) => {
    setStatusNotice(msg);
    if (statusNoticeTimerRef.current !== null) {
      window.clearTimeout(statusNoticeTimerRef.current);
    }
    statusNoticeTimerRef.current = window.setTimeout(() => {
      setStatusNotice(null);
      statusNoticeTimerRef.current = null;
    }, durationSec * 1000);
  }, []);

  const discardItem = useCallback((id: ItemId) => {
    if (!SUPPLY_ITEMS.has(id)) return;
    setInventory((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity - 1 } : item))
        .filter((item) => item.quantity > 0)
    );
    soundEngine.playUiClick();
  }, []);

  const consumeItem = useCallback(
    (id: ItemId) => {
      if (id === 'ls_infinite_pistol') {
        onSetInventoryOpen(false);
        firePistolRef.current(true);
        return;
      }
      const sim = simRef.current;
      if (id === 'bandage') {
        sim.hp = Math.min(100, sim.hp + 35);
      } else if (id === 'calming_pill') {
        sim.sanity = Math.min(100, sim.sanity + 45);
      } else if (id === 'medkit') {
        sim.hp = Math.min(100, sim.hp + 70);
        sim.sanity = Math.min(100, sim.sanity + 30);
      } else if (id === 'cafeteria_coffee') {
        sim.sanity = Math.min(100, sim.sanity + 32);
        sim.speedBoostTimer = Math.max(sim.speedBoostTimer, 14);
        showStatusNotice(tRef.current.story.consumed_coffee.replace('{name}', profileRef.current.name), 3.0);
      } else if (id === 'vending_soda') {
        sim.hp = Math.min(100, sim.hp + 22);
        sim.sanity = Math.min(100, sim.sanity + 18);
      } else if (id === 'school_bento') {
        sim.hp = Math.min(100, sim.hp + 50);
        sim.sanity = Math.min(100, sim.sanity + 25);
      } else if (id === 'energy_snack') {
        sim.hp = Math.min(100, sim.hp + 25);
        sim.sanity = Math.min(100, sim.sanity + 15);
      }
      setInventory((prev) =>
        prev
          .map((item) => (item.id === id ? { ...item, quantity: item.quantity - 1 } : item))
          .filter((item) => item.quantity > 0)
      );
    },
    [onSetInventoryOpen, showStatusNotice]
  );

  const pushDialogue = useCallback((lines: DialogueLine[]) => {
    setDialogueQueue((prev) => [...prev, ...lines]);
  }, []);

  const triggerRedCurseDeathLoop = useCallback(
    (cause: 'stalker' | 'sanity' | 'trap') => {
      const sim = simRef.current;
      if (sim.ended || sim.unlockedFlags.has('rc_dlc2_ending_pending')) return;
      const tr = tRef.current;
      const deathRoom = sim.roomId;
      const nextDeathCount = sim.rcDeathCount + 1;
      sim.rcDeathCount = nextDeathCount;
      setRcDeathCount(nextDeathCount);

      const unplacedPartItems = RED_CURSE_BODY_PARTS.filter((partId) => !sim.rcPlacedParts.has(partId));
      for (const [pickupFlag, meta] of Object.entries(RC_PART_PICKUPS)) {
        if (!sim.rcPlacedParts.has(meta.itemId)) {
          sim.collectedIds.delete(pickupFlag);
        }
      }
      setInventory((prev) => prev.filter((item) => !unplacedPartItems.includes(item.id)));

      const missingHints = Object.values(RC_PART_PICKUPS)
        .filter((meta) => !sim.rcPlacedParts.has(meta.itemId))
        .map((meta) => `${tr.items[meta.itemId].name} (${tr.rooms[meta.roomId]})`);
      const hintText =
        missingHints.length > 0
          ? missingHints.slice(0, 3).join(' · ')
          : tr.story.rc_coffin_placed_some.replace('{total}', String(sim.rcPlacedParts.size));

      const causeLabels = DLC_TRANSLATIONS[settings.language].redCurseEnding.causeLabels;
      const newEntry: RedDiaryEntry = {
        loop: nextDeathCount,
        roomId: deathRoom,
        cause: causeLabels[cause],
        placedCount: sim.rcPlacedParts.size,
        hint: hintText,
      };
      sim.rcDiaryEntries = [...sim.rcDiaryEntries, newEntry];
      setRcDiaryEntries([...sim.rcDiaryEntries]);

      sim.roomId = 'rc_chapel';
      sim.playerX = ROOMS.rc_chapel.spawnX * TILE_SIZE + TILE_SIZE / 2;
      sim.playerY = ROOMS.rc_chapel.spawnY * TILE_SIZE + TILE_SIZE / 2;
      sim.playerAngle = -Math.PI / 2;
      sim.playerMoving = false;
      sim.hp = 100;
      sim.sanity = 100;
      sim.isHiding = false;
      sim.lockerHideTimer = 0;
      sim.stalkerSawHiding = false;
      sim.invulnTimer = 2.0;
      sim.hitstopTimer = 0;
      sim.shakeTimer = 0.75;
      sim.shakeIntensity = 12;
      sim.amuletUsed = false;
      sim.warnedLowSanity = false;
      sim.trappedBySnare = false;
      sim.trapEscapeProgress = 0;
      sim.trapTimeRemaining = 0;
      setTrapQte({ active: false, progress: 0, timeLeft: 0 });
      sim.stalkerRoom = 'rc_pool';
      sim.stalkerX = ROOMS.rc_pool.spawnX * TILE_SIZE + TILE_SIZE / 2;
      sim.stalkerY = ROOMS.rc_pool.spawnY * TILE_SIZE + TILE_SIZE / 2;
      sim.stalkerChasing = false;
      sim.stalkerMode = 'patrol';
      sim.stalkerFollowRoom = null;
      sim.stalkerFollowTimer = 0;
      sim.stalkerSuspicion = 0;
      sim.stalkerChaseTime = 0;
      sim.stalkerPatrolTimer = DIFFICULTY_CFG[settings.difficulty].patrolSwitchSec;

      setRedLoopFlash(true);
      window.setTimeout(() => setRedLoopFlash(false), 750);
      soundEngine.playBloodJumpscare();
      soundEngine.playBellToll();

      pushDialogue([
        { speaker: 'narrator', text: tr.story.rc_death_loop_1, emotion: 'panicked' },
        {
          speaker: 'player',
          text: tr.story.rc_death_loop_2
            .replace('{loop}', String(nextDeathCount))
            .replace('{name}', profileRef.current.name),
          emotion: 'determined',
        },
      ]);
    },
    [pushDialogue, settings.difficulty, settings.language]
  );

  const handleFatalPlayerHit = useCallback(
    (cause: 'stalker' | 'sanity' | 'trap') => {
      const sim = simRef.current;
      if (dlcChapterRef.current === 'dlc_red_curse') {
        triggerRedCurseDeathLoop(cause);
        return;
      }
      sim.ended = true;
      soundEngine.stopAmbientDrone();
      onGameOverRef.current();
    },
    [triggerRedCurseDeathLoop]
  );

  const triggerNightmareIllusion = useCallback(
    (force = false) => {
      if (settings.difficulty !== 'nightmare') return;
      const sim = simRef.current;
      if (sim.ended) return;
      if (activeCheatsRef.current.has('panic_immunity') || activeCheatsRef.current.has('invisibility')) {
        return;
      }
      if (!force && (sim.illusionTimer > 0 || sim.illusionCooldown > 0)) return;

      const room = ROOMS[sim.roomId];
      const ahead = 148;
      sim.illusionStalkerX = Math.max(
        TILE_SIZE * 1.6,
        Math.min((room.width - 1.6) * TILE_SIZE, sim.playerX + Math.cos(sim.playerAngle) * ahead)
      );
      sim.illusionStalkerY = Math.max(
        TILE_SIZE * 1.6,
        Math.min((room.height - 1.6) * TILE_SIZE, sim.playerY + Math.sin(sim.playerAngle) * ahead)
      );
      sim.illusionTimer = 15;
      sim.illusionCooldown = 28;
      soundEngine.playIllusionPhantomCue();

      if (!sim.illusionWarned) {
        sim.illusionWarned = true;
        pushDialogue([{ speaker: 'player', text: tRef.current.story.nightmare_illusion_start, emotion: 'panicked' }]);
      }
    },
    [pushDialogue, settings.difficulty]
  );

  const executeOneShotCheat = useCallback(
    (id: CheatId) => {
      const sim = simRef.current;
      if (id === 'unlock_all_doors') {
        if (extraChapter === 'extra_yumo_request') {
          [
            'es_lib_entrance_open',
            'es_lib3_code_unlocked',
            'es_lib7_open',
            'es_golden_ball_given',
            'es_lib2_to_3',
            'es_lib5_to_6',
            'es_lib8_to_9',
            'es_secret_1',
            'es_secret_2',
            'es_secret_3',
            'es_secret_wing_nook',
          ].forEach((f) => sim.unlockedFlags.add(f));
          ['es_secret_1', 'es_secret_2', 'es_secret_3', 'es_secret_wing_nook'].forEach((f) =>
            sim.secretsFound.add(f)
          );
          onRecordProgressRef.current?.({
            secrets: ['es_secret_1', 'es_secret_2', 'es_secret_3', 'es_secret_wing_nook'],
          });
        } else if (extraChapter === 'extra_missing_1985') {
          [
            'es2_boiler_solved',
            'es2_court_to_infirmary',
            'es2_atrium_to_dir',
            'es2_atrium_to_f2',
            'es2_secret_1',
            'es2_secret_2',
            'es2_secret_3',
            'es2_secret_wing_pantry',
          ].forEach((f) => sim.unlockedFlags.add(f));
          ['es2_secret_1', 'es2_secret_2', 'es2_secret_3', 'es2_secret_wing_pantry'].forEach((f) =>
            sim.secretsFound.add(f)
          );
          onRecordProgressRef.current?.({
            secrets: ['es2_secret_1', 'es2_secret_2', 'es2_secret_3', 'es2_secret_wing_pantry'],
          });
        } else if (extraChapter === 'extra_year_1984') {
          [
            'es4_portrait_seen',
            'es4_atrium_to_dir',
            'es4_atrium_to_base',
            'es4_atrium_to_f2',
            'es4_f2_to_f3',
            'es4_f3_to_f4',
            'es4_f3_fountain_done',
            'es4_escape_opened',
            'es4_secret_1',
            'es4_secret_2',
            'es4_secret_3',
            'es4_secret_wing_archive',
          ].forEach((f) => sim.unlockedFlags.add(f));
          ['es4_secret_1', 'es4_secret_2', 'es4_secret_3', 'es4_secret_wing_archive'].forEach((f) =>
            sim.secretsFound.add(f)
          );
          onRecordProgressRef.current?.({
            secrets: ['es4_secret_1', 'es4_secret_2', 'es4_secret_3', 'es4_secret_wing_archive'],
          });
        } else if (extraChapter === 'extra_the_move') {
          sim.unlockedFlags.add('es5_secret_1');
          sim.secretsFound.add('es5_secret_1');
          onRecordProgressRef.current?.({ secrets: ['es5_secret_1'] });
        } else if (dlcChapter === 'dlc_lake_street') {
          [
            'ls_corr_to_inf',
            'ls_ent_to_art',
            'ls_corr_to_f2',
            'ls_past_revealed',
            'ls_f4_code_unlocked',
            'ls_lab_diary_requested',
            'ls_f5_to_f6_open',
            'ls_f7_solved',
            'ls_f12_to_f13',
            'ls_f16_solved',
            'ls_secret_stall',
            'ls_sec_2',
            'ls_sec_3',
            'ls_sec_4',
            'ls_sec_5',
            'ls_sec_wing_cold',
          ].forEach((f) => sim.unlockedFlags.add(f));
          ['ls_secret_stall', 'ls_sec_2', 'ls_sec_3', 'ls_sec_4', 'ls_sec_5', 'ls_sec_wing_cold'].forEach(
            (f) => sim.secretsFound.add(f)
          );
          if (!sim.unlockedFlags.has('dlc_ls_5_secrets_recorded')) {
            sim.unlockedFlags.add('dlc_ls_5_secrets_recorded');
            onRecordProgressRef.current?.({ storyMilestones: ['dlc_ls_all_5_secrets'] });
          }
        } else if (dlcChapter === 'dlc_red_curse') {
          [
            'rc_corr_to_pool',
            'rc_gym_to_roof',
            'rc_secret_1',
            'rc_secret_2',
            'rc_secret_3',
            'rc_secret_wing_pantry',
          ].forEach((f) => sim.unlockedFlags.add(f));
          ['rc_secret_1', 'rc_secret_2', 'rc_secret_3', 'rc_secret_wing_pantry'].forEach((f) =>
            sim.secretsFound.add(f)
          );
          if (!sim.unlockedFlags.has('dlc_rc_3_secrets_recorded')) {
            sim.unlockedFlags.add('dlc_rc_3_secrets_recorded');
            onRecordProgressRef.current?.({ storyMilestones: ['dlc_rc_all_3_secrets'] });
          }
        } else if (dlcChapter === 'dlc_final_game') {
          [
            'fg_foyer_to_east',
            'fg_foyer_to_base',
            'fg_east_to_gym',
            'fg_east_to_teacher',
            'fg_gas_valve_mounted',
            'fg_lair_unlocked',
            'fg_secret_1',
            'fg_secret_2',
            'fg_secret_3',
            'fg_secret_wing_control',
          ].forEach((f) => sim.unlockedFlags.add(f));
          ['fg_secret_1', 'fg_secret_2', 'fg_secret_3', 'fg_secret_wing_control'].forEach((f) =>
            sim.secretsFound.add(f)
          );
        } else if (dlcChapter === 'dlc_white_labyrinth') {
          [
            'wl_wing1_to_art',
            'wl_foyer_to_wing2',
            'wl_wing2_to_auditorium',
            'wl_aud_to_boiler',
            'wl_sanctum_unlocked',
            'wl_secret_1',
            'wl_secret_2',
            'wl_secret_3',
            'wl_secret_wing_shrine',
          ].forEach((f) => sim.unlockedFlags.add(f));
          ['wl_secret_1', 'wl_secret_2', 'wl_secret_3', 'wl_secret_wing_shrine'].forEach((f) =>
            sim.secretsFound.add(f)
          );
        } else {
          [
            'atrium_to_infirmary',
            'lib_to_lab',
            'atrium_to_f2',
            'f2_rescued',
            'f3_to_council',
            'f3_to_f4',
            'f4_power_on',
            'f4_to_f5',
            'f5_to_f6',
            'f3_fountain_solved',
            'secret_knight_chamber',
            'exit_key_found',
            'secret_wing_cafeteria',
            'secret_teachers_vault',
            'secret_server_room',
            'secret_gym_storage',
            'secret_bathroom_duct',
          ].forEach((f) => sim.unlockedFlags.add(f));
          [
            'secret_1',
            'secret_2',
            'secret_3',
            'secret_4',
            'secret_5',
            'secret_6',
            'secret_7',
            'secret_8',
            'secret_9',
            'secret_10',
            'secret_11',
            'secret_wing_cafeteria',
            'secret_teachers_vault',
            'secret_server_room',
            'secret_gym_storage',
            'secret_bathroom_duct',
          ].forEach((f) => {
            sim.unlockedFlags.add(f);
            sim.secretsFound.add(f);
          });
          onRecordProgressRef.current?.({
            secrets: [
              'secret_1',
              'secret_2',
              'secret_3',
              'secret_4',
              'secret_5',
              'secret_6',
              'secret_7',
              'secret_8',
              'secret_9',
              'secret_10',
              'secret_11',
              'secret_wing_cafeteria',
              'secret_teachers_vault',
              'secret_server_room',
              'secret_gym_storage',
              'secret_bathroom_duct',
              'f3_fountain_solved',
            ],
            storyMilestones: ['f2_rescued', 'secret_knight_chamber'],
          });
        }
      } else if (id === 'grant_all_seals') {
        if (dlcChapter === 'dlc_lake_street') {
          addItem('ls_consecrated_salt', 1);
          addItem('ls_silver_shard', 1);
          addItem('ls_black_candle', 1);
        } else if (dlcChapter === 'dlc_red_curse') {
          RED_CURSE_BODY_PARTS.forEach((p) => {
            if (!sim.rcPlacedParts.has(p)) {
              addItem(p, 1);
            }
          });
        } else if (dlcChapter === 'dlc_final_game') {
          [
            'fg_trial_1_done',
            'fg_trial_2_done',
            'fg_trial_3_done',
            'fg_trial_4_done',
            'fg_trial_5_done',
            'fg_trial_1_hostages_done',
            'fg_trial_2_hostages_done',
            'fg_trial_3_hostages_done',
            'fg_trial_4_hostages_done',
            'fg_trial_5_teacher_done',
          ].forEach((f) => sim.unlockedFlags.add(f));
        } else if (dlcChapter === 'dlc_white_labyrinth') {
          (
            ['wl_talisman_wood', 'wl_talisman_earth', 'wl_talisman_water', 'wl_talisman_fire'] as ItemId[]
          ).forEach((tId) => addItem(tId, 1));
          ['wl_seal_wood', 'wl_seal_earth', 'wl_seal_water', 'wl_seal_fire', 'wl_sanctum_unlocked'].forEach(
            (f) => sim.unlockedFlags.add(f)
          );
        } else if (extraChapter === 'extra_yumo_request') {
          addItem('es_tear_stone', 1);
        } else if (extraChapter === 'extra_year_1984') {
          addItem('es4_gate_seal', 1);
        } else if (!extraChapter) {
          addItem('bronze_seal', 1);
          addItem('silver_seal', 1);
          addItem('gold_seal', 1);
          onRecordProgressRef.current?.({ storyMilestones: ['seals_3'] });
        }
      } else if (id === 'grant_all_keys') {
        if (extraChapter === 'extra_yumo_request') {
          (['es_lib_key_1', 'es_lib_key_2', 'es_lib_key_3', 'es_golden_ball'] as ItemId[]).forEach((k) =>
            addItem(k, 1)
          );
        } else if (extraChapter === 'extra_missing_1985') {
          (['es2_wing_key', 'es2_director_key', 'es2_f2_key', 'es2_f3_key', 'es2_valve_wheel'] as ItemId[]).forEach(
            (k) => addItem(k, 1)
          );
        } else if (extraChapter === 'extra_year_1984') {
          (['es4_dir_key', 'es4_basement_key', 'es4_f2_key', 'es4_f3_key', 'es4_knight_sword'] as ItemId[]).forEach(
            (k) => addItem(k, 1)
          );
        } else if (extraChapter === 'extra_the_move') {
          addItem('es5_purifying_sword', 1);
        } else if (dlcChapter === 'dlc_lake_street') {
          (['ls_nurse_key', 'ls_wing_key', 'ls_f2_key', 'ls_f12_emblem'] as ItemId[]).forEach((k) =>
            addItem(k, 1)
          );
        } else if (dlcChapter === 'dlc_red_curse') {
          (['rc_pool_key', 'rc_rooftop_key'] as ItemId[]).forEach((k) => addItem(k, 1));
        } else if (dlcChapter === 'dlc_final_game') {
          (
            ['fg_wire_cutters', 'fg_basement_key', 'fg_master_valve', 'fg_gym_key', 'fg_antidote_kit'] as ItemId[]
          ).forEach((k) => addItem(k, 1));
        } else if (dlcChapter === 'dlc_white_labyrinth') {
          (
            ['wl_art_key', 'wl_palette_knife', 'wl_courtyard_key', 'wl_auditorium_key', 'wl_boiler_key'] as ItemId[]
          ).forEach((k) => addItem(k, 1));
        } else {
          (
            [
              'music_key',
              'lab_key',
              'crowbar',
              'floor2_key',
              'art_pigment',
              'tuning_fork',
              'council_sigil',
              'floor4_key',
              'stage_fuse',
              'floor5_key',
              'attic_key',
              'clock_gear_1',
              'clock_gear_2',
              'fountain_code_note',
              'knight_sword',
              'exit_key',
            ] as ItemId[]
          ).forEach((k) => addItem(k, 1));
          sim.unlockedFlags.add('exit_key_found');
          onRecordProgressRef.current?.({ secrets: ['infirmary_hidden_code'] });
        }
      } else if (id === 'grant_secret_lore') {
        if (extraChapter === 'extra_yumo_request') {
          addItem('es_library_note', 1);
          addItem('es_tear_stone', 1);
        } else if (extraChapter === 'extra_missing_1985') {
          (
            ['es2_diary_1', 'es2_diary_2', 'es2_diary_3', 'es2_diary_4', 'es2_diary_5', 'es2_diary_6'] as ItemId[]
          ).forEach((d) => addItem(d, 1));
        } else if (extraChapter === 'extra_year_1984') {
          addItem('es4_diary_note', 1);
        } else if (extraChapter === 'extra_the_move') {
          addItem('es5_keepsake', 1);
        } else if (dlcChapter === 'dlc_lake_street') {
          addItem('ls_lucy_ribbon', 1);
          addItem('ls_lucy_amulet', 1);
          addItem('ls_summoning_note', 1);
          addItem('ls_lab_diary', 1);
          addItem('ls_diary_1', 1);
          addItem('ls_diary_2', 1);
          addItem('ls_diary_3', 1);
          addItem('ls_diary_4', 1);
          addItem('ls_diary_5', 1);
          addItem('ls_diary_6', 1);
          sim.unlockedFlags.add('lucy_companion');
          sim.unlockedFlags.add('ls_lab_diary_requested');
        } else if (dlcChapter === 'dlc_red_curse') {
          addItem('rc_diary', 1);
          addItem('rc_old_note', 1);
        } else if (dlcChapter === 'dlc_final_game') {
          addItem('fg_phone_msg', 1);
          addItem('fg_janitor_clue', 1);
        } else if (dlcChapter === 'dlc_white_labyrinth') {
          (
            [
              'wl_milita_diary',
              'wl_white_day_gift',
              'wl_diary_page_1',
              'wl_diary_page_2',
              'wl_diary_page_3',
              'wl_diary_page_4',
            ] as ItemId[]
          ).forEach((w) => addItem(w, 1));
        } else {
          addItem('foundation_relic', 1);
          addItem('diary_1', 1);
          addItem('diary_2', 1);
          addItem('diary_3', 1);
          addItem('purification_clue', 1);
          addItem('yumo_ribbon', 1);
          onRecordProgressRef.current?.({
            storyMilestones: ['past_5acts_done', 'purification_clue'],
          });
        }
      } else if (id === 'instant_purify') {
        sim.unlockedFlags.add('altar_purified');
        onRecordProgressRef.current?.({ storyMilestones: ['altar_purified'] });
      } else if (id === 'teleport_atrium') {
        const homeRoom: RoomId =
          extraChapter === 'extra_yumo_request'
            ? 'es_f3_lounge'
            : extraChapter === 'extra_missing_1985'
              ? 'es2_atrium'
              : extraChapter === 'extra_year_1984'
                ? 'es4_atrium'
                : extraChapter === 'extra_the_move'
                  ? sim.unlockedFlags.has('es5_duel_won')
                    ? 'es5_home_downstairs'
                    : 'es5_f2_hall'
                  : dlcChapter === 'dlc_lake_street'
                    ? 'ls_entrance'
                    : dlcChapter === 'dlc_red_curse'
                      ? 'rc_chapel'
                      : dlcChapter === 'dlc_final_game'
                        ? 'fg_foyer'
                        : dlcChapter === 'dlc_white_labyrinth'
                          ? 'wl_main_foyer'
                          : 'atrium';
        sim.roomId = homeRoom;
        sim.playerX = ROOMS[homeRoom].spawnX * TILE_SIZE + TILE_SIZE / 2;
        sim.playerY = ROOMS[homeRoom].spawnY * TILE_SIZE + TILE_SIZE / 2;
        sim.isHiding = false;
        sim.stalkerChasing = false;
        setSmartphoneOpen(false);
      }
    },
    [addItem, dlcChapter, extraChapter]
  );

  const handleToggleCheat = useCallback(
    (id: CheatId) => {
      if (
        id === 'unlock_all_doors' ||
        id === 'grant_all_seals' ||
        id === 'grant_all_keys' ||
        id === 'grant_secret_lore' ||
        id === 'instant_purify' ||
        id === 'teleport_atrium'
      ) {
        executeOneShotCheat(id);
        return;
      }

      setActiveCheats((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
    },
    [executeOneShotCheat]
  );

  const handleEnableAllCheats = useCallback(() => {
    setActiveCheats(new Set(TOGGLEABLE_CHEATS));
    executeOneShotCheat('unlock_all_doors');
    executeOneShotCheat('grant_all_seals');
    executeOneShotCheat('grant_all_keys');
    executeOneShotCheat('grant_secret_lore');
    executeOneShotCheat('instant_purify');
  }, [executeOneShotCheat]);

  const handleDisableAllCheats = useCallback(() => {
    setActiveCheats(new Set());
  }, []);

  const enterRoom = useCallback(
    (door: RoomDoor) => {
      const sim = simRef.current;
      const prevRoom = sim.roomId;
      const tr = tRef.current;
      soundEngine.playDoorCreak();

      if (
        !dlcChapter &&
        !extraChapter &&
        door.targetRoom === 'library' &&
        !sim.rainbowBookSpawned
      ) {
        // Honest 0.00001% roll on entering the library
        if (Math.random() < RAINBOW_BOOK_PROBABILITY) {
          sim.rainbowBookSpawned = true;
        }
      }

      if (
        !dlcChapter &&
        !extraChapter &&
        settings.difficulty === 'easy' &&
        prevRoom === 'library' &&
        door.targetRoom !== 'library' &&
        door.targetRoom !== 'secret_smartphone'
      ) {
        sim.libraryExitCount += 1;
        if (sim.libraryExitCount >= 3 && !sim.rainbowBookSpawned) {
          sim.rainbowBookSpawned = true;
          soundEngine.playSecretPassage();
          showStatusNotice(ctRef.current.easyRainbowShortcutNotice, 4.0);
        }
      }

      const isHardOrNightmare =
        settings.difficulty === 'hard' || settings.difficulty === 'nightmare';
      const isNightmareDlc =
        dlcChapter === 'dlc_lake_street' && settings.difficulty === 'nightmare';
      const diffCfg = DIFFICULTY_CFG[settings.difficulty];
      const spawnPxX = door.targetX * TILE_SIZE + TILE_SIZE / 2;
      const spawnPxY = door.targetY * TILE_SIZE + TILE_SIZE / 2;

      if (
        sim.stalkerStunTimer <= 0 &&
        sim.stalkerRoom === prevRoom &&
        !isRoomSafe(door.targetRoom) &&
        !activeCheatsRef.current.has('invisibility') &&
        !activeCheatsRef.current.has('freeze_stalker') &&
        !activeCheatsRef.current.has('repel_stalker') &&
        (sim.stalkerChasing ||
          (isHardOrNightmare &&
            (sim.stalkerSuspicion >= 28 ||
              sim.stalkerMode === 'investigate' ||
              Math.hypot(sim.playerX - sim.stalkerX, sim.playerY - sim.stalkerY) < 420))) &&
        sim.stalkerPursuitHops < diffCfg.maxPursuitHops
      ) {
        sim.stalkerFollowRoom = door.targetRoom;
        sim.stalkerFollowTimer = sim.stalkerChasing ? diffCfg.followDelay : diffCfg.followDelay + 0.85;
        sim.stalkerFollowSpawnX = spawnPxX;
        sim.stalkerFollowSpawnY = spawnPxY;
        sim.stalkerPursuitHops += 1;
        sim.stalkerLastKnownRoom = door.targetRoom;
        sim.stalkerLastKnownX = spawnPxX;
        sim.stalkerLastKnownY = spawnPxY;
      } else if (isRoomSafe(door.targetRoom)) {
        sim.stalkerChasing = false;
        sim.stalkerMode = 'patrol';
        sim.stalkerFollowRoom = null;
        sim.stalkerPursuitHops = 0;
        sim.stalkerSuspicion = Math.max(0, sim.stalkerSuspicion - 35);
      }

      sim.roomId = door.targetRoom;
      sim.playerX = spawnPxX;
      sim.playerY = spawnPxY;
      sim.isHiding = false;
      sim.lockerHideTimer = 0;
      sim.stalkerSawHiding = false;

      // Hard & Nightmare DLC: Blonde Ghost predicts routes and sets surprise ambushes on room entry
      if (
        dlcChapter === 'dlc_lake_street' &&
        isHardOrNightmare &&
        sim.stalkerStunTimer <= 0 &&
        sim.stalkerRoom !== door.targetRoom &&
        !sim.stalkerFollowRoom &&
        sim.blondeAmbushCooldown <= 0 &&
        sim.elapsedSeconds > 16 &&
        !isRoomSafe(door.targetRoom) &&
        door.targetRoom !== 'ls_f20_mirror_sanctum' &&
        door.targetRoom !== 'ls_past_memory' &&
        !activeCheatsRef.current.has('freeze_stalker') &&
        !activeCheatsRef.current.has('repel_stalker') &&
        !activeCheatsRef.current.has('invisibility')
      ) {
        const ambushOdds = settings.difficulty === 'nightmare' ? 0.5 : 0.36;
        if (Math.random() < ambushOdds) {
          const rDef = ROOMS[door.targetRoom];
          const ambushCorners = [
            { x: 2.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
            { x: (rDef.width - 2.5) * TILE_SIZE, y: 2.5 * TILE_SIZE },
            { x: 2.5 * TILE_SIZE, y: (rDef.height - 2.5) * TILE_SIZE },
            { x: (rDef.width - 2.5) * TILE_SIZE, y: (rDef.height - 2.5) * TILE_SIZE },
          ].filter((c) => Math.hypot(c.x - spawnPxX, c.y - spawnPxY) >= 155);
          if (ambushCorners.length > 0) {
            ambushCorners.sort(
              (a, b) =>
                Math.hypot(b.x - spawnPxX, b.y - spawnPxY) -
                Math.hypot(a.x - spawnPxX, a.y - spawnPxY)
            );
            const chosen = ambushCorners[0];
            sim.stalkerRoom = door.targetRoom;
            sim.stalkerX = chosen.x;
            sim.stalkerY = chosen.y;
            sim.stalkerMode = 'chase';
            sim.stalkerChasing = true;
            sim.stalkerSuspicion = 100;
            sim.stalkerLastKnownRoom = door.targetRoom;
            sim.stalkerLastKnownX = spawnPxX;
            sim.stalkerLastKnownY = spawnPxY;
            sim.invulnTimer = Math.max(sim.invulnTimer, 0.95);
            sim.blondeAmbushCooldown = settings.difficulty === 'nightmare' ? 12 : 18;
            sim.shakeTimer = 0.45;
            sim.shakeIntensity = 7;
            soundEngine.playChaseSting();
            showStatusNotice(tr.story.ls_ambush_cue, 3.0);
          }
        }
      }

      // Nightmare DLC: chance to pre-place a cursed mirror-shard trap in non-safe rooms
      if (
        isNightmareDlc &&
        !isRoomSafe(door.targetRoom) &&
        door.targetRoom !== 'ls_past_memory' &&
        sim.stalkerStunTimer <= 0 &&
        sim.nightmareTraps.filter((t) => t.active).length < 9 &&
        sim.nightmareTraps.filter((t) => t.active && t.roomId === door.targetRoom).length < 2 &&
        Math.random() < 0.55
      ) {
        const rDef = ROOMS[door.targetRoom];
        for (let attempt = 0; attempt < 8; attempt++) {
          const tx = (2.2 + Math.random() * Math.max(2, rDef.width - 4.4)) * TILE_SIZE;
          const ty = (2.2 + Math.random() * Math.max(2, rDef.height - 4.4)) * TILE_SIZE;
          if (Math.hypot(tx - spawnPxX, ty - spawnPxY) < 120) continue;
          const overlapsProp = rDef.props.some(
            (p) =>
              p.solid &&
              tx + 14 > p.x * TILE_SIZE &&
              tx - 14 < (p.x + p.w) * TILE_SIZE &&
              ty + 14 > p.y * TILE_SIZE &&
              ty - 14 < (p.y + p.h) * TILE_SIZE
          );
          if (!overlapsProp) {
            sim.nightmareTraps.push({
              id: `trap_${Date.now()}_${Math.random()}`,
              roomId: door.targetRoom,
              x: tx,
              y: ty,
              active: true,
            });
            break;
          }
        }
      }

      if (sim.unlockedFlags.has('lucy_companion') && !sim.unlockedFlags.has('ls_lucy_vanished')) {
        const nextRoom = ROOMS[door.targetRoom];
        sim.lucyX = Math.max(TILE_SIZE * 1.4, Math.min((nextRoom.width - 1.4) * TILE_SIZE, spawnPxX - 24));
        sim.lucyY = Math.max(TILE_SIZE * 1.4, Math.min((nextRoom.height - 1.4) * TILE_SIZE, spawnPxY - 12));
      }

      if (sim.illusionTimer > 0) {
        sim.illusionBehindMode = false;
        const nextRoomDef = ROOMS[door.targetRoom];
        sim.illusionStalkerX = Math.max(
          TILE_SIZE * 1.6,
          Math.min((nextRoomDef.width - 1.6) * TILE_SIZE, sim.playerX + Math.cos(sim.playerAngle) * 140)
        );
        sim.illusionStalkerY = Math.max(
          TILE_SIZE * 1.6,
          Math.min((nextRoomDef.height - 1.6) * TILE_SIZE, sim.playerY + Math.sin(sim.playerAngle) * 140)
        );
      } else if (
        settings.difficulty === 'nightmare' &&
        !isRoomSafe(door.targetRoom) &&
        sim.elapsedSeconds > 16 &&
        ((ROOMS[door.targetRoom].floor ?? 1) >= 3 ||
          door.targetRoom === 'basement' ||
          door.targetRoom === 'director' ||
          door.targetRoom === 'library') &&
        Math.random() < 0.34
      ) {
        triggerNightmareIllusion(false);
      }

      if (door.targetRoom === 'f3_lounge') {
        if (!sim.unlockedFlags.has('yumo_intro_done')) {
          sim.unlockedFlags.add('yumo_intro_done');
          pushDialogue([
            { speaker: 'yumo', text: tr.story.yumo_intro_1, emotion: 'relieved' },
            { speaker: 'narrator', text: tr.story.yumo_intro_2, emotion: 'neutral' },
            { speaker: 'yumo', text: tr.story.yumo_intro_3, emotion: 'scared' },
            { speaker: 'yumo', text: tr.story.yumo_intro_4, emotion: 'determined' },
          ]);
        } else if (
          hasItem('floor4_key') &&
          !sim.unlockedFlags.has('yumo_died') &&
          !sim.unlockedFlags.has('yumo_dying_pending')
        ) {
          sim.unlockedFlags.add('yumo_dying_pending');
          sim.shakeTimer = 1.0;
          sim.shakeIntensity = 12;
          soundEngine.playYumoSacrifice();
          pushDialogue([
            { speaker: 'yumo', text: tr.story.yumo_death_1, emotion: 'panicked' },
            { speaker: 'narrator', text: tr.story.yumo_death_2, emotion: 'menacing' },
            { speaker: 'yumo', text: tr.story.yumo_death_3, emotion: 'hurt' },
            { speaker: 'player', text: tr.story.yumo_death_4, emotion: 'panicked' },
          ]);
        }
      }

      if (door.targetRoom === 'ls_f3_hall' && !sim.unlockedFlags.has('ls_lucy_f3_intro')) {
        sim.unlockedFlags.add('ls_lucy_f3_intro');
        sim.lucyX = 11 * TILE_SIZE;
        sim.lucyY = 4.2 * TILE_SIZE;
        pushDialogue([
          { speaker: 'lucy', text: tr.story.ls_lucy_f3_intro_1, emotion: 'scared' },
          { speaker: 'lucy', text: tr.story.ls_lucy_f3_intro_2, emotion: 'determined' },
          { speaker: 'lucy', text: tr.story.ls_lucy_f3_intro_3, emotion: 'relieved' },
        ]);
      }

      if (door.targetRoom === 'ls_f20_mirror_sanctum' && !sim.unlockedFlags.has('ls_f20_intro')) {
        sim.unlockedFlags.add('ls_f20_intro');
        sim.stalkerRoom = 'ls_f20_mirror_sanctum';
        sim.stalkerX = 16 * TILE_SIZE;
        sim.stalkerY = 4.5 * TILE_SIZE;
        sim.stalkerChasing = true;
        sim.stalkerMode = 'chase';
        sim.stalkerSuspicion = 100;
        sim.invulnTimer = 1.25;
        sim.shakeTimer = 0.65;
        sim.shakeIntensity = 8;
        soundEngine.playChaseSting();
        pushDialogue([
          { speaker: 'narrator', text: tr.story.ls_bathroom_intro_1, emotion: 'scared' },
          { speaker: 'blonde_ghost', text: tr.story.ls_bathroom_intro_2, emotion: 'menacing' },
        ]);
      }

      if (
        extraChapter === 'extra_yumo_request' &&
        door.targetRoom === 'es_lib_2' &&
        !sim.unlockedFlags.has('es_first_victim_seen') &&
        !sim.unlockedFlags.has('es_golden_ball_given')
      ) {
        sim.unlockedFlags.add('es_first_victim_seen');
        soundEngine.playIllusionPhantomCue();
        pushDialogue([{ speaker: 'first_victim', text: tr.story.es_first_victim_ask, emotion: 'menacing' }]);
      }

      if (
        extraChapter === 'extra_yumo_request' &&
        door.targetRoom === 'es_secret_tear_room' &&
        !sim.secretsFound.has('es_secret_tear')
      ) {
        sim.secretsFound.add('es_secret_tear');
        onRecordProgressRef.current?.({ secrets: ['es_secret_tear'] });
      }

      if (
        extraChapter === 'extra_year_1984' &&
        door.targetRoom === 'es4_basement' &&
        !sim.unlockedFlags.has('es4_guard_met')
      ) {
        sim.unlockedFlags.add('es4_guard_met');
        soundEngine.playDoorCreak();
        pushDialogue([
          { speaker: 'mateus_1984', text: tr.story.es4_basement_guard_safe, emotion: 'scared' },
          { speaker: 'night_guard', text: tr.story.es4_basement_guard_1, emotion: 'scared' },
          { speaker: 'night_guard', text: tr.story.es4_basement_guard_2, emotion: 'determined' },
        ]);
      }

      if (
        dlcChapter === 'dlc_white_labyrinth' &&
        door.targetRoom === 'wl_inner_sanctum' &&
        !sim.unlockedFlags.has('wl_sanctum_reunion_done')
      ) {
        sim.unlockedFlags.add('wl_sanctum_reunion_done');
        soundEngine.playSecretPassage();
        pushDialogue([
          { speaker: 'wl_milita', text: tr.story.wl_milita_reunion_1, emotion: 'relieved' },
          { speaker: 'narrator', text: tr.story.wl_milita_reunion_2, emotion: 'scared' },
        ]);
      }
    },
    [dlcChapter, extraChapter, hasItem, isRoomSafe, pushDialogue, settings.difficulty, showStatusNotice, triggerNightmareIllusion]
  );

  const isBlocked = useCallback(
    (roomId: RoomId, px: number, py: number, radius = 13, ignoreInterior = false): boolean => {
      const room = ROOMS[roomId];
      const minX = TILE_SIZE + radius;
      const maxX = (room.width - 1) * TILE_SIZE - radius;
      const minY = TILE_SIZE + radius;
      const maxY = (room.height - 1) * TILE_SIZE - radius;

      if (px < minX || px > maxX || py < minY || py > maxY) {
        return true;
      }
      if (ignoreInterior) return false;

      if (room.cutoutBlocks && room.cutoutBlocks.length > 0) {
        const txMin = Math.floor((px - radius) / TILE_SIZE);
        const txMax = Math.floor((px + radius) / TILE_SIZE);
        const tyMin = Math.floor((py - radius) / TILE_SIZE);
        const tyMax = Math.floor((py + radius) / TILE_SIZE);
        for (let ty = tyMin; ty <= tyMax; ty++) {
          for (let tx = txMin; tx <= txMax; tx++) {
            if (isTileInCutout(room, tx, ty)) return true;
          }
        }
      }

      if (
        roomId === 'ls_f2_bathroom' &&
        dlcChapter === 'dlc_lake_street' &&
        settings.difficulty === 'nightmare'
      ) {
        const tp = simRef.current.lsNightmareToiletPos;
        const rx1 = tp.x * TILE_SIZE + 3;
        const ry1 = tp.y * TILE_SIZE + 3;
        const rx2 = (tp.x + 1) * TILE_SIZE - 3;
        const ry2 = (tp.y + 1) * TILE_SIZE - 3;
        if (px + radius > rx1 && px - radius < rx2 && py + radius > ry1 && py - radius < ry2) {
          return true;
        }
      }

      for (const prop of room.props) {
        if (!prop.solid) continue;
        if (prop.id === 'f4lib_knight' && simRef.current.unlockedFlags.has('secret_knight_chamber')) {
          continue;
        }
        const rx1 = prop.x * TILE_SIZE + 3;
        const ry1 = prop.y * TILE_SIZE + 3;
        const rx2 = (prop.x + prop.w) * TILE_SIZE - 3;
        const ry2 = (prop.y + prop.h) * TILE_SIZE - 3;
        if (px + radius > rx1 && px - radius < rx2 && py + radius > ry1 && py - radius < ry2) {
          return true;
        }
      }
      return false;
    },
    [dlcChapter, settings.difficulty]
  );

  const findNearbyTarget = useCallback((): {
    type: 'door' | 'prop';
    door?: RoomDoor;
    prop?: WorldProp;
    label: string;
    x: number;
    y: number;
  } | null => {
    const sim = simRef.current;
    const room = ROOMS[sim.roomId];
    const tr = tRef.current;

    if (
      sim.roomId === 'es_lib_2' &&
      !sim.unlockedFlags.has('es_golden_ball_given') &&
      sim.playerY >= 2.65 * TILE_SIZE
    ) {
      const gx = 12 * TILE_SIZE;
      const gy = 3.3 * TILE_SIZE;
      if (Math.hypot(sim.playerX - gx, sim.playerY - gy) < 62) {
        return {
          type: 'prop',
          prop: {
            id: 'es_first_victim_npc',
            type: 'carpet',
            x: 11.5,
            y: 2.8,
            w: 1,
            h: 1,
            solid: false,
            interactId: 'es_first_victim_talk',
          },
          label: tr.firstVictimName,
          x: gx,
          y: gy,
        };
      }
    }

    for (const door of room.doors) {
      if (door.secretFlag && !sim.unlockedFlags.has(door.secretFlag)) continue;
      const cx = (door.x + door.w / 2) * TILE_SIZE;
      const cy = (door.y + door.h / 2) * TILE_SIZE;
      if (Math.hypot(sim.playerX - cx, sim.playerY - cy) < 58) {
        return {
          type: 'door',
          door,
          label:
            door.id === 'es2_f2_to_f3_trap'
              ? tr.story.es2_f3_stairs_label
              : tr.rooms[door.targetRoom],
          x: cx,
          y: cy,
        };
      }
    }

    if (sim.roomId === 'es5_f2_hall' && !sim.unlockedFlags.has('es5_sword_scene_done')) {
      const yx = 7.2 * TILE_SIZE;
      const yy = 6 * TILE_SIZE;
      if (Math.hypot(sim.playerX - yx, sim.playerY - yy) < 68) {
        return {
          type: 'prop',
          prop: {
            id: 'es5_yumo_npc',
            type: 'carpet',
            x: 6.7,
            y: 5.5,
            w: 1,
            h: 1,
            solid: false,
            interactId: 'es5_yumo_sword_talk',
          },
          label: tr.yumoName,
          x: yx,
          y: yy,
        };
      }
    }

    if (sim.roomId === 'es5_home_downstairs') {
      const mx = 9.5 * TILE_SIZE;
      const my = 9.2 * TILE_SIZE;
      if (Math.hypot(sim.playerX - mx, sim.playerY - my) < 62) {
        return {
          type: 'prop',
          prop: {
            id: 'es5_mother_npc',
            type: 'carpet',
            x: 9.0,
            y: 8.7,
            w: 1,
            h: 1,
            solid: false,
            interactId: 'es5_mother_talk',
          },
          label: tr.motherName,
          x: mx,
          y: my,
        };
      }
    }

    if (sim.roomId === 'es_f3_lounge') {
      const yx = 5 * TILE_SIZE;
      const yy = 8 * TILE_SIZE;
      if (Math.hypot(sim.playerX - yx, sim.playerY - yy) < 64) {
        return {
          type: 'prop',
          prop: {
            id: 'es_yumo_npc',
            type: 'carpet',
            x: 4.5,
            y: 7.5,
            w: 1,
            h: 1,
            solid: false,
            interactId: 'es_yumo_talk',
          },
          label: tr.yumoName,
          x: yx,
          y: yy,
        };
      }
    }

    if (sim.roomId === 'f3_lounge') {
      if (!sim.unlockedFlags.has('yumo_died')) {
        const yx = 5 * TILE_SIZE;
        const yy = 8 * TILE_SIZE;
        if (Math.hypot(sim.playerX - yx, sim.playerY - yy) < 62) {
          return {
            type: 'prop',
            prop: {
              id: 'yumo_npc',
              type: 'carpet',
              x: 4.5,
              y: 7.5,
              w: 1,
              h: 1,
              solid: false,
              interactId: 'yumo_talk',
            },
            label: tr.yumoName,
            x: yx,
            y: yy,
          };
        }
      } else {
        const yx = 7 * TILE_SIZE;
        const yy = 8 * TILE_SIZE;
        if (Math.hypot(sim.playerX - yx, sim.playerY - yy) < 58) {
          return {
            type: 'prop',
            prop: {
              id: 'yumo_fallen_npc',
              type: 'yumo_corpse',
              x: 6.5,
              y: 7.5,
              w: 1,
              h: 1,
              solid: false,
              interactId: 'yumo_corpse_inspect',
            },
            label: tr.hudInteract,
            x: yx,
            y: yy,
          };
        }
      }
    }

    if (
      (sim.roomId === 'ls_f3_hall' || sim.roomId === 'ls_library') &&
      !sim.unlockedFlags.has('ls_past_revealed')
    ) {
      const lx = sim.roomId === 'ls_f3_hall' ? 11 * TILE_SIZE : 11.8 * TILE_SIZE;
      const ly = sim.roomId === 'ls_f3_hall' ? 4.2 * TILE_SIZE : 2.8 * TILE_SIZE;
      if (Math.hypot(sim.playerX - lx, sim.playerY - ly) < 60) {
        return {
          type: 'prop',
          prop: {
            id: 'lucy_npc',
            type: 'carpet',
            x: lx / TILE_SIZE - 0.5,
            y: ly / TILE_SIZE - 0.5,
            w: 1,
            h: 1,
            solid: false,
            interactId: 'ls_lucy_talk',
          },
          label: tr.lucyName,
          x: lx,
          y: ly,
        };
      }
    }

    if (
      sim.roomId === 'ls_f2_bathroom' &&
      dlcChapter === 'dlc_lake_street' &&
      settings.difficulty === 'nightmare'
    ) {
      const tp = sim.lsNightmareToiletPos;
      const tx = (tp.x + 0.5) * TILE_SIZE;
      const ty = (tp.y + 0.5) * TILE_SIZE;
      if (Math.hypot(sim.playerX - tx, sim.playerY - ty) < 56) {
        return {
          type: 'prop',
          prop: {
            id: 'ls_f2_random_toilet_prop',
            type: 'ls_random_toilet',
            x: tp.x,
            y: tp.y,
            w: 1,
            h: 1,
            solid: true,
            interactId: 'ls_f2_random_toilet_pistol',
          },
          label: tr.hudInteract,
          x: tx,
          y: ty,
        };
      }
    }

    let best: { prop: WorldProp; dist: number; cx: number; cy: number } | null = null;
    for (const prop of room.props) {
      if (!prop.interactId) continue;
      if (
        prop.type === 'ls_nightmare_mirror' &&
        !(dlcChapter === 'dlc_lake_street' && settings.difficulty === 'nightmare')
      ) {
        continue;
      }
      if (prop.type === 'diary_page' && sim.collectedIds.has(prop.interactId)) continue;
      if (prop.type === 'rc_body_part_spot' && sim.collectedIds.has(prop.interactId)) continue;
      if (prop.type === 'fg_laser_wire' && sim.unlockedFlags.has(prop.interactId)) continue;
      if (
        prop.interactId === 'ls_f1_lab_diary' &&
        (!sim.unlockedFlags.has('ls_lab_diary_requested') || sim.collectedIds.has('ls_f1_lab_diary'))
      ) {
        continue;
      }
      const cx = (prop.x + prop.w / 2) * TILE_SIZE;
      const cy = (prop.y + prop.h / 2) * TILE_SIZE;
      const dist = Math.hypot(sim.playerX - cx, sim.playerY - cy);
      const maxReach = Math.max(prop.w, prop.h) * TILE_SIZE * 0.55 + 38;
      if (dist < maxReach && (!best || dist < best.dist)) {
        best = { prop, dist, cx, cy };
      }
    }

    if (best) {
      return {
        type: 'prop',
        prop: best.prop,
        label: tr.hudInteract,
        x: best.cx,
        y: best.cy,
      };
    }

    return null;
  }, [dlcChapter, settings.difficulty]);

  const interactWithProp = useCallback(
    (prop: WorldProp) => {
      const sim = simRef.current;
      const tr = tRef.current;
      const cTrans = ctRef.current;
      const id = prop.interactId;
      if (!id) return;

      if (id === 'hide_locker') {
        soundEngine.playDoorCreak();
        sim.isHiding = !sim.isHiding;
        sim.lockerHideTimer = 0;
        if (sim.isHiding) {
          const sameRoom = sim.stalkerRoom === sim.roomId && !isRoomSafe(sim.roomId);
          const dist = sameRoom ? Math.hypot(sim.playerX - sim.stalkerX, sim.playerY - sim.stalkerY) : 999;
          const isHardOrNightmare =
            settings.difficulty === 'hard' || settings.difficulty === 'nightmare';
          const sightThreshold = DIFFICULTY_CFG[settings.difficulty].stalkerSight * 1.1;
          const hasLOS =
            sameRoom &&
            hasRoomLineOfSight(
              sim.roomId,
              sim.stalkerX,
              sim.stalkerY,
              sim.playerX,
              sim.playerY,
              sim.unlockedFlags,
              7
            );

          if (
            isHardOrNightmare &&
            sameRoom &&
            !activeCheatsRef.current.has('invisibility') &&
            !activeCheatsRef.current.has('freeze_stalker') &&
            ((hasLOS && dist < sightThreshold) || dist < 135)
          ) {
            sim.stalkerSawHiding = true;
            sim.stalkerChasing = true;
            sim.stalkerMode = 'chase';
            sim.stalkerSuspicion = 100;
            sim.stalkerLastKnownRoom = sim.roomId;
            sim.stalkerLastKnownX = sim.playerX;
            sim.stalkerLastKnownY = sim.playerY;
          } else if (isHardOrNightmare && sameRoom && (sim.stalkerChasing || sim.stalkerSuspicion >= 30)) {
            // Lost direct sight just before entering locker: stalker searches the last-known area & lockers
            sim.stalkerSawHiding = false;
            sim.stalkerChasing = false;
            sim.stalkerMode = 'search_locker';
            sim.stalkerSuspicion = Math.max(
              sim.stalkerSuspicion,
              settings.difficulty === 'nightmare' ? 68 : 52
            );
            sim.stalkerSearchTimer = settings.difficulty === 'nightmare' ? 9.5 : 7.0;
            sim.stalkerLastKnownRoom = sim.roomId;
            sim.stalkerLastKnownX = sim.playerX;
            sim.stalkerLastKnownY = sim.playerY;
          } else if (!isHardOrNightmare || dist > 85) {
            sim.stalkerSawHiding = false;
            sim.stalkerChasing = false;
            if (!isHardOrNightmare) {
              sim.stalkerMode = 'patrol';
            }
          }
        } else {
          sim.stalkerSawHiding = false;
        }
        return;
      }

      const grantPickup = (itemId: ItemId, flagId: string, allowConsumable = false) => {
        if (sim.collectedIds.has(flagId)) {
          pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          return;
        }
        sim.collectedIds.add(flagId);
        addItem(itemId, 1, allowConsumable);
        soundEngine.playItemPickup();
        pushDialogue([
          {
            speaker:
              extraChapterRef.current === 'extra_missing_1985'
                ? 'sebastian'
                : extraChapterRef.current === 'extra_year_1984'
                  ? 'mateus_1984'
                  : 'player',
            text: tr.story.found_item.replace('{item}', tr.items[itemId].name),
            emotion: 'relieved',
          },
        ]);
      };

      switch (id) {
        case 'atrium_reception':
          grantPickup('bandage', id, true);
          break;
        case 'atrium_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'classroom_teacher_desk':
          grantPickup('music_key', id);
          break;
        case 'classroom_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'library_bronze_seal':
          grantPickup('bronze_seal', id);
          break;
        case 'library_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'infirmary_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'infirmary_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'infirmary_crowbar':
          grantPickup('crowbar', id);
          break;
        case 'lab_silver_seal':
          grantPickup('silver_seal', id);
          break;
        case 'lab_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'director_gold_seal':
          grantPickup('gold_seal', id);
          break;
        case 'director_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'secret_1_boots':
          grantPickup('quiet_boots', id);
          break;
        case 'secret_1_diary':
          grantPickup('diary_1', id);
          break;
        case 'secret_1_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'secret_2_amulet':
          grantPickup('amber_amulet', id);
          break;
        case 'secret_2_diary':
          grantPickup('diary_2', id);
          break;
        case 'secret_3_flashlight':
          grantPickup('tactical_flashlight', id);
          break;
        case 'secret_3_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'courtyard_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'courtyard_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'basement_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'basement_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'secret_4_relic':
          grantPickup('foundation_relic', id);
          break;
        case 'secret_4_diary':
          grantPickup('diary_3', id);
          break;
        case 'secret_5_rosary':
          grantPickup('blessed_rosary', id);
          break;
        case 'secret_5_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'secret_6_cloak':
          grantPickup('shadow_cloak', id);
          break;
        case 'secret_6_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'secret_6_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'director_floor2_key':
          grantPickup('floor2_key', id);
          break;
        case 'f2_corridor_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f2_art_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'f2_art_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'secret_7_charm':
          grantPickup('crystal_charm', id);
          break;
        case 'secret_7_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'f2_mus_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'f2_mus_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f3_lounge_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'f3_lounge_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f3_dorm_sigil':
          grantPickup('council_sigil', id);
          break;
        case 'f3_dorm_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'f3_dorm_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f3_arch_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'secret_8_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'secret_8_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f3_coun_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f4_hall_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'secret_9_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'secret_9_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f4_obs_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f5_gal_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'secret_10_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'secret_10_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'f5_arch_gear1':
          grantPickup('clock_gear_1', id);
          break;
        case 'f5_arch_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'f5_clk_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f6_attic_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'secret_11_ribbon':
          grantPickup('yumo_ribbon', id);
          break;
        case 'secret_11_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'f6_bel_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'f4_lib_pill':
          grantPickup('calming_pill', id, true);
          break;

        case 'infirmary_hidden_code':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'player', text: tr.story.infirmary_code_already, emotion: 'determined' }]);
          } else {
            sim.collectedIds.add(id);
            addItem('fountain_code_note', 1);
            onRecordProgressRef.current?.({ secrets: ['infirmary_hidden_code'] });
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'player', text: tr.story.infirmary_code_found, emotion: 'relieved' }]);
          }
          break;

        case 'f3_special_fountain':
          if (sim.unlockedFlags.has('f3_fountain_solved')) {
            const swordDoor = ROOMS.f3_fountain_hall.doors.find((d) => d.id === 'f3fount_to_sword');
            if (swordDoor) enterRoom(swordDoor);
          } else {
            soundEngine.playUiClick();
            setFountainCodeOpen(true);
          }
          break;

        case 'fountain_sword':
          grantPickup('knight_sword', id);
          break;

        case 'f4_knight_interact':
          if (sim.unlockedFlags.has('secret_knight_chamber')) {
            const secDoor = ROOMS.f4_library.doors.find((d) => d.id === 'f4lib_to_secret_knight');
            if (secDoor) enterRoom(secDoor);
          } else if (hasItem('knight_sword')) {
            setInventory((prev) => prev.filter((item) => item.id !== 'knight_sword'));
            sim.unlockedFlags.add('secret_knight_chamber');
            onRecordProgressRef.current?.({ storyMilestones: ['secret_knight_chamber'] });
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 6;
            pushDialogue([
              {
                speaker: 'narrator',
                customSpeaker: tr.knightName,
                text: tr.story.knight_accept_sword,
                emotion: 'relieved',
              },
              {
                speaker: 'narrator',
                text: tr.story.knight_door_opened,
                emotion: 'determined',
              },
            ]);
          } else {
            soundEngine.playUiClick();
            pushDialogue([
              {
                speaker: 'narrator',
                customSpeaker: tr.knightName,
                text: tr.story.knight_need_sword,
                emotion: 'menacing',
              },
            ]);
          }
          break;

        case 'past_mirror_enter':
          soundEngine.playMirrorTransport();
          setMirrorFlash(true);
          window.setTimeout(() => setMirrorFlash(false), 750);
          sim.roomId = 'past_1984';
          sim.playerX = ROOMS.past_1984.spawnX * TILE_SIZE + TILE_SIZE / 2;
          sim.playerY = ROOMS.past_1984.spawnY * TILE_SIZE + TILE_SIZE / 2;
          sim.isHiding = false;
          if (!sim.unlockedFlags.has('past_visited')) {
            sim.unlockedFlags.add('past_visited');
            pushDialogue([{ speaker: 'narrator', text: tr.story.past_enter_intro, emotion: 'scared' }]);
          }
          break;

        case 'past_act_1':
        case 'past_act_2':
        case 'past_act_3':
        case 'past_act_4':
        case 'past_act_5': {
          const actNum = Number(id.replace('past_act_', ''));
          if (actNum > 1 && !sim.unlockedFlags.has(`past_act_${actNum - 1}_done`)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.past_act_order, emotion: 'scared' }]);
            break;
          }
          sim.unlockedFlags.add(`past_act_${actNum}_done`);
          setPastActProgress((p) => Math.max(p, actNum));
          if (actNum === 5) {
            sim.unlockedFlags.add('past_5acts_done');
          }
          soundEngine.playItemPickup();
          const actKey = `past_act_${actNum}_text`;
          pushDialogue([
            {
              speaker: 'narrator',
              customSpeaker: actNum === 1 || actNum === 4 ? tr.narratorName : tr.firstVictimName,
              text: tr.story[actKey],
              emotion: actNum === 5 ? 'determined' : 'scared',
            },
          ]);
          break;
        }

        case 'past_mirror_return':
          if (!sim.unlockedFlags.has('past_5acts_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.past_need_5_acts, emotion: 'scared' }]);
          } else {
            soundEngine.playMirrorTransport();
            setMirrorFlash(true);
            window.setTimeout(() => setMirrorFlash(false), 750);
            sim.roomId = 'secret_f4_knight';
            sim.playerX = 6 * TILE_SIZE + TILE_SIZE / 2;
            sim.playerY = 4 * TILE_SIZE + TILE_SIZE / 2;
            sim.isHiding = false;
            pushDialogue([{ speaker: 'narrator', text: tr.story.past_return_present, emotion: 'relieved' }]);
          }
          break;

        case 'purification_clue_interact':
          if (!sim.unlockedFlags.has('past_5acts_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.purification_locked, emotion: 'scared' }]);
          } else {
            if (!sim.collectedIds.has(id)) {
              sim.collectedIds.add(id);
              addItem('purification_clue', 1);
              onRecordProgressRef.current?.({
                storyMilestones: ['past_5acts_done', 'purification_clue'],
              });
              sim.sanity = Math.min(100, sim.sanity + 25);
              soundEngine.playSecretPassage();
            }
            pushDialogue([
              { speaker: 'narrator', text: tr.story.purification_revealed_1, emotion: 'determined' },
              { speaker: 'player', text: tr.story.purification_revealed_2, emotion: 'relieved' },
            ]);
          }
          break;

        case 'f2_easel_1':
          pushDialogue([{ speaker: 'narrator', text: tr.story.f2_easel_1_text, emotion: 'scared' }]);
          break;
        case 'f2_easel_2':
          pushDialogue([{ speaker: 'narrator', text: tr.story.f2_easel_2_text, emotion: 'scared' }]);
          break;
        case 'f2_easel_3':
          if (!sim.collectedIds.has(id)) {
            sim.collectedIds.add(id);
            addItem('art_pigment', 1);
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'player', text: tr.story.f2_easel_3_text, emotion: 'determined' }]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.f2_easel_3_text, emotion: 'neutral' }]);
          }
          break;

        case 'f2_mus_piano':
          soundEngine.playPianoNotes();
          pushDialogue([{ speaker: 'narrator', text: tr.story.f2_mus_piano_text, emotion: 'scared' }]);
          break;

        case 'f2_metronome_puzzle':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.f2_metronome_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'metronome_137', actionId: 'metronome_137' },
                  { labelKey: 'metronome_317', actionId: 'metronome_317' },
                  { labelKey: 'metronome_713', actionId: 'metronome_713' },
                ],
              },
            ]);
          }
          break;

        case 'f2_end_door_interact': {
          if (sim.unlockedFlags.has('f2_rescued')) {
            const upDoor = ROOMS.f2_corridor.doors.find((d) => d.id === 'f2_to_f3');
            if (upDoor) enterRoom(upDoor);
          } else if (!hasItem('art_pigment') || !hasItem('tuning_fork')) {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'player', text: tr.story.f2_need_explore, emotion: 'scared' }]);
          } else {
            sim.unlockedFlags.add('f2_rescued');
            onRecordProgressRef.current?.({ storyMilestones: ['f2_rescued'] });
            sim.stalkerChasing = false;
            sim.stalkerRoom = 'atrium';
            soundEngine.playDoorCreak();
            pushDialogue([
              { speaker: 'narrator', text: tr.story.f2_yumo_rescue_1, emotion: 'panicked' },
              { speaker: 'yumo', text: tr.story.f2_yumo_rescue_2, emotion: 'determined' },
            ]);
            const upDoor = ROOMS.f2_corridor.doors.find((d) => d.id === 'f2_to_f3');
            if (upDoor) enterRoom(upDoor);
          }
          break;
        }

        case 'yumo_talk':
          pushDialogue([
            {
              speaker: 'yumo',
              text: hasItem('council_sigil') ? tr.story.yumo_talk_hint : tr.story.yumo_talk_calm,
              emotion: 'relieved',
            },
          ]);
          break;

        case 'yumo_corpse_inspect':
          pushDialogue([{ speaker: 'narrator', text: tr.story.yumo_corpse_inspect, emotion: 'hurt' }]);
          break;

        case 'f3_dorm_diary':
          pushDialogue([{ speaker: 'narrator', text: tr.story.f3_dorm_diary_text, emotion: 'scared' }]);
          break;

        case 'f3_arch_clue':
          pushDialogue([{ speaker: 'narrator', text: tr.story.f3_arch_clue_text, emotion: 'determined' }]);
          break;

        case 'secret_8_note':
          pushDialogue([{ speaker: 'yumo', text: tr.story.secret_8_note_text, emotion: 'relieved' }]);
          break;

        case 'f3_council_safe_puzzle':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.f3_council_safe_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'safe_0317', actionId: 'safe_0317' },
                  { labelKey: 'safe_1984', actionId: 'safe_1984' },
                  { labelKey: 'safe_1999', actionId: 'safe_1999' },
                  { labelKey: 'safe_1849', actionId: 'safe_1849' },
                ],
              },
            ]);
          }
          break;

        case 'f4_obs_telescope':
          pushDialogue([{ speaker: 'narrator', text: tr.story.f4_obs_tele_text, emotion: 'scared' }]);
          break;

        case 'f4_obs_puzzle':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.f4_obs_puzzle_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'star_moon_sun_eclipse', actionId: 'star_moon_sun_eclipse' },
                  { labelKey: 'star_eclipse_moon_star', actionId: 'star_eclipse_moon_star' },
                  { labelKey: 'star_star_moon_eclipse', actionId: 'star_star_moon_eclipse' },
                ],
              },
            ]);
          }
          break;

        case 'f4_theater_fuse':
          if (sim.unlockedFlags.has('f4_power_on')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.f4_fuse_installed, emotion: 'relieved' }]);
          } else if (hasItem('stage_fuse')) {
            sim.unlockedFlags.add('f4_power_on');
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'player', text: tr.story.f4_fuse_installed, emotion: 'determined' }]);
          } else {
            pushDialogue([{ speaker: 'player', text: tr.story.f4_fuse_no_item, emotion: 'scared' }]);
          }
          break;

        case 'f4_theater_key':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else if (!sim.unlockedFlags.has('f4_power_on')) {
            pushDialogue([{ speaker: 'player', text: tr.story.f4_theater_no_power, emotion: 'scared' }]);
          } else {
            sim.collectedIds.add(id);
            addItem('floor5_key', 1);
            soundEngine.playItemPickup();
            soundEngine.playChaseSting();
            soundEngine.playThunderFlash();
            sim.stalkerRoom = 'f4_theater';
            sim.stalkerX = 11 * TILE_SIZE;
            sim.stalkerY = 3 * TILE_SIZE;
            sim.stalkerChasing = true;
            sim.shakeTimer = 0.6;
            sim.shakeIntensity = 9;
            pushDialogue([{ speaker: 'player', text: tr.story.f4_theater_key_ambush, emotion: 'panicked' }]);
          }
          break;

        case 'f5_arch_yumo_file':
          if (!sim.collectedIds.has(id)) {
            sim.collectedIds.add(id);
            addItem('attic_key', 1);
            soundEngine.playItemPickup();
          }
          pushDialogue([{ speaker: 'narrator', text: tr.story.f5_arch_yumo_text, emotion: 'scared' }]);
          break;

        case 'f5_clock_vault_interact':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else if (!hasItem('clock_gear_1') || !hasItem('clock_gear_2')) {
            pushDialogue([{ speaker: 'player', text: tr.story.f5_clock_vault_need_gears, emotion: 'scared' }]);
          } else {
            sim.collectedIds.add(id);
            addItem('exit_key', 1);
            sim.unlockedFlags.add('exit_key_found');
            soundEngine.playSecretPassage();
            soundEngine.playBellToll();
            sim.shakeTimer = 0.7;
            sim.shakeIntensity = 8;
            pushDialogue([{ speaker: 'player', text: tr.story.f5_clock_vault_solved, emotion: 'determined' }]);
          }
          break;

        case 'f6_belfry_bell':
          if (sim.collectedIds.has(id)) {
            soundEngine.playBellToll();
            pushDialogue([{ speaker: 'narrator', text: tr.story.clock_info, emotion: 'scared' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.f6_bell_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'bell_123', actionId: 'bell_123' },
                  { labelKey: 'bell_317', actionId: 'bell_317' },
                  { labelKey: 'bell_731', actionId: 'bell_731' },
                ],
              },
            ]);
          }
          break;

        case 'trigger_rainbow_book': {
          const isEasyMain =
            !dlcChapter && !extraChapter && settings.difficulty === 'easy';
          if (!sim.rainbowBookSpawned) {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else if (!sim.unlockedFlags.has('secret_rainbow')) {
            sim.unlockedFlags.add('secret_rainbow');
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.6;
            sim.shakeIntensity = 4;
            if (isEasyMain) {
              sim.collectedIds.add('sec_phone_pedestal');
              addItem('cheat_smartphone', 1);
              onRecordProgressRef.current?.({
                secrets: ['secret_rainbow'],
                storyMilestones: ['easy_library_mystery'],
                smartphoneUnlocked: true,
              });
              pushDialogue([{ speaker: 'narrator', text: cTrans.easyAutoSmartphoneFound, emotion: 'determined' }]);
            } else {
              onRecordProgressRef.current?.({ secrets: ['secret_rainbow'] });
              pushDialogue([{ speaker: 'narrator', text: cTrans.rainbowBookFound, emotion: 'determined' }]);
            }
          } else if (isEasyMain && !hasItem('cheat_smartphone')) {
            sim.collectedIds.add('sec_phone_pedestal');
            addItem('cheat_smartphone', 1);
            soundEngine.playSecretPassage();
            onRecordProgressRef.current?.({
              secrets: ['secret_rainbow'],
              storyMilestones: ['easy_library_mystery'],
              smartphoneUnlocked: true,
            });
            pushDialogue([{ speaker: 'narrator', text: cTrans.easyAutoSmartphoneFound, emotion: 'determined' }]);
          } else {
            const room = ROOMS[sim.roomId];
            const secDoor = room.doors.find((d) => d.secretFlag === 'secret_rainbow');
            if (secDoor) enterRoom(secDoor);
          }
          break;
        }

        case 'pickup_smartphone': {
          if (!sim.collectedIds.has(id)) {
            sim.collectedIds.add(id);
            addItem('cheat_smartphone', 1);
            const isEasyMain =
              !dlcChapter && !extraChapter && settings.difficulty === 'easy';
            onRecordProgressRef.current?.({
              smartphoneUnlocked: true,
              ...(isEasyMain ? { storyMilestones: ['easy_library_mystery'] } : {}),
            });
            soundEngine.playSecretPassage();
            pushDialogue([{ speaker: 'player', text: cTrans.smartphoneFound, emotion: 'determined' }]);
          } else {
            setSmartphoneOpen(true);
          }
          break;
        }

        case 'infirmary_piano': {
          soundEngine.playPianoNotes();
          if (!sim.collectedIds.has(id)) {
            sim.collectedIds.add(id);
            addItem('lab_key', 1);
            pushDialogue([{ speaker: 'narrator', text: tr.story.piano_clue, emotion: 'relieved' }]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.piano_already, emotion: 'neutral' }]);
          }
          break;
        }

        case 'trigger_secret_1':
        case 'trigger_secret_2':
        case 'trigger_secret_3':
        case 'trigger_secret_4':
        case 'trigger_secret_5':
        case 'trigger_secret_6':
        case 'trigger_secret_7':
        case 'trigger_secret_8':
        case 'trigger_secret_9':
        case 'trigger_secret_10':
        case 'trigger_secret_11': {
          const flag = id.replace('trigger_', '');
          if (!sim.unlockedFlags.has(flag)) {
            sim.unlockedFlags.add(flag);
            sim.secretsFound.add(flag);
            onRecordProgressRef.current?.({ secrets: [flag] });
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_discovered, emotion: 'determined' }]);
          } else {
            const room = ROOMS[sim.roomId];
            const secDoor = room.doors.find((d) => d.secretFlag === flag);
            if (secDoor) enterRoom(secDoor);
          }
          break;
        }

        case 'main_gate_interact': {
          const seals =
            (hasItem('bronze_seal') ? 1 : 0) +
            (hasItem('silver_seal') ? 1 : 0) +
            (hasItem('gold_seal') ? 1 : 0);

          if (seals < 3) {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.need_seals.replace('{count}', String(seals)),
                emotion: 'scared',
              },
            ]);
          } else if (!hasItem('exit_key')) {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.need_exit_key,
                emotion: 'scared',
              },
            ]);
          } else {
            const purified = sim.unlockedFlags.has('altar_purified');
            const hasRibbon = hasItem('yumo_ribbon');
            const gateChoices = [
              { labelKey: 'open_main_gate_selfish', actionId: 'open_main_gate_selfish' },
              { labelKey: 'open_main_gate_sacrifice', actionId: 'open_main_gate_sacrifice' },
              ...(purified || hasRibbon
                ? [{ labelKey: 'open_main_gate_truth', actionId: 'open_main_gate_truth' }]
                : []),
              { labelKey: 'stay_explore', actionId: 'stay_explore' },
            ];
            pushDialogue([
              {
                speaker: 'player',
                text: purified ? tr.story.secret_ready_gate : tr.story.final_decision_prompt,
                emotion: 'determined',
                choices: gateChoices,
              },
            ]);
          }
          break;
        }

        case 'rooftop_door_interact': {
          if (!hasItem('crowbar')) {
            pushDialogue([{ speaker: 'player', text: tr.story.rooftop_locked, emotion: 'scared' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.rooftop_ready,
                emotion: 'determined',
                choices: [
                  { labelKey: 'open_rooftop', actionId: 'open_rooftop' },
                  { labelKey: 'stay_explore', actionId: 'stay_explore' },
                ],
              },
            ]);
          }
          break;
        }

        case 'crimson_door_interact': {
          pushDialogue([
            {
              speaker: 'stalker',
              text: tr.story.crimson_prompt,
              emotion: 'menacing',
              choices: [
                { labelKey: 'open_crimson_pact', actionId: 'open_crimson_pact' },
                { labelKey: 'stay_explore', actionId: 'stay_explore' },
              ],
            },
          ]);
          break;
        }

        case 'sanctuary_altar': {
          if (sim.unlockedFlags.has('altar_purified')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.altar_purified, emotion: 'relieved' }]);
            break;
          }
          const pages =
            (hasItem('diary_1') ? 1 : 0) +
            (hasItem('diary_2') ? 1 : 0) +
            (hasItem('diary_3') ? 1 : 0);
          if (!hasItem('foundation_relic') || pages < 3) {
            pushDialogue([
              {
                speaker: 'narrator',
                text: tr.story.altar_incomplete.replace('{pages}', String(pages)),
                emotion: 'scared',
              },
            ]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.altar_ready,
                emotion: 'determined',
                choices: [
                  { labelKey: 'purify_altar', actionId: 'purify_altar' },
                  { labelKey: 'stay_explore', actionId: 'stay_explore' },
                ],
              },
            ]);
          }
          break;
        }

        case 'inspect_desk':
          pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          break;
        case 'inspect_chalkboard':
          pushDialogue([{ speaker: 'narrator', text: tr.story.chalkboard, emotion: 'scared' }]);
          break;
        case 'inspect_skeleton':
          pushDialogue([{ speaker: 'narrator', text: tr.story.skeleton, emotion: 'panicked' }]);
          break;
        case 'inspect_mirror':
          if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
            sim.sanity = Math.max(0, sim.sanity - 5);
          }
          if (settings.difficulty === 'nightmare') {
            triggerNightmareIllusion(true);
          }
          pushDialogue([{ speaker: 'player', text: tr.story.mirror_scary, emotion: 'panicked' }]);
          break;
        case 'inspect_portrait':
          pushDialogue([{ speaker: 'narrator', text: tr.story.portrait_normal, emotion: 'scared' }]);
          break;
        case 'inspect_school_photos':
          pushDialogue([{ speaker: 'narrator', text: tr.story.atrium_photos, emotion: 'menacing' }]);
          break;
        case 'inspect_bulletin':
          pushDialogue([{ speaker: 'narrator', text: tr.story.bulletin, emotion: 'scared' }]);
          break;
        case 'inspect_clock':
          pushDialogue([{ speaker: 'narrator', text: tr.story.clock_info, emotion: 'scared' }]);
          break;
        case 'inspect_blinds':
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_blinds, emotion: 'neutral' }]);
          break;
        case 'inspect_computer':
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_computer, emotion: 'neutral' }]);
          break;
        case 'inspect_server_rack':
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_server_rack, emotion: 'neutral' }]);
          break;
        case 'inspect_copier':
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_copier, emotion: 'neutral' }]);
          break;
        case 'inspect_gym_hoop':
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_gym_hoop, emotion: 'neutral' }]);
          break;
        case 'inspect_gym_bleachers':
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_gym_bleachers, emotion: 'neutral' }]);
          break;
        case 'inspect_shower':
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_shower, emotion: 'neutral' }]);
          break;
        case 'inspect_locker_bench':
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_locker_bench, emotion: 'neutral' }]);
          break;
        case 'inspect_toppled_desk':
          soundEngine.playDeskCreak();
          if (!activeCheatsRef.current.has('infinite_sanity')) {
            sim.sanity = Math.max(0, sim.sanity - 2);
          }
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_toppled_desk, emotion: 'scared' }]);
          break;
        case 'inspect_fallen_backpack':
          soundEngine.playPaperRustle();
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_fallen_backpack, emotion: 'neutral' }]);
          break;
        case 'inspect_scratched_blackboard':
          soundEngine.playGhostWhisper();
          if (!activeCheatsRef.current.has('infinite_sanity')) {
            sim.sanity = Math.max(0, sim.sanity - 4);
          }
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_scratched_blackboard, emotion: 'panicked' }]);
          break;
        case 'inspect_scattered_papers':
          soundEngine.playPaperRustle();
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_scattered_papers, emotion: 'neutral' }]);
          break;
        case 'inspect_blood_handprints':
          soundEngine.playGhostWhisper();
          if (!activeCheatsRef.current.has('infinite_sanity')) {
            sim.sanity = Math.max(0, sim.sanity - 4);
          }
          pushDialogue([{ speaker: 'player', text: tr.story.inspect_blood_handprints, emotion: 'panicked' }]);
          break;
        case 'inspect_exit_sign':
          soundEngine.playLightTubeBuzz();
          pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_exit_sign, emotion: 'neutral' }]);
          break;
        case 'inspect_talisman_ward':
          soundEngine.playGhostWhisper();
          pushDialogue([{ speaker: 'player', text: tr.story.inspect_talisman_ward, emotion: 'scared' }]);
          break;
        case 'teachers_schedule_clue':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'narrator', text: tr.story.teachers_schedule_clue, emotion: 'determined' }]);
          break;
        case 'comp_terminal_clue':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'narrator', text: tr.story.comp_terminal_clue, emotion: 'scared' }]);
          break;
        case 'gym_scoreboard_clue':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'narrator', text: tr.story.gym_scoreboard_clue, emotion: 'determined' }]);
          break;
        case 'wc_mirror_clue':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'narrator', text: tr.story.wc_mirror_clue, emotion: 'scared' }]);
          break;
        case 'coded_locker_teachers':
          if (sim.unlockedFlags.has('coded_locker_teachers_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.coded_locker_already_open, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setLockerCodeModal({ id, code: '1984', hint: tr.story.coded_locker_teachers_prompt });
          }
          break;
        case 'coded_locker_comp':
          if (sim.unlockedFlags.has('coded_locker_comp_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.coded_locker_already_open, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setLockerCodeModal({ id, code: '0404', hint: tr.story.coded_locker_comp_prompt });
          }
          break;
        case 'coded_locker_gym':
          if (sim.unlockedFlags.has('coded_locker_gym_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.coded_locker_already_open, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setLockerCodeModal({ id, code: '7268', hint: tr.story.coded_locker_gym_prompt });
          }
          break;
        case 'coded_locker_wc':
          if (sim.unlockedFlags.has('coded_locker_wc_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.coded_locker_already_open, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setLockerCodeModal({ id, code: '0317', hint: tr.story.coded_locker_wc_prompt });
          }
          break;
        case 'secret_trigger_teachers':
        case 'secret_trigger_server':
        case 'secret_trigger_gym':
        case 'secret_trigger_wc': {
          const triggerMap: Record<string, { flag: string; text: string }> = {
            secret_trigger_teachers: { flag: 'secret_teachers_vault', text: tr.story.secret_trigger_teachers_open },
            secret_trigger_server: { flag: 'secret_server_room', text: tr.story.secret_trigger_server_open },
            secret_trigger_gym: { flag: 'secret_gym_storage', text: tr.story.secret_trigger_gym_open },
            secret_trigger_wc: { flag: 'secret_bathroom_duct', text: tr.story.secret_trigger_wc_open },
          };
          const meta = triggerMap[id];
          if (meta) {
            if (!sim.unlockedFlags.has(meta.flag)) {
              sim.unlockedFlags.add(meta.flag);
              sim.secretsFound.add(meta.flag);
              onRecordProgressRef.current?.({ secrets: [meta.flag] });
              soundEngine.playSecretPassage();
              sim.shakeTimer = 0.5;
              sim.shakeIntensity = 5;
              pushDialogue([{ speaker: 'narrator', text: meta.text, emotion: 'determined' }]);
            } else {
              const secDoor = ROOMS[sim.roomId].doors.find((d) => d.secretFlag === meta.flag);
              if (secDoor) enterRoom(secDoor);
            }
          }
          break;
        }
        case 'prof_coffee_pickup':
          if (!sim.collectedIds.has(id)) {
            grantPickup('cafeteria_coffee', id, true);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_coffee_station, emotion: 'neutral' }]);
          }
          break;
        case 'prof_bento_pickup':
          if (!sim.collectedIds.has(id)) {
            grantPickup('school_bento', id, true);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_fridge, emotion: 'neutral' }]);
          }
          break;
        case 'gym_snack_pickup':
          grantPickup('energy_snack', id, true);
          break;
        case 'wc_pill_pickup':
          grantPickup('calming_pill', id, true);
          break;
        case 'sec_prof_bento':
          grantPickup('school_bento', id, true);
          break;
        case 'sec_srv_snack':
          grantPickup('energy_snack', id, true);
          break;
        case 'sec_gym_coffee':
          grantPickup('cafeteria_coffee', id, true);
          break;
        case 'sec_wc_soda':
          grantPickup('vending_soda', id, true);
          break;
        case 'inspect_specimen':
          pushDialogue([{ speaker: 'narrator', text: tr.story.specimen, emotion: 'panicked' }]);
          break;
        case 'inspect_trophy':
          pushDialogue([{ speaker: 'narrator', text: tr.story.trophy, emotion: 'scared' }]);
          break;
        case 'inspect_fountain':
          pushDialogue([{ speaker: 'narrator', text: tr.story.fountain, emotion: 'scared' }]);
          break;
        case 'inspect_masks':
          pushDialogue([{ speaker: 'narrator', text: tr.story.masks_note, emotion: 'panicked' }]);
          break;

        // ================= DLC 1: A MALDIÇÃO DA LOIRA (20 PISOS) =================
        case 'ls_missing_posters':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_missing_posters, emotion: 'scared' }]);
          break;
        case 'ls_entrance_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'ls_newspaper_note':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_newspaper_note, emotion: 'scared' }]);
          break;
        case 'ls_corridor_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'ls_chalkboard_ritual':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_chalkboard_ritual, emotion: 'determined' }]);
          break;
        case 'ls_cls_nurse_key':
          grantPickup('ls_nurse_key', id);
          break;
        case 'ls_cls_note':
          grantPickup('ls_summoning_note', id);
          break;
        case 'ls_summon_circle':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_summon_circle, emotion: 'scared' }]);
          break;
        case 'ls_f1_bath_clue':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_f1_bath_clue, emotion: 'scared' }]);
          break;
        case 'ls_inf_salt':
          grantPickup('ls_consecrated_salt', id);
          break;
        case 'ls_inf_wing_key':
          grantPickup('ls_wing_key', id);
          break;
        case 'ls_inf_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'ls_lib_shard':
          grantPickup('ls_silver_shard', id);
          break;
        case 'ls_lib_lore':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_lib_lore, emotion: 'scared' }]);
          break;
        case 'ls_art_piano':
          soundEngine.playPianoNotes();
          if (!sim.collectedIds.has(id)) {
            sim.collectedIds.add(id);
            addItem('ls_black_candle', 1);
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'player', text: tr.story.ls_art_piano_candle, emotion: 'relieved' }]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.ls_art_piano_empty, emotion: 'neutral' }]);
          }
          break;
        case 'ls_art_f2_key':
          grantPickup('ls_f2_key', id);
          break;
        case 'ls_art_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'ls_f2_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'ls_f3_board':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_f3_board_text, emotion: 'scared' }]);
          break;
        case 'ls_f3_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'ls_lucy_talk':
          pushDialogue([{ speaker: 'lucy', text: tr.story.ls_lucy_f3_intro_3, emotion: 'relieved' }]);
          break;
        case 'ls_past_mirror_enter':
          soundEngine.playMirrorTransport();
          setMirrorFlash(true);
          window.setTimeout(() => setMirrorFlash(false), 750);
          sim.roomId = 'ls_past_memory';
          sim.playerX = ROOMS.ls_past_memory.spawnX * TILE_SIZE + TILE_SIZE / 2;
          sim.playerY = ROOMS.ls_past_memory.spawnY * TILE_SIZE + TILE_SIZE / 2;
          sim.isHiding = false;
          if (!sim.unlockedFlags.has('ls_past_visited')) {
            sim.unlockedFlags.add('ls_past_visited');
            pushDialogue([{ speaker: 'narrator', text: tr.story.ls_past_enter, emotion: 'scared' }]);
          }
          break;
        case 'ls_past_1':
        case 'ls_past_2':
        case 'ls_past_3':
        case 'ls_past_4': {
          const actNum = Number(id.replace('ls_past_', ''));
          if (actNum > 1 && !sim.unlockedFlags.has(`ls_past_${actNum - 1}_done`)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.ls_past_order, emotion: 'scared' }]);
            break;
          }
          sim.unlockedFlags.add(`ls_past_${actNum}_done`);
          setLsPastProgress((p) => Math.max(p, actNum));
          if (actNum === 3) {
            soundEngine.playThunderFlash();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 9;
          } else {
            soundEngine.playItemPickup();
          }
          if (actNum === 4) {
            sim.unlockedFlags.add('ls_past_ready_return');
            if (!sim.collectedIds.has('ls_lucy_ribbon_gift')) {
              sim.collectedIds.add('ls_lucy_ribbon_gift');
              addItem('ls_lucy_ribbon', 1);
            }
          }
          const echoKey = `ls_past_${actNum}`;
          pushDialogue([
            {
              speaker: actNum === 3 ? 'narrator' : 'lucy',
              text: tr.story[echoKey],
              emotion: actNum === 3 ? 'panicked' : actNum === 4 ? 'relieved' : 'scared',
            },
          ]);
          break;
        }
        case 'ls_past_mirror_return':
          if (!sim.unlockedFlags.has('ls_past_ready_return')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.ls_past_need_4, emotion: 'scared' }]);
          } else {
            soundEngine.playMirrorTransport();
            setMirrorFlash(true);
            window.setTimeout(() => setMirrorFlash(false), 750);
            sim.roomId = 'ls_library';
            sim.playerX = 11 * TILE_SIZE + TILE_SIZE / 2;
            sim.playerY = 3.8 * TILE_SIZE + TILE_SIZE / 2;
            sim.lucyX = 9.8 * TILE_SIZE;
            sim.lucyY = 3.8 * TILE_SIZE;
            sim.unlockedFlags.add('ls_past_revealed');
            sim.unlockedFlags.add('lucy_companion');
            sim.sanity = Math.min(100, sim.sanity + 20);
            sim.isHiding = false;
            pushDialogue([
              { speaker: 'narrator', text: tr.story.ls_past_return_1, emotion: 'relieved' },
              { speaker: 'lucy', text: tr.story.ls_past_return_2, emotion: 'determined' },
            ]);
          }
          break;
        case 'ls_f1_lab_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'ls_f1_lab_diary':
          if (!sim.unlockedFlags.has('ls_lab_diary_requested') || sim.collectedIds.has(id)) {
            break;
          }
          sim.collectedIds.add(id);
          addItem('ls_lab_diary', 1);
          soundEngine.playItemPickup();
          pushDialogue([
            { speaker: 'narrator', text: tr.story.ls_lab_diary_found_1, emotion: 'relieved' },
            { speaker: 'lucy', text: tr.story.ls_lab_diary_found_2, emotion: 'determined' },
          ]);
          break;
        case 'ls_diary_1_pickup':
        case 'ls_diary_2_pickup':
        case 'ls_diary_3_pickup':
        case 'ls_diary_4_pickup':
        case 'ls_diary_5_pickup':
        case 'ls_diary_6_pickup': {
          if (sim.collectedIds.has(id)) break;
          const idx = id.replace('ls_diary_', '').replace('_pickup', '');
          const itemKey = `ls_diary_${idx}` as ItemId;
          const storyKey = `ls_diary_${idx}_text`;
          sim.collectedIds.add(id);
          addItem(itemKey, 1);
          soundEngine.playItemPickup();
          pushDialogue([
            {
              speaker: 'player',
              text: tr.story.found_item.replace('{item}', tr.items[itemKey].name),
              emotion: 'relieved',
            },
            {
              speaker: 'narrator',
              text: tr.story[storyKey],
              emotion: 'scared',
            },
          ]);
          break;
        }
        case 'ls_f4_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'ls_blood_wall_345':
          soundEngine.playUiClick();
          sim.unlockedFlags.add('ls_saw_blood_345');
          pushDialogue([{ speaker: 'player', text: tr.story.ls_blood_wall_345_text, emotion: 'scared' }]);
          break;
        case 'trigger_ls_secret':
          if (!sim.unlockedFlags.has('ls_secret_stall')) {
            sim.unlockedFlags.add('ls_secret_stall');
            sim.secretsFound.add('ls_secret_stall');
            if (sim.secretsFound.size >= 5 && !sim.unlockedFlags.has('dlc_ls_5_secrets_recorded')) {
              sim.unlockedFlags.add('dlc_ls_5_secrets_recorded');
              onRecordProgressRef.current?.({ storyMilestones: ['dlc_ls_all_5_secrets'] });
            }
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_discovered, emotion: 'determined' }]);
          } else {
            const secDoor = ROOMS.ls_bathroom.doors.find((d) => d.secretFlag === 'ls_secret_stall');
            if (secDoor) enterRoom(secDoor);
          }
          break;
        case 'ls_secret_boots':
          grantPickup('quiet_boots', id);
          break;
        case 'ls_secret_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'ls_secret_log':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_secret_log, emotion: 'scared' }]);
          break;
        case 'trigger_ls_sec2':
          if (!sim.unlockedFlags.has('ls_sec_2')) {
            sim.unlockedFlags.add('ls_sec_2');
            sim.secretsFound.add('ls_sec_2');
            if (sim.secretsFound.size >= 5 && !sim.unlockedFlags.has('dlc_ls_5_secrets_recorded')) {
              sim.unlockedFlags.add('dlc_ls_5_secrets_recorded');
              onRecordProgressRef.current?.({ storyMilestones: ['dlc_ls_all_5_secrets'] });
            }
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_discovered, emotion: 'determined' }]);
          } else {
            const secDoor = ROOMS.ls_womens_bathroom.doors.find((d) => d.secretFlag === 'ls_sec_2');
            if (secDoor) enterRoom(secDoor);
          }
          break;
        case 'ls_sec2_amulet':
          grantPickup('amber_amulet', id);
          break;
        case 'ls_sec2_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'ls_f5_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'ls_f6_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'ls_f7_clock_puzzle':
          if (sim.unlockedFlags.has('ls_f7_solved')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.ls_f7_clock_solved, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.ls_f7_clock_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'ls_clock_0003', actionId: 'ls_clock_0003' },
                  { labelKey: 'ls_clock_0345', actionId: 'ls_clock_0345' },
                  { labelKey: 'ls_clock_1200', actionId: 'ls_clock_1200' },
                ],
              },
            ]);
          }
          break;
        case 'trigger_ls_sec3':
          if (!sim.unlockedFlags.has('ls_sec_3')) {
            sim.unlockedFlags.add('ls_sec_3');
            sim.secretsFound.add('ls_sec_3');
            if (sim.secretsFound.size >= 5 && !sim.unlockedFlags.has('dlc_ls_5_secrets_recorded')) {
              sim.unlockedFlags.add('dlc_ls_5_secrets_recorded');
              onRecordProgressRef.current?.({ storyMilestones: ['dlc_ls_all_5_secrets'] });
            }
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_discovered, emotion: 'determined' }]);
          } else {
            const secDoor = ROOMS.ls_f7_clock.doors.find((d) => d.secretFlag === 'ls_sec_3');
            if (secDoor) enterRoom(secDoor);
          }
          break;
        case 'ls_sec3_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'ls_sec3_note':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_sec3_note_text, emotion: 'determined' }]);
          break;
        case 'ls_f8_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'ls_f9_piano':
          soundEngine.playPianoNotes();
          sim.sanity = Math.min(100, sim.sanity + 10);
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_f9_piano_text, emotion: 'relieved' }]);
          break;
        case 'ls_f10_bell':
          soundEngine.playBellToll();
          sim.sanity = Math.min(100, sim.sanity + 8);
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_f10_bell_text, emotion: 'relieved' }]);
          break;
        case 'trigger_ls_sec4':
          if (!sim.unlockedFlags.has('ls_sec_4')) {
            sim.unlockedFlags.add('ls_sec_4');
            sim.secretsFound.add('ls_sec_4');
            if (sim.secretsFound.size >= 5 && !sim.unlockedFlags.has('dlc_ls_5_secrets_recorded')) {
              sim.unlockedFlags.add('dlc_ls_5_secrets_recorded');
              onRecordProgressRef.current?.({ storyMilestones: ['dlc_ls_all_5_secrets'] });
            }
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_discovered, emotion: 'determined' }]);
          } else {
            const secDoor = ROOMS.ls_f10_chapel.doors.find((d) => d.secretFlag === 'ls_sec_4');
            if (secDoor) enterRoom(secDoor);
          }
          break;
        case 'ls_sec4_rosary':
          grantPickup('blessed_rosary', id);
          break;
        case 'ls_sec4_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'ls_f11_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'ls_f12_chart':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_f12_chart_text, emotion: 'determined' }]);
          break;
        case 'ls_f12_star_puzzle':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.ls_f12_star_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'ls_star_crimson', actionId: 'ls_star_crimson' },
                  { labelKey: 'ls_star_pale', actionId: 'ls_star_pale' },
                  { labelKey: 'ls_star_mirror', actionId: 'ls_star_mirror' },
                ],
              },
            ]);
          }
          break;
        case 'ls_f13_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'ls_f14_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'ls_f15_note':
          pushDialogue([{ speaker: 'narrator', text: tr.story.ls_f15_note_text, emotion: 'determined' }]);
          break;
        case 'trigger_ls_sec5':
          if (!sim.unlockedFlags.has('ls_sec_5')) {
            sim.unlockedFlags.add('ls_sec_5');
            sim.secretsFound.add('ls_sec_5');
            if (sim.secretsFound.size >= 5 && !sim.unlockedFlags.has('dlc_ls_5_secrets_recorded')) {
              sim.unlockedFlags.add('dlc_ls_5_secrets_recorded');
              onRecordProgressRef.current?.({ storyMilestones: ['dlc_ls_all_5_secrets'] });
            }
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_discovered, emotion: 'determined' }]);
          } else {
            const secDoor = ROOMS.ls_f15_council.doors.find((d) => d.secretFlag === 'ls_sec_5');
            if (secDoor) enterRoom(secDoor);
          }
          break;
        case 'ls_sec5_cloak':
          grantPickup('shadow_cloak', id);
          break;
        case 'ls_sec5_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'ls_f16_breaker_puzzle':
          if (sim.unlockedFlags.has('ls_f16_solved')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.ls_f16_breaker_solved, emotion: 'relieved' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.ls_f16_breaker_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'ls_power_ritual', actionId: 'ls_power_ritual' },
                  { labelKey: 'ls_power_force', actionId: 'ls_power_force' },
                ],
              },
            ]);
          }
          break;
        case 'ls_f17_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'ls_f18_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'ls_f19_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'ls_f20_elevator_interact':
          if (!sim.unlockedFlags.has('ls_curse_broken')) {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'narrator', text: tr.story.ls_f20_elevator_locked, emotion: 'scared' }]);
          } else {
            const elevDoor = ROOMS.ls_f20_mirror_sanctum.doors.find(
              (d) => d.id === 'ls_f20_elevator_back'
            );
            if (elevDoor) {
              pushDialogue([{ speaker: 'player', text: tr.story.ls_f20_elevator_ready, emotion: 'relieved' }]);
              enterRoom(elevDoor);
            }
          }
          break;
        case 'ls_cursed_mirror_altar': {
          if (sim.unlockedFlags.has('ls_curse_broken')) {
            pushDialogue([{ speaker: 'player', text: tr.story.ls_mirror_already_broken, emotion: 'determined' }]);
            break;
          }
          const ritualCount =
            (hasItem('ls_consecrated_salt') ? 1 : 0) +
            (hasItem('ls_silver_shard') ? 1 : 0) +
            (hasItem('ls_black_candle') ? 1 : 0);
          if (ritualCount < 3) {
            soundEngine.playUiClick();
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.ls_mirror_need_items.replace('{count}', String(ritualCount)),
                emotion: 'scared',
              },
            ]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.ls_mirror_ready,
                emotion: 'determined',
                choices: [
                  { labelKey: 'banish_blonde_ghost', actionId: 'banish_blonde_ghost' },
                  { labelKey: 'stay_explore', actionId: 'stay_explore' },
                ],
              },
            ]);
          }
          break;
        }
        case 'ls_exit_gate':
          if (!sim.unlockedFlags.has('ls_curse_broken')) {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'player', text: tr.story.ls_gate_locked, emotion: 'scared' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.ls_gate_ready,
                emotion: 'determined',
                choices: [
                  { labelKey: 'escape_lake_street', actionId: 'escape_lake_street' },
                  { labelKey: 'stay_explore', actionId: 'stay_explore' },
                ],
              },
            ]);
          }
          break;
        case 'ls_f2_random_toilet_pistol':
          if (!sim.collectedIds.has('ls_f2_random_toilet_pistol')) {
            sim.collectedIds.add('ls_f2_random_toilet_pistol');
            addItem('ls_infinite_pistol', 1);
            soundEngine.playItemPickup();
            pushDialogue([
              { speaker: 'player', text: tr.story.ls_toilet_pistol_found, emotion: 'relieved' },
            ]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.ls_toilet_empty, emotion: 'neutral' }]);
          }
          break;
        case 'ls_nightmare_mirror_scare': {
          const roomDef = ROOMS[sim.roomId];
          const backAngle = sim.playerAngle + Math.PI;
          let bx = Math.max(
            TILE_SIZE * 1.4,
            Math.min((roomDef.width - 1.4) * TILE_SIZE, sim.playerX + Math.cos(backAngle) * 54)
          );
          let by = Math.max(
            TILE_SIZE * 1.4,
            Math.min((roomDef.height - 1.4) * TILE_SIZE, sim.playerY + Math.sin(backAngle) * 54)
          );
          if (isBlocked(sim.roomId, bx, by, 10)) {
            bx = sim.playerX;
            by = sim.playerY;
          }
          sim.illusionStalkerX = bx;
          sim.illusionStalkerY = by;
          sim.illusionTimer = 3.4;
          sim.illusionBehindMode = true;
          soundEngine.playMirrorWhisperScare();
          setMirrorFlash(true);
          window.setTimeout(() => setMirrorFlash(false), 260);
          sim.shakeTimer = 0.35;
          sim.shakeIntensity = 6;
          if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
            sim.sanity = Math.max(5, sim.sanity - 6);
          }
          showStatusNotice(tr.story.ls_mirror_behind_whisper, 3.2);
          break;
        }
        // ================= HISTÓRIA EXTRA: CAPÍTULO 1 — O PEDIDO DE YUMO =================
        case 'es_yumo_talk': {
          if (hasItem('es_curse_book')) {
            if (!sim.unlockedFlags.has('es_ending_sequence') && !sim.unlockedFlags.has('es_ending_pending')) {
              sim.unlockedFlags.add('es_ending_sequence');
              sim.unlockedFlags.add('es_ending_pending');
              sim.stalkerChasing = false;
              sim.stalkerMode = 'patrol';
              setInventory((prev) => prev.filter((item) => item.id !== 'es_curse_book'));
              soundEngine.playItemPickup();
              pushDialogue([
                { speaker: 'yumo', text: tr.story.es_yumo_deliver_1, emotion: 'relieved' },
                { speaker: 'yumo', text: tr.story.es_yumo_deliver_2, emotion: 'relieved' },
                { speaker: 'narrator', text: tr.story.es_bell_wake_1, emotion: 'neutral' },
                { speaker: 'player', text: tr.story.es_bell_wake_2, emotion: 'determined' },
              ]);
            }
          } else if (sim.unlockedFlags.has('es_lib_entrance_open')) {
            pushDialogue([{ speaker: 'yumo', text: tr.story.es_yumo_talk_hunting, emotion: 'scared' }]);
          } else {
            pushDialogue([{ speaker: 'yumo', text: tr.story.es_yumo_talk_wait, emotion: 'scared' }]);
          }
          break;
        }
        case 'es_lounge_bandage':
        case 'es_arch_bandage':
        case 'es_lib2_bandage':
        case 'es_lib4_bandage':
        case 'es_lib6_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'es_lounge_pill':
        case 'es_dorm_pill':
        case 'es_lib1_pill':
        case 'es_lib3_pill':
        case 'es_lib5_pill':
        case 'es_sec1_pill':
        case 'es_sec2_pill':
        case 'es_sec3_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'es_dorm_medkit':
        case 'es_sec1_medkit':
        case 'es_sec2_medkit':
        case 'es_lib6_medkit':
        case 'es_lib8_medkit':
        case 'es_tear_room_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'es_sec1_flashlight':
          grantPickup('tactical_flashlight', id);
          break;
        case 'es_sec2_boots':
          grantPickup('quiet_boots', id);
          break;
        case 'es_sec3_amulet':
          grantPickup('amber_amulet', id);
          break;
        case 'es_golden_ball_pickup':
          grantPickup('es_golden_ball', id);
          break;
        case 'es_first_victim_talk': {
          if (hasItem('es_golden_ball')) {
            sim.unlockedFlags.add('es_golden_ball_given');
            setInventory((prev) => prev.filter((item) => item.id !== 'es_golden_ball'));
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.4;
            sim.shakeIntensity = 4;
            pushDialogue([{ speaker: 'first_victim', text: tr.story.es_first_victim_accept, emotion: 'relieved' }]);
          } else {
            pushDialogue([{ speaker: 'first_victim', text: tr.story.es_first_victim_ask, emotion: 'menacing' }]);
          }
          break;
        }
        case 'es_tear_stone_pickup': {
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.es_tear_stone_empty, emotion: 'neutral' }]);
          } else {
            sim.collectedIds.add(id);
            addItem('es_tear_stone', 1);
            sim.hp = Math.min(100, sim.hp + 25);
            sim.sanity = Math.min(100, sim.sanity + 35);
            soundEngine.playItemPickup();
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.found_item.replace('{item}', tr.items.es_tear_stone.name),
                emotion: 'relieved',
              },
            ]);
          }
          break;
        }
        case 'es_arch_mechanism': {
          if (!sim.unlockedFlags.has('es_lib_entrance_open')) {
            sim.unlockedFlags.add('es_lib_entrance_open');
            sim.unlockedFlags.add('es_hunt_active');
            sim.stalkerRoom = 'es_lib_2';
            sim.stalkerX = 12 * TILE_SIZE;
            sim.stalkerY = 8 * TILE_SIZE;
            sim.stalkerMode = 'patrol';
            sim.stalkerPatrolTimer = 8;
            soundEngine.playSecretPassage();
            soundEngine.playThunderFlash();
            sim.shakeTimer = 0.65;
            sim.shakeIntensity = 7;
            pushDialogue([{ speaker: 'narrator', text: tr.story.es_arch_mechanism_open, emotion: 'determined' }]);
          } else {
            const libDoor = ROOMS.es_f3_archive_north.doors.find((d) => d.id === 'es_f3_to_lib');
            if (libDoor) enterRoom(libDoor);
          }
          break;
        }
        case 'es_trigger_secret_1':
        case 'es_trigger_secret_2':
        case 'es_trigger_secret_3': {
          const secNum = id.replace('es_trigger_secret_', '');
          const flag = `es_secret_${secNum}`;
          if (!sim.unlockedFlags.has(flag)) {
            sim.unlockedFlags.add(flag);
            sim.secretsFound.add(flag);
            onRecordProgressRef.current?.({ secrets: [flag] });
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_discovered, emotion: 'determined' }]);
          } else {
            const room = ROOMS[sim.roomId];
            const secDoor = room.doors.find((d) => d.secretFlag === flag);
            if (secDoor) enterRoom(secDoor);
          }
          break;
        }
        case 'es_lib2_key_pickup':
          grantPickup('es_lib_key_1', id);
          break;
        case 'es_lib3_clue':
          grantPickup('es_library_note', id);
          break;
        case 'es_lib5_riddle':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.es_lib5_riddle_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'es_riddle_9', actionId: 'es_riddle_9' },
                  { labelKey: 'es_riddle_6', actionId: 'es_riddle_6' },
                  { labelKey: 'es_riddle_3', actionId: 'es_riddle_3' },
                ],
              },
            ]);
          }
          break;
        case 'es_lever_a':
        case 'es_lever_b': {
          if (sim.unlockedFlags.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.es_lever_already, emotion: 'neutral' }]);
            break;
          }
          sim.unlockedFlags.add(id);
          if (sim.unlockedFlags.has('es_lever_a') && sim.unlockedFlags.has('es_lever_b')) {
            sim.unlockedFlags.add('es_lib7_open');
            soundEngine.playSecretPassage();
            soundEngine.playThunderFlash();
            sim.shakeTimer = 0.6;
            sim.shakeIntensity = 7;
            pushDialogue([{ speaker: 'player', text: tr.story.es_lever_both, emotion: 'relieved' }]);
          } else {
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'player', text: tr.story.es_lever_one, emotion: 'determined' }]);
          }
          break;
        }
        case 'es_lib8_quiz':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.es_lib8_quiz_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'es_quiz_curse', actionId: 'es_quiz_curse' },
                  { labelKey: 'es_quiz_shadow', actionId: 'es_quiz_shadow' },
                  { labelKey: 'es_quiz_clock', actionId: 'es_quiz_clock' },
                ],
              },
            ]);
          }
          break;
        case 'es_lib9_curse_book':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            sim.collectedIds.add(id);
            addItem('es_curse_book', 1);
            sim.unlockedFlags.add('es_book_taken');
            sim.unlockedFlags.add('es_hunt_active');
            sim.stalkerRoom = 'es_lib_8';
            sim.stalkerX = 16 * TILE_SIZE;
            sim.stalkerY = 8 * TILE_SIZE;
            sim.stalkerChasing = true;
            sim.stalkerMode = 'chase';
            sim.stalkerSuspicion = 100;
            sim.stalkerLastKnownRoom = 'es_lib_9';
            sim.stalkerLastKnownX = sim.playerX;
            sim.stalkerLastKnownY = sim.playerY;
            sim.shakeTimer = 0.85;
            sim.shakeIntensity = 11;
            soundEngine.playItemPickup();
            soundEngine.playChaseSting();
            soundEngine.playThunderFlash();
            pushDialogue([{ speaker: 'player', text: tr.story.es_curse_book_taken, emotion: 'panicked' }]);
          }
          break;
        // ================= HISTÓRIA EXTRA: CAPÍTULO 2 — DESAPARECIDO DE 1985 =================
        case 'es2_chained_gate':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_gate_chained, emotion: 'scared' }]);
          break;
        case 'es2_atrium_board':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_board_1985, emotion: 'neutral' }]);
          break;
        case 'es2_atrium_phone':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_phone_dead, emotion: 'scared' }]);
          break;
        case 'es2_cls_board_puzzle':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'sebastian',
                text: tr.story.es2_cls_board_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'es2_cls_oct_26', actionId: 'es2_cls_oct_26' },
                  { labelKey: 'es2_cls_mar_13', actionId: 'es2_cls_mar_13' },
                  { labelKey: 'es2_cls_jul_04', actionId: 'es2_cls_jul_04' },
                ],
              },
            ]);
          }
          break;
        case 'es2_diary_1_pickup':
        case 'es2_diary_2_pickup':
        case 'es2_diary_3_pickup':
        case 'es2_diary_4_pickup':
        case 'es2_diary_5_pickup':
        case 'es2_diary_6_pickup': {
          const num = id.replace('es2_diary_', '').replace('_pickup', '');
          const itemId = `es2_diary_${num}` as ItemId;
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            sim.collectedIds.add(id);
            addItem(itemId, 1);
            soundEngine.playItemPickup();
            pushDialogue([
              {
                speaker: 'sebastian',
                text: tr.story.found_item.replace('{item}', tr.items[itemId].name),
                emotion: 'relieved',
              },
              {
                speaker: 'narrator',
                text: tr.items[itemId].desc,
                emotion: 'scared',
              },
            ]);
          }
          break;
        }
        case 'es2_cls_bandage':
        case 'es2_boiler_bandage':
        case 'es2_sec2_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'es2_lib_pill':
        case 'es2_archive_pill':
        case 'es2_sec3_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'es2_sec1_medkit':
        case 'es2_attendance_medkit':
        case 'es2_inf_medkit':
        case 'es2_sec3_medkit':
        case 'es2_study_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'es2_sec1_boots':
          grantPickup('quiet_boots', id);
          break;
        case 'es2_sec1_note':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_sec1_note, emotion: 'scared' }]);
          break;
        case 'es2_attendance_records':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_attendance_records, emotion: 'scared' }]);
          break;
        case 'es2_valve_wheel_pickup':
          grantPickup('es2_valve_wheel', id);
          break;
        case 'es2_inf_register':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_inf_register_note, emotion: 'scared' }]);
          break;
        case 'es2_sec3_amulet':
          grantPickup('amber_amulet', id);
          break;
        case 'es2_sec2_rosary':
          grantPickup('blessed_rosary', id);
          break;
        case 'es2_boiler_panel': {
          if (sim.unlockedFlags.has('es2_boiler_solved')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else if (hasItem('es2_valve_wheel')) {
            sim.unlockedFlags.add('es2_boiler_solved');
            setInventory((prev) => prev.filter((item) => item.id !== 'es2_valve_wheel'));
            soundEngine.playSecretPassage();
            soundEngine.playThunderFlash();
            sim.shakeTimer = 0.6;
            sim.shakeIntensity = 6;
            pushDialogue([{ speaker: 'sebastian', text: tr.story.es2_boiler_solved, emotion: 'relieved' }]);
          } else {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'narrator', text: tr.story.es2_boiler_need_wheel, emotion: 'scared' }]);
          }
          break;
        }
        case 'es2_typewriter_puzzle':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'sebastian',
                text: tr.story.es2_tw_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'es2_tw_1984', actionId: 'es2_tw_1984' },
                  { labelKey: 'es2_tw_1972', actionId: 'es2_tw_1972' },
                  { labelKey: 'es2_tw_1990', actionId: 'es2_tw_1990' },
                ],
              },
            ]);
          }
          break;
        case 'es2_janitor_cart_inspect':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_janitor_cart_note, emotion: 'scared' }]);
          break;
        case 'es2_janitor_board':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_janitor_board_note, emotion: 'scared' }]);
          break;
        case 'es2_director_desk':
          grantPickup('es2_f2_key', id);
          break;
        case 'es2_director_phone':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_dir_phone_whisper, emotion: 'scared' }]);
          break;
        case 'es2_f2_board':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es2_f2_board_note, emotion: 'scared' }]);
          break;
        case 'es2_f3_key_pickup':
          grantPickup('es2_f3_key', id);
          break;
        case 'es2_escape_window': {
          const hasAllDiaries =
            hasItem('es2_diary_1') &&
            hasItem('es2_diary_2') &&
            hasItem('es2_diary_3') &&
            hasItem('es2_diary_4') &&
            hasItem('es2_diary_5') &&
            hasItem('es2_diary_6');
          if (hasAllDiaries) {
            if (!sim.unlockedFlags.has('es2_window_ending_pending')) {
              sim.unlockedFlags.add('es2_window_ending_pending');
              sim.stalkerChasing = false;
              sim.stalkerMode = 'patrol';
              soundEngine.playSecretPassage();
              soundEngine.playDoorCreak();
              pushDialogue([
                { speaker: 'sebastian', text: tr.story.es2_window_escape_1, emotion: 'determined' },
                { speaker: 'narrator', text: tr.story.es2_window_escape_2, emotion: 'relieved' },
              ]);
            }
          } else {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'sebastian', text: tr.story.es2_window_stuck, emotion: 'scared' }]);
          }
          break;
        }
        case 'es2_trigger_secret_1':
        case 'es2_trigger_secret_2':
        case 'es2_trigger_secret_3':
        case 'es2_trigger_secret_4': {
          const secNum = id.replace('es2_trigger_secret_', '');
          const flag = `es2_secret_${secNum}`;
          if (!sim.unlockedFlags.has(flag)) {
            sim.unlockedFlags.add(flag);
            sim.secretsFound.add(flag);
            onRecordProgressRef.current?.({ secrets: [flag] });
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_discovered, emotion: 'determined' }]);
          } else {
            const room = ROOMS[sim.roomId];
            const secDoor = room.doors.find((d) => d.secretFlag === flag);
            if (secDoor) enterRoom(secDoor);
          }
          break;
        }
        // --- Extra Story Ch. 4 (Ano de 1984 · Mateus) ---
        case 'es4_board_puzzle':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'mateus_1984',
                text: tr.story.es4_board_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'es4_board_1979', actionId: 'es4_board_1979' },
                  { labelKey: 'es4_board_1984', actionId: 'es4_board_1984' },
                  { labelKey: 'es4_board_1988', actionId: 'es4_board_1988' },
                ],
              },
            ]);
          }
          break;
        case 'es4_cls_ledger':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es4_cls_ledger, emotion: 'scared' }]);
          break;
        case 'es4_cls_bandage':
        case 'es4_basement_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'es4_arch_pill':
        case 'es4_sec1_pill':
        case 'es4_art_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'es4_sec1_boots':
          grantPickup('quiet_boots', id);
          break;
        case 'es4_sec1_diary':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            sim.collectedIds.add(id);
            addItem('es4_diary_note', 1);
            soundEngine.playItemPickup();
            pushDialogue([
              {
                speaker: 'mateus_1984',
                text: tr.story.found_item.replace('{item}', tr.items.es4_diary_note.name),
                emotion: 'relieved',
              },
              { speaker: 'narrator', text: tr.story.es4_vestry_journal, emotion: 'scared' },
              { speaker: 'narrator', text: tr.items.es4_diary_note.desc, emotion: 'scared' },
            ]);
          }
          break;
        case 'es4_trigger_secret_1':
        case 'es4_trigger_secret_3': {
          const secNum = id.replace('es4_trigger_secret_', '');
          const flag = `es4_secret_${secNum}`;
          if (!sim.unlockedFlags.has(flag)) {
            sim.unlockedFlags.add(flag);
            sim.secretsFound.add(flag);
            onRecordProgressRef.current?.({ secrets: [flag] });
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_discovered, emotion: 'determined' }]);
          } else {
            const room = ROOMS[sim.roomId];
            const secDoor = room.doors.find((d) => d.secretFlag === flag);
            if (secDoor) enterRoom(secDoor);
          }
          break;
        }
        case 'es4_director_portrait': {
          if (!sim.unlockedFlags.has('es4_secret_2')) {
            sim.unlockedFlags.add('es4_secret_2');
            sim.unlockedFlags.add('es4_portrait_seen');
            sim.secretsFound.add('es4_secret_2');
            onRecordProgressRef.current?.({ secrets: ['es4_secret_2'] });
            soundEngine.playSecretPassage();
            soundEngine.playThunderFlash();
            sim.shakeTimer = 0.7;
            sim.shakeIntensity = 7;
            pushDialogue([
              { speaker: 'mateus_1984', text: tr.story.es4_portrait_witness_1, emotion: 'panicked' },
              { speaker: 'narrator', text: tr.story.es4_portrait_witness_2, emotion: 'menacing' },
              { speaker: 'mateus_1984', text: tr.story.es4_portrait_witness_3, emotion: 'determined' },
            ]);
          } else {
            const secDoor = ROOMS[sim.roomId].doors.find((d) => d.secretFlag === 'es4_secret_2');
            if (secDoor) enterRoom(secDoor);
          }
          break;
        }
        case 'es4_director_desk': {
          if (!sim.unlockedFlags.has('es4_portrait_seen')) {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'mateus_1984', text: tr.story.es4_dir_desk_locked, emotion: 'determined' }]);
          } else if (!sim.collectedIds.has(id)) {
            sim.collectedIds.add(id);
            addItem('es4_basement_key', 1);
            addItem('medkit', 1, true);
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'mateus_1984', text: tr.story.es4_dir_desk_found, emotion: 'relieved' }]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          }
          break;
        }
        case 'es4_oratory_shrine':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es4_oratory_shrine, emotion: 'determined' }]);
          break;
        case 'es4_sec2_amulet':
          grantPickup('amber_amulet', id);
          break;
        case 'es4_basement_ritual': {
          if (sim.unlockedFlags.has('es4_watcher_awakened')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'night_guard',
                text: tr.story.es4_basement_ritual_prompt,
                emotion: 'scared',
                choices: [
                  { labelKey: 'es4_seq_csm', actionId: 'es4_seq_csm' },
                  { labelKey: 'es4_seq_mcs', actionId: 'es4_seq_mcs' },
                  { labelKey: 'es4_seq_smc', actionId: 'es4_seq_smc' },
                ],
              },
            ]);
          }
          break;
        }
        case 'es4_f2_board':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es4_f2_board_note, emotion: 'scared' }]);
          break;
        case 'es4_f2_masks_puzzle':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'mateus_1984',
                text: tr.story.es4_f2_masks_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'es4_mask_137', actionId: 'es4_mask_137' },
                  { labelKey: 'es4_mask_317', actionId: 'es4_mask_317' },
                  { labelKey: 'es4_mask_713', actionId: 'es4_mask_713' },
                ],
              },
            ]);
          }
          break;
        case 'es4_f3_clue':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es4_f3_clue_note, emotion: 'determined' }]);
          break;
        case 'es4_f3_fountain':
          if (sim.unlockedFlags.has('es4_f3_fountain_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setEs4CodeModalOpen(true);
          }
          break;
        case 'es4_sanctum_note':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es4_sanctum_note, emotion: 'determined' }]);
          break;
        case 'es4_sec3_rosary':
          grantPickup('blessed_rosary', id);
          break;
        case 'es4_sec3_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'es4_great_mirror':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            pushDialogue([
              {
                speaker: 'narrator',
                text: tr.story.es4_mirror_prompt,
                emotion: 'scared',
                choices: [
                  { labelKey: 'es4_mirror_stay', actionId: 'es4_mirror_stay' },
                  { labelKey: 'es4_mirror_curse', actionId: 'es4_mirror_curse' },
                  { labelKey: 'es4_mirror_future', actionId: 'es4_mirror_future' },
                ],
              },
            ]);
          }
          break;
        case 'es4_final_gate':
          if (!hasItem('es4_gate_seal')) {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'mateus_1984', text: tr.story.es4_gate_locked_early, emotion: 'scared' }]);
          } else if (!sim.unlockedFlags.has('es4_death_ending_pending')) {
            sim.unlockedFlags.add('es4_death_ending_pending');
            sim.stalkerChasing = false;
            sim.stalkerMode = 'patrol';
            soundEngine.playDoorCreak();
            soundEngine.playThunderFlash();
            soundEngine.playChaseSting();
            sim.shakeTimer = 0.85;
            sim.shakeIntensity = 9;
            pushDialogue([
              { speaker: 'narrator', text: tr.story.es4_final_gate_1, emotion: 'relieved' },
              { speaker: 'mateus_1984', text: tr.story.es4_final_gate_2, emotion: 'relieved' },
              { speaker: 'janitor', text: tr.story.es4_final_gate_3, emotion: 'menacing' },
              { speaker: 'narrator', text: tr.story.es4_final_gate_4, emotion: 'hurt' },
            ]);
          }
          break;
        // ================= HISTÓRIA EXTRA: CAPÍTULO 4 — A MUDANÇA =================
        case 'es5_lake_flyer':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es5_lake_flyer, emotion: 'determined' }]);
          break;
        case 'es5_yumo_sword_talk': {
          if (!sim.unlockedFlags.has('es5_sword_scene_done')) {
            sim.unlockedFlags.add('es5_sword_scene_done');
            sim.unlockedFlags.add('es5_duel_modal_pending');
            addItem('es5_purifying_sword', 1);
            soundEngine.playItemPickup();
            pushDialogue([
              { speaker: 'yumo', text: tr.story.es5_yumo_sword_1, emotion: 'determined' },
              { speaker: 'yumo', text: tr.story.es5_yumo_sword_2, emotion: 'determined' },
              { speaker: 'player', text: tr.story.es5_yumo_sword_3, emotion: 'determined' },
            ]);
          }
          break;
        }
        case 'es5_home_window':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es5_home_window, emotion: 'relieved' }]);
          break;
        case 'es5_home_boxes':
          pushDialogue([{ speaker: 'narrator', text: tr.story.es5_home_boxes, emotion: 'relieved' }]);
          break;
        case 'es5_keepsake_box':
          if (!sim.collectedIds.has(id)) {
            sim.collectedIds.add(id);
            addItem('es5_keepsake', 1);
            sim.secretsFound.add('es5_secret_1');
            onRecordProgressRef.current?.({ secrets: ['es5_secret_1'] });
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'narrator', text: tr.story.es5_keepsake_found, emotion: 'relieved' }]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.es5_home_boxes, emotion: 'relieved' }]);
          }
          break;
        case 'es5_mother_talk':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'mother', text: tr.story.es5_mother_wait, emotion: 'relieved' }]);
          break;
        case 'es5_car_depart':
          if (!sim.unlockedFlags.has('es5_car_ending_pending')) {
            sim.unlockedFlags.add('es5_car_ending_pending');
            soundEngine.playCarDeparture();
            pushDialogue([
              { speaker: 'narrator', text: tr.story.es5_car_depart_1, emotion: 'relieved' },
              { speaker: 'player', text: tr.story.es5_car_depart_2, emotion: 'determined' },
            ]);
          }
          break;
        case 'rc_coffin_altar': {
          const carriedParts = RED_CURSE_BODY_PARTS.filter((partId) => hasItem(partId));
          if (carriedParts.length > 0) {
            carriedParts.forEach((p) => sim.rcPlacedParts.add(p));
            setRcPlacedParts(Array.from(sim.rcPlacedParts));
            setInventory((prev) => prev.filter((item) => !carriedParts.includes(item.id)));
            soundEngine.playSecretPassage();
            const total = sim.rcPlacedParts.size;
            if (total >= 6) {
              sim.unlockedFlags.add('rc_dlc2_ending_pending');
              sim.stalkerChasing = false;
              sim.stalkerMode = 'patrol';
              sim.stalkerSuspicion = 0;
              soundEngine.playBellToll();
              pushDialogue([
                { speaker: 'narrator', text: tr.story.rc_coffin_complete_1, emotion: 'determined' },
                { speaker: 'narrator', text: tr.story.rc_coffin_complete_2, emotion: 'relieved' },
              ]);
            } else {
              pushDialogue([
                {
                  speaker: 'player',
                  text: tr.story.rc_coffin_need_parts
                    .replace('{added}', String(carriedParts.length))
                    .replace('{total}', String(total))
                    .replace('{missing}', String(6 - total)),
                  emotion: 'determined',
                },
              ]);
            }
          } else if (sim.rcPlacedParts.size > 0) {
            pushDialogue([
              {
                speaker: 'narrator',
                text: tr.story.rc_coffin_placed_some.replace('{total}', String(sim.rcPlacedParts.size)),
                emotion: 'neutral',
              },
            ]);
          } else {
            pushDialogue([
              {
                speaker: 'narrator',
                text: tr.story.rc_coffin_status.replace('{count}', '0'),
                emotion: 'neutral',
              },
            ]);
          }
          break;
        }
        case 'rc_pickup_left_arm':
        case 'rc_pickup_left_leg':
        case 'rc_pickup_torso':
        case 'rc_pickup_right_leg':
        case 'rc_pickup_right_arm':
        case 'rc_pickup_head': {
          const partMeta = RC_PART_PICKUPS[id];
          if (!partMeta) break;
          if (sim.rcPlacedParts.has(partMeta.itemId)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.rc_part_already_placed, emotion: 'neutral' }]);
            break;
          }
          if (sim.collectedIds.has(id) || hasItem(partMeta.itemId)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
            break;
          }
          sim.collectedIds.add(id);
          addItem(partMeta.itemId, 1);
          soundEngine.playItemPickup();
          sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 78);
          sim.stalkerLastKnownRoom = sim.roomId;
          sim.stalkerLastKnownX = sim.playerX;
          sim.stalkerLastKnownY = sim.playerY;
          if (
            sim.stalkerRoom !== sim.roomId &&
            !sim.stalkerFollowRoom &&
            !activeCheatsRef.current.has('freeze_stalker') &&
            !activeCheatsRef.current.has('repel_stalker') &&
            Math.random() < 0.45
          ) {
            showStatusNotice(tr.story.rc_red_girl_ambush, 2.8);
            sim.stalkerFollowRoom = sim.roomId;
            sim.stalkerFollowTimer = 3.2;
            const rDef = ROOMS[sim.roomId];
            sim.stalkerFollowSpawnX = rDef.spawnX * TILE_SIZE + TILE_SIZE / 2;
            sim.stalkerFollowSpawnY = rDef.spawnY * TILE_SIZE + TILE_SIZE / 2;
          }
          pushDialogue([
            {
              speaker: 'player',
              text: tr.story.rc_part_picked.replace('{part}', tr.items[partMeta.itemId].name),
              emotion: 'determined',
            },
          ]);
          break;
        }
        case 'rc_pool_key_spot':
          grantPickup('rc_pool_key', id);
          break;
        case 'rc_rooftop_key_spot':
          grantPickup('rc_rooftop_key', id);
          break;
        case 'rc_chapel_pill':
        case 'rc_lab_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'rc_gym_bandage':
        case 'rc_sec1_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'rc_inf_medkit':
        case 'rc_roof_medkit':
        case 'rc_sec3_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'rc_sec1_amulet':
          grantPickup('amber_amulet', id);
          break;
        case 'rc_sec2_boots':
          grantPickup('quiet_boots', id);
          break;
        case 'rc_sec3_cloak':
          grantPickup('shadow_cloak', id);
          break;
        case 'rc_sec2_note':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            sim.collectedIds.add(id);
            addItem('rc_old_note', 1);
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'narrator', text: tr.story.rc_old_note_read, emotion: 'neutral' }]);
          }
          break;
        case 'rc_corr_board':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'narrator', text: tr.story.rc_corr_board_text, emotion: 'neutral' }]);
          break;
        case 'rc_lib_clue':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'narrator', text: tr.story.rc_lib_clue_text, emotion: 'neutral' }]);
          break;
        case 'rc_trigger_secret_1':
        case 'rc_trigger_secret_2':
        case 'rc_trigger_secret_3': {
          const secNum = id === 'rc_trigger_secret_1' ? 1 : id === 'rc_trigger_secret_2' ? 2 : 3;
          const secFlag = `rc_secret_${secNum}`;
          if (!sim.unlockedFlags.has(secFlag)) {
            sim.unlockedFlags.add(secFlag);
            sim.secretsFound.add(secFlag);
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.45;
            sim.shakeIntensity = 5;
            if (
              ['rc_secret_1', 'rc_secret_2', 'rc_secret_3'].every((s) => sim.secretsFound.has(s)) &&
              !sim.unlockedFlags.has('dlc_rc_3_secrets_recorded')
            ) {
              sim.unlockedFlags.add('dlc_rc_3_secrets_recorded');
              onRecordProgressRef.current?.({ storyMilestones: ['dlc_rc_all_3_secrets'] });
            }
            const secMsg =
              secNum === 1
                ? tr.story.rc_secret_1_open
                : secNum === 2
                  ? tr.story.rc_secret_2_open
                  : tr.story.rc_secret_3_open;
            pushDialogue([{ speaker: 'narrator', text: secMsg, emotion: 'relieved' }]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_already_open, emotion: 'neutral' }]);
          }
          break;
        }
        case 'fg_puppet_screen':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'fg_puppet', text: tr.story.fg_puppet_tv_hint, emotion: 'menacing' }]);
          break;
        case 'fg_foyer_board':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'narrator', text: tr.story.fg_foyer_board, emotion: 'neutral' }]);
          break;
        case 'fg_foyer_bandage':
        case 'fg_lab_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'fg_trial1_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'fg_sec1_medkit':
        case 'fg_teacher_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'fg_sec1_wire_cutters':
          grantPickup('fg_wire_cutters', id);
          break;
        case 'fg_sec2_master_valve':
          grantPickup('fg_master_valve', id);
          break;
        case 'fg_sec3_antidote':
          grantPickup('fg_antidote_kit', id);
          break;
        case 'fg_sec2_janitor_receipt':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            sim.collectedIds.add(id);
            addItem('fg_janitor_clue', 1);
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'narrator', text: tr.story.fg_sec2_receipt_read, emotion: 'scared' }]);
          }
          break;
        case 'fg_sec3_janitor_badge':
          if (sim.collectedIds.has(id)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            sim.collectedIds.add(id);
            addItem('fg_janitor_clue', 1);
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'narrator', text: tr.story.fg_sec3_badge_read, emotion: 'panicked' }]);
          }
          break;
        case 'fg_disarm_wire_west':
        case 'fg_disarm_wire_base':
        case 'fg_disarm_wire_east':
        case 'fg_disarm_wire_gym':
          if (sim.unlockedFlags.has(id)) break;
          if (hasItem('fg_wire_cutters')) {
            sim.unlockedFlags.add(id);
            soundEngine.playItemPickup();
            pushDialogue([{ speaker: 'player', text: tr.story.fg_wire_disarmed, emotion: 'relieved' }]);
          } else {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'player', text: tr.story.fg_need_cutters_wire, emotion: 'scared' }]);
          }
          break;
        case 'fg_trigger_secret_1':
        case 'fg_trigger_secret_2':
        case 'fg_trigger_secret_3': {
          const secNum = id === 'fg_trigger_secret_1' ? 1 : id === 'fg_trigger_secret_2' ? 2 : 3;
          const secFlag = `fg_secret_${secNum}`;
          if (!sim.unlockedFlags.has(secFlag)) {
            sim.unlockedFlags.add(secFlag);
            sim.secretsFound.add(secFlag);
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.45;
            sim.shakeIntensity = 5;
            const secMsg =
              secNum === 1
                ? tr.story.fg_secret_1_open
                : secNum === 2
                  ? tr.story.fg_secret_2_open
                  : tr.story.fg_secret_3_open;
            pushDialogue([{ speaker: 'narrator', text: secMsg, emotion: 'relieved' }]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_already_open, emotion: 'neutral' }]);
          }
          break;
        }
        case 'fg_lab_valve_mount':
          if (sim.unlockedFlags.has('fg_gas_valve_mounted')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else if (hasItem('fg_master_valve')) {
            sim.unlockedFlags.add('fg_gas_valve_mounted');
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.35;
            sim.shakeIntensity = 4;
            pushDialogue([{ speaker: 'player', text: tr.story.fg_lab_valve_placed, emotion: 'relieved' }]);
          } else {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'player', text: tr.story.fg_lab_need_valve, emotion: 'scared' }]);
          }
          break;
        case 'fg_trial_1_hostages':
          if (sim.unlockedFlags.has('fg_trial_1_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.fg_trial_done, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setSawPuzzleTrial('acid_wires');
          }
          break;
        case 'fg_trial_2_hostages':
          if (sim.unlockedFlags.has('fg_trial_2_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.fg_trial_done, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setSawPuzzleTrial('pendulum_code');
          }
          break;
        case 'fg_trial_3_hostages':
          if (sim.unlockedFlags.has('fg_trial_3_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.fg_trial_done, emotion: 'neutral' }]);
          } else if (!sim.unlockedFlags.has('fg_gas_valve_mounted')) {
            soundEngine.playUiClick();
            pushDialogue([{ speaker: 'player', text: tr.story.fg_trial3_need_valve, emotion: 'scared' }]);
          } else {
            soundEngine.playUiClick();
            setSawPuzzleTrial('gas_valves');
          }
          break;
        case 'fg_trial_4_hostages':
          if (sim.unlockedFlags.has('fg_trial_4_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.fg_trial_done, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setSawPuzzleTrial('gym_gears');
          }
          break;
        case 'fg_trial_5_teacher':
          if (sim.unlockedFlags.has('fg_trial_5_done')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.fg_trial_done, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setSawPuzzleTrial('teacher_collar');
          }
          break;
        case 'fg_exit_gate': {
          const saved = getFgSavedCount(sim.unlockedFlags);
          if (saved < 11) {
            soundEngine.playUiClick();
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.fg_exit_locked_early.replace('{saved}', String(saved)),
                emotion: 'scared',
              },
            ]);
          } else {
            soundEngine.playStartBell();
            pushDialogue([
              {
                speaker: 'narrator',
                text: tr.story.fg_exit_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'fg_choose_escape', actionId: 'fg_choose_escape' },
                  { labelKey: 'fg_choose_stay', actionId: 'fg_choose_stay' },
                ],
              },
            ]);
          }
          break;
        }
        case 'fg_confront_killer':
          if (
            sim.unlockedFlags.has('fg_ending_arrested') ||
            sim.unlockedFlags.has('fg_fighter_pending')
          ) {
            break;
          }
          sim.unlockedFlags.add('fg_killer_unmasked');
          sim.unlockedFlags.add('fg_fighter_pending');
          sim.stalkerChasing = false;
          sim.stalkerMode = 'patrol';
          soundEngine.playChaseSting();
          soundEngine.playThunderFlash();
          sim.shakeTimer = 0.7;
          sim.shakeIntensity = 9;
          pushDialogue([
            { speaker: 'narrator', text: tr.story.fg_unmask_1, emotion: 'panicked' },
            {
              speaker: 'player',
              text: tr.story.fg_unmask_2.replace('{name}', profileRef.current.name),
              emotion: 'panicked',
            },
            { speaker: 'janitor', text: tr.story.fg_unmask_3, emotion: 'menacing' },
            { speaker: 'narrator', text: tr.story.fg_unmask_4, emotion: 'determined' },
          ]);
          break;
        case 'wl_foyer_board':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'narrator', text: tr.story.wl_foyer_board, emotion: 'neutral' }]);
          break;
        case 'wl_sanctum_door_seal': {
          const talCnt = getWlTalismansCount(inventoryRef.current);
          if (talCnt >= 4) {
            sim.unlockedFlags.add('wl_sanctum_unlocked');
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.45;
            sim.shakeIntensity = 5;
            pushDialogue([{ speaker: 'player', text: tr.story.wl_sanctum_unlocked, emotion: 'relieved' }]);
          } else {
            soundEngine.playUiClick();
            pushDialogue([
              {
                speaker: 'player',
                text: tr.story.wl_need_4_talismans.replace('{count}', String(talCnt)),
                emotion: 'scared',
              },
            ]);
          }
          break;
        }
        case 'wl_foyer_bandage':
        case 'wl_wing2_bandage':
          grantPickup('bandage', id, true);
          break;
        case 'wl_wing1_pill':
        case 'wl_sec2_pill':
          grantPickup('calming_pill', id, true);
          break;
        case 'wl_inf_medkit':
        case 'wl_sec1_medkit':
        case 'wl_sec3_medkit':
          grantPickup('medkit', id, true);
          break;
        case 'wl_sec1_palette_knife':
          grantPickup('wl_palette_knife', id);
          break;
        case 'wl_sec2_boots':
          grantPickup('quiet_boots', id);
          break;
        case 'wl_auditorium_boiler_key':
          grantPickup('wl_boiler_key', id);
          break;
        case 'wl_sketchbook_clue':
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'player', text: tr.story.wl_sketch_clue_text, emotion: 'determined' }]);
          break;
        case 'wl_pickup_page_1':
        case 'wl_pickup_page_2':
        case 'wl_pickup_page_3':
        case 'wl_pickup_page_4': {
          const pageItemId: ItemId =
            id === 'wl_pickup_page_1'
              ? 'wl_diary_page_1'
              : id === 'wl_pickup_page_2'
                ? 'wl_diary_page_2'
                : id === 'wl_pickup_page_3'
                  ? 'wl_diary_page_3'
                  : 'wl_diary_page_4';
          if (sim.collectedIds.has(id) || hasItem(pageItemId)) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          } else {
            sim.collectedIds.add(id);
            addItem(pageItemId, 1);
            soundEngine.playItemPickup();
            const newPages = Math.min(4, getWlDiaryPagesCount(inventoryRef.current) + 1);
            pushDialogue([
              {
                speaker: 'wl_milita',
                text: tr.story.wl_diary_page_found.replace('{count}', String(newPages)),
                emotion: 'relieved',
              },
            ]);
          }
          break;
        }
        case 'wl_trigger_secret_1':
        case 'wl_trigger_secret_2':
        case 'wl_trigger_secret_3': {
          const secNum = id === 'wl_trigger_secret_1' ? 1 : id === 'wl_trigger_secret_2' ? 2 : 3;
          const secFlag = `wl_secret_${secNum}`;
          if (!sim.unlockedFlags.has(secFlag)) {
            sim.unlockedFlags.add(secFlag);
            sim.secretsFound.add(secFlag);
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.45;
            sim.shakeIntensity = 5;
            onRecordProgressRef.current?.({ secrets: [secFlag] });
            const secMsg =
              secNum === 1
                ? tr.story.wl_secret_1_open
                : secNum === 2
                  ? tr.story.wl_secret_2_open
                  : tr.story.wl_secret_3_open;
            pushDialogue([{ speaker: 'narrator', text: secMsg, emotion: 'relieved' }]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.secret_already_open, emotion: 'neutral' }]);
          }
          break;
        }
        case 'wl_art_padlock_puzzle':
          if (sim.unlockedFlags.has('wl_sketch_digits_done') || hasItem('wl_art_key')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.wl_trial_already_done, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setWhiteDayPuzzleTrial('sketch_digits');
          }
          break;
        case 'wl_wood_altar':
          if (sim.unlockedFlags.has('wl_seal_wood') || hasItem('wl_talisman_wood')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.wl_trial_already_done, emotion: 'neutral' }]);
          } else {
            sim.unlockedFlags.add('wl_seal_wood');
            addItem('wl_talisman_wood', 1);
            soundEngine.playSecretPassage();
            soundEngine.playItemPickup();
            sim.shakeTimer = 0.35;
            sim.shakeIntensity = 4;
            const hasAllOther =
              hasItem('wl_talisman_earth') &&
              hasItem('wl_talisman_water') &&
              hasItem('wl_talisman_fire');
            if (hasAllOther) {
              sim.unlockedFlags.add('wl_sanctum_unlocked');
            }
            const lines: DialogueLine[] = [
              { speaker: 'player', text: tr.story.wl_trial_wood_done, emotion: 'relieved' },
            ];
            if (hasAllOther) {
              lines.push({ speaker: 'narrator', text: tr.story.wl_sanctum_unlocked, emotion: 'relieved' });
            }
            pushDialogue(lines);
          }
          break;
        case 'wl_earth_puzzle':
          if (sim.unlockedFlags.has('wl_seal_earth') || hasItem('wl_talisman_earth')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.wl_trial_already_done, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setWhiteDayPuzzleTrial('canvas_order');
          }
          break;
        case 'wl_water_puzzle':
          if (sim.unlockedFlags.has('wl_seal_water') || hasItem('wl_talisman_water')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.wl_trial_already_done, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setWhiteDayPuzzleTrial('music_chimes');
          }
          break;
        case 'wl_fire_puzzle':
          if (sim.unlockedFlags.has('wl_seal_fire') || hasItem('wl_talisman_fire')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.wl_trial_already_done, emotion: 'neutral' }]);
          } else {
            soundEngine.playUiClick();
            setWhiteDayPuzzleTrial('boiler_valves');
          }
          break;
        case 'wl_final_diary_ritual': {
          if (sim.unlockedFlags.has('wl_dlc4_ending_pending')) {
            break;
          }
          if (sim.unlockedFlags.has('wl_ritual_done')) {
            soundEngine.playStartBell();
            pushDialogue([
              {
                speaker: 'wl_milita',
                text: tr.story.wl_ending_prompt,
                emotion: 'determined',
                choices: [
                  { labelKey: 'wl_choose_dawn', actionId: 'wl_choose_dawn' },
                  { labelKey: 'wl_choose_seal', actionId: 'wl_choose_seal' },
                ],
              },
            ]);
          } else {
            const talCnt = getWlTalismansCount(inventoryRef.current);
            if (talCnt < 4) {
              soundEngine.playUiClick();
              pushDialogue([
                {
                  speaker: 'wl_milita',
                  text: tr.story.wl_shrine_status.replace('{count}', String(talCnt)),
                  emotion: 'scared',
                },
              ]);
            } else {
              soundEngine.playUiClick();
              setWhiteDayPuzzleTrial('diary_ritual');
            }
          }
          break;
        }
        default:
          if (id.startsWith('wing_secret_trigger_')) {
            const wingKey = id.replace('wing_secret_trigger_', '');
            const flagMap: Record<string, string> = {
              main: 'secret_wing_cafeteria',
              ls: 'ls_sec_wing_cold',
              es: 'es_secret_wing_nook',
              es2: 'es2_secret_wing_pantry',
              es4: 'es4_secret_wing_archive',
              rc: 'rc_secret_wing_pantry',
              fg: 'fg_secret_wing_control',
              wl: 'wl_secret_wing_shrine',
            };
            const flag = flagMap[wingKey];
            if (flag) {
              if (!sim.unlockedFlags.has(flag)) {
                sim.unlockedFlags.add(flag);
                sim.secretsFound.add(flag);
                onRecordProgressRef.current?.({ secrets: [flag] });
                soundEngine.playSecretPassage();
                sim.shakeTimer = 0.5;
                sim.shakeIntensity = 5;
                pushDialogue([
                  { speaker: 'narrator', text: tr.story.wing_secret_open ?? tr.story.secret_discovered, emotion: 'determined' },
                ]);
              } else {
                const room = ROOMS[sim.roomId];
                const secDoor = room.doors.find((d) => d.secretFlag === flag);
                if (secDoor) enterRoom(secDoor);
              }
            }
          } else if (id.startsWith('wing_secret_note_')) {
            const noteText = tr.story[id] ?? tr.story.secret_discovered;
            pushDialogue([{ speaker: 'narrator', text: noteText, emotion: 'scared' }]);
          } else if (id.startsWith('wing_sec_med_')) {
            grantPickup('medkit', id, true);
          } else if (id.startsWith('exp_backpack_1_')) {
            if (sim.collectedIds.has(id)) {
              pushDialogue([{ speaker: 'narrator', text: tr.story.prop_empty, emotion: 'neutral' }]);
            } else {
              sim.collectedIds.add(id);
              sim.backpackTier = Math.max(sim.backpackTier, 1);
              addItem('backpack_tier_1', 1);
              soundEngine.playItemPickup();
              showStatusNotice(EXPANSION_UI_TEXT[settings.language].backpackUpgraded, 3.0);
              pushDialogue([{ speaker: 'player', text: tr.story.backpack_found_1, emotion: 'relieved' }]);
            }
          } else if (id.startsWith('exp_backpack_2_')) {
            if (sim.collectedIds.has(id)) {
              pushDialogue([{ speaker: 'narrator', text: tr.story.prop_empty, emotion: 'neutral' }]);
            } else {
              sim.collectedIds.add(id);
              sim.backpackTier = Math.max(sim.backpackTier, 2);
              addItem('backpack_tier_2', 1);
              soundEngine.playItemPickup();
              showStatusNotice(EXPANSION_UI_TEXT[settings.language].backpackUpgraded, 3.0);
              pushDialogue([{ speaker: 'player', text: tr.story.backpack_found_2, emotion: 'relieved' }]);
            }
          } else if (id.startsWith('exp_coffee_')) {
            grantPickup('cafeteria_coffee', id, true);
          } else if (id.startsWith('exp_soda_')) {
            grantPickup('vending_soda', id, true);
          } else if (id.startsWith('exp_bento_')) {
            grantPickup('school_bento', id, true);
          } else if (id.startsWith('exp_snack_')) {
            grantPickup('energy_snack', id, true);
          } else if (id.startsWith('exp_sofa_')) {
            if (!sim.collectedIds.has(id)) {
              sim.collectedIds.add(id);
              sim.sanity = Math.min(100, sim.sanity + 6);
              soundEngine.playUiClick();
              pushDialogue([{ speaker: 'player', text: tr.story.inspect_sofa, emotion: 'relieved' }]);
            } else {
              pushDialogue([{ speaker: 'narrator', text: tr.story.prop_empty, emotion: 'neutral' }]);
            }
          } else if (id.startsWith('exp_tv_')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_tv, emotion: 'neutral' }]);
          } else if (id.startsWith('exp_fridge_')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_fridge, emotion: 'neutral' }]);
          } else if (id.startsWith('exp_kitchen_')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_kitchen, emotion: 'neutral' }]);
          } else if (id.startsWith('exp_poster_')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_posters, emotion: 'neutral' }]);
          } else if (id.startsWith('exp_blinds_')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_blinds, emotion: 'neutral' }]);
          } else if (id.startsWith('exp_serving_')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_serving_counter, emotion: 'neutral' }]);
          } else if (id.startsWith('exp_register_')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_cash_register, emotion: 'neutral' }]);
          } else if (id.startsWith('exp_wet_')) {
            pushDialogue([{ speaker: 'narrator', text: tr.story.inspect_wet_floor, emotion: 'neutral' }]);
          } else {
            pushDialogue([{ speaker: 'narrator', text: tr.story.desk_empty, emotion: 'neutral' }]);
          }
          break;
      }
    },
    [addItem, enterRoom, hasItem, isBlocked, isRoomSafe, pushDialogue, settings.difficulty, settings.language, showStatusNotice, triggerNightmareIllusion]
  );

  const handleTrapTap = useCallback(() => {
    const sim = simRef.current;
    if (!sim.trappedBySnare) return;
    sim.trapEscapeProgress = Math.min(100, sim.trapEscapeProgress + 24);
    soundEngine.playUiClick();
    if (sim.trapEscapeProgress >= 100) {
      sim.trappedBySnare = false;
      sim.trapEscapeProgress = 0;
      sim.trapTimeRemaining = 0;
      sim.trapImmunityTimer = 2.4;
      setTrapQte({ active: false, progress: 0, timeLeft: 0 });
      soundEngine.playTrapBreakFree();
      if (dlcChapter === 'dlc_lake_street') {
        onRecordProgressRef.current?.({ storyMilestones: ['dlc_ls_trap_escaped'] });
      }
      showStatusNotice(tRef.current.story.ls_trap_escaped, 2.8);
    } else {
      setTrapQte({
        active: true,
        progress: sim.trapEscapeProgress,
        timeLeft: Math.max(0, sim.trapTimeRemaining),
      });
    }
  }, [dlcChapter, showStatusNotice]);

  const fireInfinitePistol = useCallback(
    (ignoreModal = false) => {
      const sim = simRef.current;
      if (
        sim.ended ||
        pausedRef.current ||
        dialogueOpenRef.current ||
        (!ignoreModal && modalOpenRef.current) ||
        sim.isHiding
      ) {
        return;
      }
      if (!hasItem('ls_infinite_pistol') || sim.pistolCooldown > 0) {
        return;
      }

      sim.pistolCooldown = 1.1;
      soundEngine.playPistolShot();
      sim.shakeTimer = Math.max(sim.shakeTimer, 0.14);
      sim.shakeIntensity = Math.max(sim.shakeIntensity, 4);

      const sameRoom =
        dlcChapter === 'dlc_lake_street' &&
        sim.stalkerRoom === sim.roomId &&
        !isRoomSafe(sim.roomId) &&
        !sim.unlockedFlags.has('ls_finale_sequence');

      if (sameRoom) {
        const d = Math.hypot(sim.stalkerX - sim.playerX, sim.stalkerY - sim.playerY);
        const angToGhost = Math.atan2(sim.stalkerY - sim.playerY, sim.stalkerX - sim.playerX);
        const angDiff = Math.abs(
          Math.atan2(Math.sin(angToGhost - sim.playerAngle), Math.cos(angToGhost - sim.playerAngle))
        );
        const los = hasRoomLineOfSight(
          sim.roomId,
          sim.playerX,
          sim.playerY,
          sim.stalkerX,
          sim.stalkerY,
          sim.unlockedFlags,
          7
        );
        if (d <= 480 && (angDiff < 0.72 || d < 80) && (los || d < 70)) {
          sim.pistolBeam = {
            x1: sim.playerX,
            y1: sim.playerY,
            x2: sim.stalkerX,
            y2: sim.stalkerY,
            timer: 0.22,
          };
          sim.stalkerStunTimer = 30;
          sim.stalkerChasing = false;
          sim.stalkerMode = 'patrol';
          sim.stalkerSuspicion = 0;
          sim.stalkerChaseTime = 0;
          sim.stalkerFollowRoom = null;
          sim.hitstopTimer = 0.08;
          sim.shakeTimer = 0.28;
          sim.shakeIntensity = 7;
          onRecordProgressRef.current?.({ storyMilestones: ['dlc_ls_ghost_stunned'] });
          showStatusNotice(tRef.current.story.ls_pistol_hit, 3.2);
          return;
        }
        sim.pistolBeam = {
          x1: sim.playerX,
          y1: sim.playerY,
          x2: sim.playerX + Math.cos(sim.playerAngle) * 420,
          y2: sim.playerY + Math.sin(sim.playerAngle) * 420,
          timer: 0.16,
        };
        showStatusNotice(tRef.current.story.ls_pistol_miss, 2.0);
        return;
      }

      sim.pistolBeam = {
        x1: sim.playerX,
        y1: sim.playerY,
        x2: sim.playerX + Math.cos(sim.playerAngle) * 420,
        y2: sim.playerY + Math.sin(sim.playerAngle) * 420,
        timer: 0.16,
      };
      showStatusNotice(tRef.current.story.ls_pistol_no_target, 2.0);
    },
    [dlcChapter, hasItem, isRoomSafe, showStatusNotice]
  );

  firePistolRef.current = fireInfinitePistol;

  const triggerEasyFloor2Block = useCallback(() => {
    const sim = simRef.current;
    sim.unlockedFlags.add('easy_f2_ghost_blocking');
    sim.unlockedFlags.add('easy_f2_return_pending');
    sim.stalkerChasing = false;
    sim.stalkerMode = 'patrol';
    sim.shakeTimer = 0.75;
    sim.shakeIntensity = 9;
    soundEngine.playThunderFlash();
    soundEngine.playIllusionPhantomCue();
    onRecordProgressRef.current?.({ storyMilestones: ['easy_f2_blocked'] });
    pushDialogue([
      {
        speaker: 'guardian_ghost',
        text: tRef.current.story.easy_f2_ghost_block,
        emotion: 'menacing',
      },
    ]);
  }, [pushDialogue]);

  const handleAction = useCallback(() => {
    const sim = simRef.current;
    if (sim.ended || pausedRef.current || dialogueOpenRef.current || modalOpenRef.current) {
      return;
    }

    if (sim.isHiding) {
      soundEngine.playDoorCreak();
      sim.isHiding = false;
      sim.lockerHideTimer = 0;
      return;
    }

    const target = findNearbyTarget();
    if (!target) return;

    if (target.type === 'door' && target.door) {
      const door = target.door;
      if (
        door.id === 'es_f3_to_f2_blocked' ||
        door.id === 'es_f3_to_f1_blocked' ||
        door.id === 'es_f3_to_f4_blocked'
      ) {
        soundEngine.playUiClick();
        pushDialogue([{ speaker: 'player', text: tRef.current.story.es_blocked_floor, emotion: 'scared' }]);
        return;
      }
      if (door.id === 'es5_f2_blocked') {
        soundEngine.playUiClick();
        pushDialogue([{ speaker: 'player', text: tRef.current.story.es5_f2_blocked, emotion: 'scared' }]);
        return;
      }
      if (door.id === 'es_lib2_to_tear' && !sim.unlockedFlags.has('es_golden_ball_given')) {
        if (hasItem('es_golden_ball')) {
          sim.unlockedFlags.add('es_golden_ball_given');
          setInventory((prev) => prev.filter((item) => item.id !== 'es_golden_ball'));
          soundEngine.playSecretPassage();
          sim.shakeTimer = 0.4;
          sim.shakeIntensity = 4;
          pushDialogue([{ speaker: 'first_victim', text: tRef.current.story.es_first_victim_accept, emotion: 'relieved' }]);
        } else {
          sim.unlockedFlags.add('es_soul_devoured_pending');
          sim.stalkerChasing = false;
          sim.stalkerMode = 'patrol';
          sim.jumpscareTimer = 0.85;
          setJumpscareActive(true);
          sim.shakeTimer = 0.8;
          sim.shakeIntensity = 14;
          soundEngine.playBloodJumpscare();
          soundEngine.playThunderFlash();
          pushDialogue([{ speaker: 'first_victim', text: tRef.current.story.es_first_victim_devour, emotion: 'menacing' }]);
        }
        return;
      }
      if (door.id === 'es_lib3_to_4' && !sim.unlockedFlags.has('es_lib3_code_unlocked')) {
        soundEngine.playUiClick();
        setEsCodeModalOpen(true);
        return;
      }
      if (door.id === 'es_lib7_to_8' && !sim.unlockedFlags.has('es_lib7_open')) {
        soundEngine.playUiClick();
        pushDialogue([{ speaker: 'player', text: tRef.current.story.es_lib7_locked, emotion: 'scared' }]);
        return;
      }
      if (
        (door.id === 'es2_boiler_to_archive' || door.id === 'es2_boiler_to_janitor') &&
        !sim.unlockedFlags.has('es2_boiler_solved')
      ) {
        soundEngine.playUiClick();
        pushDialogue([{ speaker: 'sebastian', text: tRef.current.story.es2_boiler_locked_steam, emotion: 'scared' }]);
        return;
      }
      if (door.id === 'es2_f2_to_f3_trap') {
        if (!hasItem('es2_f3_key')) {
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'sebastian', text: tRef.current.story.es2_locked_f3, emotion: 'scared' }]);
        } else if (!sim.unlockedFlags.has('es2_janitor_death_pending')) {
          sim.unlockedFlags.add('es2_janitor_revealed');
          sim.unlockedFlags.add('es2_janitor_death_pending');
          sim.stalkerChasing = false;
          sim.stalkerMode = 'patrol';
          sim.shakeTimer = 0.85;
          sim.shakeIntensity = 12;
          soundEngine.playChaseSting();
          soundEngine.playThunderFlash();
          pushDialogue([
            { speaker: 'janitor', text: tRef.current.story.es2_janitor_reveal_1, emotion: 'menacing' },
            { speaker: 'janitor', text: tRef.current.story.es2_janitor_reveal_2, emotion: 'menacing' },
            { speaker: 'narrator', text: tRef.current.story.es2_janitor_reveal_3, emotion: 'panicked' },
          ]);
        }
        return;
      }
      if (door.id === 'ls_f3_to_f4' && !sim.unlockedFlags.has('ls_past_revealed')) {
        soundEngine.playUiClick();
        pushDialogue([{ speaker: 'lucy', text: tRef.current.story.ls_f3_need_past, emotion: 'scared' }]);
        return;
      }
      if (door.id === 'ls_f4_to_f5' && !sim.unlockedFlags.has('ls_f4_code_unlocked')) {
        soundEngine.playUiClick();
        setLsCodeModalOpen(true);
        return;
      }
      if (door.id === 'ls_f5_to_f6' && !sim.unlockedFlags.has('ls_f5_to_f6_open')) {
        if (hasItem('ls_lab_diary')) {
          sim.unlockedFlags.add('ls_f5_to_f6_open');
          soundEngine.playItemPickup();
          pushDialogue([{ speaker: 'player', text: tRef.current.story.ls_door6_unlocked_diary, emotion: 'relieved' }]);
          enterRoom(door);
        } else {
          soundEngine.playUiClick();
          if (sim.unlockedFlags.has('lucy_companion') && !sim.unlockedFlags.has('ls_lab_diary_requested')) {
            sim.unlockedFlags.add('ls_lab_diary_requested');
            pushDialogue([
              { speaker: 'lucy', text: tRef.current.story.ls_lucy_door6_request_1, emotion: 'scared' },
              { speaker: 'lucy', text: tRef.current.story.ls_lucy_door6_request_2, emotion: 'determined' },
            ]);
          } else {
            pushDialogue([{ speaker: 'lucy', text: tRef.current.story.ls_door6_locked_diary, emotion: 'scared' }]);
          }
        }
        return;
      }
      if (door.id === 'ls_f7_to_f8' && !sim.unlockedFlags.has('ls_f7_solved')) {
        soundEngine.playUiClick();
        const clockProp = ROOMS.ls_f7_clock.props.find((p) => p.interactId === 'ls_f7_clock_puzzle');
        if (clockProp) interactWithProp(clockProp);
        return;
      }
      if (door.id === 'ls_f16_to_f17' && !sim.unlockedFlags.has('ls_f16_solved')) {
        soundEngine.playUiClick();
        const breakerProp = ROOMS.ls_f16_power.props.find((p) => p.interactId === 'ls_f16_breaker_puzzle');
        if (breakerProp) interactWithProp(breakerProp);
        return;
      }
      if (door.id === 'fg_foyer_to_lair' && !sim.unlockedFlags.has('fg_lair_unlocked')) {
        soundEngine.playUiClick();
        pushDialogue([{ speaker: 'player', text: tRef.current.story.fg_lair_locked_msg, emotion: 'scared' }]);
        return;
      }
      if (door.id === 'wl_foyer_to_sanctum' && !sim.unlockedFlags.has('wl_sanctum_unlocked')) {
        const talCnt = getWlTalismansCount(inventoryRef.current);
        if (talCnt < 4) {
          soundEngine.playUiClick();
          pushDialogue([
            {
              speaker: 'player',
              text: tRef.current.story.wl_need_4_talismans.replace('{count}', String(talCnt)),
              emotion: 'scared',
            },
          ]);
          return;
        }
        sim.unlockedFlags.add('wl_sanctum_unlocked');
        soundEngine.playSecretPassage();
        pushDialogue([{ speaker: 'player', text: tRef.current.story.wl_sanctum_unlocked, emotion: 'relieved' }]);
        enterRoom(door);
        return;
      }
      if (door.lockedBy && !sim.unlockedFlags.has(door.id)) {
        if (hasItem(door.lockedBy)) {
          sim.unlockedFlags.add(door.id);
          if (
            !dlcChapter &&
            !extraChapter &&
            settings.difficulty === 'easy' &&
            (door.id === 'atrium_to_f2' || door.targetRoom === 'f2_corridor')
          ) {
            triggerEasyFloor2Block();
            return;
          }
          soundEngine.playItemPickup();
          pushDialogue([
            {
              speaker:
                door.lockedBy === 'es4_knight_sword'
                  ? 'narrator'
                  : extraChapter === 'extra_missing_1985'
                    ? 'sebastian'
                    : extraChapter === 'extra_year_1984'
                      ? 'mateus_1984'
                      : 'player',
              text:
                door.lockedBy === 'es4_knight_sword'
                  ? tRef.current.story.es4_f4_sword_opened
                  : tRef.current.story.unlocked_door,
              emotion: 'relieved',
            },
          ]);
          enterRoom(door);
        } else {
          soundEngine.playUiClick();
          const st = tRef.current.story;
          const lockedMsg =
            door.lockedBy === 'lab_key'
              ? st.locked_lab
              : door.lockedBy === 'music_key'
                ? st.locked_infirmary
                : door.lockedBy === 'floor2_key'
                  ? st.locked_floor2
                  : door.lockedBy === 'council_sigil'
                    ? st.locked_council
                    : door.lockedBy === 'floor4_key'
                      ? st.locked_floor4
                      : door.lockedBy === 'floor5_key'
                        ? st.locked_floor5
                        : door.lockedBy === 'attic_key'
                          ? st.locked_attic
                          : door.lockedBy === 'ls_nurse_key'
                            ? st.ls_locked_nurse
                            : door.lockedBy === 'ls_wing_key'
                              ? st.ls_locked_wing
                              : door.lockedBy === 'ls_f2_key'
                                ? st.ls_locked_f2
                                : door.lockedBy === 'ls_f12_emblem'
                                  ? st.ls_locked_f12
                                  : door.lockedBy === 'es_lib_key_1'
                                    ? st.es_locked_lib_key_1
                                    : door.lockedBy === 'es_lib_key_2'
                                      ? st.es_locked_lib_key_2
                                      : door.lockedBy === 'es_lib_key_3'
                                        ? st.es_locked_lib_key_3
                                        : door.lockedBy === 'es2_wing_key'
                                          ? st.es2_locked_wing
                                          : door.lockedBy === 'es2_director_key'
                                            ? st.es2_locked_director
                                            : door.lockedBy === 'es2_f2_key'
                                              ? st.es2_locked_f2
                                              : door.lockedBy === 'es2_f3_key'
                                                ? st.es2_locked_f3
                                                : door.lockedBy === 'es4_dir_key'
                                                  ? st.es4_locked_dir
                                                  : door.lockedBy === 'es4_basement_key'
                                                    ? st.es4_locked_basement
                                                    : door.lockedBy === 'es4_f2_key'
                                                      ? st.es4_locked_f2
                                                      : door.lockedBy === 'es4_f3_key'
                                                        ? st.es4_locked_f3
                                                        : door.lockedBy === 'es4_knight_sword'
                                                          ? st.es4_locked_f4_sword
                                                          : door.lockedBy === 'rc_pool_key'
                                                            ? st.rc_pool_locked
                                                            : door.lockedBy === 'rc_rooftop_key'
                                                              ? st.rc_rooftop_locked
                                                              : door.lockedBy === 'fg_wire_cutters'
                                                                ? st.fg_need_wire_cutters
                                                                : door.lockedBy === 'fg_basement_key'
                                                                  ? st.fg_need_basement_key
                                                                  : door.lockedBy === 'fg_gym_key'
                                                                    ? st.fg_need_gym_key
                                                                    : door.lockedBy === 'fg_antidote_kit'
                                                                      ? st.fg_need_antidote
                                                                      : door.lockedBy === 'wl_art_key'
                                                                        ? st.wl_need_art_key
                                                                        : door.lockedBy === 'wl_courtyard_key'
                                                                          ? st.wl_need_courtyard_key
                                                                          : door.lockedBy === 'wl_auditorium_key'
                                                                            ? st.wl_need_auditorium_key
                                                                            : door.lockedBy === 'wl_boiler_key'
                                                                              ? st.wl_need_boiler_key
                                                                              : st.locked_generic;
          pushDialogue([
            {
              speaker:
                extraChapter === 'extra_missing_1985'
                  ? 'sebastian'
                  : extraChapter === 'extra_year_1984'
                    ? 'mateus_1984'
                    : 'player',
              text: lockedMsg,
              emotion: 'scared',
            },
          ]);
        }
      } else {
        if (
          !dlcChapter &&
          !extraChapter &&
          settings.difficulty === 'easy' &&
          (door.id === 'atrium_to_f2' || door.targetRoom === 'f2_corridor')
        ) {
          triggerEasyFloor2Block();
          return;
        }
        enterRoom(door);
      }
    } else if (target.type === 'prop' && target.prop) {
      interactWithProp(target.prop);
    }
  }, [dlcChapter, enterRoom, extraChapter, findNearbyTarget, hasItem, interactWithProp, pushDialogue, settings.difficulty, triggerEasyFloor2Block]);

  const handleChoice = useCallback(
    (actionId: string) => {
      const sim = simRef.current;
      const st = tRef.current.story;
      setDialogueQueue((prev) => prev.slice(1));

      if (actionId === 'open_main_gate' || actionId === 'open_main_gate_selfish') {
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playStartBell();
        if (dlcChapter && onDlcComplete) {
          onDlcComplete(dlcChapter, Math.floor(sim.elapsedSeconds));
        } else if (actionId === 'open_main_gate' && sim.unlockedFlags.has('altar_purified')) {
          onEnding('secret', Math.floor(sim.elapsedSeconds));
        } else {
          onEnding('good', Math.floor(sim.elapsedSeconds));
        }
      } else if (actionId === 'open_main_gate_sacrifice') {
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playBellToll();
        if (dlcChapter && onDlcComplete) {
          onDlcComplete(dlcChapter, Math.floor(sim.elapsedSeconds));
        } else {
          onEnding('sacrifice', Math.floor(sim.elapsedSeconds));
        }
      } else if (actionId === 'open_main_gate_truth') {
        sim.ended = true;
        soundEngine.stopAmbientDrone();
        soundEngine.playSecretPassage();
        if (dlcChapter && onDlcComplete) {
          onDlcComplete(dlcChapter, Math.floor(sim.elapsedSeconds));
        } else {
          onEnding('secret', Math.floor(sim.elapsedSeconds));
        }
      } else if (actionId === 'open_rooftop') {
        if (dlcChapter) {
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'player', text: st.locked_generic, emotion: 'determined' }]);
        } else {
          sim.ended = true;
          soundEngine.stopAmbientDrone();
          soundEngine.playDoorCreak();
          onEnding('neutral', Math.floor(sim.elapsedSeconds));
        }
      } else if (actionId === 'open_crimson_pact') {
        if (dlcChapter) {
          soundEngine.playUiClick();
          pushDialogue([{ speaker: 'player', text: st.locked_generic, emotion: 'scared' }]);
        } else {
          sim.ended = true;
          soundEngine.stopAmbientDrone();
          soundEngine.playHitDamage();
          onEnding('bad', Math.floor(sim.elapsedSeconds));
        }
      } else if (actionId === 'purify_altar') {
        sim.unlockedFlags.add('altar_purified');
        onRecordProgressRef.current?.({ storyMilestones: ['altar_purified'] });
        sim.sanity = 100;
        sim.hp = Math.min(100, sim.hp + 40);
        soundEngine.playSecretPassage();
        pushDialogue([{ speaker: 'narrator', text: st.altar_purified, emotion: 'relieved' }]);
      } else if (actionId === 'banish_blonde_ghost') {
        sim.unlockedFlags.add('ls_curse_broken');
        setInventory((prev) =>
          prev.filter(
            (i) =>
              i.id !== 'ls_consecrated_salt' &&
              i.id !== 'ls_silver_shard' &&
              i.id !== 'ls_black_candle'
          )
        );
        sim.sanity = Math.min(100, sim.sanity + 45);
        soundEngine.playMirrorShatter();
        soundEngine.playThunderFlash();
        soundEngine.playYumoSacrifice();
        sim.shakeTimer = 0.85;
        sim.shakeIntensity = 11;
        sim.stalkerRoom = 'ls_f20_mirror_sanctum';
        sim.stalkerX = 4 * TILE_SIZE;
        sim.stalkerY = 12 * TILE_SIZE;
        sim.stalkerChasing = true;
        sim.stalkerMode = 'chase';
        sim.stalkerSuspicion = 100;
        sim.stalkerLastKnownRoom = 'ls_f20_mirror_sanctum';
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        pushDialogue([
          { speaker: 'blonde_ghost', text: st.ls_banish_1, emotion: 'menacing' },
          { speaker: 'lucy', text: st.ls_lucy_farewell_1, emotion: 'relieved' },
          { speaker: 'player', text: st.ls_banish_2, emotion: 'panicked' },
        ]);
      } else if (actionId === 'escape_lake_street') {
        sim.unlockedFlags.add('ls_finale_sequence');
        sim.unlockedFlags.add('ls_dlc1_ending_pending');
        sim.stalkerChasing = false;
        sim.stalkerMode = 'patrol';
        sim.lucyX = Math.min((ROOMS[sim.roomId].width - 1.6) * TILE_SIZE, sim.playerX + 34);
        sim.lucyY = sim.playerY;
        sim.sanity = 100;
        addItem('ls_lucy_amulet', 1);
        soundEngine.stopAmbientDrone();
        soundEngine.playYumoSacrifice();
        soundEngine.playItemPickup();
        pushDialogue([
          { speaker: 'lucy', text: st.ls_lucy_farewell_2, emotion: 'relieved' },
          { speaker: 'lucy', text: st.ls_lucy_amulet_gift, emotion: 'relieved' },
          { speaker: 'narrator', text: st.ls_ending_narrator, emotion: 'determined' },
        ]);
      } else if (actionId === 'ls_clock_0345') {
        sim.unlockedFlags.add('ls_f7_solved');
        soundEngine.playSecretPassage();
        sim.shakeTimer = 0.45;
        sim.shakeIntensity = 5;
        pushDialogue([{ speaker: 'player', text: st.ls_f7_clock_solved, emotion: 'relieved' }]);
      } else if (actionId === 'ls_clock_0003' || actionId === 'ls_clock_1200') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 8);
        }
        pushDialogue([{ speaker: 'narrator', text: st.ls_f7_clock_wrong, emotion: 'scared' }]);
      } else if (actionId === 'ls_star_pale') {
        sim.collectedIds.add('ls_f12_star_puzzle');
        addItem('ls_f12_emblem', 1);
        soundEngine.playItemPickup();
        pushDialogue([{ speaker: 'player', text: st.ls_f12_star_solved, emotion: 'relieved' }]);
      } else if (actionId === 'ls_star_crimson' || actionId === 'ls_star_mirror') {
        soundEngine.playUiClick();
        pushDialogue([{ speaker: 'narrator', text: st.ls_f12_star_wrong, emotion: 'scared' }]);
      } else if (actionId === 'ls_power_ritual') {
        sim.unlockedFlags.add('ls_f16_solved');
        soundEngine.playSecretPassage();
        pushDialogue([{ speaker: 'player', text: st.ls_f16_breaker_solved, emotion: 'relieved' }]);
      } else if (actionId === 'ls_power_force') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 10);
        }
        sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 85);
        sim.stalkerLastKnownRoom = sim.roomId;
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        pushDialogue([{ speaker: 'narrator', text: st.ls_f16_breaker_wrong, emotion: 'panicked' }]);
      } else if (actionId === 'metronome_317') {
        sim.collectedIds.add('f2_metronome_puzzle');
        addItem('tuning_fork', 1);
        soundEngine.playItemPickup();
        pushDialogue([{ speaker: 'player', text: st.f2_metronome_solved, emotion: 'relieved' }]);
      } else if (actionId === 'metronome_137' || actionId === 'metronome_713') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 8);
        }
        sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 75);
        sim.stalkerLastKnownRoom = sim.roomId;
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        pushDialogue([{ speaker: 'narrator', text: st.f2_metronome_wrong, emotion: 'scared' }]);
      } else if (actionId === 'safe_1984') {
        sim.collectedIds.add('f3_council_safe_puzzle');
        addItem('floor4_key', 1);
        soundEngine.playThunderFlash();
        soundEngine.playItemPickup();
        sim.shakeTimer = 0.65;
        sim.shakeIntensity = 7;
        pushDialogue([{ speaker: 'player', text: st.f3_council_safe_solved, emotion: 'panicked' }]);
      } else if (actionId === 'safe_0317' || actionId === 'safe_1999' || actionId === 'safe_1849') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 10);
        }
        pushDialogue([{ speaker: 'narrator', text: st.f3_council_safe_wrong, emotion: 'scared' }]);
      } else if (actionId === 'star_eclipse_moon_star') {
        sim.collectedIds.add('f4_obs_puzzle');
        addItem('stage_fuse', 1);
        soundEngine.playItemPickup();
        pushDialogue([{ speaker: 'player', text: st.f4_obs_puzzle_solved, emotion: 'relieved' }]);
      } else if (actionId === 'star_moon_sun_eclipse' || actionId === 'star_star_moon_eclipse') {
        soundEngine.playUiClick();
        pushDialogue([{ speaker: 'narrator', text: st.f4_obs_puzzle_wrong, emotion: 'scared' }]);
      } else if (actionId === 'bell_317') {
        sim.collectedIds.add('f6_belfry_bell');
        addItem('clock_gear_2', 1);
        soundEngine.playBellToll();
        soundEngine.playThunderFlash();
        soundEngine.playChaseSting();
        sim.stalkerRoom = 'f6_belfry';
        sim.stalkerX = 10 * TILE_SIZE;
        sim.stalkerY = 11 * TILE_SIZE;
        sim.stalkerChasing = true;
        sim.stalkerMode = 'chase';
        sim.stalkerSuspicion = 100;
        sim.stalkerLastKnownRoom = 'f6_belfry';
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        sim.shakeTimer = 0.7;
        sim.shakeIntensity = 9;
        pushDialogue([{ speaker: 'player', text: st.f6_bell_solved, emotion: 'panicked' }]);
      } else if (actionId === 'bell_123' || actionId === 'bell_731') {
        soundEngine.playBellToll();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 12);
        }
        sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 85);
        sim.stalkerLastKnownRoom = sim.roomId;
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        pushDialogue([{ speaker: 'narrator', text: st.f6_bell_wrong, emotion: 'panicked' }]);
      } else if (actionId === 'es_riddle_9') {
        sim.collectedIds.add('es_lib5_riddle');
        addItem('es_lib_key_2', 1);
        soundEngine.playItemPickup();
        pushDialogue([{ speaker: 'player', text: st.es_lib5_riddle_solved, emotion: 'relieved' }]);
      } else if (actionId === 'es_riddle_6' || actionId === 'es_riddle_3') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 8);
        }
        pushDialogue([{ speaker: 'narrator', text: st.es_lib5_riddle_wrong, emotion: 'scared' }]);
      } else if (actionId === 'es_quiz_curse') {
        sim.collectedIds.add('es_lib8_quiz');
        addItem('es_lib_key_3', 1);
        soundEngine.playItemPickup();
        pushDialogue([{ speaker: 'player', text: st.es_lib8_quiz_solved, emotion: 'relieved' }]);
      } else if (actionId === 'es_quiz_shadow' || actionId === 'es_quiz_clock') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 10);
        }
        sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 85);
        sim.stalkerLastKnownRoom = sim.roomId;
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        pushDialogue([{ speaker: 'narrator', text: st.es_lib8_quiz_wrong, emotion: 'panicked' }]);
      } else if (actionId === 'es2_cls_oct_26') {
        sim.collectedIds.add('es2_cls_board_puzzle');
        addItem('es2_wing_key', 1);
        soundEngine.playItemPickup();
        pushDialogue([{ speaker: 'sebastian', text: st.es2_cls_board_solved, emotion: 'relieved' }]);
      } else if (actionId === 'es2_cls_mar_13' || actionId === 'es2_cls_jul_04') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 8);
        }
        sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 75);
        sim.stalkerLastKnownRoom = sim.roomId;
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        pushDialogue([{ speaker: 'narrator', text: st.es2_cls_board_wrong, emotion: 'scared' }]);
      } else if (actionId === 'es2_tw_1984') {
        sim.collectedIds.add('es2_typewriter_puzzle');
        addItem('es2_director_key', 1);
        soundEngine.playItemPickup();
        pushDialogue([{ speaker: 'sebastian', text: st.es2_tw_solved, emotion: 'relieved' }]);
      } else if (actionId === 'es2_tw_1972' || actionId === 'es2_tw_1990') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 10);
        }
        sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 82);
        sim.stalkerLastKnownRoom = sim.roomId;
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        pushDialogue([{ speaker: 'narrator', text: st.es2_tw_wrong, emotion: 'scared' }]);
      } else if (actionId === 'es4_board_1984') {
        sim.collectedIds.add('es4_board_puzzle');
        addItem('es4_dir_key', 1);
        soundEngine.playItemPickup();
        pushDialogue([{ speaker: 'mateus_1984', text: st.es4_board_solved, emotion: 'relieved' }]);
      } else if (actionId === 'es4_board_1979' || actionId === 'es4_board_1988') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 8);
        }
        pushDialogue([{ speaker: 'narrator', text: st.es4_board_wrong, emotion: 'scared' }]);
      } else if (actionId === 'es4_seq_csm') {
        sim.unlockedFlags.add('es4_watcher_awakened');
        addItem('es4_f2_key', 1);
        sim.stalkerRoom = 'es4_basement';
        sim.stalkerX = 3 * TILE_SIZE;
        sim.stalkerY = 3.5 * TILE_SIZE;
        sim.stalkerMode = 'chase';
        sim.stalkerChasing = true;
        sim.stalkerSuspicion = 100;
        sim.invulnTimer = 2.0;
        sim.shakeTimer = 1.0;
        sim.shakeIntensity = 12;
        soundEngine.playYumoSacrifice();
        soundEngine.playChaseSting();
        pushDialogue([
          { speaker: 'narrator', text: st.es4_watcher_birth_1, emotion: 'panicked' },
          { speaker: 'night_guard', text: st.es4_watcher_birth_2, emotion: 'hurt' },
          { speaker: 'janitor', text: st.es4_watcher_birth_3, emotion: 'menacing' },
          { speaker: 'mateus_1984', text: st.es4_watcher_birth_4, emotion: 'panicked' },
        ]);
      } else if (actionId === 'es4_seq_mcs' || actionId === 'es4_seq_smc') {
        soundEngine.playHitDamage();
        soundEngine.playThunderFlash();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 10);
        }
        pushDialogue([{ speaker: 'narrator', text: st.es4_basement_ritual_wrong, emotion: 'scared' }]);
      } else if (actionId === 'es4_mask_317') {
        sim.collectedIds.add('es4_f2_masks_puzzle');
        addItem('es4_f3_key', 1);
        soundEngine.playItemPickup();
        pushDialogue([{ speaker: 'mateus_1984', text: st.es4_f2_masks_solved, emotion: 'relieved' }]);
      } else if (actionId === 'es4_mask_137' || actionId === 'es4_mask_713') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 10);
        }
        sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 85);
        sim.stalkerLastKnownRoom = sim.roomId;
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        pushDialogue([{ speaker: 'narrator', text: st.es4_f2_masks_wrong, emotion: 'panicked' }]);
      } else if (actionId === 'es4_mirror_future') {
        sim.collectedIds.add('es4_great_mirror');
        sim.unlockedFlags.add('es4_escape_opened');
        addItem('es4_gate_seal', 1);
        soundEngine.playSecretPassage();
        soundEngine.playMirrorTransport();
        setMirrorFlash(true);
        window.setTimeout(() => setMirrorFlash(false), 550);
        pushDialogue([
          { speaker: 'narrator', text: st.es4_mirror_echo_1, emotion: 'determined' },
          { speaker: 'mateus_1984', text: st.es4_mirror_echo_2, emotion: 'determined' },
        ]);
      } else if (actionId === 'es4_mirror_stay' || actionId === 'es4_mirror_curse') {
        soundEngine.playHitDamage();
        if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
          sim.sanity = Math.max(0, sim.sanity - 10);
        }
        sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 90);
        sim.stalkerLastKnownRoom = sim.roomId;
        sim.stalkerLastKnownX = sim.playerX;
        sim.stalkerLastKnownY = sim.playerY;
        pushDialogue([{ speaker: 'narrator', text: st.es4_mirror_wrong, emotion: 'panicked' }]);
      } else if (actionId === 'fg_choose_escape') {
        sim.unlockedFlags.add('fg_ending_escaped');
        sim.unlockedFlags.add('fg_dlc3_ending_pending');
        sim.stalkerChasing = false;
        sim.stalkerMode = 'patrol';
        soundEngine.playBellToll();
        pushDialogue([{ speaker: 'narrator', text: st.fg_escape_ending_msg, emotion: 'determined' }]);
      } else if (actionId === 'fg_choose_stay') {
        sim.unlockedFlags.add('fg_lair_unlocked');
        soundEngine.playSecretPassage();
        sim.shakeTimer = 0.6;
        sim.shakeIntensity = 7;
        pushDialogue([
          {
            speaker: 'player',
            text: st.fg_stay_unlocked_lair.replace('{name}', profileRef.current.name),
            emotion: 'determined',
          },
        ]);
      } else if (actionId === 'wl_choose_dawn') {
        sim.unlockedFlags.add('wl_ending_dawn');
        sim.unlockedFlags.add('wl_dlc4_ending_pending');
        sim.stalkerChasing = false;
        sim.stalkerMode = 'patrol';
        soundEngine.playCertificateFanfare();
        pushDialogue([
          { speaker: 'narrator', text: st.wl_ending_dawn_1, emotion: 'relieved' },
          { speaker: 'wl_milita', text: st.wl_ending_dawn_2, emotion: 'relieved' },
        ]);
      } else if (actionId === 'wl_choose_seal') {
        sim.unlockedFlags.add('wl_ending_seal');
        sim.unlockedFlags.add('wl_dlc4_ending_pending');
        sim.stalkerChasing = false;
        sim.stalkerMode = 'patrol';
        soundEngine.playBellToll();
        pushDialogue([
          { speaker: 'narrator', text: st.wl_ending_seal_1, emotion: 'determined' },
          { speaker: 'player', text: st.wl_ending_seal_2, emotion: 'determined' },
        ]);
      }
    },
    [addItem, dlcChapter, onDlcComplete, onEnding, pushDialogue]
  );

  useEffect(() => {
    if (!initRoomId.startsWith('es5_home_')) {
      soundEngine.startAmbientDrone(settings.difficulty === 'nightmare');
    }
    return () => {
      soundEngine.stopAmbientDrone();
    };
  }, [initRoomId, settings.difficulty]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Prevent browser/gamepad Back key events from closing or navigating away
      if (e.key === 'BrowserBack' || e.key === 'GoBack' || e.key === 'XF86Back') {
        e.preventDefault();
        e.stopPropagation();
        if (fountainCodeOpen) {
          setFountainCodeOpen(false);
        } else if (lsCodeModalOpen) {
          setLsCodeModalOpen(false);
        } else if (esCodeModalOpen) {
          setEsCodeModalOpen(false);
        } else if (es4CodeModalOpen) {
          setEs4CodeModalOpen(false);
        } else if (lockerCodeModal) {
          setLockerCodeModal(null);
        } else if (sawPuzzleTrial) {
          setSawPuzzleTrial(null);
        } else if (whiteDayPuzzleTrial) {
          setWhiteDayPuzzleTrial(null);
        } else if (smartphoneOpen) {
          setSmartphoneOpen(false);
        } else if (redDiaryOpen) {
          setRedDiaryOpen(false);
        } else if (inventoryOpen && !sawFighterOpen) {
          onSetInventoryOpen(false);
        }
        return;
      }

      if (firstPerson3D && e.key === 'Escape') {
        e.preventDefault();
        setFirstPerson3D(false);
        return;
      }
      if (simRef.current.ended) return;

      const binds = inputBindingsRef.current.keyboard;
      const k = e.key.toLowerCase();
      if (e.key === 'Escape' || keyMatchesCode(e, binds.pause)) {
        if (fountainCodeOpen) {
          setFountainCodeOpen(false);
        } else if (lsCodeModalOpen) {
          setLsCodeModalOpen(false);
        } else if (esCodeModalOpen) {
          setEsCodeModalOpen(false);
        } else if (es4CodeModalOpen) {
          setEs4CodeModalOpen(false);
        } else if (lockerCodeModal) {
          setLockerCodeModal(null);
        } else if (sawPuzzleTrial) {
          setSawPuzzleTrial(null);
        } else if (whiteDayPuzzleTrial) {
          setWhiteDayPuzzleTrial(null);
        } else if (smartphoneOpen) {
          setSmartphoneOpen(false);
        } else if (redDiaryOpen) {
          setRedDiaryOpen(false);
        } else if (inventoryOpen) {
          onSetInventoryOpen(false);
        } else if (
          !dialogueOpenRef.current &&
          !es5RpgBattleOpen &&
          !sawFighterOpen &&
          !simRef.current.unlockedFlags.has('es2_janitor_death_pending') &&
          !simRef.current.unlockedFlags.has('es_soul_devoured_pending') &&
          !simRef.current.unlockedFlags.has('es_ending_pending') &&
          !simRef.current.unlockedFlags.has('es2_window_ending_pending') &&
          !simRef.current.unlockedFlags.has('es4_death_ending_pending') &&
          !simRef.current.unlockedFlags.has('es5_teleport_home_pending') &&
          !simRef.current.unlockedFlags.has('es5_car_ending_pending') &&
          !simRef.current.unlockedFlags.has('ls_dlc1_ending_pending') &&
          !simRef.current.unlockedFlags.has('rc_dlc2_ending_pending') &&
          !simRef.current.unlockedFlags.has('fg_dlc3_ending_pending') &&
          !simRef.current.unlockedFlags.has('wl_dlc4_ending_pending')
        ) {
          onPause();
        }
        return;
      }

      if (
        keyMatchesCode(e, binds.inventory) &&
        !dialogueOpenRef.current &&
        !pausedRef.current &&
        !smartphoneOpen &&
        !redDiaryOpen &&
        !fountainCodeOpen &&
        !lsCodeModalOpen &&
        !esCodeModalOpen &&
        !es4CodeModalOpen &&
        !lockerCodeModal &&
        !es5RpgBattleOpen &&
        !sawPuzzleTrial &&
        !whiteDayPuzzleTrial &&
        !sawFighterOpen
      ) {
        soundEngine.playUiClick();
        onSetInventoryOpen((o) => !o);
        return;
      }

      if (
        k === 'b' &&
        dlcChapter === 'dlc_red_curse' &&
        !simRef.current.ended &&
        !dialogueOpenRef.current &&
        !pausedRef.current &&
        !smartphoneOpen &&
        !fountainCodeOpen &&
        !lsCodeModalOpen &&
        !esCodeModalOpen &&
        !es4CodeModalOpen &&
        !lockerCodeModal &&
        !es5RpgBattleOpen &&
        !sawPuzzleTrial &&
        !whiteDayPuzzleTrial &&
        !sawFighterOpen
      ) {
        soundEngine.playUiClick();
        onSetInventoryOpen(false);
        setRedDiaryOpen((o) => !o);
        return;
      }

      if (
        k === 'p' &&
        hasItem('cheat_smartphone') &&
        !simRef.current.ended &&
        !dialogueOpenRef.current &&
        !pausedRef.current &&
        !redDiaryOpen &&
        !fountainCodeOpen &&
        !lsCodeModalOpen &&
        !esCodeModalOpen &&
        !es4CodeModalOpen &&
        !lockerCodeModal &&
        !es5RpgBattleOpen &&
        !sawPuzzleTrial &&
        !whiteDayPuzzleTrial &&
        !sawFighterOpen
      ) {
        soundEngine.playUiClick();
        onSetInventoryOpen(false);
        setSmartphoneOpen((o) => !o);
        return;
      }

      if (pausedRef.current || dialogueOpenRef.current || modalOpenRef.current) return;
      // In 3D, movement and interaction are handled by the first-person controller.
      if (firstPerson3D) return;

      if (keyMatchesCode(e, binds.shoot)) {
        e.preventDefault();
        fireInfinitePistol();
        return;
      }

      if (simRef.current.trappedBySnare) {
        if (
          keyMatchesCode(e, binds.interact) ||
          e.key === ' ' ||
          keyMatchesCode(e, binds.up) ||
          keyMatchesCode(e, binds.down) ||
          keyMatchesCode(e, binds.left) ||
          keyMatchesCode(e, binds.right) ||
          k.startsWith('arrow')
        ) {
          e.preventDefault();
          handleTrapTap();
        }
        return;
      }

      if (keyMatchesCode(e, binds.interact) || e.key === ' ') {
        e.preventDefault();
        handleAction();
        return;
      }

      simRef.current.keys.add(k);
      if (e.code) simRef.current.keyCodes.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
      if (e.code) simRef.current.keyCodes.delete(e.code);
    };

    const onBlur = () => {
      simRef.current.keys.clear();
      simRef.current.keyCodes.clear();
      simRef.current.touchMove = { x: 0, y: 0 };
      simRef.current.touchSprint = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [dlcChapter, es4CodeModalOpen, es5RpgBattleOpen, esCodeModalOpen, fireInfinitePistol, firstPerson3D, fountainCodeOpen, handleAction, handleTrapTap, hasItem, inventoryOpen, lockerCodeModal, lsCodeModalOpen, onPause, onSetInventoryOpen, redDiaryOpen, sawFighterOpen, sawPuzzleTrial, smartphoneOpen, whiteDayPuzzleTrial]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      const sim = simRef.current;
      const canvas = canvasRef.current;
      const container = containerRef.current;

      if (container && canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = container.clientWidth;
        const h = container.clientHeight;
        const targetW = Math.max(1, Math.round(w * dpr));
        const targetH = Math.max(1, Math.round(h * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const isFrozen =
          pausedRef.current || dialogueOpenRef.current || modalOpenRef.current || sim.ended;

        let gpDx = 0;
        let gpDy = 0;
        let gpAimX = 0;
        let gpAimY = 0;
        let gpSprint = false;
        let gpConnected = false;

        const pad = getActiveGamepad();
        if (pad && !firstPerson3D) {
          gpConnected = true;
          const moveVec = readGamepadMoveVector(pad, 0.2);
          const rx = pad.axes[2] ?? 0;
          const ry = pad.axes[3] ?? 0;
          const anyAction = pad.buttons.some((b) => b?.pressed || (b?.value ?? 0) > 0.45);

          if (
            settings.controlMode === 'gamepad' ||
            Math.abs(moveVec.x) > 0.2 ||
            Math.abs(moveVec.y) > 0.2 ||
            Math.abs(rx) > 0.25 ||
            Math.abs(ry) > 0.25 ||
            anyAction
          ) {
            gpDx = moveVec.x;
            gpDy = moveVec.y;

            const gpBinds = inputBindingsRef.current.gamepad;
            if (isGamepadButtonActive(pad, gpBinds.up, 0.45)) gpDy = Math.max(-1, gpDy - 1);
            if (isGamepadButtonActive(pad, gpBinds.down, 0.45)) gpDy = Math.min(1, gpDy + 1);
            if (isGamepadButtonActive(pad, gpBinds.left, 0.45)) gpDx = Math.max(-1, gpDx - 1);
            if (isGamepadButtonActive(pad, gpBinds.right, 0.45)) gpDx = Math.min(1, gpDx + 1);

            if (Math.abs(rx) > 0.25 || Math.abs(ry) > 0.25) {
              gpAimX = rx;
              gpAimY = ry;
            }

            // Configurable Sprint button (also keeps B button 1 if rebound elsewhere)
            gpSprint =
              !isFrozen &&
              (isGamepadButtonActive(pad, gpBinds.sprint, 0.4) ||
                isGamepadButtonActive(pad, 1, 0.4));

            const checkBtn = (indices: number[], fn: () => void) => {
              const pressed = indices.some((idx) => isGamepadButtonActive(pad, idx, 0.45));
              const key = indices[0];
              if (pressed && !sim.prevGpButtons.has(key)) {
                sim.prevGpButtons.add(key);
                if (!isGamepadActionBlocked()) {
                  fn();
                }
              } else if (!pressed) {
                const stillHeld = indices.some((idx) => isGamepadButtonActive(pad, idx, 0.25));
                if (!stillHeld) {
                  sim.prevGpButtons.delete(key);
                }
              }
            };

            // Configurable Interact button = Escape Trap QTE or Interact in world
            checkBtn([gpBinds.interact], () => {
              if (!dialogueOpenRef.current && !modalOpenRef.current && !pausedRef.current) {
                markGamepadActionConsumed(150);
                if (sim.trappedBySnare) {
                  handleTrapTap();
                } else {
                  handleAction();
                }
              }
            });

            // B (button 1) = Also helps break free if trapped in Nightmare snare
            checkBtn([1], () => {
              if (!dialogueOpenRef.current && !modalOpenRef.current && !pausedRef.current && sim.trappedBySnare) {
                markGamepadActionConsumed(120);
                handleTrapTap();
              }
            });

            // Configurable Shoot button = Fire Infinite Pistol
            checkBtn([gpBinds.shoot], () => {
              if (!dialogueOpenRef.current && !modalOpenRef.current && !pausedRef.current) {
                markGamepadActionConsumed(180);
                fireInfinitePistol();
              }
            });

            // Configurable Inventory button = Escape Trap QTE or Toggle Inventory
            checkBtn([gpBinds.inventory], () => {
              if (
                !sim.ended &&
                !dialogueOpenRef.current &&
                !pausedRef.current &&
                !smartphoneOpenRef.current &&
                !redDiaryOpenRef.current &&
                !otherSubModalOpenRef.current
              ) {
                markGamepadActionConsumed(180);
                if (sim.trappedBySnare) {
                  handleTrapTap();
                } else {
                  soundEngine.playUiClick();
                  onSetInventoryOpen((o) => !o);
                }
              }
            });

            // X (button 2) = Escape Trap QTE or Toggle Smartphone (if unlocked & not overriding sprint)
            if (gpBinds.sprint !== 2) {
              checkBtn([2], () => {
                if (sim.trappedBySnare && !dialogueOpenRef.current && !modalOpenRef.current && !pausedRef.current) {
                  markGamepadActionConsumed(120);
                  handleTrapTap();
                  return;
                }
                if (
                  hasItem('cheat_smartphone') &&
                  !sim.ended &&
                  !dialogueOpenRef.current &&
                  !pausedRef.current &&
                  !redDiaryOpenRef.current &&
                  !otherSubModalOpenRef.current
                ) {
                  markGamepadActionConsumed(180);
                  soundEngine.playUiClick();
                  onSetInventoryOpen(false);
                  setSmartphoneOpen((o) => !o);
                }
              });
            }

            // Configurable Pause button (or Start 9 / Android OTG 7) = Toggle Pause
            const pauseBtns = Array.from(new Set([gpBinds.pause, 9, 7]));
            checkBtn(pauseBtns, () => {
              if (
                !dialogueOpenRef.current &&
                !modalOpenRef.current &&
                !pausedRef.current &&
                !sim.ended &&
                !sim.unlockedFlags.has('es2_janitor_death_pending') &&
                !sim.unlockedFlags.has('es_soul_devoured_pending') &&
                !sim.unlockedFlags.has('es_ending_pending') &&
                !sim.unlockedFlags.has('es2_window_ending_pending') &&
                !sim.unlockedFlags.has('es4_death_ending_pending') &&
                !sim.unlockedFlags.has('es5_teleport_home_pending') &&
                !sim.unlockedFlags.has('es5_car_ending_pending') &&
                !sim.unlockedFlags.has('ls_dlc1_ending_pending') &&
                !sim.unlockedFlags.has('rc_dlc2_ending_pending') &&
                !sim.unlockedFlags.has('fg_dlc3_ending_pending') &&
                !sim.unlockedFlags.has('wl_dlc4_ending_pending')
              ) {
                markGamepadActionConsumed(200);
                soundEngine.playUiClick();
                onPause();
              }
            });
          }
        } else {
          sim.prevGpButtons.clear();
        }

        const cheats = activeCheatsRef.current;
        const cGodAura = cheats.has('god_aura');
        const cInfiniteHp = cheats.has('infinite_hp');
        const cInfiniteSanity = cheats.has('infinite_sanity');
        const cSuperSpeed = cheats.has('super_speed');
        const cInvisible = cheats.has('invisibility');
        const cFreezeStalker = cheats.has('freeze_stalker');
        const cRepelStalker = cheats.has('repel_stalker');
        const cSilentSteps = cheats.has('silent_steps');
        const cNoclip = cheats.has('noclip');
        const cPanicImmunity = cheats.has('panic_immunity');
        const cAutoRegen = cheats.has('auto_regen');

        // Extra Story rule: "o nosso tempo não pára" — timer advances even during dialogue/modals unless paused/ended
        if (extraChapter && !pausedRef.current && !sim.ended) {
          sim.elapsedSeconds += dt;
        }

        if (!pausedRef.current && sim.jumpscareTimer > 0) {
          sim.jumpscareTimer -= dt;
          if (sim.jumpscareTimer <= 0) {
            setJumpscareActive(false);
          }
        }

        if (!isFrozen) {
          sim.timeSec += dt;
          if (!extraChapter) {
            sim.elapsedSeconds += dt;
          }
          sim.pistolCooldown = Math.max(0, sim.pistolCooldown - dt);
          sim.trapImmunityTimer = Math.max(0, sim.trapImmunityTimer - dt);
          sim.blondeAmbushCooldown = Math.max(0, sim.blondeAmbushCooldown - dt);
          sim.stalkerStunTimer = Math.max(0, sim.stalkerStunTimer - dt);
          if (sim.pistolBeam) {
            sim.pistolBeam.timer -= dt;
            if (sim.pistolBeam.timer <= 0) {
              sim.pistolBeam = null;
            }
          }

          // Atmospheric 2D student horror audio cues (creaks, whispers, distant thuds)
          if (!sim.isHiding && !sim.ended && !pausedRef.current && !isRoomSafe(sim.roomId)) {
            sim.ambientHorrorTimer -= dt;
            if (sim.ambientHorrorTimer <= 0) {
              sim.ambientHorrorTimer = 19 + Math.random() * 15;
              const r = Math.random();
              if (r < 0.28) {
                soundEngine.playDeskCreak();
              } else if (r < 0.52) {
                soundEngine.playGhostWhisper();
              } else if (r < 0.74) {
                soundEngine.playObjectDrop();
              } else if (r < 0.88) {
                soundEngine.playLightTubeBuzz();
              } else {
                soundEngine.playPaperRustle();
              }
            }
          }

          // Extra Story: periodic random jumpscares inside the 9-floor Hidden Library & Secret Rooms
          if (
            extraChapter === 'extra_yumo_request' &&
            !sim.isHiding &&
            (sim.roomId.startsWith('es_lib_') || sim.roomId.startsWith('es_secret_'))
          ) {
            sim.esRandomJumpscareTimer -= dt;
            if (sim.esRandomJumpscareTimer <= 0) {
              sim.esRandomJumpscareTimer = 15 + Math.random() * 14;
              sim.jumpscareTimer = 0.85;
              setJumpscareActive(true);
              sim.shakeTimer = 0.65;
              sim.shakeIntensity = 12;
              soundEngine.playBloodJumpscare();
              if (!cInfiniteSanity && !cPanicImmunity) {
                const hasAmulet = hasItem('amber_amulet') || cGodAura;
                const loss = Math.round(7 * (hasAmulet ? 0.65 : 1));
                sim.sanity = Math.max(5, sim.sanity - loss);
              }
              const whispers = [
                tRef.current.story.es_whisper_1,
                tRef.current.story.es_whisper_2,
                tRef.current.story.es_whisper_3,
              ];
              showStatusNotice(whispers[Math.floor(Math.random() * whispers.length)], 2.8);
            }
          }

          // Extra Story Ch. 2 (1985) & Ch. 4 (1984): scary random jumpscares across the school
          if (
            ((extraChapter === 'extra_missing_1985' &&
              !sim.roomId.startsWith('es2_secret_') &&
              !sim.unlockedFlags.has('es2_janitor_revealed') &&
              !sim.unlockedFlags.has('es2_window_ending_pending')) ||
              (extraChapter === 'extra_year_1984' &&
                !sim.roomId.startsWith('es4_secret_') &&
                (sim.roomId !== 'es4_atrium' || sim.unlockedFlags.has('es4_watcher_awakened')) &&
                !sim.unlockedFlags.has('es4_death_ending_pending'))) &&
            !sim.isHiding
          ) {
            sim.esRandomJumpscareTimer -= dt;
            if (sim.esRandomJumpscareTimer <= 0) {
              sim.esRandomJumpscareTimer = 14 + Math.random() * 14;
              sim.jumpscareTimer = 0.78;
              setJumpscareActive(true);
              sim.shakeTimer = 0.7;
              sim.shakeIntensity = 13;
              if (extraChapter === 'extra_year_1984') {
                soundEngine.playBloodJumpscare();
              } else {
                soundEngine.playVintageJumpscare();
              }
              if (!cInfiniteSanity && !cPanicImmunity) {
                const hasAmulet = hasItem('amber_amulet') || cGodAura;
                const loss = Math.round(6 * (hasAmulet ? 0.65 : 1));
                sim.sanity = Math.max(5, sim.sanity - loss);
              }
            }
          }

          // Haunted bloodstain jumpscares (some blood pools trigger a sanity-draining jumpscare once)
          if (!sim.isHiding) {
            const curRoom = ROOMS[sim.roomId];
            for (const p of curRoom.props) {
              if (p.type === 'bloodstain' && p.hasJumpscare && !sim.triggeredJumpscares.has(p.id)) {
                const bx = (p.x + p.w / 2) * TILE_SIZE;
                const by = (p.y + p.h / 2) * TILE_SIZE;
                const triggerR = Math.max(p.w, p.h) * TILE_SIZE * 0.4 + 12;
                if (Math.hypot(sim.playerX - bx, sim.playerY - by) < triggerR) {
                  sim.triggeredJumpscares.add(p.id);
                  sim.jumpscareTimer = 0.85;
                  setJumpscareActive(true);
                  sim.shakeTimer = 0.7;
                  sim.shakeIntensity = 14;
                  if (extraChapter === 'extra_missing_1985') {
                    soundEngine.playVintageJumpscare();
                  } else {
                    soundEngine.playBloodJumpscare();
                  }
                  if (!cInfiniteSanity && !cPanicImmunity) {
                    const hasAmulet = hasItem('amber_amulet') || cGodAura;
                    const hasCrystal = hasItem('crystal_charm') || cGodAura;
                    const loss = Math.round(14 * (hasAmulet ? 0.65 : 1) * (hasCrystal ? 0.8 : 1));
                    sim.sanity = Math.max(5, sim.sanity - loss);
                  }
                  if (settings.difficulty === 'nightmare') {
                    triggerNightmareIllusion(false);
                  }
                  if (settings.difficulty === 'hard' || settings.difficulty === 'nightmare') {
                    sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 75);
                    sim.stalkerLastKnownRoom = sim.roomId;
                    sim.stalkerLastKnownX = sim.playerX;
                    sim.stalkerLastKnownY = sim.playerY;
                    if (sim.stalkerRoom === sim.roomId && sim.stalkerMode === 'patrol') {
                      sim.stalkerMode = 'investigate';
                      sim.stalkerSearchTimer = 7.5;
                    }
                  }
                  break;
                }
              }
            }
          }

          // Nightmare 15-second phantom illusion timer & Trick Mirror behind-the-back illusion
          if (settings.difficulty === 'nightmare') {
            if (sim.illusionTimer > 0) {
              sim.illusionTimer = Math.max(0, sim.illusionTimer - dt);
              if (sim.illusionBehindMode) {
                const roomDef = ROOMS[sim.roomId];
                const backAng = sim.playerAngle + Math.PI;
                const targetBx = Math.max(
                  TILE_SIZE * 1.3,
                  Math.min((roomDef.width - 1.3) * TILE_SIZE, sim.playerX + Math.cos(backAng) * 52)
                );
                const targetBy = Math.max(
                  TILE_SIZE * 1.3,
                  Math.min((roomDef.height - 1.3) * TILE_SIZE, sim.playerY + Math.sin(backAng) * 52)
                );
                sim.illusionStalkerX += (targetBx - sim.illusionStalkerX) * Math.min(1, 8 * dt);
                sim.illusionStalkerY += (targetBy - sim.illusionStalkerY) * Math.min(1, 8 * dt);
                if (sim.illusionTimer <= 0) {
                  sim.illusionBehindMode = false;
                }
              } else {
                // Phantom stalker hovers/creeps directly ahead of the player while real stalker isn't actually there
                const desiredX = sim.playerX + Math.cos(sim.playerAngle) * 110;
                const desiredY = sim.playerY + Math.sin(sim.playerAngle) * 110;
                const idx = desiredX - sim.illusionStalkerX;
                const idy = desiredY - sim.illusionStalkerY;
                const iDist = Math.hypot(idx, idy);
                if (iDist > 8) {
                  sim.illusionStalkerX += (idx / iDist) * 115 * dt;
                  sim.illusionStalkerY += (idy / iDist) * 115 * dt;
                }
                if (Math.hypot(sim.playerX - sim.illusionStalkerX, sim.playerY - sim.illusionStalkerY) < 28) {
                  const roomDef = ROOMS[sim.roomId];
                  sim.illusionStalkerX = Math.max(
                    TILE_SIZE * 1.5,
                    Math.min((roomDef.width - 1.5) * TILE_SIZE, sim.playerX + Math.cos(sim.playerAngle) * 155)
                  );
                  sim.illusionStalkerY = Math.max(
                    TILE_SIZE * 1.5,
                    Math.min((roomDef.height - 1.5) * TILE_SIZE, sim.playerY + Math.sin(sim.playerAngle) * 155)
                  );
                }
              }
            } else {
              sim.illusionBehindMode = false;
              if (sim.illusionCooldown > 0) {
                sim.illusionCooldown = Math.max(0, sim.illusionCooldown - dt);
              }
              if (
                sim.illusionCooldown <= 0 &&
                sim.elapsedSeconds > 20 &&
                sim.sanity < 55 &&
                !isRoomSafe(sim.roomId)
              ) {
                triggerNightmareIllusion(false);
              }
            }
          } else {
            sim.illusionTimer = 0;
            sim.illusionBehindMode = false;
          }

          // Nightmare DLC: Blonde Ghost periodic trap placement & Snare QTE handling
          if (dlcChapter === 'dlc_lake_street' && settings.difficulty === 'nightmare') {
            if (sim.stalkerStunTimer <= 0 && !cFreezeStalker) {
              sim.trapSpawnTimer -= dt;
              if (sim.trapSpawnTimer <= 0) {
                sim.trapSpawnTimer = 9.5;
                const trapRoom = sim.stalkerRoom;
                if (
                  !isRoomSafe(trapRoom) &&
                  trapRoom !== 'ls_past_memory' &&
                  sim.nightmareTraps.filter((t) => t.active).length < 9 &&
                  sim.nightmareTraps.filter((t) => t.active && t.roomId === trapRoom).length < 2
                ) {
                  const rDef = ROOMS[trapRoom];
                  const tx = Math.max(
                    TILE_SIZE * 2,
                    Math.min((rDef.width - 2) * TILE_SIZE, sim.stalkerX + (Math.random() - 0.5) * 40)
                  );
                  const ty = Math.max(
                    TILE_SIZE * 2,
                    Math.min((rDef.height - 2) * TILE_SIZE, sim.stalkerY + (Math.random() - 0.5) * 40)
                  );
                  const farFromPlayer =
                    trapRoom !== sim.roomId || Math.hypot(tx - sim.playerX, ty - sim.playerY) >= 90;
                  if (farFromPlayer && !isBlocked(trapRoom, tx, ty, 10)) {
                    sim.nightmareTraps.push({
                      id: `trap_${Date.now()}_${Math.random()}`,
                      roomId: trapRoom,
                      x: tx,
                      y: ty,
                      active: true,
                    });
                  }
                }
              }
            }

            if (!sim.isHiding && !sim.trappedBySnare && sim.trapImmunityTimer <= 0 && !cNoclip) {
              const hitTrap = sim.nightmareTraps.find(
                (t) => t.active && t.roomId === sim.roomId && Math.hypot(sim.playerX - t.x, sim.playerY - t.y) < 20
              );
              if (hitTrap) {
                hitTrap.active = false;
                sim.nightmareTraps = sim.nightmareTraps.filter((t) => t.active);
                sim.trappedBySnare = true;
                sim.trapEscapeProgress = 0;
                sim.trapTimeRemaining = 3.2;
                setTrapQte({ active: true, progress: 0, timeLeft: 3.2 });
                soundEngine.playTrapSnap();
                sim.shakeTimer = 0.4;
                sim.shakeIntensity = 8;
                sim.stalkerSuspicion = 100;
                sim.stalkerLastKnownRoom = sim.roomId;
                sim.stalkerLastKnownX = sim.playerX;
                sim.stalkerLastKnownY = sim.playerY;
                if (
                  sim.stalkerStunTimer <= 0 &&
                  sim.stalkerRoom !== sim.roomId &&
                  !sim.stalkerFollowRoom &&
                  !isRoomSafe(sim.roomId) &&
                  !cFreezeStalker &&
                  !cRepelStalker &&
                  !cInvisible
                ) {
                  sim.stalkerFollowRoom = sim.roomId;
                  sim.stalkerFollowTimer = 2.4;
                  const rDef = ROOMS[sim.roomId];
                  sim.stalkerFollowSpawnX = rDef.spawnX * TILE_SIZE + TILE_SIZE / 2;
                  sim.stalkerFollowSpawnY = rDef.spawnY * TILE_SIZE + TILE_SIZE / 2;
                }
                showStatusNotice(tRef.current.story.ls_trap_snapped, 2.2);
              }
            }

            if (sim.trappedBySnare) {
              sim.trapTimeRemaining -= dt;
              sim.trapEscapeProgress = Math.max(0, sim.trapEscapeProgress - 3 * dt);
              if (sim.trapTimeRemaining <= 0) {
                sim.trappedBySnare = false;
                sim.trapEscapeProgress = 0;
                sim.trapImmunityTimer = 2.0;
                setTrapQte({ active: false, progress: 0, timeLeft: 0 });
                soundEngine.playHitDamage();
                sim.shakeTimer = 0.5;
                sim.shakeIntensity = 10;
                if (!cInfiniteHp) {
                  const hasAmulet = hasItem('amber_amulet') || cGodAura;
                  if (sim.hp - 22 <= 0 && hasAmulet && !sim.amuletUsed) {
                    sim.amuletUsed = true;
                    sim.hp = 25;
                  } else {
                    sim.hp -= 22;
                  }
                }
                if (!cInfiniteSanity && !cPanicImmunity) {
                  sim.sanity = Math.max(0, sim.sanity - 12);
                }
                showStatusNotice(tRef.current.story.ls_trap_damaged, 3.0);
                if (sim.hp <= 0 && !cInfiniteHp) {
                  handleFatalPlayerHit('trap');
                  return;
                }
              } else {
                setTrapQte({
                  active: true,
                  progress: sim.trapEscapeProgress,
                  timeLeft: Math.max(0, sim.trapTimeRemaining),
                });
              }
            }
          }

          // DLC 3: Spinning saw blades & armed laser tripwires contact damage
          if (
            dlcChapter === 'dlc_final_game' &&
            !sim.isHiding &&
            !cNoclip &&
            !cInfiniteHp &&
            sim.invulnTimer <= 0
          ) {
            for (const prop of ROOMS[sim.roomId].props) {
              if (prop.type !== 'fg_saw_blade' && prop.type !== 'fg_laser_wire') continue;
              if (prop.type === 'fg_laser_wire' && prop.interactId && sim.unlockedFlags.has(prop.interactId)) {
                continue;
              }
              const rx1 = prop.x * TILE_SIZE + 5;
              const ry1 = prop.y * TILE_SIZE + 5;
              const rx2 = (prop.x + prop.w) * TILE_SIZE - 5;
              const ry2 = (prop.y + prop.h) * TILE_SIZE - 5;
              if (sim.playerX + 10 > rx1 && sim.playerX - 10 < rx2 && sim.playerY + 10 > ry1 && sim.playerY - 10 < ry2) {
                const trapDmg = prop.type === 'fg_saw_blade' ? 22 : 18;
                const hasAmulet = hasItem('amber_amulet') || cGodAura;
                soundEngine.playSawBuzz();
                soundEngine.playHitDamage();
                sim.invulnTimer = 1.45;
                sim.shakeTimer = 0.45;
                sim.shakeIntensity = 9;
                if (sim.hp - trapDmg <= 0 && hasAmulet && !sim.amuletUsed) {
                  sim.amuletUsed = true;
                  sim.hp = 25;
                } else {
                  sim.hp -= trapDmg;
                }
                if (sim.hp <= 0) {
                  handleFatalPlayerHit('trap');
                  return;
                }
                showStatusNotice(
                  prop.type === 'fg_saw_blade' ? tRef.current.story.fg_saw_hit : tRef.current.story.fg_laser_hit,
                  2.8
                );
                break;
              }
            }
          }

          // Auto-trigger next sequential 1984 Memory Act when walking near its echo
          if (sim.roomId === 'past_1984') {
            for (let a = 1; a <= 5; a++) {
              if (sim.unlockedFlags.has(`past_act_${a}_done`)) continue;
              if (a > 1 && !sim.unlockedFlags.has(`past_act_${a - 1}_done`)) break;
              const echo = ROOMS.past_1984.props.find((p) => p.interactId === `past_act_${a}`);
              if (echo) {
                const ex = (echo.x + echo.w / 2) * TILE_SIZE;
                const ey = (echo.y + echo.h / 2) * TILE_SIZE;
                if (Math.hypot(sim.playerX - ex, sim.playerY - ey) < 52) {
                  interactWithProp(echo);
                }
              }
              break;
            }
          }

          // Auto-trigger sequential Lake Street Library Past Echoes (Lucy twist!)
          if (sim.roomId === 'ls_past_memory') {
            for (let a = 1; a <= 4; a++) {
              if (sim.unlockedFlags.has(`ls_past_${a}_done`)) continue;
              if (a > 1 && !sim.unlockedFlags.has(`ls_past_${a - 1}_done`)) break;
              const echo = ROOMS.ls_past_memory.props.find((p) => p.interactId === `ls_past_${a}`);
              if (echo) {
                const ex = (echo.x + echo.w / 2) * TILE_SIZE;
                const ey = (echo.y + echo.h / 2) * TILE_SIZE;
                if (Math.hypot(sim.playerX - ex, sim.playerY - ey) < 52) {
                  interactWithProp(echo);
                }
              }
              break;
            }
          }

          // Companion Lucy smoothly follows player & gently soothes sanity until final farewell
          if (
            dlcChapter === 'dlc_lake_street' &&
            sim.unlockedFlags.has('lucy_companion') &&
            !sim.unlockedFlags.has('ls_lucy_vanished') &&
            sim.roomId !== 'ls_past_memory'
          ) {
            const curRoom = ROOMS[sim.roomId];
            const goalX = Math.max(
              TILE_SIZE * 1.4,
              Math.min((curRoom.width - 1.4) * TILE_SIZE, sim.playerX - Math.cos(sim.playerAngle) * 38)
            );
            const goalY = Math.max(
              TILE_SIZE * 1.4,
              Math.min((curRoom.height - 1.4) * TILE_SIZE, sim.playerY - Math.sin(sim.playerAngle) * 38)
            );
            const blend = 1 - Math.exp(-6.5 * dt);
            sim.lucyX += (goalX - sim.lucyX) * blend;
            sim.lucyY += (goalY - sim.lucyY) * blend;
            sim.sanity = Math.min(100, sim.sanity + 0.9 * dt);

            // Proximity trigger at Door 6 (ls_f5_to_f6): Lucy asks player to fetch the Floor 1 Lab Diary by the window
            if (
              sim.roomId === 'ls_f5_lab' &&
              !sim.unlockedFlags.has('ls_lab_diary_requested') &&
              !hasItem('ls_lab_diary') &&
              Math.hypot(sim.playerX - 22.5 * TILE_SIZE, sim.playerY - 8 * TILE_SIZE) < 96
            ) {
              sim.unlockedFlags.add('ls_lab_diary_requested');
              soundEngine.playUiClick();
              pushDialogue([
                { speaker: 'lucy', text: tRef.current.story.ls_lucy_door6_request_1, emotion: 'scared' },
                { speaker: 'lucy', text: tRef.current.story.ls_lucy_door6_request_2, emotion: 'determined' },
              ]);
            }
          }

          // Periodic upper-floor thunder/tension shock
          if ((ROOMS[sim.roomId].floor ?? 1) >= 2 && !isRoomSafe(sim.roomId)) {
            sim.nextThunderSec -= dt;
            if (sim.nextThunderSec <= 0) {
              sim.nextThunderSec = 18 + Math.random() * 18;
              soundEngine.playThunderFlash();
            }
          }

          // Floor 2 Corridor Chase Ambush (once player explored both Floor 2 rooms)
          if (
            sim.roomId === 'f2_corridor' &&
            hasItem('art_pigment') &&
            hasItem('tuning_fork') &&
            !sim.unlockedFlags.has('f2_rescued') &&
            !sim.unlockedFlags.has('f2_chase_started') &&
            sim.playerX > 10 * TILE_SIZE
          ) {
            sim.unlockedFlags.add('f2_chase_started');
            sim.stalkerRoom = 'f2_corridor';
            sim.stalkerX = 3 * TILE_SIZE;
            sim.stalkerY = 5 * TILE_SIZE;
            sim.stalkerChasing = true;
            sim.shakeTimer = 0.65;
            sim.shakeIntensity = 8;
            soundEngine.playChaseSting();
            soundEngine.playThunderFlash();
            pushDialogue([{ speaker: 'player', text: tRef.current.story.f2_ambush_chase, emotion: 'panicked' }]);
          }

          if (cInfiniteHp) sim.hp = 100;
          if (cInfiniteSanity) sim.sanity = 100;
          if (cAutoRegen) {
            sim.hp = Math.min(100, sim.hp + 8 * dt);
            sim.sanity = Math.min(100, sim.sanity + 10 * dt);
          }

          if (sim.hitstopTimer > 0) {
            sim.hitstopTimer -= dt;
          } else {
            const diffCfg = DIFFICULTY_CFG[settings.difficulty];
            const hasQuietBoots = hasItem('quiet_boots') || cGodAura;
            const hasAmulet = hasItem('amber_amulet') || cGodAura;
            const hasRosary = hasItem('blessed_rosary') || cGodAura;
            const hasShadowCloak = hasItem('shadow_cloak') || cGodAura;
            const hasCrystalCharm = hasItem('crystal_charm') || cGodAura;
            const hasYumoRibbon = hasItem('yumo_ribbon') || cGodAura;
            const hasTearStone = hasItem('es_tear_stone') || cGodAura;

            let isSprinting = false;
            if (!firstPerson3D) {
            const kb = inputBindingsRef.current.keyboard;
            const codeActive = (code: string) =>
              sim.keyCodes.has(code) ||
              (code === 'ShiftLeft' && sim.keyCodes.has('ShiftRight')) ||
              (code === 'ControlLeft' && sim.keyCodes.has('ControlRight')) ||
              (code.startsWith('Key') && sim.keys.has(code.slice(3).toLowerCase()));

            let mx = 0;
            let my = 0;
            if (codeActive(kb.up) || sim.keys.has('arrowup')) my -= 1;
            if (codeActive(kb.down) || sim.keys.has('arrowdown')) my += 1;
            if (codeActive(kb.left) || sim.keys.has('arrowleft')) mx -= 1;
            if (codeActive(kb.right) || sim.keys.has('arrowright')) mx += 1;

            if (settings.controlMode === 'touch') {
              mx += sim.touchMove.x;
              my += sim.touchMove.y;
            }
            if (Math.abs(gpDx) > 0 || Math.abs(gpDy) > 0) {
              mx += gpDx;
              my += gpDy;
            }

            if (sim.speedBoostTimer > 0) {
              sim.speedBoostTimer = Math.max(0, sim.speedBoostTimer - dt);
            }
            const mag = sim.trappedBySnare ? 0 : Math.hypot(mx, my);
            isSprinting =
              codeActive(kb.sprint) || sim.keys.has('shift') || sim.touchSprint || gpSprint;
            if (mag > 0.05 && !sim.isHiding) {
              const nx = mx / Math.max(1, mag);
              const ny = my / Math.max(1, mag);
              let baseSpeed = hasQuietBoots ? 196 : 168;
              if (sim.speedBoostTimer > 0) baseSpeed *= 1.22;
              if (cSuperSpeed) baseSpeed *= 1.85;
              const speed = isSprinting ? baseSpeed * 1.42 : baseSpeed;

              const nextX = sim.playerX + nx * speed * dt;
              const nextY = sim.playerY + ny * speed * dt;
              let movedX = 0;
              let movedY = 0;

              if (!isBlocked(sim.roomId, nextX, sim.playerY, 13, cNoclip)) {
                movedX = nextX - sim.playerX;
                sim.playerX = nextX;
              }
              if (!isBlocked(sim.roomId, sim.playerX, nextY, 13, cNoclip)) {
                movedY = nextY - sim.playerY;
                sim.playerY = nextY;
              }
              sim.stalkerPlayerVx = dt > 0 ? movedX / dt : 0;
              sim.stalkerPlayerVy = dt > 0 ? movedY / dt : 0;

              sim.playerMoving = true;
              if (!cSilentSteps) {
                soundEngine.playFootstep(isSprinting);
              }

              if (gpAimX !== 0 || gpAimY !== 0) {
                sim.playerAngle = Math.atan2(gpAimY, gpAimX);
              } else if (!sim.mouseAimActive || settings.controlMode !== 'keyboard') {
                sim.playerAngle = Math.atan2(ny, nx);
              }
            } else {
              sim.playerMoving = false;
              sim.stalkerPlayerVx = 0;
              sim.stalkerPlayerVy = 0;
              if ((gpAimX !== 0 || gpAimY !== 0) && !sim.isHiding) {
                sim.playerAngle = Math.atan2(gpAimY, gpAimX);
              }
            }

            const aimZoom = getCameraZoom(w, h);
            const aimEffW = w / aimZoom;
            const aimEffH = h / aimZoom;
            const aimRoom = ROOMS[sim.roomId];
            const aimMapW = aimRoom.width * TILE_SIZE;
            const aimMapH = aimRoom.height * TILE_SIZE;
            const targetAimCamX =
              aimMapW > aimEffW
                ? Math.max(0, Math.min(aimMapW - aimEffW, sim.playerX - aimEffW / 2))
                : (aimMapW - aimEffW) / 2;
            const targetAimCamY =
              aimMapH > aimEffH
                ? Math.max(0, Math.min(aimMapH - aimEffH, sim.playerY - aimEffH / 2))
                : (aimMapH - aimEffH) / 2;
            if (sim.camRoomId !== sim.roomId) {
              sim.camRoomId = sim.roomId;
              sim.camX = targetAimCamX;
              sim.camY = targetAimCamY;
            } else {
              const camAlpha = 1 - Math.exp(-10 * dt);
              sim.camX += (targetAimCamX - sim.camX) * camAlpha;
              sim.camY += (targetAimCamY - sim.camY) * camAlpha;
              if (aimMapW > aimEffW) sim.camX = Math.max(0, Math.min(aimMapW - aimEffW, sim.camX));
              if (aimMapH > aimEffH) sim.camY = Math.max(0, Math.min(aimMapH - aimEffH, sim.camY));
            }

            if (settings.controlMode === 'keyboard' && sim.mouseAimActive && !sim.isHiding) {
              const pScreenX = (sim.playerX - sim.camX) * aimZoom;
              const pScreenY = (sim.playerY - sim.camY) * aimZoom;
              sim.playerAngle = Math.atan2(sim.mouseScreenY - pScreenY, sim.mouseScreenX - pScreenX);
            }
            }

            // Extra Story Ch. 4: approaching Yumo's spirit on Floor 2 delivers the Purifying Sword and opens RPG duel
            if (
              extraChapter === 'extra_the_move' &&
              sim.roomId === 'es5_f2_hall' &&
              !sim.unlockedFlags.has('es5_sword_scene_done') &&
              sim.playerX > 5.8 * TILE_SIZE
            ) {
              sim.unlockedFlags.add('es5_sword_scene_done');
              sim.unlockedFlags.add('es5_duel_modal_pending');
              addItem('es5_purifying_sword', 1);
              soundEngine.playItemPickup();
              pushDialogue([
                { speaker: 'yumo', text: tRef.current.story.es5_yumo_sword_1, emotion: 'determined' },
                { speaker: 'yumo', text: tRef.current.story.es5_yumo_sword_2, emotion: 'determined' },
                { speaker: 'player', text: tRef.current.story.es5_yumo_sword_3, emotion: 'determined' },
              ]);
            }

            // Extra Story: approaching Yumo on Floor 3 with the Curse Book delivers it automatically
            if (
              extraChapter === 'extra_yumo_request' &&
              sim.roomId === 'es_f3_lounge' &&
              hasItem('es_curse_book') &&
              !sim.unlockedFlags.has('es_ending_sequence') &&
              !sim.unlockedFlags.has('es_ending_pending') &&
              Math.hypot(sim.playerX - 5 * TILE_SIZE, sim.playerY - 8 * TILE_SIZE) < 70
            ) {
              sim.unlockedFlags.add('es_ending_sequence');
              sim.unlockedFlags.add('es_ending_pending');
              sim.stalkerChasing = false;
              sim.stalkerMode = 'patrol';
              setInventory((prev) => prev.filter((item) => item.id !== 'es_curse_book'));
              soundEngine.playItemPickup();
              pushDialogue([
                { speaker: 'yumo', text: tRef.current.story.es_yumo_deliver_1, emotion: 'relieved' },
                { speaker: 'yumo', text: tRef.current.story.es_yumo_deliver_2, emotion: 'relieved' },
                { speaker: 'narrator', text: tRef.current.story.es_bell_wake_1, emotion: 'neutral' },
                { speaker: 'player', text: tRef.current.story.es_bell_wake_2, emotion: 'determined' },
              ]);
            }

            // Extra Story Floor 2: passing behind the Ghost of the 1st Missing Student without the Golden Ball
            if (
              extraChapter === 'extra_yumo_request' &&
              sim.roomId === 'es_lib_2' &&
              !sim.unlockedFlags.has('es_golden_ball_given') &&
              !sim.unlockedFlags.has('es_soul_devoured_pending') &&
              !sim.ended &&
              Math.abs(sim.playerX - 12 * TILE_SIZE) < 1.65 * TILE_SIZE &&
              sim.playerY < 2.55 * TILE_SIZE
            ) {
              if (hasItem('es_golden_ball')) {
                sim.unlockedFlags.add('es_golden_ball_given');
                setInventory((prev) => prev.filter((item) => item.id !== 'es_golden_ball'));
                soundEngine.playSecretPassage();
                sim.shakeTimer = 0.4;
                sim.shakeIntensity = 4;
                pushDialogue([{ speaker: 'first_victim', text: tRef.current.story.es_first_victim_accept, emotion: 'relieved' }]);
              } else {
                sim.unlockedFlags.add('es_soul_devoured_pending');
                sim.stalkerChasing = false;
                sim.stalkerMode = 'patrol';
                sim.jumpscareTimer = 0.85;
                setJumpscareActive(true);
                sim.shakeTimer = 0.8;
                sim.shakeIntensity = 14;
                soundEngine.playBloodJumpscare();
                soundEngine.playThunderFlash();
                pushDialogue([{ speaker: 'first_victim', text: tRef.current.story.es_first_victim_devour, emotion: 'menacing' }]);
              }
            }

            if (sim.invulnTimer > 0) sim.invulnTimer -= dt;
            if (sim.shakeTimer > 0) sim.shakeTimer -= dt;

            const activePatrolRooms =
              extraChapter === 'extra_year_1984'
                ? !sim.unlockedFlags.has('es4_watcher_awakened')
                  ? (['es4_basement'] as RoomId[])
                  : EXTRA_4_PATROL_ROOMS.filter((r) => {
                      if (r === 'es4_f3_hall') return sim.unlockedFlags.has('es4_f2_to_f3');
                      if (r === 'es4_f4_gallery') return sim.unlockedFlags.has('es4_f3_to_f4');
                      return true;
                    })
                : extraChapter === 'extra_missing_1985'
                  ? EXTRA_2_PATROL_ROOMS.filter((r) => {
                      if (r === 'es2_infirmary') return sim.unlockedFlags.has('es2_court_to_infirmary');
                      if (r === 'es2_archive_west' || r === 'es2_janitor_quarters') {
                        return sim.unlockedFlags.has('es2_boiler_solved');
                      }
                      if (r === 'es2_director') return sim.unlockedFlags.has('es2_atrium_to_dir');
                      if (r === 'es2_f2_corridor' || r === 'es2_f2_study') {
                        return sim.unlockedFlags.has('es2_atrium_to_f2');
                      }
                      return true;
                    })
                  : extraChapter === 'extra_yumo_request'
                    ? !sim.unlockedFlags.has('es_hunt_active')
                      ? (['es_lib_4'] as RoomId[])
                      : EXTRA_PATROL_ROOMS.filter((r) => {
                          if (r === 'es_f3_lounge') return sim.unlockedFlags.has('es_book_taken');
                          if (r === 'es_lib_3') return sim.unlockedFlags.has('es_lib2_to_3');
                          if (r === 'es_lib_4' || r === 'es_lib_5') return sim.unlockedFlags.has('es_lib3_code_unlocked');
                          if (r === 'es_lib_6' || r === 'es_lib_7') return sim.unlockedFlags.has('es_lib5_to_6');
                          if (r === 'es_lib_8') return sim.unlockedFlags.has('es_lib7_open');
                          if (r === 'es_lib_9') return sim.unlockedFlags.has('es_lib8_to_9');
                          return true;
                        })
                    : dlcChapter === 'dlc_final_game'
                      ? FINAL_GAME_PATROL_ROOMS.filter((r) => {
                          if (r === 'fg_east_corridor' || r === 'fg_gas_lab') {
                            return sim.unlockedFlags.has('fg_foyer_to_east');
                          }
                          if (r === 'fg_basement_traps') return sim.unlockedFlags.has('fg_foyer_to_base');
                          if (r === 'fg_gym_arena') return sim.unlockedFlags.has('fg_east_to_gym');
                          if (r === 'fg_teacher_chamber') return sim.unlockedFlags.has('fg_east_to_teacher');
                          return true;
                        })
                    : dlcChapter === 'dlc_white_labyrinth'
                      ? WHITE_DAY_PATROL_ROOMS.filter((r) => {
                          if (r === 'wl_art_classroom') return sim.unlockedFlags.has('wl_wing1_to_art');
                          if (
                            r === 'wl_main_wing_2' ||
                            r === 'wl_student_lounge' ||
                            r === 'wl_infirmary' ||
                            r === 'wl_fountain_pool'
                          ) {
                            return sim.unlockedFlags.has('wl_foyer_to_wing2');
                          }
                          if (r === 'wl_auditorium') return sim.unlockedFlags.has('wl_wing2_to_auditorium');
                          if (r === 'wl_boiler_basement') return sim.unlockedFlags.has('wl_aud_to_boiler');
                          return true;
                        })
                    : dlcChapter === 'dlc_red_curse'
                      ? RED_CURSE_PATROL_ROOMS.filter((r) => {
                          if (r === 'rc_pool') return sim.unlockedFlags.has('rc_corr_to_pool');
                          if (r === 'rc_rooftop') return sim.unlockedFlags.has('rc_gym_to_roof');
                          return true;
                        })
                      : dlcChapter === 'dlc_lake_street'
                      ? LAKE_STREET_PATROL_ROOMS.filter((r) => {
                          const fl = ROOMS[r].floor ?? 1;
                          if (r === 'ls_infirmary' && !sim.unlockedFlags.has('ls_corr_to_inf')) return false;
                          if (r === 'ls_art_wing' && !sim.unlockedFlags.has('ls_ent_to_art')) return false;
                          if (fl === 2 && !sim.unlockedFlags.has('ls_corr_to_f2')) return false;
                          if (fl === 4 && !sim.unlockedFlags.has('ls_past_revealed')) return false;
                          if (fl >= 5 && !sim.unlockedFlags.has('ls_f4_code_unlocked')) return false;
                          if (fl >= 6 && !sim.unlockedFlags.has('ls_f5_to_f6_open')) return false;
                          if (fl >= 8 && !sim.unlockedFlags.has('ls_f7_solved')) return false;
                          if (fl >= 13 && !sim.unlockedFlags.has('ls_f12_to_f13')) return false;
                          if (fl >= 17 && !sim.unlockedFlags.has('ls_f16_solved')) return false;
                          return true;
                        })
                      : MAIN_PATROL_ROOMS;

            if (cRepelStalker && sim.stalkerRoom === sim.roomId) {
              const otherRooms = activePatrolRooms.filter((r) => r !== sim.roomId);
              sim.stalkerRoom = otherRooms[0] ?? sim.stalkerRoom;
              sim.stalkerChasing = false;
              sim.stalkerMode = 'patrol';
              sim.stalkerSuspicion = 0;
              sim.stalkerChaseTime = 0;
            }

            const isHard = settings.difficulty === 'hard';
            const isNightmare = settings.difficulty === 'nightmare';
            const isHardOrNightmare = isHard || isNightmare;

            // Sprinting creates noise that attracts Hard/Nightmare Stalker even across nearby rooms
            if (
              isHardOrNightmare &&
              sim.playerMoving &&
              isSprinting &&
              !cSilentSteps &&
              !hasQuietBoots &&
              !cInvisible &&
              !isRoomSafe(sim.roomId)
            ) {
              sim.stalkerSuspicion = Math.min(100, sim.stalkerSuspicion + (isNightmare ? 24 : 16) * dt);
              sim.stalkerLastKnownRoom = sim.roomId;
              sim.stalkerLastKnownX = sim.playerX;
              sim.stalkerLastKnownY = sim.playerY;
            } else if (sim.stalkerRoom !== sim.roomId || sim.isHiding) {
              sim.stalkerSuspicion = Math.max(0, sim.stalkerSuspicion - (sim.isHiding ? 5.5 : 3.5) * dt);
            }

            const isStalkerStunned = sim.stalkerStunTimer > 0;
            const es4WatcherDormant =
              extraChapter === 'extra_year_1984' &&
              (!sim.unlockedFlags.has('es4_watcher_awakened') ||
                sim.unlockedFlags.has('es4_death_ending_pending'));
            const es5DuelDormant = extraChapter === 'extra_the_move';
            const fgEndDormant =
              dlcChapter === 'dlc_final_game' &&
              (sim.unlockedFlags.has('fg_fighter_pending') ||
                sim.unlockedFlags.has('fg_dlc3_ending_pending') ||
                sim.unlockedFlags.has('fg_ending_arrested'));
            const wlEndDormant =
              dlcChapter === 'dlc_white_labyrinth' &&
              (sim.unlockedFlags.has('wl_dlc4_ending_pending') ||
                sim.unlockedFlags.has('wl_ending_dawn') ||
                sim.unlockedFlags.has('wl_ending_seal'));
            const stalkerFrozenNow =
              cFreezeStalker ||
              isStalkerStunned ||
              es4WatcherDormant ||
              es5DuelDormant ||
              fgEndDormant ||
              wlEndDormant;

            if (!stalkerFrozenNow) {
              if (sim.stalkerFollowRoom) {
                sim.stalkerFollowTimer -= dt;
                if (sim.stalkerFollowTimer <= 0) {
                  const targetRoom = ROOMS[sim.stalkerFollowRoom];
                  sim.stalkerRoom = sim.stalkerFollowRoom;
                  sim.stalkerX = sim.stalkerFollowSpawnX || targetRoom.spawnX * TILE_SIZE + TILE_SIZE / 2;
                  sim.stalkerY = sim.stalkerFollowSpawnY || targetRoom.spawnY * TILE_SIZE + TILE_SIZE / 2;
                  sim.stalkerFollowRoom = null;
                  sim.stalkerCheckedLockers.clear();
                  sim.stalkerInspectingLockerId = null;
                  sim.stalkerInspectPauseTimer = 0;
                  sim.stalkerMode = sim.stalkerChasing ? 'chase' : 'investigate';
                  sim.stalkerSearchTimer = isNightmare ? 9 : 6.5;
                  sim.stalkerTargetX = sim.stalkerLastKnownX;
                  sim.stalkerTargetY = sim.stalkerLastKnownY;
                  if (sim.stalkerRoom === sim.roomId) {
                    soundEngine.playDoorCreak();
                  }
                }
              } else if (sim.stalkerRoom !== sim.roomId) {
                const noiseAccel =
                  isHardOrNightmare && sim.playerMoving && isSprinting && !cSilentSteps && !hasQuietBoots
                    ? isNightmare
                      ? 1.95
                      : 1.45
                    : 1;
                sim.stalkerPatrolTimer -= dt * noiseAccel;

                if (sim.stalkerPatrolTimer <= 0 && !sim.stalkerChasing) {
                  sim.stalkerPatrolTimer = diffCfg.patrolSwitchSec;
                  sim.stalkerPursuitHops = 0;
                  sim.stalkerCheckedLockers.clear();
                  sim.stalkerInspectingLockerId = null;
                  sim.stalkerInspectPauseTimer = 0;

                  const pastGrace =
                    extraChapter === 'extra_yumo_request'
                      ? sim.unlockedFlags.has('es_hunt_active')
                      : sim.elapsedSeconds >= diffCfg.initialGraceSec;
                  let nextRoom: RoomId | null = null;
                  let entryX: number | null = null;
                  let entryY: number | null = null;

                  // Hard & Nightmare: intelligent door-graph hunting toward the player's room
                  if (
                    isHardOrNightmare &&
                    pastGrace &&
                    !isRoomSafe(sim.roomId) &&
                    !cRepelStalker
                  ) {
                    const step = findNextRoomStep(
                      sim.stalkerRoom,
                      sim.roomId,
                      sim.unlockedFlags,
                      isRoomSafe
                    );
                    const huntBias = isNightmare
                      ? sim.stalkerSuspicion >= 35
                        ? 0.94
                        : 0.8
                      : sim.stalkerSuspicion >= 40
                        ? 0.88
                        : 0.65;

                    if (step && Math.random() < huntBias) {
                      const tooCloseToDoor =
                        step.nextRoom === sim.roomId &&
                        Math.hypot(step.spawnX - sim.playerX, step.spawnY - sim.playerY) < 88;
                      if (!tooCloseToDoor) {
                        nextRoom = step.nextRoom;
                        entryX = step.spawnX;
                        entryY = step.spawnY;
                      } else {
                        // Retry briefly later so it enters cleanly when player clears doorway
                        sim.stalkerPatrolTimer = 1.6;
                        nextRoom = sim.stalkerRoom;
                      }
                    }
                  }

                  if (!nextRoom) {
                    const hideLockedMedium = !dlcChapter && !extraChapter && settings.difficulty === 'medium' && sim.isHiding;
                    const candidates = activePatrolRooms.filter(
                      (r) =>
                        r !== sim.stalkerRoom &&
                        (pastGrace || r !== sim.roomId) &&
                        (!hideLockedMedium || r !== sim.roomId)
                    );
                    const pool = candidates.length > 0 ? candidates : activePatrolRooms;
                    const ambushChance =
                      !pastGrace || hideLockedMedium
                        ? 0
                        : isHardOrNightmare
                          ? isNightmare
                            ? 0.42
                            : 0.3
                          : sim.elapsedSeconds < 90
                            ? 0.25
                            : (ROOMS[sim.roomId].floor ?? 1) >= 4
                              ? 0.52
                              : 0.4;
                    nextRoom =
                      Math.random() < ambushChance && !isRoomSafe(sim.roomId) && !cRepelStalker
                        ? sim.roomId
                        : pool[Math.floor(Math.random() * pool.length)];
                  }

                  if (nextRoom !== sim.stalkerRoom) {
                    const rDef = ROOMS[nextRoom];
                    sim.stalkerRoom = nextRoom;

                    if (entryX !== null && entryY !== null) {
                      sim.stalkerX = entryX;
                      sim.stalkerY = entryY;
                      if (nextRoom === sim.roomId) {
                        soundEngine.playDoorCreak();
                      }
                    } else if (nextRoom === sim.roomId) {
                      const cornerSpots = [
                        { x: 2.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
                        { x: (rDef.width - 2.5) * TILE_SIZE, y: 2.5 * TILE_SIZE },
                        { x: 2.5 * TILE_SIZE, y: (rDef.height - 2.5) * TILE_SIZE },
                        { x: (rDef.width - 2.5) * TILE_SIZE, y: (rDef.height - 2.5) * TILE_SIZE },
                      ];
                      cornerSpots.sort(
                        (a, b) =>
                          Math.hypot(b.x - sim.playerX, b.y - sim.playerY) -
                          Math.hypot(a.x - sim.playerX, a.y - sim.playerY)
                      );
                      const chosen =
                        cornerSpots.find((c) => !isBlocked(nextRoom!, c.x, c.y, 12)) ?? cornerSpots[0];
                      sim.stalkerX = chosen.x;
                      sim.stalkerY = chosen.y;
                      soundEngine.playDoorCreak();
                    } else {
                      sim.stalkerX = rDef.spawnX * TILE_SIZE + TILE_SIZE / 2;
                      sim.stalkerY = rDef.spawnY * TILE_SIZE + TILE_SIZE / 2;
                    }

                    sim.stalkerMode =
                      isHardOrNightmare && nextRoom === sim.roomId ? 'investigate' : 'patrol';
                    sim.stalkerSearchTimer = isNightmare ? 8.5 : 6.0;
                    sim.stalkerTargetX =
                      nextRoom === sim.roomId && isHardOrNightmare
                        ? sim.stalkerLastKnownRoom === sim.roomId
                          ? sim.stalkerLastKnownX
                          : (rDef.width * TILE_SIZE) / 2
                        : (rDef.width * TILE_SIZE) / 2;
                    sim.stalkerTargetY =
                      nextRoom === sim.roomId && isHardOrNightmare
                        ? sim.stalkerLastKnownRoom === sim.roomId
                          ? sim.stalkerLastKnownY
                          : (rDef.height * TILE_SIZE) / 2
                        : (rDef.height * TILE_SIZE) / 2;
                  }
                }
              }
            }

            // Main story on Medium: hiding in a locker for 5 seconds makes the stalker disappear
            if (!dlcChapter && !extraChapter && settings.difficulty === 'medium' && sim.isHiding) {
              if (sim.stalkerRoom === sim.roomId || sim.stalkerFollowRoom === sim.roomId) {
                sim.lockerHideTimer += dt;
                if (sim.lockerHideTimer >= 5) {
                  const otherRooms = MAIN_PATROL_ROOMS.filter((r) => r !== sim.roomId);
                  const awayRoom =
                    otherRooms[Math.floor(Math.random() * otherRooms.length)] ?? 'basement';
                  const awayDef = ROOMS[awayRoom];
                  sim.stalkerRoom = awayRoom;
                  sim.stalkerX = awayDef.spawnX * TILE_SIZE + TILE_SIZE / 2;
                  sim.stalkerY = awayDef.spawnY * TILE_SIZE + TILE_SIZE / 2;
                  sim.stalkerFollowRoom = null;
                  sim.stalkerFollowTimer = 0;
                  sim.stalkerChasing = false;
                  sim.stalkerSawHiding = false;
                  sim.stalkerMode = 'patrol';
                  sim.stalkerSuspicion = 0;
                  sim.stalkerChaseTime = 0;
                  sim.stalkerPatrolTimer = diffCfg.patrolSwitchSec;
                  sim.lockerHideTimer = 0;
                }
              } else {
                sim.lockerHideTimer = 0;
              }
            } else {
              sim.lockerHideTimer = 0;
            }

            const sameRoom =
              sim.stalkerRoom === sim.roomId &&
              !isRoomSafe(sim.roomId) &&
              !sim.unlockedFlags.has('es2_janitor_revealed') &&
              !sim.unlockedFlags.has('es2_window_ending_pending') &&
              !es4WatcherDormant &&
              !es5DuelDormant;
            const dist = sameRoom
              ? Math.hypot(sim.playerX - sim.stalkerX, sim.playerY - sim.stalkerY)
              : 999;

            if (sameRoom) {
              const visualRange =
                diffCfg.stalkerSight *
                (hasShadowCloak ? 0.72 : 1) *
                (hasQuietBoots || cSilentSteps ? 0.85 : 1);
              const noiseRange =
                diffCfg.hearingRange *
                (isSprinting && !cSilentSteps ? 1.28 : 0.45) *
                (hasQuietBoots || cSilentSteps ? 0.55 : 1) *
                (hasShadowCloak ? 0.8 : 1);
              const hasLOS = hasRoomLineOfSight(
                sim.roomId,
                sim.stalkerX,
                sim.stalkerY,
                sim.playerX,
                sim.playerY,
                sim.unlockedFlags,
                7
              );

              const sawHidingThreat =
                sim.isHiding &&
                sim.stalkerSawHiding &&
                isHardOrNightmare &&
                !cInvisible &&
                !stalkerFrozenNow;

              const spottedEasyMed =
                !isHardOrNightmare &&
                !sim.isHiding &&
                !cInvisible &&
                !stalkerFrozenNow &&
                dist < visualRange * (isSprinting && !cSilentSteps ? 1.35 : 1);

              const heardSprintSameRoom =
                isHardOrNightmare &&
                !sim.isHiding &&
                !cInvisible &&
                !stalkerFrozenNow &&
                sim.playerMoving &&
                isSprinting &&
                !cSilentSteps &&
                dist < noiseRange;

              const spottedHardNightmare =
                isHardOrNightmare &&
                !cInvisible &&
                !stalkerFrozenNow &&
                (sawHidingThreat ||
                  (!sim.isHiding &&
                    ((hasLOS && dist < visualRange) ||
                      dist < (isNightmare ? 148 : 108) ||
                      (heardSprintSameRoom && dist < noiseRange * 0.72))));

              if (spottedEasyMed || spottedHardNightmare) {
                if (!sim.stalkerChasing) {
                  sim.stalkerChasing = true;
                  sim.stalkerChaseTime = 0;
                  soundEngine.playChaseSting();
                  if (dlcChapter === 'dlc_white_labyrinth') {
                    showStatusNotice(tRef.current.story.wl_janitor_stalker_cue, 3.0);
                  }
                  if (isNightmare && sim.illusionCooldown <= 0 && sim.sanity < 80 && Math.random() < 0.35) {
                    triggerNightmareIllusion(false);
                  }
                }
                sim.stalkerMode = 'chase';
                sim.stalkerPursuitHops = 0;
                sim.stalkerSuspicion = 100;
                sim.stalkerSearchTimer = isNightmare ? 9.5 : 7.0;
                sim.stalkerLastKnownRoom = sim.roomId;
                sim.stalkerLastKnownX = sim.playerX;
                sim.stalkerLastKnownY = sim.playerY;
                sim.stalkerInspectingLockerId = null;
                sim.stalkerInspectPauseTimer = 0;
              } else if (heardSprintSameRoom) {
                // Heard sprint behind obstacles: rushes toward noise origin
                if (sim.stalkerMode === 'patrol') {
                  sim.stalkerMode = 'investigate';
                }
                sim.stalkerSearchTimer = isNightmare ? 8.5 : 6.0;
                sim.stalkerLastKnownRoom = sim.roomId;
                sim.stalkerLastKnownX = sim.playerX;
                sim.stalkerLastKnownY = sim.playerY;
              } else if (sim.stalkerChasing) {
                if (!isHardOrNightmare) {
                  if (sim.isHiding || cInvisible || dist > visualRange * 1.45) {
                    sim.stalkerChasing = false;
                    sim.stalkerMode = 'patrol';
                    sim.stalkerChaseTime = 0;
                    if (!sim.isHiding || cInvisible) {
                      sim.stalkerSawHiding = false;
                    }
                  }
                } else {
                  if (cInvisible) {
                    sim.stalkerChasing = false;
                    sim.stalkerSawHiding = false;
                    sim.stalkerMode = 'patrol';
                    sim.stalkerChaseTime = 0;
                  } else if (sim.isHiding && !sawHidingThreat) {
                    sim.stalkerChasing = false;
                    sim.stalkerChaseTime = 0;
                    sim.stalkerMode = 'search_locker';
                    sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, isNightmare ? 66 : 50);
                    sim.stalkerSearchTimer = isNightmare ? 9.5 : 7.0;
                  } else if (!hasLOS) {
                    sim.stalkerSearchTimer -= dt;
                    if (sim.stalkerSearchTimer <= 0 || dist > visualRange * 1.65) {
                      sim.stalkerChasing = false;
                      sim.stalkerChaseTime = 0;
                      sim.stalkerMode = 'investigate';
                      sim.stalkerSearchTimer = isNightmare ? 7.0 : 5.0;
                    }
                  }
                }
              }

              if (!stalkerFrozenNow) {
                let tx = sim.stalkerTargetX;
                let ty = sim.stalkerTargetY;
                let spd = diffCfg.patrolSpeed;

                if (sim.stalkerChasing && (!sim.isHiding || sawHidingThreat) && !cInvisible) {
                  sim.stalkerChaseTime += dt;
                  const surge = isHardOrNightmare ? Math.min(1, sim.stalkerChaseTime / 3.4) : 0;
                  const baseSpd =
                    diffCfg.stalkerSpeed + (diffCfg.maxChaseSpeed - diffCfg.stalkerSpeed) * surge;
                  spd =
                    baseSpd *
                    (sim.unlockedFlags.has('altar_purified') ? 0.72 : 1) *
                    (hasRosary && dist < 330 ? 0.78 : 1);

                  if (hasLOS || sawHidingThreat || !isHardOrNightmare) {
                    if (dlcChapter === 'dlc_lake_street' && isHardOrNightmare && dist > 110) {
                      const rDef = ROOMS[sim.stalkerRoom];
                      const lead = isNightmare ? 0.24 : 0.16;
                      tx = Math.max(
                        TILE_SIZE * 1.4,
                        Math.min((rDef.width - 1.4) * TILE_SIZE, sim.playerX + sim.stalkerPlayerVx * lead)
                      );
                      ty = Math.max(
                        TILE_SIZE * 1.4,
                        Math.min((rDef.height - 1.4) * TILE_SIZE, sim.playerY + sim.stalkerPlayerVy * lead)
                      );
                    } else {
                      tx = sim.playerX;
                      ty = sim.playerY;
                    }
                  } else {
                    // Predictive cut-off slightly ahead of player's last movement vector
                    const rDef = ROOMS[sim.stalkerRoom];
                    const pred =
                      dlcChapter === 'dlc_lake_street'
                        ? isNightmare
                          ? 0.48
                          : 0.34
                        : isNightmare
                          ? 0.35
                          : 0.22;
                    tx = Math.max(
                      TILE_SIZE * 1.5,
                      Math.min(
                        (rDef.width - 1.5) * TILE_SIZE,
                        sim.stalkerLastKnownX + sim.stalkerPlayerVx * pred
                      )
                    );
                    ty = Math.max(
                      TILE_SIZE * 1.5,
                      Math.min(
                        (rDef.height - 1.5) * TILE_SIZE,
                        sim.stalkerLastKnownY + sim.stalkerPlayerVy * pred
                      )
                    );
                  }
                } else if (isHardOrNightmare && sim.stalkerMode === 'search_locker' && !cInvisible) {
                  sim.stalkerSearchTimer -= dt;
                  if (sim.stalkerInspectingLockerId) {
                    if (sim.stalkerInspectPauseTimer > 0) {
                      spd = 0;
                      sim.stalkerInspectPauseTimer -= dt;
                      const lProp = ROOMS[sim.roomId].props.find(
                        (p) => p.id === sim.stalkerInspectingLockerId
                      );
                      if (lProp && sim.isHiding) {
                        const lx = (lProp.x + lProp.w / 2) * TILE_SIZE;
                        const ly = (lProp.y + lProp.h / 2) * TILE_SIZE;
                        const playerInsideThisLocker =
                          Math.hypot(sim.playerX - lx, sim.playerY - ly) < 62;
                        const catchThreshold = isNightmare ? 55 : 74;
                        if (
                          playerInsideThisLocker &&
                          sim.stalkerSuspicion >= catchThreshold &&
                          sim.stalkerInspectPauseTimer < 0.32
                        ) {
                          // Discovered hiding in the suspicious locker!
                          sim.stalkerSawHiding = true;
                          sim.stalkerChasing = true;
                          sim.stalkerMode = 'chase';
                          sim.stalkerInspectingLockerId = null;
                          sim.stalkerInspectPauseTimer = 0;
                        }
                      }
                      if (sim.stalkerInspectPauseTimer <= 0 && sim.stalkerInspectingLockerId) {
                        sim.stalkerCheckedLockers.add(sim.stalkerInspectingLockerId);
                        sim.stalkerInspectingLockerId = null;
                      }
                    } else {
                      const lInfo = findLockerToInspect(
                        sim.roomId,
                        sim.stalkerLastKnownX,
                        sim.stalkerLastKnownY,
                        sim.stalkerCheckedLockers,
                        isNightmare ? 540 : 400
                      );
                      if (lInfo && lInfo.prop.id === sim.stalkerInspectingLockerId) {
                        tx = lInfo.standX;
                        ty = lInfo.standY;
                        if (Math.hypot(tx - sim.stalkerX, ty - sim.stalkerY) < 28) {
                          soundEngine.playLockerRattle();
                          sim.stalkerInspectPauseTimer = isNightmare ? 0.72 : 0.96;
                          spd = 0;
                        }
                      } else {
                        sim.stalkerInspectingLockerId = null;
                      }
                    }
                  } else {
                    const lInfo = findLockerToInspect(
                      sim.roomId,
                      sim.stalkerLastKnownX,
                      sim.stalkerLastKnownY,
                      sim.stalkerCheckedLockers,
                      isNightmare ? 540 : 400
                    );
                    if (lInfo && sim.stalkerSearchTimer > 0) {
                      sim.stalkerInspectingLockerId = lInfo.prop.id;
                      tx = lInfo.standX;
                      ty = lInfo.standY;
                    } else {
                      sim.stalkerMode = 'patrol';
                      sim.stalkerPatrolTimer = Math.min(sim.stalkerPatrolTimer, 3.2);
                    }
                  }
                } else if (isHardOrNightmare && sim.stalkerMode === 'investigate') {
                  sim.stalkerSearchTimer -= dt;
                  tx = sim.stalkerLastKnownX;
                  ty = sim.stalkerLastKnownY;
                  spd = diffCfg.patrolSpeed * 1.12;
                  if (
                    Math.hypot(tx - sim.stalkerX, ty - sim.stalkerY) < 34 ||
                    sim.stalkerSearchTimer <= 0
                  ) {
                    if (sim.stalkerSuspicion >= 28) {
                      sim.stalkerMode = 'search_locker';
                      sim.stalkerSearchTimer = isNightmare ? 7.5 : 5.5;
                    } else {
                      sim.stalkerMode = 'patrol';
                      sim.stalkerPatrolTimer = Math.min(sim.stalkerPatrolTimer, 3.5);
                    }
                  }
                } else {
                  if (isHardOrNightmare) {
                    sim.stalkerPatrolTimer -= dt * (isNightmare ? 0.55 : 0.35);
                    if (sim.stalkerPatrolTimer <= 0) {
                      const nextDoor = findDoorPointTowardRoom(
                        sim.stalkerRoom,
                        sim.roomId,
                        sim.unlockedFlags,
                        isRoomSafe
                      );
                      if (nextDoor) {
                        sim.stalkerTargetX = nextDoor.x;
                        sim.stalkerTargetY = nextDoor.y;
                      }
                      sim.stalkerPatrolTimer = diffCfg.patrolSwitchSec * 0.55;
                    }
                  }
                  if (Math.hypot(tx - sim.stalkerX, ty - sim.stalkerY) < 28) {
                    const rDef = ROOMS[sim.stalkerRoom];
                    sim.stalkerTargetX = (2 + Math.random() * (rDef.width - 4)) * TILE_SIZE;
                    sim.stalkerTargetY = (2 + Math.random() * (rDef.height - 4)) * TILE_SIZE;
                    tx = sim.stalkerTargetX;
                    ty = sim.stalkerTargetY;
                  }
                }

                if (spd > 0) {
                  const steer = computeRoomSteerTarget(
                    sim.roomId,
                    sim.stalkerX,
                    sim.stalkerY,
                    tx,
                    ty,
                    sim.unlockedFlags
                  );
                  const sdx = steer.x - sim.stalkerX;
                  const sdy = steer.y - sim.stalkerY;
                  const sDist = Math.hypot(sdx, sdy);
                  if (sDist > 3) {
                    const snx = (sdx / sDist) * spd * dt;
                    const sny = (sdy / sDist) * spd * dt;
                    let moved = false;
                    if (!isBlocked(sim.stalkerRoom, sim.stalkerX + snx, sim.stalkerY, 12)) {
                      sim.stalkerX += snx;
                      moved = true;
                    }
                    if (!isBlocked(sim.stalkerRoom, sim.stalkerX, sim.stalkerY + sny, 12)) {
                      sim.stalkerY += sny;
                      moved = true;
                    }
                    // Anti-corner slide fallback
                    if (!moved) {
                      const altX = (-sdy / sDist) * spd * 0.65 * dt;
                      const altY = (sdx / sDist) * spd * 0.65 * dt;
                      if (!isBlocked(sim.stalkerRoom, sim.stalkerX + altX, sim.stalkerY + altY, 12)) {
                        sim.stalkerX += altX;
                        sim.stalkerY += altY;
                      } else if (
                        !isBlocked(sim.stalkerRoom, sim.stalkerX - altX, sim.stalkerY - altY, 12)
                      ) {
                        sim.stalkerX -= altX;
                        sim.stalkerY -= altY;
                      }
                    }
                    soundEngine.playStalkerFootstep(sim.stalkerChasing, dist);
                  }
                }
              }

              if (dist < 330 && !isStalkerStunned && !sim.isHiding && !cInvisible && !cInfiniteSanity) {
                soundEngine.updateHeartbeat(dist, settings.difficulty === 'nightmare');
                const proximityFactor = 1 - dist / 330;
                const amuletMult = (hasAmulet ? 0.55 : 1) * (hasCrystalCharm ? 0.8 : 1) * (hasTearStone ? 0.65 : 1);
                sim.sanity = Math.max(
                  0,
                  sim.sanity - diffCfg.sanityDrain * (0.45 + proximityFactor * 1.35) * amuletMult * dt
                );

                if (sim.sanity < 32 && !sim.warnedLowSanity) {
                  sim.warnedLowSanity = true;
                  pushDialogue([{ speaker: 'player', text: tRef.current.story.sanity_low_warn, emotion: 'panicked' }]);
                }

                if (sim.sanity <= 0 && !cPanicImmunity) {
                  if (!cInfiniteHp) sim.hp -= 20;
                  sim.sanity = 20;
                  sim.shakeTimer = 0.5;
                  sim.shakeIntensity = 9;
                  soundEngine.playHitDamage();
                  if (sim.hp <= 0 && !cInfiniteHp) {
                    handleFatalPlayerHit('sanity');
                    return;
                  }
                }
              } else {
                const passiveRegen = (hasRosary ? 1.8 : 0) + (hasYumoRibbon ? 1.5 : 0) + (hasTearStone ? 1.5 : 0);
                sim.sanity = Math.min(100, sim.sanity + ((sim.isHiding ? 4.5 : 2.0) + passiveRegen) * dt);
              }

              // Hard & Nightmare: if the stalker saw the player enter the locker, it rips the locker door open!
              if (sawHidingThreat && !isStalkerStunned && dist < 44 && sim.invulnTimer <= 0) {
                sim.isHiding = false;
                sim.stalkerSawHiding = false;
                soundEngine.playDoorCreak();
                soundEngine.playChaseSting();
                soundEngine.playHitDamage();
                sim.hitstopTimer = 0.08;
                sim.shakeTimer = 0.6;
                sim.shakeIntensity = 12;
                sim.invulnTimer = 1.65;

                if (!cInfiniteHp) {
                  const incomingDamage = Math.round(diffCfg.damage * (hasCrystalCharm ? 0.75 : 1));
                  if (sim.hp - incomingDamage <= 0 && hasAmulet && !sim.amuletUsed) {
                    sim.amuletUsed = true;
                    sim.hp = 25;
                  } else {
                    sim.hp -= incomingDamage;
                  }
                }

                const kdx = sim.playerX - sim.stalkerX;
                const kdy = sim.playerY - sim.stalkerY;
                const kMag = Math.max(1, Math.hypot(kdx, kdy));
                const kx = sim.playerX + (kdx / kMag) * 36;
                const ky = sim.playerY + (kdy / kMag) * 36;
                if (!isBlocked(sim.roomId, kx, ky, 13, cNoclip)) {
                  sim.playerX = kx;
                  sim.playerY = ky;
                }

                if (sim.hp <= 0 && !cInfiniteHp) {
                  handleFatalPlayerHit('stalker');
                  return;
                }

                pushDialogue([{ speaker: 'player', text: tRef.current.story.stalker_opened_locker, emotion: 'panicked' }]);
              }

              if (!sim.isHiding && !cInvisible && !stalkerFrozenNow && !cInfiniteHp && dist < 30 && sim.invulnTimer <= 0) {
                soundEngine.playHitDamage();
                if (!cPanicImmunity) {
                  sim.hitstopTimer = 0.06;
                  sim.shakeTimer = 0.45;
                  sim.shakeIntensity = 11;
                }
                sim.invulnTimer = 1.75;

                const incomingDamage = Math.round(diffCfg.damage * (hasCrystalCharm ? 0.75 : 1));
                if (sim.hp - incomingDamage <= 0 && hasAmulet && !sim.amuletUsed) {
                  sim.amuletUsed = true;
                  sim.hp = 25;
                } else {
                  sim.hp -= incomingDamage;
                }

                const kdx = sim.playerX - sim.stalkerX;
                const kdy = sim.playerY - sim.stalkerY;
                const kMag = Math.max(1, Math.hypot(kdx, kdy));
                const kx = sim.playerX + (kdx / kMag) * 34;
                const ky = sim.playerY + (kdy / kMag) * 34;
                if (!isBlocked(sim.roomId, kx, ky, 13, cNoclip)) {
                  sim.playerX = kx;
                  sim.playerY = ky;
                }

                if (sim.hp <= 0) {
                  handleFatalPlayerHit('stalker');
                  return;
                }
              }
            } else {
              const passiveRegen = (hasRosary ? 1.8 : 0) + (hasYumoRibbon ? 1.5 : 0) + (hasTearStone ? 1.5 : 0);
              const recoveryRate = (isRoomSafe(sim.roomId) ? 7 : 3.2) + passiveRegen;
              sim.sanity = Math.min(100, sim.sanity + recoveryRate * dt);
              if (sim.sanity > 45) sim.warnedLowSanity = false;
            }
          }
        }

        const ctx = canvas ? canvas.getContext('2d') : null;
        const nearby = findNearbyTarget();
        const shakeAmt =
          !activeCheatsRef.current.has('panic_immunity') && sim.shakeTimer > 0
            ? sim.shakeIntensity * (sim.shakeTimer / 0.5)
            : 0;
        const shakeX = (Math.random() - 0.5) * shakeAmt;
        const shakeY = (Math.random() - 0.5) * shakeAmt;
        const sameRoom =
          sim.stalkerRoom === sim.roomId &&
          !isRoomSafe(sim.roomId) &&
          !sim.unlockedFlags.has('ls_finale_sequence') &&
          !sim.unlockedFlags.has('es_ending_sequence') &&
          !sim.unlockedFlags.has('es2_janitor_revealed') &&
          !sim.unlockedFlags.has('es2_window_ending_pending') &&
          !(extraChapter === 'extra_the_move' && sim.unlockedFlags.has('es5_duel_won')) &&
          !(
            extraChapter === 'extra_year_1984' &&
            (!sim.unlockedFlags.has('es4_watcher_awakened') ||
              sim.unlockedFlags.has('es4_death_ending_pending'))
          ) &&
          !(
            dlcChapter === 'dlc_final_game' &&
            (sim.unlockedFlags.has('fg_fighter_pending') ||
              sim.unlockedFlags.has('fg_dlc3_ending_pending') ||
              sim.unlockedFlags.has('fg_ending_arrested'))
          ) &&
          !(
            dlcChapter === 'dlc_white_labyrinth' &&
            (sim.unlockedFlags.has('wl_dlc4_ending_pending') ||
              sim.unlockedFlags.has('wl_ending_dawn') ||
              sim.unlockedFlags.has('wl_ending_seal'))
          );
        const stalkerDist = sameRoom
          ? Math.hypot(sim.playerX - sim.stalkerX, sim.playerY - sim.stalkerY)
          : 999;
        sim.stalkerDistance = stalkerDist;

        const yumoAliveHere =
          (sim.roomId === 'f3_lounge' && !sim.unlockedFlags.has('yumo_died')) ||
          sim.roomId === 'es_f3_lounge' ||
          (extraChapter === 'extra_the_move' && sim.roomId === 'es5_f2_hall');
        const yumoDeadHere = sim.roomId === 'f3_lounge' && sim.unlockedFlags.has('yumo_died');
        const lucyIntroHere =
          (sim.roomId === 'ls_f3_hall' || sim.roomId === 'ls_library') &&
          !sim.unlockedFlags.has('ls_past_revealed');
        const lucyCompHere =
          dlcChapter === 'dlc_lake_street' &&
          sim.unlockedFlags.has('lucy_companion') &&
          !sim.unlockedFlags.has('ls_lucy_vanished') &&
          sim.roomId !== 'ls_past_memory';
        const lucyPresentHere = lucyIntroHere || lucyCompHere;
        const lucyCoords = lucyIntroHere
          ? sim.roomId === 'ls_f3_hall'
            ? { x: 11 * TILE_SIZE, y: 4.2 * TILE_SIZE }
            : { x: 11.8 * TILE_SIZE, y: 2.8 * TILE_SIZE }
          : lucyCompHere
            ? { x: sim.lucyX, y: sim.lucyY }
            : undefined;

        if (sim.camRoomId !== sim.roomId) {
          const snapZoom = getCameraZoom(w, h);
          const snapEffW = w / snapZoom;
          const snapEffH = h / snapZoom;
          const snapRoom = ROOMS[sim.roomId];
          const snapMapW = snapRoom.width * TILE_SIZE;
          const snapMapH = snapRoom.height * TILE_SIZE;
          sim.camRoomId = sim.roomId;
          sim.camX =
            snapMapW > snapEffW
              ? Math.max(0, Math.min(snapMapW - snapEffW, sim.playerX - snapEffW / 2))
              : (snapMapW - snapEffW) / 2;
          sim.camY =
            snapMapH > snapEffH
              ? Math.max(0, Math.min(snapMapH - snapEffH, sim.playerY - snapEffH / 2))
              : (snapMapH - snapEffH) / 2;
        }

        const isCollapsedIntro =
          !savedInit &&
          sim.timeSec < 0.05 &&
          dialogueOpenRef.current &&
          !sim.roomId.startsWith('es5_home_');

        if (ctx && canvas) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderGameCanvas(ctx, w, h, {
            room: ROOMS[sim.roomId],
            playerX: sim.playerX,
            playerY: sim.playerY,
            playerAngle: sim.playerAngle,
            playerMoving: sim.playerMoving,
            playerGender: profile.gender,
            playerCollapsed: isCollapsedIntro,
            camX: sim.camX,
            camY: sim.camY,
            isSebastian: extraChapter === 'extra_missing_1985',
            isMateus1984: extraChapter === 'extra_year_1984',
            isSiko: dlcChapter === 'dlc_white_labyrinth',
            isHiding: sim.isHiding,
            hasTacticalFlashlight:
              hasItem('tactical_flashlight') ||
              hasItem('yumo_ribbon') ||
              hasItem('ls_lucy_ribbon') ||
              activeCheatsRef.current.has('god_aura'),
            stalkerActive: sameRoom,
            stalkerX: sim.stalkerX,
            stalkerY: sim.stalkerY,
            stalkerChasing: sim.stalkerChasing,
            stalkerDistance: stalkerDist,
            sanity: sim.sanity,
            difficulty: settings.difficulty,
            timeSec: sim.timeSec,
            shakeX,
            shakeY,
            collectedInteractIds: sim.collectedIds,
            unlockedFlags: sim.unlockedFlags,
            nearbyInteractLabel: null,
            nearbyInteractPos: null,
            rainbowBookSpawned: sim.rainbowBookSpawned,
            cheatNightVision: activeCheatsRef.current.has('night_vision'),
            cheatOmniFlashlight: activeCheatsRef.current.has('omni_flashlight'),
            cheatInvisible: activeCheatsRef.current.has('invisibility'),
            cheatRadar: activeCheatsRef.current.has('stalker_radar'),
            illusionActive: sim.illusionTimer > 0,
            illusionStalkerX: sim.illusionStalkerX,
            illusionStalkerY: sim.illusionStalkerY,
            yumoPresent: yumoAliveHere,
            yumoPos: yumoAliveHere
              ? extraChapter === 'extra_the_move' && sim.roomId === 'es5_f2_hall'
                ? { x: 7.2 * TILE_SIZE, y: 6 * TILE_SIZE }
                : { x: 5 * TILE_SIZE, y: 8 * TILE_SIZE }
              : yumoDeadHere
                ? { x: 7 * TILE_SIZE, y: 8 * TILE_SIZE }
                : undefined,
            yumoFallen: yumoDeadHere,
            lucyPresent: lucyPresentHere,
            lucyPos: lucyCoords,
            lucyGhostly: lucyCompHere,
            militaPresent:
              dlcChapter === 'dlc_white_labyrinth' &&
              (sim.roomId === 'wl_main_foyer' || sim.roomId === 'wl_inner_sanctum'),
            militaPos:
              sim.roomId === 'wl_inner_sanctum'
                ? { x: 11 * TILE_SIZE, y: 8 * TILE_SIZE }
                : { x: 9 * TILE_SIZE, y: 6.5 * TILE_SIZE },
            blockerGhostPresent:
              sim.roomId === 'atrium' && sim.unlockedFlags.has('easy_f2_ghost_blocking'),
            blockerGhostPos: { x: 19.5 * TILE_SIZE, y: 2.15 * TILE_SIZE },
            firstVictimGhostPresent:
              extraChapter === 'extra_yumo_request' &&
              sim.roomId === 'es_lib_2' &&
              !sim.unlockedFlags.has('es_golden_ball_given'),
            firstVictimGhostPos: { x: 12 * TILE_SIZE, y: 3.3 * TILE_SIZE },
            janitorPresent:
              (extraChapter === 'extra_missing_1985' &&
                sim.roomId === 'es2_f2_corridor' &&
                sim.unlockedFlags.has('es2_janitor_revealed')) ||
              (extraChapter === 'extra_year_1984' &&
                sim.roomId === 'es4_atrium' &&
                sim.unlockedFlags.has('es4_death_ending_pending')) ||
              (dlcChapter === 'dlc_final_game' &&
                sim.roomId === 'fg_janitor_lair' &&
                !sim.unlockedFlags.has('fg_ending_arrested')),
            janitorPos:
              dlcChapter === 'dlc_final_game'
                ? { x: 11.5 * TILE_SIZE, y: 5 * TILE_SIZE }
                : extraChapter === 'extra_year_1984'
                  ? { x: 11 * TILE_SIZE, y: 12.2 * TILE_SIZE }
                  : { x: 18 * TILE_SIZE, y: 3.3 * TILE_SIZE },
            nightGuardPresent:
              extraChapter === 'extra_year_1984' &&
              sim.roomId === 'es4_basement' &&
              !sim.unlockedFlags.has('es4_watcher_awakened'),
            nightGuardPos: { x: 10.5 * TILE_SIZE, y: 9.5 * TILE_SIZE },
            motherPresent:
              extraChapter === 'extra_the_move' && sim.roomId === 'es5_home_downstairs',
            motherPos: { x: 9.5 * TILE_SIZE, y: 9.2 * TILE_SIZE },
            stalkerVariant:
              dlcChapter === 'dlc_red_curse'
                ? 'red_girl'
                : dlcChapter === 'dlc_lake_street'
                  ? 'blonde_ghost'
                  : dlcChapter === 'dlc_white_labyrinth'
                    ? 'wl_janitor'
                    : 'faceless',
            rcPlacedPartsCount: sim.rcPlacedParts.size,
            isNightmareDlc:
              dlcChapter === 'dlc_lake_street' && settings.difficulty === 'nightmare',
            stalkerStunnedTimer: sim.stalkerStunTimer,
            nightmareTraps: sim.nightmareTraps.filter((t) => t.active && t.roomId === sim.roomId),
            nightmareToiletPos:
              sim.roomId === 'ls_f2_bathroom' &&
              dlcChapter === 'dlc_lake_street' &&
              settings.difficulty === 'nightmare'
                ? sim.lsNightmareToiletPos
                : undefined,
            pistolBeam: sim.pistolBeam
              ? {
                  x1: sim.pistolBeam.x1,
                  y1: sim.pistolBeam.y1,
                  x2: sim.pistolBeam.x2,
                  y2: sim.pistolBeam.y2,
                  alpha: Math.min(1, sim.pistolBeam.timer / 0.2),
                }
              : null,
          });
        }

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.12) {
          hudSyncAccum = 0;
          soundEngine.updateMusicState(
            sim.stalkerChasing && sameRoom && sim.stalkerStunTimer <= 0,
            sim.illusionTimer > 0
          );
          const fgSaved = dlcChapter === 'dlc_final_game' ? getFgSavedCount(sim.unlockedFlags) : 0;
          const seals =
            dlcChapter === 'dlc_final_game'
              ? fgSaved
              : dlcChapter === 'dlc_white_labyrinth'
                ? getWlTalismansCount(inventoryRef.current)
                : dlcChapter === 'dlc_red_curse'
                ? sim.rcPlacedParts.size
                : dlcChapter === 'dlc_lake_street'
                  ? sim.unlockedFlags.has('ls_curse_broken')
                    ? 3
                    : (hasItem('ls_consecrated_salt') ? 1 : 0) +
                      (hasItem('ls_silver_shard') ? 1 : 0) +
                      (hasItem('ls_black_candle') ? 1 : 0)
                  : (hasItem('bronze_seal') ? 1 : 0) +
                    (hasItem('silver_seal') ? 1 : 0) +
                    (hasItem('gold_seal') ? 1 : 0);

          setHud({
            hp: Math.max(0, Math.round(sim.hp)),
            maxHp: 100,
            sanity: Math.max(0, Math.round(sim.sanity)),
            maxSanity: 100,
            roomId: sim.roomId,
            sealsCount: seals,
            secretsFound: sim.secretsFound.size,
            stalkerDistance: Math.round(stalkerDist),
            stalkerRoom: sim.stalkerRoom,
            isChased: sim.stalkerChasing && sameRoom && sim.stalkerStunTimer <= 0,
            isHiding: sim.isHiding,
            nearbyPrompt: nearby?.label ?? null,
            elapsedSeconds: Math.floor(sim.elapsedSeconds),
            gamepadConnected: gpConnected,
            hasSmartphone: hasItem('cheat_smartphone'),
            activeCheatCount: activeCheatsRef.current.size,
            isIllusion: sim.illusionTimer > 0,
            hasInfinitePistol: hasItem('ls_infinite_pistol'),
            pistolCooldown: sim.pistolCooldown,
            stalkerStunTimer: Math.ceil(sim.stalkerStunTimer),
            rcDeathsCount: sim.rcDeathCount,
            fgSavedCount: fgSaved,
            backpackUsed: getBackpackUsed(inventoryRef.current),
            backpackMax: getBackpackLimits(sim.backpackTier).maxSlots,
            backpackTier: sim.backpackTier,
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current && canvasRef.current) {
      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        const canvas = canvasRef.current;
        if (!entry || !canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const tw = Math.max(1, Math.round(entry.contentRect.width * dpr));
        const th = Math.max(1, Math.round(entry.contentRect.height * dpr));
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
      });
      resizeObserver.observe(containerRef.current);
    }

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, [
    addItem,
    dlcChapter,
    extraChapter,
    findNearbyTarget,
    fireInfinitePistol,
    firstPerson3D,
    handleAction,
    handleFatalPlayerHit,
    handleTrapTap,
    hasItem,
    interactWithProp,
    isBlocked,
    isRoomSafe,
    onGameOver,
    onPause,
    onSetInventoryOpen,
    profile.gender,
    pushDialogue,
    settings.controlMode,
    settings.difficulty,
    showStatusNotice,
    triggerNightmareIllusion,
  ]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const renderObjectiveSummary = () =>
    extraChapter === 'extra_the_move' ? (
      <>
        <span className="font-mono-tabular">
          {t.hudPurifyingSword}:{' '}
          <strong className="text-amber-300">{hasItem('es5_purifying_sword') ? '1/1' : '0/1'}</strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudSecrets}: <strong className="text-emerald-300">{hud.secretsFound}/1</strong>
        </span>
      </>
    ) : extraChapter === 'extra_year_1984' ? (
      <>
        <span className="font-mono-tabular">
          {t.hudGateSeal}:{' '}
          <strong className="text-amber-300">{hasItem('es4_gate_seal') ? '1/1' : '0/1'}</strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudSecrets}: <strong className="text-emerald-300">{hud.secretsFound}/4</strong>
        </span>
      </>
    ) : extraChapter === 'extra_missing_1985' ? (
      <>
        <span className="font-mono-tabular">
          {t.hudDiaryPages}:{' '}
          <strong className="text-zinc-100">
            {
              (
                [
                  'es2_diary_1',
                  'es2_diary_2',
                  'es2_diary_3',
                  'es2_diary_4',
                  'es2_diary_5',
                  'es2_diary_6',
                ] as ItemId[]
              ).filter((id) => hasItem(id)).length
            }
            /6
          </strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudSecrets}: <strong className="text-emerald-300">{hud.secretsFound}/4</strong>
        </span>
      </>
    ) : extraChapter === 'extra_yumo_request' ? (
      <>
        <span className="font-mono-tabular">
          {t.hudCurseBook}:{' '}
          <strong className="text-purple-300">{hasItem('es_curse_book') ? '1/1' : '0/1'}</strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudSecrets}: <strong className="text-emerald-300">{hud.secretsFound}/5</strong>
        </span>
      </>
    ) : dlcChapter === 'dlc_final_game' ? (
      <>
        <span className="font-mono-tabular">
          {t.hudSavedHostages}: <strong className="text-red-300">{hud.fgSavedCount ?? 0}/11</strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudSecrets}: <strong className="text-emerald-300">{hud.secretsFound}/4</strong>
        </span>
      </>
    ) : dlcChapter === 'dlc_white_labyrinth' ? (
      <>
        <span className="font-mono-tabular">
          {t.hudSeals}: <strong className="text-sky-300">{hud.sealsCount}/4</strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudDiaryPages}:{' '}
          <strong className="text-zinc-100">
            {
              (
                [
                  'wl_diary_page_1',
                  'wl_diary_page_2',
                  'wl_diary_page_3',
                  'wl_diary_page_4',
                ] as ItemId[]
              ).filter((id) => hasItem(id)).length
            }
            /4
          </strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudSecrets}: <strong className="text-emerald-300">{hud.secretsFound}/4</strong>
        </span>
      </>
    ) : dlcChapter === 'dlc_red_curse' ? (
      <>
        <span className="font-mono-tabular">
          {t.hudBodyParts}: <strong className="text-red-300">{rcPlacedParts.length}/6</strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudDeathLoop}: <strong className="text-amber-300">#{rcDeathCount + 1}</strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudSecrets}: <strong className="text-emerald-300">{hud.secretsFound}/4</strong>
        </span>
      </>
    ) : dlcChapter === 'dlc_lake_street' ? (
      <>
        <span className="font-mono-tabular">
          Ritual: <strong className="text-amber-300">{hud.sealsCount}/3</strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudSecrets}: <strong className="text-emerald-300">{hud.secretsFound}/6</strong>
        </span>
      </>
    ) : (
      <>
        <span className="font-mono-tabular">
          {t.hudSeals}: <strong className="text-amber-300">{hud.sealsCount}/3</strong>
        </span>
        <span className="text-zinc-600">·</span>
        <span className="font-mono-tabular">
          {t.hudSecrets}: <strong className="text-emerald-300">{hud.secretsFound}/12</strong>
        </span>
      </>
    );

  const renderModals = () => (
    <>
      {fountainCodeOpen && (
        <FountainCodeModal
          t={t}
          onSuccess={() => {
            const sim = simRef.current;
            sim.unlockedFlags.add('f3_fountain_solved');
            onRecordProgressRef.current?.({ secrets: ['f3_fountain_solved'] });
            setFountainCodeOpen(false);
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.6;
            sim.shakeIntensity = 6;
            pushDialogue([{ speaker: 'player', text: t.story.fountain_code_solved, emotion: 'relieved' }]);
          }}
          onWrong={() => {
            const sim = simRef.current;
            if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
              sim.sanity = Math.max(0, sim.sanity - 5);
            }
          }}
          onClose={() => setFountainCodeOpen(false)}
        />
      )}

      {lsCodeModalOpen && (
        <FountainCodeModal
          t={t}
          expectedCode={[3, 4, 5]}
          accent="red"
          title={t.door345Title}
          description={t.door345Desc}
          submitLabel={t.door345Submit}
          wrongMessage={t.door345Wrong}
          onSuccess={() => {
            const sim = simRef.current;
            sim.unlockedFlags.add('ls_f4_code_unlocked');
            setLsCodeModalOpen(false);
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 6;
            pushDialogue([{ speaker: 'player', text: t.story.ls_f4_code_solved, emotion: 'relieved' }]);
          }}
          onWrong={() => {
            const sim = simRef.current;
            if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
              sim.sanity = Math.max(0, sim.sanity - 5);
            }
            sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 78);
            sim.stalkerLastKnownRoom = sim.roomId;
            sim.stalkerLastKnownX = sim.playerX;
            sim.stalkerLastKnownY = sim.playerY;
          }}
          onClose={() => setLsCodeModalOpen(false)}
        />
      )}

      {esCodeModalOpen && (
        <FountainCodeModal
          t={t}
          expectedCode={[2, 4, 7]}
          accent="red"
          title={t.libCode3Title}
          description={t.libCode3Desc}
          submitLabel={t.libCode3Submit}
          wrongMessage={t.libCode3Wrong}
          onSuccess={() => {
            const sim = simRef.current;
            sim.unlockedFlags.add('es_lib3_code_unlocked');
            setEsCodeModalOpen(false);
            soundEngine.playSecretPassage();
            sim.shakeTimer = 0.55;
            sim.shakeIntensity = 6;
            pushDialogue([{ speaker: 'player', text: t.story.es_lib3_code_solved, emotion: 'relieved' }]);
          }}
          onWrong={() => {
            const sim = simRef.current;
            if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
              sim.sanity = Math.max(0, sim.sanity - 5);
            }
            sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 78);
            sim.stalkerLastKnownRoom = sim.roomId;
            sim.stalkerLastKnownX = sim.playerX;
            sim.stalkerLastKnownY = sim.playerY;
          }}
          onClose={() => setEsCodeModalOpen(false)}
        />
      )}

      {es4CodeModalOpen && (
        <FountainCodeModal
          t={t}
          expectedCode={[8, 0, 6]}
          accent="amber"
          title={t.es4FountainTitle}
          description={t.es4FountainDesc}
          submitLabel={t.es4FountainSubmit}
          wrongMessage={t.es4FountainWrong}
          onSuccess={() => {
            const sim = simRef.current;
            sim.unlockedFlags.add('es4_f3_fountain_done');
            addItem('es4_knight_sword', 1);
            setEs4CodeModalOpen(false);
            soundEngine.playSecretPassage();
            soundEngine.playItemPickup();
            sim.shakeTimer = 0.65;
            sim.shakeIntensity = 6;
            pushDialogue([{ speaker: 'narrator', text: t.story.es4_f3_fountain_done, emotion: 'relieved' }]);
          }}
          onWrong={() => {
            const sim = simRef.current;
            if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
              sim.sanity = Math.max(0, sim.sanity - 6);
            }
            sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 82);
            sim.stalkerLastKnownRoom = sim.roomId;
            sim.stalkerLastKnownX = sim.playerX;
            sim.stalkerLastKnownY = sim.playerY;
          }}
          onClose={() => setEs4CodeModalOpen(false)}
        />
      )}

      {lockerCodeModal && (
        <LockerCodeModal
          t={t}
          language={settings.language}
          expectedCode={lockerCodeModal.code}
          hintText={lockerCodeModal.hint}
          onSuccess={() => {
            const sim = simRef.current;
            const modalId = lockerCodeModal.id;
            setLockerCodeModal(null);
            soundEngine.playItemPickup();
            sim.shakeTimer = 0.35;
            sim.shakeIntensity = 4;
            showStatusNotice(EXPANSION_UI_TEXT[settings.language].lockerKeypadUnlocked, 2.5);
            if (modalId === 'coded_locker_teachers') {
              sim.unlockedFlags.add('coded_locker_teachers_done');
              addItem('school_bento', 1, true);
              addItem('calming_pill', 1, true);
              pushDialogue([{ speaker: 'player', text: t.story.coded_locker_teachers_open, emotion: 'relieved' }]);
            } else if (modalId === 'coded_locker_comp') {
              sim.unlockedFlags.add('coded_locker_comp_done');
              addItem('energy_snack', 1, true);
              addItem('bandage', 1, true);
              pushDialogue([{ speaker: 'player', text: t.story.coded_locker_comp_open, emotion: 'relieved' }]);
            } else if (modalId === 'coded_locker_gym') {
              sim.unlockedFlags.add('coded_locker_gym_done');
              addItem('medkit', 1, true);
              addItem('cafeteria_coffee', 1, true);
              pushDialogue([{ speaker: 'player', text: t.story.coded_locker_gym_open, emotion: 'relieved' }]);
            } else if (modalId === 'coded_locker_wc') {
              sim.unlockedFlags.add('coded_locker_wc_done');
              addItem('calming_pill', 1, true);
              addItem('vending_soda', 1, true);
              pushDialogue([{ speaker: 'player', text: t.story.coded_locker_wc_open, emotion: 'relieved' }]);
            }
          }}
          onWrong={() => {
            const sim = simRef.current;
            if (!activeCheatsRef.current.has('infinite_sanity') && !activeCheatsRef.current.has('panic_immunity')) {
              sim.sanity = Math.max(0, sim.sanity - 4);
            }
            sim.stalkerSuspicion = Math.max(sim.stalkerSuspicion, 60);
            sim.stalkerLastKnownRoom = sim.roomId;
            sim.stalkerLastKnownX = sim.playerX;
            sim.stalkerLastKnownY = sim.playerY;
          }}
          onClose={() => setLockerCodeModal(null)}
        />
      )}

      {inventoryOpen && (
        <InventoryModal
          items={inventory}
          language={settings.language}
          t={t}
          backpackUsed={hud.backpackUsed}
          backpackMax={hud.backpackMax}
          backpackTier={hud.backpackTier}
          onDiscardItem={discardItem}
          onUseItem={consumeItem}
          onOpenSmartphone={() => setSmartphoneOpen(true)}
          onOpenRedDiary={dlcChapter === 'dlc_red_curse' ? () => setRedDiaryOpen(true) : undefined}
          onClose={() => onSetInventoryOpen(false)}
        />
      )}

      {redDiaryOpen && dlcChapter === 'dlc_red_curse' && (
        <RedDiaryModal
          t={t}
          deathCount={rcDeathCount}
          entries={rcDiaryEntries}
          placedParts={rcPlacedParts}
          carriedItemIds={inventory.filter((i) => i.quantity > 0).map((i) => i.id)}
          onClose={() => setRedDiaryOpen(false)}
        />
      )}

      {smartphoneOpen && (
        <SmartphoneCheatModal
          language={settings.language}
          activeCheats={activeCheats}
          onToggleCheat={handleToggleCheat}
          onEnableAll={handleEnableAllCheats}
          onDisableAll={handleDisableAllCheats}
          onClose={() => setSmartphoneOpen(false)}
        />
      )}
    </>
  );

  const bandageCount = inventory.find((i) => i.id === 'bandage')?.quantity ?? 0;
  const pillCount = inventory.find((i) => i.id === 'calming_pill')?.quantity ?? 0;
  const medkitCount = inventory.find((i) => i.id === 'medkit')?.quantity ?? 0;
  const coffeeCount = inventory.find((i) => i.id === 'cafeteria_coffee')?.quantity ?? 0;
  const sodaCount = inventory.find((i) => i.id === 'vending_soda')?.quantity ?? 0;
  const bentoCount = inventory.find((i) => i.id === 'school_bento')?.quantity ?? 0;
  const snackCount = inventory.find((i) => i.id === 'energy_snack')?.quantity ?? 0;

  // Publish live Story + HUD + Dialogue state to Display 1 Companion Window
  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    const sim = simRef.current;
    publishDualScreenState({
      ts: Date.now(),
      language: settings.language,
      screen: 'PLAYING',
      story: {
        roomId: hud.roomId,
        hp: hud.hp,
        sanity: hud.sanity,
        sealsCount: hud.sealsCount,
        secretsFound: hud.secretsFound,
        elapsedSeconds: hud.elapsedSeconds,
        playerX: sim.playerX,
        playerY: sim.playerY,
        playerAngle: sim.playerAngle,
        stalkerRoom: hud.stalkerRoom,
        stalkerX: sim.stalkerX,
        stalkerY: sim.stalkerY,
        stalkerDistance: hud.stalkerDistance,
        isHiding: hud.isHiding,
        isIllusion: Boolean(hud.isIllusion),
        nearbyPrompt: hud.nearbyPrompt,
        hasSmartphone: hud.hasSmartphone,
        hasInfinitePistol: Boolean(hud.hasInfinitePistol),
        pistolReady: (hud.pistolCooldown ?? 0) <= 0,
        stalkerStunTimer: hud.stalkerStunTimer ?? 0,
        hasRadar: activeCheats.has('stalker_radar'),
        invisible: activeCheats.has('invisibility'),
        bandageCount,
        pillCount,
        medkitCount,
        trapQteActive: trapQte.active,
        trapQteProgress: trapQte.progress,
        trapQteTimeLeft: trapQte.timeLeft,
        dialogue: dialogueQueue[0] ?? null,
        isPaused,
        playerName: profile.name,
        playerGender: profile.gender,
      },
    });
  }, [
    ds.externalDisplayActive,
    settings.language,
    hud,
    activeCheats,
    bandageCount,
    pillCount,
    medkitCount,
    trapQte.active,
    trapQte.progress,
    trapQte.timeLeft,
    dialogueQueue,
    isPaused,
    profile.name,
    profile.gender,
  ]);

  // Receive Display 1 Companion commands (Touch, Dialogue, Quick-Use, Pause)
  useEffect(() => {
    if (!ds.externalDisplayActive) return;
    return subscribeDualScreenCommands((cmd) => {
      switch (cmd.type) {
        case 'story_move':
          simRef.current.touchMove = { x: cmd.dx, y: cmd.dy };
          break;
        case 'story_sprint':
          simRef.current.touchSprint = cmd.active;
          break;
        case 'story_interact':
          if (trapQte.active) handleTrapTap();
          else handleAction();
          break;
        case 'story_pistol':
          fireInfinitePistol();
          break;
        case 'story_smartphone':
          if (
            !simRef.current.ended &&
            !dialogueOpenRef.current &&
            !es5RpgBattleOpen &&
            !sawPuzzleTrial &&
            !whiteDayPuzzleTrial &&
            !sawFighterOpen
          ) {
            onSetInventoryOpen(false);
            setSmartphoneOpen((o) => !o);
          }
          break;
        case 'story_inventory':
          onSetInventoryOpen((o) => !o);
          break;
        case 'story_pause':
          onPause();
          break;
        case 'story_use_item':
          consumeItem(cmd.itemId);
          break;
        case 'story_dialogue_advance':
          setDialogueQueue((prev) => prev.slice(1));
          break;
        case 'story_dialogue_choice':
          handleChoice(cmd.actionId);
          break;
        case 'story_trap_tap':
          handleTrapTap();
          break;
      }
    });
  }, [
    ds.externalDisplayActive,
    trapQte.active,
    handleTrapTap,
    handleAction,
    fireInfinitePistol,
    es5RpgBattleOpen,
    onSetInventoryOpen,
    onPause,
    consumeItem,
    handleChoice,
  ]);

  return (
    <div
      ref={stageOuterRef}
      className={
        ds.active && !ds.externalDisplayActive
          ? `relative w-full h-[100dvh] bg-[#050507] overflow-hidden flex ${
              ds.orientation === 'horizontal' ? 'flex-row' : 'flex-col'
            }`
          : 'relative w-full h-[100dvh] bg-[#030305] overflow-hidden flex items-center justify-center'
      }
    >
      {/* Top Screen (or Centered 16:9 Responsive Stage when Single-Screen) */}
      <div
        ref={containerRef}
        style={
          ds.active
            ? ds.externalDisplayActive
              ? { width: '100%', height: '100%' }
              : ds.orientation === 'horizontal'
                ? { width: ds.topPanePx, height: '100%' }
                : { height: ds.topPanePx, width: '100%' }
            : stageBox16x9.width && stageBox16x9.height
              ? { width: stageBox16x9.width, height: stageBox16x9.height }
              : { width: '100%', height: '100%' }
        }
        className={
          ds.active
            ? 'relative shrink-0 overflow-hidden flex items-center justify-center bg-[#050507]'
            : 'relative shrink-0 overflow-hidden flex items-center justify-center bg-[#050507] border border-[#1d1822]'
        }
        onMouseMove={(e) => {
          if (firstPerson3D || settings.controlMode !== 'keyboard') return;
          const rect = e.currentTarget.getBoundingClientRect();
          simRef.current.mouseAimActive = true;
          simRef.current.mouseScreenX = e.clientX - rect.left;
          simRef.current.mouseScreenY = e.clientY - rect.top;
        }}
        onClick={(e) => {
          if (firstPerson3D) return;
          const sim = simRef.current;
          if (dialogueOpenRef.current || modalOpenRef.current || isPaused || sim.ended) return;
          if (extraChapter === 'extra_the_move' && sim.roomId === 'es5_home_downstairs') {
            const carProp = ROOMS.es5_home_downstairs.props.find((p) => p.id === 'es5hd_car');
            if (carProp) {
              const rect = e.currentTarget.getBoundingClientRect();
              const viewW = rect.width;
              const viewH = rect.height;
              const zoom = getCameraZoom(viewW, viewH);
              const effW = viewW / zoom;
              const effH = viewH / zoom;
              const room = ROOMS.es5_home_downstairs;
              const mapW = room.width * TILE_SIZE;
              const mapH = room.height * TILE_SIZE;
              const camX =
                sim.camRoomId === sim.roomId
                  ? sim.camX
                  : mapW > effW
                    ? Math.max(0, Math.min(mapW - effW, sim.playerX - effW / 2))
                    : (mapW - effW) / 2;
              const camY =
                sim.camRoomId === sim.roomId
                  ? sim.camY
                  : mapH > effH
                    ? Math.max(0, Math.min(mapH - effH, sim.playerY - effH / 2))
                    : (mapH - effH) / 2;
              const worldX = (e.clientX - rect.left) / zoom + camX;
              const worldY = (e.clientY - rect.top) / zoom + camY;
              if (
                worldX >= carProp.x * TILE_SIZE - 16 &&
                worldX <= (carProp.x + carProp.w) * TILE_SIZE + 16 &&
                worldY >= carProp.y * TILE_SIZE - 16 &&
                worldY <= (carProp.y + carProp.h) * TILE_SIZE + 16
              ) {
                interactWithProp(carProp);
                return;
              }
            }
          }
          if (settings.controlMode === 'keyboard') {
            handleAction();
          }
        }}
      >
        <canvas
          ref={canvasRef}
          style={{ imageRendering: 'pixelated', visibility: firstPerson3D ? 'hidden' : 'visible' }}
          className="block mx-auto w-full h-full"
        />

        {firstPerson3D && (
          <React.Suspense
            fallback={<div className="absolute inset-0 z-30 bg-black" aria-label="A carregar modo 3D" />}
          >
            <FirstPerson3DView
              key={hud.roomId}
              simRef={simRef}
              roomId={hud.roomId}
              settings={settings}
              t={t}
              hp={hud.hp}
              sanity={hud.sanity}
              stalkerDistance={hud.stalkerDistance}
              stalkerVisible={hud.stalkerDistance < 999}
              onClose={() => setFirstPerson3D(false)}
              onPause={() => { setFirstPerson3D(false); onPause(); }}
              onAction={handleAction}
              isBlocked={isBlocked}
            />
          </React.Suspense>
        )}

        {/* Dual-Screen Top-Screen Compact Alert Badges (clean uncluttered viewport) */}
        {ds.active && (
          <div className="absolute top-2 right-2 z-20 pointer-events-none flex flex-col items-end gap-1">
            {activeCheats.has('stalker_radar') && (
              <div className="bg-sky-950/90 border border-sky-500/70 px-2.5 py-0.5 text-[10px] text-sky-200 flex items-center gap-1 font-mono-tabular">
                <Radar className="w-3 h-3 text-sky-400" />
                {t.rooms[hud.stalkerRoom]} ({hud.stalkerDistance < 999 ? `${hud.stalkerDistance}px` : '—'})
              </div>
            )}
            {hud.stalkerStunTimer && hud.stalkerStunTimer > 0 ? (
              <div className="bg-cyan-950/90 border border-cyan-400/80 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200 flex items-center gap-1 font-mono-tabular">
                <Zap className="w-3 h-3 text-cyan-300" />
                {t.hudGhostStunned.replace('{sec}', String(hud.stalkerStunTimer))}
              </div>
            ) : hud.isHiding ? (
              <div className="bg-zinc-950/90 border border-zinc-600 px-2.5 py-0.5 text-[10px] text-zinc-200 flex items-center gap-1">
                <EyeOff className="w-3 h-3" />
                {t.hudHiding}
              </div>
            ) : hud.stalkerDistance < 330 && !activeCheats.has('invisibility') ? (
              <div className="bg-red-950/90 border border-red-600/80 px-2.5 py-0.5 text-[10px] font-semibold text-red-200 flex items-center gap-1 animate-pulse-vignette">
                <ShieldAlert className="w-3 h-3 text-red-400" />
                {t.hudDanger}
              </div>
            ) : null}
            {!firstPerson3D && !isPaused && dialogueQueue.length === 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  simRef.current.keys.clear();
                  simRef.current.keyCodes.clear();
                  simRef.current.touchMove = { x: 0, y: 0 };
                  simRef.current.touchSprint = false;
                  simRef.current.mouseAimActive = false;
                  soundEngine.playUiClick();
                  setFirstPerson3D(true);
                }}
                className="pointer-events-auto min-h-9 border border-rose-800 bg-[#100c12]/95 px-2 text-[10px] font-bold text-rose-100"
                aria-label="Ativar modo 3D em primeira pessoa"
              >
                3D
              </button>
            )}
          </div>
        )}

        {/* Single-Screen Minimalist Horror HUD */}
        {!ds.active && (
          <div
            className={`absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 pointer-events-none ${
              layout === 'pc'
                ? 'p-3'
                : layout === 'tablet'
                  ? 'p-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))]'
                  : isLandscapePhone
                    ? 'py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))]'
                    : 'p-2 pt-[max(0.375rem,env(safe-area-inset-top))] pl-[max(0.4rem,env(safe-area-inset-left))] pr-[max(0.4rem,env(safe-area-inset-right))]'
            }`}
          >
            {/* Top-Left: Discreet Room Label, Objective & Compact Vitals */}
            <div
              className={`bg-[#09080c]/82 backdrop-blur-[2px] border shrink-0 min-w-0 ${
                hud.isIllusion
                  ? 'border-purple-500 animate-purple-illusion-blink shadow-[0_0_12px_rgba(168,85,247,0.45)]'
                  : 'border-[#342c36]'
              } ${
                layout === 'pc' || layout === 'tablet'
                  ? 'px-2.5 py-1.5 max-w-[240px]'
                  : 'px-2 py-1 max-w-[186px]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#e8e1d9] leading-tight">
                <span className="truncate font-medium tracking-wide">{t.rooms[hud.roomId]}</span>
                <span className="font-mono-tabular text-[10px] text-zinc-400 shrink-0">
                  {formatTime(hud.elapsedSeconds)}
                </span>
              </div>

              <div className="mt-0.5 text-[10px] sm:text-[11px] text-amber-200/85 flex items-center gap-1.5 leading-tight truncate">
                {renderObjectiveSummary()}
              </div>

              <div className="mt-1.5 pt-1 border-t border-[#241e27] grid grid-cols-2 gap-2">
                <div className="flex items-center gap-1 text-[10px] leading-none" title={t.hudHp}>
                  <Heart
                    className={`w-2.5 h-2.5 shrink-0 ${
                      hud.isIllusion ? 'text-purple-400' : 'text-red-400'
                    }`}
                  />
                  <div className="flex-1 h-1 bg-zinc-900/95 overflow-hidden">
                    <div
                      className={`h-full transition-transform duration-150 origin-left ${
                        hud.isIllusion ? 'bg-purple-500' : 'bg-red-600'
                      }`}
                      style={{ transform: `scaleX(${hud.hp / 100})` }}
                    />
                  </div>
                  <span
                    className={`font-mono-tabular w-5 text-right ${
                      hud.isIllusion ? 'text-purple-200' : 'text-[#f3eee8]'
                    }`}
                  >
                    {hud.hp}
                  </span>
                </div>

                <div className="flex items-center gap-1 text-[10px] leading-none" title={t.hudSanity}>
                  <Sparkles
                    className={`w-2.5 h-2.5 shrink-0 ${
                      hud.isIllusion ? 'text-purple-300' : 'text-sky-300'
                    }`}
                  />
                  <div className="flex-1 h-1 bg-zinc-900/95 overflow-hidden">
                    <div
                      className={`h-full transition-transform duration-150 origin-left ${
                        hud.isIllusion ? 'bg-purple-500' : hud.sanity < 35 ? 'bg-red-500' : 'bg-sky-400'
                      }`}
                      style={{ transform: `scaleX(${hud.sanity / 100})` }}
                    />
                  </div>
                  <span
                    className={`font-mono-tabular w-5 text-right ${
                      hud.isIllusion ? 'text-purple-200' : 'text-[#f3eee8]'
                    }`}
                  >
                    {hud.sanity}
                  </span>
                </div>
              </div>
            </div>

            {/* Top-Center: Contextual Threat / Radar Alerts Only */}
            {(activeCheats.has('stalker_radar') ||
              (hud.stalkerStunTimer && hud.stalkerStunTimer > 0) ||
              hud.isHiding ||
              (hud.stalkerDistance < 330 && !activeCheats.has('invisibility'))) && (
              <div className="flex flex-col items-center gap-1 pt-0.5">
                {activeCheats.has('stalker_radar') && (
                  <div className="bg-sky-950/90 border border-sky-500/70 px-2.5 py-0.5 text-[10px] sm:text-xs text-sky-200 flex items-center gap-1.5 font-mono-tabular">
                    <Radar className="w-3.5 h-3.5 text-sky-400" />
                    {t.rooms[hud.stalkerRoom]} ({hud.stalkerDistance < 999 ? `${hud.stalkerDistance}px` : '—'})
                  </div>
                )}

                {hud.stalkerStunTimer && hud.stalkerStunTimer > 0 ? (
                  <div className="bg-cyan-950/90 border border-cyan-400/80 px-2.5 py-0.5 text-[10px] sm:text-xs font-semibold text-cyan-200 flex items-center gap-1.5 font-mono-tabular">
                    <Zap className="w-3.5 h-3.5 text-cyan-300" />
                    {t.hudGhostStunned.replace('{sec}', String(hud.stalkerStunTimer))}
                  </div>
                ) : hud.isHiding ? (
                  <div className="bg-zinc-950/90 border border-zinc-600 px-2.5 py-0.5 text-[10px] sm:text-xs text-zinc-200 flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5" />
                    {t.hudHiding}
                  </div>
                ) : hud.stalkerDistance < 330 && !activeCheats.has('invisibility') ? (
                  <div className="bg-red-950/90 border border-red-600/80 px-2.5 py-0.5 text-[10px] sm:text-xs font-semibold text-red-200 flex items-center gap-1.5 animate-pulse-vignette">
                    <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                    {t.hudDanger}
                  </div>
                ) : null}
              </div>
            )}

            {/* Top-Right: Clean Backpack & Contextual Actions */}
            <div className="flex flex-wrap items-center justify-end gap-1.5 pointer-events-auto min-w-0">
              {!firstPerson3D && !isPaused && dialogueQueue.length === 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    simRef.current.keys.clear();
                    simRef.current.keyCodes.clear();
                    simRef.current.touchMove = { x: 0, y: 0 };
                    simRef.current.touchSprint = false;
                    simRef.current.mouseAimActive = false;
                    soundEngine.playUiClick();
                    setFirstPerson3D(true);
                  }}
                  className="min-w-[44px] min-h-[44px] px-2 bg-[#100c12]/95 hover:bg-[#21151b] border border-rose-900/80 text-rose-100 text-[10px] sm:text-xs font-bold tracking-wide shadow-lg"
                  aria-label="Ativar modo 3D em primeira pessoa"
                  title="Ativar modo 3D em primeira pessoa"
                >
                  3D
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (simRef.current.ended || dialogueOpenRef.current) return;
                  soundEngine.playUiClick();
                  onSetInventoryOpen((o) => !o);
                }}
                className="min-w-[44px] min-h-[44px] px-2.5 bg-[#09080c]/88 hover:bg-[#1a161f] border border-[#3a323e] text-xs text-[#f3eee8] flex items-center justify-center gap-1.5 cursor-pointer"
                aria-label={t.inventoryTitle}
              >
                <Backpack className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="font-mono-tabular text-[11px]">{hud.backpackUsed ?? 0}</span>
              </button>

              {hud.hasInfinitePistol && settings.controlMode !== 'touch' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    fireInfinitePistol();
                  }}
                  disabled={(hud.pistolCooldown ?? 0) > 0}
                  className={`min-h-[44px] px-2.5 sm:px-3 border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    (hud.pistolCooldown ?? 0) <= 0
                      ? 'bg-cyan-950/90 hover:bg-cyan-900 border-cyan-400/75 text-cyan-100'
                      : 'bg-zinc-900/70 border-zinc-700 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  <Crosshair className="w-4 h-4 text-cyan-300" />
                  <span className="hidden md:inline">{t.hudShootPistol} (F)</span>
                </button>
              )}

              {hud.hasSmartphone && settings.controlMode !== 'touch' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (
                      simRef.current.ended ||
                      dialogueOpenRef.current ||
                      es5RpgBattleOpen ||
                      sawPuzzleTrial !== null ||
                      sawFighterOpen ||
                      whiteDayPuzzleTrial !== null
                    ) {
                      return;
                    }
                    soundEngine.playUiClick();
                    onSetInventoryOpen(false);
                    setSmartphoneOpen((o) => !o);
                  }}
                  className="min-h-[44px] px-2.5 sm:px-3 bg-purple-950/90 hover:bg-purple-900 border border-purple-500/70 text-xs font-semibold text-purple-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-purple-300" />
                  <span className="hidden lg:inline">{ct.openSmartphone}</span>
                  {hud.activeCheatCount > 0 && (
                    <span className="font-mono-tabular text-[11px] text-emerald-300">
                      ({hud.activeCheatCount})
                    </span>
                  )}
                </button>
              )}

              {dlcChapter === 'dlc_red_curse' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (simRef.current.ended || dialogueOpenRef.current) return;
                    soundEngine.playUiClick();
                    onSetInventoryOpen(false);
                    setRedDiaryOpen((o) => !o);
                  }}
                  className="min-h-[44px] px-2.5 sm:px-3 bg-red-950/90 hover:bg-red-900 border border-red-500/70 text-xs font-semibold text-red-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-red-300" />
                  <span className="hidden sm:inline">{t.redDiaryOpenButton}</span>
                  {rcDeathCount > 0 && (
                    <span className="font-mono-tabular text-[11px] text-amber-300">
                      ({rcDeathCount})
                    </span>
                  )}
                </button>
              )}

              {settings.controlMode !== 'touch' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const sim = simRef.current;
                    if (
                      sim.ended ||
                      sim.unlockedFlags.has('es2_janitor_death_pending') ||
                      sim.unlockedFlags.has('es_soul_devoured_pending') ||
                      sim.unlockedFlags.has('es_ending_pending') ||
                      sim.unlockedFlags.has('es2_window_ending_pending') ||
                      sim.unlockedFlags.has('es4_death_ending_pending') ||
                      sim.unlockedFlags.has('es5_teleport_home_pending') ||
                      sim.unlockedFlags.has('es5_car_ending_pending') ||
                      es5RpgBattleOpen ||
                      sawPuzzleTrial !== null ||
                      sawFighterOpen ||
                      whiteDayPuzzleTrial !== null ||
                      sim.unlockedFlags.has('ls_dlc1_ending_pending') ||
                      sim.unlockedFlags.has('rc_dlc2_ending_pending') ||
                      sim.unlockedFlags.has('fg_dlc3_ending_pending') ||
                      sim.unlockedFlags.has('wl_dlc4_ending_pending')
                    ) {
                      return;
                    }
                    soundEngine.playUiClick();
                    onPause();
                  }}
                  className="min-h-[44px] px-2.5 sm:px-3 bg-[#09080c]/88 hover:bg-[#1a161f] border border-[#3a323e] text-xs font-medium text-[#f3eee8] flex items-center gap-1.5 cursor-pointer"
                >
                  <Pause className="w-4 h-4 text-zinc-300" />
                  <span className="hidden md:inline">{t.hudPause}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Non-blocking Whisper / Ambush / Pistol Notice */}
        {statusNotice && !trapQte.active && (
          <div className="absolute top-3 sm:top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none bg-[#120b15]/92 border border-rose-500/70 px-4 py-1.5 text-xs sm:text-sm font-medium text-rose-100 shadow-lg max-w-[90vw] text-center">
            {statusNotice}
          </div>
        )}

        {/* Nightmare Trap Fast-Escape QTE Overlay (Single Screen) */}
        {!ds.active && trapQte.active && !isPaused && dialogueQueue.length === 0 && (
          <div
            className="absolute inset-x-0 top-24 sm:top-28 z-40 flex flex-col items-center px-4 pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-sm bg-[#16090e]/95 border-2 border-red-500 p-4 text-center shadow-[0_0_28px_rgba(220,38,38,0.5)] space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-red-300">
                <span>{t.trapQteTitle}</span>
                <span className="font-mono-tabular text-amber-300">{trapQte.timeLeft.toFixed(1)}s</span>
              </div>
              <div className="h-2.5 w-full bg-zinc-900 border border-red-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-amber-400 transition-transform duration-75 origin-left"
                  style={{ transform: `scaleX(${Math.min(1, trapQte.progress / 100)})` }}
                />
              </div>
              <button
                type="button"
                onClick={handleTrapTap}
                className="w-full py-2.5 bg-red-700 hover:bg-red-600 active:scale-95 text-white font-bold text-sm tracking-wide border border-red-400 cursor-pointer"
              >
                {t.trapQteAction}
              </button>
              <p className="text-[11px] text-zinc-300">{t.trapQteSub}</p>
            </div>
          </div>
        )}

        {/* 1984 Past Acts Indicator */}
        {hud.roomId === 'past_1984' && (
          <div
            className={`absolute ${
              ds.active ? 'bottom-3' : 'bottom-20'
            } left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-amber-950/90 border border-amber-500/70 px-3.5 py-1 text-xs font-semibold text-amber-200 tracking-wide`}
          >
            {t.pastHudBadge.replace('{act}', String(pastActProgress))}
          </div>
        )}

        {/* Lake Street Library Past Echoes Indicator */}
        {hud.roomId === 'ls_past_memory' && (
          <div
            className={`absolute ${
              ds.active ? 'bottom-3' : 'bottom-20'
            } left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-sky-950/90 border border-sky-400/70 px-3.5 py-1 text-xs font-semibold text-sky-200 tracking-wide`}
          >
            {t.pastLsHudBadge.replace('{act}', String(lsPastProgress))}
          </div>
        )}

        {/* Single-Screen Touch Controls */}
        {!ds.active &&
          !firstPerson3D &&
          settings.controlMode === 'touch' &&
          !hud.gamepadConnected &&
          dialogueQueue.length === 0 &&
          !inventoryOpen &&
          !smartphoneOpen &&
          !redDiaryOpen &&
          !fountainCodeOpen &&
          !lsCodeModalOpen &&
          !esCodeModalOpen &&
          !es4CodeModalOpen &&
          !lockerCodeModal &&
          !es5RpgBattleOpen &&
          !sawPuzzleTrial &&
          !sawFighterOpen &&
          !whiteDayPuzzleTrial &&
          !isPaused && (
            <TouchControls
              t={t}
              hasSmartphone={hud.hasSmartphone}
              hasInfinitePistol={hud.hasInfinitePistol}
              pistolReady={(hud.pistolCooldown ?? 0) <= 0}
              onMoveVector={(dx, dy) => {
                simRef.current.touchMove = { x: dx, y: dy };
              }}
              onSprintChange={(s) => {
                simRef.current.touchSprint = s;
              }}
              onInteract={trapQte.active ? handleTrapTap : handleAction}
              onFirePistol={() => fireInfinitePistol()}
              onOpenSmartphone={() => setSmartphoneOpen(true)}
              onPause={onPause}
            />
          )}

        {/* Single-Screen Visual Novel Dialogue Box */}
        {!ds.active && dialogueQueue.length > 0 && (
          <DialogueBox
            line={dialogueQueue[0]}
            playerName={profile.name}
            protagonistNameOverride={
              dlcChapter === 'dlc_white_labyrinth'
                ? t.sikoName
                : extraChapter === 'extra_missing_1985'
                  ? t.sebastianName
                  : extraChapter === 'extra_year_1984'
                    ? t.firstVictimName
                    : undefined
            }
            playerGender={profile.gender}
            playerHp={hud.hp}
            playerSanity={hud.sanity}
            isDanger={hud.stalkerDistance < 330 && !hud.isHiding && !activeCheats.has('invisibility')}
            controlMode={settings.controlMode}
            voiceEnabled={false}
            t={t}
            onAdvance={() => setDialogueQueue((prev) => prev.slice(1))}
            onChoice={handleChoice}
          />
        )}

        {/* Blood Pool / 1985 Vintage Jumpscare Flash Overlay */}
        {jumpscareActive && (
          <div
            className={`absolute inset-0 z-50 pointer-events-none flex items-center justify-center animate-portrait-tremble ${
              extraChapter === 'extra_missing_1985' ? 'bg-black/88' : 'bg-red-950/75'
            }`}
          >
            {extraChapter === 'extra_missing_1985' ? (
              <svg
                viewBox="0 0 240 240"
                className="w-72 h-72 sm:w-96 sm:h-96 drop-shadow-[0_0_38px_rgba(220,38,38,0.95)]"
                aria-hidden="true"
              >
                <ellipse cx="120" cy="118" rx="78" ry="98" fill="#050507" stroke="#d4d4d8" strokeWidth="3.5" />
                <path d="M56 72 L86 92 L58 106 Z" fill="#18181b" stroke="#71717a" strokeWidth="1.5" />
                <path d="M184 72 L154 92 L182 106 Z" fill="#18181b" stroke="#71717a" strokeWidth="1.5" />
                <ellipse cx="86" cy="96" rx="20" ry="11" fill="#09090b" stroke="#e4e4e7" strokeWidth="1.5" />
                <ellipse cx="86" cy="96" rx="9" ry="7" fill="#dc2626" />
                <circle cx="86" cy="96" r="3" fill="#fecaca" />
                <ellipse cx="154" cy="96" rx="20" ry="11" fill="#09090b" stroke="#e4e4e7" strokeWidth="1.5" />
                <ellipse cx="154" cy="96" rx="9" ry="7" fill="#dc2626" />
                <circle cx="154" cy="96" r="3" fill="#fecaca" />
                <path d="M114 114 L120 132 L126 114" fill="none" stroke="#a1a1aa" strokeWidth="2.5" />
                <path d="M70 144 Q120 212 170 144 Q120 124 70 144 Z" fill="#09090b" stroke="#e4e4e7" strokeWidth="2.5" />
                <path
                  d="M82 139 L88 172 M98 135 L102 180 M114 134 L115 182 M130 134 L129 182 M146 136 L142 178 M160 140 L154 170"
                  stroke="#f4f4f5"
                  strokeWidth="3.2"
                />
              </svg>
            ) : (
              <svg
                viewBox="0 0 240 240"
                className="w-72 h-72 sm:w-96 sm:h-96 drop-shadow-[0_0_32px_rgba(220,38,38,0.95)]"
                aria-hidden="true"
              >
                <ellipse cx="120" cy="118" rx="76" ry="96" fill="#09090b" stroke="#dc2626" strokeWidth="4" />
                <ellipse cx="88" cy="95" rx="19" ry="14" fill="#dc2626" />
                <circle cx="88" cy="95" r="5" fill="#fff" />
                <ellipse cx="152" cy="95" rx="19" ry="14" fill="#dc2626" />
                <circle cx="152" cy="95" r="5" fill="#fff" />
                <path d="M78 148 Q120 202 162 148 Q120 128 78 148 Z" fill="#991b1b" stroke="#fecaca" strokeWidth="2" />
                <path d="M88 142 L94 166 M106 138 L108 172 M122 138 L120 174 M138 140 L134 170 M152 144 L146 164" stroke="#f8fafc" strokeWidth="3" />
              </svg>
            )}
          </div>
        )}

        {/* Mirror Time-Warp Flash */}
        {mirrorFlash && (
          <div className="absolute inset-0 z-50 pointer-events-none bg-sky-100/70 transition-opacity duration-500" />
        )}

        {/* Red Curse 00:00 Rewind Flash */}
        {redLoopFlash && (
          <div className="absolute inset-0 z-50 pointer-events-none bg-red-900/75 transition-opacity duration-500" />
        )}
      </div>

      {/* Dual-Screen Clamshell Hinge + Bottom Screen Companion Deck (on same-window DS splits) */}
      {ds.active && !ds.externalDisplayActive && (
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
            className={`relative shrink-0 bg-[#09080f] ${
              ds.orientation === 'horizontal' ? 'border-l' : 'border-t'
            } border-[#261f2c] flex flex-col overflow-hidden select-none ${
              ds.bottomPanePx < 225 ? 'p-1.5 gap-1' : 'p-2 gap-1.5'
            }`}
          >
            {/* Bottom Screen Header: Room, Vitality, Sanity, Objectives & Quick Actions */}
            <div
              className={`shrink-0 flex flex-wrap items-center justify-between gap-1 bg-[#100d18] border border-[#2c2336] ${
                ds.bottomPanePx < 225 ? 'px-2 py-1' : 'px-2.5 py-1.5 gap-1.5'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-semibold text-[#efe8df] truncate max-w-[140px] sm:max-w-[200px]">
                  {t.rooms[hud.roomId]}
                </span>
                <span className="font-mono-tabular text-[11px] text-zinc-400">
                  {formatTime(hud.elapsedSeconds)}
                </span>
                <span className="text-[11px] text-zinc-300 flex items-center gap-1.5">
                  {renderObjectiveSummary()}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 min-w-[66px]" title={t.hudHp}>
                  <Heart className={`w-3 h-3 shrink-0 ${hud.isIllusion ? 'text-purple-400' : 'text-red-400'}`} />
                  <div className="w-10 h-1 bg-zinc-900 overflow-hidden">
                    <div
                      className={`h-full origin-left ${hud.isIllusion ? 'bg-purple-500' : 'bg-red-600'}`}
                      style={{ transform: `scaleX(${hud.hp / 100})` }}
                    />
                  </div>
                  <span className="font-mono-tabular text-[10px] text-zinc-200">{hud.hp}</span>
                </div>
                <div className="flex items-center gap-1 min-w-[66px]" title={t.hudSanity}>
                  <Sparkles className={`w-3 h-3 shrink-0 ${hud.isIllusion ? 'text-purple-300' : 'text-sky-300'}`} />
                  <div className="w-10 h-1 bg-zinc-900 overflow-hidden">
                    <div
                      className={`h-full origin-left ${hud.isIllusion ? 'bg-purple-500' : hud.sanity < 35 ? 'bg-red-500' : 'bg-sky-400'}`}
                      style={{ transform: `scaleX(${hud.sanity / 100})` }}
                    />
                  </div>
                  <span className="font-mono-tabular text-[10px] text-zinc-200">{hud.sanity}</span>
                </div>
                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    onSetInventoryOpen((o) => !o);
                  }}
                  className="min-h-[34px] px-2 py-1 bg-[#181422] hover:bg-[#241e33] border border-[#3d324a] text-[11px] text-zinc-100 flex items-center gap-1 cursor-pointer"
                  aria-label={t.inventoryTitle}
                >
                  <Backpack className="w-3.5 h-3.5 text-amber-300" />
                  <span className="font-mono-tabular text-amber-200">
                    {hud.backpackUsed ?? 0}
                  </span>
                </button>
                {dlcChapter === 'dlc_red_curse' && (
                  <button
                    onClick={() => {
                      if (simRef.current.ended || dialogueOpenRef.current) return;
                      soundEngine.playUiClick();
                      onSetInventoryOpen(false);
                      setRedDiaryOpen((o) => !o);
                    }}
                    className="min-h-[34px] px-2 py-1 bg-red-950/85 hover:bg-red-900 border border-red-500/60 text-[11px] text-red-100 flex items-center gap-1 cursor-pointer"
                    aria-label={t.redDiaryOpenButton}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-red-300" />
                  </button>
                )}
                {hud.hasSmartphone && (
                  <button
                    onClick={() => {
                      if (
                        simRef.current.ended ||
                        dialogueOpenRef.current ||
                        es5RpgBattleOpen ||
                        sawPuzzleTrial !== null ||
                        sawFighterOpen ||
                        whiteDayPuzzleTrial !== null
                      ) {
                        return;
                      }
                      soundEngine.playUiClick();
                      onSetInventoryOpen(false);
                      setSmartphoneOpen((o) => !o);
                    }}
                    className="min-h-[34px] px-2 py-1 bg-purple-950/85 hover:bg-purple-900 border border-purple-500/60 text-[11px] text-purple-100 flex items-center gap-1 cursor-pointer"
                    aria-label="Smartphone"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-purple-300" />
                  </button>
                )}
                {hud.hasInfinitePistol && (
                  <button
                    onClick={() => fireInfinitePistol()}
                    disabled={(hud.pistolCooldown ?? 0) > 0}
                    className="min-h-[34px] px-2 py-1 bg-cyan-950/85 hover:bg-cyan-900 disabled:opacity-45 border border-cyan-500/60 text-[11px] text-cyan-100 flex items-center gap-1 cursor-pointer"
                    aria-label={t.hudShootPistol}
                  >
                    <Crosshair className="w-3.5 h-3.5 text-cyan-300" />
                  </button>
                )}
                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    onPause();
                  }}
                  className="min-h-[34px] px-2 py-1 bg-[#181422] hover:bg-[#241e33] border border-[#3d324a] text-[11px] text-zinc-100 flex items-center gap-1 cursor-pointer"
                  aria-label={t.hudPause}
                >
                  <Pause className="w-3.5 h-3.5 text-zinc-300" />
                </button>
              </div>
            </div>

            {/* Bottom-Screen Trap QTE Alert */}
            {trapQte.active && !isPaused && dialogueQueue.length === 0 && (
              <div className="shrink-0 bg-[#1a0a10] border border-red-500 px-3 py-1.5 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-red-200 mb-1">
                    <span className="truncate">{t.trapQteTitle}</span>
                    <span className="font-mono-tabular text-amber-300">{trapQte.timeLeft.toFixed(1)}s</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-900 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-red-500 to-amber-400 origin-left"
                      style={{ transform: `scaleX(${Math.min(1, trapQte.progress / 100)})` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleTrapTap}
                  className="min-h-[40px] px-4 bg-red-700 hover:bg-red-600 active:scale-95 text-white font-bold text-xs border border-red-400 cursor-pointer shrink-0"
                >
                  {t.trapQteAction}
                </button>
              </div>
            )}

            {/* Main Bottom Deck Area: Dialogue OR Minimap + Quick Items + Controls */}
            <div className="flex-1 min-h-0 flex gap-2 overflow-hidden">
              {dialogueQueue.length > 0 ? (
                <DialogueBox
                  inlineDualScreen
                  line={dialogueQueue[0]}
                  playerName={profile.name}
                  protagonistNameOverride={
                    dlcChapter === 'dlc_white_labyrinth'
                      ? t.sikoName
                      : extraChapter === 'extra_missing_1985'
                        ? t.sebastianName
                        : extraChapter === 'extra_year_1984'
                          ? t.firstVictimName
                          : undefined
                  }
                  playerGender={profile.gender}
                  playerHp={hud.hp}
                  playerSanity={hud.sanity}
                  isDanger={hud.stalkerDistance < 330 && !hud.isHiding && !activeCheats.has('invisibility')}
                  controlMode={settings.controlMode}
                  voiceEnabled={false}
                  t={t}
                  onAdvance={() => setDialogueQueue((prev) => prev.slice(1))}
                  onChoice={handleChoice}
                />
              ) : (
                <>
                  {/* Left Companion Column: Live Room Map + Quick Healing Strip */}
                  <div className="w-[46%] sm:w-[44%] min-w-0 flex flex-col gap-1.5">
                    <div className="flex-1 min-h-0">
                      <DualScreenRoomMap
                        simRef={simRef}
                        roomId={hud.roomId}
                        hasRadar={activeCheats.has('stalker_radar')}
                        invisible={activeCheats.has('invisibility')}
                        label={t.dualScreenMapLabel}
                      />
                    </div>
                    <div className="shrink-0 grid grid-cols-3 gap-1">
                      <button
                        disabled={bandageCount <= 0}
                        onClick={() => consumeItem('bandage')}
                        className="min-h-[34px] px-1.5 py-1 bg-[#14111d] hover:bg-[#1e192c] disabled:opacity-40 border border-red-800/60 text-[10px] text-red-200 font-mono-tabular truncate cursor-pointer"
                        title={t.items.bandage.name}
                      >
                        +HP ({bandageCount})
                      </button>
                      <button
                        disabled={pillCount <= 0}
                        onClick={() => consumeItem('calming_pill')}
                        className="min-h-[34px] px-1.5 py-1 bg-[#14111d] hover:bg-[#1e192c] disabled:opacity-40 border border-sky-800/60 text-[10px] text-sky-200 font-mono-tabular truncate cursor-pointer"
                        title={t.items.calming_pill.name}
                      >
                        +SAN ({pillCount})
                      </button>
                      <button
                        disabled={medkitCount <= 0}
                        onClick={() => consumeItem('medkit')}
                        className="min-h-[34px] px-1.5 py-1 bg-[#14111d] hover:bg-[#1e192c] disabled:opacity-40 border border-emerald-800/60 text-[10px] text-emerald-200 font-mono-tabular truncate cursor-pointer"
                        title={t.items.medkit.name}
                      >
                        MED ({medkitCount})
                      </button>
                    </div>
                    {(coffeeCount > 0 || sodaCount > 0 || bentoCount > 0 || snackCount > 0) && (
                      <div className="shrink-0 grid grid-cols-4 gap-1">
                        {coffeeCount > 0 && (
                          <button
                            onClick={() => consumeItem('cafeteria_coffee')}
                            className="min-h-[30px] px-1 bg-[#1b1412] hover:bg-[#2a1e18] border border-amber-700/60 text-[10px] text-amber-200 font-mono-tabular truncate cursor-pointer"
                            title={t.items.cafeteria_coffee.name}
                          >
                            CAF ({coffeeCount})
                          </button>
                        )}
                        {sodaCount > 0 && (
                          <button
                            onClick={() => consumeItem('vending_soda')}
                            className="min-h-[30px] px-1 bg-[#111924] hover:bg-[#182636] border border-cyan-700/60 text-[10px] text-cyan-200 font-mono-tabular truncate cursor-pointer"
                            title={t.items.vending_soda.name}
                          >
                            SOD ({sodaCount})
                          </button>
                        )}
                        {bentoCount > 0 && (
                          <button
                            onClick={() => consumeItem('school_bento')}
                            className="min-h-[30px] px-1 bg-[#18141c] hover:bg-[#241d2b] border border-rose-700/60 text-[10px] text-rose-200 font-mono-tabular truncate cursor-pointer"
                            title={t.items.school_bento.name}
                          >
                            BEN ({bentoCount})
                          </button>
                        )}
                        {snackCount > 0 && (
                          <button
                            onClick={() => consumeItem('energy_snack')}
                            className="min-h-[30px] px-1 bg-[#161912] hover:bg-[#21261a] border border-lime-700/60 text-[10px] text-lime-200 font-mono-tabular truncate cursor-pointer"
                            title={t.items.energy_snack.name}
                          >
                            SNK ({snackCount})
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right Companion Column: Bottom-Screen Touch Deck OR Physical Gamepad/Keyboard Deck */}
                  <div className="flex-1 min-w-0 bg-[#0d0b14] border border-[#2a2234] flex items-center justify-center overflow-y-auto overflow-x-hidden">
                    {settings.controlMode === 'touch' && !hud.gamepadConnected ? (
                      <TouchControls
                        inlineDualScreen
                        t={t}
                        hasSmartphone={hud.hasSmartphone}
                        hasInfinitePistol={hud.hasInfinitePistol}
                        pistolReady={(hud.pistolCooldown ?? 0) <= 0}
                        onMoveVector={(dx, dy) => {
                          simRef.current.touchMove = { x: dx, y: dy };
                        }}
                        onSprintChange={(s) => {
                          simRef.current.touchSprint = s;
                        }}
                        onInteract={trapQte.active ? handleTrapTap : handleAction}
                        onFirePistol={() => fireInfinitePistol()}
                        onOpenSmartphone={() => setSmartphoneOpen(true)}
                        onPause={onPause}
                      />
                    ) : (
                      <div className="w-full h-full p-2.5 flex flex-col justify-between gap-2">
                        <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-indigo-300 flex items-center justify-between">
                          <span>{t.dualScreenControlsLabel}</span>
                          {ds.handheldModel && <span className="text-zinc-400">{ds.handheldModel}</span>}
                        </div>
                        <button
                          onClick={trapQte.active ? handleTrapTap : handleAction}
                          className="flex-1 min-h-[48px] bg-red-950/85 hover:bg-red-900 active:scale-95 border border-red-500/75 text-red-100 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Hand className="w-5 h-5 text-red-300" />
                          <span>{t.hudInteract}</span>
                        </button>
                        <div className="text-[10px] text-zinc-400 text-center">
                          {hud.nearbyPrompt || t.rooms[hud.roomId]}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {renderModals()}

      {/* Capítulo 2: Pitch-Black Death Screen after Janitor Strike */}
      {es2BlackoutDeath && (
        <div className="fixed inset-0 z-[80] bg-black pointer-events-auto" />
      )}

      {/* Capítulo 4 — Final Fantasy ATB Boss Duel (supports full dual-screen Top Arena / Bottom Commands) */}
      {es5RpgBattleOpen && (
        <RpgDuelModal
          t={t}
          language={settings.language}
          playerName={profile.name}
          gender={profile.gender}
          difficulty={settings.difficulty}
          onVictory={() => {
            const sim = simRef.current;
            setEs5RpgBattleOpen(false);
            sim.unlockedFlags.add('es5_duel_won');
            sim.unlockedFlags.add('es5_teleport_home_pending');
            sim.stalkerChasing = false;
            sim.stalkerMode = 'patrol';
            onRecordProgressRef.current?.({
              storyMilestones: ['es5_duel_won'],
              secrets: Array.from(sim.secretsFound),
            });
            pushDialogue([
              { speaker: 'yumo', text: t.story.es5_victory_yumo_1, emotion: 'relieved' },
              { speaker: 'yumo', text: t.story.es5_victory_yumo_2, emotion: 'relieved' },
            ]);
          }}
          onDefeat={() => {
            const sim = simRef.current;
            setEs5RpgBattleOpen(false);
            sim.ended = true;
            soundEngine.stopAmbientDrone();
            onGameOver();
          }}
        />
      )}

      {/* DLC 3 (Jogo Final / Saw) — Timed Trap Puzzle Trial */}
      {sawPuzzleTrial !== null && (
        <SawPuzzleModal
          trialId={sawPuzzleTrial}
          language={settings.language}
          difficulty={settings.difficulty}
          onSuccess={() => {
            const sim = simRef.current;
            const trial = sawPuzzleTrial;
            setSawPuzzleTrial(null);
            soundEngine.playSecretPassage();
            soundEngine.playItemPickup();
            sim.shakeTimer = 0.45;
            sim.shakeIntensity = 5;

            let trialMsg = t.story.fg_trial_1_done;
            if (trial === 'acid_wires') {
              sim.unlockedFlags.add('fg_trial_1_done');
              sim.unlockedFlags.add('fg_trial_1_hostages_done');
              addItem('fg_basement_key', 1);
              trialMsg = t.story.fg_trial_1_done;
            } else if (trial === 'pendulum_code') {
              sim.unlockedFlags.add('fg_trial_2_done');
              sim.unlockedFlags.add('fg_trial_2_hostages_done');
              trialMsg = t.story.fg_trial_2_done;
            } else if (trial === 'gas_valves') {
              sim.unlockedFlags.add('fg_trial_3_done');
              sim.unlockedFlags.add('fg_trial_3_hostages_done');
              addItem('fg_gym_key', 1);
              trialMsg = t.story.fg_trial_3_done;
            } else if (trial === 'gym_gears') {
              sim.unlockedFlags.add('fg_trial_4_done');
              sim.unlockedFlags.add('fg_trial_4_hostages_done');
              addItem('medkit', 1, true);
              trialMsg = t.story.fg_trial_4_done;
            } else if (trial === 'teacher_collar') {
              sim.unlockedFlags.add('fg_trial_5_done');
              sim.unlockedFlags.add('fg_trial_5_teacher_done');
              trialMsg = t.story.fg_trial_5_done.replace('{name}', profile.name);
            }

            const lines: DialogueLine[] = [
              { speaker: 'player', text: trialMsg, emotion: 'relieved' },
            ];
            if (getFgSavedCount(sim.unlockedFlags) >= 11) {
              lines.push({
                speaker: 'player',
                text: t.story.fg_all_11_saved_prompt.replace('{name}', profile.name),
                emotion: 'determined',
              });
            }
            pushDialogue(lines);
          }}
          onTimeOut={() => {
            const sim = simRef.current;
            setSawPuzzleTrial(null);
            soundEngine.playSawBuzz();
            soundEngine.playHitDamage();
            sim.shakeTimer = 0.75;
            sim.shakeIntensity = 12;
            const cheats = activeCheatsRef.current;
            const cInfiniteHp = cheats.has('infinite_hp') || cheats.has('god_aura');
            const hasAmulet = hasItem('amber_amulet') || cheats.has('god_aura');
            if (cInfiniteHp) {
              pushDialogue([{ speaker: 'narrator', text: t.story.fg_trial_timeout, emotion: 'panicked' }]);
              return;
            }
            if (hasAmulet && !sim.amuletUsed) {
              sim.amuletUsed = true;
              sim.hp = 25;
              pushDialogue([{ speaker: 'narrator', text: t.story.fg_trial_timeout, emotion: 'panicked' }]);
              return;
            }
            sim.hp = 0;
            handleFatalPlayerHit('trap');
          }}
          onAbort={() => {
            soundEngine.playUiClick();
            setSawPuzzleTrial(null);
          }}
        />
      )}

      {/* DLC 3 (Jogo Final / Saw) — 2D Street-Fighter Style Final Showdown vs. The Janitor */}
      {sawFighterOpen && (
        <SawFighterModal
          language={settings.language}
          playerName={profile.name}
          gender={profile.gender}
          difficulty={settings.difficulty}
          onVictory={() => {
            const sim = simRef.current;
            setSawFighterOpen(false);
            sim.unlockedFlags.add('fg_ending_arrested');
            sim.unlockedFlags.add('fg_dlc3_ending_pending');
            sim.stalkerChasing = false;
            sim.stalkerMode = 'patrol';
            soundEngine.playCertificateFanfare();
            pushDialogue([
              { speaker: 'narrator', text: t.story.fg_arrested_1, emotion: 'relieved' },
              { speaker: 'narrator', text: t.story.fg_arrested_2, emotion: 'relieved' },
            ]);
          }}
          onDefeat={() => {
            soundEngine.playChaseSting();
          }}
        />
      )}

      {/* DLC 4 (White Day: Labirinto da Noite Branca) — Elemental & Diary Trials */}
      {whiteDayPuzzleTrial !== null && (
        <WhiteDayPuzzleModal
          trialId={whiteDayPuzzleTrial}
          lang={settings.language}
          onSuccess={(trial) => {
            const sim = simRef.current;
            setWhiteDayPuzzleTrial(null);
            soundEngine.playSecretPassage();
            soundEngine.playItemPickup();
            sim.shakeTimer = 0.4;
            sim.shakeIntensity = 5;

            if (trial === 'sketch_digits') {
              sim.unlockedFlags.add('wl_sketch_digits_done');
              addItem('wl_art_key', 1);
              pushDialogue([
                {
                  speaker: 'player',
                  text: t.story.found_item.replace('{item}', t.items.wl_art_key.name),
                  emotion: 'relieved',
                },
              ]);
            } else if (trial === 'canvas_order') {
              sim.unlockedFlags.add('wl_seal_earth');
              addItem('wl_talisman_earth', 1);
              addItem('wl_courtyard_key', 1);
              const hasAll =
                hasItem('wl_talisman_wood') &&
                hasItem('wl_talisman_water') &&
                hasItem('wl_talisman_fire');
              if (hasAll) sim.unlockedFlags.add('wl_sanctum_unlocked');
              const lines: DialogueLine[] = [
                { speaker: 'player', text: t.story.wl_trial_earth_done, emotion: 'relieved' },
              ];
              if (hasAll) lines.push({ speaker: 'narrator', text: t.story.wl_sanctum_unlocked, emotion: 'relieved' });
              pushDialogue(lines);
            } else if (trial === 'music_chimes') {
              sim.unlockedFlags.add('wl_seal_water');
              addItem('wl_talisman_water', 1);
              addItem('wl_auditorium_key', 1);
              const hasAll =
                hasItem('wl_talisman_wood') &&
                hasItem('wl_talisman_earth') &&
                hasItem('wl_talisman_fire');
              if (hasAll) sim.unlockedFlags.add('wl_sanctum_unlocked');
              const lines: DialogueLine[] = [
                { speaker: 'player', text: t.story.wl_trial_water_done, emotion: 'relieved' },
              ];
              if (hasAll) lines.push({ speaker: 'narrator', text: t.story.wl_sanctum_unlocked, emotion: 'relieved' });
              pushDialogue(lines);
            } else if (trial === 'boiler_valves') {
              sim.unlockedFlags.add('wl_seal_fire');
              addItem('wl_talisman_fire', 1);
              const hasAll =
                hasItem('wl_talisman_wood') &&
                hasItem('wl_talisman_earth') &&
                hasItem('wl_talisman_water');
              if (hasAll) sim.unlockedFlags.add('wl_sanctum_unlocked');
              const lines: DialogueLine[] = [
                { speaker: 'player', text: t.story.wl_trial_fire_done, emotion: 'relieved' },
              ];
              if (hasAll) lines.push({ speaker: 'narrator', text: t.story.wl_sanctum_unlocked, emotion: 'relieved' });
              pushDialogue(lines);
            } else if (trial === 'diary_ritual') {
              sim.unlockedFlags.add('wl_ritual_done');
              pushDialogue([
                { speaker: 'narrator', text: t.story.wl_trial_ritual_done, emotion: 'relieved' },
                {
                  speaker: 'wl_milita',
                  text: t.story.wl_ending_prompt,
                  emotion: 'determined',
                  choices: [
                    { labelKey: 'wl_choose_dawn', actionId: 'wl_choose_dawn' },
                    { labelKey: 'wl_choose_seal', actionId: 'wl_choose_seal' },
                  ],
                },
              ]);
            }
          }}
          onClose={() => {
            soundEngine.playUiClick();
            setWhiteDayPuzzleTrial(null);
          }}
        />
      )}
    </div>
  );
};
