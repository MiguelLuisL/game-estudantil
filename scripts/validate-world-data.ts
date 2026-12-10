import { countMainStorySecrets, MAIN_STORY_SECRET_IDS, MAIN_STORY_SECRET_TOTAL } from '../src/game/achievements';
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

// The main-story HUD counts every main-campaign secret, including the newer
// school wings. Keep its denominator aligned with the playable triggers.
if (MAIN_STORY_SECRET_TOTAL !== 16) {
  errors.push(`main story: expected 16 HUD secrets, found ${MAIN_STORY_SECRET_TOTAL}`);
}
if (new Set(MAIN_STORY_SECRET_IDS).size !== MAIN_STORY_SECRET_TOTAL) {
  errors.push('main story: HUD secret IDs must be unique');
}
if (countMainStorySecrets([...MAIN_STORY_SECRET_IDS, 'ls_secret_stall']) !== MAIN_STORY_SECRET_TOTAL) {
  errors.push('main story: HUD secret count must ignore secrets from other campaigns');
}

const mainSecretInteraction = (flag: string): string | undefined => {
  if (/^secret_(?:[1-9]|1[01])$/.test(flag)) return `trigger_${flag}`;
  const interactionByFlag: Record<string, string> = {
    secret_wing_cafeteria: 'wing_secret_trigger_main',
    secret_teachers_vault: 'secret_trigger_teachers',
    secret_server_room: 'secret_trigger_server',
    secret_gym_storage: 'secret_trigger_gym',
    secret_bathroom_duct: 'secret_trigger_wc',
  };
  return interactionByFlag[flag];
};

for (const flag of MAIN_STORY_SECRET_IDS) {
  const interactionId = mainSecretInteraction(flag);
  const trigger = interactionId && roomEntries.some(([, room]) =>
    room.props.some((prop) => prop.interactId === interactionId)
  );
  const entrance = roomEntries.some(([, room]) => room.doors.some((door) => door.secretFlag === flag));
  if (!trigger) errors.push(`main story: missing interaction trigger for ${flag}`);
  if (!entrance) errors.push(`main story: missing secret-room entrance for ${flag}`);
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

// The new atrium decorations must remain clear of all entrance thresholds and keep the spawn/routes open.
const atrium = ROOMS.atrium;
const addedAtriumDecorIds = ['atr_water_fountain', 'atr_school_poster'];
const mainGate = atrium.props.find((prop) => prop.id === 'main_gate');
for (const decorId of addedAtriumDecorIds) {
  const decor = atrium.props.find((prop) => prop.id === decorId);
  if (!decor) {
    errors.push(`atrium: missing entrance decoration "${decorId}"`);
    continue;
  }
  for (const door of atrium.doors) {
    const overlaps = decor.x < door.x + door.w && decor.x + decor.w > door.x &&
      decor.y < door.y + door.h && decor.y + decor.h > door.y;
    if (overlaps) errors.push(`atrium: decoration "${decorId}" overlaps door "${door.id}"`);
  }
  if (mainGate && decor.x < mainGate.x + mainGate.w && decor.x + decor.w > mainGate.x &&
      decor.y < mainGate.y + mainGate.h && decor.y + decor.h > mainGate.y) {
    errors.push(`atrium: decoration "${decorId}" overlaps the main gate`);
  }
}
const atriumBlocked = new Set<string>();
for (const prop of atrium.props.filter((candidate) => candidate.solid)) {
  for (let y = Math.floor(prop.y); y < Math.ceil(prop.y + prop.h); y++) {
    for (let x = Math.floor(prop.x); x < Math.ceil(prop.x + prop.w); x++) atriumBlocked.add(`${x},${y}`);
  }
}
const atriumStart = `${atrium.spawnX},${atrium.spawnY}`;
if (atriumBlocked.has(atriumStart)) errors.push('atrium: entrance decorations block the player spawn');
const atriumReachable = new Set<string>([atriumStart]);
const atriumQueue: Array<[number, number]> = [[atrium.spawnX, atrium.spawnY]];
for (let index = 0; index < atriumQueue.length; index++) {
  const [x, y] = atriumQueue[index];
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
    const nx = x + dx;
    const ny = y + dy;
    const key = `${nx},${ny}`;
    if (nx < 0 || ny < 0 || nx >= atrium.width || ny >= atrium.height || atriumBlocked.has(key) || atriumReachable.has(key)) continue;
    atriumReachable.add(key);
    atriumQueue.push([nx, ny]);
  }
}
for (const door of atrium.doors) {
  let accessible = false;
  for (let y = Math.floor(door.y); y < Math.ceil(door.y + door.h); y++) {
    for (let x = Math.floor(door.x); x < Math.ceil(door.x + door.w); x++) {
      if (atriumReachable.has(`${x},${y}`)) accessible = true;
    }
  }
  if (!accessible) errors.push(`atrium: entrance door "${door.id}" is unreachable from spawn`);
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
    `Validated ${roomEntries.length} rooms: bounds, spawns, door destinations, 16 main-story secret routes, and courtyard route connectivity.`
  );
}
