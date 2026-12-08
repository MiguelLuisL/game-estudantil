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
if (courtyard.width >= 68 || courtyard.height >= 48) {
  errors.push('courtyard: expected a shorter footprint than the former 68×48 layout');
}

if (errors.length) {
  console.error(`World-data validation failed (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Validated ${roomEntries.length} rooms: dimensions, spawns, door/prop bounds, door destinations, four school secret routes, and compact courtyard.`
  );
}
