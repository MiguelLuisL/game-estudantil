import type { DeviceLayout } from '../types/game';

/**
 * Maps the available CSS viewport to a responsive layout for desktop-like
 * environments. Widths are CSS pixels, so split-window and resized desktop
 * views naturally move between compact, medium, and expanded layouts.
 */
export function getLayoutFromAvailableViewport(width: number, height: number): DeviceLayout {
  if (width < 600 || (height < 480 && width < 920)) return 'smartphone';
  if (width < 840) return 'tablet';
  return 'pc';
}
