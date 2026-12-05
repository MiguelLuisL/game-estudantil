import { RoomDoor, RoomId, WorldProp } from '../types/game';
import { isTileInCutout } from './pixelEnvironment';
import { ROOMS, TILE_SIZE } from './worldData';

function isStalkerForbiddenRoom(roomId: RoomId): boolean {
  return (
    roomId.startsWith('secret_') ||
    roomId.startsWith('es_secret_') ||
    roomId.startsWith('es2_secret_') ||
    roomId.startsWith('es4_secret_') ||
    roomId.startsWith('es5_home_') ||
    roomId.startsWith('rc_secret_') ||
    roomId.startsWith('fg_secret_') ||
    roomId.startsWith('wl_secret_') ||
    roomId === 'wl_main_foyer' ||
    roomId === 'wl_inner_sanctum' ||
    roomId === 'fg_janitor_lair' ||
    roomId === 'past_1984' ||
    roomId === 'ls_past_memory'
  );
}

function isTileBlockedForStalker(
  roomId: RoomId,
  tx: number,
  ty: number,
  unlockedFlags: Set<string>
): boolean {
  const room = ROOMS[roomId];
  if (tx <= 0 || ty <= 0 || tx >= room.width - 1 || ty >= room.height - 1) {
    return true;
  }
  if (isTileInCutout(room, tx, ty)) {
    return true;
  }

  const cx = tx * TILE_SIZE + TILE_SIZE / 2;
  const cy = ty * TILE_SIZE + TILE_SIZE / 2;
  for (const prop of room.props) {
    if (!prop.solid) continue;
    if (prop.id === 'f4lib_knight' && unlockedFlags.has('secret_knight_chamber')) {
      continue;
    }
    const rx1 = prop.x * TILE_SIZE + 2;
    const ry1 = prop.y * TILE_SIZE + 2;
    const rx2 = (prop.x + prop.w) * TILE_SIZE - 2;
    const ry2 = (prop.y + prop.h) * TILE_SIZE - 2;
    if (cx > rx1 && cx < rx2 && cy > ry1 && cy < ry2) {
      return true;
    }
  }
  return false;
}

/**
 * Checks unobstructed line of sight inside a room against solid props.
 * Used for smart Hard/Nightmare vision and BFS path string-pulling.
 */
export function hasRoomLineOfSight(
  roomId: RoomId,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  unlockedFlags: Set<string>,
  margin = 6
): boolean {
  const room = ROOMS[roomId];
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist < 10) return true;

  const steps = Math.max(2, Math.ceil(dist / 14));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;

    if (
      px < TILE_SIZE + 4 ||
      px > (room.width - 1) * TILE_SIZE - 4 ||
      py < TILE_SIZE + 4 ||
      py > (room.height - 1) * TILE_SIZE - 4
    ) {
      return false;
    }
    if (isTileInCutout(room, Math.floor(px / TILE_SIZE), Math.floor(py / TILE_SIZE))) {
      return false;
    }

    for (const prop of room.props) {
      if (!prop.solid) continue;
      if (prop.id === 'f4lib_knight' && unlockedFlags.has('secret_knight_chamber')) {
        continue;
      }
      const rx1 = prop.x * TILE_SIZE + margin;
      const ry1 = prop.y * TILE_SIZE + margin;
      const rx2 = (prop.x + prop.w) * TILE_SIZE - margin;
      const ry2 = (prop.y + prop.h) * TILE_SIZE - margin;
      if (px > rx1 && px < rx2 && py > ry1 && py < ry2) {
        return false;
      }
    }
  }
  return true;
}

function findNearestWalkableTile(
  roomId: RoomId,
  tx: number,
  ty: number,
  unlockedFlags: Set<string>
): { tx: number; ty: number } {
  const room = ROOMS[roomId];
  const clampedX = Math.max(1, Math.min(room.width - 2, tx));
  const clampedY = Math.max(1, Math.min(room.height - 2, ty));
  if (!isTileBlockedForStalker(roomId, clampedX, clampedY, unlockedFlags)) {
    return { tx: clampedX, ty: clampedY };
  }

  for (let r = 1; r <= 4; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = clampedX + dx;
        const ny = clampedY + dy;
        if (
          nx >= 1 &&
          nx <= room.width - 2 &&
          ny >= 1 &&
          ny <= room.height - 2 &&
          !isTileBlockedForStalker(roomId, nx, ny, unlockedFlags)
        ) {
          return { tx: nx, ty: ny };
        }
      }
    }
  }
  return { tx: clampedX, ty: clampedY };
}

/**
 * Tile BFS + line-of-sight string pulling inside a room so the Stalker
 * reliably navigates around desks, bookshelves, fountains, boilers, and seats.
 */
export function computeRoomSteerTarget(
  roomId: RoomId,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  unlockedFlags: Set<string>
): { x: number; y: number } {
  if (hasRoomLineOfSight(roomId, fromX, fromY, toX, toY, unlockedFlags, 8)) {
    return { x: toX, y: toY };
  }

  const room = ROOMS[roomId];
  const start = findNearestWalkableTile(
    roomId,
    Math.floor(fromX / TILE_SIZE),
    Math.floor(fromY / TILE_SIZE),
    unlockedFlags
  );
  const goal = findNearestWalkableTile(
    roomId,
    Math.floor(toX / TILE_SIZE),
    Math.floor(toY / TILE_SIZE),
    unlockedFlags
  );

  if (start.tx === goal.tx && start.ty === goal.ty) {
    return { x: toX, y: toY };
  }

  const w = room.width;
  const h = room.height;
  const total = w * h;
  const parent = new Int32Array(total).fill(-1);
  const visited = new Uint8Array(total);
  const queue: number[] = [];

  const startIdx = start.ty * w + start.tx;
  const goalIdx = goal.ty * w + goal.tx;
  visited[startIdx] = 1;
  queue.push(startIdx);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];

  let found = false;
  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    if (curr === goalIdx) {
      found = true;
      break;
    }
    const cx = curr % w;
    const cy = Math.floor(curr / w);

    for (let i = 0; i < dirs.length; i++) {
      const [dx, dy] = dirs[i];
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx <= 0 || ny <= 0 || nx >= w - 1 || ny >= h - 1) continue;
      const nIdx = ny * w + nx;
      if (visited[nIdx]) continue;
      if (isTileBlockedForStalker(roomId, nx, ny, unlockedFlags)) continue;
      // Prevent diagonal corner clipping through solid furniture corners
      if (
        dx !== 0 &&
        dy !== 0 &&
        (isTileBlockedForStalker(roomId, cx + dx, cy, unlockedFlags) ||
          isTileBlockedForStalker(roomId, cx, cy + dy, unlockedFlags))
      ) {
        continue;
      }
      visited[nIdx] = 1;
      parent[nIdx] = curr;
      queue.push(nIdx);
    }
  }

  if (!found) {
    return { x: toX, y: toY };
  }

  const path: { x: number; y: number }[] = [];
  let trace = goalIdx;
  while (trace !== -1 && trace !== startIdx) {
    const px = (trace % w) * TILE_SIZE + TILE_SIZE / 2;
    const py = Math.floor(trace / w) * TILE_SIZE + TILE_SIZE / 2;
    path.push({ x: px, y: py });
    trace = parent[trace];
  }
  path.reverse();

  if (path.length === 0) {
    return { x: toX, y: toY };
  }

  // String-pulling: head toward farthest directly visible node on the path
  for (let i = path.length - 1; i >= 0; i--) {
    if (hasRoomLineOfSight(roomId, fromX, fromY, path[i].x, path[i].y, unlockedFlags, 8)) {
      return path[i];
    }
  }

  return path[0];
}

export interface RoomStepResult {
  nextRoom: RoomId;
  distanceRooms: number;
  spawnX: number;
  spawnY: number;
  doorUsed?: RoomDoor;
}

/**
 * Finds the shortest room-to-room path on the school map graph using currently
 * accessible doors (respecting safe rooms, secret rooms, and locked doors).
 */
export function findNextRoomStep(
  fromRoom: RoomId,
  toRoom: RoomId,
  unlockedFlags: Set<string>,
  isSafeRoom: (id: RoomId) => boolean
): RoomStepResult | null {
  if (fromRoom === toRoom || isSafeRoom(toRoom) || isStalkerForbiddenRoom(toRoom)) {
    return null;
  }

  const visited = new Set<RoomId>([fromRoom]);
  const parent = new Map<RoomId, { prev: RoomId; door: RoomDoor }>();
  const queue: RoomId[] = [fromRoom];

  let found = false;
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === toRoom) {
      found = true;
      break;
    }

    const room = ROOMS[curr];
    for (const door of room.doors) {
      if (door.secretFlag && !unlockedFlags.has(door.secretFlag)) continue;
      if (door.lockedBy && !unlockedFlags.has(door.id)) continue;
      if (door.id === 'ls_f3_to_f4' && !unlockedFlags.has('ls_past_revealed')) continue;
      if (door.id === 'ls_f4_to_f5' && !unlockedFlags.has('ls_f4_code_unlocked')) continue;
      if (door.id === 'ls_f5_to_f6' && !unlockedFlags.has('ls_f5_to_f6_open')) continue;
      if (door.id === 'ls_f7_to_f8' && !unlockedFlags.has('ls_f7_solved')) continue;
      if (door.id === 'ls_f16_to_f17' && !unlockedFlags.has('ls_f16_solved')) continue;
      if (door.id === 'es2_boiler_to_archive' && !unlockedFlags.has('es2_boiler_solved')) continue;
      if (door.id === 'es2_boiler_to_janitor' && !unlockedFlags.has('es2_boiler_solved')) continue;
      if (door.id === 'es2_f2_to_f3_trap') continue;
      if (door.id === 'es4_f4_to_atrium' && !unlockedFlags.has('es4_escape_opened')) continue;
      if (door.id === 'fg_foyer_to_lair' && !unlockedFlags.has('fg_lair_unlocked')) continue;
      if (door.id === 'wl_foyer_to_sanctum' && !unlockedFlags.has('wl_sanctum_unlocked')) continue;
      const next = door.targetRoom;
      if (visited.has(next)) continue;
      if (isSafeRoom(next) || isStalkerForbiddenRoom(next)) continue;
      visited.add(next);
      parent.set(next, { prev: curr, door });
      queue.push(next);
    }
  }

  if (!found) return null;

  let hops = 0;
  let curr = toRoom;
  let firstEdge: { prev: RoomId; door: RoomDoor } | undefined;
  while (curr !== fromRoom) {
    const edge = parent.get(curr);
    if (!edge) return null;
    hops += 1;
    if (edge.prev === fromRoom) {
      firstEdge = edge;
      break;
    }
    curr = edge.prev;
  }

  if (!firstEdge) return null;
  const d = firstEdge.door;
  return {
    nextRoom: d.targetRoom,
    distanceRooms: hops,
    spawnX: d.targetX * TILE_SIZE + TILE_SIZE / 2,
    spawnY: d.targetY * TILE_SIZE + TILE_SIZE / 2,
    doorUsed: d,
  };
}

/**
 * Finds a doorway in `roomId` that connects toward `targetRoom` (used so the Stalker
 * physically walks to a doorway before exiting, or enters from a real doorway).
 */
export function findDoorPointTowardRoom(
  fromRoom: RoomId,
  toRoom: RoomId,
  unlockedFlags: Set<string>,
  isSafeRoom: (id: RoomId) => boolean
): { x: number; y: number; nextRoom: RoomId } | null {
  const step = findNextRoomStep(fromRoom, toRoom, unlockedFlags, isSafeRoom);
  if (!step || !step.doorUsed) return null;
  const d = step.doorUsed;
  return {
    x: (d.x + d.w / 2) * TILE_SIZE,
    y: (d.y + d.h / 2) * TILE_SIZE,
    nextRoom: step.nextRoom,
  };
}

/**
 * Picks the best locker prop in `roomId` to search near `(refX, refY)`,
 * skipping lockers already checked during this search sweep.
 */
export function findLockerToInspect(
  roomId: RoomId,
  refX: number,
  refY: number,
  checkedIds: Set<string>,
  maxRadius = 9999
): { prop: WorldProp; standX: number; standY: number; dist: number } | null {
  const room = ROOMS[roomId];
  let best: { prop: WorldProp; standX: number; standY: number; dist: number } | null = null;

  for (const prop of room.props) {
    if (prop.interactId !== 'hide_locker') continue;
    if (checkedIds.has(prop.id)) continue;

    const cx = (prop.x + prop.w / 2) * TILE_SIZE;
    const cy = (prop.y + prop.h / 2) * TILE_SIZE;
    const dist = Math.hypot(cx - refX, cy - refY);
    if (dist > maxRadius) continue;

    // Pick a walkable stand tile adjacent to the locker
    const candidates = [
      { x: cx, y: (prop.y - 0.6) * TILE_SIZE },
      { x: cx, y: (prop.y + prop.h + 0.6) * TILE_SIZE },
      { x: (prop.x - 0.6) * TILE_SIZE, y: cy },
      { x: (prop.x + prop.w + 0.6) * TILE_SIZE, y: cy },
    ];

    let standX = cx;
    let standY = cy;
    let foundStand = false;
    for (const c of candidates) {
      const tx = Math.floor(c.x / TILE_SIZE);
      const ty = Math.floor(c.y / TILE_SIZE);
      if (
        tx >= 1 &&
        tx <= room.width - 2 &&
        ty >= 1 &&
        ty <= room.height - 2 &&
        !isTileBlockedForStalker(roomId, tx, ty, new Set())
      ) {
        standX = c.x;
        standY = c.y;
        foundStand = true;
        break;
      }
    }
    if (!foundStand) continue;

    if (!best || dist < best.dist) {
      best = { prop, standX, standY, dist };
    }
  }

  return best;
}
