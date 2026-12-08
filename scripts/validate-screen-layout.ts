import { getLayoutFromAvailableViewport } from '../src/utils/viewportSizeClass';

for (const [width, height] of [
  [320, 800], [360, 640], [599, 800], [600, 800], [839, 800],
  [840, 800], [1024, 768], [1920, 1080], [800, 400],
] as const) {
  const layout = getLayoutFromAvailableViewport(width, height);
  if (!['smartphone', 'tablet', 'pc'].includes(layout)) {
    throw new Error(`Viewport ${width}×${height}px did not resolve to a supported layout.`);
  }
}
if (getLayoutFromAvailableViewport(599, 800) !== 'smartphone' ||
    getLayoutFromAvailableViewport(600, 800) !== 'tablet' ||
    getLayoutFromAvailableViewport(840, 800) !== 'pc' ||
    getLayoutFromAvailableViewport(800, 400) !== 'smartphone') {
  throw new Error('Responsive layout breakpoints are inconsistent.');
}
console.log('Validated responsive layouts for phone, tablet, desktop, and short viewports.');
