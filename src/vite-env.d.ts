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
  openArena?: () => void;
  hasSecondaryDisplay?: () => boolean;
  getSecondaryDisplayInfo?: () => string;
  openDualScreen?: () => boolean;
  closeDualScreen?: () => void;
  postDualScreenMessage?: (message: string) => void;
}


interface Window {
  electronDesktop?: ElectronDesktopBridge;
  androidNativeApp?: AndroidNativeBridge;
}
