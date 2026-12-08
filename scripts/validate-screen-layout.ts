import { readFileSync } from 'node:fs';
import { resolveDualScreenInfo } from '../src/utils/dualScreenLayout';
import { getLayoutFromAvailableViewport } from '../src/utils/viewportSizeClass';
import type { ViewportMetrics } from '../src/utils/deviceLayout';

const deviceLayoutSource = readFileSync(new URL('../src/utils/deviceLayout.ts', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const bridgeSource = readFileSync(new URL('../src/utils/dualScreenBridge.ts', import.meta.url), 'utf8');
const androidSource = readFileSync(new URL('../android/app/src/main/java/com/maldicao/estudantil/MainActivity.java', import.meta.url), 'utf8');
const dualActivitySource = readFileSync(new URL('../android/app/src/main/java/com/maldicao/estudantil/DualScreenActivity.java', import.meta.url), 'utf8');
const relaySource = readFileSync(new URL('../android/app/src/main/java/com/maldicao/estudantil/NativeDualScreenRelay.java', import.meta.url), 'utf8');
if (deviceLayoutSource.includes('const dualScreenDetected = false;') || deviceLayoutSource.includes('const screenCount = 1;') || appSource.includes("resolveDualScreenInfo(viewportMetrics, 'single'") || appSource.includes('const isDualWindowSplit = false;')) {
  throw new Error('Viewport device detection is still disabled by fixed single-screen values.');
}
if (!appSource.includes("get('screen') === 'bottom'") || !bridgeSource.includes('postOverNativeDisplay') ||
    !bridgeSource.includes('subscribeNativeDisplayErrors') ||
    !androidSource.includes('DisplayManager.DISPLAY_CATEGORY_PRESENTATION') ||
    !androidSource.includes('setLaunchDisplayId') || !androidSource.includes('getSecondaryDisplayInfo') ||
    !dualActivitySource.includes('finishCurrent()') ||
    !relaySource.includes('evaluateJavascript')) {
  throw new Error('Native second-screen presentation route or message bridge is missing.');
}
for (const width of [320, 360, 390, 440, 600, 744, 768, 820, 840, 1024, 1280, 1366, 1536, 1920]) {
  const layout = getLayoutFromAvailableViewport(width, 800);
  if (!['smartphone', 'tablet', 'pc'].includes(layout)) {
    throw new Error(`Viewport width ${width}px did not resolve to a supported layout.`);
  }
}
if (getLayoutFromAvailableViewport(599, 800) !== 'smartphone' ||
    getLayoutFromAvailableViewport(600, 800) !== 'tablet' ||
    getLayoutFromAvailableViewport(840, 800) !== 'pc') {
  throw new Error('Responsive viewport breakpoints are inconsistent.');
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
const independentDisplayWithoutSpan: ViewportMetrics = {
  ...base, width: 1920, height: 1080, isTouchDevice: true,
  isDualScreenHandheld: true, handheldModel: 'AYN Thor', dualScreenDetected: true,
  screenCount: 2, recommendedControlMode: 'touch',
};
const handheldDetected = resolveDualScreenInfo(independentDisplayWithoutSpan, 'auto');
const manualIndependentProfile = resolveDualScreenInfo(base, 'auto', false, 'ayn_thor');
if (!handheldDetected.detected || handheldDetected.active || handheldDetected.bottomPanePx !== 0 ||
    manualIndependentProfile.active || manualIndependentProfile.bottomPanePx !== 0) {
  throw new Error('AYN Thor independent displays must not be simulated by splitting the top display.');
}
const connectedIndependentDisplay = resolveDualScreenInfo(independentDisplayWithoutSpan, 'auto', true);
if (!connectedIndependentDisplay.active || !connectedIndependentDisplay.externalDisplayActive) {
  throw new Error('A connected second display was not activated as an external companion.');
}
const manualProfile = resolveDualScreenInfo(base, 'auto', false, 'custom_2screen');
if (!manualProfile.active || manualProfile.deviceProfile !== 'custom_2screen' || manualProfile.bottomPanePx <= 0) {
  throw new Error('Manual spanned-display profile did not activate the companion layout.');
}
const horizontalProfile = resolveDualScreenInfo({ ...base, orientation: 'landscape' }, 'auto', false, 'surface_duo');
if (!horizontalProfile.active || horizontalProfile.orientation !== 'horizontal' ||
    horizontalProfile.topPanePx + horizontalProfile.bottomPanePx + horizontalProfile.hingePx !== base.width) {
  throw new Error('Horizontal dual-screen panes do not fit the available viewport.');
}
console.log('Validated responsive viewport breakpoints and dual-screen profiles: single display, AYN Thor measurements, manual profile, horizontal split, and single-screen override.');
