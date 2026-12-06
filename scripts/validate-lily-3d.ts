import { ROOMS } from '../src/game/worldData';
import { canLilyBookOccupy, collectLilyBook, findLilyBookSpot, LILY_BATTERY_ROOMS, LILY_BOOK_ROOMS, LILY_BOOK_TOTAL } from '../src/game/lily3dData';
import type { RoomId } from '../src/types/game';

const failures: string[] = [];
const root: RoomId = 'atrium';
const distances = new Map<RoomId, number>([[root, 0]]);
const queue: RoomId[] = [root];

while (queue.length) {
  const roomId = queue.shift()!;
  for (const door of ROOMS[roomId].doors) {
    if (!ROOMS[door.targetRoom]) {
      failures.push(`${roomId}.${door.id} points to missing room ${door.targetRoom}.`);
      continue;
    }
    if (!distances.has(door.targetRoom)) {
      distances.set(door.targetRoom, distances.get(roomId)! + 1);
      queue.push(door.targetRoom);
    }
  }
}

if (LILY_BOOK_ROOMS.length !== LILY_BOOK_TOTAL) failures.push(`Expected ${LILY_BOOK_TOTAL} book rooms; found ${LILY_BOOK_ROOMS.length}.`);
if (new Set(LILY_BOOK_ROOMS).size !== LILY_BOOK_TOTAL) failures.push('Book room list contains duplicates.');

const requiredFloors = [1, 2, 3, 4, 5, 6];
const floorCounts = new Map<number, number>();
let farthestBookDistance = 0;
let distinctPlacementsAcrossSeeds = 0;

for (const roomId of LILY_BOOK_ROOMS) {
  const room = ROOMS[roomId];
  if (!room) {
    failures.push(`Book room ${roomId} is missing from the canonical school map.`);
    continue;
  }
  const distance = distances.get(roomId);
  if (distance === undefined) failures.push(`${roomId} is not door-reachable from the atrium.`);
  else farthestBookDistance = Math.max(farthestBookDistance, distance);

  if (room.floor === undefined) failures.push(`${roomId} has no floor assignment, so progression cannot be measured.`);
  else floorCounts.set(room.floor, (floorCounts.get(room.floor) ?? 0) + 1);

  const solids = room.props.filter((prop) => prop.solid);
  const samples = [0, 0.2, 0.4, 0.6, 0.8, 0.999];
  const placements = samples.map((seed) => findLilyBookSpot(room, solids, () => seed));
  for (const spot of placements) {
    const x = (spot.x - room.width / 2) * 0.62;
    const z = (spot.y - room.height / 2) * 0.62;
    if (!canLilyBookOccupy(room, solids, x, z)) failures.push(`${roomId} generated a book spot intersecting a prop, wall, or floor void.`);
  }
  distinctPlacementsAcrossSeeds += new Set(placements.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`)).size;
}

for (const floor of requiredFloors) {
  if (!floorCounts.has(floor)) failures.push(`No collectible book is placed on floor ${floor}.`);
}
if (LILY_BATTERY_ROOMS.length !== new Set(LILY_BATTERY_ROOMS).size) failures.push('Battery placement list contains duplicate rooms.');
for (const roomId of LILY_BATTERY_ROOMS) {
  if (LILY_BOOK_ROOMS.includes(roomId)) failures.push(`${roomId} has both a book and a flashlight battery; their pickups would overlap.`);
  const room = ROOMS[roomId];
  if (!room || !distances.has(roomId)) failures.push(`Battery room ${roomId} is not reachable from the atrium.`);
  else {
    const spot = findLilyBookSpot(room, room.props.filter((prop) => prop.solid), () => 0.5);
    const x = (spot.x - room.width / 2) * 0.62;
    const z = (spot.y - room.height / 2) * 0.62;
    if (!canLilyBookOccupy(room, room.props.filter((prop) => prop.solid), x, z)) failures.push(`${roomId} has no collision-free battery spot.`);
  }
}
if (farthestBookDistance < 5) failures.push(`Book route is too concentrated near the atrium (farthest room is ${farthestBookDistance} doors away).`);
if (distinctPlacementsAcrossSeeds < LILY_BOOK_TOTAL * 2) failures.push('Book locations do not vary enough between repeated runs.');

const collectedBooks = new Set<string>();
let collectedCount = 0;
for (let index = 1; index <= LILY_BOOK_TOTAL; index++) {
  const action = `lily_book_${String(index).padStart(2, '0')}`;
  const result = collectLilyBook(collectedBooks, action, collectedCount);
  if (!result.added || result.count !== index || result.complete !== (index === LILY_BOOK_TOTAL)) {
    failures.push(`Book ${index} did not advance the expected collect/escape state.`);
  }
  collectedCount = result.count;
}
const duplicate = collectLilyBook(collectedBooks, 'lily_book_01', collectedCount);
const malformed = collectLilyBook(collectedBooks, 'lily_book_15', collectedCount);
if (duplicate.added || duplicate.count !== LILY_BOOK_TOTAL || !duplicate.complete) failures.push('Collecting the same book twice changed progress.');
if (malformed.added || malformed.count !== LILY_BOOK_TOTAL) failures.push('An unknown book ID changed progress.');

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  const distribution = requiredFloors.map((floor) => `F${floor}: ${floorCounts.get(floor)}`).join(' · ');
  console.log(`Validated Lily survival gameplay: ${LILY_BOOK_TOTAL} reachable books across six floors (${distribution}), routes up to ${farthestBookDistance} doors from the atrium, safe and varied placement in every room.`);
}
