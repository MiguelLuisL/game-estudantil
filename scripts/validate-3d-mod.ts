import { readFileSync } from 'node:fs';
import { ROOMS } from '../src/game/worldData';
import { RoomId } from '../src/types/game';

const requiredStoryProps: Partial<Record<RoomId, string[]>> = {
  atrium: ['main_gate_interact'],
  classroom: ['classroom_teacher_desk'],
  library: ['library_bronze_seal'],
  infirmary: ['infirmary_piano', 'infirmary_hidden_code'],
  lab: ['lab_silver_seal'],
  director: ['director_gold_seal', 'director_floor2_key'],
  f2_corridor: ['f2_end_door_interact'],
  f2_music_archive: ['f2_metronome_puzzle'],
  f3_fountain_hall: ['f3_special_fountain'],
  f3_dormitory: ['f3_dorm_sigil'],
  f3_council_room: ['f3_council_safe_puzzle'],
  f4_observatory: ['f4_obs_puzzle'],
  f4_theater: ['f4_theater_fuse', 'f4_theater_key'],
  f4_library: ['f4_knight_interact'],
  secret_f4_knight: ['past_mirror_enter', 'purification_clue_interact'],
  f5_archive_vault: ['f5_arch_gear1', 'f5_arch_yumo_file'],
  f5_clock_hall: ['f5_clock_vault_interact'],
  f6_belfry: ['f6_belfry_bell'],
  secret_sanctuary: ['sanctuary_altar'],
  past_1984: ['past_act_1', 'past_act_5', 'past_mirror_return'],
  ls_library: ['ls_past_mirror_enter'],
  ls_past_memory: ['ls_past_1', 'ls_past_4', 'ls_past_mirror_return'],
};

// Separate campaign roots, the standalone Lily outdoor chapter, and story-only mirror destinations.
// This exercises the complete canonical catalogue without reconnecting Lily's door-free map.
const entryRooms: RoomId[] = [
  'atrium', 'ls_entrance', 'es_f3_lounge', 'es2_atrium', 'es4_atrium',
  'es5_f2_hall', 'es5_home_upstairs', 'rc_chapel', 'fg_foyer', 'wl_main_foyer',
  'past_1984', 'ls_past_memory', 'courtyard', 'lily_courtyard',
];
const reachable = new Set<RoomId>();
for (const start of entryRooms) {
  if (!ROOMS[start]) throw new Error(`3D chapter entry ${start} does not exist.`);
  const visited = new Set<RoomId>([start]);
  const queue: RoomId[] = [start];
  while (queue.length) {
    const roomId = queue.shift()!;
    for (const door of ROOMS[roomId].doors) {
      if (!ROOMS[door.targetRoom]) throw new Error(`Door ${roomId}:${door.id} points to missing room ${door.targetRoom}.`);
      if (!visited.has(door.targetRoom)) {
        visited.add(door.targetRoom);
        queue.push(door.targetRoom);
      }
    }
  }
  visited.forEach((roomId) => reachable.add(roomId));
}

for (const [roomId, requiredIds] of Object.entries(requiredStoryProps) as [RoomId, string[]][]) {
  const props = ROOMS[roomId]?.props ?? [];
  for (const id of requiredIds) {
    if (!props.some((prop) => prop.interactId === id || prop.id === id || (id === 'main_gate_interact' && prop.type === 'main_gate'))) {
      throw new Error(`Canonical story object ${id} is missing from ${roomId}.`);
    }
  }
  if (!reachable.has(roomId)) throw new Error(`Canonical story room ${roomId} is not reachable from a 3D chapter or story mirror.`);
}

const gameSource = readFileSync(new URL('../src/components/ThreeDModGame.tsx', import.meta.url), 'utf8');
if (!gameSource.includes('if (action && !STORY_PICKUP_ITEMS[action])')) {
  throw new Error('Mapped story pickups are rejected before their collection handler.');
}
const pickupMap = gameSource.match(/const STORY_PICKUP_ITEMS[^=]*= \{([\s\S]*?)\n\};/)?.[1] ?? '';
if (!pickupMap) throw new Error('The story pickup mapping could not be inspected.');
const pickupActions = [...pickupMap.matchAll(/\b([a-zA-Z0-9_]+):\s*'[^']+'/g)].map((match) => match[1]);
const worldPickupActions = new Set(Object.values(ROOMS).flatMap((room) => room.props.map((prop) => prop.interactId).filter((id): id is string => Boolean(id))));
const missingPickupActions = pickupActions.filter((action) => !worldPickupActions.has(action));
if (missingPickupActions.length) throw new Error(`Mapped story pickups do not exist in the canonical map: ${missingPickupActions.join(', ')}.`);

const seals = ['library_bronze_seal', 'lab_silver_seal', 'director_gold_seal'];
if (seals.some((id) => !Object.values(ROOMS).some((room) => room.props.some((prop) => prop.interactId === id)))) {
  throw new Error('The original three seals are not all represented in the 3D story world.');
}
if (!Object.values(ROOMS).some((room) => room.props.some((prop) => prop.isHideSpot))) {
  throw new Error('No hide spots exist in the 3D school.');
}
if (reachable.size !== Object.keys(ROOMS).length) {
  const missing = Object.keys(ROOMS).filter((id) => !reachable.has(id as RoomId));
  throw new Error(`The 3D chapter entrances do not cover the complete original map (${missing.length} rooms remain unreachable): ${missing.join(', ')}.`);
}
console.log(`Validated complete 3D school map: ${reachable.size} canonical rooms, all campaign roots and story mirror rooms, main story locks/puzzles, three Seals, Exit Key chain and hiding spots.`);
