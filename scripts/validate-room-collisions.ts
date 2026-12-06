import { ROOMS, TILE_SIZE } from '../src/game/worldData';
import type { RoomDefinition } from '../src/types/game';

const PLAYER_RADIUS = 13;
const failures: string[] = [];

function isBlockedAt(room: RoomDefinition, tileX: number, tileY: number): string[] {
  const px = tileX * TILE_SIZE + TILE_SIZE / 2;
  const py = tileY * TILE_SIZE + TILE_SIZE / 2;
  const minX = TILE_SIZE + PLAYER_RADIUS;
  const maxX = (room.width - 1) * TILE_SIZE - PLAYER_RADIUS;
  const minY = TILE_SIZE + PLAYER_RADIUS;
  const maxY = (room.height - 1) * TILE_SIZE - PLAYER_RADIUS;

  if (px < minX || px > maxX || py < minY || py > maxY) {
    return ['room boundary'];
  }

  return room.props
    .filter((prop) => {
      if (!prop.solid) return false;
      const left = prop.x * TILE_SIZE + 3;
      const top = prop.y * TILE_SIZE + 3;
      const right = (prop.x + prop.w) * TILE_SIZE - 3;
      const bottom = (prop.y + prop.h) * TILE_SIZE - 3;
      return (
        px + PLAYER_RADIUS > left &&
        px - PLAYER_RADIUS < right &&
        py + PLAYER_RADIUS > top &&
        py - PLAYER_RADIUS < bottom
      );
    })
    .map((prop) => prop.id);
}

for (const room of Object.values(ROOMS)) {
  const blockedSpawn = isBlockedAt(room, room.spawnX, room.spawnY);
  if (blockedSpawn.length > 0) {
    failures.push(`Room spawn ${room.id} (${room.spawnX}, ${room.spawnY}) overlaps: ${blockedSpawn.join(', ')}`);
  }

  const reachable = new Set([`${room.spawnX},${room.spawnY}`]);
  const queue: Array<[number, number]> = [[room.spawnX, room.spawnY]];
  const directions: Array<[number, number]> = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];

  for (let index = 0; index < queue.length; index += 1) {
    const [x, y] = queue[index];
    for (const [dx, dy] of directions) {
      const nextX = x + dx;
      const nextY = y + dy;
      const key = `${nextX},${nextY}`;
      if (reachable.has(key) || isBlockedAt(room, nextX, nextY).length > 0) continue;
      if (
        dx !== 0 && dy !== 0 &&
        (isBlockedAt(room, x + dx, y).length > 0 || isBlockedAt(room, x, y + dy).length > 0)
      ) continue;
      reachable.add(key);
      queue.push([nextX, nextY]);
    }
  }

  for (const door of room.doors) {
    const doorApproachable = reachable.has(`${door.x},${door.y}`) ||
      directions.some(([dx, dy]) => reachable.has(`${door.x + dx},${door.y + dy}`));
    if (!doorApproachable) {
      failures.push(`Door ${room.id}.${door.id} is not reachable from its room spawn.`);
    }

    const destination = ROOMS[door.targetRoom];
    if (!destination) {
      failures.push(`Door ${room.id}.${door.id} points to missing room ${door.targetRoom}`);
      continue;
    }

    const blockedArrival = isBlockedAt(destination, door.targetX, door.targetY);
    if (blockedArrival.length > 0) {
      failures.push(
        `Door arrival ${room.id}.${door.id} -> ${destination.id} (${door.targetX}, ${door.targetY}) overlaps: ${blockedArrival.join(', ')}`
      );
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Validated spawn points, door arrivals and exits across ${Object.keys(ROOMS).length} rooms.`);
}
