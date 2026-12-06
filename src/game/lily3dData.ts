import type { RoomDefinition, RoomId, WorldProp } from '../types/game';

/**
 * Lily's survival chapter samples the existing school across all six floors.
 * The room graph is the canonical 3D school graph; doors stay explorable and
 * these 14 room roots guarantee one unique book per room on each new run.
 */
export const LILY_BOOK_ROOMS: readonly RoomId[] = [
  'atrium', 'cafeteria',
  'f2_corridor', 'f2_art_room', 'f2_music_archive', 'computer_lab',
  'f3_lounge', 'f3_archive_north', 'f3_dormitory',
  'f4_hallway', 'f4_observatory',
  'f5_gallery', 'f5_clock_hall',
  'f6_belfry',
];

export const LILY_BOOK_TOTAL = 14;

/** Optional flashlight cells keep the long six-floor search playable after the first charge fades. */
export const LILY_BATTERY_ROOMS: readonly RoomId[] = ['classroom', 'library', 'f3_fountain_hall', 'f4_library', 'f5_archive_vault'];
const WORLD_SCALE = 0.62;
const CLEARANCE_RADIUS = 0.34;
const PROP_CLEARANCE = 0.25;

export interface LilyBookSpot {
  x: number;
  y: number;
}

export interface LilyBookCollectionResult {
  added: boolean;
  count: number;
  complete: boolean;
}

/** Adds one unique page/book and reports whether the 14-book ending is ready. */
export function collectLilyBook(items: Set<string>, action: string, currentCount: number): LilyBookCollectionResult {
  const match = action.match(/^lily_book_(\d{2})$/);
  const index = match ? Number(match[1]) : 0;
  if (index < 1 || index > LILY_BOOK_TOTAL || items.has(action)) {
    return { added: false, count: currentCount, complete: currentCount >= LILY_BOOK_TOTAL };
  }
  items.add(action);
  const count = Math.min(LILY_BOOK_TOTAL, currentCount + 1);
  return { added: true, count, complete: count >= LILY_BOOK_TOTAL };
}

function pointInRoom(x: number, y: number, room: RoomDefinition) {
  return {
    x: (x - room.width / 2) * WORLD_SCALE,
    z: (y - room.height / 2) * WORLD_SCALE,
  };
}

export function canLilyBookOccupy(room: RoomDefinition, solids: WorldProp[], x: number, z: number): boolean {
  if (
    Math.abs(x) > room.width * WORLD_SCALE / 2 - CLEARANCE_RADIUS ||
    Math.abs(z) > room.height * WORLD_SCALE / 2 - CLEARANCE_RADIUS
  ) return false;

  const minX = x / WORLD_SCALE + room.width / 2 - CLEARANCE_RADIUS / WORLD_SCALE;
  const maxX = x / WORLD_SCALE + room.width / 2 + CLEARANCE_RADIUS / WORLD_SCALE;
  const minY = z / WORLD_SCALE + room.height / 2 - CLEARANCE_RADIUS / WORLD_SCALE;
  const maxY = z / WORLD_SCALE + room.height / 2 + CLEARANCE_RADIUS / WORLD_SCALE;
  if (room.cutoutBlocks?.some((hole) => minX < hole.x + hole.w && maxX > hole.x && minY < hole.y + hole.h && maxY > hole.y)) return false;

  return !solids.some((prop) => {
    const center = pointInRoom(prop.x + prop.w / 2, prop.y + prop.h / 2, room);
    return Math.abs(x - center.x) < Math.max(0.33, prop.w * WORLD_SCALE * 0.39) + PROP_CLEARANCE &&
      Math.abs(z - center.z) < Math.max(0.33, prop.h * WORLD_SCALE * 0.39) + PROP_CLEARANCE;
  });
}

/**
 * Picks from safe cells away from the room entrance. A caller should cache the
 * result by room for the duration of a run; a new call on restart reshuffles it.
 * `random` is injectable so the placement validator can test repeatable seeds.
 */
export function findLilyBookSpot(
  room: RoomDefinition,
  solids: WorldProp[],
  random: () => number = Math.random,
): LilyBookSpot {
  const spawn = pointInRoom(room.spawnX, room.spawnY, room);
  const candidates: Array<LilyBookSpot & { distance: number }> = [];
  for (let y = 1.25; y < room.height - 1; y += 1.35) {
    for (let x = 1.25; x < room.width - 1; x += 1.35) {
      const point = pointInRoom(x, y, room);
      if (!canLilyBookOccupy(room, solids, point.x, point.z)) continue;
      candidates.push({ x, y, distance: Math.hypot(point.x - spawn.x, point.z - spawn.z) });
    }
  }
  if (!candidates.length) throw new Error(`No safe Lily book placement found in ${room.id}.`);

  candidates.sort((a, b) => b.distance - a.distance);
  // Keep a book away from the spawn while allowing different corners per run.
  const placementPool = candidates.slice(0, Math.max(1, Math.ceil(candidates.length * 0.55)));
  const randomIndex = Math.min(placementPool.length - 1, Math.floor(Math.max(0, Math.min(0.999999, random())) * placementPool.length));
  const { x, y } = placementPool[randomIndex];
  return { x, y };
}
