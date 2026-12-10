import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const IS_STANDALONE_HTML_BUILD = import.meta.env.VITE_STANDALONE_HTML === 'true';

const OFFLINE_ASSETS_TO_WARM = IS_STANDALONE_HTML_BUILD
  ? []
  : [
      '/src/assets/images/title_haunted_school_1795122374449.jpg',
      '/src/assets/images/portrait_male_student_1795122373764.jpg',
      '/src/assets/images/portrait_female_student_1795122374057.jpg',
      '/src/assets/images/portrait_stalker_1795122373246.jpg',
      '/src/assets/images/portrait_yumo_student_1795212731099.jpg',
      '/src/assets/images/portrait_blonde_ghost_1795457961911.jpg',
      '/src/assets/images/portrait_lucy_ghost_1795459809531.jpg',
      '/src/assets/images/lake_street_clean_1795557707792.jpg',
      '/src/assets/images/farewell_lucy_male_1795515168688.jpg',
      '/src/assets/images/farewell_lucy_female_1795515168333.jpg',
    ];

let swInitialized = false;
let offlineReadyState = IS_STANDALONE_HTML_BUILD;
let capturedInstallPrompt: BeforeInstallPromptEvent | null = null;
let capturedAppInstalled = false;

const offlineListeners = new Set<(ready: boolean) => void>();
const installPromptListeners = new Set<(prompt: BeforeInstallPromptEvent | null) => void>();
const appInstalledListeners = new Set<(installed: boolean) => void>();

// Pending service-worker update. The app decides when to apply it (from the
// menus) so a new deployment never reloads the page during a run.
type ServiceWorkerUpdate = (reloadPage?: boolean) => Promise<void> | void;
let updateReadyState = false;
let registeredUpdateSW: ServiceWorkerUpdate | null = null;
const updateListeners = new Set<(ready: boolean) => void>();

function notifyUpdateReady(ready: boolean) {
  updateReadyState = ready;
  updateListeners.forEach((cb) => cb(ready));
}

export function applyPendingUpdate(): void {
  const update = registeredUpdateSW;
  if (!update) return;
  registeredUpdateSW = null;
  notifyUpdateReady(false);
  void update(true);
}

function notifyOfflineReady(ready: boolean) {
  offlineReadyState = ready;
  offlineListeners.forEach((cb) => cb(ready));
}

function notifyInstallPrompt(prompt: BeforeInstallPromptEvent | null) {
  capturedInstallPrompt = prompt;
  installPromptListeners.forEach((cb) => cb(prompt));
}

function notifyAppInstalled(installed: boolean) {
  capturedAppInstalled = installed;
  appInstalledListeners.forEach((cb) => cb(installed));
}

async function warmOfflineAssets() {
  if (IS_STANDALONE_HTML_BUILD || typeof window === 'undefined' || !('caches' in window)) return;
  try {
    await Promise.allSettled(
      OFFLINE_ASSETS_TO_WARM.map((url) => fetch(url, { cache: 'default' }))
    );
  } catch {
    // Ignore transient network errors when offline
  }
}

export function isStandaloneOfflineApp(): boolean {
  if (IS_STANDALONE_HTML_BUILD) return true;
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.location.protocol === 'file:' ||
      window.location.protocol === 'content:' ||
      window.location.protocol === 'app:' ||
      window.location.hostname === 'appassets.androidplatform.net' ||
      Boolean(window.electronDesktop?.isDesktopExe) ||
      Boolean(window.androidNativeApp?.isAndroidApk?.()) ||
      Boolean((window as unknown as { __STANDALONE_OFFLINE__?: boolean }).__STANDALONE_OFFLINE__)
    );
  } catch {
    return false;
  }
}

export function isEmbeddedInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export type PlatformOS = 'windows' | 'macos' | 'linux' | 'android' | 'ios' | 'other';

export function detectPlatformOS(): PlatformOS {
  if (typeof navigator === 'undefined') return 'other';
  const ua = (navigator.userAgent || '').toLowerCase();
  const navAny = navigator as Navigator & {
    userAgentData?: { platform?: string; mobile?: boolean };
  };
  const platformHint = (navAny.userAgentData?.platform || '').toLowerCase();

  // Check Android explicitly BEFORE iOS/macOS so Android phones/tablets never match iOS
  if (platformHint === 'android' || /android/.test(ua)) {
    return 'android';
  }
  if (
    platformHint === 'ios' ||
    /iphone|ipad|ipod/.test(ua) ||
    (ua.includes('macintosh') && (navigator.maxTouchPoints || 0) > 1)
  ) {
    return 'ios';
  }
  if (platformHint === 'windows' || /windows/.test(ua)) return 'windows';
  if (platformHint === 'macos' || /macintosh|mac os x/.test(ua)) return 'macos';
  if (platformHint === 'linux' || platformHint === 'chrome os' || /linux|x11|cros/.test(ua)) {
    return 'linux';
  }
  return 'other';
}

export function getPlatformOSLabel(os: PlatformOS, isTablet: boolean): string {
  switch (os) {
    case 'android':
      return 'Android';
    case 'ios':
      return isTablet ? 'iPadOS' : 'iOS';
    case 'windows':
      return 'Windows';
    case 'macos':
      return 'macOS';
    case 'linux':
      return 'Linux';
    default:
      return '';
  }
}

export function checkIsStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const standaloneMedia = window.matchMedia?.('(display-mode: standalone)')?.matches ?? false;
    const minimalUiMedia = window.matchMedia?.('(display-mode: minimal-ui)')?.matches ?? false;
    const wcoMedia =
      window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches ?? false;
    const navStandalone =
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const referrerAndroidApp =
      typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
    return (
      standaloneMedia ||
      minimalUiMedia ||
      wcoMedia ||
      navStandalone ||
      referrerAndroidApp
    );
  } catch {
    return false;
  }
}

export function isInstalledVersionActive(): boolean {
  return capturedAppInstalled || checkIsStandaloneDisplay() || isStandaloneOfflineApp();
}

export function initPWA() {
  if (swInitialized || typeof window === 'undefined') return;
  swInitialized = true;

  if (isStandaloneOfflineApp()) {
    offlineReadyState = true;
    return;
  }

  // Capture Android / Desktop install prompt immediately at startup before any menu transition
  try {
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      notifyInstallPrompt(e as BeforeInstallPromptEvent);
    });
    window.addEventListener('appinstalled', () => {
      notifyAppInstalled(true);
      notifyInstallPrompt(null);
    });
  } catch {}

  try {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker) return;

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        registeredUpdateSW = updateSW as ServiceWorkerUpdate;
        notifyUpdateReady(true);
      },
      onOfflineReady() {
        notifyOfflineReady(true);
        void warmOfflineAssets();
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration?.active) {
          notifyOfflineReady(true);
          void warmOfflineAssets();
        }
      },
    });

    navigator.serviceWorker.ready
      .then(() => {
        notifyOfflineReady(true);
        void warmOfflineAssets();
      })
      .catch(() => {});
  } catch {
    // Service worker registration skipped if unsupported (e.g. content:// or file:// on Android)
  }
}

export function useOfflineReady() {
  const [isOfflineReady, setIsOfflineReady] = useState<boolean>(() => {
    if (isStandaloneOfflineApp() || offlineReadyState) return true;
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        return !!navigator.serviceWorker?.controller;
      }
    } catch {}
    return false;
  });

  useEffect(() => {
    if (isStandaloneOfflineApp() || offlineReadyState) {
      setIsOfflineReady(true);
      return;
    }
    const listener = (ready: boolean) => setIsOfflineReady(ready);
    offlineListeners.add(listener);

    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker) {
        if (navigator.serviceWorker.controller) {
          notifyOfflineReady(true);
        }
        navigator.serviceWorker.ready
          .then(() => notifyOfflineReady(true))
          .catch(() => {});
      }
    } catch {}

    return () => {
      offlineListeners.delete(listener);
    };
  }, []);

  return isOfflineReady;
}

export function usePWAUpdate(): { updateReady: boolean; applyUpdate: () => void } {
  const [updateReady, setUpdateReady] = useState<boolean>(updateReadyState);
  useEffect(() => {
    const listener = (ready: boolean) => setUpdateReady(ready);
    updateListeners.add(listener);
    setUpdateReady(updateReadyState);
    return () => {
      updateListeners.delete(listener);
    };
  }, []);
  return { updateReady, applyUpdate: applyPendingUpdate };
}

export function useIsInstalledApp(): boolean {
  const [installedVersion, setInstalledVersion] = useState<boolean>(() =>
    isInstalledVersionActive()
  );

  useEffect(() => {
    const sync = () => setInstalledVersion(isInstalledVersionActive());
    sync();

    const onInstalled = () => sync();
    appInstalledListeners.add(onInstalled);

    const queries = [
      '(display-mode: standalone)',
      '(display-mode: fullscreen)',
      '(display-mode: minimal-ui)',
      '(display-mode: window-controls-overlay)',
    ];
    const mqs = queries
      .map((q) => {
        try {
          const mq = window.matchMedia?.(q);
          mq?.addEventListener?.('change', sync);
          return mq;
        } catch {
          return undefined;
        }
      })
      .filter(Boolean) as MediaQueryList[];

    return () => {
      appInstalledListeners.delete(onInstalled);
      mqs.forEach((mq) => mq.removeEventListener?.('change', sync));
    };
  }, []);

  return installedVersion;
}

export function usePWAInstall() {
  const isInstalledVersion = useIsInstalledApp();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => capturedInstallPrompt
  );
  const [os, setOs] = useState<PlatformOS>(() => detectPlatformOS());

  useEffect(() => {
    setOs(detectPlatformOS());
    if (capturedInstallPrompt) {
      setDeferredPrompt(capturedInstallPrompt);
    }

    const onPrompt = (p: BeforeInstallPromptEvent | null) => setDeferredPrompt(p);
    installPromptListeners.add(onPrompt);

    return () => {
      installPromptListeners.delete(onPrompt);
    };
  }, []);

  const install = async () => {
    const target = deferredPrompt || capturedInstallPrompt;
    if (!target) return false;
    try {
      await target.prompt();
      const { outcome } = await target.userChoice;
      if (outcome === 'accepted') {
        notifyAppInstalled(true);
        notifyInstallPrompt(null);
        return true;
      }
    } catch {}
    return false;
  };

  return {
    isInstallable: !isInstalledVersion && !!deferredPrompt,
    isInstalled: isInstalledVersion,
    isAndroid: os === 'android',
    isIOS: os === 'ios',
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
