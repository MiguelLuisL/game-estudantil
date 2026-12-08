import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Backpack,
  BookOpen,
  Crown,
  Download,
  ExternalLink,
  FolderOpen,
  Gamepad2,
  Joystick,
  Keyboard,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Save,
  Shield,
  Skull,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { DUAL_SCREEN_DEVICE_PRESETS, subscribeCompanionConnection, subscribeNativeDisplayErrors, tryLaunchPresentationDisplay } from './utils/dualScreenBridge';
import { AchievementsModal } from './components/AchievementsModal';
import { DlcMenuScreen } from './components/DlcMenuScreen';
import { DualScreenCompanionView } from './components/DualScreenCompanionView';
import { ExtraStoryMenuScreen } from './components/ExtraStoryMenuScreen';
import {
  AutoScreenBadge,
  OfflineIndicator,
  OfflineStatusCard,
  PWAInstallButton,
} from './components/PWAOfflineUI';
import { evaluateAchievements, getAchievementStats } from './game/achievements';
import { ROOMS, TILE_SIZE } from './game/worldData';
import { ACHIEVEMENT_TRANSLATIONS } from './i18n/achievementTranslations';
import { DLC_CHAPTERS, DLC_TRANSLATIONS } from './i18n/dlcTranslations';
import { EXTRA_CHAPTERS, EXTRA_TRANSLATIONS } from './i18n/extraTranslations';
import { MINIGAME_TRANSLATIONS } from './i18n/minigameTranslations';
import { LANGUAGES, TRANSLATIONS } from './i18n/translations';
import {
  AchievementId,
  ControlAction,
  ControlMode,
  Difficulty,
  DlcChapterId,
  EndingId,
  ExtraChapterId,
  FinalGameEndingSummary,
  GameSaveSlot,
  GameSettings,
  Gender,
  Language,
  ManualSaveSlotId,
  MinigameId,
  PlayerProfile,
  RedCurseEndingSummary,
  SavedProgress,
  SavedRunsMap,
  SaveSlotKey,
  ScreenState,
  WhiteDayEndingSummary,
} from './types/game';
import {
  CONTROL_ACTION_ORDER,
  CONTROLS_UI_TEXT,
  DEFAULT_INPUT_BINDINGS,
  formatGamepadButtonLabel,
  formatKeyCodeLabel,
  normalizeInputBindings,
} from './utils/controlsConfig';
import {
  detectDeviceMetrics,
  DualScreenProvider,
  resolveDualScreenInfo,
  useViewportLayout,
} from './utils/deviceLayout';
import {
  safeGetStorageItem,
  safeRemoveStorageItem,
  safeSetStorageItem,
} from './utils/safeStorage';
import { isEmbeddedInIframe, isStandaloneOfflineApp, useIsInstalledApp } from './utils/usePWA';
import { useGamepadNav } from './utils/useGamepadNav';

const TimeAparcer1984Game = deferComponent(() => import('./components/minigames/TimeAparcer1984Game'), 'TimeAparcer1984Game');
const GameViewport = deferComponent(() => import('./components/GameViewport'), 'GameViewport');
const LakeStreetRestoredScene = deferComponent(() => import('./components/LakeStreetRestoredScene'), 'LakeStreetRestoredScene');
const LakeStreetRoadTripScene = deferComponent(() => import('./components/LakeStreetRoadTripScene'), 'LakeStreetRoadTripScene');
const AngryHauntGame = deferComponent(() => import('./components/minigames/AngryHauntGame'), 'AngryHauntGame');
const CandyHuntGame = deferComponent(() => import('./components/minigames/CandyHuntGame'), 'CandyHuntGame');
const EndlessRunnerGame = deferComponent(() => import('./components/minigames/EndlessRunnerGame'), 'EndlessRunnerGame');
const Kart3DGame = deferComponent(() => import('./components/minigames/Kart3DGame'), 'Kart3DGame');
const MinigamesHub = deferComponent(() => import('./components/minigames/MinigamesHub'), 'MinigamesHub');
const SlenderLibraryGame = deferComponent(() => import('./components/minigames/SlenderLibraryGame'), 'SlenderLibraryGame');
const SpookyTetrisGame = deferComponent(() => import('./components/minigames/SpookyTetrisGame'), 'SpookyTetrisGame');
const CrishdoomGame = deferComponent(() => import('./components/minigames/CrishdoomGame'), 'CrishdoomGame');

const STORAGE_PROGRESS_KEY = 'maldicao_estudantil_progress_v1';
const STORAGE_SETTINGS_KEY = 'maldicao_estudantil_settings_v1';
const STORAGE_DUAL_SCREEN_MODE_KEY = 'maldicao_estudantil_dual_screen_mode_v1';
const STORAGE_SAVES_KEY = 'maldicao_estudantil_saves_v1';
const MANUAL_SAVE_SLOTS: ManualSaveSlotId[] = ['slot_1', 'slot_2', 'slot_3'];

const TITLE_BG = '/src/assets/images/title_haunted_school_1795122374449.jpg';
const HTML_DOWNLOAD_URL = '/downloads/Maldicao-Estudantil-Offline.html';
const MALE_PORTRAIT = '/src/assets/images/portrait_male_student_1795122373764.jpg';
const FEMALE_PORTRAIT = '/src/assets/images/portrait_female_student_1795122374057.jpg';

function openArenaAI() {
  if (window.androidNativeApp?.openArena) {
    window.androidNativeApp.openArena();
    return;
  }
  const opened = window.open('https://arena.ai/chat', '_blank');
  if (opened) opened.opener = null;
  else window.location.assign('https://arena.ai/chat');
}

const DEFAULT_SETTINGS: GameSettings = {
  language: 'pt-PT',
  difficulty: 'medium',
  controlMode: 'keyboard',
  controlModeAuto: true,
  inputBindings: DEFAULT_INPUT_BINDINGS,
  dualScreenMode: 'auto',
  muted: false,
  volume: 0.75,
  voiceEnabled: false,
};

const DEFAULT_PROGRESS: SavedProgress = {
  unlockedEndings: [],
  bestTimeSeconds: null,
  gamesPlayed: 0,
  unlockedAchievements: [],
  discoveredSecrets: [],
  storyMilestones: [],
  smartphoneUnlocked: false,
  certificateEarnedAt: null,
  certificatePlayerName: null,
  completedDlcs: [],
  dlcBestTimes: {},
  completedExtras: [],
  extraBestTimes: {},
  lucyAmuletObtained: false,
};

const VALID_LANGUAGES = new Set<Language>(['pt-PT', 'pt-BR', 'es', 'fr', 'en', 'it', 'zh-CN']);
const VALID_DLC_IDS = new Set<DlcChapterId>([
  'dlc_lake_street',
  'dlc_red_curse',
  'dlc_final_game',
  'dlc_white_labyrinth',
]);
const VALID_EXTRA_IDS = new Set<ExtraChapterId>([
  'extra_yumo_request',
  'extra_missing_1985',
  'extra_year_1984',
  'extra_the_move',
]);

function isDualScreenProfile(value: unknown): value is NonNullable<GameSettings['dualScreenDevice']> {
  return value === 'auto' || value === 'ayn_thor' || value === 'retroid_duo' ||
    value === 'anbernic_rg_ds' || value === 'anbernic_rg_dds' ||
    value === 'surface_duo' || value === 'custom_2screen';
}

function loadSettings(): GameSettings {
  const detected = detectDeviceMetrics();
  const savedDualScreenMode = safeGetStorageItem(STORAGE_DUAL_SCREEN_MODE_KEY);
  const dualScreenMode = savedDualScreenMode === 'single' ? 'single' : 'auto';
  try {
    const raw = safeGetStorageItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings> | null;
      if (parsed && typeof parsed === 'object') {
        const auto = parsed.controlModeAuto !== false;
        const safeLang: Language =
          typeof parsed.language === 'string' && VALID_LANGUAGES.has(parsed.language as Language)
            ? (parsed.language as Language)
            : DEFAULT_SETTINGS.language;
        const safeDiff: Difficulty =
          parsed.difficulty === 'easy' ||
          parsed.difficulty === 'medium' ||
          parsed.difficulty === 'hard' ||
          parsed.difficulty === 'nightmare'
            ? parsed.difficulty
            : DEFAULT_SETTINGS.difficulty;
        const safeControlMode: ControlMode =
          parsed.controlMode === 'keyboard' ||
          parsed.controlMode === 'touch' ||
          parsed.controlMode === 'gamepad'
            ? parsed.controlMode
            : detected.recommendedControlMode;
        const safeVolume =
          typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
            ? Math.max(0, Math.min(1, parsed.volume))
            : DEFAULT_SETTINGS.volume;
        return {
          ...DEFAULT_SETTINGS,
          language: safeLang,
          difficulty: safeDiff,
          muted: Boolean(parsed.muted),
          volume: safeVolume,
          voiceEnabled: false,
          inputBindings: normalizeInputBindings(parsed.inputBindings),
          dualScreenMode,
          dualScreenDevice: isDualScreenProfile(parsed.dualScreenDevice) ? parsed.dualScreenDevice : 'auto',
          controlModeAuto: auto,
          controlMode: auto ? detected.recommendedControlMode : safeControlMode,
        };
      }
    }
  } catch {}
  return {
    ...DEFAULT_SETTINGS,
    dualScreenMode,
    controlModeAuto: true,
    controlMode: detected.recommendedControlMode,
  };
}

function loadProgress(): SavedProgress {
  try {
    const raw = safeGetStorageItem(STORAGE_PROGRESS_KEY);
    if (raw) {
      const rawParsed = JSON.parse(raw);
      if (!rawParsed || typeof rawParsed !== 'object') {
        return DEFAULT_PROGRESS;
      }
      const p = rawParsed as Partial<SavedProgress>;
      const safeProgress: SavedProgress = {
        unlockedEndings: Array.isArray(p.unlockedEndings) ? p.unlockedEndings : [],
        bestTimeSeconds:
          typeof p.bestTimeSeconds === 'number' && Number.isFinite(p.bestTimeSeconds)
            ? p.bestTimeSeconds
            : null,
        gamesPlayed:
          typeof p.gamesPlayed === 'number' && Number.isFinite(p.gamesPlayed) ? p.gamesPlayed : 0,
        unlockedAchievements: Array.isArray(p.unlockedAchievements) ? p.unlockedAchievements : [],
        discoveredSecrets: Array.isArray(p.discoveredSecrets) ? p.discoveredSecrets : [],
        storyMilestones: Array.isArray(p.storyMilestones) ? p.storyMilestones : [],
        smartphoneUnlocked: Boolean(p.smartphoneUnlocked),
        certificateEarnedAt: typeof p.certificateEarnedAt === 'string' ? p.certificateEarnedAt : null,
        certificatePlayerName:
          typeof p.certificatePlayerName === 'string' ? p.certificatePlayerName : null,
        completedDlcs: Array.isArray(p.completedDlcs) ? p.completedDlcs : [],
        dlcBestTimes:
          p.dlcBestTimes && typeof p.dlcBestTimes === 'object' && !Array.isArray(p.dlcBestTimes)
            ? p.dlcBestTimes
            : {},
        completedExtras: Array.isArray(p.completedExtras) ? p.completedExtras : [],
        extraBestTimes:
          p.extraBestTimes &&
          typeof p.extraBestTimes === 'object' &&
          !Array.isArray(p.extraBestTimes)
            ? p.extraBestTimes
            : {},
        lucyAmuletObtained: Boolean(p.lucyAmuletObtained),
      };
      const evaluated = evaluateAchievements(safeProgress);
      return {
        ...safeProgress,
        unlockedAchievements: evaluated.unlocked,
      };
    }
  } catch {}
  return DEFAULT_PROGRESS;
}

function normalizeSaveEntry(rawEntry: unknown, fallbackKey: SaveSlotKey): GameSaveSlot | null {
  if (!rawEntry || typeof rawEntry !== 'object') return null;
  const entry = rawEntry as Partial<GameSaveSlot>;
  if (typeof entry.roomId !== 'string' || !ROOMS[entry.roomId]) return null;
  const room = ROOMS[entry.roomId];
  const safeProfile: PlayerProfile =
    entry.profile && typeof entry.profile.name === 'string'
      ? {
          name: entry.profile.name || 'Renato',
          gender: entry.profile.gender === 'female' ? 'female' : 'male',
        }
      : { name: 'Renato', gender: 'male' };
  const validDiff: Difficulty =
    entry.difficulty === 'easy' ||
    entry.difficulty === 'medium' ||
    entry.difficulty === 'hard' ||
    entry.difficulty === 'nightmare'
      ? entry.difficulty
      : 'medium';
  const safeDlc: DlcChapterId | null =
    typeof entry.dlcChapter === 'string' && VALID_DLC_IDS.has(entry.dlcChapter as DlcChapterId)
      ? (entry.dlcChapter as DlcChapterId)
      : null;
  const safeExtra: ExtraChapterId | null =
    typeof entry.extraChapter === 'string' &&
    VALID_EXTRA_IDS.has(entry.extraChapter as ExtraChapterId)
      ? (entry.extraChapter as ExtraChapterId)
      : null;
  const safeStalkerRoom =
    typeof entry.stalkerRoom === 'string' && ROOMS[entry.stalkerRoom]
      ? entry.stalkerRoom
      : entry.roomId;
  const fallbackX = room.spawnX * TILE_SIZE + TILE_SIZE / 2;
  const fallbackY = room.spawnY * TILE_SIZE + TILE_SIZE / 2;
  const safeHp =
    typeof entry.hp === 'number' && Number.isFinite(entry.hp)
      ? Math.max(1, Math.min(100, entry.hp))
      : 100;
  const safeSanity =
    typeof entry.sanity === 'number' && Number.isFinite(entry.sanity)
      ? Math.max(0, Math.min(100, entry.sanity))
      : 100;

  return {
    ...(entry as GameSaveSlot),
    version: 1,
    slotKey: entry.slotKey ?? fallbackKey,
    dlcChapter: safeDlc,
    extraChapter: safeExtra,
    savedAt: typeof entry.savedAt === 'string' && entry.savedAt ? entry.savedAt : new Date().toISOString(),
    difficulty: validDiff,
    profile: safeProfile,
    playerX:
      typeof entry.playerX === 'number' && Number.isFinite(entry.playerX)
        ? entry.playerX
        : fallbackX,
    playerY:
      typeof entry.playerY === 'number' && Number.isFinite(entry.playerY)
        ? entry.playerY
        : fallbackY,
    playerAngle:
      typeof entry.playerAngle === 'number' && Number.isFinite(entry.playerAngle)
        ? entry.playerAngle
        : -Math.PI / 2,
    stalkerRoom: safeStalkerRoom,
    stalkerX:
      typeof entry.stalkerX === 'number' && Number.isFinite(entry.stalkerX)
        ? entry.stalkerX
        : ROOMS[safeStalkerRoom].spawnX * TILE_SIZE + TILE_SIZE / 2,
    stalkerY:
      typeof entry.stalkerY === 'number' && Number.isFinite(entry.stalkerY)
        ? entry.stalkerY
        : ROOMS[safeStalkerRoom].spawnY * TILE_SIZE + TILE_SIZE / 2,
    stalkerMode:
      entry.stalkerMode === 'patrol' ||
      entry.stalkerMode === 'chase' ||
      entry.stalkerMode === 'investigate' ||
      entry.stalkerMode === 'search_locker'
        ? entry.stalkerMode
        : 'patrol',
    stalkerPatrolTimer:
      typeof entry.stalkerPatrolTimer === 'number' && Number.isFinite(entry.stalkerPatrolTimer)
        ? entry.stalkerPatrolTimer
        : 10,
    stalkerLastKnownRoom:
      typeof entry.stalkerLastKnownRoom === 'string' && ROOMS[entry.stalkerLastKnownRoom]
        ? entry.stalkerLastKnownRoom
        : null,
    stalkerLastKnownX:
      typeof entry.stalkerLastKnownX === 'number' && Number.isFinite(entry.stalkerLastKnownX)
        ? entry.stalkerLastKnownX
        : fallbackX,
    stalkerLastKnownY:
      typeof entry.stalkerLastKnownY === 'number' && Number.isFinite(entry.stalkerLastKnownY)
        ? entry.stalkerLastKnownY
        : fallbackY,
    stalkerSuspicion:
      typeof entry.stalkerSuspicion === 'number' && Number.isFinite(entry.stalkerSuspicion)
        ? entry.stalkerSuspicion
        : 0,
    elapsedSeconds:
      typeof entry.elapsedSeconds === 'number' && Number.isFinite(entry.elapsedSeconds)
        ? Math.max(0, entry.elapsedSeconds)
        : 0,
    hp: safeHp,
    sanity: safeSanity,
    inventory: Array.isArray(entry.inventory)
      ? entry.inventory.filter(
          (i) =>
            Boolean(i) &&
            typeof i === 'object' &&
            typeof i.id === 'string' &&
            typeof i.quantity === 'number' &&
            Number.isFinite(i.quantity)
        )
      : [],
    collectedIds: Array.isArray(entry.collectedIds) ? entry.collectedIds : [],
    triggeredJumpscares: Array.isArray(entry.triggeredJumpscares) ? entry.triggeredJumpscares : [],
    unlockedFlags: Array.isArray(entry.unlockedFlags) ? entry.unlockedFlags : [],
    secretsFound: Array.isArray(entry.secretsFound) ? entry.secretsFound : [],
    activeCheats: Array.isArray(entry.activeCheats) ? entry.activeCheats : [],
    nightmareTraps: Array.isArray(entry.nightmareTraps) ? entry.nightmareTraps : [],
    libraryExitCount:
      typeof entry.libraryExitCount === 'number' && Number.isFinite(entry.libraryExitCount)
        ? entry.libraryExitCount
        : 0,
    rcDeathCount:
      typeof entry.rcDeathCount === 'number' && Number.isFinite(entry.rcDeathCount)
        ? entry.rcDeathCount
        : 0,
    rcDiaryEntries: Array.isArray(entry.rcDiaryEntries) ? entry.rcDiaryEntries : [],
    rcPlacedParts: Array.isArray(entry.rcPlacedParts) ? entry.rcPlacedParts : [],
  };
}

function getSaveTimestamp(slot: GameSaveSlot | undefined): number {
  if (!slot?.savedAt) return 0;
  const ms = Date.parse(slot.savedAt);
  return Number.isFinite(ms) ? ms : 0;
}

function loadSaves(): SavedRunsMap {
  try {
    const raw = safeGetStorageItem(STORAGE_SAVES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        const cleaned: SavedRunsMap = {};
        const validKeys: SaveSlotKey[] = [
          'slot_1',
          'slot_2',
          'slot_3',
          'main',
          'dlc_lake_street',
          'dlc_red_curse',
          'dlc_final_game',
          'dlc_white_labyrinth',
          'extra_yumo_request',
          'extra_missing_1985',
          'extra_year_1984',
          'extra_the_move',
        ];
        for (const k of validKeys) {
          const normalized = normalizeSaveEntry(parsed[k], k);
          if (normalized) {
            cleaned[k] = normalized;
          }
        }
        // Migrate legacy single-slot save into slot_1 if slot_1 is empty so Continue & Load immediately see it
        if (!cleaned.slot_1) {
          const legacyList = [
            cleaned.main,
            cleaned.dlc_lake_street,
            cleaned.dlc_red_curse,
            cleaned.dlc_final_game,
            cleaned.dlc_white_labyrinth,
            cleaned.extra_yumo_request,
            cleaned.extra_missing_1985,
            cleaned.extra_year_1984,
            cleaned.extra_the_move,
          ].filter((s): s is GameSaveSlot => Boolean(s));
          if (legacyList.length > 0) {
            legacyList.sort((a, b) => getSaveTimestamp(b) - getSaveTimestamp(a));
            cleaned.slot_1 = { ...legacyList[0], slotKey: 'slot_1' };
          }
        }
        return cleaned;
      }
    }
  } catch {}
  return {};
}

function MainGameApp() {
  const [screen, setScreen] = useState<ScreenState>('LANGUAGE_SELECT');
  const [returnFromOptions, setReturnFromOptions] = useState<ScreenState>('MAIN_MENU');
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [progress, setProgress] = useState<SavedProgress>(loadProgress);
  const [profile, setProfile] = useState<PlayerProfile>({
    name: 'Renato',
    gender: 'male',
  });
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetToast, setResetToast] = useState(false);
  const [activeEnding, setActiveEnding] = useState<{ id: EndingId; time: number } | null>(null);
  const [runId, setRunId] = useState(1);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [activeMinigame, setActiveMinigame] = useState<MinigameId>('kart3d');
  const [activeDlc, setActiveDlc] = useState<DlcChapterId | null>(null);
  const [activeDlcDifficulty, setActiveDlcDifficulty] = useState<Difficulty>('medium');
  const [activeDlcEnding, setActiveDlcEnding] = useState<{
    id: DlcChapterId;
    time: number;
    rcSummary?: RedCurseEndingSummary;
    fgSummary?: FinalGameEndingSummary;
    wlSummary?: WhiteDayEndingSummary;
  } | null>(null);
  const [rcEndingDiaryRead, setRcEndingDiaryRead] = useState(false);
  const [recentDlcVictory, setRecentDlcVictory] = useState<{ id: DlcChapterId; time: number } | null>(null);
  const [activeExtra, setActiveExtra] = useState<ExtraChapterId | null>(null);
  const [activeExtraDifficulty, setActiveExtraDifficulty] = useState<Difficulty>('medium');
  const [activeExtraEnding, setActiveExtraEnding] = useState<{
    id: ExtraChapterId;
    time: number;
    secrets: number;
  } | null>(null);
  const [recentExtraVictory, setRecentExtraVictory] = useState<{
    id: ExtraChapterId;
    time: number;
  } | null>(null);
  const [achievementsModalOpen, setAchievementsModalOpen] = useState(false);
  const [achievementsInitialTab, setAchievementsInitialTab] = useState<'all' | 'story' | 'secret' | 'certificate'>('all');
  const [achievementToast, setAchievementToast] = useState<{ id: AchievementId | null; is100: boolean } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [saveSlots, setSaveSlots] = useState<SavedRunsMap>(loadSaves);
  const [activeLoadSave, setActiveLoadSave] = useState<GameSaveSlot | null>(null);
  const [saveToastSlot, setSaveToastSlot] = useState<number | null>(null);
  const [pauseSaveView, setPauseSaveView] = useState(false);
  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [controlsModalOpen, setControlsModalOpen] = useState(false);
  const [capturingBind, setCapturingBind] = useState<{
    device: 'keyboard' | 'gamepad';
    action: ControlAction;
  } | null>(null);
  const saveToastTimerRef = useRef<number | null>(null);
  const saveGetterRef = useRef<(() => GameSaveSlot | null) | null>(null);

  const isInstalledApp = useIsInstalledApp();
  const isStandaloneHtml = isStandaloneOfflineApp();
  const dt = DLC_TRANSLATIONS[settings.language];
  const et = EXTRA_TRANSLATIONS[settings.language];
  const isDlcUnlocked = progress.unlockedEndings.includes('secret');

  const viewportMetrics = useViewportLayout();
  const { layout, osLabel, isLandscapePhone, recommendedControlMode } = viewportMetrics;
  const [secondaryDisplayConnected, setSecondaryDisplayConnected] = useState(false);
  const [nativeDisplayError, setNativeDisplayError] = useState('');
  const nativeDisplayAutoLaunched = useRef(false);
  useEffect(() => subscribeCompanionConnection(setSecondaryDisplayConnected), []);
  useEffect(() => subscribeNativeDisplayErrors(setNativeDisplayError), []);
  useEffect(() => {
    const nativeBridge = window.androidNativeApp;
    if (!nativeBridge) return;
    if (settings.dualScreenMode === 'single') {
      nativeBridge.closeDualScreen?.();
      nativeDisplayAutoLaunched.current = false;
      return;
    }
    if (!nativeDisplayAutoLaunched.current && nativeBridge.hasSecondaryDisplay?.()) {
      nativeDisplayAutoLaunched.current = nativeBridge.openDualScreen?.() ?? false;
    }
  }, [settings.dualScreenMode]);

  const ds = resolveDualScreenInfo(
    viewportMetrics,
    settings.dualScreenMode ?? 'auto',
    secondaryDisplayConnected,
    settings.dualScreenDevice ?? 'auto',
    window.androidNativeApp?.hasSecondaryDisplay?.() ?? false,
  );
  const nativeDisplayInfo = window.androidNativeApp?.getSecondaryDisplayInfo?.() ?? '';
  const isDualWindowSplit = ds.active && !ds.externalDisplayActive;
  const isHorizontalDualSplit = ds.orientation === 'horizontal';
  const topPaneStyle: React.CSSProperties = isHorizontalDualSplit
    ? { width: ds.topPanePx, height: '100%' }
    : { height: ds.topPanePx, width: '100%' };
  const hingeStyle: React.CSSProperties = isHorizontalDualSplit
    ? { width: ds.hingePx, height: '100%' }
    : { height: ds.hingePx, width: '100%' };
  const bottomPaneStyle: React.CSSProperties = isHorizontalDualSplit
    ? { width: ds.bottomPanePx, height: '100%' }
    : { height: ds.bottomPanePx, width: '100%' };
  const splitContainerClass = isHorizontalDualSplit ? 'flex-row' : 'flex-col';
  const hingeBorderClass = isHorizontalDualSplit ? 'border-x' : 'border-y';

  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const resetModalRef = useRef<HTMLDivElement | null>(null);
  const pauseModalRef = useRef<HTMLDivElement | null>(null);
  const loadModalRef = useRef<HTMLDivElement | null>(null);

  const t = TRANSLATIONS[settings.language];
  const mt = MINIGAME_TRANSLATIONS[settings.language];
  const at = ACHIEVEMENT_TRANSLATIONS[settings.language];
  const achievementStats = getAchievementStats(progress);

  // Sync audio & persist settings (works across browsers, PWAs, and file:// APK WebViews)
  useEffect(() => {
    soundEngine.setSettings(settings.muted, settings.volume);
    safeSetStorageItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    safeSetStorageItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    safeSetStorageItem(STORAGE_SAVES_KEY, JSON.stringify(saveSlots));
  }, [saveSlots]);

  // Guard against browser Back / Android Gamepad B closing or navigating away from the game
  useEffect(() => {
    try {
      window.history.pushState({ maldicaoGuard: true }, '');
    } catch {}

    const onPopState = () => {
      try {
        window.history.pushState({ maldicaoGuard: true }, '');
      } catch {}
    };

    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'BrowserBack' || e.key === 'GoBack' || e.key === 'XF86Back') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.key === 'F11' && window.electronDesktop?.toggleFullscreen) {
        e.preventDefault();
        void window.electronDesktop.toggleFullscreen();
      }
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onGlobalKeyDown, true);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onGlobalKeyDown, true);
    };
  }, []);

  // Poll gamepad connection status & auto-sync screen/control mode
  useEffect(() => {
    const checkPads = () => {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const connected = Array.from(pads).some((p) => p && p.connected);
      setGamepadConnected(connected);
    };
    checkPads();
    const interval = window.setInterval(checkPads, 350);
    window.addEventListener('gamepadconnected', checkPads);
    window.addEventListener('gamepaddisconnected', checkPads);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('gamepadconnected', checkPads);
      window.removeEventListener('gamepaddisconnected', checkPads);
    };
  }, []);

  // Automatically adapt controlMode to detected screen (Smartphone/Tablet -> Touch, PC -> Keyboard, or Gamepad when connected)
  useEffect(() => {
    if (settings.controlModeAuto === false) return;
    const autoMode: ControlMode = gamepadConnected ? 'gamepad' : recommendedControlMode;
    if (settings.controlMode !== autoMode) {
      setSettings((s) => ({ ...s, controlMode: autoMode }));
    }
  }, [gamepadConnected, recommendedControlMode, settings.controlMode, settings.controlModeAuto]);

  // Live Keyboard / Gamepad button capture when configuring custom bindings
  useEffect(() => {
    if (!controlsModalOpen || !capturingBind) return;

    if (capturingBind.device === 'keyboard') {
      const onKeyCapture = (e: KeyboardEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!e.code) return;
        const boundCode = e.code;
        setSettings((prev) => {
          const cur = normalizeInputBindings(prev.inputBindings);
          return {
            ...prev,
            inputBindings: {
              ...cur,
              keyboard: {
                ...cur.keyboard,
                [capturingBind.action]: boundCode,
              },
            },
          };
        });
        soundEngine.playUiClick();
        setCapturingBind(null);
      };
      window.addEventListener('keydown', onKeyCapture, true);
      return () => window.removeEventListener('keydown', onKeyCapture, true);
    }

    let rafId = 0;
    const baseline = new Set<number>();
    if (navigator.getGamepads) {
      for (const pad of Array.from(navigator.getGamepads())) {
        if (!pad || !pad.connected) continue;
        pad.buttons.forEach((b, idx) => {
          if (b && (b.pressed || b.value > 0.5)) baseline.add(idx);
        });
      }
    }

    const pollPadCapture = () => {
      if (navigator.getGamepads) {
        const pads = Array.from(navigator.getGamepads());
        for (const pad of pads) {
          if (!pad || !pad.connected) continue;
          for (let idx = 0; idx < pad.buttons.length; idx++) {
            const btn = pad.buttons[idx];
            const active = Boolean(btn && (btn.pressed || btn.value > 0.55));
            if (!active) {
              baseline.delete(idx);
              continue;
            }
            if (!baseline.has(idx)) {
              setSettings((prev) => {
                const cur = normalizeInputBindings(prev.inputBindings);
                return {
                  ...prev,
                  inputBindings: {
                    ...cur,
                    gamepad: {
                      ...cur.gamepad,
                      [capturingBind.action]: idx,
                    },
                  },
                };
              });
              soundEngine.playUiClick();
              setCapturingBind(null);
              return;
            }
          }
        }
      }
      rafId = requestAnimationFrame(pollPadCapture);
    };

    rafId = requestAnimationFrame(pollPadCapture);
    return () => cancelAnimationFrame(rafId);
  }, [capturingBind, controlsModalOpen]);

  const handleBackFromMenu = useCallback(() => {
    if (screen === 'OPTIONS') {
      setScreen(returnFromOptions);
    } else if (screen === 'MINIGAME_PLAY') {
      setScreen('MINIGAMES_MENU');
    } else if (screen === 'ENDING' && activeDlcEnding) {
      setActiveDlcEnding(null);
      setRcEndingDiaryRead(false);
      setScreen('DLC_MENU');
    } else if (screen === 'LILY_DLC_GAME') {
      setScreen('DLC_MENU');
    } else if (screen === 'ENDING' && activeExtraEnding) {
      setActiveExtraEnding(null);
      setScreen('EXTRA_MENU');
    } else if (
      screen === 'CHARACTER_SELECT' ||
      screen === 'DLC_MENU' ||
      screen === 'EXTRA_MENU' ||
      screen === 'MINIGAMES_MENU' ||
      screen === 'ENDING' ||
      screen === 'GAME_OVER'
    ) {
      setActiveDlcEnding(null);
      setRcEndingDiaryRead(false);
      setRecentDlcVictory(null);
      setActiveExtraEnding(null);
      setRecentExtraVictory(null);
      setScreen('MAIN_MENU');
    }
    // Note: on TITLE, LANGUAGE_SELECT, and MAIN_MENU, B does NOTHING and NEVER exits/closes the game!
  }, [activeDlcEnding, activeExtraEnding, returnFromOptions, screen]);

  const handleStartFromTitle = useCallback(() => {
    if (screen === 'TITLE') {
      soundEngine.playStartBell();
      setScreen('MAIN_MENU');
    }
  }, [screen]);

  const handleResumeFromPause = useCallback(() => {
    setSaveToastSlot(null);
    setPauseSaveView(false);
    setScreen('PLAYING');
  }, []);

  // Gamepad/Keyboard navigation for top-level menu screens
  useGamepadNav({
    active:
      screen !== 'PLAYING' &&
      screen !== 'PAUSED' &&
      screen !== 'MINIGAME_PLAY' &&
      screen !== 'LILY_DLC_GAME' &&
      !resetModalOpen &&
      !loadModalOpen &&
      !controlsModalOpen &&
      !achievementsModalOpen,
    navKey: screen,
    containerRef: menuContainerRef,
    onBack:
      screen === 'OPTIONS' ||
      screen === 'CHARACTER_SELECT' ||
      screen === 'DLC_MENU' ||
      screen === 'EXTRA_MENU' ||
      screen === 'MINIGAMES_MENU' ||
      screen === 'ENDING' ||
      screen === 'GAME_OVER'
        ? handleBackFromMenu
        : undefined,
    onStart: screen === 'TITLE' ? handleStartFromTitle : undefined,
  });

  // Gamepad navigation for Reset modal
  useGamepadNav({
    active: screen === 'MAIN_MENU' && resetModalOpen && !loadModalOpen && !achievementsModalOpen,
    containerRef: resetModalRef,
    onBack: () => setResetModalOpen(false),
  });

  // Gamepad navigation for Load Game modal
  useGamepadNav({
    active: loadModalOpen && !achievementsModalOpen,
    navKey: loadModalOpen ? 'load-modal' : 'load-closed',
    containerRef: loadModalRef,
    onBack: () => setLoadModalOpen(false),
  });

  // Gamepad navigation for Pause modal
  useGamepadNav({
    active: screen === 'PAUSED' && !loadModalOpen && !achievementsModalOpen,
    navKey: pauseSaveView ? 'pause-save-slots' : 'pause-main',
    containerRef: pauseModalRef,
    onBack: pauseSaveView ? () => setPauseSaveView(false) : handleResumeFromPause,
    onStart: handleResumeFromPause,
  });

  // Enter/Space on Title Screen triggers START
  useEffect(() => {
    if (screen !== 'TITLE') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        soundEngine.playStartBell();
        setScreen('MAIN_MENU');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  const handleSelectLanguage = (lang: GameSettings['language']) => {
    soundEngine.playUiClick();
    setSettings((s) => ({ ...s, language: lang }));
    setScreen('TITLE');
  };

  const getAllCandidateSaves = useCallback((slots: SavedRunsMap): GameSaveSlot[] => {
    const keys: SaveSlotKey[] = [
      'slot_1',
      'slot_2',
      'slot_3',
      'main',
      'dlc_lake_street',
      'dlc_red_curse',
      'dlc_final_game',
      'dlc_white_labyrinth',
      'extra_yumo_request',
      'extra_missing_1985',
      'extra_year_1984',
      'extra_the_move',
    ];
    const list: GameSaveSlot[] = [];
    for (const k of keys) {
      const entry = slots[k];
      if (entry && typeof entry.roomId === 'string') {
        list.push(entry);
      }
    }
    list.sort((a, b) => getSaveTimestamp(b) - getSaveTimestamp(a));
    return list;
  }, []);

  const getLatestSave = useCallback(
    (slots: SavedRunsMap): GameSaveSlot | undefined => {
      return getAllCandidateSaves(slots)[0];
    },
    [getAllCandidateSaves]
  );

  const getChapterLatestSave = useCallback(
    (slots: SavedRunsMap, target: 'main' | DlcChapterId | ExtraChapterId): GameSaveSlot | undefined => {
      const all = getAllCandidateSaves(slots);
      return all.find((s) => {
        if (target === 'main') return !s.dlcChapter && !s.extraChapter;
        if (
          target === 'dlc_lake_street' ||
          target === 'dlc_red_curse' ||
          target === 'dlc_final_game' ||
          target === 'dlc_white_labyrinth'
        ) {
          return s.dlcChapter === target;
        }
        return s.extraChapter === target;
      });
    },
    [getAllCandidateSaves]
  );

  const handleLoadSaveSlot = useCallback((saved: GameSaveSlot) => {
    soundEngine.playStartBell();
    const safeProfile: PlayerProfile = saved.profile ?? { name: 'Renato', gender: 'male' };
    const safeDiff: Difficulty = saved.difficulty ?? 'medium';
    const dlcId = saved.dlcChapter ?? null;
    const extraId = saved.extraChapter ?? null;

    setProfile(safeProfile);
    if (dlcId) setActiveDlcDifficulty(safeDiff);
    if (extraId) setActiveExtraDifficulty(safeDiff);
    setSettings((s) => ({ ...s, difficulty: safeDiff }));
    setActiveLoadSave(saved);
    setSaveToastSlot(null);
    setPauseSaveView(false);
    setLoadModalOpen(false);
    setActiveDlc(dlcId);
    setActiveExtra(extraId);
    setActiveEnding(null);
    setActiveDlcEnding(null);
    setRcEndingDiaryRead(false);
    setRecentDlcVictory(null);
    setActiveExtraEnding(null);
    setRecentExtraVictory(null);
    setInventoryOpen(false);
    setRunId((id) => id + 1);
    setScreen('PLAYING');
  }, []);

  const handleStartNewRun = () => {
    soundEngine.playStartBell();
    setActiveLoadSave(null);
    setSaveToastSlot(null);
    setPauseSaveView(false);
    setLoadModalOpen(false);
    setActiveDlc(null);
    setActiveExtra(null);
    setActiveEnding(null);
    setActiveDlcEnding(null);
    setRcEndingDiaryRead(false);
    setRecentDlcVictory(null);
    setActiveExtraEnding(null);
    setRecentExtraVictory(null);
    setInventoryOpen(false);
    setProgress((p) => ({ ...p, gamesPlayed: p.gamesPlayed + 1 }));
    setRunId((id) => id + 1);
    setScreen('PLAYING');
  };

  const handleContinueMainGame = () => {
    const saved = getLatestSave(saveSlots);
    if (!saved) return;
    handleLoadSaveSlot(saved);
  };

  const showAchievementNotification = useCallback((id: AchievementId | null, is100: boolean) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    if (is100) {
      soundEngine.playCertificateFanfare();
    } else {
      soundEngine.playAchievementUnlock();
    }
    setAchievementToast({ id, is100 });
    toastTimerRef.current = window.setTimeout(() => {
      setAchievementToast(null);
      toastTimerRef.current = null;
    }, is100 ? 6000 : 4200);
  }, []);

  const handleStartDlc = (dlcId: DlcChapterId, chosenDifficulty?: Difficulty) => {
    if (!progress.unlockedEndings.includes('secret')) return;
    soundEngine.playStartBell();
    const chapterMeta = DLC_CHAPTERS.find((c) => c.id === dlcId);
    const targetDiff = chosenDifficulty ?? chapterMeta?.recommendedDifficulty ?? 'medium';
    setActiveDlcDifficulty(targetDiff);
    setSettings((s) => ({ ...s, difficulty: targetDiff }));
    setActiveLoadSave(null);
    setSaveToastSlot(null);
    setPauseSaveView(false);
    setActiveDlc(dlcId);
    setActiveExtra(null);
    setActiveEnding(null);
    setActiveDlcEnding(null);
    setRcEndingDiaryRead(false);
    setRecentDlcVictory(null);
    setActiveExtraEnding(null);
    setRecentExtraVictory(null);
    setInventoryOpen(false);
    setRunId((id) => id + 1);
    setScreen('PLAYING');
  };

  const handleStartLilyEscape = () => {
    if (!progress.unlockedEndings.includes('secret')) return;
    soundEngine.playStartBell();
    setActiveLoadSave(null);
    setSaveToastSlot(null);
    setPauseSaveView(false);
    setActiveDlc(null);
    setActiveExtra(null);
    setActiveEnding(null);
    setActiveDlcEnding(null);
    setActiveExtraEnding(null);
    setInventoryOpen(false);
    setScreen('LILY_DLC_GAME');
  };

  const handleContinueDlc = (dlcId: DlcChapterId) => {
    if (!progress.unlockedEndings.includes('secret')) return;
    const saved = getChapterLatestSave(saveSlots, dlcId);
    if (!saved) return;
    handleLoadSaveSlot(saved);
  };

  const handleStartExtra = (extraId: ExtraChapterId, chosenDifficulty: Difficulty) => {
    if (!progress.unlockedEndings.includes('secret')) return;
    soundEngine.playStartBell();
    setActiveExtraDifficulty(chosenDifficulty);
    setSettings((s) => ({ ...s, difficulty: chosenDifficulty }));
    setActiveLoadSave(null);
    setSaveToastSlot(null);
    setPauseSaveView(false);
    setActiveDlc(null);
    setActiveExtra(extraId);
    setActiveEnding(null);
    setActiveDlcEnding(null);
    setRecentDlcVictory(null);
    setActiveExtraEnding(null);
    setRecentExtraVictory(null);
    setInventoryOpen(false);
    setRunId((id) => id + 1);
    setScreen('PLAYING');
  };

  const handleContinueExtra = (extraId: ExtraChapterId) => {
    if (!progress.unlockedEndings.includes('secret')) return;
    const saved = getChapterLatestSave(saveSlots, extraId);
    if (!saved) return;
    handleLoadSaveSlot(saved);
  };

  const handleExtraComplete = useCallback(
    (extraId: ExtraChapterId, elapsedSeconds: number, secretsFound: number) => {
      setInventoryOpen(false);
      setActiveExtra(null);
      setActiveDlc(null);
      setActiveEnding(null);
      setActiveDlcEnding(null);
      setActiveLoadSave(null);
      setSaveSlots((prev) => {
        if (!prev[extraId]) return prev;
        const next = { ...prev };
        delete next[extraId];
        return next;
      });
      setProgress((prev) => {
        const prevList = prev.completedExtras ?? [];
        const nextList = prevList.includes(extraId) ? prevList : [...prevList, extraId];
        const prevTimes = prev.extraBestTimes ?? {};
        const prevBest = prevTimes[extraId];
        const nextBest =
          typeof prevBest === 'number' ? Math.min(prevBest, elapsedSeconds) : elapsedSeconds;
        return {
          ...prev,
          completedExtras: nextList,
          extraBestTimes: {
            ...prevTimes,
            [extraId]: nextBest,
          },
        };
      });
      soundEngine.playCertificateFanfare();
      setActiveExtraEnding({ id: extraId, time: elapsedSeconds, secrets: secretsFound });
      setRecentExtraVictory({ id: extraId, time: elapsedSeconds });
      setScreen('ENDING');
    },
    []
  );

  const handleSaveToSlot = (targetSlot: ManualSaveSlotId) => {
    const snap = saveGetterRef.current?.();
    if (!snap) return;
    const slotNum = targetSlot === 'slot_1' ? 1 : targetSlot === 'slot_2' ? 2 : 3;
    const entry: GameSaveSlot = {
      ...snap,
      slotKey: targetSlot,
      savedAt: new Date().toISOString(),
    };
    soundEngine.playItemPickup();
    setSaveSlots((prev) => {
      const next: SavedRunsMap = {
        ...prev,
        [targetSlot]: entry,
      };
      safeSetStorageItem(STORAGE_SAVES_KEY, JSON.stringify(next));
      return next;
    });
    setSaveToastSlot(slotNum);
    if (saveToastTimerRef.current) {
      window.clearTimeout(saveToastTimerRef.current);
    }
    saveToastTimerRef.current = window.setTimeout(() => {
      setSaveToastSlot(null);
      saveToastTimerRef.current = null;
    }, 2800);
  };

  const handleDeleteSaveSlot = (targetSlot: ManualSaveSlotId) => {
    soundEngine.playUiClick();
    setSaveSlots((prev) => {
      const next = { ...prev };
      const removed = next[targetSlot];
      delete next[targetSlot];
      // Also clean up any matching legacy chapter key if it holds the exact same snapshot
      if (removed) {
        const legacyKey: SaveSlotKey = removed.extraChapter ?? removed.dlcChapter ?? 'main';
        if (next[legacyKey]?.savedAt === removed.savedAt) {
          delete next[legacyKey];
        }
      }
      safeSetStorageItem(STORAGE_SAVES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleDlcComplete = useCallback(
    (
      dlcId: DlcChapterId,
      elapsedSeconds: number,
      rcSummary?: RedCurseEndingSummary,
      fgSummary?: FinalGameEndingSummary,
      wlSummary?: WhiteDayEndingSummary
    ) => {
      const clearedDiff = activeDlcDifficulty;
      setInventoryOpen(false);
      setActiveDlc(null);
      setActiveEnding(null);
      setActiveLoadSave(null);
      setRcEndingDiaryRead(false);
      setSaveSlots((prev) => {
        if (!prev[dlcId]) return prev;
        const next = { ...prev };
        delete next[dlcId];
        return next;
      });
      let notifyId: AchievementId | null = null;
      let notify100 = false;

      setProgress((prev) => {
        const prevList = prev.completedDlcs ?? [];
        const nextList = prevList.includes(dlcId) ? prevList : [...prevList, dlcId];
        const prevTimes = prev.dlcBestTimes ?? {};
        const prevBest = prevTimes[dlcId];
        const nextBest =
          typeof prevBest === 'number' ? Math.min(prevBest, elapsedSeconds) : elapsedSeconds;

        const extraMilestones: string[] = [];
        if (dlcId === 'dlc_lake_street') {
          if (clearedDiff === 'hard' || clearedDiff === 'nightmare') {
            extraMilestones.push('dlc_ls_cleared_hard');
          }
          if (clearedDiff === 'nightmare') {
            extraMilestones.push('dlc_ls_cleared_nightmare');
          }
        }
        if (dlcId === 'dlc_red_curse') {
          const deaths = rcSummary?.deaths ?? 0;
          if (clearedDiff === 'hard' || clearedDiff === 'nightmare') {
            extraMilestones.push('dlc_rc_cleared_hard');
          }
          if (clearedDiff === 'nightmare') {
            extraMilestones.push('dlc_rc_cleared_nightmare');
          }
          if (deaths > 0) {
            extraMilestones.push('dlc_rc_cleared_with_diary');
          } else {
            extraMilestones.push('dlc_rc_cleared_no_death');
          }
        }
        if (dlcId === 'dlc_final_game') {
          if (fgSummary?.mode === 'stayed_fought_arrested') {
            extraMilestones.push('dlc_fg_ending_arrested');
          } else {
            extraMilestones.push('dlc_fg_ending_escaped');
          }
          if ((fgSummary?.savedCount ?? 11) >= 11) {
            extraMilestones.push('dlc_fg_all_11_saved');
          }
          if ((fgSummary?.secretsFound ?? 0) >= 3) {
            extraMilestones.push('dlc_fg_all_3_secrets');
          }
          if (clearedDiff === 'nightmare') {
            extraMilestones.push('dlc_fg_cleared_nightmare');
          }
        }
        if (dlcId === 'dlc_white_labyrinth') {
          if ((wlSummary?.diaryPagesCount ?? 0) >= 4) {
            extraMilestones.push('dlc_wl_all_4_pages');
          }
          if ((wlSummary?.secretsFound ?? 0) >= 3) {
            extraMilestones.push('dlc_wl_all_3_secrets');
          }
          if (wlSummary?.giftDelivered) {
            extraMilestones.push('dlc_wl_gift_delivered');
          }
          if (clearedDiff === 'hard' || clearedDiff === 'nightmare') {
            extraMilestones.push('dlc_wl_cleared_hard');
          }
          if (clearedDiff === 'nightmare') {
            extraMilestones.push('dlc_wl_cleared_nightmare');
          }
        }
        const nextMilestones = Array.from(
          new Set([...(prev.storyMilestones ?? []), ...extraMilestones])
        );

        const candidate: SavedProgress = {
          ...prev,
          completedDlcs: nextList,
          dlcBestTimes: {
            ...prevTimes,
            [dlcId]: nextBest,
          },
          lucyAmuletObtained: dlcId === 'dlc_lake_street' ? true : prev.lucyAmuletObtained,
          storyMilestones: nextMilestones,
        };
        const evalRes = evaluateAchievements(candidate);
        if (evalRes.newlyUnlocked.length > 0) {
          notifyId = evalRes.newlyUnlocked[evalRes.newlyUnlocked.length - 1];
        }
        const newly100 = evalRes.isComplete100 && !prev.certificateEarnedAt;
        if (newly100) {
          notify100 = true;
        }
        return {
          ...candidate,
          unlockedAchievements: evalRes.unlocked,
          certificateEarnedAt: evalRes.isComplete100
            ? prev.certificateEarnedAt ?? new Date().toISOString()
            : prev.certificateEarnedAt ?? null,
          certificatePlayerName: evalRes.isComplete100
            ? prev.certificatePlayerName ?? profile.name
            : prev.certificatePlayerName ?? null,
        };
      });

      if (notify100 || notifyId) {
        showAchievementNotification(notifyId, notify100);
      } else {
        soundEngine.playCertificateFanfare();
      }
      setActiveDlcEnding({ id: dlcId, time: elapsedSeconds, rcSummary, fgSummary, wlSummary });
      setRecentDlcVictory({ id: dlcId, time: elapsedSeconds });
      setScreen('ENDING');
    },
    [activeDlcDifficulty, profile.name, showAchievementNotification]
  );

  const handleResetProgress = () => {
    soundEngine.playUiClick();
    safeRemoveStorageItem(STORAGE_PROGRESS_KEY);
    safeRemoveStorageItem(STORAGE_SETTINGS_KEY);
    safeRemoveStorageItem(STORAGE_SAVES_KEY);
    const detected = detectDeviceMetrics();
    setSettings((s) => ({
      ...DEFAULT_SETTINGS,
      language: s.language,
      controlModeAuto: true,
      controlMode: detected.recommendedControlMode,
    }));
    setProgress(DEFAULT_PROGRESS);
    setSaveSlots({});
    setActiveLoadSave(null);
    setResetModalOpen(false);
    setResetToast(true);
    window.setTimeout(() => setResetToast(false), 3000);
  };

  const handleExitGame = () => {
    soundEngine.playUiClick();
    soundEngine.stopAmbientDrone();
    if (window.electronDesktop?.quit) {
      void window.electronDesktop.quit();
      return;
    }
    if (window.androidNativeApp?.quit) {
      window.androidNativeApp.quit();
      return;
    }
    try {
      window.close();
    } catch {}
    setScreen('EXITED');
  };

  const handleRecordRunProgress = useCallback(
    (update: { secrets?: string[]; storyMilestones?: string[]; smartphoneUnlocked?: boolean }) => {
      let notifyId: AchievementId | null = null;
      let notify100 = false;

      setProgress((prev) => {
        const nextSecrets = Array.from(
          new Set([...(prev.discoveredSecrets ?? []), ...(update.secrets ?? [])])
        );
        const nextMilestones = Array.from(
          new Set([...(prev.storyMilestones ?? []), ...(update.storyMilestones ?? [])])
        );
        const candidate: SavedProgress = {
          ...prev,
          discoveredSecrets: nextSecrets,
          storyMilestones: nextMilestones,
          smartphoneUnlocked: prev.smartphoneUnlocked || Boolean(update.smartphoneUnlocked),
        };
        const evalRes = evaluateAchievements(candidate);
        if (evalRes.newlyUnlocked.length > 0) {
          notifyId = evalRes.newlyUnlocked[evalRes.newlyUnlocked.length - 1];
        }
        const newly100 = evalRes.isComplete100 && !prev.certificateEarnedAt;
        if (newly100) {
          notify100 = true;
        }
        return {
          ...candidate,
          unlockedAchievements: evalRes.unlocked,
          certificateEarnedAt: evalRes.isComplete100
            ? prev.certificateEarnedAt ?? new Date().toISOString()
            : prev.certificateEarnedAt ?? null,
          certificatePlayerName: evalRes.isComplete100
            ? prev.certificatePlayerName ?? profile.name
            : prev.certificatePlayerName ?? null,
        };
      });

      if (notify100 || notifyId) {
        showAchievementNotification(notifyId, notify100);
      }
    },
    [profile.name, showAchievementNotification]
  );

  const handleEnding = (ending: EndingId, elapsedSeconds: number) => {
    setInventoryOpen(false);
    setActiveLoadSave(null);
    setSaveSlots((prev) => {
      if (!prev.main) return prev;
      const next = { ...prev };
      delete next.main;
      return next;
    });
    let notifyId: AchievementId | null = null;
    let notify100 = false;

    setProgress((prev) => {
      const unlocked = prev.unlockedEndings.includes(ending)
        ? prev.unlockedEndings
        : [...prev.unlockedEndings, ending];
      const best =
        prev.bestTimeSeconds === null
          ? elapsedSeconds
          : Math.min(prev.bestTimeSeconds, elapsedSeconds);
      const candidate: SavedProgress = {
        ...prev,
        unlockedEndings: unlocked,
        bestTimeSeconds: best,
      };
      const evalRes = evaluateAchievements(candidate);
      if (evalRes.newlyUnlocked.length > 0) {
        notifyId = evalRes.newlyUnlocked[evalRes.newlyUnlocked.length - 1];
      }
      const newly100 = evalRes.isComplete100 && !prev.certificateEarnedAt;
      if (newly100) {
        notify100 = true;
      }
      return {
        ...candidate,
        unlockedAchievements: evalRes.unlocked,
        certificateEarnedAt: evalRes.isComplete100
          ? prev.certificateEarnedAt ?? new Date().toISOString()
          : prev.certificateEarnedAt ?? null,
        certificatePlayerName: evalRes.isComplete100
          ? prev.certificatePlayerName ?? profile.name
          : prev.certificatePlayerName ?? null,
      };
    });

    if (notify100 || notifyId) {
      showAchievementNotification(notifyId, notify100);
    }

    setActiveEnding({ id: ending, time: elapsedSeconds });
    setScreen('ENDING');
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const renderScreen = () => {
  // 1. LANGUAGE SELECT GATE (First screen before entering the game screen)
  if (screen === 'LANGUAGE_SELECT') {
    if (isDualWindowSplit) {
      return (
        <div
          ref={menuContainerRef}
          className={`w-full h-[100dvh] bg-[#070709] flex ${splitContainerClass} overflow-hidden`}
        >
          <div
            style={topPaneStyle}
            className="shrink-0 overflow-hidden flex flex-col justify-between p-4 bg-gradient-to-b from-[#130b11] to-[#070709]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AutoScreenBadge language={settings.language} />
              {import.meta.env.VITE_STANDALONE_HTML !== 'true' && !isStandaloneHtml && (
                <div className="flex items-center gap-2 ml-auto">
                  <PWAInstallButton language={settings.language} variant="compact" />
                </div>
              )}
            </div>
            <div className="my-auto text-center space-y-2 px-3">
              <p className="text-[11px] tracking-widest uppercase text-red-400/90">
                Maldição Estudantil · {ds.handheldModel ?? 'Dual Screen'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl text-[#f3eee8]">
                {t.langGateTitle}
              </h1>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">{t.langGateSubtitle}</p>
            </div>
            <div className="text-[10px] font-mono-tabular text-center text-zinc-500">
              {t.dualScreenSupported}
            </div>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div
            style={bottomPaneStyle}
            className="shrink-0 overflow-y-auto overflow-x-hidden p-3 sm:p-5 bg-[#0b0a0e]"
          >
            <div className="max-w-xl mx-auto grid grid-cols-2 gap-2.5">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  data-gp-item="true"
                  onClick={() => handleSelectLanguage(lang.code)}
                  className="min-h-[44px] flex items-center justify-between px-3.5 py-2.5 bg-[#151219] hover:bg-red-950/50 border border-[#322931] hover:border-red-700/70 text-left transition-colors cursor-pointer group"
                >
                  <span className="text-xs sm:text-sm font-medium text-[#f1ece6] truncate">
                    {lang.nativeName}
                  </span>
                  <span className="text-xs font-mono-tabular text-zinc-500 group-hover:text-red-300 shrink-0">
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    const cardMaxW = layout === 'pc' ? 'max-w-2xl' : layout === 'tablet' ? 'max-w-xl' : 'max-w-md';
    return (
      <div
        ref={menuContainerRef}
        className="relative w-full h-[100dvh] bg-[#070709] flex flex-col items-center overflow-y-auto pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-6"
      >
        <div className="w-full max-w-5xl mx-auto z-10 flex flex-wrap items-center justify-between gap-2 shrink-0 mb-3">
          <AutoScreenBadge language={settings.language} />
          {import.meta.env.VITE_STANDALONE_HTML !== 'true' && !isStandaloneHtml && (
            <div className="flex items-center gap-2 ml-auto">
              <PWAInstallButton language={settings.language} variant="compact" />
            </div>
          )}
        </div>

        <div className="flex-1 w-full flex flex-col justify-center">
          <div
            className={`w-full ${cardMaxW} mx-auto bg-[#0e0c11] border border-[#2d252c] ${
              isLandscapePhone ? 'p-4' : 'p-5 sm:p-8 md:p-10'
            } my-auto`}
          >
            <div className={`text-center ${isLandscapePhone ? 'mb-4' : 'mb-6 sm:mb-8'}`}>
              <p className="text-xs tracking-widest uppercase text-red-400/90 mb-1.5">
                Maldição Estudantil
              </p>
              <h1 className="font-display text-xl sm:text-3xl text-[#f3eee8] mb-1.5">
                {t.langGateTitle}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400">{t.langGateSubtitle}</p>
            </div>

            <div
              className={`grid gap-2.5 sm:gap-3 ${
                layout === 'smartphone' && !isLandscapePhone ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  data-gp-item="true"
                  onClick={() => handleSelectLanguage(lang.code)}
                  className="min-h-[44px] flex items-center justify-between px-4 sm:px-5 py-3 bg-[#151219] hover:bg-red-950/50 border border-[#322931] hover:border-red-700/70 text-left transition-colors cursor-pointer group"
                >
                  <span className="text-sm font-medium text-[#f1ece6] whitespace-nowrap">
                    {lang.nativeName}
                  </span>
                  <span className="text-xs font-mono-tabular text-zinc-500 group-hover:text-red-300">
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. TITLE SCREEN ("Maldição Estudantil" + START button)
  if (screen === 'TITLE') {
    if (isDualWindowSplit) {
      return (
        <div
          ref={menuContainerRef}
          className={`relative w-full h-[100dvh] bg-[#060608] overflow-hidden flex ${splitContainerClass}`}
        >
          <div style={topPaneStyle} className="relative shrink-0 overflow-hidden flex flex-col items-center justify-center text-center px-5">
            <img
              src={TITLE_BG}
              alt="Maldição Estudantil"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/55 to-[#060608]/75" />
            <div className="relative z-10 flex flex-col items-center">
              <h1 className="font-display tracking-wider text-[#f5f0ea] text-3xl sm:text-5xl mb-2">
                {t.gameTitle}
              </h1>
              <p className="text-zinc-300/90 max-w-md text-xs sm:text-sm leading-relaxed">
                {t.gameSubtitle}
              </p>
            </div>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div
            style={bottomPaneStyle}
            className="shrink-0 overflow-y-auto bg-[#0a080d] flex flex-col justify-between p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setScreen('LANGUAGE_SELECT');
                  }}
                  className="min-h-[38px] px-2.5 text-xs bg-[#141118] border border-[#2f2834] text-zinc-300 hover:text-white cursor-pointer"
                >
                  {LANGUAGES.find((l) => l.code === settings.language)?.nativeName}
                </button>
                <AutoScreenBadge language={settings.language} />
              </div>
              <div className="flex items-center gap-1.5">
                {import.meta.env.VITE_STANDALONE_HTML !== 'true' && !isStandaloneHtml && (
                  <>
                    <PWAInstallButton language={settings.language} variant="compact" />
                  </>
                )}
                <button
                  data-gp-item="true"
                  onClick={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center bg-[#141118] border border-[#2f2834] text-zinc-300 hover:text-white cursor-pointer"
                  aria-label={t.audioLabel}
                >
                  {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="my-auto flex flex-col items-center gap-3">
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playStartBell();
                  setScreen('MAIN_MENU');
                }}
                className="w-full max-w-xs py-4 bg-red-900/90 hover:bg-red-800 text-white font-display text-lg tracking-[0.25em] border border-red-500/60 shadow-2xl transition-transform active:scale-95 cursor-pointer"
              >
                {t.pressStart}
              </button>
              {import.meta.env.VITE_STANDALONE_HTML !== 'true' && !isStandaloneHtml && (
                <a
                  data-gp-item="true"
                  href={HTML_DOWNLOAD_URL}
                  download="Maldicao-Estudantil-Offline.html"
                  className="min-h-[42px] w-full max-w-xs px-4 py-2 bg-emerald-950/75 hover:bg-emerald-900/85 text-emerald-100 font-semibold text-sm border border-emerald-500/60 shadow-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Descarregar jogo em HTML
                </a>
              )}
            </div>

            <div className="text-[10px] font-mono-tabular text-center text-zinc-500">
              {t.dualScreenSupported}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={menuContainerRef}
        className="relative w-full h-[100dvh] bg-[#060608] overflow-hidden flex flex-col justify-between pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
      >
        {/* Atmospheric Key Art Backdrop */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#160b0f] via-[#09090d] to-[#050507]">
          <img
            src={TITLE_BG}
            alt="Maldição Estudantil"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-55 animate-slow-drift"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/55 to-[#060608]/75" />
        </div>

        {/* Top Bar minimal */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-8 lg:px-10 pt-3 sm:pt-6">
          <div className="flex items-center gap-2.5">
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                setScreen('LANGUAGE_SELECT');
              }}
              className="min-h-[40px] px-2 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {LANGUAGES.find((l) => l.code === settings.language)?.nativeName}
            </button>
            <AutoScreenBadge language={settings.language} />
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {import.meta.env.VITE_STANDALONE_HTML !== 'true' && !isStandaloneHtml && (
              <>
                <PWAInstallButton language={settings.language} variant="compact" />
              </>
            )}
            <button
              data-gp-item="true"
              onClick={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
              aria-label={t.audioLabel}
            >
              {settings.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Center Hero Lockup tailored per Smartphone / Tablet / PC */}
        <div className="relative z-10 flex flex-col items-center text-center px-4 sm:px-6 my-auto">
          {!isLandscapePhone && (
            <svg
              width={layout === 'pc' ? 68 : layout === 'tablet' ? 56 : 48}
              height={layout === 'pc' ? 68 : layout === 'tablet' ? 56 : 48}
              viewBox="0 0 64 64"
              fill="none"
              className="mb-3 sm:mb-5 text-red-600"
              aria-hidden="true"
            >
              <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.55" />
              <path
                d="M32 14C24 14 21 23 21 31C21 37 26 42 32 45C38 42 43 37 43 31C43 23 40 14 32 14Z"
                stroke="#e11d48"
                strokeWidth="1.6"
                fill="#450a0a"
                fillOpacity="0.45"
              />
              <path d="M32 45V54M27 50H37" stroke="#e2e8f0" strokeWidth="1.4" strokeOpacity="0.7" />
            </svg>
          )}

          <h1
            className={`font-display tracking-wider text-[#f5f0ea] max-w-4xl ${
              layout === 'pc'
                ? 'text-6xl lg:text-7xl mb-4'
                : layout === 'tablet'
                  ? 'text-5xl mb-3'
                  : isLandscapePhone
                    ? 'text-2xl mb-2'
                    : 'text-3xl mb-3'
            }`}
          >
            {t.gameTitle}
          </h1>
          <p
            className={`text-zinc-300/90 max-w-xl leading-relaxed ${
              isLandscapePhone ? 'text-xs mb-4' : 'text-sm sm:text-base mb-8 sm:mb-10'
            }`}
          >
            {t.gameSubtitle}
          </p>

          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playStartBell();
              setScreen('MAIN_MENU');
            }}
            className={`${
              isLandscapePhone ? 'px-10 py-3 text-base' : 'px-12 sm:px-14 py-3.5 sm:py-4 text-base sm:text-lg'
            } bg-red-900/90 hover:bg-red-800 text-white font-display tracking-[0.25em] border border-red-500/60 shadow-2xl transition-transform active:scale-95 cursor-pointer whitespace-nowrap`}
          >
            {t.pressStart}
          </button>
          {import.meta.env.VITE_STANDALONE_HTML !== 'true' && !isStandaloneHtml && (
            <a
              href={HTML_DOWNLOAD_URL}
              download="Maldicao-Estudantil-Offline.html"
              className="mt-3 min-h-[44px] px-5 py-2.5 bg-emerald-950/75 hover:bg-emerald-900/85 text-emerald-100 font-semibold text-sm border border-emerald-500/60 shadow-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Descarregar jogo em HTML
            </a>
          )}
        </div>

        <div className="h-4 sm:h-6" />
      </div>
    );
  }

  // 3. MAIN MENU (Novo Jogo, DLC, Minijogos, Conquistas, Opções, Resetar, Sair)
  if (screen === 'MAIN_MENU') {
    const primarySave = getLatestSave(saveSlots);
    const occupiedCount = MANUAL_SAVE_SLOTS.filter((k) => Boolean(saveSlots[k])).length;

    const mainNav = (
      <nav className={`flex flex-col ${ds.active ? 'gap-2' : isLandscapePhone ? 'gap-2' : 'gap-2.5 sm:gap-3'}`}>
        {primarySave ? (
          <button
            data-gp-item="true"
            onClick={() => handleLoadSaveSlot(primarySave)}
            className="min-h-[48px] w-full px-5 sm:px-6 py-3 sm:py-3.5 bg-sky-900/75 hover:bg-sky-800/85 border border-sky-400/70 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-semibold text-white flex items-center gap-2">
                <Play className="w-4 h-4 text-sky-300 shrink-0" />
                <span>{t.menuContinue}</span>
              </div>
              <div className="text-[11px] text-sky-200/90 truncate mt-0.5">
                {primarySave.slotKey.startsWith('slot_')
                  ? `${t.saveSlotLabel} ${primarySave.slotKey.replace('slot_', '')} · `
                  : ''}
                {primarySave.extraChapter
                  ? et.chapters[primarySave.extraChapter].title
                  : primarySave.dlcChapter
                    ? dt.chapters[primarySave.dlcChapter].title
                    : primarySave.profile.name}{' '}
                · {t.rooms[primarySave.roomId] ?? primarySave.roomId} ·{' '}
                {t.difficulties[primarySave.difficulty].name} ·{' '}
                {formatTime(Math.floor(primarySave.elapsedSeconds))}
              </div>
            </div>
            <span className="text-sky-300 shrink-0">→</span>
          </button>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="min-h-[46px] w-full px-5 sm:px-6 py-2.5 sm:py-3 bg-[#100e14]/80 border border-[#2a232d] text-left opacity-60 cursor-not-allowed flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-semibold text-zinc-400 flex items-center gap-2">
                <Play className="w-4 h-4 text-zinc-500 shrink-0" />
                <span>{t.menuContinue}</span>
              </div>
              <div className="text-[11px] text-zinc-500 truncate mt-0.5">{t.noSavedGame}</div>
            </div>
          </button>
        )}

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setLoadModalOpen(true);
          }}
          className="min-h-[46px] w-full px-5 sm:px-6 py-3 sm:py-3.5 bg-[#121622] hover:bg-[#192033] border border-sky-700/55 text-left text-sm sm:text-base font-medium text-sky-100 transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap"
        >
          <span className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-sky-300 shrink-0" />
            <span>{t.menuLoadGame}</span>
          </span>
          <span className="text-xs font-mono-tabular text-sky-300/90">{occupiedCount} / 3</span>
        </button>

        {import.meta.env.VITE_STANDALONE_HTML !== 'true' && !isStandaloneHtml && (
          <a
            data-gp-item="true"
            href={HTML_DOWNLOAD_URL}
            download="Maldicao-Estudantil-Offline.html"
            className="min-h-[46px] w-full px-5 sm:px-6 py-3 bg-emerald-950/75 hover:bg-emerald-900/85 border border-emerald-500/60 text-left text-sm sm:text-base font-semibold text-emerald-100 transition-colors flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Descarregar jogo em HTML</span>
            </span>
            <span className="text-xs text-emerald-300">HTML</span>
          </a>
        )}

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setScreen('CHARACTER_SELECT');
          }}
          className="min-h-[46px] w-full px-5 sm:px-6 py-3 sm:py-4 bg-red-950/70 hover:bg-red-900/80 border border-red-700/60 text-left text-sm sm:text-base font-semibold text-white transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap"
        >
          <span>{t.menuNewGame}</span>
          <span className="text-red-300">→</span>
        </button>

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setRecentDlcVictory(null);
            setScreen('DLC_MENU');
          }}
          className={`min-h-[44px] w-full px-5 sm:px-6 py-3 sm:py-3.5 text-left text-sm font-medium transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap border ${
            isDlcUnlocked
              ? 'bg-[#1a1314] hover:bg-[#271b1c] border-amber-500/65 text-amber-100'
              : 'bg-[#121015] hover:bg-[#19151d] border-[#322833] text-zinc-300'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            {isDlcUnlocked ? (
              <Crown className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-zinc-400 shrink-0" />
            )}
            <span className="truncate">{dt.menuButton}</span>
          </span>
          <span className={`text-xs font-mono-tabular shrink-0 ${isDlcUnlocked ? 'text-amber-300' : 'text-zinc-500'}`}>
            {isDlcUnlocked ? dt.menuUnlockedTag : dt.menuLockedTag}
          </span>
        </button>

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setRecentExtraVictory(null);
            setScreen('EXTRA_MENU');
          }}
          className={`min-h-[44px] w-full px-5 sm:px-6 py-3 sm:py-3.5 text-left text-sm font-medium transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap border ${
            isDlcUnlocked
              ? 'bg-[#15111c] hover:bg-[#211a2b] border-purple-500/60 text-purple-100'
              : 'bg-[#121015] hover:bg-[#19151d] border-[#322833] text-zinc-300'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            {isDlcUnlocked ? (
              <BookOpen className="w-4 h-4 text-purple-300 shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-zinc-400 shrink-0" />
            )}
            <span className="truncate">{et.menuButton}</span>
          </span>
          <span className={`text-xs font-mono-tabular shrink-0 ${isDlcUnlocked ? 'text-purple-300' : 'text-zinc-500'}`}>
            {isDlcUnlocked ? et.menuUnlockedTag : et.menuLockedTag}
          </span>
        </button>

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setScreen('MINIGAMES_MENU');
          }}
          className="min-h-[44px] w-full px-5 sm:px-6 py-3 sm:py-3.5 bg-[#17121e] hover:bg-[#231b2e] border border-purple-800/50 text-left text-sm font-medium text-purple-100 transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap"
        >
          <span className="flex items-center gap-2">
            <Joystick className="w-4 h-4 text-purple-300" />
            {mt.menuMinigames}
          </span>
        </button>


        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setAchievementsInitialTab(achievementStats.is100 ? 'certificate' : 'all');
            setAchievementsModalOpen(true);
          }}
          className={`min-h-[44px] w-full px-5 sm:px-6 py-3 sm:py-3.5 text-left text-sm font-medium transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap border ${
            achievementStats.is100
              ? 'bg-amber-950/45 hover:bg-amber-950/70 border-amber-500/60 text-amber-100'
              : 'bg-[#141118] hover:bg-[#1e1924] border-amber-800/40 text-[#eae4dc]'
          }`}
        >
          <span className="flex items-center gap-2">
            {achievementStats.is100 ? (
              <Award className="w-4 h-4 text-amber-300" />
            ) : (
              <Trophy className="w-4 h-4 text-amber-300" />
            )}
            {at.menuButton}
          </span>
          <span className="text-xs font-mono-tabular text-amber-300">
            {achievementStats.percent}% · {achievementStats.totalUnlocked}/{achievementStats.totalCount}
          </span>
        </button>

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setReturnFromOptions('MAIN_MENU');
            setScreen('OPTIONS');
          }}
          className="min-h-[44px] w-full px-5 sm:px-6 py-3 sm:py-3.5 bg-[#121016] hover:bg-[#1c1821] border border-[#302831] text-left text-sm font-medium text-[#eae4dc] transition-colors cursor-pointer whitespace-nowrap"
        >
          {t.menuOptions}
        </button>

        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setResetModalOpen(true);
          }}
          className="min-h-[44px] w-full px-5 sm:px-6 py-3 sm:py-3.5 bg-[#121016] hover:bg-[#1c1821] border border-[#302831] text-left text-sm font-medium text-[#eae4dc] transition-colors cursor-pointer whitespace-nowrap"
        >
          {t.menuReset}
        </button>

        <button
          data-gp-item="true"
          onClick={handleExitGame}
          className="min-h-[44px] w-full px-5 sm:px-6 py-3 sm:py-3.5 bg-[#0e0c11] hover:bg-zinc-900 border border-[#262027] text-left text-sm font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
        >
          {t.menuExit}
        </button>

        {import.meta.env.VITE_STANDALONE_HTML !== 'true' && !isStandaloneHtml && (
          <PWAInstallButton language={settings.language} variant="full" />
        )}
      </nav>
    );

    if (isDualWindowSplit) {
      if (resetModalOpen) {
        return (
          <div className={`w-full h-[100dvh] bg-[#060608] flex ${splitContainerClass} overflow-hidden`}>
            <div style={topPaneStyle} className="shrink-0 overflow-y-auto flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#1a0c10] to-[#060608]">
              <RotateCcw className="w-8 h-8 text-red-400 mb-2 shrink-0" />
              <h2 className="font-display text-xl sm:text-2xl text-[#f5f0ea]">{t.resetConfirmTitle}</h2>
              <p className="text-xs sm:text-sm text-zinc-400 mt-2 max-w-md leading-relaxed">
                {t.resetConfirmDesc}
              </p>
            </div>
            <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
            <div
              ref={resetModalRef}
              style={bottomPaneStyle}
              className="shrink-0 overflow-y-auto p-5 bg-[#09080c] flex items-center justify-center"
            >
              <div className="w-full max-w-xs flex flex-col gap-3">
                <button
                  data-gp-item="true"
                  onClick={handleResetProgress}
                  className="min-h-[46px] w-full py-2.5 text-sm font-semibold bg-red-900 hover:bg-red-800 text-white border border-red-600 cursor-pointer"
                >
                  {t.confirm}
                </button>
                <button
                  data-gp-item="true"
                  onClick={() => setResetModalOpen(false)}
                  className="min-h-[46px] w-full py-2.5 text-sm text-zinc-300 hover:text-white border border-zinc-700 cursor-pointer"
                >
                  {t.cancel}
                </button>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div
          ref={menuContainerRef}
          className={`relative w-full h-[100dvh] bg-[#060608] flex ${splitContainerClass} overflow-hidden`}
        >
          <div style={topPaneStyle} className="relative shrink-0 overflow-y-auto flex flex-col justify-center items-center text-center p-3 sm:p-5">
            <img
              src={TITLE_BG}
              alt="Maldição Estudantil"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070609]/80 via-[#070609]/70 to-[#060608]" />
            <div className="relative z-10 space-y-2 max-w-md">
              <h1 className="font-display text-3xl sm:text-4xl text-[#f5f0ea] tracking-wide">
                {t.gameTitle}
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-300">
                <span>{t.endingsUnlocked}</span>
                <span>·</span>
                <span className="font-mono-tabular text-red-400">{progress.unlockedEndings.length} / 5</span>
                {progress.bestTimeSeconds !== null && (
                  <>
                    <span>·</span>
                    <span className="font-mono-tabular">{formatTime(progress.bestTimeSeconds)}</span>
                  </>
                )}
              </div>
              <div className="pt-1 flex justify-center">
                <AutoScreenBadge language={settings.language} />
              </div>
            </div>
          </div>

          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />

          <div
            style={bottomPaneStyle}
            className="shrink-0 overflow-y-auto overflow-x-hidden p-4 bg-[#09080c]"
          >
            <div className="max-w-md mx-auto space-y-3">
              {mainNav}
              {resetToast && (
                <div className="text-xs text-emerald-400 font-medium">{t.resetDone}</div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={menuContainerRef}
        className="relative w-full h-[100dvh] bg-[#060608] overflow-y-auto overflow-x-hidden"
      >
        <div className="fixed inset-0 bg-gradient-to-b from-[#060608]/80 via-[#060608]/70 to-[#060608]/90 z-0 pointer-events-none">
          <img
            src={TITLE_BG}
            alt="Maldição Estudantil"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070609]/85 via-[#070609]/70 to-[#070609]/92" />
        </div>

        <div className="relative z-10 min-h-full w-full flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:p-8">
          <div
            className={`w-full ${
              layout === 'pc' ? 'max-w-lg' : layout === 'tablet' ? 'max-w-lg' : 'max-w-sm'
            } ${isLandscapePhone ? 'space-y-4' : 'space-y-6 sm:space-y-8'}`}
          >
            <div>
              <h1
                className={`font-display text-[#f5f0ea] tracking-wide mb-1.5 ${
                  isLandscapePhone ? 'text-2xl' : 'text-3xl sm:text-4xl'
                }`}
              >
                {t.gameTitle}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span>{t.endingsUnlocked}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-red-400">
                  {progress.unlockedEndings.length} / 5
                </span>
                {progress.bestTimeSeconds !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{formatTime(progress.bestTimeSeconds)}</span>
                  </>
                )}
              </div>
              <div className="mt-2">
                <AutoScreenBadge language={settings.language} />
              </div>
            </div>

            {mainNav}

            {resetToast && (
              <div className="text-xs text-emerald-400 font-medium">{t.resetDone}</div>
            )}
          </div>
        </div>

        {/* Reset Confirmation Modal */}
        {resetModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 sm:p-4">
            <div
              ref={resetModalRef}
              className="w-full max-w-md bg-[#0e0c11] border border-[#3b2f38] p-5 sm:p-6 space-y-5 max-h-[92dvh] overflow-y-auto"
            >
              <div className="flex items-center gap-3 text-red-400">
                <RotateCcw className="w-5 h-5" />
                <h2 className="font-display text-lg text-[#f5f0ea]">{t.resetConfirmTitle}</h2>
              </div>
              <p className="text-sm text-zinc-400 leading-relaxed">{t.resetConfirmDesc}</p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  data-gp-item="true"
                  onClick={() => setResetModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 text-sm text-zinc-300 hover:text-white border border-zinc-700 cursor-pointer whitespace-nowrap"
                >
                  {t.cancel}
                </button>
                <button
                  data-gp-item="true"
                  onClick={handleResetProgress}
                  className="min-h-[44px] px-5 py-2 text-sm font-semibold bg-red-900 hover:bg-red-800 text-white border border-red-600 cursor-pointer whitespace-nowrap"
                >
                  {t.confirm}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3B. DLC MENU (Unlocked strictly by True Ending)
  if (screen === 'DLC_MENU') {
    const dlcSaves: Partial<Record<DlcChapterId, GameSaveSlot>> = {
      dlc_lake_street: getChapterLatestSave(saveSlots, 'dlc_lake_street'),
      dlc_red_curse: getChapterLatestSave(saveSlots, 'dlc_red_curse'),
      dlc_final_game: getChapterLatestSave(saveSlots, 'dlc_final_game'),
      dlc_white_labyrinth: getChapterLatestSave(saveSlots, 'dlc_white_labyrinth'),
    };
    const content = (
      <DlcMenuScreen
        language={settings.language}
        t={t}
        progress={progress}
        playerName={profile.name}
        dlcSaves={dlcSaves}
        containerRef={menuContainerRef}
        recentVictory={recentDlcVictory}
        onDismissVictory={() => setRecentDlcVictory(null)}
        onPlayDlc={handleStartDlc}
        onPlayLilyEscape={handleStartLilyEscape}
        onContinueDlc={handleContinueDlc}
        onBack={() => {
          setRecentDlcVictory(null);
          setScreen('MAIN_MENU');
        }}
      />
    );
    if (isDualWindowSplit) {
      return (
        <div className={`w-full h-[100dvh] bg-[#070709] flex ${splitContainerClass} overflow-hidden`}>
          <div style={topPaneStyle} className="relative shrink-0 overflow-hidden flex flex-col justify-center items-center text-center p-5 bg-gradient-to-b from-[#1a1114] to-[#070709]">
            <Crown className="w-9 h-9 text-amber-400 mb-2" />
            <h1 className="font-display text-2xl sm:text-3xl text-amber-100">{dt.menuButton}</h1>
            <p className="text-xs text-zinc-400 max-w-md mt-1">{t.dualScreenSupported}</p>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 overflow-y-auto [&>*]:!h-auto [&>*]:!min-h-full">
            {content}
          </div>
        </div>
      );
    }
    return content;
  }

  // 3C. HISTÓRIA EXTRA MENU
  if (screen === 'EXTRA_MENU') {
    const extraSaves: Partial<Record<ExtraChapterId, GameSaveSlot>> = {
      extra_yumo_request: getChapterLatestSave(saveSlots, 'extra_yumo_request'),
      extra_missing_1985: getChapterLatestSave(saveSlots, 'extra_missing_1985'),
      extra_year_1984: getChapterLatestSave(saveSlots, 'extra_year_1984'),
      extra_the_move: getChapterLatestSave(saveSlots, 'extra_the_move'),
    };
    const content = (
      <ExtraStoryMenuScreen
        language={settings.language}
        t={t}
        progress={progress}
        extraSaves={extraSaves}
        containerRef={menuContainerRef}
        recentVictory={recentExtraVictory}
        onDismissVictory={() => setRecentExtraVictory(null)}
        onPlayExtra={handleStartExtra}
        onContinueExtra={handleContinueExtra}
        onBack={() => {
          setRecentExtraVictory(null);
          setScreen('MAIN_MENU');
        }}
      />
    );
    if (isDualWindowSplit) {
      return (
        <div className={`w-full h-[100dvh] bg-[#070709] flex ${splitContainerClass} overflow-hidden`}>
          <div style={topPaneStyle} className="relative shrink-0 overflow-hidden flex flex-col justify-center items-center text-center p-5 bg-gradient-to-b from-[#151020] to-[#070709]">
            <BookOpen className="w-9 h-9 text-purple-300 mb-2" />
            <h1 className="font-display text-2xl sm:text-3xl text-purple-100">{et.menuButton}</h1>
            <p className="text-xs text-zinc-400 max-w-md mt-1">{t.dualScreenSupported}</p>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 overflow-y-auto [&>*]:!h-auto [&>*]:!min-h-full">
            {content}
          </div>
        </div>
      );
    }
    return content;
  }

  // 4. OPTIONS SCREEN (Properly centered across PC, Tablet & Smartphone)
  if (screen === 'OPTIONS') {
    const diffs: Difficulty[] = ['easy', 'medium', 'hard', 'nightmare'];
    const controls: { id: ControlMode; icon: React.ReactNode }[] = [
      { id: 'keyboard', icon: <Keyboard className="w-4 h-4 shrink-0" /> },
      { id: 'touch', icon: <Smartphone className="w-4 h-4 shrink-0" /> },
      { id: 'gamepad', icon: <Gamepad2 className="w-4 h-4 shrink-0" /> },
    ];

    const optionsBody = (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#070709] overflow-y-auto overflow-x-hidden"
      >
        <div className="min-h-full w-full flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] sm:p-8 lg:p-10">
          <div
            className={`w-full ${
              layout === 'pc' ? 'max-w-4xl' : layout === 'tablet' ? 'max-w-2xl' : 'max-w-lg'
            } space-y-5 sm:space-y-6`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#272128] pb-3.5">
              <h1 className="font-display text-xl sm:text-3xl text-[#f5f0ea] min-w-0 truncate">
                {t.optionsTitle}
              </h1>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setScreen(returnFromOptions);
                }}
                className="min-h-[44px] px-4 py-2 bg-[#141118] hover:bg-[#1f1b24] border border-[#322931] text-sm text-zinc-200 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                {t.back}
              </button>
            </div>

            {/* Difficulty Selection (locked while paused inside a DLC run) */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-semibold text-zinc-300 tracking-wide">
                {t.difficultyLabel}
              </h2>
              <div
                className={`grid gap-2.5 sm:gap-3 ${
                  layout === 'smartphone' && !isLandscapePhone ? 'grid-cols-1' : 'grid-cols-2'
                }`}
              >
                {diffs.map((d) => {
                  const active = settings.difficulty === d;
                  const info = t.difficulties[d];
                  const lockedInDlc = returnFromOptions === 'PAUSED' && activeDlc !== null;
                  return (
                    <button
                      key={d}
                      data-gp-item="true"
                      disabled={lockedInDlc}
                      onClick={() => {
                        if (lockedInDlc) return;
                        soundEngine.playUiClick();
                        setSettings((s) => ({ ...s, difficulty: d }));
                      }}
                      className={`min-w-0 p-3.5 sm:p-4 text-left border transition-colors ${
                        lockedInDlc ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'
                      } ${
                        active
                          ? d === 'nightmare'
                            ? 'bg-red-950/75 border-red-500 text-white'
                            : 'bg-[#1d1720] border-red-700/80 text-white'
                          : 'bg-[#100e13] border-[#28222a] text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-sm">{info.name}</span>
                        {active && <span className="text-xs text-red-400 shrink-0">●</span>}
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{info.desc}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Control Mode Selection */}
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-zinc-300 tracking-wide">
                  {t.controlModeLabel}
                </h2>
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    const nextAuto = settings.controlModeAuto === false;
                    setSettings((s) => ({
                      ...s,
                      controlModeAuto: nextAuto,
                      controlMode: nextAuto
                        ? gamepadConnected
                          ? 'gamepad'
                          : recommendedControlMode
                        : s.controlMode,
                    }));
                  }}
                  className={`min-h-[34px] px-2.5 py-1 text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    settings.controlModeAuto !== false
                      ? 'bg-emerald-950/75 border-emerald-500/70 text-emerald-200'
                      : 'bg-[#121016] border-[#2c252f] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Auto · {layout === 'pc' ? 'PC' : layout === 'tablet' ? 'Tablet' : 'Smartphone'}
                  {osLabel ? ` (${osLabel})` : ''}
                </button>
              </div>
              <div
                className={`grid gap-2.5 sm:gap-3 ${
                  layout === 'smartphone' ? 'grid-cols-1' : 'grid-cols-3'
                }`}
              >
                {controls.map((c) => {
                  const active = settings.controlMode === c.id;
                  const info = t.controlModes[c.id];
                  return (
                    <button
                      key={c.id}
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setSettings((s) => ({
                          ...s,
                          controlMode: c.id,
                          controlModeAuto: false,
                        }));
                      }}
                      className={`min-w-0 p-3.5 sm:p-4 text-left border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1d1720] border-red-700/80 text-white'
                          : 'bg-[#100e13] border-[#28222a] text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold text-sm mb-1.5 min-w-0">
                        {c.icon}
                        <span className="truncate">{info.name}</span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{info.desc}</p>
                    </button>
                  );
                })}
              </div>
              {settings.controlMode === 'gamepad' && (
                <div className="text-xs text-zinc-400 pt-1">
                  {gamepadConnected ? t.gamepadStatusConnected : t.gamepadStatusDisconnected}
                </div>
              )}
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2 bg-[#100e13] border border-[#28222a] px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-200">
                    {CONTROLS_UI_TEXT[settings.language].controlsTitle}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {CONTROLS_UI_TEXT[settings.language].controlsModalSub}
                  </div>
                </div>
                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setCapturingBind(null);
                    setControlsModalOpen(true);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 bg-[#1b1622] hover:bg-[#271f31] border border-purple-700/60 text-xs font-semibold text-purple-100 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Keyboard className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                  <span>{CONTROLS_UI_TEXT[settings.language].configureControlsBtn}</span>
                </button>
              </div>
            </section>

            {/* Dual-screen hardware detection and manual device profile */}
            <section className="space-y-2.5 bg-[#10131d] border border-sky-900/60 p-3.5 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-sky-100">
                    {({ 'pt-PT': 'Dispositivo de 2 ecrãs', 'pt-BR': 'Dispositivo de 2 telas', es: 'Dispositivo de 2 pantallas', fr: 'Appareil à 2 écrans', en: 'Dual-screen device', it: 'Dispositivo a doppio schermo', 'zh-CN': '双屏设备' } as Record<string, string>)[settings.language]}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    {nativeDisplayError || nativeDisplayInfo.startsWith('ERROR:')
                      ? `${({ 'pt-PT': 'Erro no segundo ecrã', 'pt-BR': 'Erro na segunda tela', es: 'Error en la segunda pantalla', fr: 'Erreur du second écran', en: 'Second-screen error', it: 'Errore del secondo schermo', 'zh-CN': '第二屏幕错误' } as Record<string, string>)[settings.language]}: ${nativeDisplayError || nativeDisplayInfo.slice(7)}`
                      : nativeDisplayInfo && !nativeDisplayInfo.startsWith('No second')
                        ? `${({ 'pt-PT': 'Ecrã Android detetado', 'pt-BR': 'Tela Android detectada', es: 'Pantalla Android detectada', fr: 'Écran Android détecté', en: 'Android display detected', it: 'Schermo Android rilevato', 'zh-CN': '已检测到 Android 屏幕' } as Record<string, string>)[settings.language]}: ${nativeDisplayInfo}`
                      : ds.detected && nativeDisplayInfo.startsWith('No second')
                        ? ({ 'pt-PT': 'O dispositivo foi reconhecido, mas o Android não expõe o segundo ecrã a esta aplicação.', 'pt-BR': 'O dispositivo foi reconhecido, mas o Android não expõe a segunda tela a este aplicativo.', es: 'Dispositivo reconocido, pero Android no expone la segunda pantalla a esta aplicación.', fr: 'Appareil reconnu, mais Android ne rend pas le second écran accessible à cette application.', en: 'Device recognized, but Android does not expose its second display to this app.', it: 'Dispositivo riconosciuto, ma Android non espone il secondo schermo a questa app.', 'zh-CN': '已识别设备，但 Android 未向此应用公开第二屏幕。' } as Record<string, string>)[settings.language]
                        : ds.detected
                          ? `${ds.handheldModel ?? DUAL_SCREEN_DEVICE_PRESETS[ds.deviceProfile as keyof typeof DUAL_SCREEN_DEVICE_PRESETS]?.name ?? 'Dual-screen'} · ${ds.screenCount} ${settings.language === 'en' ? 'screens detected' : settings.language === 'zh-CN' ? '个屏幕已检测' : 'ecrãs detetados'}`
                          : ({ 'pt-PT': 'Deteção automática ativa. Em dispositivos dobráveis, o browser pode ter de permitir a API de segmentos.', 'pt-BR': 'Detecção automática ativa. Em dobráveis, o navegador pode precisar permitir a API de segmentos.', es: 'Detección automática activa. En plegables, el navegador puede requerir la API de segmentos.', fr: 'Détection automatique active. Les appareils pliables peuvent nécessiter l’API de segments.', en: 'Automatic detection is on. Foldables may require the browser segment API.', it: 'Rilevamento automatico attivo. I pieghevoli possono richiedere l’API dei segmenti.', 'zh-CN': '自动检测已开启。折叠设备可能需要浏览器支持屏幕分段 API。' } as Record<string, string>)[settings.language]}
                  </p>
                </div>
                <select
                  data-gp-item="true"
                  aria-label="Dual-screen device profile"
                  value={settings.dualScreenDevice ?? 'auto'}
                  onChange={(e) => setSettings((s) => ({ ...s, dualScreenDevice: e.target.value as GameSettings['dualScreenDevice'] }))}
                  className="w-full sm:w-auto min-w-0 max-w-full bg-[#0b0e16] border border-sky-800/70 px-3 py-2.5 text-xs sm:text-sm text-zinc-200"
                >
                  <option value="auto">{({ 'pt-PT': 'Automático (deteção)', 'pt-BR': 'Automático (detecção)', es: 'Automático (detección)', fr: 'Automatique (détection)', en: 'Automatic detection', it: 'Automatico (rilevamento)', 'zh-CN': '自动检测' } as Record<string, string>)[settings.language]}</option>
                  {Object.values(DUAL_SCREEN_DEVICE_PRESETS).map((device) => (
                    <option key={device.id} value={device.id}>{device.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  data-gp-item="true"
                  onClick={() => { safeSetStorageItem(STORAGE_DUAL_SCREEN_MODE_KEY, 'auto'); setSettings((s) => ({ ...s, dualScreenMode: 'auto' })); }}
                  className={`min-h-[40px] px-3 py-2 border text-xs font-medium ${settings.dualScreenMode !== 'single' ? 'bg-sky-950/70 border-sky-500/70 text-sky-100' : 'bg-[#0c0d12] border-[#302831] text-zinc-400'}`}
                >
                  {({ 'pt-PT': 'Ativar automaticamente', 'pt-BR': 'Ativar automaticamente', es: 'Activar automáticamente', fr: 'Activer automatiquement', en: 'Enable automatically', it: 'Attiva automaticamente', 'zh-CN': '自动启用' } as Record<string, string>)[settings.language]}
                </button>
                <button
                  data-gp-item="true"
                  onClick={() => { safeSetStorageItem(STORAGE_DUAL_SCREEN_MODE_KEY, 'single'); setSettings((s) => ({ ...s, dualScreenMode: 'single' })); }}
                  className={`min-h-[40px] px-3 py-2 border text-xs font-medium ${settings.dualScreenMode === 'single' ? 'bg-zinc-800 border-zinc-500 text-white' : 'bg-[#0c0d12] border-[#302831] text-zinc-400'}`}
                >
                  {({ 'pt-PT': 'Usar um ecrã', 'pt-BR': 'Usar uma tela', es: 'Usar una pantalla', fr: 'Utiliser un écran', en: 'Use one screen', it: 'Usa un solo schermo', 'zh-CN': '使用单屏' } as Record<string, string>)[settings.language]}
                </button>
              </div>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  safeSetStorageItem(STORAGE_DUAL_SCREEN_MODE_KEY, 'auto');
                  setSettings((current) => ({ ...current, dualScreenMode: 'auto' }));
                  const nativeOpened = window.androidNativeApp?.openDualScreen?.() ?? false;
                  if (!nativeOpened) void tryLaunchPresentationDisplay();
                }}
                className="min-h-[42px] w-full sm:w-auto px-3.5 py-2 bg-indigo-950/60 hover:bg-indigo-900/70 border border-indigo-500/60 text-xs sm:text-sm font-semibold text-indigo-100 cursor-pointer"
              >
                {({ 'pt-PT': 'Abrir no segundo ecrã', 'pt-BR': 'Abrir na segunda tela', es: 'Abrir en la segunda pantalla', fr: 'Ouvrir sur le deuxième écran', en: 'Open on second screen', it: 'Apri sul secondo schermo', 'zh-CN': '在第二屏幕打开' } as Record<string, string>)[settings.language]}
              </button>
            </section>

            {/* Audio & Language */}
            <section
              className={`grid gap-4 sm:gap-6 pt-1 ${
                layout === 'smartphone' && !isLandscapePhone ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              <div className="space-y-2 min-w-0">
                <h2 className="text-sm font-semibold text-zinc-300">{t.audioLabel}</h2>
                <div className="space-y-2 bg-[#100e13] border border-[#28222a] p-3.5 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      data-gp-item="true"
                      onClick={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
                      className="min-h-[38px] px-3 py-1.5 bg-[#1b1720] border border-[#342c36] text-xs text-zinc-200 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {settings.muted ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
                      <span>{settings.muted ? t.muted : t.unmuted}</span>
                    </button>
                    <input
                      data-gp-item="true"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.volume}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, volume: Number(e.target.value), muted: false }))
                      }
                      className="w-full min-w-0 flex-1 accent-red-700 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2 min-w-0">
                <h2 className="text-sm font-semibold text-zinc-300">{t.languageLabel}</h2>
                <select
                  data-gp-item="true"
                  value={settings.language}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      language: e.target.value as GameSettings['language'],
                    }))
                  }
                  className="w-full min-w-0 bg-[#100e13] border border-[#28222a] px-3.5 py-3 text-sm text-zinc-200 focus:outline-none focus:border-red-700 cursor-pointer"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <section className="flex flex-wrap items-center justify-between gap-3 bg-[#10131d] border border-sky-900/60 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-sky-100">Arena.ai</h2>
                <p className="text-xs text-zinc-400 mt-1">{({ 'pt-PT': 'Abre o Arena.ai no navegador.', 'pt-BR': 'Abra o Arena.ai no navegador.', es: 'Abre Arena.ai en el navegador.', fr: 'Ouvrir Arena.ai dans le navigateur.', en: 'Open Arena.ai in your browser.', it: 'Apri Arena.ai nel browser.', 'zh-CN': '在浏览器中打开 Arena.ai。' } as Record<string, string>)[settings.language]}</p>
              </div>
              <button
                data-gp-item="true"
                onClick={() => { soundEngine.playUiClick(); openArenaAI(); }}
                className="min-h-[42px] px-4 py-2 bg-[#111b2b] hover:bg-[#17263c] border border-sky-700/70 text-sm font-semibold text-sky-100 flex items-center gap-2 cursor-pointer"
                aria-label={settings.language === 'zh-CN' ? '打开 Arena.ai' : settings.language === 'en' ? 'Open Arena.ai' : 'Abrir Arena.ai'}
              >
                <ExternalLink className="w-4 h-4 text-sky-300" />Arena.ai
              </button>
            </section>

            {import.meta.env.VITE_STANDALONE_HTML !== 'true' && !isStandaloneHtml && (
              <OfflineStatusCard
                language={settings.language}
              />
            )}
          </div>
        </div>
      </div>
    );
    if (isDualWindowSplit) {
      return (
        <div className={`w-full h-[100dvh] bg-[#070709] flex ${splitContainerClass} overflow-hidden`}>
          <div style={topPaneStyle} className="shrink-0 overflow-y-auto flex flex-col items-center justify-center p-3 sm:p-5 text-center bg-gradient-to-b from-[#13101c] to-[#070709]">
            <Layers className="w-7 h-7 sm:w-9 sm:h-9 text-indigo-400 mb-1.5 shrink-0" />
            <h1 className="font-display text-xl sm:text-3xl text-[#f5f0ea]">{t.optionsTitle}</h1>
            <p className="text-[11px] sm:text-xs text-zinc-400 mt-1 font-mono-tabular">
              {ds.handheldModel || 'Dual-Screen DS'} · {ds.topPanePx}+{ds.bottomPanePx}px · {t.difficulties[settings.difficulty].name}
            </p>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 overflow-y-auto [&>*]:!h-auto [&>*]:!min-h-full">
            {optionsBody}
          </div>
        </div>
      );
    }
    return optionsBody;
  }

  // 5. CHARACTER SELECT (Male / Female + Custom Name)
  if (screen === 'CHARACTER_SELECT') {
    const cardMaxW = layout === 'pc' ? 'max-w-2xl' : layout === 'tablet' ? 'max-w-xl' : 'max-w-lg';
    const charSelectBody = (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#070709] overflow-y-auto overflow-x-hidden"
      >
        <div className="min-h-full w-full flex items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-8">
          <div
            className={`w-full ${cardMaxW} bg-[#0e0c11] border border-[#2d252c] ${
              isLandscapePhone ? 'p-4 space-y-3.5' : 'p-4 sm:p-8 space-y-5 sm:space-y-6'
            }`}
          >
          <div className="flex items-center justify-between border-b border-[#261f26] pb-3.5">
            <div>
              <h1 className="font-display text-lg sm:text-2xl text-[#f5f0ea]">{t.charSelectTitle}</h1>
              <p className="text-xs text-zinc-400 mt-0.5">{t.charSelectSubtitle}</p>
            </div>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                setScreen('MAIN_MENU');
              }}
              className="min-h-[44px] px-3.5 py-2 bg-[#151219] border border-[#302831] text-xs text-zinc-300 hover:text-white cursor-pointer whitespace-nowrap"
            >
              {t.back}
            </button>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              {t.genderLabel}
            </label>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {(['male', 'female'] as Gender[]).map((g) => {
                const active = profile.gender === g;
                const defaultName = g === 'male' ? 'Renato' : 'Clara';
                return (
                  <button
                    key={g}
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setProfile((prev) => ({
                        gender: g,
                        name:
                          prev.name === 'Renato' || prev.name === 'Clara'
                            ? defaultName
                            : prev.name,
                      }));
                    }}
                    className={`p-2.5 sm:p-3 border text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-red-950/45 border-red-600'
                        : 'bg-[#131017] border-[#2a232b] hover:border-zinc-600'
                    }`}
                  >
                    <div
                      className={`aspect-square w-full ${
                        isLandscapePhone ? 'max-w-[92px]' : 'max-w-[140px] sm:max-w-[160px]'
                      } mx-auto mb-2 sm:mb-3 overflow-hidden bg-[#070709] border border-[#322931]`}
                    >
                      <img
                        src={g === 'male' ? MALE_PORTRAIT : FEMALE_PORTRAIT}
                        alt={g === 'male' ? t.male : t.female}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-[#f3eee8]">
                      {g === 'male' ? t.male : t.female}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="protagonist-name"
              className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider"
            >
              {t.nameLabel}
            </label>
            <input
              id="protagonist-name"
              data-gp-item="true"
              type="text"
              maxLength={18}
              value={profile.name}
              placeholder={t.namePlaceholder}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-4 py-2.5 sm:py-3 bg-[#131017] border border-[#342c35] text-sm text-white focus:outline-none focus:border-red-600"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="text-xs text-zinc-400">
              {t.difficultyLabel}:{' '}
              <span className="text-red-300 font-medium">
                {t.difficulties[settings.difficulty].name}
              </span>
            </div>
            <button
              data-gp-item="true"
              onClick={() => {
                const cleanName = profile.name.trim() || (profile.gender === 'male' ? 'Renato' : 'Clara');
                setProfile((p) => ({ ...p, name: cleanName }));
                handleStartNewRun();
              }}
              className="min-h-[44px] px-6 sm:px-7 py-2.5 sm:py-3 bg-red-900 hover:bg-red-800 text-white text-sm font-semibold border border-red-600/80 cursor-pointer transition-colors whitespace-nowrap"
            >
              {t.beginEscape}
            </button>
          </div>
          </div>
        </div>
      </div>
    );
    if (isDualWindowSplit) {
      return (
        <div className={`w-full h-[100dvh] bg-[#070709] flex ${splitContainerClass} overflow-hidden`}>
          <div style={topPaneStyle} className="shrink-0 overflow-hidden flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#170e14] to-[#070709]">
            <h1 className="font-display text-2xl sm:text-3xl text-[#f5f0ea]">{t.charSelectTitle}</h1>
            <p className="text-xs text-zinc-400 mt-1 max-w-md">{t.charSelectSubtitle}</p>
            <div className="mt-3 w-20 h-20 border border-[#322931] overflow-hidden bg-[#070709]">
              <img
                src={profile.gender === 'male' ? MALE_PORTRAIT : FEMALE_PORTRAIT}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 overflow-y-auto [&>*]:!h-auto [&>*]:!min-h-full">
            {charSelectBody}
          </div>
        </div>
      );
    }
    return charSelectBody;
  }

  // 5B. MINIGAMES HUB & ACTIVE MINIGAME PLAY
  if (screen === 'MINIGAMES_MENU') {
    const hub = (
      <MinigamesHub
        t={mt}
        records={progress.minigameRecords}
        containerRef={menuContainerRef}
        onSelectMinigame={(id: MinigameId) => {
          setActiveMinigame(id);
          setScreen('MINIGAME_PLAY');
        }}
        onBack={() => setScreen('MAIN_MENU')}
      />
    );
    if (isDualWindowSplit) {
      return (
        <div className={`w-full h-[100dvh] bg-[#070709] flex ${splitContainerClass} overflow-hidden`}>
          <div style={topPaneStyle} className="relative shrink-0 overflow-hidden flex flex-col justify-center items-center text-center p-5 bg-gradient-to-b from-[#171222] to-[#070709]">
            <Joystick className="w-9 h-9 text-purple-300 mb-2" />
            <h1 className="font-display text-2xl sm:text-3xl text-purple-100">{mt.menuMinigames}</h1>
            <p className="text-xs text-zinc-400 max-w-md mt-1">{t.dualScreenSupported}</p>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 overflow-y-auto [&>*]:!h-auto [&>*]:!min-h-full">
            {hub}
          </div>
        </div>
      );
    }
    return hub;
  }

  if (screen === 'LILY_DLC_GAME') {
    return (
      <SlenderLibraryGame
        t={mt}
        controlMode={settings.controlMode}
        pauseLabel={t.pauseTitle}
        resumeLabel={t.resume}
        lilyEscapeCopy={dt.lilyEscape}
        onBack={() => setScreen('DLC_MENU')}
        onRecordResult={() => {}}
      />
    );
  }

  if (screen === 'MINIGAME_PLAY') {
    const goBackToHub = () => setScreen('MINIGAMES_MENU');

    if (activeMinigame === 'kart3d') {
      return (
        <Kart3DGame
          t={mt}
          gender={profile.gender}
          controlMode={settings.controlMode}
          wonLevels={progress.minigameRecords?.kartLevelsWon ?? []}
          pauseLabel={t.pauseTitle}
          resumeLabel={t.resume}
          onBack={goBackToHub}
          onRecordWin={(levelIndex: number, timeSec: number) => {
            setProgress((prev) => {
              const rec = prev.minigameRecords ?? {};
              const levelsWon = rec.kartLevelsWon ?? [];
              const nextLevels = levelsWon.includes(levelIndex)
                ? levelsWon
                : [...levelsWon, levelIndex];
              const bestTime =
                rec.kartBestTimeSec === undefined
                  ? timeSec
                  : Math.min(rec.kartBestTimeSec, timeSec);
              return {
                ...prev,
                minigameRecords: {
                  ...rec,
                  kartLevelsWon: nextLevels,
                  kartBestTimeSec: bestTime,
                },
              };
            });
          }}
        />
      );
    }

    if (activeMinigame === 'candy_hunt') {
      return (
        <CandyHuntGame
          t={mt}
          gender={profile.gender}
          controlMode={settings.controlMode}
          pauseLabel={t.pauseTitle}
          resumeLabel={t.resume}
          onBack={goBackToHub}
          onRecordScore={(score: number) => {
            setProgress((prev) => {
              const rec = prev.minigameRecords ?? {};
              return {
                ...prev,
                minigameRecords: {
                  ...rec,
                  candyBestScore: Math.max(rec.candyBestScore ?? 0, score),
                },
              };
            });
          }}
        />
      );
    }

    if (activeMinigame === 'time_aparcer_1984') {
      return (
        <TimeAparcer1984Game
          language={settings.language}
          historyUnlocked={(progress.minigameRecords?.timeAparcerBestScore ?? 0) >= 100}
          onBack={goBackToHub}
          onRecordScore={(score: number) => {
            setProgress((prev) => {
              const rec = prev.minigameRecords ?? {};
              return {
                ...prev,
                minigameRecords: {
                  ...rec,
                  timeAparcerBestScore: Math.max(rec.timeAparcerBestScore ?? 0, score),
                },
              };
            });
          }}
        />
      );
    }

    if (activeMinigame === 'spooky_tetris') {
      return (
        <SpookyTetrisGame
          t={mt}
          controlMode={settings.controlMode}
          pauseLabel={t.pauseTitle}
          resumeLabel={t.resume}
          onBack={goBackToHub}
          onRecordScore={(score: number) => {
            setProgress((prev) => {
              const rec = prev.minigameRecords ?? {};
              return {
                ...prev,
                minigameRecords: {
                  ...rec,
                  tetrisBestScore: Math.max(rec.tetrisBestScore ?? 0, score),
                },
              };
            });
          }}
        />
      );
    }

    if (activeMinigame === 'endless_runner') {
      return (
        <EndlessRunnerGame
          t={mt}
          gender={profile.gender}
          controlMode={settings.controlMode}
          pauseLabel={t.pauseTitle}
          resumeLabel={t.resume}
          onBack={goBackToHub}
          onRecordDistance={(dist: number) => {
            setProgress((prev) => {
              const rec = prev.minigameRecords ?? {};
              return {
                ...prev,
                minigameRecords: {
                  ...rec,
                  runnerBestDistance: Math.max(rec.runnerBestDistance ?? 0, dist),
                },
              };
            });
          }}
        />
      );
    }

    if (activeMinigame === 'crishdoom') {
      return (
        <CrishdoomGame
          language={settings.language}
          controlMode={settings.controlMode}
          pauseLabel={t.pauseTitle}
          resumeLabel={t.resume}
          onBack={goBackToHub}
          onRecordScore={(score: number) => {
            setProgress((prev) => {
              const rec = prev.minigameRecords ?? {};
              return { ...prev, minigameRecords: { ...rec, crishdoomBestScore: Math.max(rec.crishdoomBestScore ?? 0, score) } };
            });
          }}
        />
      );
    }

    return (
      <AngryHauntGame
        t={mt}
        pauseLabel={t.pauseTitle}
        resumeLabel={t.resume}
        onBack={goBackToHub}
        onRecordScore={(score: number) => {
          setProgress((prev) => {
            const rec = prev.minigameRecords ?? {};
            return {
              ...prev,
              minigameRecords: {
                ...rec,
                angryBestScore: Math.max(rec.angryBestScore ?? 0, score),
              },
            };
          });
        }}
      />
    );
  }

  // 6. EXITED SCREEN (Sair option)
  if (screen === 'EXITED') {
    if (isDualWindowSplit) {
      return (
        <div
          ref={menuContainerRef}
          className={`w-full h-[100dvh] bg-[#050507] flex ${splitContainerClass} overflow-hidden`}
        >
          <div style={topPaneStyle} className="shrink-0 flex flex-col items-center justify-center text-center p-5 bg-gradient-to-b from-[#120e15] to-[#050507]">
            <h1 className="font-display text-xl sm:text-2xl text-[#f3eee8]">{t.exitedTitle}</h1>
            <p className="text-sm text-zinc-400 mt-2 max-w-md leading-relaxed">{t.exitedDesc}</p>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 flex items-center justify-center p-5 bg-[#09080c]">
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                setScreen('TITLE');
              }}
              className="min-h-[46px] px-7 py-2.5 bg-[#19151d] hover:bg-[#241e29] border border-[#3a303b] text-sm text-zinc-200 cursor-pointer whitespace-nowrap"
            >
              {t.reopenGame}
            </button>
          </div>
        </div>
      );
    }
    return (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#050507] flex items-center justify-center p-4 sm:p-6"
      >
        <div className="max-w-md w-full bg-[#0d0c10] border border-[#2a242b] p-6 sm:p-8 text-center space-y-5">
          <h1 className="font-display text-xl sm:text-2xl text-[#f3eee8]">{t.exitedTitle}</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">{t.exitedDesc}</p>
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              setScreen('TITLE');
            }}
            className="min-h-[44px] px-6 py-2.5 bg-[#19151d] hover:bg-[#241e29] border border-[#3a303b] text-sm text-zinc-200 cursor-pointer whitespace-nowrap"
          >
            {t.reopenGame}
          </button>
        </div>
      </div>
    );
  }

  // 7A. DLC ENDING SCREEN (DLC 1: Restored School | DLC 2: Re/Member Amnesia -> Read Red Diary | DLC 3: Saw / Jogo Final)
  if (screen === 'ENDING' && activeDlcEnding) {
    const dlcCopy = dt.chapters[activeDlcEnding.id];
    const isLakeStreet = activeDlcEnding.id === 'dlc_lake_street';
    const isRedCurse = activeDlcEnding.id === 'dlc_red_curse';
    const isFinalGame = activeDlcEnding.id === 'dlc_final_game';
    const isWhiteLabyrinth = activeDlcEnding.id === 'dlc_white_labyrinth';
    const epilogueText = dlcCopy.victoryEpilogue.replace('{name}', profile.name);
    const corridorCaption = dt.restoredCorridorCaption.replace('{name}', profile.name);
    const rcEnd = dt.redCurseEnding;
    const rcSummary = activeDlcEnding.rcSummary ?? {
      deaths: 0,
      diaryEntries: [],
      placedPartsCount: 6,
    };
    const fgEnd = dt.finalGameEnding;
    const fgSummary: FinalGameEndingSummary = activeDlcEnding.fgSummary ?? {
      mode: 'escaped_uncaught',
      savedCount: 11,
      secretsFound: 0,
      killerNameRevealed: false,
    };
    const fgArrested = fgSummary.mode === 'stayed_fought_arrested';
    const wlEnd = dt.whiteLabyrinthEnding;
    const wlSummary: WhiteDayEndingSummary = activeDlcEnding.wlSummary ?? {
      mode: 'dawn_together',
      talismansCount: 4,
      diaryPagesCount: 0,
      secretsFound: 0,
      giftDelivered: true,
    };
    const wlDawn = wlSummary.mode === 'dawn_together';

    const dlcEndingBody = isRedCurse ? (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#060406] overflow-y-auto overflow-x-hidden"
      >
        <div className="min-h-full w-full flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:p-6">
          <div
            className={`${
              layout === 'pc' ? 'max-w-2xl' : 'max-w-lg'
            } w-full bg-[#0e080c] border ${
              rcEndingDiaryRead ? 'border-red-500/65' : 'border-amber-400/55'
            } p-5 sm:p-8 space-y-4 sm:space-y-5`}
          >
            {!rcEndingDiaryRead ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-amber-300 tracking-wider uppercase">
                  <span className="flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                    {rcEnd.amnesiaBadge}
                  </span>
                  <span className="text-zinc-400">{formatTime(activeDlcEnding.time)}</span>
                </div>

                <div>
                  <h1 className="font-display text-xl sm:text-3xl text-[#f5ecec] mb-2">
                    {rcEnd.amnesiaTitle}
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {rcEnd.amnesiaText}
                  </p>
                </div>

                <div className="bg-[#160b0f] border border-red-800/60 p-4 flex items-start gap-3">
                  <div className="w-10 h-10 bg-red-950 border border-red-600/70 flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5 text-red-300" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs sm:text-sm font-semibold text-red-200">
                      {t.items.rc_diary.name}
                    </div>
                    <p className="text-[11px] sm:text-xs text-zinc-400 leading-relaxed">
                      {t.items.rc_diary.desc}
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playItemPickup();
                      setRcEndingDiaryRead(true);
                    }}
                    className="min-h-[46px] w-full sm:w-auto px-6 py-3 bg-red-800 hover:bg-red-700 text-white text-sm font-semibold border border-red-400/75 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>{rcEnd.readDiaryButton}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-red-300 tracking-wider uppercase">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    {dt.victoryBadge} · {formatTime(activeDlcEnding.time)}
                  </span>
                  <span className="text-amber-300">{dlcCopy.subtitle}</span>
                </div>

                <div>
                  <h1 className="font-display text-xl sm:text-3xl text-red-200 mb-1.5">
                    {rcEnd.rememberedTitle}
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {rcEnd.rememberedText}
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed mt-2 border-l-2 border-red-600/80 pl-3">
                    {epilogueText}
                  </p>
                </div>

                <div className="bg-[#120a0d] border border-red-900/60 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 border-b border-red-950/80 pb-2">
                    <span className="text-xs font-semibold text-red-200 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-red-400" />
                      {rcEnd.diarySummaryBadge.replace('{count}', String(rcSummary.deaths))}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-emerald-300">
                      {rcSummary.placedPartsCount}/6
                    </span>
                  </div>

                  {rcSummary.diaryEntries.length === 0 ? (
                    <p className="text-xs sm:text-sm text-amber-200/90 italic leading-relaxed py-2">
                      {rcEnd.diaryEmptyZeroDeaths}
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {rcSummary.diaryEntries.map((entry) => (
                        <div
                          key={`${entry.loop}-${entry.roomId}`}
                          className="p-2.5 bg-[#0b0608] border border-red-950/80 space-y-1 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-mono-tabular font-semibold text-red-300 flex items-center gap-1">
                              <Skull className="w-3.5 h-3.5 text-red-400 shrink-0" />
                              {rcEnd.loopLabel.replace('{loop}', String(entry.loop))}
                            </span>
                            <span className="text-[11px] font-mono-tabular text-zinc-400">
                              {t.rooms[entry.roomId] ?? entry.roomId} · {rcEnd.partsAtDeathLabel}: {entry.placedCount}/6
                            </span>
                          </div>
                          <div className="text-zinc-300">{entry.cause}</div>
                          <div className="text-[11px] text-amber-200/85">
                            {rcEnd.hintRemainingLabel}: {entry.hint}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1 border-t border-[#2a1d22]">
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setAchievementsInitialTab(achievementStats.is100 ? 'certificate' : 'all');
                      setAchievementsModalOpen(true);
                    }}
                    className="min-h-[44px] px-4 py-2.5 bg-[#17131d] hover:bg-[#231d2b] text-amber-200 text-xs sm:text-sm font-medium border border-amber-700/50 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Trophy className="w-4 h-4 text-amber-300" />
                    <span>{at.pauseButton}</span>
                  </button>
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setActiveDlcEnding(null);
                      setRcEndingDiaryRead(false);
                      setScreen('MAIN_MENU');
                    }}
                    className="min-h-[44px] px-4 py-2.5 bg-[#17131d] hover:bg-[#231d2b] text-zinc-200 text-xs sm:text-sm font-medium border border-[#322931] cursor-pointer whitespace-nowrap"
                  >
                    {t.returnToMenu}
                  </button>
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setActiveDlcEnding(null);
                      setRcEndingDiaryRead(false);
                      setScreen('DLC_MENU');
                    }}
                    className="min-h-[44px] px-6 py-2.5 bg-red-800 hover:bg-red-700 text-white text-sm font-semibold border border-red-400/80 cursor-pointer whitespace-nowrap"
                  >
                    {dt.backToDlcMenu}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    ) : isFinalGame ? (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#050807] overflow-y-auto overflow-x-hidden"
      >
        <div className="min-h-full w-full flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:p-6">
          <div
            className={`${
              layout === 'pc' ? 'max-w-2xl' : 'max-w-lg'
            } w-full bg-[#0b100e] border ${
              fgArrested ? 'border-emerald-500/65' : 'border-amber-500/55'
            } p-5 sm:p-8 space-y-4 sm:space-y-5`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular tracking-wider uppercase">
              <span className={`flex items-center gap-1.5 ${fgArrested ? 'text-emerald-300' : 'text-amber-300'}`}>
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {fgArrested ? fgEnd.arrestedBadge : fgEnd.escapedBadge} · {formatTime(activeDlcEnding.time)}
              </span>
              <span className="text-zinc-400">{dlcCopy.subtitle}</span>
            </div>

            <div>
              <h1 className={`font-display text-xl sm:text-3xl mb-1.5 ${fgArrested ? 'text-emerald-200' : 'text-amber-200'}`}>
                {fgArrested ? fgEnd.arrestedTitle : fgEnd.escapedTitle}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {(fgArrested ? fgEnd.arrestedText : fgEnd.escapedText).replace('{saved}', String(fgSummary.savedCount))}
              </p>
              <p className="text-xs text-zinc-400 leading-relaxed mt-2 border-l-2 border-emerald-600/70 pl-3">
                {epilogueText}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#090d0b] border border-[#1d2a24] p-3.5 text-xs">
              <div className="bg-[#0f1613] border border-emerald-900/60 p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-zinc-400">{fgEnd.savedCounterLabel}</div>
                <div className="font-mono-tabular text-base font-bold text-emerald-300 mt-0.5">
                  {fgSummary.savedCount}/11
                </div>
              </div>
              <div className="bg-[#0f1613] border border-emerald-900/60 p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-zinc-400">{fgEnd.secretsCounterLabel}</div>
                <div className="font-mono-tabular text-base font-bold text-amber-300 mt-0.5">
                  {fgSummary.secretsFound}/3
                </div>
              </div>
              <div className={`bg-[#0f1613] border p-2.5 ${fgArrested ? 'border-emerald-700/70' : 'border-red-800/70'}`}>
                <div className="text-[10px] uppercase tracking-wider text-zinc-400">S. Julião</div>
                <div className={`text-xs font-semibold mt-0.5 ${fgArrested ? 'text-emerald-300' : 'text-red-300'}`}>
                  {fgArrested ? fgEnd.killerStatusArrested : fgEnd.killerStatusEscaped}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1 border-t border-[#1e2923]">
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setAchievementsInitialTab(achievementStats.is100 ? 'certificate' : 'all');
                  setAchievementsModalOpen(true);
                }}
                className="min-h-[44px] px-4 py-2.5 bg-[#17131d] hover:bg-[#231d2b] text-amber-200 text-xs sm:text-sm font-medium border border-amber-700/50 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>{at.pauseButton}</span>
              </button>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveDlcEnding(null);
                  setScreen('MAIN_MENU');
                }}
                className="min-h-[44px] px-4 py-2.5 bg-[#17131d] hover:bg-[#231d2b] text-zinc-200 text-xs sm:text-sm font-medium border border-[#322931] cursor-pointer whitespace-nowrap"
              >
                {t.returnToMenu}
              </button>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveDlcEnding(null);
                  setScreen('DLC_MENU');
                }}
                className="min-h-[44px] px-6 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold border border-emerald-400/80 cursor-pointer whitespace-nowrap"
              >
                {dt.backToDlcMenu}
              </button>
            </div>
          </div>
        </div>
      </div>
    ) : isWhiteLabyrinth ? (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#04070d] overflow-y-auto overflow-x-hidden"
      >
        <div className="min-h-full w-full flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:p-6">
          <div
            className={`${
              layout === 'pc' ? 'max-w-2xl' : 'max-w-lg'
            } w-full bg-[#080f1c] border ${
              wlDawn ? 'border-sky-400/70' : 'border-indigo-400/65'
            } p-5 sm:p-8 space-y-4 sm:space-y-5`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular tracking-wider uppercase">
              <span className={`flex items-center gap-1.5 ${wlDawn ? 'text-sky-300' : 'text-indigo-300'}`}>
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {wlDawn ? wlEnd.dawnBadge : wlEnd.sealedBadge} · {formatTime(activeDlcEnding.time)}
              </span>
              <span className="text-slate-400">{dlcCopy.subtitle}</span>
            </div>

            <div>
              <h1 className={`font-display text-xl sm:text-3xl mb-1.5 ${wlDawn ? 'text-sky-100' : 'text-indigo-100'}`}>
                {wlDawn ? wlEnd.dawnTitle : wlEnd.sealedTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {wlDawn ? wlEnd.dawnText : wlEnd.sealedText}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed mt-2 border-l-2 border-sky-500/70 pl-3">
                {epilogueText}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#060b14] border border-sky-900/50 p-3.5 text-xs">
              <div className="bg-[#0b1322] border border-sky-800/60 p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">{wlEnd.talismansCounterLabel}</div>
                <div className="font-mono-tabular text-base font-bold text-sky-300 mt-0.5">
                  {wlSummary.talismansCount}/4
                </div>
              </div>
              <div className="bg-[#0b1322] border border-sky-800/60 p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">{wlEnd.diaryPagesCounterLabel}</div>
                <div className="font-mono-tabular text-base font-bold text-amber-200 mt-0.5">
                  {wlSummary.diaryPagesCount}/4
                </div>
              </div>
              <div className="bg-[#0b1322] border border-sky-800/60 p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">{wlEnd.secretsCounterLabel}</div>
                <div className="font-mono-tabular text-base font-bold text-emerald-300 mt-0.5">
                  {wlSummary.secretsFound}/3
                </div>
              </div>
              <div className={`bg-[#0b1322] border p-2.5 ${wlSummary.giftDelivered ? 'border-sky-500/70' : 'border-slate-700'}`}>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">{wlEnd.giftStatusLabel}</div>
                <div className={`text-xs font-semibold mt-0.5 ${wlSummary.giftDelivered ? 'text-sky-200' : 'text-slate-300'}`}>
                  {wlSummary.giftDelivered ? wlEnd.giftDeliveredYes : wlEnd.giftDeliveredNo}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1 border-t border-sky-950/80">
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setAchievementsInitialTab(achievementStats.is100 ? 'certificate' : 'all');
                  setAchievementsModalOpen(true);
                }}
                className="min-h-[44px] px-4 py-2.5 bg-[#121928] hover:bg-[#192338] text-amber-200 text-xs sm:text-sm font-medium border border-amber-700/50 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>{at.pauseButton}</span>
              </button>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveDlcEnding(null);
                  setScreen('MAIN_MENU');
                }}
                className="min-h-[44px] px-4 py-2.5 bg-[#121928] hover:bg-[#192338] text-zinc-200 text-xs sm:text-sm font-medium border border-slate-700 cursor-pointer whitespace-nowrap"
              >
                {t.returnToMenu}
              </button>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveDlcEnding(null);
                  setScreen('DLC_MENU');
                }}
                className="min-h-[44px] px-6 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold border border-sky-300/80 cursor-pointer whitespace-nowrap"
              >
                {dt.backToDlcMenu}
              </button>
            </div>
          </div>
        </div>
      </div>
    ) : (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#060608] overflow-y-auto overflow-x-hidden"
      >
        <div className="min-h-full w-full flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:p-6">
          <div
            className={`${
              layout === 'pc' ? 'max-w-2xl' : 'max-w-lg'
            } w-full bg-[#0e0c12] border border-sky-500/45 p-5 sm:p-8 space-y-4 sm:space-y-5`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-amber-400 tracking-wider uppercase">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {dt.victoryBadge} · {formatTime(activeDlcEnding.time)}
              </span>
              <span className="text-sky-300">{dlcCopy.subtitle}</span>
            </div>

            <div>
              <h1 className="font-display text-xl sm:text-3xl text-amber-200 mb-1">
                {dlcCopy.victoryTitle}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {epilogueText}
              </p>
            </div>

            {isLakeStreet && (
              <>
                <LakeStreetRestoredScene
                  playerName={profile.name}
                  gender={profile.gender}
                  caption={corridorCaption}
                />

                <div className="flex items-start gap-3 p-3.5 bg-sky-950/30 border border-sky-500/45">
                  <div className="w-9 h-9 bg-sky-900/60 border border-sky-400/60 flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4 text-sky-300" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs sm:text-sm font-semibold text-sky-200">
                      {t.items.ls_lucy_amulet.name}
                    </div>
                    <p className="text-[11px] sm:text-xs text-zinc-300 leading-relaxed">
                      {t.items.ls_lucy_amulet.desc}
                    </p>
                    <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-amber-300 pt-0.5">
                      {dt.amuletUnlockedLabel}
                    </div>
                  </div>
                </div>

                <div className="bg-[#120d14] border-l-2 border-red-500/80 px-4 py-3.5 space-y-1">
                  <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-red-400">
                    {t.narratorName}
                  </div>
                  <p className="text-xs sm:text-sm text-[#f3eee8] italic leading-relaxed">
                    “{dt.narratorContinuation}”
                  </p>
                </div>
              </>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1 border-t border-[#262029]">
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveDlcEnding(null);
                  setScreen('MAIN_MENU');
                }}
                className="min-h-[44px] px-4 py-2.5 bg-[#17131d] hover:bg-[#231d2b] text-zinc-200 text-xs sm:text-sm font-medium border border-[#322931] cursor-pointer whitespace-nowrap"
              >
                {t.returnToMenu}
              </button>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveDlcEnding(null);
                  setScreen('DLC_MENU');
                }}
                className="min-h-[44px] px-6 py-2.5 bg-amber-600 hover:bg-amber-500 text-black text-sm font-semibold border border-amber-300/80 cursor-pointer whitespace-nowrap"
              >
                {dt.backToDlcMenu}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
    if (isDualWindowSplit) {
      return (
        <div className={`w-full h-[100dvh] bg-[#060608] flex ${splitContainerClass} overflow-hidden`}>
          <div style={topPaneStyle} className="shrink-0 overflow-y-auto flex flex-col items-center justify-center p-3 sm:p-5 text-center bg-gradient-to-b from-[#1a1114] to-[#060608]">
            <Sparkles className={`w-7 h-7 ${isRedCurse ? 'text-red-400' : isFinalGame && fgArrested ? 'text-emerald-400' : isWhiteLabyrinth ? 'text-sky-300' : 'text-amber-300'} mb-1.5 shrink-0`} />
            <div className={`text-xs font-mono-tabular uppercase tracking-wider ${isRedCurse ? 'text-red-300' : isFinalGame && fgArrested ? 'text-emerald-300' : isWhiteLabyrinth ? 'text-sky-300' : 'text-amber-300'}`}>
              {isRedCurse && !rcEndingDiaryRead
                ? rcEnd.amnesiaBadge
                : isFinalGame
                  ? fgArrested
                    ? fgEnd.arrestedBadge
                    : fgEnd.escapedBadge
                  : isWhiteLabyrinth
                    ? wlDawn
                      ? wlEnd.dawnBadge
                      : wlEnd.sealedBadge
                    : dt.victoryBadge}
            </div>
            <h1 className={`font-display text-xl sm:text-3xl mt-1 ${isRedCurse ? 'text-red-200' : isFinalGame && fgArrested ? 'text-emerald-200' : isWhiteLabyrinth ? 'text-sky-100' : 'text-amber-200'}`}>
              {isRedCurse
                ? rcEndingDiaryRead
                  ? rcEnd.rememberedTitle
                  : rcEnd.amnesiaTitle
                : isFinalGame
                  ? fgArrested
                    ? fgEnd.arrestedTitle
                    : fgEnd.escapedTitle
                  : isWhiteLabyrinth
                    ? wlDawn
                      ? wlEnd.dawnTitle
                      : wlEnd.sealedTitle
                    : dlcCopy.victoryTitle}
            </h1>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 overflow-y-auto [&>*]:!h-auto [&>*]:!min-h-full">
            {dlcEndingBody}
          </div>
        </div>
      );
    }
    return dlcEndingBody;
  }

  // 7B. EXTRA STORY ENDING SCREEN (Yumo thanked & protagonist wakes up at home reflecting)
  if (screen === 'ENDING' && activeExtraEnding) {
    const extraCopy = et.chapters[activeExtraEnding.id];
    const extraEndingBody = (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#060608] overflow-y-auto overflow-x-hidden"
      >
        <div className="min-h-full w-full flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:p-6">
          <div
            className={`${
              layout === 'pc' ? 'max-w-2xl' : 'max-w-lg'
            } w-full bg-[#0e0c12] border border-purple-500/55 p-5 sm:p-8 space-y-4 sm:space-y-5`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-purple-300 tracking-wider uppercase">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {et.victoryBadge} · {formatTime(activeExtraEnding.time)}
              </span>
              <span className="text-emerald-300">
                {t.hudSecrets}: {activeExtraEnding.secrets}/
                {EXTRA_CHAPTERS.find((c) => c.id === activeExtraEnding.id)?.secretsTotal ?? 4}
              </span>
            </div>

            <div>
              <p className="text-xs text-purple-300/90 uppercase tracking-wider mb-1">
                {extraCopy.subtitle}
              </p>
              <h1 className="font-display text-xl sm:text-3xl text-[#f5f0ea] mb-2">
                {extraCopy.victoryTitle}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {extraCopy.victoryEpilogue}
              </p>
            </div>

            {activeExtraEnding.id === 'extra_the_move' && (
              <LakeStreetRoadTripScene
                playerName={profile.name}
                gender={profile.gender}
                caption={extraCopy.bellNote}
                citySignLabel={t.lakeStreetSignLabel}
              />
            )}

            <div className="bg-[#130f1a] border-l-2 border-purple-400/80 px-4 py-3.5 space-y-1.5">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-purple-300">
                {activeExtraEnding.id === 'extra_missing_1985'
                  ? t.sebastianName
                  : activeExtraEnding.id === 'extra_year_1984'
                    ? t.firstVictimName
                    : profile.name}{' '}
                · {extraCopy.victorySubtitle}
              </div>
              <p className="text-xs text-purple-200/80">
                {extraCopy.bellNote}
              </p>
              <p className="text-xs sm:text-sm text-[#f3eee8] italic leading-relaxed">
                “{extraCopy.homeReflection}”
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1 border-t border-[#262029]">
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveExtraEnding(null);
                  setScreen('MAIN_MENU');
                }}
                className="min-h-[44px] px-4 py-2.5 bg-[#17131d] hover:bg-[#231d2b] text-zinc-200 text-xs sm:text-sm font-medium border border-[#322931] cursor-pointer whitespace-nowrap"
              >
                {t.returnToMenu}
              </button>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveExtraEnding(null);
                  setScreen('EXTRA_MENU');
                }}
                className="min-h-[44px] px-6 py-2.5 bg-purple-700 hover:bg-purple-600 text-white text-sm font-semibold border border-purple-400/80 cursor-pointer whitespace-nowrap"
              >
                {et.backToExtraMenu}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
    if (isDualWindowSplit) {
      return (
        <div className={`w-full h-[100dvh] bg-[#060608] flex ${splitContainerClass} overflow-hidden`}>
          <div style={topPaneStyle} className="shrink-0 overflow-hidden flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#171123] to-[#060608]">
            <Sparkles className="w-8 h-8 text-purple-300 mb-2" />
            <div className="text-xs font-mono-tabular text-purple-300 uppercase tracking-wider">{et.victoryBadge}</div>
            <h1 className="font-display text-2xl sm:text-3xl text-[#f5f0ea] mt-1">{extraCopy.victoryTitle}</h1>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 overflow-y-auto [&>*]:!h-auto [&>*]:!min-h-full">
            {extraEndingBody}
          </div>
        </div>
      );
    }
    return extraEndingBody;
  }

  // 7. ENDING SCREEN (3 Main + 1 Secret Ending)
  if (screen === 'ENDING' && activeEnding) {
    const endData = t.endings[activeEnding.id];
    const isSecret = activeEnding.id === 'secret';

    const endingBody = (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#060608] overflow-y-auto overflow-x-hidden"
      >
        <div className="min-h-full w-full flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:p-6">
          <div
            className={`${
              layout === 'pc' ? 'max-w-2xl' : layout === 'tablet' ? 'max-w-xl' : 'max-w-lg'
            } w-full bg-[#0e0c11] border border-[#3a2f38] p-5 sm:p-8 space-y-5 sm:space-y-6`}
          >
          <div className="text-xs font-mono-tabular text-amber-400 tracking-wider uppercase">
            {t.endingUnlockedBadge} · {formatTime(activeEnding.time)}
          </div>
          <div>
            <h1
              className={`font-display text-xl sm:text-3xl mb-1 ${
                isSecret ? 'text-amber-300' : 'text-[#f5f0ea]'
              }`}
            >
              {endData.title}
            </h1>
            <p className="text-xs text-red-400">{endData.subtitle}</p>
          </div>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed border-y border-[#282128] py-4 sm:py-5">
            {endData.epilogue}
          </p>

          {achievementStats.is100 && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#17130f] border border-amber-500/65">
              <div className="space-y-0.5 min-w-0">
                <div className="font-display text-sm text-amber-300">{at.toast100Title}</div>
                <p className="text-xs text-zinc-300">{at.toast100Desc}</p>
              </div>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setAchievementsInitialTab('certificate');
                  setAchievementsModalOpen(true);
                }}
                className="min-h-[40px] px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black text-xs font-semibold border border-amber-300/70 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
              >
                <Award className="w-4 h-4" />
                {at.viewCertificate}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-zinc-400 font-mono-tabular">
              {t.endingsUnlocked}: {progress.unlockedEndings.length} / 5 · {achievementStats.percent}%
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setAchievementsInitialTab(achievementStats.is100 ? 'certificate' : 'all');
                  setAchievementsModalOpen(true);
                }}
                className="min-h-[44px] px-4 py-2.5 bg-[#17131d] hover:bg-[#231d2b] text-amber-200 text-xs sm:text-sm font-medium border border-amber-700/50 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                {at.pauseButton}
              </button>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setScreen('MAIN_MENU');
                }}
                className="min-h-[44px] px-6 py-2.5 bg-red-900 hover:bg-red-800 text-white text-sm font-semibold border border-red-600/80 cursor-pointer whitespace-nowrap"
              >
                {t.playAgain}
              </button>
            </div>
          </div>
          </div>
        </div>
      </div>
    );
    if (isDualWindowSplit) {
      return (
        <div className={`w-full h-[100dvh] bg-[#060608] flex ${splitContainerClass} overflow-hidden`}>
          <div style={topPaneStyle} className="shrink-0 overflow-hidden flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#1a1114] to-[#060608]">
            <div className="text-xs font-mono-tabular text-amber-400 uppercase tracking-wider">{t.endingUnlockedBadge}</div>
            <h1 className={`font-display text-2xl sm:text-3xl mt-1 ${isSecret ? 'text-amber-300' : 'text-[#f5f0ea]'}`}>
              {endData.title}
            </h1>
            <p className="text-xs text-red-400 mt-1">{endData.subtitle}</p>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 overflow-y-auto [&>*]:!h-auto [&>*]:!min-h-full">
            {endingBody}
          </div>
        </div>
      );
    }
    return endingBody;
  }

  // 8. GAME OVER SCREEN
  if (screen === 'GAME_OVER') {
    const relevantSave =
      getChapterLatestSave(saveSlots, activeExtra ?? activeDlc ?? 'main') ??
      getLatestSave(saveSlots);
    const actionButtons = (
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {relevantSave && (
          <button
            data-gp-item="true"
            onClick={() => handleLoadSaveSlot(relevantSave)}
            className="min-h-[44px] w-full px-6 py-2.5 bg-sky-800 hover:bg-sky-700 text-white text-sm font-semibold border border-sky-400/75 cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>{t.continueLastSave}</span>
          </button>
        )}
        <button
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            if (activeExtra) {
              setActiveExtra(null);
              setScreen('EXTRA_MENU');
            } else if (activeDlc) {
              setActiveDlc(null);
              setScreen('DLC_MENU');
            } else {
              setScreen('MAIN_MENU');
            }
          }}
          className="min-h-[44px] px-5 py-2.5 bg-[#17131a] hover:bg-[#221c27] border border-[#342c36] text-sm text-zinc-200 cursor-pointer whitespace-nowrap"
        >
          {t.returnToMenu}
        </button>
        <button
          data-gp-item="true"
          onClick={() => {
            if (activeExtra) {
              handleStartExtra(activeExtra, activeExtraDifficulty);
            } else if (activeDlc) {
              handleStartDlc(activeDlc, activeDlcDifficulty);
            } else {
              handleStartNewRun();
            }
          }}
          className="min-h-[44px] px-6 py-2.5 bg-red-900 hover:bg-red-800 text-white text-sm font-semibold border border-red-600 cursor-pointer whitespace-nowrap"
        >
          {t.tryAgain}
        </button>
      </div>
    );

    if (isDualWindowSplit) {
      return (
        <div
          ref={menuContainerRef}
          className={`w-full h-[100dvh] bg-[#050406] flex ${splitContainerClass} overflow-hidden`}
        >
          <div style={topPaneStyle} className="shrink-0 flex flex-col items-center justify-center text-center p-5 bg-gradient-to-b from-[#1d0609] to-[#050406]">
            <h1 className="font-display text-3xl sm:text-4xl text-red-500 mb-2">{t.gameOverTitle}</h1>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-md leading-relaxed">{t.gameOverDesc}</p>
          </div>
          <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
          <div style={bottomPaneStyle} className="shrink-0 overflow-y-auto p-5 flex items-center justify-center bg-[#09070a]">
            <div className="max-w-md w-full">{actionButtons}</div>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={menuContainerRef}
        className="w-full h-[100dvh] bg-[#050406] flex items-center justify-center p-4 sm:p-6"
      >
        <div className="max-w-md w-full bg-[#0d0a0d] border border-red-900/60 p-6 sm:p-8 text-center space-y-5">
          <h1 className="font-display text-2xl sm:text-3xl text-red-500">{t.gameOverTitle}</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">{t.gameOverDesc}</p>
          {actionButtons}
        </div>
      </div>
    );
  }

  // 9. ACTIVE PLAY + PAUSE MODAL (Pause includes Inventory for Touch and all modes)
  return (
    <div className="relative w-full h-[100dvh] overflow-hidden">
      <GameViewport
        key={runId}
        profile={profile}
        settings={settings}
        t={t}
        isPaused={screen === 'PAUSED'}
        inventoryOpen={inventoryOpen}
        dlcChapter={activeDlc}
        extraChapter={activeExtra}
        initialSave={activeLoadSave}
        smartphoneUnlocked={Boolean(progress.smartphoneUnlocked)}
        saveGetterRef={saveGetterRef}
        onSetInventoryOpen={setInventoryOpen}
        onPause={() => {
          setSaveToastSlot(null);
          setPauseSaveView(false);
          setScreen((s) => (s === 'PAUSED' ? 'PLAYING' : 'PAUSED'));
        }}
        onEnding={handleEnding}
        onDlcComplete={handleDlcComplete}
        onExtraComplete={handleExtraComplete}
        onGameOver={() => {
          setInventoryOpen(false);
          setPauseSaveView(false);
          setScreen('GAME_OVER');
        }}
        onReturnToStart={() => {
          soundEngine.stopAmbientDrone();
          setInventoryOpen(false);
          setPauseSaveView(false);
          setActiveDlc(null);
          setActiveExtra(null);
          setActiveLoadSave(null);
          setActiveEnding(null);
          setActiveDlcEnding(null);
          setActiveExtraEnding(null);
          setScreen('TITLE');
        }}
        onReturnToMenu={() => {
          soundEngine.stopAmbientDrone();
          setInventoryOpen(false);
          setPauseSaveView(false);
          setActiveDlc(null);
          setActiveExtra(null);
          setActiveLoadSave(null);
          setActiveEnding(null);
          setActiveDlcEnding(null);
          setActiveExtraEnding(null);
          setScreen('MAIN_MENU');
        }}
        onRecordProgress={handleRecordRunProgress}
      />

      {screen === 'PAUSED' &&
        (isDualWindowSplit ? (
          <div
            ref={pauseModalRef}
            className={`absolute inset-0 z-50 bg-black/95 flex ${splitContainerClass} overflow-hidden`}
          >
            {/* Top Screen: Pause Header / Save Overview / Feedback Toast */}
            <div
              style={topPaneStyle}
              className="shrink-0 overflow-y-auto flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-[#140e18] to-[#070709]"
            >
              <PauseOrSaveIcon saveMode={pauseSaveView} />
              <h2 className="font-display text-2xl sm:text-3xl text-[#f5f0ea] mt-2">
                {pauseSaveView ? t.saveSlotsTitle : t.pauseTitle}
              </h2>
              <p className="text-xs text-zinc-400 mt-1 max-w-md">
                {pauseSaveView
                  ? t.saveSlotsSubtitle
                  : activeExtra
                    ? et.chapters[activeExtra].title
                    : activeDlc
                      ? dt.chapters[activeDlc].title
                      : `${t.mainStoryLabel} · ${profile.name}`}
              </p>
              {saveToastSlot !== null && (
                <div className="mt-3 py-1.5 px-3 bg-emerald-950/80 border border-emerald-500/70 text-xs font-semibold text-emerald-300">
                  {t.progressSaved} ({t.saveSlotLabel} {saveToastSlot})
                </div>
              )}
            </div>

            <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />

            {/* Bottom Screen: Interactive Pause Actions / 3 Save Slots */}
            <div
              style={bottomPaneStyle}
              className="shrink-0 overflow-y-auto p-3.5 sm:p-5 bg-[#09080e]"
            >
              <div className="max-w-md mx-auto space-y-2.5">
                {pauseSaveView ? (
                  <>
                    <div className="flex justify-end pb-1">
                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          setPauseSaveView(false);
                        }}
                        className="min-h-[38px] px-3.5 py-1.5 bg-[#17131c] hover:bg-[#231d2b] border border-[#352c38] text-xs text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>{t.back}</span>
                      </button>
                    </div>
                    {MANUAL_SAVE_SLOTS.map((slotId, idx) => {
                      const slotNum = idx + 1;
                      const existing = saveSlots[slotId];
                      const chapterTitle = existing
                        ? existing.extraChapter
                          ? et.chapters[existing.extraChapter].title
                          : existing.dlcChapter
                            ? dt.chapters[existing.dlcChapter].title
                            : t.mainStoryLabel
                        : null;

                      return (
                        <button
                          key={slotId}
                          data-gp-item="true"
                          onClick={() => handleSaveToSlot(slotId)}
                          className={`w-full p-3 border text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                            existing
                              ? 'bg-[#151824] hover:bg-[#1b2133] border-sky-700/60'
                              : 'bg-[#121017] hover:bg-[#1a1622] border-[#332a36]'
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 text-xs font-semibold text-[#f5f0ea]">
                              <Save className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                              <span>
                                {t.saveSlotLabel} {slotNum}
                              </span>
                              {chapterTitle && (
                                <span className="text-[11px] font-normal text-sky-300 truncate">
                                  · {chapterTitle}
                                </span>
                              )}
                            </div>
                            {existing ? (
                              <div className="text-[11px] text-zinc-400 truncate">
                                {existing.profile.name} · {t.rooms[existing.roomId] ?? existing.roomId} ·{' '}
                                {t.difficulties[existing.difficulty].name} ·{' '}
                                {formatTime(Math.floor(existing.elapsedSeconds))}
                              </div>
                            ) : (
                              <div className="text-[11px] text-zinc-500 truncate">{t.emptySaveSlot}</div>
                            )}
                          </div>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-1 border shrink-0 whitespace-nowrap ${
                              existing
                                ? 'bg-sky-900/70 border-sky-500/60 text-sky-100'
                                : 'bg-emerald-900/60 border-emerald-500/60 text-emerald-100'
                            }`}
                          >
                            {existing ? t.overwriteSave : t.saveHere}
                          </span>
                        </button>
                      );
                    })}
                  </>
                ) : (
                  <>
                    <button
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setSaveToastSlot(null);
                        setScreen('PLAYING');
                      }}
                      className="min-h-[44px] w-full py-2.5 bg-red-900/90 hover:bg-red-800 text-white text-sm font-semibold border border-red-600/70 cursor-pointer"
                    >
                      {t.resume}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          setSaveToastSlot(null);
                          setPauseSaveView(true);
                        }}
                        className="min-h-[44px] py-2.5 px-3 bg-sky-900/80 hover:bg-sky-800 border border-sky-400/65 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-4 h-4 text-sky-200 shrink-0" />
                        <span className="truncate">{t.saveProgress}</span>
                      </button>

                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          setLoadModalOpen(true);
                        }}
                        className="min-h-[44px] py-2.5 px-3 bg-[#121622] hover:bg-[#192033] border border-sky-700/55 text-xs sm:text-sm font-medium text-sky-100 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FolderOpen className="w-4 h-4 text-sky-300 shrink-0" />
                        <span className="truncate">{t.menuLoadGame}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          setSaveToastSlot(null);
                          setScreen('PLAYING');
                          setInventoryOpen(true);
                        }}
                        className="min-h-[44px] py-2.5 px-3 bg-[#17131d] hover:bg-[#231d2b] border border-amber-700/50 text-xs sm:text-sm font-medium text-amber-100 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Backpack className="w-4 h-4 text-amber-300 shrink-0" />
                        <span className="truncate">{t.inventoryTitle}</span>
                      </button>

                      <button
                        data-gp-item="true"
                        onClick={() => {
                          soundEngine.playUiClick();
                          setAchievementsInitialTab(achievementStats.is100 ? 'certificate' : 'all');
                          setAchievementsModalOpen(true);
                        }}
                        className="min-h-[44px] py-2.5 px-3 bg-[#17131d] hover:bg-[#231d2b] border border-amber-600/45 text-xs sm:text-sm font-medium text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
                        <span className="truncate">{achievementStats.percent}%</span>
                      </button>
                    </div>

                    <button
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playUiClick();
                        setReturnFromOptions('PAUSED');
                        setScreen('OPTIONS');
                      }}
                      className="min-h-[42px] w-full py-2.5 bg-[#151219] hover:bg-[#1f1a24] border border-[#302831] text-sm text-zinc-200 cursor-pointer"
                    >
                      {t.menuOptions}
                    </button>

                    <button
                      data-gp-item="true"
                      onClick={() => {
                        soundEngine.playUiClick();
                        soundEngine.stopAmbientDrone();
                        setSaveToastSlot(null);
                        setPauseSaveView(false);
                        setInventoryOpen(false);
                        if (activeExtra) {
                          setActiveExtra(null);
                          setScreen('EXTRA_MENU');
                        } else if (activeDlc) {
                          setActiveDlc(null);
                          setScreen('DLC_MENU');
                        } else {
                          setScreen('MAIN_MENU');
                        }
                      }}
                      className="min-h-[42px] w-full py-2.5 bg-[#100e13] hover:bg-zinc-900 border border-[#262027] text-sm text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      {activeExtra ? et.backToExtraMenu : activeDlc ? dt.backToDlcMenu : t.returnToMenu}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
        <div className="absolute inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4">
          <div
            ref={pauseModalRef}
            className={`w-full ${
              pauseSaveView
                ? 'max-w-sm p-3.5 sm:p-4'
                : 'max-w-[260px] sm:max-w-[285px] p-3.5 sm:p-4'
            } bg-[#0e0c11] border border-[#362d35] space-y-2 text-center max-h-[84dvh] overflow-y-auto shadow-2xl`}
          >
            {pauseSaveView ? (
              <>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#29222b]">
                  <div className="text-left min-w-0">
                    <h2 className="font-display text-base sm:text-lg text-[#f5f0ea]">
                      {t.saveSlotsTitle}
                    </h2>
                    <p className="text-[11px] text-zinc-400 leading-snug">
                      {t.saveSlotsSubtitle}
                    </p>
                  </div>
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setPauseSaveView(false);
                    }}
                    className="min-h-[34px] px-2.5 py-1 bg-[#17131c] hover:bg-[#231d2b] border border-[#352c38] text-xs text-zinc-200 flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{t.back}</span>
                  </button>
                </div>

                {saveToastSlot !== null && (
                  <div className="py-1.5 px-2.5 bg-emerald-950/70 border border-emerald-500/70 text-xs font-semibold text-emerald-300">
                    {t.progressSaved} ({t.saveSlotLabel} {saveToastSlot})
                  </div>
                )}

                <div className="space-y-2 text-left pt-1">
                  {MANUAL_SAVE_SLOTS.map((slotId, idx) => {
                    const slotNum = idx + 1;
                    const existing = saveSlots[slotId];
                    const chapterTitle = existing
                      ? existing.extraChapter
                        ? et.chapters[existing.extraChapter].title
                        : existing.dlcChapter
                          ? dt.chapters[existing.dlcChapter].title
                          : t.mainStoryLabel
                      : null;

                    return (
                      <button
                        key={slotId}
                        data-gp-item="true"
                        onClick={() => handleSaveToSlot(slotId)}
                        className={`w-full p-2.5 border text-left transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${
                          existing
                            ? 'bg-[#151824] hover:bg-[#1b2133] border-sky-700/60'
                            : 'bg-[#121017] hover:bg-[#1a1622] border-[#332a36]'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f5f0ea]">
                            <Save className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                            <span>
                              {t.saveSlotLabel} {slotNum}
                            </span>
                            {chapterTitle && (
                              <span className="text-[11px] font-normal text-sky-300 truncate">
                                · {chapterTitle}
                              </span>
                            )}
                          </div>
                          {existing ? (
                            <div className="text-[10px] text-zinc-400 truncate">
                              {existing.profile.name} · {t.rooms[existing.roomId] ?? existing.roomId} ·{' '}
                              {formatTime(Math.floor(existing.elapsedSeconds))}
                            </div>
                          ) : (
                            <div className="text-[10px] text-zinc-500 truncate">
                              {t.emptySaveSlot}
                            </div>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 border shrink-0 whitespace-nowrap ${
                            existing
                              ? 'bg-sky-900/70 border-sky-500/60 text-sky-100'
                              : 'bg-emerald-900/60 border-emerald-500/60 text-emerald-100'
                          }`}
                        >
                          {existing ? t.overwriteSave : t.saveHere}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <h2 className="font-display text-lg sm:text-xl text-[#f5f0ea] mb-1.5 border-b border-[#272028] pb-1.5">
                  {t.pauseTitle}
                </h2>

                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setSaveToastSlot(null);
                    setScreen('PLAYING');
                  }}
                  className="min-h-[36px] w-full py-1.5 bg-red-900/90 hover:bg-red-800 text-white text-xs sm:text-sm font-semibold border border-red-600/70 cursor-pointer whitespace-nowrap"
                >
                  {t.resume}
                </button>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setSaveToastSlot(null);
                      setPauseSaveView(true);
                    }}
                    className="min-h-[36px] w-full py-1.5 px-2 bg-sky-900/80 hover:bg-sky-800 border border-sky-400/65 text-xs font-semibold text-white flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5 text-sky-200 shrink-0" />
                    <span className="truncate">{t.saveProgress}</span>
                  </button>

                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setLoadModalOpen(true);
                    }}
                    className="min-h-[36px] w-full py-1.5 px-2 bg-[#121622] hover:bg-[#192033] border border-sky-700/55 text-xs font-medium text-sky-100 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span className="truncate">{t.menuLoadGame}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setSaveToastSlot(null);
                      setScreen('PLAYING');
                      setInventoryOpen(true);
                    }}
                    className="min-h-[36px] w-full py-1.5 px-2 bg-[#17131d] hover:bg-[#231d2b] border border-amber-700/50 text-xs font-medium text-amber-100 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Backpack className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">{t.inventoryTitle}</span>
                  </button>

                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setAchievementsInitialTab(achievementStats.is100 ? 'certificate' : 'all');
                      setAchievementsModalOpen(true);
                    }}
                    className="min-h-[36px] w-full py-1.5 px-2 bg-[#17131d] hover:bg-[#231d2b] border border-amber-600/45 text-xs font-medium text-amber-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">{achievementStats.percent}%</span>
                  </button>
                </div>

                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setReturnFromOptions('PAUSED');
                    setScreen('OPTIONS');
                  }}
                  className="min-h-[36px] w-full py-1.5 bg-[#151219] hover:bg-[#1f1a24] border border-[#302831] text-xs sm:text-sm text-zinc-200 cursor-pointer whitespace-nowrap"
                >
                  {t.menuOptions}
                </button>

                <button
                  data-gp-item="true"
                  onClick={() => {
                    soundEngine.playUiClick();
                    soundEngine.stopAmbientDrone();
                    setSaveToastSlot(null);
                    setPauseSaveView(false);
                    setInventoryOpen(false);
                    if (activeExtra) {
                      setActiveExtra(null);
                      setScreen('EXTRA_MENU');
                    } else if (activeDlc) {
                      setActiveDlc(null);
                      setScreen('DLC_MENU');
                    } else {
                      setScreen('MAIN_MENU');
                    }
                  }}
                  className="min-h-[36px] w-full py-1.5 bg-[#100e13] hover:bg-zinc-900 border border-[#262027] text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer whitespace-nowrap"
                >
                  {activeExtra ? et.backToExtraMenu : activeDlc ? dt.backToDlcMenu : t.returnToMenu}
                </button>
              </>
            )}
          </div>
        </div>
        ))}
    </div>
  );
  };

  return (
    <DualScreenProvider
      mode={settings.dualScreenMode ?? 'auto'}
      deviceProfile={settings.dualScreenDevice ?? 'auto'}
      metrics={viewportMetrics}
    >
      {renderScreen()}

      {achievementsModalOpen && (
        <AchievementsModal
          language={settings.language}
          progress={progress}
          playerName={profile.name}
          initialTab={achievementsInitialTab}
          onClose={() => setAchievementsModalOpen(false)}
        />
      )}

      {loadModalOpen &&
        (isDualWindowSplit ? (
          <div
            ref={loadModalRef}
            className={`fixed inset-0 z-[55] bg-[#07070b]/95 flex ${splitContainerClass} overflow-hidden`}
          >
            {/* Top Screen: Load Title & Subtitle */}
            <div
              style={topPaneStyle}
              className="shrink-0 overflow-y-auto flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-[#101524] to-[#07070b]"
            >
              <FolderOpen className="w-8 h-8 text-sky-300 mb-2 shrink-0" />
              <h2 className="font-display text-2xl sm:text-3xl text-[#f5f0ea]">{t.loadGameTitle}</h2>
              <p className="text-xs text-zinc-400 mt-1 max-w-md">{t.loadGameSubtitle}</p>
            </div>
            <div style={hingeStyle} className={`shrink-0 bg-[#040406] ${hingeBorderClass} border-zinc-900`} />
            {/* Bottom Screen: Save Slots List */}
            <div
              style={bottomPaneStyle}
              className="shrink-0 overflow-y-auto p-3.5 sm:p-5 bg-[#09080e]"
            >
              <div className="max-w-lg mx-auto space-y-2.5">
                <div className="flex justify-end pb-1">
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setLoadModalOpen(false);
                    }}
                    className="min-h-[40px] px-3.5 py-1.5 bg-[#17131d] hover:bg-[#231d2b] border border-[#352c38] text-xs text-zinc-200 cursor-pointer"
                  >
                    {t.back}
                  </button>
                </div>
                {MANUAL_SAVE_SLOTS.map((slotId, idx) => {
                  const slotNum = idx + 1;
                  const saved = saveSlots[slotId];
                  const chapterTitle = saved
                    ? saved.extraChapter
                      ? et.chapters[saved.extraChapter].title
                      : saved.dlcChapter
                        ? dt.chapters[saved.dlcChapter].title
                        : t.mainStoryLabel
                    : null;
                  if (!saved) {
                    return (
                      <div
                        key={slotId}
                        className="p-3 bg-[#110f15] border border-[#28212d] flex items-center justify-between gap-3 opacity-75"
                      >
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-zinc-400">
                            {t.saveSlotLabel} {slotNum}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">{t.emptySaveSlot}</div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={slotId}
                      className="p-3 bg-[#141724] border border-sky-700/55 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs sm:text-sm font-semibold text-[#f5f0ea] truncate">
                          <span className="text-sky-300">{t.saveSlotLabel} {slotNum}</span> · {chapterTitle}
                        </div>
                        <div className="text-[11px] text-zinc-300 truncate">
                          {saved.profile.name} · {t.rooms[saved.roomId] ?? saved.roomId} ·{' '}
                          {formatTime(Math.floor(saved.elapsedSeconds))}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          data-gp-item="true"
                          onClick={() => handleLoadSaveSlot(saved)}
                          className="min-h-[38px] px-3 py-1.5 bg-sky-800 hover:bg-sky-700 border border-sky-400/75 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.loadSlotAction}</span>
                        </button>
                        <button
                          data-gp-item="true"
                          onClick={() => handleDeleteSaveSlot(slotId)}
                          aria-label={`${t.deleteSlotAction} ${t.saveSlotLabel} ${slotNum}`}
                          className="min-h-[38px] min-w-[38px] px-2 bg-[#1b141a] hover:bg-red-950 border border-red-800/55 text-xs text-red-300 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
        <div className="fixed inset-0 z-[55] bg-black/85 flex items-center justify-center p-2.5 sm:p-4">
          <div
            ref={loadModalRef}
            className="w-full max-w-lg bg-[#0e0c12] border border-[#342c3b] p-4 sm:p-6 space-y-3.5 sm:space-y-4 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#27212d] pb-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl text-[#f5f0ea] flex items-center gap-2">
                  <FolderOpen className="w-5 h-5 text-sky-300 shrink-0" />
                  <span>{t.loadGameTitle}</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-1">{t.loadGameSubtitle}</p>
              </div>
              <button
                data-gp-item="true"
                onClick={() => {
                  soundEngine.playUiClick();
                  setLoadModalOpen(false);
                }}
                className="min-h-[40px] px-3.5 py-1.5 bg-[#17131d] hover:bg-[#231d2b] border border-[#352c38] text-xs text-zinc-200 cursor-pointer whitespace-nowrap"
              >
                {t.back}
              </button>
            </div>

            <div className="space-y-3">
              {MANUAL_SAVE_SLOTS.map((slotId, idx) => {
                const slotNum = idx + 1;
                const saved = saveSlots[slotId];
                const chapterTitle = saved
                  ? saved.extraChapter
                    ? et.chapters[saved.extraChapter].title
                    : saved.dlcChapter
                      ? dt.chapters[saved.dlcChapter].title
                      : t.mainStoryLabel
                  : null;
                const savedDateText = saved?.savedAt
                  ? (() => {
                      try {
                        return new Date(saved.savedAt).toLocaleString();
                      } catch {
                        return '';
                      }
                    })()
                  : '';

                if (!saved) {
                  return (
                    <div
                      key={slotId}
                      className="p-4 bg-[#110f15] border border-[#28212d] flex items-center justify-between gap-3 opacity-75"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-zinc-400">
                          {t.saveSlotLabel} {slotNum}
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5">{t.emptySaveSlot}</div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={slotId}
                    className="p-3.5 sm:p-4 bg-[#141724] border border-sky-700/55 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#f5f0ea]">
                        <span className="text-sky-300">
                          {t.saveSlotLabel} {slotNum}
                        </span>
                        <span aria-hidden="true" className="text-zinc-600">
                          ·
                        </span>
                        <span className="truncate">{chapterTitle}</span>
                      </div>
                      <div className="text-xs text-zinc-300">
                        {saved.profile.name} · {t.rooms[saved.roomId] ?? saved.roomId} ·{' '}
                        {t.difficulties[saved.difficulty].name} ·{' '}
                        <span className="font-mono-tabular text-sky-200">
                          {formatTime(Math.floor(saved.elapsedSeconds))}
                        </span>
                      </div>
                      {savedDateText && (
                        <div className="text-[11px] text-zinc-500 font-mono-tabular">
                          {savedDateText}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        data-gp-item="true"
                        onClick={() => handleLoadSaveSlot(saved)}
                        className="min-h-[40px] px-4 py-2 bg-sky-800 hover:bg-sky-700 border border-sky-400/75 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.loadSlotAction}</span>
                      </button>
                      <button
                        data-gp-item="true"
                        onClick={() => handleDeleteSaveSlot(slotId)}
                        aria-label={`${t.deleteSlotAction} ${t.saveSlotLabel} ${slotNum}`}
                        className="min-h-[40px] min-w-[40px] px-2.5 py-2 bg-[#1b141a] hover:bg-red-950 border border-red-800/55 text-xs text-red-300 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        ))}

      {controlsModalOpen && (() => {
        const copy = CONTROLS_UI_TEXT[settings.language];
        const bindings = normalizeInputBindings(settings.inputBindings);
        return (
          <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3 sm:p-4">
            <div className="w-full max-w-md bg-[#0e0c13] border border-purple-800/70 shadow-2xl p-4 sm:p-5 space-y-3.5 max-h-[88dvh] flex flex-col">
              <div className="flex items-start justify-between gap-2 border-b border-[#282131] pb-2.5">
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg text-[#f5f0ea] flex items-center gap-2">
                    <Gamepad2 className="w-4 h-4 text-purple-300 shrink-0" />
                    <span className="truncate">{copy.controlsModalTitle}</span>
                  </h2>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{copy.controlsModalSub}</p>
                </div>
                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    setCapturingBind(null);
                    setControlsModalOpen(false);
                  }}
                  className="px-2.5 py-1.5 bg-[#191520] hover:bg-[#251f2f] border border-[#352d40] text-xs text-zinc-200 cursor-pointer shrink-0"
                >
                  {t.back}
                </button>
              </div>

              <div className="grid grid-cols-[1fr_92px_92px] gap-2 text-[10px] uppercase tracking-wider text-zinc-400 font-semibold px-1">
                <span>{t.controlModeLabel}</span>
                <span className="text-center">{copy.keyboardColumn}</span>
                <span className="text-center">{copy.gamepadColumn}</span>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
                {CONTROL_ACTION_ORDER.map((action) => {
                  const capKb =
                    capturingBind?.device === 'keyboard' && capturingBind.action === action;
                  const capGp =
                    capturingBind?.device === 'gamepad' && capturingBind.action === action;
                  return (
                    <div
                      key={action}
                      className="grid grid-cols-[1fr_92px_92px] gap-2 items-center bg-[#14111b] border border-[#272030] px-2.5 py-1.5"
                    >
                      <span className="text-xs text-zinc-200 truncate">
                        {copy.actions[action]}
                      </span>
                      <button
                        onClick={() => {
                          soundEngine.playUiClick();
                          setCapturingBind(
                            capKb ? null : { device: 'keyboard', action }
                          );
                        }}
                        className={`px-2 py-1.5 text-[11px] font-mono-tabular border cursor-pointer truncate ${
                          capKb
                            ? 'bg-amber-950/90 border-amber-400 text-amber-200 animate-pulse'
                            : 'bg-[#1a1624] hover:bg-[#241e33] border-[#393047] text-zinc-100'
                        }`}
                      >
                        {capKb ? copy.waitingKey : formatKeyCodeLabel(bindings.keyboard[action])}
                      </button>
                      <button
                        onClick={() => {
                          soundEngine.playUiClick();
                          setCapturingBind(
                            capGp ? null : { device: 'gamepad', action }
                          );
                        }}
                        className={`px-2 py-1.5 text-[11px] font-mono-tabular border cursor-pointer truncate ${
                          capGp
                            ? 'bg-sky-950/90 border-sky-400 text-sky-200 animate-pulse'
                            : 'bg-[#1a1624] hover:bg-[#241e33] border-[#393047] text-sky-200'
                        }`}
                      >
                        {capGp ? copy.waitingGamepad : formatGamepadButtonLabel(bindings.gamepad[action])}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#282131]">
                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    setCapturingBind(null);
                    setSettings((s) => ({
                      ...s,
                      inputBindings: DEFAULT_INPUT_BINDINGS,
                    }));
                  }}
                  className="px-3 py-1.5 bg-[#1b151a] hover:bg-[#2a1d24] border border-red-800/60 text-xs text-red-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{copy.resetDefaults}</span>
                </button>
                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    setCapturingBind(null);
                    setControlsModalOpen(false);
                  }}
                  className="px-4 py-1.5 bg-purple-800 hover:bg-purple-700 border border-purple-500/70 text-xs font-semibold text-white cursor-pointer"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {achievementToast && (
        <div className="fixed top-4 right-4 z-[60] max-w-xs sm:max-w-sm pointer-events-none bg-[#120f17]/95 border border-amber-500/75 px-4 py-3 shadow-2xl flex items-start gap-3">
          {achievementToast.is100 ? (
            <Award className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          ) : (
            <Trophy className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-amber-300">
              {achievementToast.is100 ? at.toast100Title : at.toastTitle}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-[#f5f0ea] leading-snug mt-0.5">
              {achievementToast.is100
                ? at.certTitle
                : achievementToast.id
                  ? at.items[achievementToast.id].title
                  : ''}
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator
        language={settings.language}
        inGameplay={screen === 'PLAYING' || screen === 'MINIGAME_PLAY'}
      />
    </DualScreenProvider>
  );
}

const PauseOrSaveIcon: React.FC<{ saveMode: boolean }> = ({ saveMode }) =>
  saveMode ? (
    <Save className="w-8 h-8 text-sky-300 shrink-0" />
  ) : (
    <Layers className="w-8 h-8 text-red-400 shrink-0" />
  );

class DeferredComponentErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Falha ao carregar um componente do jogo:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="w-full h-[100dvh] bg-[#070709] flex flex-col items-center justify-center gap-4 p-6 text-center text-zinc-200">
          <h1 className="font-display text-xl text-red-300">Não foi possível abrir esta parte do jogo</h1>
          <p className="max-w-lg text-sm text-zinc-400">O carregamento falhou. Volte ao menu e tente novamente; se o erro persistir, feche e reabra a aplicação.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-11 border border-red-700 bg-red-950 px-5 text-sm font-semibold text-white"
          >
            Recarregar jogo
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function deferComponent(loader: () => Promise<any>, exportName: string) {
  const LazyComponent = lazy(async () => {
    const module = await loader();
    const component = module[exportName];
    if (!component) {
      throw new Error(`O módulo carregado não exporta o componente esperado: ${exportName}`);
    }
    return { default: component as React.ComponentType<any> };
  });
  const DeferredComponent: React.FC<any> = (props) => (
    <DeferredComponentErrorBoundary>
      <Suspense
        fallback={
          <div
            className="w-full h-[100dvh] bg-[#070709] flex items-center justify-center"
            role="status"
            aria-label="A carregar"
          >
            <span className="w-8 h-8 rounded-full border-2 border-red-900 border-t-red-400 animate-spin" />
          </div>
        }
      >
        <LazyComponent {...props} />
      </Suspense>
    </DeferredComponentErrorBoundary>
  );
  DeferredComponent.displayName = `Deferred(${exportName})`;
  return DeferredComponent;
}

export default function App() {
  if (new URLSearchParams(window.location.search).get('screen') === 'bottom') {
    return <DualScreenCompanionView fallbackLanguage="pt-PT" />;
  }
  return <MainGameApp />;
}
