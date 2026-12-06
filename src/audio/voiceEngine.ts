import { DialogueEmotion, Gender, Language, SpeakerType } from '../types/game';
import { isStandaloneOfflineApp } from '../utils/usePWA';

export type VoiceTierMode = 'neural' | 'speech' | 'synth' | 'idle';

export interface VoiceStateSnapshot {
  speaking: boolean;
  speaker: SpeakerType | null;
  mode: VoiceTierMode;
  neuralAvailable: boolean;
}

interface SpeakRequest {
  text: string;
  speaker: SpeakerType;
  emotion: DialogueEmotion;
  playerGender: Gender;
}

const LANG_BCP47_CANDIDATES: Record<Language, string[]> = {
  'pt-PT': ['pt-PT', 'pt_PT', 'pt'],
  'pt-BR': ['pt-BR', 'pt_BR', 'pt'],
  es: ['es-ES', 'es-MX', 'es-419', 'es'],
  fr: ['fr-FR', 'fr-CA', 'fr'],
  en: ['en-US', 'en-GB', 'en'],
  it: ['it-IT', 'it'],
  'zh-CN': ['zh-CN', 'zh-Hans', 'zh-TW', 'zh_CN', 'zh'],
};

const LANG_PROSODY: Record<Language, { rateMul: number; pitchMul: number; arcHz: number }> = {
  'pt-PT': { rateMul: 0.99, pitchMul: 0.98, arcHz: 0.11 },
  'pt-BR': { rateMul: 1.02, pitchMul: 1.03, arcHz: 0.14 },
  es: { rateMul: 1.03, pitchMul: 1.01, arcHz: 0.13 },
  fr: { rateMul: 0.97, pitchMul: 1.02, arcHz: 0.1 },
  en: { rateMul: 1.01, pitchMul: 1.0, arcHz: 0.11 },
  it: { rateMul: 1.03, pitchMul: 1.04, arcHz: 0.15 },
  'zh-CN': { rateMul: 0.96, pitchMul: 1.05, arcHz: 0.18 },
};

const FEMALE_SPEAKERS = new Set<SpeakerType>([
  'yumo',
  'lucy',
  'blonde_ghost',
  'red_girl',
  'mother',
  'wl_milita',
]);

const MALE_SPEAKERS = new Set<SpeakerType>([
  'stalker',
  'janitor',
  'guardian_ghost',
  'first_victim',
  'sebastian',
  'mateus_1984',
  'night_guard',
  'fg_teacher',
  'wl_spirit',
]);

const GHOST_OR_EERIE_SPEAKERS = new Set<SpeakerType>([
  'stalker',
  'janitor',
  'fg_puppet',
  'wl_spirit',
  'red_girl',
  'blonde_ghost',
  'lucy',
  'guardian_ghost',
  'first_victim',
]);

const FEMALE_VOICE_HINTS = [
  'female',
  'woman',
  'maria',
  'joana',
  'ines',
  'raquel',
  'francisca',
  'luciana',
  'thalita',
  'vitoria',
  'monica',
  'paulina',
  'elena',
  'helena',
  'amelie',
  'hortense',
  'denise',
  'samantha',
  'victoria',
  'jenny',
  'aria',
  'karen',
  'alice',
  'elsa',
  'isabella',
  'xiaoxiao',
  'xiaoyi',
  'tingting',
  'huihui',
  'yaoyao',
  'google',
];

const MALE_VOICE_HINTS = [
  'male',
  'man',
  'duarte',
  'diogo',
  'cristiano',
  'daniel',
  'antonio',
  'alvaro',
  'jorge',
  'pablo',
  'henri',
  'remy',
  'thomas',
  'alex',
  'david',
  'guy',
  'mark',
  'diego',
  'luca',
  'cosimo',
  'yunxi',
  'yunjian',
  'yunyang',
  'kangkang',
];

interface VoiceProfile {
  pitch: number;
  rate: number;
  f0Hz: number;
  formantScale: number;
}

function getBaseProfile(speaker: SpeakerType, playerGender: Gender): VoiceProfile {
  switch (speaker) {
    case 'narrator':
      return { pitch: 0.90, rate: 0.96, f0Hz: 118, formantScale: 0.94 };
    case 'player':
      return playerGender === 'female'
        ? { pitch: 1.14, rate: 1.02, f0Hz: 215, formantScale: 1.16 }
        : { pitch: 0.96, rate: 1.01, f0Hz: 136, formantScale: 0.98 };
    case 'yumo':
      return { pitch: 1.18, rate: 1.03, f0Hz: 232, formantScale: 1.18 };
    case 'lucy':
      return { pitch: 1.24, rate: 0.91, f0Hz: 245, formantScale: 1.22 };
    case 'blonde_ghost':
      return { pitch: 1.28, rate: 0.88, f0Hz: 260, formantScale: 1.24 };
    case 'red_girl':
      return { pitch: 1.32, rate: 0.89, f0Hz: 274, formantScale: 1.26 };
    case 'stalker':
      return { pitch: 0.65, rate: 0.85, f0Hz: 82, formantScale: 0.80 };
    case 'janitor':
      return { pitch: 0.70, rate: 0.87, f0Hz: 90, formantScale: 0.84 };
    case 'fg_puppet':
      return { pitch: 1.42, rate: 0.93, f0Hz: 285, formantScale: 1.32 };
    case 'fg_teacher':
      return { pitch: 0.89, rate: 0.98, f0Hz: 122, formantScale: 0.95 };
    case 'wl_milita':
      return { pitch: 1.16, rate: 1.01, f0Hz: 224, formantScale: 1.16 };
    case 'wl_spirit':
      return { pitch: 0.74, rate: 0.85, f0Hz: 96, formantScale: 0.84 };
    case 'mother':
      return { pitch: 1.08, rate: 0.96, f0Hz: 198, formantScale: 1.12 };
    case 'night_guard':
      return { pitch: 0.82, rate: 0.92, f0Hz: 108, formantScale: 0.90 };
    case 'guardian_ghost':
      return { pitch: 0.72, rate: 0.88, f0Hz: 96, formantScale: 0.85 };
    case 'sebastian':
    case 'mateus_1984':
    case 'first_victim':
      return { pitch: 1.02, rate: 1.00, f0Hz: 148, formantScale: 1.02 };
    default:
      return { pitch: 1.0, rate: 1.0, f0Hz: 145, formantScale: 1.0 };
  }
}

function applyEmotionOffset(base: VoiceProfile, emotion: DialogueEmotion): VoiceProfile {
  let { pitch, rate, f0Hz, formantScale } = base;
  switch (emotion) {
    case 'panicked':
      rate += 0.14;
      pitch += 0.08;
      f0Hz *= 1.14;
      break;
    case 'scared':
      rate += 0.06;
      pitch += 0.05;
      f0Hz *= 1.08;
      break;
    case 'hurt':
      rate -= 0.09;
      pitch -= 0.06;
      f0Hz *= 0.92;
      break;
    case 'menacing':
      rate -= 0.08;
      pitch -= 0.10;
      f0Hz *= 0.86;
      break;
    case 'determined':
      rate += 0.04;
      pitch -= 0.02;
      f0Hz *= 1.03;
      break;
    case 'relieved':
      rate -= 0.02;
      pitch += 0.03;
      f0Hz *= 1.02;
      break;
    default:
      break;
  }
  return {
    pitch: Math.max(0.5, Math.min(1.85, pitch)),
    rate: Math.max(0.65, Math.min(1.45, rate)),
    f0Hz: Math.max(68, Math.min(340, f0Hz)),
    formantScale,
  };
}

function splitSpeechChunks(text: string, maxChunkLen = 175): string[] {
  if (text.length <= maxChunkLen) return [text];
  const sentences = text.match(/[^.!?…;。！？；]+[.!?…;。！？；]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = '';
  for (const rawPart of sentences) {
    const part = rawPart.trim();
    if (!part) continue;
    if ((current + ' ' + part).trim().length <= maxChunkLen) {
      current = (current + ' ' + part).trim();
    } else {
      if (current) chunks.push(current);
      if (part.length <= maxChunkLen) {
        current = part;
      } else if (/[\u4e00-\u9fff]/.test(part) && !/\s/.test(part)) {
        for (let i = 0; i < part.length; i += maxChunkLen) {
          chunks.push(part.slice(i, i + maxChunkLen));
        }
        current = '';
      } else {
        const words = part.split(/\s+/);
        let sub = '';
        for (const w of words) {
          if ((sub + ' ' + w).trim().length > maxChunkLen && sub) {
            chunks.push(sub.trim());
            sub = w;
          } else {
            sub = (sub + ' ' + w).trim();
          }
        }
        current = sub;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

// Vowel formant frequencies (F1, F2, F3) in Hz for procedural vocal synthesis
const VOWEL_FORMANTS: Record<string, [number, number, number]> = {
  a: [730, 1180, 2520],
  e: [480, 1920, 2600],
  i: [310, 2320, 2960],
  o: [490, 880, 2420],
  u: [330, 740, 2280],
};

const VOWEL_KEYS = ['a', 'e', 'i', 'o', 'u'] as const;

function getFormantsForWord(word: string): [number, number, number] {
  const norm = word
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  for (const ch of norm) {
    if (VOWEL_FORMANTS[ch]) return VOWEL_FORMANTS[ch];
  }
  const code = word.charCodeAt(0) || 0;
  return VOWEL_FORMANTS[VOWEL_KEYS[code % VOWEL_KEYS.length]];
}

class VoiceEngine {
  private muted = false;
  private volume = 0.75;
  private enabled = true;
  private language: Language = 'pt-PT';
  private voices: SpeechSynthesisVoice[] = [];
  private listenersAttached = false;
  private activeUtterances = new Set<SpeechSynthesisUtterance>();
  private speakToken = 0;

  private audioCtx: AudioContext | null = null;
  private synthTimers: number[] = [];
  private synthStopFns: Array<() => void> = [];
  private activeAudioEl: HTMLAudioElement | null = null;
  private activeNativeUtteranceId: string | null = null;
  private abortController: AbortController | null = null;
  private delayTimer: number | null = null;
  private watchdogTimer: number | null = null;

  private neuralStatus: 'unknown' | 'available' | 'unavailable' = 'unknown';
  private neuralStatusPromise: Promise<boolean> | null = null;
  private neuralCooldownUntil = 0;
  private neuralConsecutiveFailures = 0;
  private browserSpeechBrokenUntil = 0;
  private clientWavCache = new Map<string, string>();
  private userHasInteracted = false;
  private pendingOnUnlock: SpeakRequest | null = null;
  private lastRequest: SpeakRequest | null = null;

  private state: VoiceStateSnapshot = {
    speaking: false,
    speaker: null,
    mode: 'idle',
    neuralAvailable: false,
  };
  private subscribers = new Set<(snap: VoiceStateSnapshot) => void>();

  constructor() {
    this.installGestureUnlock();
    this.installNativeTtsEvents();
  }

  private installNativeTtsEvents() {
    if (typeof window === 'undefined') return;
    const onNativeEnd = (event: Event) => {
      const id = (event as CustomEvent<{ id?: string }>).detail?.id;
      if (!id || id !== this.activeNativeUtteranceId) return;
      this.activeNativeUtteranceId = null;
      this.emitState({ speaking: false, speaker: null, mode: 'idle' });
    };
    const onNativeError = (event: Event) => {
      const id = (event as CustomEvent<{ id?: string }>).detail?.id;
      if (!id || id !== this.activeNativeUtteranceId) return;
      this.activeNativeUtteranceId = null;
      const request = this.lastRequest;
      if (!request || !this.enabled || this.muted) {
        this.emitState({ speaking: false, speaker: null, mode: 'idle' });
        return;
      }
      const token = this.speakToken;
      this.playBrowserSpeechWithFallback(
        token,
        request.text,
        request.speaker,
        request.emotion,
        request.playerGender
      );
    };
    window.addEventListener('android-native-tts-end', onNativeEnd);
    window.addEventListener('android-native-tts-error', onNativeError);
  }

  private emitState(partial: Partial<VoiceStateSnapshot>) {
    this.state = { ...this.state, ...partial };
    this.subscribers.forEach((cb) => {
      try {
        cb(this.state);
      } catch {}
    });
  }

  subscribe(listener: (snap: VoiceStateSnapshot) => void): () => void {
    this.subscribers.add(listener);
    try {
      listener(this.state);
    } catch {}
    return () => {
      this.subscribers.delete(listener);
    };
  }

  getState(): VoiceStateSnapshot {
    return this.state;
  }

  private installGestureUnlock() {
    if (typeof window === 'undefined') return;
    const onGesture = () => {
      this.userHasInteracted = true;
      this.ensureAudioContext();
      this.ensureVoicesLoaded();
      const synth = this.getSynth();
      if (synth) {
        try {
          if (synth.paused) synth.resume();
        } catch {}
      }
      if (this.pendingOnUnlock && !this.muted && this.enabled) {
        const pending = this.pendingOnUnlock;
        this.pendingOnUnlock = null;
        this.speak(pending.text, pending.speaker, pending.emotion, pending.playerGender);
      }
    };
    try {
      window.addEventListener('pointerdown', onGesture, { passive: true });
      window.addEventListener('keydown', onGesture, { passive: true });
      window.addEventListener('touchstart', onGesture, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stop();
        }
      });
      window.addEventListener('pagehide', () => {
        this.stop();
      });
    } catch {}
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new Ctx();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private getSynth(): SpeechSynthesis | null {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis) {
        return window.speechSynthesis;
      }
    } catch {
      return null;
    }
    return null;
  }

  private ensureVoicesLoaded() {
    const synth = this.getSynth();
    if (!synth) return;
    try {
      const list = synth.getVoices();
      if (Array.isArray(list) && list.length > 0) {
        this.voices = list;
      }
      if (!this.listenersAttached && typeof synth.addEventListener === 'function') {
        this.listenersAttached = true;
        synth.addEventListener('voiceschanged', () => {
          try {
            const refreshed = synth.getVoices();
            if (Array.isArray(refreshed) && refreshed.length > 0) {
              this.voices = refreshed;
            }
          } catch {}
        });
      }
    } catch {}
  }

  private canTryNeuralServer(): boolean {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return false;
    if (import.meta.env.VITE_STANDALONE_HTML === 'true' || isStandaloneOfflineApp()) return false;
    const proto = window.location?.protocol || '';
    if (proto !== 'http:' && proto !== 'https:') return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    return true;
  }

  private async checkNeuralAvailability(): Promise<boolean> {
    if (!this.canTryNeuralServer()) {
      this.neuralStatus = 'unavailable';
      this.emitState({ neuralAvailable: false });
      return false;
    }
    if (Date.now() < this.neuralCooldownUntil) {
      return false;
    }
    if (this.neuralStatus === 'available') return true;
    if (this.neuralStatus === 'unavailable') return false;
    if (this.neuralStatusPromise) return this.neuralStatusPromise;

    this.neuralStatusPromise = (async () => {
      try {
        const ctrl = new AbortController();
        const t = window.setTimeout(() => ctrl.abort(), 1400);
        const res = await fetch('/api/tts/status', { signal: ctrl.signal });
        window.clearTimeout(t);
        if (!res.ok) {
          this.neuralStatus = 'unavailable';
          this.emitState({ neuralAvailable: false });
          return false;
        }
        const data = (await res.json()) as { configured?: boolean };
        const ok = Boolean(data?.configured);
        this.neuralStatus = ok ? 'available' : 'unavailable';
        this.emitState({ neuralAvailable: ok });
        return ok;
      } catch {
        this.neuralStatus = 'unavailable';
        this.emitState({ neuralAvailable: false });
        return false;
      } finally {
        this.neuralStatusPromise = null;
      }
    })();

    return this.neuralStatusPromise;
  }

  setSettings(opts: {
    muted: boolean;
    volume: number;
    voiceEnabled?: boolean;
    language: Language;
  }) {
    const prevOff = this.muted || !this.enabled;
    this.muted = opts.muted;
    this.volume = Math.max(0, Math.min(1, opts.volume));
    this.enabled = opts.voiceEnabled !== false;
    this.language = opts.language;

    if (this.activeAudioEl) {
      this.activeAudioEl.volume = Math.max(0.08, Math.min(1, this.volume));
    }

    this.ensureVoicesLoaded();
    if (!prevOff && (this.muted || !this.enabled)) {
      this.stop();
    }
  }

  private pickVoice(speaker: SpeakerType, playerGender: Gender): {
    voice: SpeechSynthesisVoice | null;
    langTag: string;
  } {
    const candidates = LANG_BCP47_CANDIDATES[this.language] ?? ['en-US', 'en'];
    const defaultLangTag = candidates[0];
    this.ensureVoicesLoaded();
    if (this.voices.length === 0) {
      return { voice: null, langTag: defaultLangTag };
    }

    const wantFemale =
      FEMALE_SPEAKERS.has(speaker) || (speaker === 'player' && playerGender === 'female');
    const wantMale =
      MALE_SPEAKERS.has(speaker) || (speaker === 'player' && playerGender === 'male');

    const normalized = this.voices.map((v) => ({
      voice: v,
      langLower: (v.lang || '').toLowerCase().replace('_', '-'),
      nameLower: (v.name || '').toLowerCase(),
    }));

    let langMatches: typeof normalized = [];
    for (const cand of candidates) {
      const target = cand.toLowerCase().replace('_', '-');
      const exact = normalized.filter((v) => v.langLower === target);
      if (exact.length > 0) {
        langMatches = exact;
        break;
      }
      const prefix = normalized.filter(
        (v) => v.langLower.startsWith(target + '-') || v.langLower === target.split('-')[0]
      );
      if (prefix.length > 0) {
        langMatches = prefix;
        break;
      }
    }

    if (langMatches.length === 0) {
      const root = defaultLangTag.split('-')[0].toLowerCase();
      langMatches = normalized.filter((v) => v.langLower.startsWith(root));
    }

    if (langMatches.length === 0) {
      return { voice: null, langTag: defaultLangTag };
    }

    if (wantFemale) {
      const fem = langMatches.find((m) =>
        FEMALE_VOICE_HINTS.some((hint) => m.nameLower.includes(hint))
      );
      if (fem) return { voice: fem.voice, langTag: fem.voice.lang || defaultLangTag };
      const nonMale = langMatches.find(
        (m) => !MALE_VOICE_HINTS.some((hint) => m.nameLower.includes(hint))
      );
      if (nonMale) return { voice: nonMale.voice, langTag: nonMale.voice.lang || defaultLangTag };
    } else if (wantMale) {
      const mal = langMatches.find((m) =>
        MALE_VOICE_HINTS.some((hint) => m.nameLower.includes(hint))
      );
      if (mal) return { voice: mal.voice, langTag: mal.voice.lang || defaultLangTag };
      const nonFem = langMatches.find(
        (m) => !FEMALE_VOICE_HINTS.some((hint) => m.nameLower.includes(hint))
      );
      if (nonFem) return { voice: nonFem.voice, langTag: nonFem.voice.lang || defaultLangTag };
    }

    const localFirst = langMatches.find((m) => m.voice.localService) ?? langMatches[0];
    return {
      voice: localFirst.voice,
      langTag: localFirst.voice.lang || defaultLangTag,
    };
  }

  private clearActivePlayback(cancelBrowserSynth: boolean) {
    if (this.delayTimer !== null) {
      window.clearTimeout(this.delayTimer);
      this.delayTimer = null;
    }
    if (this.watchdogTimer !== null) {
      window.clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
    if (this.abortController) {
      try {
        this.abortController.abort();
      } catch {}
      this.abortController = null;
    }
    if (this.activeNativeUtteranceId) {
      this.activeNativeUtteranceId = null;
      try {
        window.androidNativeApp?.stopSpeaking?.();
      } catch {}
    }
    if (this.activeAudioEl) {
      const audio = this.activeAudioEl;
      this.activeAudioEl = null;
      try {
        // Detach listeners BEFORE clearing src so browsers never fire spurious onerror
        audio.onended = null;
        audio.onerror = null;
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      } catch {}
    }
    for (const id of this.synthTimers) {
      window.clearTimeout(id);
    }
    this.synthTimers = [];
    for (const stopFn of this.synthStopFns) {
      try {
        stopFn();
      } catch {}
    }
    this.synthStopFns = [];

    for (const utt of this.activeUtterances) {
      try {
        utt.onstart = null;
        utt.onend = null;
        utt.onerror = null;
      } catch {}
    }
    this.activeUtterances.clear();

    if (cancelBrowserSynth) {
      const synth = this.getSynth();
      if (synth) {
        try {
          if (synth.speaking || synth.pending) {
            synth.cancel();
          }
        } catch {}
      }
    }
  }

  replayLast() {
    if (!this.lastRequest || this.muted || !this.enabled) return;
    const { text, speaker, emotion, playerGender } = this.lastRequest;
    this.speak(text, speaker, emotion, playerGender);
  }

  speak(
    rawText: string,
    speaker: SpeakerType,
    emotion: DialogueEmotion = 'neutral',
    playerGender: Gender = 'male'
  ) {
    const cleanText = rawText
      .replace(/\{name\}/g, '')
      .replace(/[*_`~#<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanText || this.muted || !this.enabled || typeof window === 'undefined') {
      this.stop();
      return;
    }

    const request: SpeakRequest = { text: cleanText, speaker, emotion, playerGender };
    this.lastRequest = request;
    this.pendingOnUnlock = null;
    const token = ++this.speakToken;
    this.clearActivePlayback(true);

    if (!this.userHasInteracted) {
      this.pendingOnUnlock = request;
      return;
    }

    void this.dispatchDubbing(token, cleanText, speaker, emotion, playerGender).catch(() => {
      if (token === this.speakToken) {
        this.emitState({ speaking: false, speaker: null, mode: 'idle' });
      }
    });
  }

  private tryPlayAndroidTts(
    token: number,
    cleanText: string,
    speaker: SpeakerType,
    emotion: DialogueEmotion,
    playerGender: Gender
  ): boolean {
    const bridge = typeof window !== 'undefined' ? window.androidNativeApp : undefined;
    if (!bridge?.isAndroidApk?.() || !bridge.speakText) return false;

    const base = applyEmotionOffset(getBaseProfile(speaker, playerGender), emotion);
    const prosody = LANG_PROSODY[this.language] ?? LANG_PROSODY.en;
    const utteranceId = `voice-${token}`;
    const languageTag = LANG_BCP47_CANDIDATES[this.language]?.[0] ?? 'en-US';
    try {
      const accepted = bridge.speakText(
        cleanText,
        languageTag,
        Math.max(0.68, Math.min(1.42, base.rate * prosody.rateMul)),
        Math.max(0.5, Math.min(1.85, base.pitch * prosody.pitchMul)),
        this.volume,
        utteranceId
      );
      if (!accepted) return false;
      this.activeNativeUtteranceId = utteranceId;
      this.emitState({ speaking: true, speaker, mode: 'speech' });
      return true;
    } catch {
      return false;
    }
  }

  private async dispatchDubbing(
    token: number,
    cleanText: string,
    speaker: SpeakerType,
    emotion: DialogueEmotion,
    playerGender: Gender
  ) {
    // Tier 1: Try Neural Gemini TTS if configured and not in rate-limit/error cooldown
    const neuralOk = await this.checkNeuralAvailability();
    if (token !== this.speakToken) return;

    if (neuralOk) {
      const result = await this.tryPlayNeuralTts(
        token,
        cleanText,
        speaker,
        emotion,
        playerGender
      );
      if (token !== this.speakToken || result === 'played' || result === 'blocked') return;
    }

    // Android APKs use the system TextToSpeech service, which works even where
    // WebView does not expose SpeechSynthesis. If unavailable for this locale,
    // keep falling through to the browser and procedural compatibility paths.
    if (this.tryPlayAndroidTts(token, cleanText, speaker, emotion, playerGender)) return;

    // Tier 2: Browser Web Speech API with Chrome/Android race-condition & chunk-freeze protection
    const synth = this.getSynth();
    this.ensureVoicesLoaded();
    if (
      synth &&
      typeof SpeechSynthesisUtterance !== 'undefined' &&
      Date.now() >= this.browserSpeechBrokenUntil
    ) {
      this.playBrowserSpeechWithFallback(token, cleanText, speaker, emotion, playerGender);
      return;
    }

    // Tier 3: Expressive Procedural Vocal Formant Synthesizer (always audible fallback)
    this.playProceduralVoice(token, cleanText, speaker, emotion, playerGender);
  }

  private async tryPlayNeuralTts(
    token: number,
    cleanText: string,
    speaker: SpeakerType,
    emotion: DialogueEmotion,
    playerGender: Gender
  ): Promise<'played' | 'blocked' | 'fallback'> {
    const cacheKey = `${this.language}|${speaker}|${playerGender}|${emotion}|${cleanText.slice(0, 680)}`;
    let dataUrl = this.clientWavCache.get(cacheKey);

    if (!dataUrl) {
      const ctrl = new AbortController();
      this.abortController = ctrl;
      const timeoutId = window.setTimeout(() => ctrl.abort(), 2400);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleanText,
            speaker,
            emotion,
            gender: playerGender,
            language: this.language,
          }),
          signal: ctrl.signal,
        });
        window.clearTimeout(timeoutId);
        if (token !== this.speakToken) return 'fallback';
        if (!res.ok) {
          if (res.status === 429) {
            // Back off immediately so subsequent lines don't stall waiting for quota
            this.neuralCooldownUntil = Date.now() + 90_000;
            this.emitState({ neuralAvailable: false });
          } else if (
            res.status === 503 ||
            res.status === 404 ||
            res.status === 403 ||
            res.status === 401
          ) {
            this.neuralStatus = 'unavailable';
            this.emitState({ neuralAvailable: false });
          } else {
            this.neuralConsecutiveFailures += 1;
            if (this.neuralConsecutiveFailures >= 2) {
              this.neuralCooldownUntil = Date.now() + 45_000;
              this.emitState({ neuralAvailable: false });
            }
          }
          return 'fallback';
        }
        const payload = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (!payload?.audioBase64) return 'fallback';
        this.neuralConsecutiveFailures = 0;
        this.neuralCooldownUntil = 0;
        dataUrl = `data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`;
        if (this.clientWavCache.size >= 64) {
          const oldest = this.clientWavCache.keys().next().value;
          if (oldest !== undefined) this.clientWavCache.delete(oldest);
        }
        this.clientWavCache.set(cacheKey, dataUrl);
      } catch {
        window.clearTimeout(timeoutId);
        if (token === this.speakToken) {
          this.neuralConsecutiveFailures += 1;
          if (this.neuralConsecutiveFailures >= 2) {
            this.neuralCooldownUntil = Date.now() + 30_000;
            this.emitState({ neuralAvailable: false });
          }
        }
        return 'fallback';
      } finally {
        if (this.abortController === ctrl) {
          this.abortController = null;
        }
      }
    }

    if (token !== this.speakToken) return 'fallback';

    return new Promise<'played' | 'blocked' | 'fallback'>((resolve) => {
      try {
        const audio = new Audio(dataUrl);
        audio.volume = Math.max(0.08, Math.min(1, this.volume));
        this.activeAudioEl = audio;
        this.emitState({ speaking: true, speaker, mode: 'neural' });

        let settled = false;
        const finish = (outcome: 'played' | 'blocked' | 'fallback') => {
          if (settled) return;
          settled = true;
          resolve(outcome);
        };

        audio.onended = () => {
          if (this.activeAudioEl === audio) this.activeAudioEl = null;
          if (token === this.speakToken) {
            this.emitState({ speaking: false, speaker: null, mode: 'idle' });
          }
          finish('played');
        };
        audio.onerror = () => {
          if (this.activeAudioEl === audio) this.activeAudioEl = null;
          if (token === this.speakToken) {
            this.emitState({ speaking: false, speaker: null, mode: 'idle' });
          }
          finish('fallback');
        };

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              finish('played');
            })
            .catch((err: unknown) => {
              if (this.activeAudioEl === audio) this.activeAudioEl = null;
              if (token === this.speakToken) {
                this.emitState({ speaking: false, speaker: null, mode: 'idle' });
              }
              const errName = err instanceof Error ? err.name : '';
              if (!this.userHasInteracted && errName === 'NotAllowedError') {
                this.pendingOnUnlock = { text: cleanText, speaker, emotion, playerGender };
                finish('blocked');
              } else {
                finish('fallback');
              }
            });
        } else {
          finish('played');
        }
      } catch {
        resolve('fallback');
      }
    });
  }

  private playBrowserSpeechWithFallback(
    token: number,
    cleanText: string,
    speaker: SpeakerType,
    emotion: DialogueEmotion,
    playerGender: Gender
  ) {
    const synth = this.getSynth();
    if (!synth) {
      this.playProceduralVoice(token, cleanText, speaker, emotion, playerGender);
      return;
    }

    const { voice, langTag } = this.pickVoice(speaker, playerGender);

    const base = getBaseProfile(speaker, playerGender);
    const prosody = LANG_PROSODY[this.language] ?? LANG_PROSODY.en;
    const tunedBase = applyEmotionOffset(base, emotion);
    const tuned = {
      ...tunedBase,
      pitch: Math.max(0.5, Math.min(1.85, tunedBase.pitch * prosody.pitchMul)),
      rate: Math.max(0.68, Math.min(1.42, tunedBase.rate * prosody.rateMul)),
    };
    // Keep chunks <=115 chars so Chromium never hits its ~15s speechSynthesis silent stall
    const chunks = splitSpeechChunks(cleanText, 115);

    // Defer 65ms after cancel() to bypass Chromium's cancel()+speak() same-tick drop bug
    this.delayTimer = window.setTimeout(() => {
      this.delayTimer = null;
      if (token !== this.speakToken) return;

      try {
        if (synth.paused) synth.resume();
      } catch {}

      let startedAny = false;
      let chunkIdx = 0;

      const clearWatchdog = () => {
        if (this.watchdogTimer !== null) {
          window.clearTimeout(this.watchdogTimer);
          this.watchdogTimer = null;
        }
      };

      const fallbackRemaining = (fromIdx: number) => {
        clearWatchdog();
        try {
          synth.cancel();
        } catch {}
        for (const u of this.activeUtterances) {
          u.onstart = null;
          u.onend = null;
          u.onerror = null;
        }
        this.activeUtterances.clear();
        if (token !== this.speakToken) return;
        const remaining = chunks.slice(Math.max(0, fromIdx)).join(' ').trim();
        if (remaining) {
          this.playProceduralVoice(token, remaining, speaker, emotion, playerGender);
        } else {
          this.emitState({ speaking: false, speaker: null, mode: 'idle' });
        }
      };

      const enqueueNext = () => {
        if (token !== this.speakToken) return;
        if (chunkIdx >= chunks.length) {
          clearWatchdog();
          this.emitState({ speaking: false, speaker: null, mode: 'idle' });
          return;
        }
        const currentChunkIndex = chunkIdx;
        const chunkText = chunks[chunkIdx++];
        const utt = new SpeechSynthesisUtterance(chunkText);
        utt.lang = langTag;
        if (voice) utt.voice = voice;
        utt.pitch = tuned.pitch;
        utt.rate = tuned.rate;
        utt.volume = Math.max(0.08, Math.min(1, this.volume));
        this.activeUtterances.add(utt);

        const armPerChunkWatchdog = () => {
          clearWatchdog();
          const estMs = Math.round((chunkText.length / 6) * 1000 / Math.max(0.6, tuned.rate)) + 2800;
          this.watchdogTimer = window.setTimeout(() => {
            this.watchdogTimer = null;
            if (token !== this.speakToken) return;
            // Chunk hung without firing onend: seamlessly continue remaining chunks
            fallbackRemaining(currentChunkIndex + 1);
          }, Math.max(4500, estMs));
        };

        utt.onstart = () => {
          startedAny = true;
          if (token !== this.speakToken) return;
          this.emitState({ speaking: true, speaker, mode: 'speech' });
          armPerChunkWatchdog();
        };

        utt.onend = () => {
          utt.onstart = null;
          utt.onend = null;
          utt.onerror = null;
          this.activeUtterances.delete(utt);
          clearWatchdog();
          if (token !== this.speakToken) return;
          enqueueNext();
        };

        utt.onerror = (ev) => {
          utt.onstart = null;
          utt.onend = null;
          utt.onerror = null;
          this.activeUtterances.delete(utt);
          clearWatchdog();
          if (token !== this.speakToken) return;
          const errCode = (ev as SpeechSynthesisErrorEvent | undefined)?.error;
          if (errCode === 'canceled' || errCode === 'interrupted') return;
          if (!startedAny && this.userHasInteracted) {
            this.browserSpeechBrokenUntil = Date.now() + 60_000;
          }
          fallbackRemaining(startedAny ? currentChunkIndex : 0);
        };

        try {
          synth.speak(utt);
        } catch {
          utt.onstart = null;
          utt.onend = null;
          utt.onerror = null;
          this.activeUtterances.delete(utt);
          clearWatchdog();
          if (token === this.speakToken) {
            fallbackRemaining(startedAny ? currentChunkIndex : 0);
          }
        }
      };

      // Startup watchdog: if WebView/Chromium silently drops speechSynthesis within 550ms, fall back cleanly
      this.watchdogTimer = window.setTimeout(() => {
        this.watchdogTimer = null;
        if (token !== this.speakToken || startedAny) return;
        if (!this.userHasInteracted) {
          this.pendingOnUnlock = { text: cleanText, speaker, emotion, playerGender };
        } else {
          this.browserSpeechBrokenUntil = Date.now() + 60_000;
        }
        fallbackRemaining(0);
      }, 550);

      enqueueNext();
    }, 65);
  }

  private playProceduralVoice(
    token: number,
    cleanText: string,
    speaker: SpeakerType,
    emotion: DialogueEmotion,
    playerGender: Gender
  ) {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended' && !this.userHasInteracted) {
      this.pendingOnUnlock = { text: cleanText, speaker, emotion, playerGender };
      return;
    }

    const startSynthesis = () => {
      if (token !== this.speakToken || ctx.state === 'closed') return;

      const base = getBaseProfile(speaker, playerGender);
      const prosody = LANG_PROSODY[this.language] ?? LANG_PROSODY.en;
      const tunedBase = applyEmotionOffset(base, emotion);
      const tuned = {
        ...tunedBase,
        f0Hz: tunedBase.f0Hz * prosody.pitchMul,
        rate: tunedBase.rate * prosody.rateMul,
      };
      const isEerie = GHOST_OR_EERIE_SPEAKERS.has(speaker);
      const isNarrator = speaker === 'narrator';
      const isMaleJanitorGhost =
        speaker === 'stalker' || speaker === 'guardian_ghost' || speaker === 'janitor';

      // Tokenize CJK characters individually so Mandarin Chinese has expressive multi-syllable prosody
      const hasCjk = /[\u4e00-\u9fff]/.test(cleanText);
      const rawWords = hasCjk
        ? (cleanText.match(/[\u4e00-\u9fff][，。！？；、]?|[A-Za-z0-9']+|[.,!?;:…]/g) ?? [cleanText])
        : cleanText.split(/\s+/).filter(Boolean);
      const maxSyllables = Math.min(120, Math.max(4, rawWords.length * 2));
      const speedFactor = 1 / tuned.rate;
      const stepMs = Math.round((isNarrator ? 122 : hasCjk ? 116 : 104) * speedFactor);

      this.emitState({ speaking: true, speaker, mode: 'synth' });

      const masterGain = ctx.createGain();
      masterGain.gain.value = Math.max(0.05, Math.min(0.36, this.volume * 0.28));
      masterGain.connect(ctx.destination);

      let stopped = false;
      const activeOscs = new Set<OscillatorNode>();
      this.synthStopFns.push(() => {
        stopped = true;
        activeOscs.forEach((osc) => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {}
        });
        activeOscs.clear();
        try {
          masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.015);
        } catch {}
      });

      let cursorMs = 0;
      let sylCount = 0;

      for (let wi = 0; wi < rawWords.length && sylCount < maxSyllables; wi++) {
        const word = rawWords[wi];
        const sylsInWord = hasCjk ? 1 : word.length > 7 ? 3 : word.length > 3 ? 2 : 1;
        const [f1Base, f2Base, f3Base] = getFormantsForWord(word);
        const hasPause = /[.,!?;:…，。！？；、]$/.test(word);
        const isQuestion = /[?？]$/.test(word);
        const isExclaim = /[!！]$/.test(word);

        for (let s = 0; s < sylsInWord && sylCount < maxSyllables; s++) {
          const delayMs = cursorMs;
          const wordProgress = wi / Math.max(1, rawWords.length - 1);
          const localSylIdx = sylCount;
          const toneType = hasCjk ? (word.charCodeAt(0) + localSylIdx) % 4 : 0;
          const timerId = window.setTimeout(() => {
            if (stopped || token !== this.speakToken || ctx.state !== 'running') return;

            const t0 = ctx.currentTime;
            const durSec = Math.max(0.068, Math.min(0.135, (stepMs / 1000) * 0.9));

            let f0 = tuned.f0Hz * (0.94 + Math.sin(wordProgress * Math.PI) * prosody.arcHz);
            if (isQuestion) f0 *= 1.16;
            if (isExclaim) f0 *= 1.1;
            if (emotion === 'panicked') f0 *= 0.96 + (localSylIdx % 2) * 0.1;

            let f0End = f0 * (isQuestion ? 1.12 : 0.93);
            if (hasCjk) {
              if (toneType === 1) f0End = f0 * 1.16;
              else if (toneType === 2) {
                f0 *= 0.9;
                f0End = f0 * 1.12;
              } else if (toneType === 3) {
                f0 *= 1.12;
                f0End = f0 * 0.78;
              }
            }

            const src = ctx.createOscillator();
            src.type = isEerie ? 'sawtooth' : 'triangle';
            src.frequency.setValueAtTime(f0, t0);
            src.frequency.exponentialRampToValueAtTime(Math.max(58, f0End), t0 + durSec);
            activeOscs.add(src);

            // Spectral sub-octave drone for the 1984 Male Janitor Ghost & Vigilante
            if (isMaleJanitorGhost) {
              const subOsc = ctx.createOscillator();
              const subGain = ctx.createGain();
              subOsc.type = 'sine';
              subOsc.frequency.setValueAtTime(Math.max(45, f0 * 0.5), t0);
              subGain.gain.setValueAtTime(0.001, t0);
              subGain.gain.linearRampToValueAtTime(0.26, t0 + durSec * 0.3);
              subGain.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);
              subOsc.connect(subGain);
              subGain.connect(masterGain);
              activeOscs.add(subOsc);
              subOsc.start(t0);
              subOsc.stop(t0 + durSec + 0.02);
            }

            let lfo: OscillatorNode | null = null;
            if (isEerie || emotion === 'scared' || emotion === 'panicked') {
              lfo = ctx.createOscillator();
              const lfoGain = ctx.createGain();
              lfo.frequency.value = emotion === 'panicked' ? 10.5 : 6.2;
              lfoGain.gain.value = isEerie ? 8.5 : 5.5;
              lfo.connect(lfoGain);
              lfoGain.connect(src.frequency);
              activeOscs.add(lfo);
              lfo.start(t0);
              lfo.stop(t0 + durSec + 0.02);
            }

            const f1Filter = ctx.createBiquadFilter();
            f1Filter.type = 'bandpass';
            f1Filter.frequency.setValueAtTime(f1Base * tuned.formantScale, t0);
            f1Filter.Q.value = 5.0;

            const f2Filter = ctx.createBiquadFilter();
            f2Filter.type = 'bandpass';
            f2Filter.frequency.setValueAtTime(f2Base * tuned.formantScale, t0);
            f2Filter.Q.value = 6.8;

            const f3Filter = ctx.createBiquadFilter();
            f3Filter.type = 'bandpass';
            f3Filter.frequency.setValueAtTime(f3Base * tuned.formantScale, t0);
            f3Filter.Q.value = 8.2;

            const sylGain = ctx.createGain();
            sylGain.gain.setValueAtTime(0.001, t0);
            sylGain.gain.linearRampToValueAtTime(isEerie ? 0.48 : 0.62, t0 + durSec * 0.24);
            sylGain.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);

            src.connect(f1Filter);
            src.connect(f2Filter);
            src.connect(f3Filter);
            f1Filter.connect(sylGain);
            f2Filter.connect(sylGain);
            f3Filter.connect(sylGain);
            sylGain.connect(masterGain);

            src.onended = () => {
              activeOscs.delete(src);
              if (lfo) activeOscs.delete(lfo);
            };
            src.start(t0);
            src.stop(t0 + durSec + 0.015);
          }, delayMs);

          this.synthTimers.push(timerId);
          cursorMs += stepMs;
          sylCount++;
        }

        cursorMs += hasPause ? Math.round(stepMs * 1.1) : Math.round(stepMs * 0.26);
      }

      const endTimerId = window.setTimeout(() => {
        if (!stopped && token === this.speakToken) {
          this.emitState({ speaking: false, speaker: null, mode: 'idle' });
        }
      }, cursorMs + 140);
      this.synthTimers.push(endTimerId);
    };

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          startSynthesis();
        })
        .catch(() => {});
    } else {
      startSynthesis();
    }
  }

  stop() {
    this.speakToken++;
    this.pendingOnUnlock = null;
    this.clearActivePlayback(true);
    this.emitState({ speaking: false, speaker: null, mode: 'idle' });
  }
}

export const voiceEngine = new VoiceEngine();
