import { ROOMS } from '../src/game/worldData';

const errors: string[] = [];
const roomEntries = Object.entries(ROOMS);

for (const [roomId, room] of roomEntries) {
  if (room.width <= 0 || room.height <= 0) errors.push(`${roomId}: room dimensions must be positive`);
  if (room.spawnX < 0 || room.spawnY < 0 || room.spawnX >= room.width || room.spawnY >= room.height) {
    errors.push(`${roomId}: spawn (${room.spawnX}, ${room.spawnY}) is outside the room`);
  }

  for (const [index, zone] of (room.floorZones ?? []).entries()) {
    if (
      zone.w <= 0 || zone.h <= 0 || zone.x < 0 || zone.y < 0 ||
      zone.x + zone.w > room.width || zone.y + zone.h > room.height
    ) {
      errors.push(`${roomId}: floor zone ${index} is outside room bounds`);
    }
  }

  const entities = [...room.doors, ...room.props];
  const ids = new Set<string>();
  for (const entity of entities) {
    if (ids.has(entity.id)) errors.push(`${roomId}: duplicate door/prop id "${entity.id}"`);
    ids.add(entity.id);
    if (
      entity.w <= 0 || entity.h <= 0 || entity.x < 0 || entity.y < 0 ||
      entity.x + entity.w > room.width || entity.y + entity.h > room.height
    ) {
      errors.push(`${roomId}: "${entity.id}" is outside room bounds`);
    }
  }

  for (const door of room.doors) {
    const target = ROOMS[door.targetRoom];
    if (!target) {
      errors.push(`${roomId}: "${door.id}" points to missing room "${door.targetRoom}"`);
    } else if (
      door.targetX < 0 || door.targetY < 0 ||
      door.targetX >= target.width || door.targetY >= target.height
    ) {
      errors.push(`${roomId}: "${door.id}" arrival point is outside "${door.targetRoom}"`);
    }
  }
}

// These school secrets are intentionally discoverable through a world prop and
// lead to their matching locked secret-room entrance.
const schoolSecrets = [
  { room: 'teachers_lounge', flag: 'secret_teachers_vault', interaction: 'secret_trigger_teachers' },
  { room: 'computer_lab', flag: 'secret_server_room', interaction: 'secret_trigger_server' },
  { room: 'gymnasium', flag: 'secret_gym_storage', interaction: 'secret_trigger_gym' },
  { room: 'school_bathrooms', flag: 'secret_bathroom_duct', interaction: 'secret_trigger_wc' },
] as const;

for (const secret of schoolSecrets) {
  const room = ROOMS[secret.room];
  const door = room.doors.find((candidate) => candidate.secretFlag === secret.flag);
  const trigger = room.props.find(
    (candidate) => candidate.isSecretTrigger && candidate.interactId === secret.interaction
  );
  if (!door || door.targetRoom !== secret.flag) {
    errors.push(`${secret.room}: missing matching entrance for ${secret.flag}`);
  }
  if (!trigger) errors.push(`${secret.room}: missing trigger for ${secret.flag}`);
}

const courtyard = ROOMS.courtyard;
if (courtyard.width > 28 || courtyard.height > 20) {
  errors.push('courtyard: footprint exceeds the stable 28×20 tile limit');
}

const occupiedCourtyardTiles = new Set<string>();
for (const prop of courtyard.props.filter((candidate) => candidate.solid)) {
  for (let y = Math.floor(prop.y); y < Math.ceil(prop.y + prop.h); y++) {
    for (let x = Math.floor(prop.x); x < Math.ceil(prop.x + prop.w); x++) {
      const key = `${x},${y}`;
      if (occupiedCourtyardTiles.has(key)) {
        errors.push(`courtyard: solid props overlap at tile ${key}`);
      }
      occupiedCourtyardTiles.add(key);
    }
  }
}

const startX = Math.floor(courtyard.spawnX);
const startY = Math.floor(courtyard.spawnY);
const reachable = new Set<string>([`${startX},${startY}`]);
const queue: Array<[number, number]> = [[startX, startY]];
for (let index = 0; index < queue.length; index++) {
  const [x, y] = queue[index];
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
    const nx = x + dx;
    const ny = y + dy;
    const key = `${nx},${ny}`;
    if (
      nx < 0 || ny < 0 || nx >= courtyard.width || ny >= courtyard.height ||
      occupiedCourtyardTiles.has(key) || reachable.has(key)
    ) continue;
    reachable.add(key);
    queue.push([nx, ny]);
  }
}
for (const door of courtyard.doors) {
  let hasReachableThreshold = false;
  for (let y = Math.floor(door.y); y < Math.ceil(door.y + door.h); y++) {
    for (let x = Math.floor(door.x); x < Math.ceil(door.x + door.w); x++) {
      if (reachable.has(`${x},${y}`)) hasReachableThreshold = true;
    }
  }
  if (!hasReachableThreshold) errors.push(`courtyard: door "${door.id}" cannot be reached from spawn`);
}

if (errors.length) {
  console.error(`World-data validation failed (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Validated ${roomEntries.length} rooms: bounds, spawns, door destinations, four school secrets, and courtyard route connectivity.`
  );
}
