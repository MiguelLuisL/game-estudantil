/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STANDALONE_HTML?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface ElectronDesktopBridge {
  readonly isDesktopExe: boolean;
  readonly platform?: string;
  quit?: () => Promise<void> | void;
  toggleFullscreen?: () => Promise<boolean> | boolean;
  isFullscreen?: () => Promise<boolean> | boolean;
}

interface AndroidNativeBridge {
  isAndroidApk?: () => boolean;
  isSpeechReady?: () => boolean;
  speakText?: (
    text: string,
    languageTag: string,
    rate: number,
    pitch: number,
    volume: number,
    utteranceId: string
  ) => boolean;
  stopSpeaking?: () => void;
  quit?: () => void;
  toggleFullscreen?: () => void;
  isFullscreen?: () => boolean;
}

interface Window {
  electronDesktop?: ElectronDesktopBridge;
  androidNativeApp?: AndroidNativeBridge;
}
