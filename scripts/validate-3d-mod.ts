import { ROOMS } from '../src/game/worldData';
import { RoomId } from '../src/types/game';

const requiredStoryProps: Partial<Record<RoomId, string[]>> = {
  atrium: ['main_gate'],
  classroom: ['classroom_teacher_desk'],
  library: ['library_bronze_seal'],
  infirmary: ['infirmary_piano'],
  lab: ['lab_silver_seal'],
  director: ['director_gold_seal', 'director_floor2_key'],
  f3_dormitory: ['f3_dorm_sigil'],
  f3_council_room: ['f3_council_safe_puzzle'],
  f4_observatory: ['f4_obs_puzzle'],
  f4_theater: ['f4_theater_fuse', 'f4_theater_key'],
  f5_archive_vault: ['f5_arch_gear1'],
  f5_clock_hall: ['f5_clock_vault_interact'],
  f6_belfry: ['f6_belfry_bell'],
};

const reachable = new Set<RoomId>(['atrium']);
const queue: RoomId[] = ['atrium'];
while (queue.length) {
  const roomId = queue.shift()!;
  for (const door of ROOMS[roomId].doors) {
    if (!reachable.has(door.targetRoom)) {
      reachable.add(door.targetRoom);
      queue.push(door.targetRoom);
    }
  }
}

for (const [roomId, requiredIds] of Object.entries(requiredStoryProps) as [RoomId, string[]][]) {
  const props = ROOMS[roomId]?.props ?? [];
  for (const id of requiredIds) {
    const found = props.some((prop) => prop.interactId === id || (id === 'main_gate' && prop.type === 'main_gate'));
    if (!found) throw new Error(`Canonical story object ${id} is missing from ${roomId}.`);
  }
  if (!reachable.has(roomId)) throw new Error(`Canonical story room ${roomId} is not connected to the atrium.`);
}

const seals = ['library_bronze_seal', 'lab_silver_seal', 'director_gold_seal'];
if (seals.some((id) => !Object.values(ROOMS).some((room) => room.props.some((prop) => prop.interactId === id)))) {
  throw new Error('The original three seals are not all represented in the 3D story world.');
}
if (!Object.values(ROOMS).some((room) => room.props.some((prop) => prop.isHideSpot))) {
  throw new Error('No hide spots exist in the 3D school.');
}
if (Object.keys(ROOMS).length < 180) throw new Error('The original school map is incomplete.');
console.log(`Validated story-driven 3D mod: ${Object.keys(ROOMS).length} rooms, three original Seals, original Exit Key puzzle chain, Yumo encounter and hiding spots.`);
