import { ROOMS } from '../src/game/worldData';
import {
  THREE_D_MOD_EXIT_CODE,
  THREE_D_MOD_NOTEBOOK_POSITIONS,
  THREE_D_MOD_NOTEBOOK_ROOMS,
} from '../src/components/ThreeDModGame';
import { RoomId } from '../src/types/game';

const notebookRooms = Object.keys(THREE_D_MOD_NOTEBOOK_ROOMS) as RoomId[];
if (notebookRooms.length !== 4 || THREE_D_MOD_EXIT_CODE.length !== 4 || new Set(THREE_D_MOD_EXIT_CODE).size !== 4) {
  throw new Error('The 3D mod must use four unique notebook digits and a four-digit exit code.');
}

const reachable = new Set<RoomId>(['atrium']);
const queue: RoomId[] = ['atrium'];
while (queue.length) {
  const current = queue.shift()!;
  for (const door of ROOMS[current].doors) {
    if (!reachable.has(door.targetRoom)) {
      reachable.add(door.targetRoom);
      queue.push(door.targetRoom);
    }
  }
}

for (const roomId of notebookRooms) {
  const room = ROOMS[roomId];
  const position = THREE_D_MOD_NOTEBOOK_POSITIONS[roomId];
  if (!room || !position) throw new Error(`Notebook placement missing for ${roomId}.`);
  if (!reachable.has(roomId)) throw new Error(`Notebook room ${roomId} cannot be reached from the atrium.`);
  const blockingProp = room.props.find((prop) => prop.solid &&
    Math.abs(position.x - (prop.x + prop.w / 2)) < prop.w / 2 + 0.55 &&
    Math.abs(position.y - (prop.y + prop.h / 2)) < prop.h / 2 + 0.55);
  if (blockingProp) throw new Error(`Notebook in ${roomId} overlaps solid prop ${blockingProp.id}.`);
}

if (!ROOMS.atrium.props.some((prop) => prop.type === 'main_gate')) {
  throw new Error('The 3D mod exit gate is missing from the atrium.');
}
if (!Object.values(ROOMS).some((room) => room.props.some((prop) => prop.isHideSpot || /locker|toilet_stall/.test(prop.type)))) {
  throw new Error('The 3D mod has no data-driven hiding spots.');
}

console.log(`Validated 3D mod: ${Object.keys(ROOMS).length} rooms, ${notebookRooms.length} reachable notebooks, clear placements, exit gate, and hiding spots.`);
