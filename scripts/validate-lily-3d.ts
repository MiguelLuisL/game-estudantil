import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ROOMS } from '../src/game/worldData';
import { isVisibleToRaycast } from '../src/game/sceneInteraction';
import { canLilyBookOccupy, collectLilyBook, findLilyBookSpot, findLilyBookSpots, getHunterStepToward, getLilyBreathIntensity, getLilyHunterSpeed, getLilyHunterVisionRange, LILY_BATTERY_IDS, LILY_BATTERY_TOTAL, LILY_BOOK_IDS, LILY_BOOK_ROOM, LILY_BOOK_TOTAL } from '../src/game/lily3dData';
import type { RoomId } from '../src/types/game';

const failures: string[] = [];
const gameSource = readFileSync(new URL('../src/components/ThreeDModGame.tsx', import.meta.url), 'utf8');
const audioSource = readFileSync(new URL('../src/audio/soundEngine.ts', import.meta.url), 'utf8');
const lilyDataSource = readFileSync(new URL('../src/game/lily3dData.ts', import.meta.url), 'utf8');
if (!gameSource.includes('isVisibleToRaycast(h.object, roomGroupState.current)') || !gameSource.includes('game.items.has(targetAction)') || !gameSource.includes('game.items.has(storyItem)')) failures.push('Interaction raycasts do not ignore hidden or already-collected pickup objects.');
if (!gameSource.includes('webglcontextlost') || !gameSource.includes('A atualização 3D foi interrompida') || !gameSource.includes('setWebglErrorReason')) failures.push('The 3D renderer does not surface graphics-context loss and frame-loop errors.');
if (!gameSource.includes('const SCALE = 0.58;') || !lilyDataSource.includes('const WORLD_SCALE = 0.58;')) failures.push('The reduced 3D scale is inconsistent between the world and gameplay collision data.');
const raycastRoot = new THREE.Group();
const raycastParent = new THREE.Group();
const raycastMesh = new THREE.Mesh();
raycastRoot.add(raycastParent); raycastParent.add(raycastMesh);
if (!isVisibleToRaycast(raycastMesh, raycastRoot)) failures.push('Visible pickup meshes are not recognized as interactable.');
raycastParent.visible = false;
if (isVisibleToRaycast(raycastMesh, raycastRoot)) failures.push('Invisible collected pickup meshes still block interaction raycasts.');
if (!gameSource.includes('const startRoom = LILY_BOOK_ROOM;') || !gameSource.includes('const initialRoom = ROOMS[LILY_BOOK_ROOM];')) {
  failures.push('Lily does not start in the courtyard.');
}
if (gameSource.includes('followDistance') || gameSource.includes('logicalCameraPosition')) {
  failures.push('A third-person camera offset is still active.');
}
if (!gameSource.includes('soundEngine.updateLilyBreathing(state.breathIntensity)') || !audioSource.includes('public updateLilyBreathing(proximity: number)')) {
  failures.push('Slow breathing feedback is not connected to the janitor ghost proximity.');
}
if (gameSource.includes('toggleHide') || gameSource.includes('storyCopy.controls')) failures.push('Visible hide/control tips or the locker hide mechanic are still wired into the Lily mode.');
if (gameSource.includes('freeHand') || gameSource.includes('freePalm')) failures.push('A second first-person hand is still rendered beside the flashlight hand.');
if (!gameSource.includes('const moonLight = new THREE.DirectionalLight') || !gameSource.includes('FogExp2(0x080b10, 0.016)')) failures.push('The outdoor 3D scene is missing its subdued moonlight and atmospheric depth fog.');
if (gameSource.includes('night-sky-stars') || gameSource.includes('starPositions')) failures.push('The Lily outdoor sky still renders stars instead of the requested clear night sky.');
if (!gameSource.includes('hemisphere.intensity = 0.27') || !gameSource.includes('ambient.intensity = 0.12') || !gameSource.includes('toneMappingExposure = 0.97')) failures.push('The outdoor lighting lift is missing or exceeds the intended subtle adjustment.');
if (gameSource.includes('object.userData.lilyBook) object.position.y =') || gameSource.includes('object.userData.lilyBattery) object.position.y =')) failures.push('Grounded book and battery props are still bobbing in a visibly artificial way.');
if (!gameSource.includes('soundEngine.playBloodJumpscare()') || !gameSource.includes('prop.hasJumpscare')) failures.push('Courtyard jumpscare audio or proximity triggers are missing.');
const root: RoomId = LILY_BOOK_ROOM;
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

if (LILY_BOOK_IDS.length !== LILY_BOOK_TOTAL) failures.push(`Expected ${LILY_BOOK_TOTAL} unique book IDs; found ${LILY_BOOK_IDS.length}.`);
if (new Set(LILY_BOOK_IDS).size !== LILY_BOOK_TOTAL) failures.push('Book ID list contains duplicates.');
if (distances.size !== 1 || ROOMS[LILY_BOOK_ROOM].doors.length !== 0) failures.push('The outdoor chapter must be a single continuous exterior area with no indoor door routes.');

const courtyard = ROOMS[LILY_BOOK_ROOM];
if (!courtyard) failures.push(`Book room ${LILY_BOOK_ROOM} is missing from the canonical school map.`);
else {
  if (courtyard.width < 65 || courtyard.height < 45) failures.push('The Lily courtyard is not large enough to read as an immersive schoolyard.');
  if (!courtyard.floorZones?.some((zone) => zone.style === 'asphalt' && zone.w >= courtyard.width * 0.9)) failures.push('The schoolyard is missing its broad street/road area.');
  const requiredZones = ['football_pitch', 'pool_water', 'cemetery_grass', 'cemetery_path', 'basketball_court'];
  requiredZones.forEach((style) => { if (!courtyard.floorZones?.some((zone) => zone.style === style)) failures.push(`The continuous school grounds are missing the ${style} area.`); });
  if (courtyard.props.some((prop) => /locker|wardrobe|desk|table|candle_table|pew|plant_dead/i.test(prop.type))) failures.push('The Lily outdoor map still contains indoor lockers, tables, seats, or potted-plant props.');
  if (courtyard.props.filter((prop) => prop.type === 'grave_marker').length < 8 || !courtyard.props.some((prop) => prop.type === 'mausoleum') || courtyard.props.filter((prop) => prop.type === 'grave_fence').length < 4) failures.push('The cemetery is missing realistic rows of graves, a mausoleum, or its perimeter fence.');
  if (courtyard.props.filter((prop) => prop.type === 'football_goal').length < 2 || courtyard.props.filter((prop) => prop.type === 'basketball_hoop').length < 2) failures.push('The football or basketball area is missing its goal/hoop fixtures.');
  const campusPaths = courtyard.floorZones?.filter((zone) => zone.style === 'tile') ?? [];
  if (campusPaths.length < 5) failures.push('The field, pool, cemetery and basketball court lack dedicated paths linking them to the central courtyard.');
  const solids = courtyard.props.filter((prop) => prop.solid);
  const gridColumns = Math.round(courtyard.width * 2) + 1;
  const gridRows = Math.round(courtyard.height * 2) + 1;
  const reachable = new Uint8Array(gridColumns * gridRows);
  const queue = new Int32Array(gridColumns * gridRows);
  const startColumn = Math.round(courtyard.spawnX * 2);
  const startRow = Math.round(courtyard.spawnY * 2);
  const startIndex = startRow * gridColumns + startColumn;
  const canWalk = (column: number, row: number) => {
    const x = column / 2; const y = row / 2;
    return canLilyBookOccupy(courtyard, solids, (x - courtyard.width / 2) * 0.58, (y - courtyard.height / 2) * 0.58);
  };
  let queueRead = 0; let queueWrite = 0;
  if (canWalk(startColumn, startRow)) { reachable[startIndex] = 1; queue[queueWrite++] = startIndex; }
  while (queueRead < queueWrite) {
    const index = queue[queueRead++];
    const column = index % gridColumns; const row = Math.floor(index / gridColumns);
    const neighbors = [column > 0 ? index - 1 : -1, column + 1 < gridColumns ? index + 1 : -1, row > 0 ? index - gridColumns : -1, row + 1 < gridRows ? index + gridColumns : -1];
    for (const neighbor of neighbors) {
      if (neighbor < 0 || reachable[neighbor]) continue;
      const nextColumn = neighbor % gridColumns; const nextRow = Math.floor(neighbor / gridColumns);
      if (!canWalk(nextColumn, nextRow)) continue;
      reachable[neighbor] = 1; queue[queueWrite++] = neighbor;
    }
  }
  const campusTargets = [['football pitch', 20, 16], ['pool', 82, 15], ['cemetery', 20, 55], ['basketball court', 82, 55], ['escape gate approach', 50, 63]] as const;
  for (const [name, targetX, targetY] of campusTargets) {
    let targetReachable = false;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const column = Math.round(targetX * 2) + dx; const row = Math.round(targetY * 2) + dy;
      if (column >= 0 && column < gridColumns && row >= 0 && row < gridRows && reachable[row * gridColumns + column]) targetReachable = true;
    }
    if (!targetReachable) failures.push(`The continuous campus has no collision-free path from spawn to ${name}.`);
  }
  if (!courtyard.props.some((prop) => prop.type === 'street_car') || !courtyard.props.some((prop) => prop.type === 'railing' && prop.y >= 67)) failures.push('The street edge is missing physical roadside obstacles.');
  if (!courtyard.props.some((prop) => prop.interactId === 'lily_escape_gate')) failures.push('The Lily chapter has no distinct outdoor gate escape after book collection.');
  if (!gameSource.includes("if (action === 'lily_escape_gate')") || !gameSource.includes('game.booksCollected < LILY_BOOK_TOTAL')) failures.push('The Lily gate does not enforce the 14-book escape progression.');
  if (solids.length < 35) failures.push(`The expanded schoolyard has too few cover obstacles (${solids.length}).`);
  const scares = courtyard.props.filter((prop) => prop.hasJumpscare);
  if (scares.length < 4) failures.push('The courtyard does not have enough one-shot jumpscare triggers.');
  const scareAreas = new Set(scares.map((prop) => (prop.x + prop.w / 2 >= courtyard.width / 2 ? 1 : 0) + (prop.y + prop.h / 2 >= courtyard.height / 2 ? 2 : 0)));
  if (scareAreas.size < 4) failures.push('Jumpscare triggers are not spread across all four courtyard areas.');
  const samples = [0, 0.1, 0.22, 0.37, 0.5, 0.63, 0.78, 0.91, 0.999];
  const placementSets = samples.map((seed) => findLilyBookSpots(courtyard, solids, LILY_BOOK_TOTAL, () => seed));
  for (const [seedIndex, spots] of placementSets.entries()) {
    if (spots.length !== LILY_BOOK_TOTAL) failures.push(`Seed ${seedIndex} placed ${spots.length}/${LILY_BOOK_TOTAL} books in the courtyard.`);
    const booksPerArea = [0, 0, 0, 0];
    spots.forEach((spot) => { booksPerArea[(spot.x >= courtyard.width / 2 ? 1 : 0) + (spot.y >= courtyard.height / 2 ? 2 : 0)]++; });
    if (booksPerArea.some((count) => count < 3)) failures.push(`Seed ${seedIndex} did not distribute at least three books to every yard area (${booksPerArea.join('/')}).`);
    for (const spot of spots) {
      const x = (spot.x - courtyard.width / 2) * 0.58;
      const z = (spot.y - courtyard.height / 2) * 0.58;
      if (!canLilyBookOccupy(courtyard, solids, x, z)) failures.push(`Seed ${seedIndex} generated a book spot intersecting a prop, wall, or floor void.`);
      if (courtyard.floorZones?.some((zone) => zone.style === 'asphalt' && spot.x >= zone.x && spot.x < zone.x + zone.w && spot.y >= zone.y && spot.y < zone.y + zone.h)) failures.push(`Seed ${seedIndex} placed a book in the road instead of the schoolyard.`);
      const nearestCover = solids.reduce((nearest, prop) => {
        const dx = Math.max(0, Math.abs(spot.x - (prop.x + prop.w / 2)) - prop.w * 0.39);
        const dy = Math.max(0, Math.abs(spot.y - (prop.y + prop.h / 2)) - prop.h * 0.39);
        return Math.min(nearest, Math.hypot(dx, dy) * 0.58);
      }, Number.POSITIVE_INFINITY);
      if (nearestCover > 2.11) failures.push(`Seed ${seedIndex} placed a book out in the open (${nearestCover.toFixed(2)}m from cover).`);
    }
    for (let first = 0; first < spots.length; first++) {
      for (let second = first + 1; second < spots.length; second++) {
        const dx = (spots[first].x - spots[second].x) * 0.58;
        const dz = (spots[first].y - spots[second].y) * 0.58;
        if (Math.hypot(dx, dz) < 0.94) failures.push(`Seed ${seedIndex} placed books too close together (${first + 1}, ${second + 1}).`);
      }
    }
  }
  const distinctSets = new Set(placementSets.map((spots) => spots.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join('|'))).size;
  if (distinctSets < 6) failures.push(`Courtyard book locations do not vary enough between runs (${distinctSets} layouts).`);
}

{
  const start = { x: 0, z: 0 };
  const target = { x: 2, z: 0 };
  const detoured = getHunterStepToward(start, target, 1, (x, z) => !(x > 0.4 && x < 1.5 && Math.abs(z) < 0.35));
  if (detoured.x === start.x && detoured.z === start.z) failures.push('The janitor cannot find a side-step around a blocked direct route.');
  if (Math.hypot(detoured.x - start.x, detoured.z - start.z) > 1.001) failures.push('The janitor collision recovery step exceeded its movement budget.');
  if (Math.hypot(target.x - detoured.x, target.z - detoured.z) >= Math.hypot(target.x - start.x, target.z - start.z)) failures.push('The janitor collision recovery step did not make progress toward the target.');
  const blocked = getHunterStepToward(start, target, 1, () => false);
  if (blocked.x !== start.x || blocked.z !== start.z) failures.push('The janitor moved into a fully blocked location.');
  const flashlightRange = getLilyHunterVisionRange(true, false, false);
  const darkRange = getLilyHunterVisionRange(false, false, false);
  if (darkRange > 2.3 || darkRange >= flashlightRange) failures.push('The janitor can see too far when Lily switches the flashlight off.');
  if (getLilyHunterVisionRange(false, false, true, LILY_BOOK_TOTAL) > 2.3) failures.push('Sprinting or book progress incorrectly exposes Lily at long range in darkness.');
  if (getLilyHunterVisionRange(true, false, true) <= flashlightRange) failures.push('The flashlight-on detection rule no longer increases visibility.');
  const openingChaseSpeed = getLilyHunterSpeed('chasing', 0);
  const lateChaseSpeed = getLilyHunterSpeed('chasing', LILY_BOOK_TOTAL);
  if (openingChaseSpeed < 2.7 || openingChaseSpeed >= 3.05) failures.push('The janitor does not give Lily a fair early-game escape window.');
  if (lateChaseSpeed <= 3.05 || lateChaseSpeed >= 5.15) failures.push('The janitor chase speed is not between walking and sprinting speed.');
  if (getLilyHunterSpeed('searching') >= openingChaseSpeed || getLilyHunterSpeed('stalking') >= getLilyHunterSpeed('searching')) failures.push('The janitor mood speeds do not provide distinct stalking/search/chase phases.');
}

if (LILY_BATTERY_IDS.length !== LILY_BATTERY_TOTAL || new Set(LILY_BATTERY_IDS).size !== LILY_BATTERY_TOTAL) failures.push('Outdoor battery IDs are missing or duplicated.');
const pickupLayout = findLilyBookSpots(courtyard, courtyard.props.filter((prop) => prop.solid), LILY_BOOK_TOTAL + LILY_BATTERY_TOTAL, () => 0.5);
if (pickupLayout.length !== LILY_BOOK_TOTAL + LILY_BATTERY_TOTAL) failures.push('The outdoor map cannot fit all books and flashlight batteries in collision-free cover.');
for (const spot of pickupLayout.slice(LILY_BOOK_TOTAL)) {
  const x = (spot.x - courtyard.width / 2) * 0.58;
  const z = (spot.y - courtyard.height / 2) * 0.58;
  if (!canLilyBookOccupy(courtyard, courtyard.props.filter((prop) => prop.solid), x, z)) failures.push('An outdoor flashlight battery spot intersects a solid prop.');
}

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
if (getLilyBreathIntensity(0) !== 1 || Math.abs(getLilyBreathIntensity(7) - 0.5) > 0.001) failures.push('Ghost proximity does not smoothly intensify Lily’s slow breathing.');
if (getLilyBreathIntensity(14) !== 0 || getLilyBreathIntensity(25) !== 0 || getLilyBreathIntensity(Number.NaN) !== 0) failures.push('Lily’s breathing remains active after the ghost leaves or receives invalid distance.');

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Validated the standalone ${courtyard.width}×${courtyard.height} Lily campus: linked football/pool/basketball/cemetery zones, no chairs or plant props, ${LILY_BOOK_TOTAL} books and ${LILY_BATTERY_TOTAL} cells in cover, realistic night-sky lighting/fog, and gated escape progression.`);
}
