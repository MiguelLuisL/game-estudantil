import type { RoomDefinition, RoomId, WorldProp } from '../types/game';

/** The extra survival chapter takes place in the school's open-air courtyard. */
export const LILY_BOOK_ROOM: RoomId = 'lily_courtyard';
export const LILY_BOOK_TOTAL = 14;
export const LILY_BREATH_RANGE = 14;
export const LILY_BOOK_IDS = Array.from({ length: LILY_BOOK_TOTAL }, (_, index) =>
  `lily_book_${String(index + 1).padStart(2, '0')}`,
);

/** Scales Lily's slow panic breathing smoothly with the ghost's distance. */
export type LilyHunterMood = 'stalking' | 'searching' | 'chasing';

export function getLilyHunterSpeed(mood: LilyHunterMood, booksCollected = 0): number {
  if (mood === 'chasing') return 2.85 + Math.max(0, Math.min(LILY_BOOK_TOTAL - 1, booksCollected)) * 0.035;
  return mood === 'searching' ? 1.05 : 0.62;
}

export function getLilyHunterVisionRange(torchOn: boolean, crouched: boolean, sprinting: boolean, booksCollected = 0): number {
  if (!torchOn) return crouched ? 1.8 : 2.3;
  const baseRange = crouched ? 4.5 : sprinting ? 12 : 8.5;
  return baseRange + Math.max(0, Math.min(LILY_BOOK_TOTAL - 1, booksCollected)) * 0.04;
}

export function getLilyBreathIntensity(distance: number): number {
  if (!Number.isFinite(distance) || distance < 0) return 0;
  return Math.max(0, Math.min(1, 1 - distance / LILY_BREATH_RANGE));
}

/** Outdoor flashlight cells are scattered across the single continuous campus map. */
export const LILY_BATTERY_TOTAL = 5;
export const LILY_BATTERY_IDS = Array.from({ length: LILY_BATTERY_TOTAL }, (_, index) =>
  `lily_battery_${String(index + 1).padStart(2, '0')}`,
);
const WORLD_SCALE = 0.58;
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

export interface HunterPoint { x: number; z: number }

/**
 * Chooses the best collision-free short step toward a target. Side-step probes
 * keep the janitor from freezing when its direct line meets a prop corner.
 */
export function getHunterStepToward(
  from: HunterPoint,
  target: HunterPoint,
  step: number,
  canOccupy: (x: number, z: number) => boolean,
): HunterPoint {
  const dx = target.x - from.x;
  const dz = target.z - from.z;
  const distance = Math.hypot(dx, dz);
  if (!Number.isFinite(distance) || distance < 0.001 || !Number.isFinite(step) || step <= 0) return from;
  const travel = Math.min(distance, step);
  const angle = Math.atan2(dz, dx);
  const probes = [0, -0.42, 0.42, -0.82, 0.82, -1.24, 1.24, Math.PI];
  let best: { point: HunterPoint; progress: number } | null = null;
  for (const offset of probes) {
    const candidate = { x: from.x + Math.cos(angle + offset) * travel, z: from.z + Math.sin(angle + offset) * travel };
    if (!canOccupy(candidate.x, candidate.z)) continue;
    const progress = (candidate.x - from.x) * dx / distance + (candidate.z - from.z) * dz / distance;
    if (!best || progress > best.progress) best = { point: candidate, progress };
  }
  return best?.point ?? from;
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

/**
 * Spreads all of Lily's books around the courtyard, avoiding props, the spawn,
 * and each other so the objects remain individually visible and reachable.
 */
export function findLilyBookSpots(
  room: RoomDefinition,
  solids: WorldProp[],
  count = LILY_BOOK_TOTAL,
  random: () => number = Math.random,
): LilyBookSpot[] {
  const spawn = pointInRoom(room.spawnX, room.spawnY, room);
  const candidates: Array<LilyBookSpot & { worldX: number; worldZ: number; spawnDistance: number; coverDistance: number; area: number }> = [];
  for (let y = 1.15; y < room.height - 1.05; y += 0.72) {
    for (let x = 1.15; x < room.width - 1.05; x += 0.72) {
      const point = pointInRoom(x, y, room);
      const spawnDistance = Math.hypot(point.x - spawn.x, point.z - spawn.z);
      const onRoad = room.floorZones?.some((zone) => zone.style === 'asphalt' && x >= zone.x && x < zone.x + zone.w && y >= zone.y && y < zone.y + zone.h);
      if (onRoad || spawnDistance < 2.7 || !canLilyBookOccupy(room, solids, point.x, point.z)) continue;
      const coverDistance = solids.reduce((nearest, prop) => {
        const dx = Math.max(0, Math.abs(x - (prop.x + prop.w / 2)) - prop.w * 0.39);
        const dy = Math.max(0, Math.abs(y - (prop.y + prop.h / 2)) - prop.h * 0.39);
        return Math.min(nearest, Math.hypot(dx, dy) * WORLD_SCALE);
      }, Number.POSITIVE_INFINITY);
      const area = (x >= room.width / 2 ? 1 : 0) + (y >= room.height / 2 ? 2 : 0);
      candidates.push({ x, y, worldX: point.x, worldZ: point.z, spawnDistance, coverDistance, area });
    }
  }
  const tuckedCandidates = candidates.filter((candidate) => candidate.coverDistance <= 1.45);
  const placementCandidates = tuckedCandidates.length >= count ? tuckedCandidates : candidates.filter((candidate) => candidate.coverDistance <= 2.1);
  if (placementCandidates.length < count) {
    throw new Error(`Only ${placementCandidates.length} safe, tucked-away courtyard book positions are available; ${count} are required.`);
  }

  const selected: typeof candidates = [];
  let remaining = [...placementCandidates];
  while (selected.length < count) {
    const selectedPerArea = new Map<number, number>();
    selected.forEach((spot) => selectedPerArea.set(spot.area, (selectedPerArea.get(spot.area) ?? 0) + 1));
    const availableAreas = [...new Set(remaining.map((candidate) => candidate.area))];
    const fewestInArea = Math.min(...availableAreas.map((area) => selectedPerArea.get(area) ?? 0));
    const leastUsedAreas = availableAreas.filter((area) => (selectedPerArea.get(area) ?? 0) === fewestInArea);
    const areaIndex = Math.min(leastUsedAreas.length - 1, Math.floor(Math.max(0, Math.min(0.999999, random())) * leastUsedAreas.length));
    const targetArea = leastUsedAreas[areaIndex];
    const scored = remaining.filter((candidate) => candidate.area === targetArea).map((candidate) => ({
      candidate,
      spacing: selected.length
        ? Math.min(...selected.map((spot) => Math.hypot(candidate.worldX - spot.worldX, candidate.worldZ - spot.worldZ)))
        : candidate.spawnDistance,
    }));
    const farthest = Math.max(...scored.map((entry) => entry.spacing));
    const pool = scored
      .filter((entry) => entry.spacing >= Math.max(1.18, farthest - 0.72))
      .map((entry) => entry.candidate);
    const normalizedRandom = Math.max(0, Math.min(0.999999, random()));
    const chosen = pool[Math.floor(normalizedRandom * pool.length)];
    selected.push(chosen);
    const availableWithComfortableSpacing = placementCandidates.filter((candidate) =>
      !selected.includes(candidate) && selected.every((spot) => Math.hypot(candidate.worldX - spot.worldX, candidate.worldZ - spot.worldZ) >= 1.28),
    );
    // In dense parts of the courtyard use a slightly tighter, still non-overlapping spacing.
    remaining = availableWithComfortableSpacing.length >= count - selected.length
      ? availableWithComfortableSpacing
      : placementCandidates.filter((candidate) =>
          !selected.includes(candidate) && selected.every((spot) => Math.hypot(candidate.worldX - spot.worldX, candidate.worldZ - spot.worldZ) >= 0.96),
        );
  }
  return selected.map(({ x, y }) => ({ x, y }));
}
