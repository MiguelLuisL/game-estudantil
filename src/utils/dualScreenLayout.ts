import type { DualScreenDeviceProfile, DualScreenMode } from '../types/game';
import { DUAL_SCREEN_DEVICE_PRESETS } from './dualScreenBridge';
import type { ViewportMetrics } from './deviceLayout';

export interface DualScreenInfo {
  detected: boolean;
  active: boolean;
  mode: DualScreenMode;
  deviceProfile: DualScreenDeviceProfile;
  orientation: 'vertical' | 'horizontal';
  handheldModel: string | null;
  topPanePx: number;
  hingePx: number;
  bottomPanePx: number;
  isCompactHandheld: boolean;
  screenCount: number;
  isExtendedScreen: boolean;
  presentationAvailable: boolean;
  companionConnected: boolean;
  externalDisplayActive: boolean;
}

function mapHandheldModelToPresetKey(model: string | null): Exclude<DualScreenDeviceProfile, 'auto'> | null {
  if (!model) return null;
  if (/AYN/i.test(model)) return 'ayn_thor';
  if (/Retroid/i.test(model)) return 'retroid_duo';
  if (/RG\s*DDS/i.test(model)) return 'anbernic_rg_dds';
  if (/RG\s*DS/i.test(model)) return 'anbernic_rg_ds';
  return null;
}

export function resolveDualScreenInfo(
  metrics: ViewportMetrics,
  mode: DualScreenMode = 'auto',
  companionConnected = false,
  deviceProfile: DualScreenDeviceProfile = 'auto',
  presentationAvailable = false,
): DualScreenInfo {
  const modelProfile = mapHandheldModelToPresetKey(metrics.handheldModel);
  const resolvedProfile = deviceProfile !== 'auto'
    ? deviceProfile
    : modelProfile ?? (metrics.isExtendedScreen ? 'custom_2screen' : null);
  const preset = resolvedProfile ? DUAL_SCREEN_DEVICE_PRESETS[resolvedProfile] : null;
  const explicitlyConfigured = deviceProfile !== 'auto';
  const detected = metrics.dualScreenDetected || metrics.isDualScreenHandheld || explicitlyConfigured ||
    companionConnected || presentationAvailable;
  const independentPanelProfile = resolvedProfile === 'ayn_thor' || resolvedProfile === 'retroid_duo' ||
    resolvedProfile === 'anbernic_rg_ds' || resolvedProfile === 'anbernic_rg_dds';
  // These handhelds expose two independent Android displays, not one browser viewport spanning a hinge.
  // Never fake a hinge by cutting the active display in half; wait for real spanning or the companion display.
  const active = mode === 'auto' && (
    metrics.hasSpannedSegments || companionConnected ||
    (explicitlyConfigured && !independentPanelProfile)
  );
  const orientation: 'vertical' | 'horizontal' = metrics.hasSpannedSegments
    ? metrics.dualOrientation
    : preset?.preferredOrientation === 'horizontal'
      ? 'horizontal'
      : preset?.preferredOrientation === 'auto'
        ? (metrics.orientation === 'portrait' ? 'vertical' : 'horizontal')
        : 'vertical';
  const splitAxisSize = orientation === 'vertical' ? metrics.height : metrics.width;
  const hasMeasuredVerticalSegments = orientation === 'vertical' && metrics.segmentBottomHeight > 0;
  const hasSplitPanels = active;
  const topPanePx = hasSplitPanels
    ? hasMeasuredVerticalSegments
      ? metrics.segmentTopHeight
      : Math.max(1, Math.round(splitAxisSize * (preset?.topRatio ?? 0.5)))
    : orientation === 'vertical' ? metrics.height : metrics.width;
  const bottomPanePx = hasSplitPanels
    ? hasMeasuredVerticalSegments
      ? metrics.segmentBottomHeight
      : Math.max(1, splitAxisSize - topPanePx - (metrics.segmentHingeGap || preset?.hingePx || 0))
    : 0;
  const hingePx = active ? metrics.segmentHingeGap || preset?.hingePx || 0 : 0;

  return {
    detected,
    active,
    mode,
    deviceProfile: resolvedProfile ?? 'auto',
    orientation,
    handheldModel: metrics.handheldModel,
    topPanePx,
    hingePx,
    bottomPanePx,
    isCompactHandheld: metrics.isCompactHandheld || Boolean(preset?.compact),
    screenCount: Math.max(metrics.screenCount, detected ? 2 : 1),
    isExtendedScreen: metrics.isExtendedScreen,
    presentationAvailable,
    companionConnected,
    externalDisplayActive: companionConnected || (metrics.isExtendedScreen && presentationAvailable),
  };
}
