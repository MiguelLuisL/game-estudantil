import {
  DialogueLine,
  DualScreenDeviceProfile,
  Language,
  MinigameId,
  RoomId,
  ScreenState,
} from '../types/game';
import { safeGetStorageItem, safeSetStorageItem } from './safeStorage';

const CHANNEL_NAME = 'maldicao_dual_screen_v1';
const STORAGE_STATE_KEY = 'maldicao_ds_bridge_state_v1';
const STORAGE_CMD_KEY = 'maldicao_ds_bridge_cmd_v1';
const STORAGE_HEARTBEAT_KEY = 'maldicao_ds_companion_hb_v1';

export interface DualScreenDevicePreset {
  id: Exclude<DualScreenDeviceProfile, 'auto'>;
  name: string;
  specs: string;
  topRatio: number;
  hingePx: number;
  compact: boolean;
  preferredOrientation: 'vertical' | 'horizontal' | 'auto';
}

export const DUAL_SCREEN_DEVICE_PRESETS: Record<
  Exclude<DualScreenDeviceProfile, 'auto'>,
  DualScreenDevicePreset
> = {
  ayn_thor: {
    id: 'ayn_thor',
    name: 'AYN Thor / AYN Dual',
    specs: '6" 1920×1080 + 3.92" 1240×1080',
    topRatio: 0.55,
    hingePx: 8,
    compact: false,
    preferredOrientation: 'vertical',
  },
  retroid_duo: {
    id: 'retroid_duo',
    name: 'Retroid Pocket Duo',
    specs: 'Dual 1280×960 Clamshell',
    topRatio: 0.52,
    hingePx: 8,
    compact: true,
    preferredOrientation: 'vertical',
  },
  anbernic_rg_ds: {
    id: 'anbernic_rg_ds',
    name: 'Anbernic RG DS',
    specs: 'Dual 4" 640×480 (4:3)',
    topRatio: 0.50,
    hingePx: 6,
    compact: true,
    preferredOrientation: 'vertical',
  },
  anbernic_rg_dds: {
    id: 'anbernic_rg_dds',
    name: 'Anbernic RG DDS',
    specs: 'Dual 960×720 / 1200×720',
    topRatio: 0.52,
    hingePx: 6,
    compact: true,
    preferredOrientation: 'vertical',
  },
  surface_duo: {
    id: 'surface_duo',
    name: 'Surface Duo / Foldable',
    specs: 'Dual Hinged (Vertical / Book)',
    topRatio: 0.50,
    hingePx: 14,
    compact: false,
    preferredOrientation: 'auto',
  },
  custom_2screen: {
    id: 'custom_2screen',
    name: '2 Displays (Display 0 + 1)',
    specs: 'Presentation / Extended Screen',
    topRatio: 0.52,
    hingePx: 8,
    compact: false,
    preferredOrientation: 'vertical',
  },
};

export interface DualScreenCopy {
  externalDisplayBtn: string;
  externalDisplayActiveBadge: string;
  externalDisplayHint: string;
  companionConnectedTitle: string;
  companionWaitingTitle: string;
  companionWaitingDesc: string;
  companionTouchHint: string;
  topScreenLabel: string;
  bottomScreenLabel: string;
  minigamePausedTitle: string;
  modalTopBanner: string;
  deviceProfileTitle: string;
  deviceAutoLabel: string;
  display1ReadyLabel: string;
}

export const DUAL_SCREEN_COPY: Record<Language, DualScreenCopy> = {
  'pt-PT': {
    externalDisplayBtn: 'Ativar 2º Ecrã (Display 1)',
    externalDisplayActiveBadge: 'Display 1 ligado',
    externalDisplayHint:
      'Para consolas de 2 ecrãs separados (AYN Thor, RG DS, RG DDS, Retroid Duo), ativa o Display 1 para usar o ecrã inferior dedicado.',
    companionConnectedTitle: 'Ecrã Inferior (DS) Sincronizado',
    companionWaitingTitle: 'A aguardar o Ecrã Superior...',
    companionWaitingDesc: 'Mantém o jogo principal aberto no ecrã superior (Display 0) para sincronizar controlos, mapa e diálogos.',
    companionTouchHint: 'Ecrã Tátil Inferior Ativo',
    topScreenLabel: 'Ecrã Superior',
    bottomScreenLabel: 'Ecrã Inferior',
    minigamePausedTitle: 'Jogo em Pausa',
    modalTopBanner: 'Usa o ecrã inferior para interagir',
    deviceProfileTitle: 'Personalizar Consola 2 Ecrãs',
    deviceAutoLabel: 'Automático (Deteção Hardware)',
    display1ReadyLabel: '2º Ecrã físico detetado!',
  },
  'pt-BR': {
    externalDisplayBtn: 'Ativar 2ª Tela (Display 1)',
    externalDisplayActiveBadge: 'Display 1 conectado',
    externalDisplayHint:
      'Para aparelhos com 2 telas separadas (AYN Thor, RG DS, RG DDS, Retroid Duo), ative o Display 1 para usar a tela inferior.',
    companionConnectedTitle: 'Tela Inferior (DS) Sincronizada',
    companionWaitingTitle: 'Aguardando a Tela Superior...',
    companionWaitingDesc: 'Mantenha o jogo principal aberto na tela superior (Display 0) para sincronizar controles, mapa e diálogos.',
    companionTouchHint: 'Tela Tátil Inferior Ativa',
    topScreenLabel: 'Tela Superior',
    bottomScreenLabel: 'Tela Inferior',
    minigamePausedTitle: 'Jogo Pausado',
    modalTopBanner: 'Use a tela inferior para interagir',
    deviceProfileTitle: 'Personalizar Console 2 Telas',
    deviceAutoLabel: 'Automático (Detecção Hardware)',
    display1ReadyLabel: '2ª Tela física detectada!',
  },
  es: {
    externalDisplayBtn: 'Activar 2ª Pantalla (Display 1)',
    externalDisplayActiveBadge: 'Display 1 conectado',
    externalDisplayHint:
      'Para consolas con 2 pantallas separadas (AYN Thor, RG DS, RG DDS, Retroid Duo), activa Display 1 para usar la pantalla inferior.',
    companionConnectedTitle: 'Pantalla Inferior (DS) Sincronizada',
    companionWaitingTitle: 'Esperando a la Pantalla Superior...',
    companionWaitingDesc: 'Mantén el juego principal abierto en la pantalla superior (Display 0) para sincronizar controles, mapa y diálogos.',
    companionTouchHint: 'Pantalla Táctil Inferior Activa',
    topScreenLabel: 'Pantalla Superior',
    bottomScreenLabel: 'Pantalla Inferior',
    minigamePausedTitle: 'Juego en Pausa',
    modalTopBanner: 'Usa la pantalla inferior para interactuar',
    deviceProfileTitle: 'Personalizar Consola 2 Pantallas',
    deviceAutoLabel: 'Automático (Detección Hardware)',
    display1ReadyLabel: '¡2ª Pantalla física detectada!',
  },
  fr: {
    externalDisplayBtn: 'Activer 2e Écran (Display 1)',
    externalDisplayActiveBadge: 'Display 1 connecté',
    externalDisplayHint:
      'Pour les consoles à 2 écrans séparés (AYN Thor, RG DS, RG DDS, Retroid Duo), activez Display 1 pour l’écran inférieur.',
    companionConnectedTitle: 'Écran Inférieur (DS) Synchronisé',
    companionWaitingTitle: 'En attente de l’Écran Supérieur...',
    companionWaitingDesc: 'Gardez le jeu principal ouvert sur l’écran supérieur (Display 0) pour synchroniser contrôles, carte et dialogues.',
    companionTouchHint: 'Écran Tactile Inférieur Actif',
    topScreenLabel: 'Écran Supérieur',
    bottomScreenLabel: 'Écran Inférieur',
    minigamePausedTitle: 'Jeu en Pause',
    modalTopBanner: 'Utilisez l’écran inférieur pour interagir',
    deviceProfileTitle: 'Console 2 Écrans (Profil)',
    deviceAutoLabel: 'Automatique (Détection Matérielle)',
    display1ReadyLabel: '2e écran physique détecté !',
  },
  en: {
    externalDisplayBtn: 'Activate Bottom Screen (Display 1)',
    externalDisplayActiveBadge: 'Display 1 linked',
    externalDisplayHint:
      'For separate dual-screen handhelds (AYN Thor, RG DS, RG DDS, Retroid Duo), launch Display 1 for the dedicated bottom screen.',
    companionConnectedTitle: 'Bottom Screen (DS) Synced',
    companionWaitingTitle: 'Waiting for Top Screen...',
    companionWaitingDesc: 'Keep the main game open on the Top Display (Display 0) to sync controls, tactical map, and dialogue.',
    companionTouchHint: 'Bottom Touch Deck Active',
    topScreenLabel: 'Top Screen',
    bottomScreenLabel: 'Bottom Screen',
    minigamePausedTitle: 'Game Paused',
    modalTopBanner: 'Use the bottom screen to interact',
    deviceProfileTitle: 'Customize Dual-Screen Device',
    deviceAutoLabel: 'Auto (Hardware Detection)',
    display1ReadyLabel: '2nd physical display detected!',
  },
  it: {
    externalDisplayBtn: 'Attiva 2° Schermo (Display 1)',
    externalDisplayActiveBadge: 'Display 1 collegato',
    externalDisplayHint:
      'Per console a 2 schermi separati (AYN Thor, RG DS, RG DDS, Retroid Duo), attiva Display 1 per lo schermo inferiore.',
    companionConnectedTitle: 'Schermo Inferiore (DS) Sincronizzato',
    companionWaitingTitle: 'In attesa dello Schermo Superiore...',
    companionWaitingDesc: 'Tieni aperto il gioco principale sullo schermo superiore (Display 0) per sincronizzare comandi, mappa e dialoghi.',
    companionTouchHint: 'Schermo Touch Inferiore Attivo',
    topScreenLabel: 'Schermo Superiore',
    bottomScreenLabel: 'Schermo Inferiore',
    minigamePausedTitle: 'Gioco in Pausa',
    modalTopBanner: 'Usa lo schermo inferiore per interagire',
    deviceProfileTitle: 'Personalizza Console 2 Schermi',
    deviceAutoLabel: 'Automatico (Rilevamento Hardware)',
    display1ReadyLabel: '2° schermo fisico rilevato!',
  },
  'zh-CN': {
    externalDisplayBtn: '启用下屏幕 (Display 1)',
    externalDisplayActiveBadge: 'Display 1 已连接',
    externalDisplayHint:
      '对于独立双屏掌机 (AYN Thor, RG DS, RG DDS, Retroid Duo)，可在 Display 1 启动专属下屏幕。',
    companionConnectedTitle: '下屏幕 (DS) 已同步',
    companionWaitingTitle: '等待上屏幕信号...',
    companionWaitingDesc: '请在上屏幕 (Display 0) 保持主游戏开启，以同步控制按键、地图与对话。',
    companionTouchHint: '下屏幕触控面板已激活',
    topScreenLabel: '上屏幕',
    bottomScreenLabel: '下屏幕',
    minigamePausedTitle: '游戏已暂停',
    modalTopBanner: '请在下屏幕进行操作',
    deviceProfileTitle: '自定义双屏掌机配置',
    deviceAutoLabel: '自动 (硬件识别)',
    display1ReadyLabel: '已检测到第 2 块物理屏幕！',
  },
};

export interface BridgeStorySnapshot {
  roomId: RoomId;
  hp: number;
  sanity: number;
  sealsCount: number;
  secretsFound: number;
  elapsedSeconds: number;
  playerX: number;
  playerY: number;
  playerAngle: number;
  stalkerRoom: RoomId;
  stalkerX: number;
  stalkerY: number;
  stalkerDistance: number;
  isHiding: boolean;
  isIllusion: boolean;
  nearbyPrompt: string | null;
  hasSmartphone: boolean;
  hasInfinitePistol: boolean;
  pistolReady: boolean;
  stalkerStunTimer: number;
  hasRadar: boolean;
  invisible: boolean;
  bandageCount: number;
  pillCount: number;
  medkitCount: number;
  trapQteActive: boolean;
  trapQteProgress: number;
  trapQteTimeLeft: number;
  dialogue: DialogueLine | null;
  isPaused: boolean;
  playerName: string;
  playerGender: 'male' | 'female';
}

export interface BridgeMinigameSnapshot {
  id: MinigameId;
  paused: boolean;
  ended: boolean;
  title: string;
  stats: Array<{ label: string; value: string; tone?: 'amber' | 'cyan' | 'emerald' | 'rose' | 'purple' }>;
  kartLevelIdx?: number;
  angryStageIdx?: number;
  angryInFlight?: boolean;
  slenderDanger?: boolean;
  slenderFlashlightOn?: boolean;
  slenderBooks?: number;
  runnerStatus?: string;
}

export interface DualScreenStateSnapshot {
  ts: number;
  language: Language;
  screen: ScreenState;
  story?: BridgeStorySnapshot;
  minigame?: BridgeMinigameSnapshot;
}

export type DualScreenCommand =
  | { type: 'story_move'; dx: number; dy: number }
  | { type: 'story_sprint'; active: boolean }
  | { type: 'story_interact' }
  | { type: 'story_pistol' }
  | { type: 'story_smartphone' }
  | { type: 'story_inventory' }
  | { type: 'story_pause' }
  | { type: 'story_use_item'; itemId: 'bandage' | 'calming_pill' | 'medkit' }
  | { type: 'story_dialogue_advance' }
  | { type: 'story_dialogue_choice'; actionId: string }
  | { type: 'story_trap_tap' }
  | { type: 'minigame_action'; minigame: MinigameId; action: string; value?: number | boolean; dx?: number; dy?: number }
  | { type: 'app_set_screen'; screen: ScreenState }
  | { type: 'app_pause_resume' }
  | { type: 'app_toggle_mute' };

type StateListener = (state: DualScreenStateSnapshot) => void;
type CommandListener = (cmd: DualScreenCommand) => void;
type HeartbeatListener = (connected: boolean) => void;
type NativeDisplayErrorListener = (message: string) => void;

interface PresentationConnectionLike {
  state?: string;
  send: (data: string) => void;
  close?: () => void;
  terminate?: () => void;
  addEventListener?: (type: string, cb: (evt?: { data?: unknown }) => void) => void;
}

interface PresentationAvailabilityLike {
  value: boolean;
  addEventListener?: (type: string, cb: () => void) => void;
}

interface PresentationRequestLike {
  start: () => Promise<PresentationConnectionLike>;
  getAvailability?: () => Promise<PresentationAvailabilityLike>;
}

interface NavigatorPresentationLike {
  receiver?: {
    connectionList?: Promise<{
      connections?: PresentationConnectionLike[];
      addEventListener?: (type: string, cb: (evt: { connection?: PresentationConnectionLike }) => void) => void;
    }>;
  };
}

let bc: BroadcastChannel | null = null;
const stateListeners = new Set<StateListener>();
const commandListeners = new Set<CommandListener>();
const heartbeatListeners = new Set<HeartbeatListener>();
const presentationAvailListeners = new Set<(avail: boolean) => void>();
const nativeDisplayErrorListeners = new Set<NativeDisplayErrorListener>();

let companionConnectedFlag = false;
let presentationDisplayAvailable = false;
let presentationProbeStarted = false;
let lastCompanionHeartbeat = 0;
let initialized = false;
let lastBroadcastState: DualScreenStateSnapshot | null = null;
const activePresentationConns = new Set<PresentationConnectionLike>();
let bridgeMessageSequence = 0;
const handledBridgeMessageIds = new Set<string>();

function makeBridgeEnvelope(kind: 'state' | 'cmd' | 'hb' | 'hb_bye', data?: unknown) {
  return { _bridgeId: `${Date.now()}-${++bridgeMessageSequence}-${Math.random().toString(36).slice(2)}`, kind, ...(data === undefined ? {} : { data }) };
}

function attachPresentationConnection(conn: PresentationConnectionLike, isSenderSide: boolean): void {
  if (!conn || activePresentationConns.has(conn)) return;
  activePresentationConns.add(conn);

  const onMessage = (evt?: { data?: unknown }) => {
    const raw = evt?.data;
    if (typeof raw !== 'string') return;
    try {
      handleMessagePayload(JSON.parse(raw));
    } catch {}
  };

  const onConnect = () => {
    if (isSenderSide) {
      lastCompanionHeartbeat = Date.now();
      setCompanionConnected(true);
      if (lastBroadcastState) {
        try {
          conn.send(JSON.stringify({ kind: 'state', data: lastBroadcastState }));
        } catch {}
      }
    } else {
      try {
        conn.send(JSON.stringify({ kind: 'hb' }));
      } catch {}
    }
  };

  const onClose = () => {
    activePresentationConns.delete(conn);
    if (isSenderSide && activePresentationConns.size === 0) {
      lastCompanionHeartbeat = 0;
      setCompanionConnected(false);
    }
  };

  conn.addEventListener?.('message', onMessage);
  conn.addEventListener?.('connect', onConnect);
  conn.addEventListener?.('close', onClose);
  conn.addEventListener?.('terminate', onClose);

  if (conn.state === 'connected') {
    onConnect();
  }
}

function postOverPresentation(envelope: unknown): void {
  if (activePresentationConns.size === 0) return;
  const serialized = JSON.stringify(envelope);
  activePresentationConns.forEach((conn) => {
    try {
      if (!conn.state || conn.state === 'connected') {
        conn.send(serialized);
      }
    } catch {}
  });
}

function postOverNativeDisplay(envelope: unknown): void {
  try {
    const bridge = typeof window !== 'undefined' ? window.androidNativeApp : undefined;
    bridge?.postDualScreenMessage?.(JSON.stringify(envelope));
  } catch {}
}

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!bc) {
    try {
      bc = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return bc;
}

function setCompanionConnected(next: boolean): void {
  if (companionConnectedFlag === next) return;
  companionConnectedFlag = next;
  heartbeatListeners.forEach((cb) => {
    try {
      cb(next);
    } catch {}
  });
}

function setPresentationAvailable(next: boolean): void {
  if (presentationDisplayAvailable === next) return;
  presentationDisplayAvailable = next;
  presentationAvailListeners.forEach((cb) => {
    try {
      cb(next);
    } catch {}
  });
}

function handleMessagePayload(payload: unknown): void {
  if (!payload || typeof payload !== 'object') return;
  const msg = payload as { kind?: string; data?: unknown; _bridgeId?: string };
  if (msg._bridgeId) {
    if (handledBridgeMessageIds.has(msg._bridgeId)) return;
    handledBridgeMessageIds.add(msg._bridgeId);
    if (handledBridgeMessageIds.size > 512) handledBridgeMessageIds.clear();
  }
  if (msg.kind === 'state' && msg.data) {
    const snap = msg.data as DualScreenStateSnapshot;
    lastBroadcastState = snap;
    stateListeners.forEach((cb) => {
      try {
        cb(snap);
      } catch {}
    });
  } else if (msg.kind === 'cmd' && msg.data) {
    const cmd = msg.data as DualScreenCommand;
    commandListeners.forEach((cb) => {
      try {
        cb(cmd);
      } catch {}
    });
  } else if (msg.kind === 'hb') {
    lastCompanionHeartbeat = Date.now();
    setCompanionConnected(true);
  } else if (msg.kind === 'hb_bye') {
    lastCompanionHeartbeat = 0;
    setCompanionConnected(false);
  } else if (msg.kind === 'native_error' && typeof msg.data === 'string') {
    nativeDisplayErrorListeners.forEach((cb) => {
      try { cb(msg.data as string); } catch {}
    });
  }
}

export function initDualScreenBridge(): void {
  if (typeof window === 'undefined' || initialized) return;
  initialized = true;
  const nativeWindow = window as Window & {
    __maldicaoReceiveNativeDualScreenMessage?: (serialized: string) => void;
  };
  nativeWindow.__maldicaoReceiveNativeDualScreenMessage = (serialized) => {
    try {
      handleMessagePayload(JSON.parse(serialized));
    } catch {}
  };

  const ch = getChannel();
  if (ch) {
    ch.addEventListener('message', (e) => {
      handleMessagePayload(e.data);
    });
  }

  // Wire W3C Presentation API Receiver when opened via PresentationRequest on Display 1
  const navPres = (navigator as Navigator & { presentation?: NavigatorPresentationLike }).presentation;
  if (navPres?.receiver?.connectionList) {
    navPres.receiver.connectionList
      .then((list) => {
        list?.connections?.forEach((c) => attachPresentationConnection(c, false));
        list?.addEventListener?.('connectionavailable', (evt) => {
          if (evt?.connection) attachPresentationConnection(evt.connection, false);
        });
      })
      .catch(() => {});
  }

  window.addEventListener('storage', (e) => {
    if (!e.newValue) return;
    try {
      if (e.key === STORAGE_STATE_KEY) {
        const parsed = JSON.parse(e.newValue);
        handleMessagePayload(parsed?.kind === 'state' ? parsed : { kind: 'state', data: parsed });
      } else if (e.key === STORAGE_CMD_KEY) {
        const parsed = JSON.parse(e.newValue) as { cmd?: DualScreenCommand; envelope?: unknown };
        if (parsed?.envelope) handleMessagePayload(parsed.envelope);
        else if (parsed?.cmd) handleMessagePayload({ kind: 'cmd', data: parsed.cmd });
      } else if (e.key === STORAGE_HEARTBEAT_KEY) {
        const ts = Number(e.newValue);
        if (ts === 0) {
          lastCompanionHeartbeat = 0;
          setCompanionConnected(false);
        } else if (Number.isFinite(ts) && ts > 0) {
          lastCompanionHeartbeat = Date.now();
          setCompanionConnected(true);
        }
      }
    } catch {}
  });

  window.setInterval(() => {
    if (companionConnectedFlag && Date.now() - lastCompanionHeartbeat > 1600) {
      setCompanionConnected(false);
    }
  }, 500);
}

export async function probePresentationAvailability(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (presentationProbeStarted) return presentationDisplayAvailable;
  const winAny = window as Window & {
    PresentationRequest?: new (urls: string[]) => PresentationRequestLike;
  };
  if (typeof winAny.PresentationRequest !== 'function') return false;
  presentationProbeStarted = true;
  try {
    const req = new winAny.PresentationRequest([buildCompanionHref()]);
    if (typeof req.getAvailability !== 'function') return false;
    const avail = await req.getAvailability();
    setPresentationAvailable(Boolean(avail?.value));
    avail?.addEventListener?.('change', () => {
      setPresentationAvailable(Boolean(avail.value));
    });
    return Boolean(avail?.value);
  } catch {
    return false;
  }
}

export function isPresentationDisplayAvailable(): boolean {
  return presentationDisplayAvailable;
}

export function subscribePresentationAvailability(cb: (avail: boolean) => void): () => void {
  presentationAvailListeners.add(cb);
  cb(presentationDisplayAvailable);
  void probePresentationAvailability();
  return () => {
    presentationAvailListeners.delete(cb);
  };
}

export function subscribeNativeDisplayErrors(cb: NativeDisplayErrorListener): () => void {
  initDualScreenBridge();
  nativeDisplayErrorListeners.add(cb);
  return () => { nativeDisplayErrorListeners.delete(cb); };
}

export function isCompanionConnected(): boolean {
  return companionConnectedFlag;
}

export function subscribeCompanionConnection(cb: HeartbeatListener): () => void {
  initDualScreenBridge();
  heartbeatListeners.add(cb);
  cb(companionConnectedFlag);
  return () => {
    heartbeatListeners.delete(cb);
  };
}

export function publishDualScreenState(snapshot: DualScreenStateSnapshot): void {
  initDualScreenBridge();
  lastBroadcastState = snapshot;
  const envelope = makeBridgeEnvelope('state', snapshot);
  const ch = getChannel();
  if (ch) {
    try { ch.postMessage(envelope); } catch {}
  }
  postOverPresentation(envelope);
  postOverNativeDisplay(envelope);
  try { safeSetStorageItem(STORAGE_STATE_KEY, JSON.stringify(envelope)); } catch {}
}

export function readLastDualScreenState(): DualScreenStateSnapshot | null {
  if (lastBroadcastState) return lastBroadcastState;
  try {
    const raw = safeGetStorageItem(STORAGE_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { kind?: string; data?: DualScreenStateSnapshot } | DualScreenStateSnapshot;
      if ('kind' in parsed && parsed.kind === 'state' && parsed.data) return parsed.data;
      return parsed as DualScreenStateSnapshot;
    }
  } catch {}
  return null;
}

export function subscribeDualScreenState(cb: StateListener): () => void {
  initDualScreenBridge();
  stateListeners.add(cb);
  const initial = readLastDualScreenState();
  if (initial) cb(initial);
  return () => {
    stateListeners.delete(cb);
  };
}

export function sendDualScreenCommand(cmd: DualScreenCommand): void {
  initDualScreenBridge();
  const envelope = makeBridgeEnvelope('cmd', cmd);
  const ch = getChannel();
  if (ch) {
    try { ch.postMessage(envelope); } catch {}
  }
  postOverPresentation(envelope);
  postOverNativeDisplay(envelope);
  try {
    safeSetStorageItem(STORAGE_CMD_KEY, JSON.stringify({ nonce: envelope._bridgeId, envelope }));
  } catch {}
}

export function subscribeDualScreenCommands(cb: CommandListener): () => void {
  initDualScreenBridge();
  commandListeners.add(cb);
  return () => {
    commandListeners.delete(cb);
  };
}

export function sendCompanionHeartbeat(alive = true): void {
  initDualScreenBridge();
  const envelope = makeBridgeEnvelope(alive ? 'hb' : 'hb_bye');
  const ch = getChannel();
  if (ch) {
    try { ch.postMessage(envelope); } catch {}
  }
  postOverPresentation(envelope);
  postOverNativeDisplay(envelope);
  try { safeSetStorageItem(STORAGE_HEARTBEAT_KEY, alive ? String(Date.now()) : '0'); } catch {}
}

export function buildCompanionHref(): string {
  if (typeof window === 'undefined') return '?screen=bottom';
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('screen', 'bottom');
    return url.toString();
  } catch {
    return '?screen=bottom';
  }
}

export async function tryLaunchPresentationDisplay(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const winAny = window as Window & {
    PresentationRequest?: new (urls: string[]) => PresentationRequestLike;
  };
  if (typeof winAny.PresentationRequest !== 'function') return false;
  try {
    const req = new winAny.PresentationRequest([buildCompanionHref()]);
    const conn = await req.start();
    if (conn) {
      attachPresentationConnection(conn, true);
    }
    return true;
  } catch {
    return false;
  }
}
