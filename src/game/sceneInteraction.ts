import type { Object3D } from 'three';

/** Raycaster traverses invisible objects; ignore any hit hidden by itself or an ancestor. */
export function isVisibleToRaycast(object: Object3D, root: Object3D | null): boolean {
  let current: Object3D | null = object;
  while (current) {
    if (!current.visible) return false;
    if (current === root) return true;
    current = current.parent;
  }
  return false;
}
