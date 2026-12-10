import { isTileInCutout } from '../src/game/pixelEnvironment';
import { ROOMS } from '../src/game/worldData';
import type { RoomDefinition, RoomId } from '../src/types/game';

const TILE_SIZE = 48;
const PLAYER_RADIUS = 13;
const INTERACTION_DISTANCE = 58;
const GRID_STEP = 12;
const errors: string[] = [];

function report(condition: boolean, message: string): void {
  if (!condition) errors.push(message);
}

function isBlocked(room: RoomDefinition, px: number, py: number): boolean {
  const minX = TILE_SIZE + PLAYER_RADIUS;
  const maxX = (room.width - 1) * TILE_SIZE - PLAYER_RADIUS;
  const minY = TILE_SIZE + PLAYER_RADIUS;
  const maxY = (room.height - 1) * TILE_SIZE - PLAYER_RADIUS;
  if (px < minX || px > maxX || py < minY || py > maxY) return true;

  const txMin = Math.floor((px - PLAYER_RADIUS) / TILE_SIZE);
  const txMax = Math.floor((px + PLAYER_RADIUS) / TILE_SIZE);
  const tyMin = Math.floor((py - PLAYER_RADIUS) / TILE_SIZE);
  const tyMax = Math.floor((py + PLAYER_RADIUS) / TILE_SIZE);
  for (let ty = tyMin; ty <= tyMax; ty++) {
    for (let tx = txMin; tx <= txMax; tx++) {
      if (isTileInCutout(room, tx, ty)) return true;
    }
  }

  return room.props.some((prop) => {
    if (!prop.solid) return false;
    const left = prop.x * TILE_SIZE + 3;
    const right = (prop.x + prop.w) * TILE_SIZE - 3;
    const top = prop.y * TILE_SIZE + 3;
    const bottom = (prop.y + prop.h) * TILE_SIZE - 3;
    return px + PLAYER_RADIUS > left && px - PLAYER_RADIUS < right &&
      py + PLAYER_RADIUS > top && py - PLAYER_RADIUS < bottom;
  });
}

function getReachablePoints(room: RoomDefinition): Array<{ x: number; y: number }> {
  const startX = (room.spawnX + 0.5) * TILE_SIZE;
  const startY = (room.spawnY + 0.5) * TILE_SIZE;
  report(!isBlocked(room, startX, startY), `${room.id}: declared spawn is blocked`);
  if (isBlocked(room, startX, startY)) return [];

  const start = { x: Math.round(startX / GRID_STEP), y: Math.round(startY / GRID_STEP) };
  const queue = [start];
  const visited = new Set([`${start.x},${start.y}`]);
  const minX = Math.ceil((TILE_SIZE + PLAYER_RADIUS) / GRID_STEP);
  const maxX = Math.floor(((room.width - 1) * TILE_SIZE - PLAYER_RADIUS) / GRID_STEP);
  const minY = Math.ceil((TILE_SIZE + PLAYER_RADIUS) / GRID_STEP);
  const maxY = Math.floor(((room.height - 1) * TILE_SIZE - PLAYER_RADIUS) / GRID_STEP);

  for (let index = 0; index < queue.length; index++) {
    const point = queue[index];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const x = point.x + dx;
      const y = point.y + dy;
      const key = `${x},${y}`;
      if (x < minX || x > maxX || y < minY || y > maxY || visited.has(key)) continue;
      if (isBlocked(room, x * GRID_STEP, y * GRID_STEP)) continue;
      visited.add(key);
      queue.push({ x, y });
    }
  }

  return queue.map(({ x, y }) => ({ x: x * GRID_STEP, y: y * GRID_STEP }));
}

function canReachTarget(
  points: Array<{ x: number; y: number }>,
  x: number,
  y: number,
  maxDistance: number,
): boolean {
  return points.some((point) => Math.hypot(point.x - x, point.y - y) < maxDistance);
}

const requiredRoomIds: RoomId[] = [
  'rc_chapel',
  'rc_corridor',
  'rc_library',
  'rc_gym',
  'rc_science_lab',
  'rc_infirmary',
  'rc_pool',
  'rc_rooftop',
  'rc_secret_crypt',
  'rc_secret_archive',
  'rc_secret_boiler',
  'rc_cafeteria',
  'rc_secret_pantry',
  'rc_lounge',
];

const redCurseRooms = requiredRoomIds
  .map((roomId) => ROOMS[roomId])
  .filter((room): room is RoomDefinition => Boolean(room));
for (const roomId of requiredRoomIds) {
  report(Boolean(ROOMS[roomId]), `missing Red Curse room ${roomId}`);
}

const reachableByRoom = new Map<RoomId, Array<{ x: number; y: number }>>();
for (const room of redCurseRooms) {
  const points = getReachablePoints(room);
  reachableByRoom.set(room.id, points);
  for (const door of room.doors) {
    const x = (door.x + door.w / 2) * TILE_SIZE;
    const y = (door.y + door.h / 2) * TILE_SIZE;
    report(
      canReachTarget(points, x, y, INTERACTION_DISTANCE),
      `${room.id}: door ${door.id} cannot be reached from the room spawn`,
    );
  }
}

// Reproduce the reported bounce: enter a room, then let a repeated interaction
// fire once more. A landing point inside any door's 58 px target radius can
// immediately transition again, even if keyboard repeat is unavailable.
let checkedTransitions = 0;
for (const room of redCurseRooms) {
  for (const door of room.doors) {
    if (!door.targetRoom.startsWith('rc_')) continue;
    const destination = ROOMS[door.targetRoom];
    if (!destination) {
      errors.push(`${room.id}: ${door.id} points to missing ${door.targetRoom}`);
      continue;
    }

    checkedTransitions++;
    const arrivalX = (door.targetX + 0.5) * TILE_SIZE;
    const arrivalY = (door.targetY + 0.5) * TILE_SIZE;
    report(
      !isBlocked(destination, arrivalX, arrivalY),
      `${room.id}.${door.id}: arrival in ${destination.id} is blocked`,
    );

    for (const nearbyDoor of destination.doors) {
      const targetX = (nearbyDoor.x + nearbyDoor.w / 2) * TILE_SIZE;
      const targetY = (nearbyDoor.y + nearbyDoor.h / 2) * TILE_SIZE;
      const distance = Math.hypot(arrivalX - targetX, arrivalY - targetY);
      report(
        distance >= INTERACTION_DISTANCE,
        `${room.id}.${door.id}: arrival in ${destination.id} is only ${distance.toFixed(1)} px from ${nearbyDoor.id}; repeated interact can chain a door transition`,
      );
    }
  }
}

// Check that the six body-part pickups and the coffin are present and reachable.
const requiredPickups = [
  ['rc_library', 'rc_pickup_left_arm'],
  ['rc_gym', 'rc_pickup_left_leg'],
  ['rc_science_lab', 'rc_pickup_torso'],
  ['rc_infirmary', 'rc_pickup_right_leg'],
  ['rc_pool', 'rc_pickup_right_arm'],
  ['rc_rooftop', 'rc_pickup_head'],
] as const;

for (const [roomId, interactId] of requiredPickups) {
  const room = ROOMS[roomId];
  const prop = room?.props.find((candidate) => candidate.interactId === interactId);
  report(Boolean(prop?.type === 'rc_body_part_spot'), `${roomId}: missing body-part pickup ${interactId}`);
  if (!prop) continue;
  const points = reachableByRoom.get(roomId) ?? [];
  const x = (prop.x + prop.w / 2) * TILE_SIZE;
  const y = (prop.y + prop.h / 2) * TILE_SIZE;
  const reach = Math.max(prop.w, prop.h) * TILE_SIZE * 0.55 + 38;
  report(canReachTarget(points, x, y, reach), `${roomId}: body-part pickup ${interactId} is unreachable`);
}

const chapel = ROOMS.rc_chapel;
const coffin = chapel?.props.find((prop) => prop.interactId === 'rc_coffin_altar');
report(Boolean(coffin), 'rc_chapel: missing coffin altar interaction');
if (coffin) {
  const points = reachableByRoom.get('rc_chapel') ?? [];
  const x = (coffin.x + coffin.w / 2) * TILE_SIZE;
  const y = (coffin.y + coffin.h / 2) * TILE_SIZE;
  const reach = Math.max(coffin.w, coffin.h) * TILE_SIZE * 0.55 + 38;
  report(canReachTarget(points, x, y, reach), 'rc_chapel: coffin altar is unreachable from the room spawn');
}

// Simulate key-gated room traversal from the Chapel. The two keys must be
// collectible before their respective locked wings, keeping all six pickups reachable.
const reachableRooms = new Set<RoomId>(['rc_chapel']);
const availableKeys = new Set<string>();
let changed = true;
while (changed) {
  changed = false;
  for (const roomId of Array.from(reachableRooms)) {
    const room = ROOMS[roomId];
    for (const prop of room.props) {
      if (prop.interactId === 'rc_pool_key_spot' && !availableKeys.has('rc_pool_key')) {
        availableKeys.add('rc_pool_key');
        changed = true;
      }
      if (prop.interactId === 'rc_rooftop_key_spot' && !availableKeys.has('rc_rooftop_key')) {
        availableKeys.add('rc_rooftop_key');
        changed = true;
      }
    }
    for (const door of room.doors) {
      if (!door.targetRoom.startsWith('rc_') || door.secretFlag) continue;
      if (door.lockedBy && !availableKeys.has(door.lockedBy)) continue;
      if (!reachableRooms.has(door.targetRoom)) {
        reachableRooms.add(door.targetRoom);
        changed = true;
      }
    }
  }
}
for (const [roomId] of requiredPickups) {
  report(reachableRooms.has(roomId), `main route: ${roomId} is not reachable from rc_chapel with the placed keys`);
}
report(checkedTransitions > 0, 'no Red Curse door transitions were checked');

if (errors.length > 0) {
  console.error(`Red Curse validation failed (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Red Curse validated: ${checkedTransitions} door arrivals avoid repeat-transition range; all 14 rooms, six body-part routes, key gates, and coffin approach are playable.`,
  );
}
