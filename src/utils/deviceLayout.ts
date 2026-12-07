import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ControlMode,
  DeviceLayout,
  DualScreenDeviceProfile,
  DualScreenMode,
} from '../types/game';
import {
  isPresentationDisplayAvailable,
  subscribeCompanionConnection,
  subscribePresentationAvailability,
} from './dualScreenBridge';
import { detectPlatformOS, getPlatformOSLabel, PlatformOS } from './usePWA';
import { getLayoutFromAvailableViewport } from './viewportSizeClass';
import { resolveDualScreenInfo, type DualScreenInfo } from './dualScreenLayout';
export { resolveDualScreenInfo } from './dualScreenLayout';
export type { DualScreenInfo } from './dualScreenLayout';

export type ScreenOrientation = 'portrait' | 'landscape';

interface ViewportSegmentRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface ExtendedScreenEntry {
  width?: number;
  height?: number;
  availWidth?: number;
  availHeight?: number;
  isPrimary?: boolean;
}

interface ScreenDetailsLike {
  screens?: ExtendedScreenEntry[];
  currentScreen?: ExtendedScreenEntry;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

interface MultiScreenProbeState {
  externalScreenCount: number;
  extendedByDetails: boolean;
  secondaryWidth: number;
  secondaryHeight: number;
}

const multiScreenState: MultiScreenProbeState = {
  externalScreenCount: 0,
  extendedByDetails: false,
  secondaryWidth: 0,
  secondaryHeight: 0,
};

const multiScreenListeners = new Set<() => void>();
let screenDetailsHooked = false;
let autoProbeAttempted = false;

function notifyMultiScreenListeners(): void {
  multiScreenListeners.forEach((cb) => {
    try {
      cb();
    } catch {}
  });
}

function subscribeMultiScreenChanges(listener: () => void): () => void {
  multiScreenListeners.add(listener);
  return () => { multiScreenListeners.delete(listener); };
}

export async function probeMultiScreenDisplays(requestIfNeeded = false): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const winAny = window as Window & {
    getScreenDetails?: () => Promise<ScreenDetailsLike>;
  };
  if (typeof winAny.getScreenDetails !== 'function') {
    return Boolean((window.screen as Screen & { isExtended?: boolean } | undefined)?.isExtended);
  }

  try {
    if (!requestIfNeeded) {
      const perms = navigator.permissions as
        | { query?: (desc: { name: string }) => Promise<{ state: string }> }
        | undefined;
      if (perms?.query) {
        try {
          const status = await perms.query({ name: 'window-management' });
          if (status.state !== 'granted') {
            return Boolean((window.screen as Screen & { isExtended?: boolean } | undefined)?.isExtended);
          }
        } catch {
          // Some Android WebViews throw on unknown permission names; skip silent prompt
          return Boolean((window.screen as Screen & { isExtended?: boolean } | undefined)?.isExtended);
        }
      } else {
        return Boolean((window.screen as Screen & { isExtended?: boolean } | undefined)?.isExtended);
      }
    }

    const details = await winAny.getScreenDetails();
    const screens = Array.isArray(details?.screens) ? details.screens : [];
    const secondary = screens.find((s) => s.isPrimary === false) ?? screens[1];

    multiScreenState.externalScreenCount = screens.length;
    multiScreenState.extendedByDetails = screens.length >= 2;
    multiScreenState.secondaryWidth = Math.round(Number(secondary?.width) || 0);
    multiScreenState.secondaryHeight = Math.round(Number(secondary?.height) || 0);

    if (!screenDetailsHooked && typeof details?.addEventListener === 'function') {
      screenDetailsHooked = true;
      const onScreensChanged = () => {
        const nextScreens = Array.isArray(details.screens) ? details.screens : [];
        const nextSec = nextScreens.find((s) => s.isPrimary === false) ?? nextScreens[1];
        multiScreenState.externalScreenCount = nextScreens.length;
        multiScreenState.extendedByDetails = nextScreens.length >= 2;
        multiScreenState.secondaryWidth = Math.round(Number(nextSec?.width) || 0);
        multiScreenState.secondaryHeight = Math.round(Number(nextSec?.height) || 0);
        notifyMultiScreenListeners();
      };
      details.addEventListener('screenschange', onScreensChanged);
      details.addEventListener('currentscreenchange', onScreensChanged);
    }

    notifyMultiScreenListeners();
    return screens.length >= 2;
  } catch {
    return Boolean((window.screen as Screen & { isExtended?: boolean } | undefined)?.isExtended);
  }
}

export function isDualCompanionWindow(): boolean {
  return false;
}

export interface ViewportMetrics {
  width: number;
  height: number;
  dpr: number;
  orientation: ScreenOrientation;
  layout: DeviceLayout;
  os: PlatformOS;
  osLabel: string;
  isLandscapePhone: boolean;
  isTouchDevice: boolean;
  isDualScreenHandheld: boolean;
  handheldModel: string | null;
  isCompactHandheld: boolean;
  dualScreenDetected: boolean;
  dualOrientation: 'vertical' | 'horizontal';
  hasSpannedSegments: boolean;
  isVerticalSpannedSegments: boolean;
  segmentTopHeight: number;
  segmentHingeGap: number;
  segmentBottomHeight: number;
  screenCount: number;
  isExtendedScreen: boolean;
  recommendedControlMode: ControlMode;
}

interface HardwareSignals {
  ua: string;
  uaModel: string;
  uaMobile: boolean;
  uaPlatform: string;
  maxTouchPoints: number;
  hasTouchEvent: boolean;
  coarsePrimary: boolean;
  finePrimary: boolean;
  anyCoarse: boolean;
  segments: ViewportSegmentRect[];
  cssDualVertical: boolean;
  cssDualHorizontal: boolean;
  cssFoldVertical: boolean;
  cssFoldHorizontal: boolean;
  screenExtended: boolean;
  externalScreenCount: number;
  physWidth: number;
  physHeight: number;
  rawScreenW: number;
  rawScreenH: number;
}

function readViewportSegments(): ViewportSegmentRect[] {
  if (typeof window === 'undefined') return [];
  try {
    const vv = window.visualViewport as (VisualViewport & { segments?: ViewportSegmentRect[] }) | null;
    if (vv && Array.isArray(vv.segments) && vv.segments.length >= 2) {
      return vv.segments.map((s) => ({
        left: Number(s.left) || 0,
        top: Number(s.top) || 0,
        width: Number(s.width) || 0,
        height: Number(s.height) || 0,
      }));
    }
  } catch {}
  return [];
}

function detectHandheldModelName(
  ua: string,
  model: string
): string | null {
  const combined = `${ua} ${model}`.trim();
  if (/AYN\s*Thor/i.test(combined)) return 'AYN Thor';
  if (/AYN/i.test(combined) && /Dual|Thor|DS/i.test(combined)) return 'AYN Dual / Thor';
  if (/Retroid.*Duo|Pocket\s*Duo/i.test(combined)) return 'Retroid Pocket Duo';
  if (/RG\s*DDS|Anbernic.*DDS/i.test(combined)) return 'Anbernic RG DDS';
  if (/RG\s*DS|Anbernic.*DS/i.test(combined)) return 'Anbernic RG DS';
  return null;
}

function isCompactHandheldResolution(width: number, height: number): boolean {
  const ratio = width / Math.max(1, height);
  // Clamshell single-screen aspect ratios: 4:3 (1.33), 5:3 (1.67), 1.15:1 (AYN Thor bottom 1240x1080)
  const nearClamshellRatio = ratio >= 1.05 && ratio <= 1.72;
  const smallFourThree = width <= 680 && height <= 520 && ratio >= 1.2 && ratio <= 1.45;
  const knownViewport =
    (width <= 660 && height <= 500) ||
    (width >= 940 && width <= 980 && height >= 700 && height <= 740) ||
    (width >= 1220 && width <= 1295 && height >= 940 && height <= 1100);
  return smallFourThree || knownViewport || (nearClamshellRatio && width >= 600 && width <= 1290 && height >= 450 && height <= 1090);
}

function readHardwareSignals(viewW = 1280, viewH = 720, rawDpr = 1): HardwareSignals {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      ua: '',
      uaModel: '',
      uaMobile: false,
      uaPlatform: '',
      maxTouchPoints: 0,
      hasTouchEvent: false,
      coarsePrimary: false,
      finePrimary: true,
      anyCoarse: false,
      segments: [],
      cssDualVertical: false,
      cssDualHorizontal: false,
      cssFoldVertical: false,
      cssFoldHorizontal: false,
      screenExtended: false,
      externalScreenCount: 1,
      physWidth: viewW,
      physHeight: viewH,
      rawScreenW: viewW,
      rawScreenH: viewH,
    };
  }

  const ua = navigator.userAgent || '';
  const navAny = navigator as Navigator & {
    userAgentData?: { mobile?: boolean; platform?: string; model?: string };
  };
  const uaMobile = navAny.userAgentData?.mobile === true;
  const uaPlatform = (navAny.userAgentData?.platform || '').toLowerCase();
  const uaModel = navAny.userAgentData?.model || '';
  const maxTouchPoints = navigator.maxTouchPoints || 0;
  const hasTouchEvent = 'ontouchstart' in window;

  let coarsePrimary = false;
  let finePrimary = false;
  let anyCoarse = false;
  let cssDualVertical = false;
  let cssDualHorizontal = false;
  let cssFoldVertical = false;
  let cssFoldHorizontal = false;
  try {
    coarsePrimary = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    finePrimary = window.matchMedia?.('(pointer: fine)').matches ?? false;
    anyCoarse = window.matchMedia?.('(any-pointer: coarse)').matches ?? false;
    cssDualVertical = window.matchMedia?.('(vertical-viewport-segments: 2)').matches ?? false;
    cssDualHorizontal = window.matchMedia?.('(horizontal-viewport-segments: 2)').matches ?? false;
    cssFoldVertical = window.matchMedia?.('(spanning: single-fold-vertical)').matches ?? false;
    cssFoldHorizontal = window.matchMedia?.('(spanning: single-fold-horizontal)').matches ?? false;
  } catch {}

  const scr = window.screen as (Screen & { isExtended?: boolean }) | undefined;
  const screenExtended = Boolean(scr?.isExtended) || multiScreenState.extendedByDetails;
  const rawScreenW = Math.round(Number(scr?.width) || viewW);
  const rawScreenH = Math.round(Number(scr?.height) || viewH);
  const physWidth = Math.round(viewW * rawDpr);
  const physHeight = Math.round(viewH * rawDpr);
  const segments = readViewportSegments();
  const externalScreenCount = Math.max(
    multiScreenState.externalScreenCount,
    segments.length >= 2 ? segments.length : 0,
    screenExtended ? 2 : 1
  );

  return {
    ua,
    uaModel,
    uaMobile,
    uaPlatform,
    maxTouchPoints,
    hasTouchEvent,
    coarsePrimary,
    finePrimary,
    anyCoarse,
    segments,
    cssDualVertical,
    cssDualHorizontal,
    cssFoldVertical,
    cssFoldHorizontal,
    screenExtended,
    externalScreenCount,
    physWidth,
    physHeight,
    rawScreenW,
    rawScreenH,
  };
}

export function getDeviceLayout(width: number, height: number): DeviceLayout {
  const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const sig = readHardwareSignals(width, height, rawDpr);
  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);

  const isAndroid = sig.uaPlatform === 'android' || /Android/i.test(sig.ua);
  const isIPhone = !isAndroid && /iPhone|iPod/i.test(sig.ua);
  const isIPad =
    !isAndroid &&
    !isIPhone &&
    (/iPad/i.test(sig.ua) || (/Macintosh/i.test(sig.ua) && sig.maxTouchPoints > 1));
  const isAndroidTablet = isAndroid && !sig.uaMobile && !/Mobile/i.test(sig.ua);
  const isExplicitTablet =
    isIPad || isAndroidTablet || /Tablet|PlayBook|Silk|Kindle/i.test(sig.ua);

  const isExplicitPhone =
    !isExplicitTablet &&
    (sig.uaMobile ||
      isIPhone ||
      (isAndroid && (sig.uaMobile || /Mobile/i.test(sig.ua))) ||
      (!isAndroid && /Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(sig.ua)));

  // Explicit iPad / Android Tablet / Tablet UA
  if (isExplicitTablet) {
    if (width < 520) return 'smartphone';
    return 'tablet';
  }

  // Android devices (including WebViews that include "Mobile" on 8"-14" tablets)
  if (isAndroid) {
    if (minDim >= 560 && maxDim >= 880) return 'tablet';
    if (minDim >= 600) return 'tablet';
    return 'smartphone';
  }

  // iPhone or explicit mobile phone UA
  if (isExplicitPhone) {
    if (minDim >= 600) return 'tablet';
    return 'smartphone';
  }

  // Touch-first device masquerading as desktop UA (e.g. Android Chrome "Desktop site")
  if (sig.coarsePrimary && !sig.finePrimary && (sig.maxTouchPoints > 0 || sig.hasTouchEvent)) {
    if (minDim < 560 && maxDim < 960) return 'smartphone';
    if (width < 1380) return 'tablet';
    return 'pc';
  }

  // Use the available CSS viewport rather than the monitor's native resolution.
  // This preserves dynamic compact / medium / expanded layouts when resized.
  return getLayoutFromAvailableViewport(width, height);
}

export function detectDeviceMetrics(): ViewportMetrics {
  const vv = typeof window !== 'undefined' ? window.visualViewport : null;
  const rawW =
    typeof window !== 'undefined'
      ? Math.round(vv?.width || document.documentElement?.clientWidth || window.innerWidth)
      : 1280;
  const rawH =
    typeof window !== 'undefined'
      ? Math.round(vv?.height || document.documentElement?.clientHeight || window.innerHeight)
      : 720;
  const width = Math.max(1, rawW);
  const height = Math.max(1, rawH);
  const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const dpr = Math.min(rawDpr, 2);
  const sig = readHardwareSignals(width, height, rawDpr);
  const layout = getDeviceLayout(width, height);
  const os = detectPlatformOS();
  const osLabel = getPlatformOSLabel(os, layout === 'tablet');
  const orientation: ScreenOrientation = width >= height ? 'landscape' : 'portrait';

  const handheldModel = detectHandheldModelName(sig.ua, sig.uaModel);
  const isCompactHandheld = isCompactHandheldResolution(width, height) && (layout === 'smartphone' || layout === 'tablet' || Boolean(handheldModel));
  const hasSpannedSegments = sig.segments.length >= 2 || sig.cssDualVertical || sig.cssDualHorizontal || sig.cssFoldVertical || sig.cssFoldHorizontal;
  const isVerticalSpannedSegments = sig.cssDualHorizontal || sig.cssFoldHorizontal || (sig.segments.length >= 2 && Math.abs(sig.segments[1].top - sig.segments[0].top) > Math.abs(sig.segments[1].left - sig.segments[0].left));
  const dualScreenDetected = hasSpannedSegments || Boolean(handheldModel) || sig.screenExtended || sig.externalScreenCount >= 2;
  const isDualScreenHandheld = hasSpannedSegments || Boolean(handheldModel);
  const dualOrientation: 'vertical' | 'horizontal' = isVerticalSpannedSegments ? 'vertical' : 'horizontal';
  let segmentTopHeight = height;
  let segmentBottomHeight = 0;
  let segmentHingeGap = 0;
  if (sig.segments.length >= 2 && isVerticalSpannedSegments) {
    const ordered = [...sig.segments].sort((a, b) => a.top - b.top);
    segmentTopHeight = Math.max(1, Math.round(ordered[0].height));
    segmentBottomHeight = Math.max(1, Math.round(ordered[1].height));
    segmentHingeGap = Math.max(0, Math.round(ordered[1].top - (ordered[0].top + ordered[0].height)));
  } else if (hasSpannedSegments && isVerticalSpannedSegments) {
    segmentTopHeight = Math.round(height * 0.5);
    segmentBottomHeight = height - segmentTopHeight;
    segmentHingeGap = 8;
  }
  const screenCount = Math.max(1, sig.externalScreenCount, sig.segments.length >= 2 || sig.cssDualVertical || sig.cssDualHorizontal || sig.cssFoldVertical || sig.cssFoldHorizontal ? 2 : handheldModel ? 2 : 1);

  const isTouchDevice =
    sig.coarsePrimary ||
    sig.uaMobile ||
    os === 'android' ||
    os === 'ios' ||
    /iPad|iPhone|iPod|Android|Tablet|Mobile/i.test(sig.ua) ||
    ((sig.maxTouchPoints > 0 || sig.hasTouchEvent) && (!sig.finePrimary || layout !== 'pc'));

  const recommendedControlMode: ControlMode = isTouchDevice ? 'touch' : 'keyboard';

  return {
    width,
    height,
    dpr,
    orientation,
    layout,
    os,
    osLabel,
    isLandscapePhone: layout === 'smartphone' && width > height,
    isTouchDevice,
    isDualScreenHandheld,
    handheldModel,
    isCompactHandheld,
    dualScreenDetected,
    dualOrientation,
    hasSpannedSegments,
    isVerticalSpannedSegments,
    segmentTopHeight,
    segmentHingeGap,
    segmentBottomHeight,
    screenCount,
    isExtendedScreen: sig.screenExtended,
    recommendedControlMode,
  };
}

export function getCameraZoom(width: number, height: number): number {
  const layout = getDeviceLayout(width, height);

  if (layout === 'smartphone') {
    if (width > height) {
      return Math.min(1.55, Math.max(0.88, Math.min(width / 560, height / 340)));
    }
    return Math.min(1.45, Math.max(0.82, Math.min(width / 370, height / 500)));
  }

  if (layout === 'tablet') {
    if (width < height) {
      return Math.min(2.2, Math.max(1.1, Math.min(width / 460, height / 560)));
    }
    return Math.min(2.35, Math.max(1.15, Math.min(width / 640, height / 420)));
  }

  if (width < height) {
    return Math.min(2.6, Math.max(1.15, Math.min(width / 520, height / 520)));
  }
  return Math.min(3.8, Math.max(1.35, Math.min(width / 680, height / 420)));
}

export function useViewportLayout(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(detectDeviceMetrics);

  useEffect(() => {
    const syncDomAttrs = (m: ViewportMetrics) => {
      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty('--app-vh', `${m.height}px`);
        document.documentElement.dataset.platformOs = m.os;
        document.documentElement.dataset.deviceLayout = m.layout;
        document.documentElement.dataset.dualScreen = m.dualScreenDetected ? 'true' : 'false';
        document.documentElement.dataset.screenCount = String(m.screenCount);
      }
    };

    const sync = () => {
      const next = detectDeviceMetrics();
      syncDomAttrs(next);
      setMetrics((prev) =>
        prev.width === next.width &&
        prev.height === next.height &&
        prev.dpr === next.dpr &&
        prev.orientation === next.orientation &&
        prev.layout === next.layout &&
        prev.os === next.os &&
        prev.osLabel === next.osLabel &&
        prev.isLandscapePhone === next.isLandscapePhone &&
        prev.isTouchDevice === next.isTouchDevice &&
        prev.isDualScreenHandheld === next.isDualScreenHandheld &&
        prev.handheldModel === next.handheldModel &&
        prev.isCompactHandheld === next.isCompactHandheld &&
        prev.dualScreenDetected === next.dualScreenDetected &&
        prev.dualOrientation === next.dualOrientation &&
        prev.hasSpannedSegments === next.hasSpannedSegments &&
        prev.isVerticalSpannedSegments === next.isVerticalSpannedSegments &&
        prev.segmentTopHeight === next.segmentTopHeight &&
        prev.segmentHingeGap === next.segmentHingeGap &&
        prev.segmentBottomHeight === next.segmentBottomHeight &&
        prev.screenCount === next.screenCount &&
        prev.isExtendedScreen === next.isExtendedScreen &&
        prev.recommendedControlMode === next.recommendedControlMode
          ? prev
          : next
      );
    };

    sync();
    const unsubscribeMultiScreen = subscribeMultiScreenChanges(sync);
    if (!autoProbeAttempted) {
      autoProbeAttempted = true;
      void probeMultiScreenDisplays(false).then(sync).catch(() => undefined);
    }
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.visualViewport?.addEventListener('resize', sync);
    window.visualViewport?.addEventListener('scroll', sync);

    const coarseMq = window.matchMedia?.('(pointer: coarse)');
    const fineMq = window.matchMedia?.('(pointer: fine)');
    coarseMq?.addEventListener?.('change', sync);
    fineMq?.addEventListener?.('change', sync);

    return () => {
      unsubscribeMultiScreen();
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.visualViewport?.removeEventListener('resize', sync);
      window.visualViewport?.removeEventListener('scroll', sync);
      coarseMq?.removeEventListener?.('change', sync);
      fineMq?.removeEventListener?.('change', sync);
    };
  }, []);

  return metrics;
}

const DEFAULT_DUAL_SCREEN_INFO: DualScreenInfo = {
  detected: false,
  active: false,
  mode: 'auto',
  deviceProfile: 'auto',
  orientation: 'vertical',
  handheldModel: null,
  topPanePx: 360,
  hingePx: 10,
  bottomPanePx: 350,
  isCompactHandheld: false,
  screenCount: 1,
  isExtendedScreen: false,
  presentationAvailable: false,
  companionConnected: false,
  externalDisplayActive: false,
};

const DualScreenContext = createContext<DualScreenInfo>(DEFAULT_DUAL_SCREEN_INFO);

export const DualScreenProvider: React.FC<{
  mode: DualScreenMode;
  deviceProfile?: DualScreenDeviceProfile;
  metrics?: ViewportMetrics;
  children: React.ReactNode;
}> = ({ mode, deviceProfile = 'auto', metrics: externalMetrics, children }) => {
  const hookMetrics = useViewportLayout();
  const metrics = externalMetrics ?? hookMetrics;
  const [companionConnected, setCompanionConnected] = useState(false);
  const [presentationAvail, setPresentationAvail] = useState(isPresentationDisplayAvailable);

  useEffect(() => {
    const u1 = subscribeCompanionConnection(setCompanionConnected);
    const u2 = subscribePresentationAvailability(setPresentationAvail);
    return () => {
      u1();
      u2();
    };
  }, []);

  const value = useMemo(
    () => resolveDualScreenInfo(metrics, mode, companionConnected, deviceProfile, presentationAvail),
    [metrics, mode, companionConnected, deviceProfile, presentationAvail]
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.dualScreenActive = value.active ? 'true' : 'false';
      document.documentElement.dataset.dualScreenMode = mode;
      document.documentElement.dataset.dualScreenDevice = deviceProfile;
      document.documentElement.dataset.dualScreenExternal = value.externalDisplayActive ? 'true' : 'false';
    }
  }, [value.active, value.externalDisplayActive, mode, deviceProfile]);

  return React.createElement(DualScreenContext.Provider, { value }, children);
};

export function useDualScreen(): DualScreenInfo {
  return useContext(DualScreenContext);
}
