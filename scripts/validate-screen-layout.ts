import { readFileSync } from 'node:fs';
import { resolveDualScreenInfo } from '../src/utils/dualScreenLayout';
import type { ViewportMetrics } from '../src/utils/deviceLayout';

const deviceLayoutSource = readFileSync(new URL('../src/utils/deviceLayout.ts', import.meta.url), 'utf8');
if (deviceLayoutSource.includes('const dualScreenDetected = false;') || deviceLayoutSource.includes('const screenCount = 1;')) {
  throw new Error('Viewport device detection is still disabled by fixed single-screen values.');
}
const base: ViewportMetrics = {
  width: 1280, height: 720, dpr: 1, orientation: 'landscape', layout: 'pc', os: 'other', osLabel: 'Desktop',
  isLandscapePhone: false, isTouchDevice: false, isDualScreenHandheld: false, handheldModel: null,
  isCompactHandheld: false, dualScreenDetected: false, dualOrientation: 'vertical', hasSpannedSegments: false,
  isVerticalSpannedSegments: false, segmentTopHeight: 720, segmentHingeGap: 0, segmentBottomHeight: 0,
  screenCount: 1, isExtendedScreen: false, recommendedControlMode: 'keyboard',
};
const dual: ViewportMetrics = {
  ...base, width: 1080, height: 2160, dpr: 1.5, orientation: 'portrait', layout: 'smartphone', os: 'android', osLabel: 'Android',
  isTouchDevice: true, isDualScreenHandheld: true, handheldModel: 'AYN Thor', isCompactHandheld: false,
  dualScreenDetected: true, hasSpannedSegments: true, segmentTopHeight: 1180, segmentHingeGap: 8,
  segmentBottomHeight: 972, screenCount: 2, recommendedControlMode: 'touch',
};
const dualInfo = resolveDualScreenInfo(dual, 'auto');
if (!dualInfo.detected || !dualInfo.active || dualInfo.handheldModel !== 'AYN Thor' || dualInfo.screenCount !== 2) {
  throw new Error('A known dual-screen handheld was not detected and activated.');
}
if (dualInfo.topPanePx !== 1180 || dualInfo.bottomPanePx !== 972 || dualInfo.hingePx !== 8) {
  throw new Error('Measured top/bottom screens or hinge spacing were not preserved.');
}
const singleInfo = resolveDualScreenInfo(base, 'auto');
if (singleInfo.detected || singleInfo.active || singleInfo.screenCount !== 1 || singleInfo.bottomPanePx !== 0) {
  throw new Error('A regular single-screen device was incorrectly split.');
}
const forcedSingle = resolveDualScreenInfo(dual, 'single');
if (!forcedSingle.detected || forcedSingle.active) throw new Error('Single-screen preference did not disable dual-screen layout.');
const manualProfile = resolveDualScreenInfo(base, 'auto', false, 'retroid_duo');
if (!manualProfile.active || manualProfile.deviceProfile !== 'retroid_duo' || manualProfile.bottomPanePx <= 0) {
  throw new Error('Manual dual-screen device profile did not activate the companion layout.');
}
console.log('Validated viewport checks and dual-screen device profiles: single display, AYN Thor panel measurements, and single-screen override.');
