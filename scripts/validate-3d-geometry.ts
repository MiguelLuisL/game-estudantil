import * as THREE from 'three';
import { ROOMS } from '../src/game/worldData';
import type { RoomDefinition } from '../src/types/game';

// Keep in sync with ThreeDModGame's metric world scale and capsule collision radius.
const SCALE = 0.58;
const PLAYER_RADIUS = 0.26;
const failures: string[] = [];
type OpeningSide = 'west' | 'east' | 'north' | 'south' | 'inner';

function sideOf(rect: { x: number; y: number; w: number; h: number }, room: RoomDefinition): OpeningSide {
  const west = rect.x;
  const east = room.width - rect.x - rect.w;
  const north = rect.y;
  const south = room.height - rect.y - rect.h;
  const horizontal = Math.min(west, east);
  const vertical = Math.min(north, south);
  if (Math.min(horizontal, vertical) > 3.2) return 'inner';
  if (Math.abs(horizontal - vertical) < 0.001) return rect.w > rect.h ? (north <= south ? 'north' : 'south') : (west <= east ? 'west' : 'east');
  return horizontal < vertical ? (west < east ? 'west' : 'east') : (north < south ? 'north' : 'south');
}

function intersectsCutout(room: RoomDefinition, x: number, y: number): boolean {
  const minX = x - PLAYER_RADIUS / SCALE;
  const maxX = x + PLAYER_RADIUS / SCALE;
  const minY = y - PLAYER_RADIUS / SCALE;
  const maxY = y + PLAYER_RADIUS / SCALE;
  return Boolean(room.cutoutBlocks?.some((hole) => minX < hole.x + hole.w && maxX > hole.x && minY < hole.y + hole.h && maxY > hole.y));
}

function floorPolygonArea(rect: { x: number; y: number; w: number; h: number }, holes: Array<{ x: number; y: number; w: number; h: number }>): number {
  const x0 = (rect.x - 0) * SCALE; const x1 = (rect.x + rect.w) * SCALE;
  const z0 = rect.y * SCALE; const z1 = (rect.y + rect.h) * SCALE;
  const shape = new THREE.Shape();
  shape.moveTo(x0, -z0); shape.lineTo(x1, -z0); shape.lineTo(x1, -z1); shape.lineTo(x0, -z1); shape.closePath();
  let expected = rect.w * rect.h * SCALE * SCALE;
  for (const hole of holes) {
    const hx0 = Math.max(rect.x, hole.x); const hx1 = Math.min(rect.x + rect.w, hole.x + hole.w);
    const hy0 = Math.max(rect.y, hole.y); const hy1 = Math.min(rect.y + rect.h, hole.y + hole.h);
    if (hx1 <= hx0 || hy1 <= hy0) continue;
    const xA = hx0 * SCALE; const xB = hx1 * SCALE; const yA = -hy0 * SCALE; const yB = -hy1 * SCALE;
    const path = new THREE.Path();
    path.moveTo(xA, yA); path.lineTo(xA, yB); path.lineTo(xB, yB); path.lineTo(xB, yA); path.closePath();
    shape.holes.push(path);
    expected -= (hx1 - hx0) * (hy1 - hy0) * SCALE * SCALE;
  }
  const geometry = new THREE.ShapeGeometry(shape);
  const positions = geometry.getAttribute('position');
  const indices = geometry.getIndex();
  const vertexCount = indices?.count ?? positions.count;
  let actual = 0;
  for (let i = 0; i < vertexCount; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(positions, indices?.getX(i) ?? i);
    const b = new THREE.Vector3().fromBufferAttribute(positions, indices?.getX(i + 1) ?? i + 1);
    const c = new THREE.Vector3().fromBufferAttribute(positions, indices?.getX(i + 2) ?? i + 2);
    actual += b.sub(a).cross(c.sub(a)).length() / 2;
  }
  geometry.dispose();
  if (Math.abs(actual - expected) > Math.max(0.0001, expected * 0.0001)) throw new Error(`Floor shape triangulation mismatch: expected ${expected}, got ${actual}.`);
  return actual;
}

for (const room of Object.values(ROOMS)) {
  if (!(room.width > 0 && room.height > 0)) failures.push(`${room.id}: invalid room footprint.`);
  if (intersectsCutout(room, room.spawnX, room.spawnY)) failures.push(`${room.id}: player spawn overlaps a 3D floor void.`);

  for (const hole of room.cutoutBlocks ?? []) {
    if (hole.x < 0 || hole.y < 0 || hole.w <= 0 || hole.h <= 0 || hole.x + hole.w > room.width || hole.y + hole.h > room.height) {
      failures.push(`${room.id}: floor void is outside its floor polygon.`);
    }
  }
  for (const zone of room.floorZones ?? []) {
    if (zone.x < 0 || zone.y < 0 || zone.w <= 0 || zone.h <= 0 || zone.x + zone.w > room.width || zone.y + zone.h > room.height) {
      failures.push(`${room.id}: ${zone.style} floor zone is outside its floor polygon.`);
    }
  }
  try {
    floorPolygonArea({ x: 0, y: 0, w: room.width, h: room.height }, room.cutoutBlocks ?? []);
    room.floorZones?.forEach((zone) => floorPolygonArea(zone, room.cutoutBlocks ?? []));
  } catch (error) {
    failures.push(`${room.id}: floor cutout triangulation failed: ${error instanceof Error ? error.message : String(error)}`);
  }

  for (const door of room.doors) {
    const side = sideOf(door, room);
    const vertical = side === 'west' || side === 'east' || (side === 'inner' && door.h > door.w);
    const openingWidth = Math.max(1.02, (vertical ? door.h : door.w) * SCALE);
    if (openingWidth < PLAYER_RADIUS * 2 + 0.12) failures.push(`${room.id}.${door.id}: doorway is narrower than the 3D player capsule.`);
    if (side !== 'inner') {
      const centerAlong = vertical
        ? (door.y + door.h / 2 - room.height / 2) * SCALE
        : (door.x + door.w / 2 - room.width / 2) * SCALE;
      const halfLength = (vertical ? room.height : room.width) * SCALE / 2;
      if (Math.abs(centerAlong) + openingWidth / 2 > halfLength + 0.05) failures.push(`${room.id}.${door.id}: doorway aperture extends beyond the wall segment.`);
    }
  }

  for (const prop of room.props.filter((entry) => /window/.test(entry.type.toLowerCase()))) {
    if (sideOf(prop, room) === 'inner') continue;
    const vertical = sideOf(prop, room) === 'west' || sideOf(prop, room) === 'east';
    const openingWidth = Math.max(0.9, (vertical ? prop.h : prop.w) * SCALE);
    if (openingWidth < 0.65) failures.push(`${room.id}.${prop.id}: window opening cannot fit its frame/glazing.`);
  }
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Validated metric 3D scale, capsule clearance, ${Object.values(ROOMS).reduce((n, room) => n + room.doors.length, 0)} door apertures, architectural windows, ${Object.values(ROOMS).reduce((n, room) => n + (room.cutoutBlocks?.length ?? 0), 0)} floor voids, and floor zones across ${Object.keys(ROOMS).length} rooms.`);
}
