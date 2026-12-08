import { useEffect, useState } from 'react';
import type { ControlMode, DeviceLayout } from '../types/game';
import { detectPlatformOS, getPlatformOSLabel, type PlatformOS } from './usePWA';
import { getLayoutFromAvailableViewport } from './viewportSizeClass';

export type ScreenOrientation = 'portrait' | 'landscape';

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
  recommendedControlMode: ControlMode;
}

interface HardwareSignals {
  ua: string;
  uaMobile: boolean;
  uaPlatform: string;
  maxTouchPoints: number;
  hasTouchEvent: boolean;
  coarsePrimary: boolean;
  finePrimary: boolean;
}

function readHardwareSignals(): HardwareSignals {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      ua: '', uaMobile: false, uaPlatform: '', maxTouchPoints: 0,
      hasTouchEvent: false, coarsePrimary: false, finePrimary: true,
    };
  }
  const ua = navigator.userAgent || '';
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean; platform?: string } };
  return {
    ua,
    uaMobile: nav.userAgentData?.mobile === true,
    uaPlatform: (nav.userAgentData?.platform || '').toLowerCase(),
    maxTouchPoints: navigator.maxTouchPoints || 0,
    hasTouchEvent: 'ontouchstart' in window,
    coarsePrimary: window.matchMedia?.('(pointer: coarse)').matches ?? false,
    finePrimary: window.matchMedia?.('(pointer: fine)').matches ?? false,
  };
}

export function getDeviceLayout(width: number, height: number): DeviceLayout {
  const sig = readHardwareSignals();
  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);
  const isAndroid = sig.uaPlatform === 'android' || /Android/i.test(sig.ua);
  const isIPhone = !isAndroid && /iPhone|iPod/i.test(sig.ua);
  const isIPad = !isAndroid && !isIPhone &&
    (/iPad/i.test(sig.ua) || (/Macintosh/i.test(sig.ua) && sig.maxTouchPoints > 1));
  const isAndroidTablet = isAndroid && !sig.uaMobile && !/Mobile/i.test(sig.ua);
  const isExplicitTablet = isIPad || isAndroidTablet || /Tablet|PlayBook|Silk|Kindle/i.test(sig.ua);
  const isExplicitPhone = !isExplicitTablet && (
    sig.uaMobile || isIPhone ||
    (isAndroid && (sig.uaMobile || /Mobile/i.test(sig.ua))) ||
    (!isAndroid && /Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(sig.ua))
  );

  if (isExplicitTablet) return width < 520 ? 'smartphone' : 'tablet';
  if (isAndroid) return minDim >= 560 && maxDim >= 880 || minDim >= 600 ? 'tablet' : 'smartphone';
  if (isExplicitPhone) return minDim >= 600 ? 'tablet' : 'smartphone';
  if (sig.coarsePrimary && !sig.finePrimary && (sig.maxTouchPoints > 0 || sig.hasTouchEvent)) {
    if (minDim < 560 && maxDim < 960) return 'smartphone';
    if (width < 1380) return 'tablet';
  }
  return getLayoutFromAvailableViewport(width, height);
}

export function detectDeviceMetrics(): ViewportMetrics {
  const vv = typeof window !== 'undefined' ? window.visualViewport : null;
  const width = Math.max(1, Math.round(typeof window !== 'undefined'
    ? vv?.width || document.documentElement?.clientWidth || window.innerWidth : 1280));
  const height = Math.max(1, Math.round(typeof window !== 'undefined'
    ? vv?.height || document.documentElement?.clientHeight || window.innerHeight : 720));
  const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
  const sig = readHardwareSignals();
  const layout = getDeviceLayout(width, height);
  const os = detectPlatformOS();
  const osLabel = getPlatformOSLabel(os, layout === 'tablet');
  const isTouchDevice = sig.coarsePrimary || sig.uaMobile || os === 'android' || os === 'ios' ||
    /iPad|iPhone|iPod|Android|Tablet|Mobile/i.test(sig.ua) ||
    ((sig.maxTouchPoints > 0 || sig.hasTouchEvent) && (!sig.finePrimary || layout !== 'pc'));
  return {
    width, height, dpr,
    orientation: width >= height ? 'landscape' : 'portrait',
    layout, os, osLabel,
    isLandscapePhone: layout === 'smartphone' && width > height,
    isTouchDevice,
    recommendedControlMode: isTouchDevice ? 'touch' : 'keyboard',
  };
}

export function getCameraZoom(width: number, height: number): number {
  const layout = getDeviceLayout(width, height);
  if (layout === 'smartphone') {
    return width > height
      ? Math.min(1.55, Math.max(0.88, Math.min(width / 560, height / 340)))
      : Math.min(1.45, Math.max(0.82, Math.min(width / 370, height / 500)));
  }
  if (layout === 'tablet') {
    return width < height
      ? Math.min(2.2, Math.max(1.1, Math.min(width / 460, height / 560)))
      : Math.min(2.35, Math.max(1.15, Math.min(width / 640, height / 420)));
  }
  return width < height
    ? Math.min(2.6, Math.max(1.15, Math.min(width / 520, height / 520)))
    : Math.min(3.8, Math.max(1.35, Math.min(width / 680, height / 420)));
}

export function useViewportLayout(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(detectDeviceMetrics);
  useEffect(() => {
    const sync = () => {
      const next = detectDeviceMetrics();
      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty('--app-vh', `${next.height}px`);
        document.documentElement.dataset.platformOs = next.os;
        document.documentElement.dataset.deviceLayout = next.layout;
      }
      setMetrics((prev) =>
        prev.width === next.width && prev.height === next.height && prev.dpr === next.dpr &&
        prev.orientation === next.orientation && prev.layout === next.layout && prev.os === next.os &&
        prev.osLabel === next.osLabel && prev.isLandscapePhone === next.isLandscapePhone &&
        prev.isTouchDevice === next.isTouchDevice && prev.recommendedControlMode === next.recommendedControlMode
          ? prev : next
      );
    };
    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.visualViewport?.addEventListener('resize', sync);
    window.visualViewport?.addEventListener('scroll', sync);
    const coarseMq = window.matchMedia?.('(pointer: coarse)');
    const fineMq = window.matchMedia?.('(pointer: fine)');
    coarseMq?.addEventListener?.('change', sync);
    fineMq?.addEventListener?.('change', sync);
    return () => {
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
