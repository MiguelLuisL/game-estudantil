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
  quit?: () => void;
  toggleFullscreen?: () => void;
  isFullscreen?: () => boolean;
  getNetworkInfo?: () => string;
  openArena?: () => void;
  requestFreeAssistant?: (requestId: string, payloadJson: string) => void;
}

interface Window {
  __gameAIFreeResponse?: (requestId: string, status: number, body: string) => void;
}

interface Window {
  electronDesktop?: ElectronDesktopBridge;
  androidNativeApp?: AndroidNativeBridge;
}
