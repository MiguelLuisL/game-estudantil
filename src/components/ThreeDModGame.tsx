import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, Eye, Flashlight, Monitor, Pause, Play, RotateCcw } from 'lucide-react';
import { probeMultiScreenDisplays, useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { DUAL_SCREEN_DEVICE_PRESETS } from '../utils/dualScreenBridge';
import { ROOMS } from '../game/worldData';
import { isVisibleToRaycast } from '../game/sceneInteraction';
import { canLilyBookOccupy, collectLilyBook, findLilyBookSpots, getHunterStepToward, getLilyBreathIntensity, getLilyHunterSpeed, getLilyHunterVisionRange, LILY_BATTERY_IDS, LILY_BATTERY_TOTAL, LILY_BOOK_IDS, LILY_BOOK_ROOM, LILY_BOOK_TOTAL } from '../game/lily3dData';
import { soundEngine } from '../audio/soundEngine';
import { ControlMode, Language, RoomDefinition, RoomId, WorldProp } from '../types/game';
import { TRANSLATIONS } from '../i18n/translations';
import { LILY_3D_TRANSLATIONS } from '../i18n/threeDModTranslations';

interface ThreeDModGameProps {
  language: Language;
  controlMode: ControlMode;
  onBack: () => void;
  playerName: string;
}

const SCALE = 0.58;
const WALL_HEIGHT = 3.25;
const PLAYER_HEIGHT = 1.68;
const doorStateId = (roomId: RoomId, doorId: string) => `${roomId}:${doorId}`;
const STORY_PICKUP_ITEMS: Readonly<Record<string, string>> = {
  classroom_teacher_desk: 'music_key', infirmary_piano: 'lab_key',
  library_bronze_seal: 'bronze_seal', lab_silver_seal: 'silver_seal',
  director_gold_seal: 'gold_seal', director_floor2_key: 'floor2_key',
      f2_easel_3: 'art_pigment', f3_dorm_sigil: 'council_sigil', es2_director_desk: 'es2_f2_key',
  f5_arch_gear1: 'clock_gear_1', f5_arch_yumo_file: 'attic_key',
  secret_1_diary: 'diary_1', secret_2_diary: 'diary_2',
  secret_4_relic: 'foundation_relic', secret_4_diary: 'diary_3',
  ls_cls_nurse_key: 'ls_nurse_key', ls_inf_wing_key: 'ls_wing_key', ls_art_f2_key: 'ls_f2_key',
  es_lib2_key_pickup: 'es_lib_key_1', es2_f3_key_pickup: 'es2_f3_key',
  rc_pool_key_spot: 'rc_pool_key', rc_rooftop_key_spot: 'rc_rooftop_key',
  wl_auditorium_boiler_key: 'wl_auditorium_key',
  secret_11_ribbon: 'yumo_ribbon',
  secret_3_flashlight: 'flashlight_battery', es_sec1_flashlight: 'flashlight_battery_2',
};
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
function disposeMaterial(material: THREE.Material): void {
  material.dispose();
}
const roomPoint = (x: number, y: number, w: number, h: number, room: RoomDefinition) => ({
  x: (x + w / 2 - room.width / 2) * SCALE,
  z: (y + h / 2 - room.height / 2) * SCALE,
});
type DoorSide = 'west' | 'east' | 'north' | 'south' | 'inner';
function doorSide(door: Pick<RoomDefinition['doors'][number], 'x' | 'y' | 'w' | 'h'>, room: RoomDefinition): DoorSide {
  const west = door.x;
  const east = room.width - door.x - door.w;
  const north = door.y;
  const south = room.height - door.y - door.h;
  const horizontal = Math.min(west, east);
  const vertical = Math.min(north, south);
  if (Math.min(horizontal, vertical) > 3.2) return 'inner';
  if (Math.abs(horizontal - vertical) < 0.001) {
    if (door.w > door.h) return north <= south ? 'north' : 'south';
    return west <= east ? 'west' : 'east';
  }
  return horizontal < vertical ? (west < east ? 'west' : 'east') : (north < south ? 'north' : 'south');
}
function doorPoint(door: Pick<RoomDefinition['doors'][number], 'x' | 'y' | 'w' | 'h'>, room: RoomDefinition) {
  const point = roomPoint(door.x, door.y, door.w, door.h, room);
  const side = doorSide(door, room);
  if (side === 'west') point.x = -room.width * SCALE / 2;
  else if (side === 'east') point.x = room.width * SCALE / 2;
  else if (side === 'north') point.z = -room.height * SCALE / 2;
  else if (side === 'south') point.z = room.height * SCALE / 2;
  return point;
}
function intersectsFloorCutout(room: RoomDefinition, x: number, z: number, radius = 0.26): boolean {
  const minX = x / SCALE + room.width / 2 - radius / SCALE;
  const maxX = x / SCALE + room.width / 2 + radius / SCALE;
  const minY = z / SCALE + room.height / 2 - radius / SCALE;
  const maxY = z / SCALE + room.height / 2 + radius / SCALE;
  return Boolean(room.cutoutBlocks?.some((hole) => minX < hole.x + hole.w && maxX > hole.x && minY < hole.y + hole.h && maxY > hole.y));
}
function canHunterOccupy(room: RoomDefinition, solids: WorldProp[], x: number, z: number): boolean {
  return canLilyBookOccupy(room, solids, x, z);
}
type HunterStateForWakeup = {
  hunterActive: boolean; hunterWarmup: number; hunterRoom: RoomId;
  hunterMood: 'stalking' | 'searching' | 'chasing';
};
function queueHunter(state: HunterStateForWakeup, roomId: RoomId, delaySeconds = 6) {
  if (state.hunterActive) return;
  state.hunterRoom = roomId;
  state.hunterWarmup = Math.max(state.hunterWarmup, delaySeconds);
  state.hunterMood = 'stalking';
}
function findHunterSpawn(room: RoomDefinition, solids: WorldProp[], fromX: number, fromZ: number) {
  let best = { x: 0, z: 0, distance: -1 };
  for (const fractionX of [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72]) {
    for (const fractionZ of [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72]) {
      const x = room.width * SCALE / 2 * fractionX;
      const z = room.height * SCALE / 2 * fractionZ;
      if (!canHunterOccupy(room, solids, x, z)) continue;
      const distance = Math.hypot(x - fromX, z - fromZ);
      if (distance > best.distance) best = { x, z, distance };
    }
  }
  return { x: best.x, z: best.z };
}
function findHunterArrivalSpot(room: RoomDefinition, solids: WorldProp[], fromX: number, fromZ: number) {
  let nearest: { x: number; z: number; distance: number } | null = null;
  for (const fractionX of [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72]) {
    for (const fractionZ of [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72]) {
      const x = room.width * SCALE / 2 * fractionX;
      const z = room.height * SCALE / 2 * fractionZ;
      const distance = Math.hypot(x - fromX, z - fromZ);
      if (distance < 2.2 || !canHunterOccupy(room, solids, x, z)) continue;
      if (!nearest || distance < nearest.distance) nearest = { x, z, distance };
    }
  }
  return nearest ?? findHunterSpawn(room, solids, fromX, fromZ);
}
function buildLilyBook(prop: WorldProp, room: RoomDefinition, index: number): THREE.Group {
  const pickup = new THREE.Group();
  pickup.name = prop.id;
  pickup.userData.prop = prop;
  pickup.userData.lilyBook = true;
  const point = roomPoint(prop.x, prop.y, 0, 0, room);
  pickup.position.set(point.x, 0.14, point.z);
  pickup.rotation.y = (index % 5 - 2) * 0.16;
  const cover = new THREE.MeshStandardMaterial({ color: [0x713e39, 0x41556b, 0x74633d, 0x503c5d][index % 4], roughness: 0.78, metalness: 0.04, emissive: 0x261316, emissiveIntensity: 0.18 });
  const pages = new THREE.MeshStandardMaterial({ color: 0xc7b99b, roughness: 0.95 });
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.29), cover);
  spine.position.x = -0.12;
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.19, 0.27), pages);
  block.position.x = 0.02;
  const front = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.3), cover);
  front.position.set(0.02, 0.1, 0);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.3), cover);
  back.position.set(0.02, -0.1, 0);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), new THREE.MeshStandardMaterial({ color: 0x9c8054, metalness: 0.18, roughness: 0.64, emissive: 0x21180c, emissiveIntensity: 0.16 }));
  seal.rotation.x = -Math.PI / 2;
  seal.position.set(0.03, 0.115, 0);
  [spine, block, front, back, seal].forEach((mesh) => {
    mesh.userData.prop = prop;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    pickup.add(mesh);
  });
  return pickup;
}
function buildLilyBattery(prop: WorldProp, room: RoomDefinition, index: number): THREE.Group {
  const pickup = new THREE.Group();
  pickup.name = prop.id;
  pickup.userData.prop = prop;
  pickup.userData.lilyBattery = true;
  const point = roomPoint(prop.x, prop.y, 0, 0, room);
  pickup.position.set(point.x, 0.14, point.z);
  const body = new THREE.MeshStandardMaterial({ color: 0x92855a, emissive: 0x241b0c, emissiveIntensity: 0.16, metalness: 0.48, roughness: 0.46 });
  const cap = new THREE.MeshStandardMaterial({ color: 0x7c8583, metalness: 0.7, roughness: 0.32 });
  const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.34, 10), body);
  cell.rotation.z = Math.PI / 2;
  const positive = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.065, 8), cap);
  positive.rotation.z = Math.PI / 2; positive.position.x = 0.2;
  const negative = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.035, 8), cap);
  negative.rotation.z = Math.PI / 2; negative.position.x = -0.185;
  [cell, positive, negative].forEach((mesh) => { mesh.userData.prop = prop; mesh.castShadow = true; pickup.add(mesh); });
  const glow = new THREE.PointLight(0xbba46e, 0.12, 1.4);
  glow.position.y = 0.2 + (index % 2) * 0.04;
  pickup.add(glow);
  return pickup;
}

const UI: Record<Language, { title: string; subtitle: string; start: string; back: string; inspect: string; run: string; crouch: string; noTarget: string; locked: string; objective: string; escaped: string; caught: string; resume: string; sanity: string; menu: string }> = {
  'pt-PT': { title: 'MALDIÇÃO ESTUDANTIL · 3D', subtitle: 'Academia São Silvestre · 00:00', start: 'Entrar na escola', back: 'Menu principal', inspect: 'Interagir', noTarget: 'Não há nada ao alcance.', locked: 'Está trancado. Procura a chave ou resolve o enigma.', objective: 'Encontra os três Selos e a Chave de Saída escondida no 5.º Piso. Mantém a sanidade.', escaped: 'A decisão foi tomada.', caught: 'A tua mente cedeu à maldição.', resume: 'Continuar', sanity: 'SANIDADE', menu: 'MENU', run: 'Correr', crouch: 'Agachar' },
  'pt-BR': { title: 'MALDIÇÃO ESTUDANTIL · 3D', subtitle: 'Academia São Silvestre · 00:00', start: 'Entrar na escola', back: 'Menu principal', inspect: 'Interagir', noTarget: 'Não há nada ao alcance.', locked: 'Está trancado. Encontre a chave ou resolva o enigma.', objective: 'Encontre os três Selos e a Chave de Saída escondida no 5.º Piso. Proteja sua sanidade.', escaped: 'A decisão foi tomada.', caught: 'Sua mente cedeu à maldição.', resume: 'Continuar', sanity: 'SANIDADE', menu: 'MENU', run: 'Correr', crouch: 'Agachar' },
  es: { title: 'MALDICIÓN ESTUDIANTIL · 3D', subtitle: 'Academia São Silvestre · 00:00', start: 'Entrar en la escuela', back: 'Menú principal', inspect: 'Interactuar', noTarget: 'No hay nada al alcance.', locked: 'Está cerrado. Busca la llave o resuelve el enigma.', objective: 'Encuentra los tres Sellos y la Llave de Salida del quinto piso. Protege tu cordura.', escaped: 'Has tomado una decisión.', caught: 'La maldición quebró tu mente.', resume: 'Continuar', sanity: 'CORDURA', menu: 'MENÚ', run: 'Correr', crouch: 'Agacharse' },
  fr: { title: 'MALÉDICTION ÉTUDIANTE · 3D', subtitle: 'Académie São Silvestre · 00:00', start: "Entrer dans l'école", back: 'Menu principal', inspect: 'Interagir', noTarget: 'Rien à portée.', locked: 'C’est verrouillé. Cherchez la clé ou résolvez l’énigme.', objective: 'Trouvez les trois Sceaux et la Clé de Sortie du cinquième étage. Préservez votre santé mentale.', escaped: 'Votre décision est prise.', caught: 'La malédiction a brisé votre esprit.', resume: 'Continuer', sanity: 'SANTÉ MENTALE', menu: 'MENU', run: 'Courir', crouch: 'S’accroupir' },
  en: { title: 'STUDENT CURSE · 3D', subtitle: 'São Silvestre Academy · 00:00', start: 'Enter the school', back: 'Main menu', inspect: 'Interact', noTarget: 'Nothing within reach.', locked: 'Locked. Find the key or solve the puzzle.', objective: 'Find the three Seals and the Exit Key hidden on Floor 5. Keep your sanity from breaking.', escaped: 'The choice is yours.', caught: 'The curse broke your mind.', resume: 'Continue', sanity: 'SANITY', menu: 'MENU', run: 'Run', crouch: 'Crouch' },
  it: { title: 'MALEDIZIONE STUDENTESCA · 3D', subtitle: 'Accademia São Silvestre · 00:00', start: 'Entra nella scuola', back: 'Menu principale', inspect: 'Interagisci', noTarget: 'Niente a portata.', locked: 'È chiuso. Cerca la chiave o risolvi l’enigma.', objective: 'Trova i tre Sigilli e la Chiave di Uscita nascosta al quinto piano. Proteggi la tua sanità mentale.', escaped: 'La decisione è presa.', caught: 'La maledizione ha spezzato la tua mente.', resume: 'Continua', sanity: 'SANITÀ', menu: 'MENU', run: 'Corri', crouch: 'Accovacciati' },
  'zh-CN': { title: '学生诅咒 · 3D', subtitle: '圣西尔维斯特学院 · 午夜', start: '进入学校', back: '主菜单', inspect: '互动', noTarget: '附近没有可互动的东西。', locked: '门锁着。寻找钥匙或解开谜题。', objective: '找到三枚封印和藏在五楼的出口钥匙，守住理智。', escaped: '你做出了选择。', caught: '诅咒击溃了你的心智。', resume: '继续', sanity: '理智', menu: '菜单', run: '奔跑', crouch: '蹲下' },
};

function isDescendantOf(object: THREE.Object3D, parent: THREE.Object3D): boolean {
  let current: THREE.Object3D | null = object;
  while (current) { if (current === parent) return true; current = current.parent; }
  return false;
}

function floorColor(style: string): number {
  if (style === 'wood') return 0x403027;
  if (style === 'tile') return 0x41484a;
  if (style === 'stone') return 0x37333a;
  if (style === 'checker') return 0x4c4547;
  if (style === 'carpet_dots') return 0x34242e;
  if (style === 'gym_court') return 0x344037;
  return 0x514943;
}
function propColor(type: string): number {
  if (/blood|curse|crimson|ritual|corpse|stalker|red/i.test(type)) return 0x4a171c;
  if (/window|moon|mirror|glass|fountain|water/i.test(type)) return 0x31505b;
  if (/book|shelf|desk|piano|wood|altar|pew/i.test(type)) return 0x49352b;
  if (/locker|cabinet|safe|metal|grate|gate|vault/i.test(type)) return 0x414347;
  if (/plant|tree|moss/i.test(type)) return 0x334235;
  if (/light|lamp|candle|exit_sign/i.test(type)) return 0x88683a;
  return 0x4b4140;
}
function buildHunter(): THREE.Group {
  const hunter = new THREE.Group();
  hunter.name = '3d-hunter';
  // The silhouette keeps the caretaker's recognizable uniform, but reads as a cold, half-erased ghost.
  const coat = new THREE.MeshStandardMaterial({ color: 0x91a5a7, roughness: 0.98, transparent: true, opacity: 0.43, emissive: 0x426777, emissiveIntensity: 0.42, depthWrite: false });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x74858b, roughness: 1, transparent: true, opacity: 0.32, emissive: 0x273f4a, emissiveIntensity: 0.2, depthWrite: false });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc0d0cf, roughness: 0.96, transparent: true, opacity: 0.5, emissive: 0x4a6973, emissiveIntensity: 0.28, depthWrite: false });
  const leather = new THREE.MeshStandardMaterial({ color: 0x303a40, roughness: 0.96, transparent: true, opacity: 0.64, depthWrite: false });
  const brass = new THREE.MeshStandardMaterial({ color: 0x8b9b98, metalness: 0.32, roughness: 0.58, transparent: true, opacity: 0.48, emissive: 0x324d53, emissiveIntensity: 0.16 });
  const ghostEyes = new THREE.MeshStandardMaterial({ color: 0xa8d7db, emissive: 0x7ec8d2, emissiveIntensity: 0.8, transparent: true, opacity: 0.78, roughness: 0.3 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, scale?: [number, number, number]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    if (scale) mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hunter.add(mesh);
    return mesh;
  };

  // Pivot limbs make the caretaker walk instead of sliding as one rigid mannequin.
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.name = side < 0 ? 'hunter-leg-left' : 'hunter-leg-right'; leg.position.set(side * 0.15, 0.79, 0); hunter.add(leg);
    const trouserMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.48, 4, 8), trousers); trouserMesh.position.y = -0.29; trouserMesh.castShadow = true; leg.add(trouserMesh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.13, 0.37), leather); boot.position.set(0, -0.68, 0.07); boot.castShadow = true; leg.add(boot);
  }
  // Slightly stooped, broad-shouldered work coat—not a flared or ink-like costume.
  add(new THREE.CylinderGeometry(0.31, 0.34, 0.76, 14), coat, 0, 1.17, 0);
  add(new THREE.SphereGeometry(0.31, 12, 10), coat, 0, 1.51, 0, [1.16, 0.48, 0.78]);
  add(new THREE.BoxGeometry(0.055, 0.54, 0.025), brass, 0, 1.19, 0.305);
  for (const y of [1.38, 1.22, 1.06]) add(new THREE.SphereGeometry(0.022, 7, 6), brass, 0, y, 0.32);
  add(new THREE.BoxGeometry(0.62, 0.09, 0.36), leather, 0, 0.8, 0.015);
  add(new THREE.BoxGeometry(0.13, 0.11, 0.04), brass, 0, 0.8, 0.21);

  // Sleeves pivot at the shoulder, keeping hands low and loose while the gait runs.
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.name = side < 0 ? 'hunter-arm-left' : 'hunter-arm-right'; arm.position.set(side * 0.37, 1.47, 0); arm.rotation.z = side * -0.14; hunter.add(arm);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.44, 4, 8), coat); sleeve.position.set(side * 0.045, -0.3, 0); sleeve.castShadow = true; arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), skin); hand.position.set(side * 0.065, -0.61, 0.045); hand.castShadow = true; arm.add(hand);
  }
  // Older male face: temples, nose, subtle grey moustache and shadowed sockets—no mascot eyes.
  add(new THREE.SphereGeometry(0.205, 16, 12), skin, 0, 1.79, 0.005, [0.88, 1.12, 0.88]);
  for (const side of [-1, 1]) {
    add(new THREE.SphereGeometry(0.035, 8, 6), skin, side * 0.19, 1.79, 0.005);
    add(new THREE.SphereGeometry(0.022, 8, 6), ghostEyes, side * 0.078, 1.81, 0.184);
    add(new THREE.BoxGeometry(0.085, 0.025, 0.035), leather, side * 0.078, 1.855, 0.185);
    add(new THREE.SphereGeometry(0.05, 8, 6), skin, side * 0.17, 1.72, -0.015, [0.5, 1, 0.45]);
  }
  const nose = add(new THREE.ConeGeometry(0.045, 0.14, 8), skin, 0, 1.77, 0.2);
  nose.rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.105, 0.018, 0.025), leather, 0, 1.695, 0.18);
  add(new THREE.BoxGeometry(0.12, 0.025, 0.018), skin, 0, 1.67, 0.176);
  // A simple caretaker's cap, part of his uniform rather than a cartoon character feature.
  const cap = new THREE.MeshStandardMaterial({ color: 0x414640, roughness: 1, transparent: true, opacity: 0.88 });
  add(new THREE.SphereGeometry(0.185, 12, 8), cap, 0, 1.965, -0.01, [1, 0.46, 0.92]);
  add(new THREE.CylinderGeometry(0.18, 0.2, 0.045, 12), cap, 0, 1.94, 0);
  add(new THREE.BoxGeometry(0.22, 0.025, 0.12), cap, 0, 1.925, 0.13);

  // A small ring of service keys and a dim old lantern signal his job without extra lore.
  const keyRing = add(new THREE.TorusGeometry(0.055, 0.012, 6, 12), brass, 0.28, 0.76, 0.2);
  keyRing.rotation.x = Math.PI / 2;
  for (let i = 0; i < 2; i++) {
    const key = add(new THREE.TorusGeometry(0.035, 0.009, 5, 10), brass, 0.28 + i * 0.05, 0.69 - i * 0.05, 0.2);
    key.rotation.x = Math.PI / 2;
  }
  add(new THREE.BoxGeometry(0.13, 0.17, 0.12), leather, -0.5, 0.7, 0.1);
  add(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 8), brass, -0.5, 0.86, 0.1);
  const lanternWindow = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.065), new THREE.MeshBasicMaterial({ color: 0xe3b87a, transparent: true, opacity: 0.55 }));
  lanternWindow.position.set(-0.5, 0.7, 0.17);
  hunter.add(lanternWindow);
  const lanternGlow = new THREE.PointLight(0xd7a86a, 0.22, 2.2);
  lanternGlow.position.set(-0.5, 0.7, 0.22);
  hunter.add(lanternGlow);
  // Two faint spectral layers give the ghost a moonlit edge without turning him into a bright target.
  const bodyAura = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x7bb1c2, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }),
  );
  bodyAura.position.y = 1.15; bodyAura.scale.set(0.92, 1.55, 0.72); hunter.add(bodyAura);
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 0.035, 20), new THREE.MeshBasicMaterial({ color: 0x89b9ca, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  aura.position.y = 0.02; hunter.add(aura);
  const spiritLight = new THREE.PointLight(0x73a8bb, 0.34, 4.8, 2.2);
  spiritLight.position.set(0, 1.25, 0.16);
  spiritLight.userData.baseIntensity = 0.34; spiritLight.userData.flicker = true; spiritLight.userData.phase = 7.4;
  hunter.add(spiritLight);
  hunter.visible = false;
  return hunter;
}

const FLOOR_TEXTURES = new Map<string, THREE.CanvasTexture>();
function floorTexture(style: string, repeatX: number, repeatY: number): THREE.CanvasTexture {
  const cacheKey = `${style}:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  let texture = FLOOR_TEXTURES.get(cacheKey);
  if (!texture) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const base = style === 'asphalt' ? '#26292b' : style === 'pool_water' ? '#173e4b' : style === 'football_pitch' ? '#304a34' : style === 'cemetery_grass' ? '#303b32' : style === 'cemetery_path' ? '#3b352d' : style === 'basketball_court' ? '#574c43' : style === 'wood' ? '#382b27' : style === 'tile' || style === 'checker' ? '#424548' : style === 'stone' ? '#383338' : style === 'carpet_dots' ? '#392833' : '#4a403a';
      ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
      let seed = style.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 19);
      const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      if (style === 'wood') {
        for (let y = 0; y <= 256; y += 32) {
          ctx.fillStyle = 'rgba(9,7,7,.32)'; ctx.fillRect(0, y, 256, 2);
          const offset = (y / 32) % 2 ? 0 : 96;
          for (let x = offset; x < 256; x += 192) {
            ctx.fillRect(x, y, 2, 32);
            ctx.strokeStyle = `rgba(115,81,58,${0.06 + random() * 0.1})`; ctx.lineWidth = 1;
            for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + random() * 190, y + 4 + k * 8); ctx.lineTo(x + random() * 190, y + 4 + k * 8); ctx.stroke(); }
          }
        }
      } else if (style === 'tile' || style === 'checker' || style === 'marble') {
        for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) {
          if (style === 'checker' && (x + y) % 128 === 0) { ctx.fillStyle = 'rgba(177,169,157,.07)'; ctx.fillRect(x, y, 64, 64); }
          ctx.strokeStyle = 'rgba(12,12,14,.38)'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, 62, 62);
          ctx.fillStyle = 'rgba(191,186,170,.08)'; ctx.fillRect(x + 5, y + 5, 2, 2);
        }
      } else if (style === 'carpet_dots') {
        for (let y = 8; y < 256; y += 18) for (let x = 8; x < 256; x += 18) { ctx.fillStyle = `rgba(168,139,124,${0.05 + random() * 0.08})`; ctx.fillRect(x, y, 2, 2); }
      } else if (style === 'football_pitch' || style === 'cemetery_grass') {
        for (let i = 0; i < 420; i++) {
          const x = random() * 256; const y = random() * 256;
          ctx.fillStyle = style === 'football_pitch' ? `rgba(155,190,128,${0.025 + random() * 0.07})` : `rgba(87,112,76,${0.025 + random() * 0.06})`;
          ctx.fillRect(x, y, 1 + random() * 3, 1 + random() * 2);
        }
        if (style === 'football_pitch') {
          ctx.strokeStyle = 'rgba(195,205,175,.46)'; ctx.lineWidth = 2; ctx.strokeRect(12, 12, 232, 232);
          ctx.beginPath(); ctx.moveTo(128, 12); ctx.lineTo(128, 244); ctx.stroke();
          ctx.beginPath(); ctx.arc(128, 128, 28, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeRect(12, 78, 38, 100); ctx.strokeRect(206, 78, 38, 100);
        }
      } else if (style === 'basketball_court') {
        ctx.fillStyle = '#51473d'; ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = 'rgba(211,198,171,.54)'; ctx.lineWidth = 2.3;
        ctx.strokeRect(10, 12, 236, 232);
        ctx.beginPath(); ctx.moveTo(128, 12); ctx.lineTo(128, 244); ctx.stroke();
        ctx.beginPath(); ctx.arc(128, 128, 28, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeRect(12, 80, 46, 96); ctx.strokeRect(198, 80, 46, 96);
        ctx.beginPath(); ctx.arc(58, 128, 29, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(198, 128, 29, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(14, 128, 106, -Math.PI / 2, Math.PI / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(242, 128, 106, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
        for (let i = 0; i < 1100; i++) {
          const x = random() * 256; const y = random() * 256;
          ctx.fillStyle = `rgba(${random() > 0.5 ? '207,190,161' : '15,13,12'},${0.012 + random() * 0.035})`;
          ctx.fillRect(x, y, 1 + random() * 2, 1 + random() * 2);
        }
      } else if (style === 'cemetery_path') {
        for (let i = 0; i < 1800; i++) {
          const x = random() * 256; const y = random() * 256;
          const shade = random() > 0.5 ? '171,153,124' : '14,13,12';
          ctx.fillStyle = `rgba(${shade},${0.035 + random() * 0.075})`;
          ctx.beginPath(); ctx.ellipse(x, y, 0.8 + random() * 2.4, 0.55 + random() * 1.8, random() * Math.PI, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(20,18,16,.2)'; ctx.fillRect(0, 3, 256, 2); ctx.fillRect(0, 251, 256, 2);
      } else if (style === 'pool_water') {
        for (let y = 12; y < 256; y += 28) {
          ctx.strokeStyle = `rgba(137,190,201,${0.13 + random() * 0.13})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(64, y - 7, 128, y + 8, 256, y - 2); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(188,199,180,.42)'; ctx.lineWidth = 4; ctx.strokeRect(5, 5, 246, 246);
      } else if (style === 'asphalt') {
        for (let i = 0; i < 90; i++) {
          ctx.fillStyle = `rgba(220,220,205,${0.025 + random() * 0.045})`;
          ctx.fillRect(random() * 256, random() * 256, 1 + random() * 3, 1 + random() * 2);
        }
        ctx.fillStyle = 'rgba(205,190,145,.64)';
        for (let x = 0; x < 256; x += 76) ctx.fillRect(x + 10, 126, 42, 4);
        ctx.fillStyle = 'rgba(205,190,145,.28)';
        ctx.fillRect(0, 16, 256, 2); ctx.fillRect(0, 240, 256, 2);
      }
      for (let i = 0; i < 1500; i++) { ctx.fillStyle = `rgba(${random() > 0.5 ? '255,238,210' : '5,5,7'},${random() * 0.05})`; ctx.fillRect(random() * 256, random() * 256, 2, 2); }
    }
    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    FLOOR_TEXTURES.set(cacheKey, texture);
  }
  texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

let MOON_SURFACE_TEXTURE: THREE.CanvasTexture | null = null;
let MOON_HALO_TEXTURE: THREE.CanvasTexture | null = null;
function moonSurfaceTexture(): THREE.CanvasTexture {
  if (MOON_SURFACE_TEXTURE) return MOON_SURFACE_TEXTURE;
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256;
  const context = canvas.getContext('2d');
  if (context) {
    const base = context.createLinearGradient(0, 0, 0, 256);
    base.addColorStop(0, '#aaa79d'); base.addColorStop(0.52, '#88867e'); base.addColorStop(1, '#6e6d68');
    context.fillStyle = base; context.fillRect(0, 0, 512, 256);
    let seed = 741;
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let crater = 0; crater < 90; crater++) {
      const x = random() * 512; const y = random() * 256; const radius = 2 + random() * 17;
      const shade = context.createRadialGradient(x - radius * 0.25, y - radius * 0.25, 1, x, y, radius);
      shade.addColorStop(0, 'rgba(28,29,29,.16)'); shade.addColorStop(0.68, 'rgba(38,38,37,.09)'); shade.addColorStop(0.86, 'rgba(218,216,205,.12)'); shade.addColorStop(1, 'rgba(35,35,34,.03)');
      context.fillStyle = shade; context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2); context.fill();
    }
    for (let i = 0; i < 5000; i++) {
      const shade = random() > 0.5 ? '13,14,14' : '225,223,213';
      context.fillStyle = `rgba(${shade},${0.018 + random() * 0.045})`;
      context.fillRect(random() * 512, random() * 256, 1 + random() * 2, 1 + random() * 2);
    }
  }
  MOON_SURFACE_TEXTURE = new THREE.CanvasTexture(canvas);
  MOON_SURFACE_TEXTURE.colorSpace = THREE.SRGBColorSpace;
  return MOON_SURFACE_TEXTURE;
}
function moonHaloTexture(): THREE.CanvasTexture {
  if (MOON_HALO_TEXTURE) return MOON_HALO_TEXTURE;
  const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    const halo = context.createRadialGradient(64, 64, 5, 64, 64, 64);
    halo.addColorStop(0, 'rgba(176,193,211,.48)'); halo.addColorStop(0.22, 'rgba(144,164,188,.21)'); halo.addColorStop(0.62, 'rgba(100,123,151,.06)'); halo.addColorStop(1, 'rgba(70,88,112,0)');
    context.fillStyle = halo; context.fillRect(0, 0, 128, 128);
  }
  MOON_HALO_TEXTURE = new THREE.CanvasTexture(canvas);
  MOON_HALO_TEXTURE.colorSpace = THREE.SRGBColorSpace;
  return MOON_HALO_TEXTURE;
}

const WALL_TEXTURES = new Map<string, THREE.CanvasTexture>();
const SIGN_TEXTURES = new Map<string, THREE.CanvasTexture>();
function signTexture(label: string, language: Language): THREE.CanvasTexture {
  const key = `${language}:${label}`;
  const cached = SIGN_TEXTURES.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#26302a'; ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#a28a59'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = '#ded1b3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let fontSize = 26; ctx.font = `600 ${fontSize}px sans-serif`;
    while (ctx.measureText(label.toLocaleUpperCase()).width > 230 && fontSize > 11) { fontSize -= 1; ctx.font = `600 ${fontSize}px sans-serif`; }
    ctx.fillText(label.toLocaleUpperCase(), 128, 32, 230);
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; SIGN_TEXTURES.set(key, texture); return texture;
}
function wallTexture(style: string, repeatX: number, repeatY: number): THREE.CanvasTexture {
  const cacheKey = `${style}:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  let texture = WALL_TEXTURES.get(cacheKey);
  if (!texture) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const plaster = style === 'wood' ? '#73675a' : style === 'tile' ? '#696d6a' : style === 'stone' ? '#625b58' : '#77716a';
      ctx.fillStyle = plaster; ctx.fillRect(0, 0, 256, 256);
      // Faded school wainscoting and a painted dado rail, weathered rather than graphic.
      ctx.fillStyle = 'rgba(39,35,34,.42)'; ctx.fillRect(0, 178, 256, 78);
      ctx.fillStyle = 'rgba(176,158,133,.27)'; ctx.fillRect(0, 174, 256, 5);
      ctx.fillStyle = 'rgba(14,15,16,.22)'; ctx.fillRect(0, 183, 256, 3);
      for (let x = 0; x <= 256; x += 64) {
        ctx.fillStyle = 'rgba(18,19,19,.18)'; ctx.fillRect(x, 188, 2, 68);
        ctx.fillStyle = 'rgba(175,164,145,.07)'; ctx.fillRect(x + 4, 192, 54, 60);
      }
      let seed = style.split('').reduce((sum, char) => sum + char.charCodeAt(0), 73);
      for (let i = 0; i < 1800; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const x = (seed / 4294967296) * 256;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const y = (seed / 4294967296) * 256;
        ctx.fillStyle = `rgba(${y > 178 ? '12,11,11' : '225,217,202'},${0.018 + (seed / 4294967296) * 0.055})`;
        ctx.fillRect(x, y, 1 + (seed % 3), 1 + (seed % 2));
      }
    }
    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    WALL_TEXTURES.set(cacheKey, texture);
  }
  texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

function disposeCachedSceneTextures(): void {
  for (const cache of [FLOOR_TEXTURES, WALL_TEXTURES, SIGN_TEXTURES]) {
    cache.forEach((texture) => texture.dispose());
    cache.clear();
  }
  MOON_SURFACE_TEXTURE?.dispose(); MOON_SURFACE_TEXTURE = null;
  MOON_HALO_TEXTURE?.dispose(); MOON_HALO_TEXTURE = null;
}

function buildProp(prop: WorldProp, room: RoomDefinition, target: THREE.Group) {
  const group = new THREE.Group();
  const p = roomPoint(prop.x, prop.y, prop.w, prop.h, room);
  group.position.set(p.x, 0, p.z);
  group.name = prop.id;
  group.userData.prop = prop;
  const width = Math.max(0.45, prop.w * SCALE * 0.78);
  const depth = Math.max(0.45, prop.h * SCALE * 0.78);
  const type = prop.type.toLowerCase();
  const tall = /locker|bookshelf|shelf|wardrobe|cabinet/.test(type) ? 1.88
    : /desk|table|counter|bed/.test(type) ? 0.78
      : /chair|seat/.test(type) ? 0.9
        : /safe|vault/.test(type) ? 1.22 : 1.05;
  const color = propColor(type);
  const wood = new THREE.MeshStandardMaterial({ color: /desk|wood|book|piano|pew/.test(type) ? 0x48342b : color, roughness: 0.88 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x292d31, metalness: 0.38, roughness: 0.72 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x675848, roughness: 0.8 });
  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, mat = wood) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.prop = prop;
    group.add(mesh);
    return mesh;
  };
  const addSphere = (radius: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.userData.prop = prop;
    group.add(mesh);
    return mesh;
  };
  const addCylinder = (rTop: number, rBottom: number, h: number, x: number, y: number, z: number, mat: THREE.Material, segments = 9) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.prop = prop;
    group.add(mesh);
    return mesh;
  };

  if (/grave_fence/.test(type)) {
    const iron = new THREE.MeshStandardMaterial({ color: 0x202427, metalness: 0.72, roughness: 0.58 });
    const alongX = width >= depth;
    const length = alongX ? width : depth;
    const railGeometry = (height: number, thickness: number) => new THREE.BoxGeometry(alongX ? length : thickness, 0.055, alongX ? thickness : length);
    const topRail = new THREE.Mesh(railGeometry(0.92, 0.065), iron);
    topRail.position.y = 0.94; topRail.castShadow = true; topRail.userData.prop = prop; group.add(topRail);
    const lowerRail = new THREE.Mesh(railGeometry(0.28, 0.045), iron);
    lowerRail.position.y = 0.3; lowerRail.userData.prop = prop; group.add(lowerRail);
    const postCount = Math.max(2, Math.ceil(length / 1.45));
    for (let index = 0; index <= postCount; index++) {
      const along = (index / postCount - 0.5) * length;
      const x = alongX ? along : 0; const z = alongX ? 0 : along;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.08, 0.075), iron);
      post.position.set(x, 0.58, z); post.castShadow = true; post.userData.prop = prop; group.add(post);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 4), iron);
      spike.position.set(x, 1.2, z); spike.castShadow = true; spike.userData.prop = prop; group.add(spike);
      if (index < postCount) {
        const next = ((index + 1) / postCount - 0.5) * length;
        const barCount = Math.max(1, Math.floor((next - along) / 0.32));
        for (let bar = 1; bar < barCount; bar++) {
          const barAlong = along + (next - along) * bar / barCount;
          const picket = new THREE.Mesh(new THREE.BoxGeometry(alongX ? 0.035 : 0.04, 0.55, alongX ? 0.04 : 0.035), iron);
          picket.position.set(alongX ? barAlong : 0, 0.61, alongX ? 0 : barAlong);
          picket.castShadow = true; picket.userData.prop = prop; group.add(picket);
        }
      }
    }
  } else if (/mausoleum|grave_chapel/.test(type)) {
    const stone = new THREE.MeshStandardMaterial({ color: 0x45443e, roughness: 0.94, metalness: 0.03 });
    const cutStone = new THREE.MeshStandardMaterial({ color: 0x5a5850, roughness: 0.9 });
    const crypt = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.98 });
    addBox(width * 0.96, 0.2, depth * 0.92, 0, 0.1, 0, cutStone);
    addBox(width * 0.9, 1.52, depth * 0.78, 0, 0.96, -depth * 0.06, stone);
    addBox(width * 0.43, 1.08, 0.07, 0, 0.73, depth * 0.36, crypt);
    for (const side of [-1, 1]) {
      addBox(0.16, 1.45, 0.19, side * width * 0.27, 0.83, depth * 0.39, cutStone);
      addBox(0.19, 1.64, 0.21, side * width * 0.39, 0.92, depth * 0.36, stone);
    }
    addBox(width * 0.9, 0.18, depth * 0.96, 0, 1.72, 0, cutStone);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(width * 0.72, 0.74, 4), stone);
    roof.rotation.y = Math.PI / 4; roof.position.set(0, 2.14, -depth * 0.02); roof.castShadow = true; roof.userData.prop = prop; group.add(roof);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.07), cutStone);
    cross.position.set(0, 2.68, 0); cross.castShadow = true; cross.userData.prop = prop; group.add(cross);
    addBox(0.25, 0.045, 0.035, 0, 2.58, 0.04, cutStone);
  } else if (/grave_marker/.test(type)) {
    const stone = new THREE.MeshStandardMaterial({ color: 0x55544e, roughness: 0.96 });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 9), new THREE.MeshStandardMaterial({ color: 0x28251f, roughness: 1 }));
    earth.scale.set(1.35, 0.25, 0.94); earth.position.y = 0.11; earth.receiveShadow = true; earth.userData.prop = prop; group.add(earth);
    const base = addBox(width * 0.72, 0.18, depth * 0.55, 0, 0.2, 0, darkMetal);
    base.material = stone;
    const marker = new THREE.Mesh(new THREE.BoxGeometry(width * 0.58, 0.82, 0.15), stone);
    marker.position.set(0, 0.67, 0); marker.castShadow = true; marker.userData.prop = prop; group.add(marker);
    const arch = new THREE.Mesh(new THREE.SphereGeometry(width * 0.29, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), stone);
    arch.position.set(0, 1.08, 0); arch.castShadow = true; arch.userData.prop = prop; group.add(arch);
    addBox(0.24, 0.15, 0.025, 0, 0.62, 0.09, darkMetal);
    addBox(0.045, 0.34, 0.035, 0, 0.7, 0.11, trim);
    addBox(0.22, 0.045, 0.035, 0, 0.79, 0.11, trim);
  } else if (/football_goal/.test(type)) {
    group.rotation.y = prop.x > room.width * 0.2 ? -Math.PI / 2 : Math.PI / 2;
    const frame = new THREE.MeshStandardMaterial({ color: 0xa5a393, metalness: 0.42, roughness: 0.48 });
    const goalWidth = 3.2; const goalHeight = 1.85; const goalDepth = 1.15;
    for (const side of [-1, 1]) addCylinder(0.055, 0.055, goalHeight, side * goalWidth / 2, goalHeight / 2, 0, frame, 8);
    addBox(goalWidth, 0.1, 0.1, 0, goalHeight, 0, frame);
    addBox(0.09, goalHeight, goalDepth, 0, goalHeight / 2, -goalDepth / 2, frame);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(goalWidth, goalHeight), new THREE.MeshBasicMaterial({ color: 0xb3b4a4, transparent: true, opacity: 0.12, side: THREE.DoubleSide, wireframe: true }));
    net.position.set(0, goalHeight / 2, -goalDepth); net.userData.prop = prop; group.add(net);
  } else if (/pool_ladder/.test(type)) {
    const steel = new THREE.MeshStandardMaterial({ color: 0x8b9996, metalness: 0.7, roughness: 0.28 });
    for (const side of [-1, 1]) {
      const rail = addCylinder(0.045, 0.045, 1.45, side * width * 0.27, 0.73, 0, steel, 8);
      rail.rotation.z = side * 0.13;
    }
    for (let step = 0; step < 4; step++) addCylinder(0.035, 0.035, width * 0.5, 0, 0.18 + step * 0.26, 0, steel, 8).rotation.z = Math.PI / 2;
  } else if (/basketball_hoop/.test(type)) {
    group.rotation.y = prop.x > room.width * 0.82 ? -Math.PI / 2 : Math.PI / 2;
    const steel = new THREE.MeshStandardMaterial({ color: 0x55595a, metalness: 0.55, roughness: 0.52 });
    addBox(0.09, 2.7, 0.09, 0, 1.35, 0, steel);
    addBox(0.85, 0.62, 0.08, 0, 2.72, 0.24, new THREE.MeshStandardMaterial({ color: 0x9b9a8c, roughness: 0.65 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16), new THREE.MeshStandardMaterial({ color: 0xb46735, metalness: 0.35, roughness: 0.48 }));
    ring.position.set(0, 2.43, 0.44); ring.rotation.x = Math.PI / 2; ring.userData.prop = prop; group.add(ring);
  } else if (/street_car/.test(type)) {
    const body = new THREE.MeshStandardMaterial({ color: prop.id.endsWith('2') ? 0x343c40 : 0x4a3334, metalness: 0.4, roughness: 0.62 });
    addBox(width * 0.92, 0.62, depth * 0.86, 0, 0.55, 0, body);
    addBox(width * 0.49, 0.43, depth * 0.68, 0, 1.03, 0, darkMetal);
    const glass = new THREE.MeshStandardMaterial({ color: 0x253941, metalness: 0.25, roughness: 0.25 });
    addBox(width * 0.44, 0.31, depth * 0.62, 0, 1.05, 0.02, glass);
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 12), darkMetal);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(side * width * 0.43, 0.3, end * depth * 0.29); wheel.userData.prop = prop; group.add(wheel);
    }
    addBox(0.17, 0.13, 0.055, -width * 0.42, 0.64, depth * 0.44, trim);
    addBox(0.17, 0.13, 0.055, width * 0.42, 0.64, depth * 0.44, trim);
  } else if (/blood|carpet|paper|scattered|circle|stain|handprint/.test(type)) {
    const radius = Math.max(0.3, Math.min(width, depth) * 0.36);
    if (/paper|scattered/.test(type)) {
      const paperMat = new THREE.MeshStandardMaterial({ color: 0xb4a68e, roughness: 1, side: THREE.DoubleSide });
      for (let i = 0; i < 5; i++) {
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.35 + (i % 2) * 0.12, 0.28), paperMat);
        sheet.rotation.x = -Math.PI / 2;
        sheet.rotation.z = (i - 2) * 0.31;
        sheet.position.set((i % 3 - 1) * 0.24, 0.035 + i * 0.002, (Math.floor(i / 3) - 0.5) * 0.2);
        sheet.userData.prop = prop;
        group.add(sheet);
      }
    } else {
      const decal = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), new THREE.MeshBasicMaterial({ color: /blood|stain|handprint/.test(type) ? 0x4b1119 : 0x34282a, transparent: true, opacity: 0.68, side: THREE.DoubleSide }));
      decal.rotation.x = -Math.PI / 2;
      decal.position.y = 0.026;
      group.add(decal);
      if (/carpet/.test(type)) {
        const border = new THREE.Mesh(new THREE.RingGeometry(radius * 0.82, radius, 24), new THREE.MeshBasicMaterial({ color: 0x74604d, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
        border.rotation.x = -Math.PI / 2;
        border.position.y = 0.03;
        group.add(border);
      }
    }
  } else if (/window/.test(type)) {
    const glass = new THREE.MeshStandardMaterial({ color: 0x18303c, emissive: 0x0c1e2b, emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.14 });
    const frame = new THREE.MeshStandardMaterial({ color: 0x393631, roughness: 0.9 });
    addBox(width, 1.42, 0.08, 0, 2.25, 0, glass);
    for (const x of [-width / 2, width / 2]) addBox(0.11, 1.62, 0.16, x, 2.25, 0, frame);
    for (const y of [1.48, 3.03]) addBox(width + 0.12, 0.1, 0.18, 0, y, 0, frame);
    addBox(0.075, 1.42, 0.17, 0, 2.25, 0, frame);
    addBox(width, 0.07, 0.18, 0, 2.25, 0, frame);
  } else if (/locker/.test(type)) {
    const lockerWidth = Math.min(width, 0.72);
    const count = Math.max(1, Math.min(6, Math.round(width / 0.78)));
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * (lockerWidth + 0.04);
      addBox(lockerWidth, Math.min(2.2, tall), 0.72, x, Math.min(1.1, tall / 2), 0, darkMetal);
      addBox(lockerWidth - 0.08, Math.min(2.02, tall - 0.16), 0.035, x, Math.min(1.1, tall / 2), 0.38, new THREE.MeshStandardMaterial({ color: i % 2 ? 0x45494b : 0x363a3d, roughness: 0.8, metalness: 0.2 }));
      for (let vent = 0; vent < 4; vent++) addBox(lockerWidth * 0.46, 0.025, 0.045, x, Math.min(1.1, tall / 2) + 0.48 + vent * 0.08, 0.405, darkMetal);
      addBox(0.035, 0.32, 0.045, x + lockerWidth * 0.27, Math.min(1.1, tall / 2) - 0.13, 0.42, trim);
      addSphere(0.035, x + lockerWidth * 0.27, Math.min(1.1, tall / 2) - 0.22, 0.45, trim);
    }
  } else if (/desk|table|reception|teacher|typewriter|map_table|council_safe|lab_table|candle_table/.test(type)) {
    const tabletop = /lab/.test(type) ? new THREE.MeshStandardMaterial({ color: 0x54685a, roughness: 0.5, metalness: 0.12 }) : wood;
    const topHeight = /reception|council_safe/.test(type) ? 1.05 : 0.78;
    addBox(width, 0.14, depth, 0, topHeight, 0, tabletop);
    const legW = Math.max(0.08, Math.min(0.14, width * 0.08));
    for (const x of [-width * 0.42, width * 0.42]) for (const z of [-depth * 0.38, depth * 0.38]) addBox(legW, topHeight - 0.07, legW, x, topHeight / 2, z, darkMetal);
    addBox(width * 0.72, 0.24, Math.max(0.08, depth * 0.12), 0, topHeight - 0.24, -depth * 0.22, wood);
    addBox(width * 0.22, 0.035, 0.035, 0, topHeight - 0.23, -depth * 0.13, trim);
    if (/candle/.test(type)) {
      addCylinder(0.045, 0.06, 0.32, -width * 0.2, topHeight + 0.22, 0, new THREE.MeshStandardMaterial({ color: 0xe5d6ad }));
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 7), new THREE.MeshBasicMaterial({ color: 0xffad56 }));
      flame.position.set(-width * 0.2, topHeight + 0.45, 0);
      group.add(flame);
      const glow = new THREE.PointLight(0xff8a36, 0.7, 3.6);
      glow.position.set(-width * 0.2, topHeight + 0.6, 0);
      group.add(glow);
    } else if (/desk|teacher/.test(type)) {
      addBox(0.38, 0.045, 0.28, width * 0.22, topHeight + 0.095, 0.02, new THREE.MeshStandardMaterial({ color: 0x796d5a, roughness: 0.96 }));
      addBox(0.035, 0.05, 0.22, -width * 0.2, topHeight + 0.09, 0.1, new THREE.MeshStandardMaterial({ color: 0x9a3130, roughness: 0.92 }));
      addBox(0.045, 0.045, 0.18, -width * 0.12, topHeight + 0.09, 0.1, new THREE.MeshStandardMaterial({ color: 0x374a5e, roughness: 0.92 }));
      if (/computer/.test(type)) {
        const monitor = new THREE.MeshStandardMaterial({ color: 0x22282b, roughness: 0.58, metalness: 0.24 });
        addBox(0.74, 0.5, 0.09, 0, topHeight + 0.42, -depth * 0.24, monitor);
        addBox(0.64, 0.38, 0.025, 0, topHeight + 0.43, -depth * 0.185, new THREE.MeshStandardMaterial({ color: 0x152b36, emissive: 0x163a4a, emissiveIntensity: 0.62, roughness: 0.24 }));
        addBox(0.38, 0.035, 0.17, 0, topHeight + 0.1, depth * 0.16, monitor);
      }
    } else if (/lab/.test(type)) {
      for (let i = 0; i < 3; i++) {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.22, 10), new THREE.MeshPhysicalMaterial({ color: 0x9ab5a0, transparent: true, opacity: 0.45, roughness: 0.16 }));
        jar.position.set(-width * 0.3 + i * width * 0.25, topHeight + 0.18, 0);
        group.add(jar);
        addCylinder(0.075, 0.075, 0.035, -width * 0.3 + i * width * 0.25, topHeight + 0.31, 0, darkMetal);
      }
    }
  } else if (/stairs|staircase|steps/.test(type)) {
    const stairWood = new THREE.MeshStandardMaterial({ color: 0x544235, roughness: 0.94 });
    const riser = new THREE.MeshStandardMaterial({ color: 0x302720, roughness: 0.98 });
    const count = 8;
    const stairWidth = Math.max(1.1, width * 0.92);
    const stairDepth = Math.max(1.8, depth * 0.92);
    const tread = stairDepth / count;
    const rise = /down/.test(type) ? -0.18 : 0.18;
    for (let i = 0; i < count; i++) {
      const stepY = (i + 0.5) * rise;
      const stepZ = -stairDepth / 2 + (i + 0.5) * tread;
      addBox(stairWidth, 0.13, tread + 0.035, 0, stepY, stepZ, stairWood);
      addBox(stairWidth * 0.97, Math.abs(rise) * 0.76, 0.055, 0, stepY - rise * 0.58, stepZ - tread / 2, riser);
    }
    for (const side of [-1, 1]) {
      const rail = addBox(0.07, 0.09, stairDepth, side * stairWidth * 0.48, rise * count + 0.82, 0, darkMetal);
      rail.rotation.x = -Math.atan2(rise * count, stairDepth);
    }
  } else if (/bed|bunk_bed/.test(type)) {
    const frame = new THREE.MeshStandardMaterial({ color: 0x34383a, metalness: 0.38, roughness: 0.68 });
    const mattress = new THREE.MeshStandardMaterial({ color: /bunk/.test(type) ? 0x5b4b4a : 0x77716a, roughness: 0.98 });
    const bedW = Math.max(1.05, width * 0.94);
    const bedD = Math.max(1.8, depth * 0.92);
    for (const level of /bunk/.test(type) ? [0.72, 1.82] : [0.58]) {
      addBox(bedW, 0.13, bedD, 0, level, 0, frame);
      addBox(bedW * 0.94, 0.2, bedD * 0.89, 0, level + 0.16, 0, mattress);
      addBox(bedW * 0.3, 0.16, bedD * 0.18, 0, level + 0.33, -bedD * 0.31, new THREE.MeshStandardMaterial({ color: 0xb6aa99, roughness: 1 }));
      for (const x of [-bedW * 0.43, bedW * 0.43]) for (const z of [-bedD * 0.4, bedD * 0.4]) addBox(0.09, level, 0.09, x, level / 2, z, frame);
    }
    if (/bunk/.test(type)) {
      for (const x of [-bedW * 0.45, bedW * 0.45]) addBox(0.055, 0.62, bedD * 0.8, x, 1.35, 0, frame);
      addBox(bedW, 0.05, bedD * 0.65, 0, 2.02, -bedD * 0.08, frame);
    }
  } else if (/sofa|pouf|stool/.test(type)) {
    const upholstery = new THREE.MeshStandardMaterial({ color: /crimson/.test(type) ? 0x4a2027 : 0x454448, roughness: 0.98 });
    addBox(width, 0.38, depth * 0.72, 0, 0.58, 0, upholstery);
    addBox(width, 0.72, 0.2, 0, 0.92, -depth * 0.34, upholstery);
    for (const x of [-width * 0.45, width * 0.45]) addBox(0.18, 0.38, depth * 0.78, x, 0.7, 0, upholstery);
    for (const x of [-width * 0.36, width * 0.36]) addBox(0.08, 0.24, 0.08, x, 0.12, 0, darkMetal);
  } else if (/janitor_cart/.test(type)) {
    const steel = new THREE.MeshStandardMaterial({ color: 0x3e4849, metalness: 0.48, roughness: 0.52 });
    const bucket = new THREE.MeshStandardMaterial({ color: 0x6c2927, metalness: 0.18, roughness: 0.64 });
    addBox(width * 0.8, 0.18, depth * 0.72, 0, 0.68, 0, steel);
    addBox(width * 0.68, 0.48, depth * 0.62, 0, 0.36, 0, bucket);
    addBox(0.08, 0.75, 0.08, -width * 0.38, 1.12, -depth * 0.28, steel);
    addBox(0.08, 0.75, 0.08, width * 0.38, 1.12, -depth * 0.28, steel);
    addBox(width * 0.84, 0.08, 0.08, 0, 1.48, -depth * 0.28, steel);
    for (const x of [-width * 0.32, width * 0.32]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 12), darkMetal);
      wheel.position.set(x, 0.18, depth * 0.34); wheel.rotation.y = Math.PI / 2; group.add(wheel);
    }
    const mop = addCylinder(0.025, 0.03, 1.55, width * 0.25, 0.9, depth * 0.15, wood, 6);
    mop.rotation.z = -0.18;
    for (let i = 0; i < 5; i++) addBox(0.045, 0.28, 0.04, width * 0.25 + (i - 2) * 0.045, 0.13, depth * 0.15, trim);
  } else if (/computer|server_rack|copier_machine|cash_register|tv_console|vending_machine|rotary_phone|smartphone_prop/.test(type)) {
    const casing = new THREE.MeshStandardMaterial({ color: /server|copier/.test(type) ? 0x33383b : 0x292d31, metalness: 0.28, roughness: 0.62 });
    const screen = new THREE.MeshStandardMaterial({ color: 0x172a32, emissive: /phone|computer|tv/.test(type) ? 0x17384a : 0x080a0b, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.12 });
    if (/phone|smartphone/.test(type)) {
      addBox(width * 0.46, 0.12, depth * 0.82, 0, 0.08, 0, casing);
      addBox(width * 0.39, 0.025, depth * 0.62, 0, 0.1, 0, screen);
    } else if (/computer|server|copier|tv/.test(type)) {
      addBox(width, Math.max(0.9, tall * 0.75), depth * 0.78, 0, Math.max(0.62, tall * 0.4), 0, casing);
      if (/computer/.test(type)) {
        addBox(width * 0.68, 0.52, 0.1, 0, 1.52, depth * 0.24, casing);
        addBox(width * 0.6, 0.4, 0.025, 0, 1.53, depth * 0.3, screen);
        addBox(width * 0.32, 0.035, depth * 0.27, 0, 1.12, depth * 0.2, casing);
      } else if (/server/.test(type)) {
        for (let y = 0.3; y < tall * 0.75; y += 0.25) {
          addBox(width * 0.75, 0.035, 0.04, 0, y, depth * 0.42, darkMetal);
          addBox(0.07, 0.04, 0.025, -width * 0.27, y, depth * 0.45, new THREE.MeshStandardMaterial({ color: 0x4d8b71, emissive: 0x1a5032, emissiveIntensity: 0.8 }));
        }
      } else addBox(width * 0.76, tall * 0.48, 0.04, 0, tall * 0.55, depth * 0.42, screen);
    } else {
      addBox(width, 1.45, depth * 0.8, 0, 0.76, 0, casing);
      addBox(width * 0.77, 0.48, 0.04, 0, 1.12, depth * 0.42, screen);
      addBox(width * 0.52, 0.12, 0.08, 0, 0.18, depth * 0.44, trim);
    }
  } else if (/bathroom_sink|water_fountain|fountain|special_fountain/.test(type)) {
    const porcelain = new THREE.MeshStandardMaterial({ color: /fountain/.test(type) ? 0x56676c : 0x9d9a8c, roughness: 0.34, metalness: 0.12 });
    addBox(width * 0.82, 0.15, depth * 0.7, 0, 0.88, 0, porcelain);
    addBox(width * 0.62, 0.11, depth * 0.5, 0, 0.98, 0, new THREE.MeshStandardMaterial({ color: 0x25383d, roughness: 0.25, metalness: 0.18 }));
    addCylinder(0.035, 0.045, 0.42, 0, 1.17, -depth * 0.22, darkMetal, 8);
    addBox(width * 0.67, 0.08, depth * 0.62, 0, 0.08, 0, porcelain);
  } else if (/railing/.test(type)) {
    const railDepth = Math.max(0.12, Math.min(0.22, depth * 0.24));
    addBox(width, 0.12, Math.max(0.36, depth), 0, 0.08, 0, darkMetal);
    addBox(width, 0.045, railDepth, 0, 0.17, 0, trim);
    const postCount = Math.max(2, Math.floor(width / 1.2));
    for (let i = 0; i <= postCount; i++) addBox(0.07, 0.28, 0.07, -width / 2 + width * i / postCount, 0.14, 0, darkMetal);
  } else if (/chair|seat|pew/.test(type)) {
    const seatW = Math.min(0.72, width * 0.8);
    addBox(seatW, 0.12, Math.max(0.48, depth * 0.7), 0, 0.54, 0, wood);
    addBox(seatW, 0.7, 0.12, 0, 0.88, -depth * 0.27, wood);
    for (const x of [-seatW * 0.38, seatW * 0.38]) for (const z of [-depth * 0.24, depth * 0.24]) addBox(0.075, 0.52, 0.075, x, 0.27, z, darkMetal);
  } else if (/bookshelf|shelf|library/.test(type)) {
    const shelfDepth = Math.min(0.72, depth);
    addBox(width, tall, shelfDepth, 0, tall / 2, 0, wood);
    addBox(width + 0.1, 0.12, shelfDepth + 0.08, 0, 0.1, 0, trim);
    for (let row = 1; row < 5; row++) addBox(width * 0.94, 0.055, shelfDepth * 1.05, 0, tall * row / 5, 0.02, trim);
    const bookColors = [0x71353a, 0x978052, 0x425a64, 0x67604c, 0x523c59, 0x824a2d, 0x3e473c];
    for (let row = 0; row < 4; row++) {
      const count = Math.max(3, Math.floor(width / 0.19));
      for (let i = 0; i < count; i++) {
        const bookW = Math.min(0.17, width / count * 0.74);
        const book = addBox(bookW, 0.3 + ((i * 7 + row) % 4) * 0.055, shelfDepth * 0.55, -width * 0.43 + (i + 0.5) * width * 0.86 / count, tall * (row + 1) / 5 + 0.18, 0.015, new THREE.MeshStandardMaterial({ color: bookColors[(i + row) % bookColors.length], roughness: 0.93 }));
        book.rotation.z = (i % 7 === 0 ? 0.1 : 0);
      }
    }
  } else if (/board|blackboard|chalkboard|poster|portrait|painting|photo|chart|mirror|talisman/.test(type)) {
    const surface = /blackboard|chalkboard/.test(type) ? new THREE.MeshStandardMaterial({ color: 0x202c29, roughness: 0.9 }) : /mirror/.test(type) ? new THREE.MeshStandardMaterial({ color: 0x34414a, metalness: 0.62, roughness: 0.2 }) : new THREE.MeshStandardMaterial({ color: /photo|portrait/.test(type) ? 0x322b2a : 0x554334, roughness: 0.82 });
    const boardHeight = Math.min(1.45, Math.max(0.68, depth * 0.85));
    addBox(width + 0.13, boardHeight + 0.13, 0.14, 0, 2.05, 0, trim);
    addBox(width, boardHeight, 0.07, 0, 2.05, 0.09, surface);
    if (/board|poster|chart/.test(type)) {
      for (let i = 0; i < 4; i++) {
        const paper = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.16, boardHeight * 0.3), new THREE.MeshStandardMaterial({ color: [0xb39d79, 0xa7685b, 0x8c9c8a, 0xc2b58f][i], side: THREE.DoubleSide, roughness: 0.95 }));
        paper.position.set(-width * 0.34 + i * width * 0.22, 2.05 + (i % 2 ? 0.14 : -0.12), 0.14);
        group.add(paper);
      }
    } else if (/blackboard|chalkboard/.test(type)) {
      const chalk = new THREE.Mesh(new THREE.BoxGeometry(width * 0.52, 0.018, 0.02), new THREE.MeshBasicMaterial({ color: 0xb4b7a3 }));
      chalk.position.set(-width * 0.1, 2.26, 0.14);
      group.add(chalk);
      addBox(width * 0.26, 0.08, 0.2, 0, 1.25, 0.14, trim);
    }
  } else if (/plant|tree/.test(type)) {
    const isDeadTree = /dead_tree/.test(type);
    const trunkMat = new THREE.MeshStandardMaterial({ color: isDeadTree ? 0x292623 : 0x43352d, roughness: 0.98 });
    if (isDeadTree) {
      const trunk = addCylinder(0.065, 0.19, 2.8, 0, 1.4, 0, trunkMat, 10);
      trunk.rotation.z = -0.035;
      for (let branch = 0; branch < 7; branch++) {
        const side = branch % 2 ? 1 : -1;
        const height = 0.92 + Math.floor(branch / 2) * 0.42;
        const length = 0.72 + (branch % 3) * 0.17;
        const limb = addCylinder(0.018, 0.062 - Math.floor(branch / 2) * 0.008, length, side * (0.18 + length * 0.24), height + length * 0.18, (branch % 3 - 1) * 0.08, trunkMat, 7);
        limb.rotation.z = side * (0.55 + (branch % 3) * 0.2);
        limb.rotation.x = (branch % 3 - 1) * 0.22;
        if (branch % 2 === 0) {
          const twig = addCylinder(0.008, 0.03, 0.46, side * (0.42 + length * 0.48), height + length * 0.44, 0.12, trunkMat, 6);
          twig.rotation.z = side * -0.62;
        }
      }
      for (const side of [-1, 1]) {
        const root = addCylinder(0.025, 0.09, 0.65, side * 0.22, 0.13, 0, trunkMat, 7);
        root.rotation.z = side * 1.1;
      }
    } else {
      addCylinder(0.07, 0.1, 0.65, 0, 0.58, 0, trunkMat, 10);
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x26362a, roughness: 1 });
      for (let i = 0; i < 8; i++) {
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + (i % 3) * 0.08, 1), leafMat);
        leaf.scale.set(0.9, 1.25, 0.9);
        leaf.position.set(Math.cos(i * Math.PI / 4) * 0.3, 0.92 + (i % 3) * 0.24, Math.sin(i * Math.PI / 4) * 0.3);
        leaf.castShadow = true;
        group.add(leaf);
      }
    }
  } else if (/clock/.test(type)) {
    const body = addBox(Math.min(0.9, width), /grandfather/.test(type) ? 2.25 : 0.68, 0.32, 0, /grandfather/.test(type) ? 1.12 : 2.45, 0, wood);
    body.rotation.y = 0.04;
    const face = new THREE.Mesh(new THREE.CircleGeometry(/grandfather/.test(type) ? 0.26 : 0.25, 20), new THREE.MeshStandardMaterial({ color: 0xb5aa91, roughness: 0.8 }));
    face.position.set(0, /grandfather/.test(type) ? 1.8 : 2.45, 0.18);
    group.add(face);
    addBox(0.025, 0.19, 0.025, 0, /grandfather/.test(type) ? 1.82 : 2.47, 0.21, darkMetal);
    addBox(0.15, 0.025, 0.025, 0.06, /grandfather/.test(type) ? 1.76 : 2.42, 0.21, darkMetal);
    if (/grandfather/.test(type)) addBox(0.13, 0.38, 0.035, 0, 0.7, 0.18, trim);
  } else if (/lamp|light|lantern|exit_sign|fire_cabinet/.test(type)) {
    const emissive = /exit/.test(type) ? 0x103b25 : 0x352519;
    addBox(Math.max(0.4, width * 0.45), 0.18, Math.max(0.3, depth * 0.45), 0, 2.8, 0, new THREE.MeshStandardMaterial({ color: 0x756447, emissive, emissiveIntensity: /exit/.test(type) ? 0.7 : 0.2, roughness: 0.6 }));
    if (/fire/.test(type)) addBox(width * 0.7, 0.7, 0.12, 0, 1.45, 0.28, new THREE.MeshStandardMaterial({ color: 0x6d2523, roughness: 0.65 }));
  } else if (/skeleton|corpse|stalker|guardian/.test(type)) {
    const bone = new THREE.MeshStandardMaterial({ color: /skeleton/.test(type) ? 0xb9ae91 : 0x211a1e, roughness: 0.96 });
    addSphere(0.2, 0, 1.62, 0, bone);
    addCylinder(0.12, 0.17, 0.72, 0, 1.05, 0, bone, 8);
    for (const side of [-1, 1]) {
      const arm = addCylinder(0.055, 0.075, 0.62, side * 0.26, 1.1, 0, bone, 7);
      arm.rotation.z = side * -0.34;
      addCylinder(0.06, 0.09, 0.8, side * 0.1, 0.42, 0, bone, 7);
    }
    if (/skeleton/.test(type)) for (let i = 0; i < 4; i++) addBox(0.28, 0.025, 0.045, 0, 1.25 - i * 0.12, 0.12, bone);
  } else if (/door|gate|vault|cabinet|chest|safe/.test(type)) {
    addBox(width, tall, 0.18, 0, tall / 2, 0, darkMetal);
    addBox(width * 0.82, tall * 0.82, 0.055, 0, tall / 2, 0.12, new THREE.MeshStandardMaterial({ color: /main_gate|gate/.test(type) ? 0x383638 : 0x433b38, roughness: 0.82, metalness: 0.18 }));
    for (let y = 0.25; y < tall - 0.15; y += 0.24) addBox(width * 0.84, 0.028, 0.085, 0, y, 0.16, darkMetal);
    const handle = addSphere(0.055, width * 0.3, tall * 0.48, 0.23, trim);
    if (/vault|clock/.test(type)) {
      const dial = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 7, 20), trim);
      dial.position.set(0, tall * 0.58, 0.21);
      group.add(dial);
    }
    void handle;
  } else if (/jar|specimen|bottle/.test(type)) {
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x7f9a83, transparent: true, opacity: 0.42, roughness: 0.12, transmission: 0.3 });
    addCylinder(0.13, 0.16, 0.48, 0, 0.28, 0, glass, 12);
    addCylinder(0.09, 0.09, 0.06, 0, 0.55, 0, darkMetal, 10);
    const fill = addCylinder(0.105, 0.12, 0.18, 0, 0.18, 0, new THREE.MeshStandardMaterial({ color: 0x5f7663, roughness: 0.3 }));
    void fill;
  } else {
    addBox(width, Math.min(tall, 1.3), Math.min(depth, 1.2), 0, Math.min(tall, 1.3) / 2, 0, wood);
    if (/crate/.test(type)) {
      for (let i = 0; i < 4; i++) addBox(0.06, 0.07, Math.min(depth, 1.2) + 0.03, -width * 0.36 + i * width * 0.24, 0.66, 0, trim);
    }
  }

  if (prop.interactId && /seal|key|gear|exit/.test(prop.interactId)) {
    const pickupColor = /bronze/.test(prop.interactId) ? 0xb8823e : /silver/.test(prop.interactId) ? 0xa5b4c5 : /gold/.test(prop.interactId) ? 0xd7b552 : 0x9a7471;
    const pickup = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 18), new THREE.MeshStandardMaterial({ color: pickupColor, emissive: pickupColor, emissiveIntensity: 0.22, metalness: 0.62, roughness: 0.34 }));
    pickup.position.set(0, 1.1, 0.18);
    pickup.rotation.x = Math.PI / 2;
    pickup.name = `story-pickup-${prop.interactId}`;
    group.add(pickup);
    const glow = new THREE.PointLight(pickupColor, 0.34, 2.1);
    glow.position.set(0, 1.2, 0.2);
    group.add(glow);
  }
  if (prop.isSecretTrigger || /secret|cursed|altar|summoning/.test(type)) {
    const glow = new THREE.PointLight(0xa21d29, 0.42, 2.8);
    glow.position.set(0, 1.3, 0);
    group.add(glow);
  }
  target.add(group);
}

function buildYumo(): THREE.Group {
  const npc = new THREE.Group();
  npc.name = 'yumo-story-character';
  const uniform = new THREE.MeshStandardMaterial({ color: 0x202a37, roughness: 0.85 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0xc6c4bd, roughness: 0.86 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb58e7b, roughness: 0.92 });
  const hair = new THREE.MeshStandardMaterial({ color: 0xbcbcb6, roughness: 0.94 });
  const eyes = new THREE.MeshBasicMaterial({ color: 0x76f2bd });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, scale?: [number, number, number]) => {
    const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z); if (scale) mesh.scale.set(...scale); mesh.castShadow = true; npc.add(mesh); return mesh;
  };
  add(new THREE.CylinderGeometry(0.22, 0.28, 0.78, 8), uniform, 0, 1.15, 0);
  add(new THREE.BoxGeometry(0.16, 0.56, 0.08), shirt, 0, 1.18, 0.19);
  add(new THREE.CylinderGeometry(0.075, 0.11, 0.88, 7), uniform, -0.3, 0.56, 0);
  add(new THREE.CylinderGeometry(0.075, 0.11, 0.88, 7), uniform, 0.3, 0.56, 0);
  add(new THREE.SphereGeometry(0.22, 12, 10), skin, 0, 1.77, 0.02);
  add(new THREE.SphereGeometry(0.235, 12, 8), hair, 0, 1.89, -0.035, [1.02, 0.72, 0.9]);
  add(new THREE.SphereGeometry(0.065, 8, 7), hair, -0.19, 1.68, 0.04, [0.7, 1.75, 0.8]);
  for (const side of [-1, 1]) add(new THREE.SphereGeometry(0.024, 7, 6), eyes, side * 0.078, 1.79, 0.213);
  const anchor = roomPoint(14, 7, 0, 0, ROOMS.f3_lounge);
  npc.position.set(anchor.x, 0, anchor.z);
  return npc;
}

function buildRoom(scene: THREE.Scene, roomId: RoomId, visited: Set<RoomId>, openDoors: ReadonlySet<string>, language: Language): { group: THREE.Group; solids: WorldProp[] } {
  const room = ROOMS[roomId];
  const group = new THREE.Group();
  group.name = `3d-room-${roomId}`;
  const width = room.width * SCALE;
  const depth = room.height * SCALE;
  const floorShapeFor = (rect: { x: number; y: number; w: number; h: number }, holes: Array<{ x: number; y: number; w: number; h: number }> = []) => {
    const x0 = (rect.x - room.width / 2) * SCALE;
    const x1 = (rect.x + rect.w - room.width / 2) * SCALE;
    const z0 = (rect.y - room.height / 2) * SCALE;
    const z1 = (rect.y + rect.h - room.height / 2) * SCALE;
    const shape = new THREE.Shape();
    shape.moveTo(x0, -z0); shape.lineTo(x1, -z0); shape.lineTo(x1, -z1); shape.lineTo(x0, -z1); shape.closePath();
    holes.forEach((hole) => {
      const hx0 = Math.max(rect.x, hole.x);
      const hx1 = Math.min(rect.x + rect.w, hole.x + hole.w);
      const hy0 = Math.max(rect.y, hole.y);
      const hy1 = Math.min(rect.y + rect.h, hole.y + hole.h);
      if (hx1 <= hx0 || hy1 <= hy0) return;
      const xA = (hx0 - room.width / 2) * SCALE; const xB = (hx1 - room.width / 2) * SCALE;
      const yA = -(hy0 - room.height / 2) * SCALE; const yB = -(hy1 - room.height / 2) * SCALE;
      const path = new THREE.Path();
      path.moveTo(xA, yA); path.lineTo(xA, yB); path.lineTo(xB, yB); path.lineTo(xB, yA); path.closePath();
      shape.holes.push(path);
    });
    return new THREE.ShapeGeometry(shape);
  };
  const fullFloorRect = { x: 0, y: 0, w: room.width, h: room.height };
  const baseFloor = new THREE.Mesh(floorShapeFor(fullFloorRect, room.cutoutBlocks ?? []), new THREE.MeshStandardMaterial({ color: 0xffffff, map: floorTexture(room.floorStyle, Math.max(1, room.width / 5), Math.max(1, room.height / 5)), roughness: room.floorStyle === 'marble' ? 0.72 : 0.94, metalness: room.floorStyle === 'marble' ? 0.08 : 0.01 }));
  baseFloor.rotation.x = -Math.PI / 2; baseFloor.position.y = 0.005; baseFloor.receiveShadow = true; group.add(baseFloor);
  room.floorZones?.forEach((zone, index) => {
    const fullAreaTexture = ['football_pitch', 'pool_water', 'basketball_court', 'cemetery_grass'].includes(zone.style);
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, map: floorTexture(zone.style, fullAreaTexture ? 1 : Math.max(1, zone.w / 4), fullAreaTexture ? 1 : Math.max(1, zone.h / 4)), roughness: zone.style === 'marble' ? 0.72 : zone.style === 'pool_water' ? 0.28 : 0.94, metalness: zone.style === 'marble' ? 0.08 : zone.style === 'pool_water' ? 0.24 : 0.01 });
    const floor = new THREE.Mesh(floorShapeFor(zone, room.cutoutBlocks ?? []), material);
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.012 + index * 0.001; floor.receiveShadow = true; group.add(floor);
  });
  // Open stairwells are real voids, with a visible lower darkness and guard rails.
  room.cutoutBlocks?.forEach((cutout) => {
    const x0 = (cutout.x - room.width / 2) * SCALE; const x1 = (cutout.x + cutout.w - room.width / 2) * SCALE;
    const z0 = (cutout.y - room.height / 2) * SCALE; const z1 = (cutout.y + cutout.h - room.height / 2) * SCALE;
    const voidFloor = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ color: 0x07080b, roughness: 1, side: THREE.DoubleSide }));
    voidFloor.rotation.x = -Math.PI / 2; voidFloor.position.set((x0 + x1) / 2, -2.8, (z0 + z1) / 2); group.add(voidFloor);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x353b3c, metalness: 0.58, roughness: 0.46 });
    const railHeight = 0.96; const railY = 0.86;
    const edges = [
      { length: x1 - x0, x: (x0 + x1) / 2, z: z0, alongX: true }, { length: x1 - x0, x: (x0 + x1) / 2, z: z1, alongX: true },
      { length: z1 - z0, x: x0, z: (z0 + z1) / 2, alongX: false }, { length: z1 - z0, x: x1, z: (z0 + z1) / 2, alongX: false },
    ];
    edges.forEach((edge) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(edge.alongX ? edge.length : 0.055, 0.055, edge.alongX ? 0.055 : edge.length), railMat);
      rail.position.set(edge.x, railY + railHeight / 2, edge.z); group.add(rail);
      const lower = new THREE.Mesh(new THREE.BoxGeometry(edge.alongX ? edge.length : 0.035, 0.035, edge.alongX ? 0.035 : edge.length), railMat);
      lower.position.set(edge.x, railY + 0.2, edge.z); group.add(lower);
      const postCount = Math.max(2, Math.ceil(edge.length / 0.9));
      for (let i = 0; i <= postCount; i++) {
        const along = (i / postCount - 0.5) * edge.length;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, railHeight, 0.045), railMat);
        post.position.set(edge.x + (edge.alongX ? along : 0), railY + railHeight / 2, edge.z + (edge.alongX ? 0 : along)); group.add(post);
      }
    });
  });
  if (roomId !== 'courtyard' && roomId !== LILY_BOOK_ROOM) {
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshStandardMaterial({ color: 0x17171b, roughness: 1, side: THREE.DoubleSide }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = WALL_HEIGHT;
    group.add(ceiling);
  } else {
    const moonPosition = new THREE.Vector3(width * 0.27, 25, depth * 0.43);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonHaloTexture(), color: 0x8799ad, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.position.copy(moonPosition);
    halo.scale.set(10, 10, 1);
    group.add(halo);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(1.42, 36, 28),
      new THREE.MeshStandardMaterial({ map: moonSurfaceTexture(), color: 0xe2dfd2, emissive: 0x282720, emissiveIntensity: 0.42, roughness: 1, metalness: 0, fog: false }),
    );
    moon.name = 'textured-night-moon';
    moon.position.copy(moonPosition);
    moon.castShadow = false; moon.receiveShadow = false;
    group.add(moon);
  }
  const wallMat = new THREE.MeshStandardMaterial({ color: (roomId === 'courtyard' || roomId === LILY_BOOK_ROOM) ? 0x48454b : room.floor && room.floor > 1 ? 0xb5aa9a : 0xc5b9a5, map: wallTexture(room.floorStyle, Math.max(1, room.width / 8), Math.max(1, room.height / 4)), roughness: 0.96, side: THREE.DoubleSide });
  const addWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const portals = room.doors.map((door) => {
    const side = doorSide(door, room);
    const center = doorPoint(door, room);
    const vertical = side === 'west' || side === 'east' || (side === 'inner' && door.h > door.w);
    return { door, side, center, vertical, span: Math.max(1.02, (vertical ? door.h : door.w) * SCALE) };
  });
  const architecturalWindows = room.props.flatMap((prop) => {
    if (!/window/.test(prop.type.toLowerCase())) return [];
    const side = doorSide(prop, room);
    if (side === 'inner') return [];
    const center = doorPoint(prop, room);
    const vertical = side === 'west' || side === 'east';
    return [{ prop, side, center, vertical, span: Math.max(0.9, (vertical ? prop.h : prop.w) * SCALE) }];
  });
  // Build metric school walls around real apertures instead of drawing a flat box behind each door/window.
  for (const side of ['north', 'south', 'east', 'west'] as const) {
    const vertical = side === 'east' || side === 'west';
    const length = vertical ? depth : width;
    const wallPos = side === 'north' ? -depth / 2 : side === 'south' ? depth / 2 : side === 'west' ? -width / 2 : width / 2;
    const sideDoors = portals.filter((p) => p.side === side);
    const sideWindows = architecturalWindows.filter((p) => p.side === side);
    const openings = [
      ...sideDoors.map((p) => ({ kind: 'door' as const, start: (vertical ? p.center.z : p.center.x) - p.span / 2, end: (vertical ? p.center.z : p.center.x) + p.span / 2 })),
      ...sideWindows.map((p) => ({ kind: 'window' as const, start: (vertical ? p.center.z : p.center.x) - p.span / 2, end: (vertical ? p.center.z : p.center.x) + p.span / 2 })),
      ...((roomId === 'courtyard' || roomId === LILY_BOOK_ROOM) && side === 'south' ? [{ kind: 'gate' as const, start: -5.6, end: 5.6 }] : []),
    ].sort((a, b) => a.start - b.start);
    const breaks = [...new Set([-length / 2, length / 2, ...openings.flatMap((opening) => [clamp(opening.start, -length / 2, length / 2), clamp(opening.end, -length / 2, length / 2)])])].sort((a, b) => a - b);
    const makeBand = (start: number, end: number, bottom: number, top: number, material = wallMat) => {
      if (end - start < 0.035 || top - bottom < 0.035) return;
      const isTrim = material !== wallMat;
      const thickness = isTrim ? 0.035 : 0.34;
      const faceOffset = isTrim ? -Math.sign(wallPos || 1) * 0.19 : 0;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(vertical ? thickness : end - start, top - bottom, vertical ? end - start : thickness), material);
      mesh.position.set(vertical ? wallPos + faceOffset : (start + end) / 2, (bottom + top) / 2, vertical ? (start + end) / 2 : wallPos + faceOffset);
      mesh.receiveShadow = true; group.add(mesh);
    };
    for (let i = 0; i < breaks.length - 1; i++) {
      const a = breaks[i]; const b = breaks[i + 1]; const midpoint = (a + b) / 2;
      const opening = openings.find((candidate) => midpoint >= candidate.start && midpoint < candidate.end);
      const courtyardFence = (roomId === 'courtyard' || roomId === LILY_BOOK_ROOM) && side !== 'north';
      if (!opening) {
        if (courtyardFence) {
          makeBand(a, b, 0, 0.62);
          const fenceMat = new THREE.MeshStandardMaterial({ color: 0x343b3a, metalness: 0.5, roughness: 0.68 });
          const railThickness = 0.065;
          const railY = [0.92, 1.72];
          railY.forEach((y) => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(vertical ? railThickness : b - a, railThickness, vertical ? b - a : railThickness), fenceMat);
            rail.position.set(vertical ? wallPos : (a + b) / 2, y, vertical ? (a + b) / 2 : wallPos);
            group.add(rail);
          });
          const postSpacing = 0.82;
          for (let along = a + postSpacing / 2; along < b; along += postSpacing) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.15, 0.065), fenceMat);
            post.position.set(vertical ? wallPos : along, 1.28, vertical ? along : wallPos);
            group.add(post);
          }
          for (const along of [a, b]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.22, 0.09), fenceMat);
            post.position.set(vertical ? wallPos : along, 1.3, vertical ? along : wallPos);
            group.add(post);
          }
        } else {
          makeBand(a, b, 0, WALL_HEIGHT);
          makeBand(a, b, 0.14, 0.23, new THREE.MeshStandardMaterial({ color: 0x45403a, roughness: 0.82 }));
          makeBand(a, b, 1.16, 1.2, new THREE.MeshStandardMaterial({ color: 0x574840, roughness: 0.86 }));
        }
      } else if (opening.kind === 'door') {
        makeBand(a, b, courtyardFence ? 1.95 : 2.52, WALL_HEIGHT);
      } else if (opening.kind === 'gate') {
        // Leave a wide opening from the yard onto the roadside.
      } else {
        makeBand(a, b, 0, 1.02);
        makeBand(a, b, 2.42, WALL_HEIGHT);
      }
    }
    // Window glazing and wooden sill are built into the opening, not pasted over solid plaster.
    sideWindows.forEach((windowOpening) => {
      const frame = new THREE.MeshStandardMaterial({ color: 0x49392f, roughness: 0.88 });
      const glass = new THREE.MeshPhysicalMaterial({ color: 0x718b98, emissive: 0x1d3540, emissiveIntensity: 0.28, roughness: 0.12, metalness: 0.22, transparent: true, opacity: 0.42, transmission: 0.32, thickness: 0.06, side: THREE.DoubleSide });
      const { center, span } = windowOpening;
      const pane = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.035 : span - 0.12, 1.28, vertical ? span - 0.12 : 0.035), glass);
      pane.position.set(center.x, 1.72, center.z); group.add(pane);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.42 : span, 0.11, vertical ? span : 0.42), frame);
      sill.position.set(center.x, 1.04, center.z); group.add(sill);
      const head = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.42 : span, 0.1, vertical ? span : 0.42), frame);
      head.position.set(center.x, 2.39, center.z); group.add(head);
      for (const offset of [-span / 2 + 0.045, span / 2 - 0.045]) {
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.42 : 0.09, 1.4, vertical ? 0.09 : 0.42), frame);
        jamb.position.set(vertical ? center.x : center.x + offset, 1.72, vertical ? center.z + offset : center.z); group.add(jamb);
      }
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.045 : 0.045, 1.28, vertical ? 0.045 : 0.045), frame);
      mullion.position.set(center.x, 1.72, center.z); group.add(mullion);
    });
    // Lintel over each doorway keeps the opening framed and readable.
    portals.filter((p) => p.side === side).forEach((p) => {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.46 : p.span, 0.3, vertical ? p.span : 0.46), new THREE.MeshStandardMaterial({ color: 0x392321, roughness: 0.9 }));
      lintel.position.set(vertical ? wallPos : p.center.x, 2.55, vertical ? p.center.z : wallPos);
      group.add(lintel);
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x674c3b, roughness: 0.82 });
      for (const offset of [-p.span / 2 + 0.08, p.span / 2 - 0.08]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.5 : 0.16, 2.4, vertical ? 0.16 : 0.5), frameMat);
        post.position.set(vertical ? wallPos : p.center.x + offset, 1.2, vertical ? p.center.z + offset : wallPos);
        group.add(post);
      }
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x49372d, roughness: 0.88, metalness: 0.04 });
      const doorLeaf = new THREE.Group();
      const leafWidth = p.span * 0.9;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.075 : leafWidth, 2.18, vertical ? leafWidth : 0.075), leafMat);
      leaf.castShadow = true; leaf.receiveShadow = true; leaf.position.set(vertical ? 0 : leafWidth / 2, 1.12, vertical ? leafWidth / 2 : 0); doorLeaf.add(leaf);
      const insetMat = new THREE.MeshStandardMaterial({ color: 0x332720, roughness: 0.92 });
      for (const panelY of [0.62, 1.54]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.025 : leafWidth * 0.66, 0.58, vertical ? leafWidth * 0.66 : 0.025), insetMat);
        panel.position.set(vertical ? 0.045 : leafWidth / 2, panelY, vertical ? leafWidth / 2 : 0.045); doorLeaf.add(panel);
      }
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: 0xa58b55, metalness: 0.7, roughness: 0.28 }));
      handle.position.set(vertical ? 0.09 : leafWidth * 0.78, 1.04, vertical ? leafWidth * 0.78 : 0.09); doorLeaf.add(handle);
      const pushPlate = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.025 : 0.12, 0.2, vertical ? 0.12 : 0.025), new THREE.MeshStandardMaterial({ color: 0x71664f, metalness: 0.5, roughness: 0.42 }));
      pushPlate.position.set(vertical ? 0.045 : leafWidth * 0.78, 1.04, vertical ? leafWidth * 0.78 : 0.045); doorLeaf.add(pushPlate);
      const hinge = p.span * 0.05;
      doorLeaf.position.set(vertical ? wallPos + (side === 'west' ? 0.17 : -0.17) : p.center.x - p.span * 0.45, 0, vertical ? p.center.z - p.span * 0.45 : wallPos + (side === 'north' ? 0.17 : -0.17));
      const closedAngle = side === 'north' || side === 'west' ? -0.03 : 0.03;
      const openAngle = closedAngle + (side === 'north' || side === 'west' ? -1 : 1) * 1.42;
      doorLeaf.name = `door-leaf:${p.door.id}`;
      doorLeaf.userData.hingeOffset = hinge;
      doorLeaf.userData.closedAngle = closedAngle;
      doorLeaf.userData.openAngle = openAngle;
      const initialDoorAngle = openDoors.has(doorStateId(roomId, p.door.id)) ? openAngle : closedAngle;
      doorLeaf.rotation.y = initialDoorAngle; doorLeaf.userData.targetAngle = initialDoorAngle;
      group.add(doorLeaf);
      const roomPlate = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.035 : 0.46, 0.13, vertical ? 0.46 : 0.035), new THREE.MeshStandardMaterial({ color: visited.has(p.door.targetRoom) ? 0x3c4742 : 0x655c46, metalness: 0.34, roughness: 0.48, emissive: visited.has(p.door.targetRoom) ? 0x0b120e : 0x181208, emissiveIntensity: 0.08 }));
      roomPlate.position.set(p.center.x, 2.77, p.center.z); group.add(roomPlate);
      const roomName = TRANSLATIONS[language].rooms[p.door.targetRoom] ?? p.door.labelKey.replaceAll('_', ' ');
      const signFace = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.09), new THREE.MeshBasicMaterial({ map: signTexture(roomName, language), side: THREE.DoubleSide, toneMapped: false }));
      signFace.position.set(vertical ? wallPos + (side === 'west' ? 0.215 : -0.215) : p.center.x, 2.77, vertical ? p.center.z : wallPos + (side === 'north' ? 0.215 : -0.215));
      if (vertical) signFace.rotation.y = side === 'west' ? Math.PI / 2 : -Math.PI / 2;
      group.add(signFace);
    });
  }
  portals.filter((portal) => portal.side === 'inner').forEach((portal) => {
    const { door, center, vertical, span } = portal;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x674c3b, roughness: 0.82 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x49372d, roughness: 0.88, metalness: 0.04 });
    const postSize = 0.12;
    for (const offset of [-span / 2 + postSize / 2, span / 2 - postSize / 2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.34 : postSize, 2.4, vertical ? postSize : 0.34), frameMat);
      post.position.set(vertical ? center.x : center.x + offset, 1.2, vertical ? center.z + offset : center.z);
      group.add(post);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.34 : span, 0.28, vertical ? span : 0.34), frameMat);
    lintel.position.set(center.x, 2.55, center.z); group.add(lintel);
    const leafGroup = new THREE.Group();
    const leafWidth = span * 0.9;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.075 : leafWidth, 2.18, vertical ? leafWidth : 0.075), leafMat);
    leaf.castShadow = true; leaf.receiveShadow = true; leaf.position.set(vertical ? 0 : leafWidth / 2, 1.12, vertical ? leafWidth / 2 : 0); leafGroup.add(leaf);
    const inset = new THREE.MeshStandardMaterial({ color: 0x332720, roughness: 0.92 });
    for (const panelY of [0.62, 1.54]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.025 : leafWidth * 0.66, 0.58, vertical ? leafWidth * 0.66 : 0.025), inset);
      panel.position.set(vertical ? 0.045 : leafWidth / 2, panelY, vertical ? leafWidth / 2 : 0.045); leafGroup.add(panel);
    }
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: 0xa58b55, metalness: 0.7, roughness: 0.28 }));
    handle.position.set(vertical ? 0.09 : leafWidth * 0.78, 1.04, vertical ? leafWidth * 0.78 : 0.09); leafGroup.add(handle);
    leafGroup.position.set(vertical ? center.x : center.x - span * 0.45, 0, vertical ? center.z - span * 0.45 : center.z);
    const closedAngle = -0.04;
    const openAngle = closedAngle + (door.x >= room.width / 2 ? 1 : -1) * 1.42;
    leafGroup.name = `door-leaf:${door.id}`;
    leafGroup.userData.closedAngle = closedAngle; leafGroup.userData.openAngle = openAngle;
    const initialDoorAngle = openDoors.has(doorStateId(roomId, door.id)) ? openAngle : closedAngle;
    leafGroup.rotation.y = initialDoorAngle; leafGroup.userData.targetAngle = initialDoorAngle;
    group.add(leafGroup);
    const roomPlate = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.035 : 0.4, 0.12, vertical ? 0.4 : 0.035), new THREE.MeshStandardMaterial({ color: visited.has(door.targetRoom) ? 0x3c4742 : 0x655c46, metalness: 0.34, roughness: 0.48 }));
    roomPlate.position.set(center.x, 2.77, center.z); group.add(roomPlate);
    const roomName = TRANSLATIONS[language].rooms[door.targetRoom] ?? door.labelKey.replaceAll('_', ' ');
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.085), new THREE.MeshBasicMaterial({ map: signTexture(roomName, language), side: THREE.DoubleSide, toneMapped: false }));
    signFace.position.set(center.x, 2.77, center.z + 0.19);
    if (vertical) signFace.rotation.y = Math.PI / 2;
    group.add(signFace);
  });
  if (roomId === 'courtyard' || roomId === LILY_BOOK_ROOM) {
    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x242a30, metalness: 0.68, roughness: 0.52 });
    const shadeMaterial = new THREE.MeshStandardMaterial({ color: 0x65717c, emissive: 0x536a82, emissiveIntensity: 0.28, roughness: 0.5 });
    const lampSpots = [[-width / 2 + 1.05, 0], [width / 2 - 1.05, 0], [0, depth / 2 - 1.05]] as const;
    lampSpots.forEach(([x, z], index) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 3.05, 8), postMaterial);
      pole.position.set(x, 1.52, z); pole.castShadow = true; group.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.26), shadeMaterial);
      head.position.set(x, 3.08, z); group.add(head);
      const lamp = new THREE.PointLight(0x8199b5, 0.48, 7.2, 2.2);
      lamp.position.set(x, 2.98, z);
      lamp.userData.baseIntensity = 0.48; lamp.userData.flicker = true; lamp.userData.phase = index * 2.3;
      group.add(lamp);
    });
    room.lights.forEach((light, index) => {
      const point = roomPoint(light.x, light.y, 0, 0, room);
      const coldPool = new THREE.PointLight(0x50657d, 0.16, 6.3, 2.2);
      coldPool.position.set(point.x, 1.9, point.z);
      coldPool.userData.baseIntensity = 0.16; coldPool.userData.flicker = true; coldPool.userData.phase = index * 1.2 + 4;
      group.add(coldPool);
    });
  } else {
    // Low, broken-looking ceiling lamps and cool moonlit pools retain enough visibility to navigate.
    room.lights.forEach((light, i) => {
      const p = roomPoint(light.x, light.y, 0.3, 0.3, room);
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.72), new THREE.MeshStandardMaterial({ color: 0x403c39, roughness: 0.55, metalness: 0.18 }));
      fixture.position.set(p.x, WALL_HEIGHT - 0.15, p.z);
      group.add(fixture);
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.035, 0.48), new THREE.MeshStandardMaterial({ color: 0x9b9b8d, emissive: i % 2 ? 0x8a4b24 : 0x53758d, emissiveIntensity: 0.3, roughness: 0.45 }));
      diffuser.position.set(p.x, WALL_HEIGHT - 0.08, p.z); group.add(diffuser);
      const lamp = new THREE.PointLight(i % 2 ? 0xd18a53 : 0x89a9ca, 1.8, 9.2, 2.0);
      lamp.position.set(p.x, WALL_HEIGHT - 0.4, p.z);
      lamp.userData.baseIntensity = 1.8;
      lamp.userData.flicker = Boolean(light.flicker);
      lamp.userData.phase = i * 1.71 + roomId.length * 0.11;
      group.add(lamp);
    });
  }
  room.props.forEach((prop) => { if (!architecturalWindows.some((windowOpening) => windowOpening.prop.id === prop.id)) buildProp(prop, room, group); });
  if (roomId === 'f3_lounge') group.add(buildYumo());
  group.add(buildHunter());
  if (roomId !== 'courtyard' && roomId !== LILY_BOOK_ROOM) {
    // A few cracked ceiling beams add depth without hiding the broad view of the room.
    for (let x = -width / 2 + 2.4; x < width / 2; x += 5.4) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, depth), new THREE.MeshStandardMaterial({ color: 0x211d20, roughness: 1 }));
      beam.position.set(x, WALL_HEIGHT - 0.08, 0);
      group.add(beam);
    }
  }
  scene.add(group);
  const solids = room.props.filter((prop) => prop.solid && !architecturalWindows.some((windowOpening) => windowOpening.prop.id === prop.id) && !room.doors.some((door) =>
    prop.x < door.x + door.w && prop.x + prop.w > door.x && prop.y < door.y + door.h && prop.y + prop.h > door.y,
  ));
  return { group, solids };
}

export const ThreeDModGame: React.FC<ThreeDModGameProps> = ({ language, controlMode, onBack, playerName }) => {
  const viewport = useViewportLayout();
  const dualScreen = useDualScreen();
  const dualScreenPreset = dualScreen.deviceProfile !== 'auto' ? DUAL_SCREEN_DEVICE_PRESETS[dualScreen.deviceProfile] : null;
  const screenSizeValid = viewport.width >= 280 && viewport.height >= 320;
  const t = UI[language] ?? UI.en;
  const storyCopy = LILY_3D_TRANSLATIONS[language] ?? LILY_3D_TRANSLATIONS['pt-PT'];
  const mountRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef(new Set<string>());
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const touchMoveRef = useRef({ x: 0, y: 0 });
  const touchSprintRef = useRef(false);
  const touchCrouchRef = useRef(false);
  const joyOriginRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const storyLineIndexRef = useRef(-1);
  const storyLinesRef = useRef<string[]>([]);
  const stateRef = useRef({ active: false, paused: false, roomId: LILY_BOOK_ROOM, yaw: Math.PI, pitch: 0, torchOn: true, status: '', visited: new Set<RoomId>([LILY_BOOK_ROOM]), records: new Set<string>(), items: new Set<string>(), openDoors: new Set<string>(), battery: 100, booksCollected: 0, scavengerSpots: new Map<string, { x: number; y: number }>(), hunterActive: false, hunterWarmup: 0, hunterArrivalDelay: 0, hunterRoom: LILY_BOOK_ROOM, hunterMood: 'stalking' as 'stalking' | 'searching' | 'chasing', sanity: 100, stamina: 100, breathIntensity: 0, crouched: false, noiseTimer: 0, noiseX: 0, noiseZ: 0, attackCooldown: 0, hunterContactTime: 0, damageFlash: 0, escaped: false, caught: false });
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [roomId, setRoomId] = useState<RoomId>(LILY_BOOK_ROOM);
  const [torchOn, setTorchOn] = useState(true);
  const [stamina, setStamina] = useState(100);
  const [battery, setBattery] = useState(100);
  const [status, setStatus] = useState('');
  const [sanity, setSanity] = useState(100);
  const [bookCount, setBookCount] = useState(0);
  const [endingChoice, setEndingChoice] = useState(false);
  const [safeCodeOpen, setSafeCodeOpen] = useState(false);
  const [safeCode, setSafeCode] = useState('');
  const [codeChallenge, setCodeChallenge] = useState<'council' | 'fountain' | 'metronome' | 'observatory' | 'bell' | 'es2_board' | 'es2_typewriter' | 'es4_board' | 'es4_ritual' | 'es4_masks' | 'es4_fountain' | 'es_lib_riddle' | 'es_lib_book' | 'wl_sketch'>('council');
  const [storyLines, setStoryLines] = useState<string[]>([]);
  const [storyLineIndex, setStoryLineIndex] = useState(-1);
  const [endingText, setEndingText] = useState('');
  const [escaped, setEscaped] = useState(false);
  const [caught, setCaught] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);
  const [jumpscareActive, setJumpscareActive] = useState(false);
  const [runEpoch, setRunEpoch] = useState(0);
  const [webglError, setWebglError] = useState(false);
  const [webglErrorReason, setWebglErrorReason] = useState('');
  const [webglReady, setWebglReady] = useState(false);
  const [screenCheckOpen, setScreenCheckOpen] = useState(false);
  const [screenCheckBusy, setScreenCheckBusy] = useState(false);
  const [fps, setFps] = useState(0);
  const [breathIntensity, setBreathIntensity] = useState(0);

  const showStatus = useCallback((message: string) => {
    stateRef.current.status = message;
    setStatus(message);
    window.setTimeout(() => { if (stateRef.current.status === message) { stateRef.current.status = ''; setStatus(''); } }, 3600);
  }, []);

  const triggerJumpscare = useCallback((propId: string) => {
    const game = stateRef.current;
    const triggerId = `jumpscare:${propId}`;
    if (game.items.has(triggerId)) return;
    game.items.add(triggerId);
    setJumpscareActive(true);
    soundEngine.playBloodJumpscare();
    window.setTimeout(() => setJumpscareActive(false), 950);
  }, []);

  const toggleTorch = useCallback(() => {
    const game = stateRef.current;
    if (!game.torchOn && game.battery <= 0) {
      showStatus(language === 'en' ? 'The flashlight battery is empty.' : 'A pilha da lanterna acabou. Procura uma bateria.');
      return;
    }
    game.torchOn = !game.torchOn;
    setTorchOn(game.torchOn);
  }, [language, showStatus]);

  const openGate = useCallback(() => {
    const game = stateRef.current;
    const seals = ['bronze_seal', 'silver_seal', 'gold_seal'].filter((id) => game.items.has(id)).length;
    const story = TRANSLATIONS[language].story;
    if (seals < 3) {
      showStatus(story.need_seals.replace('{count}', String(seals)));
      return;
    }
    if (!game.items.has('exit_key')) {
      showStatus(story.need_exit_key);
      return;
    }
    game.paused = true;
    setPaused(true);
    setEndingChoice(true);
    showStatus(story.final_decision_prompt.replace('{name}', playerName || ''));
    if (document.pointerLockElement) document.exitPointerLock();
  }, [language, playerName, showStatus]);

  const startStoryLines = useCallback((lines: string[]) => {
    stateRef.current.paused = true;
    setPaused(true);
    storyLinesRef.current = lines;
    storyLineIndexRef.current = 0;
    setStoryLines(lines);
    setStoryLineIndex(0);
    if (document.pointerLockElement) document.exitPointerLock();
  }, []);

  const advanceStoryLine = useCallback(() => {
    const currentLine = storyLineIndexRef.current;
    if (currentLine < 0) return;
    if (currentLine + 1 < storyLinesRef.current.length) {
      storyLineIndexRef.current = currentLine + 1;
      setStoryLineIndex(currentLine + 1);
      return;
    }
    storyLineIndexRef.current = -1;
    storyLinesRef.current = [];
    setStoryLineIndex(-1);
    setStoryLines([]);
    stateRef.current.paused = false;
    setPaused(false);
    if (controlMode !== 'touch') mountRef.current?.querySelector('canvas')?.requestPointerLock?.();
  }, [controlMode]);

  const codeChallengePrompt = codeChallenge === 'council' ? TRANSLATIONS[language].story.f3_council_safe_prompt
    : codeChallenge === 'fountain' ? TRANSLATIONS[language].fountainCodeDesc
    : codeChallenge === 'metronome' ? TRANSLATIONS[language].story.f2_metronome_prompt
    : codeChallenge === 'observatory' ? TRANSLATIONS[language].story.f4_obs_puzzle_prompt
    : codeChallenge === 'bell' ? TRANSLATIONS[language].story.f6_bell_prompt
    : codeChallenge === 'es2_board' ? TRANSLATIONS[language].story.es2_cls_board_prompt
    : codeChallenge === 'es2_typewriter' ? TRANSLATIONS[language].story.es2_tw_prompt
    : codeChallenge === 'es4_board' ? TRANSLATIONS[language].story.es4_board_prompt
    : codeChallenge === 'es4_ritual' ? TRANSLATIONS[language].story.es4_basement_ritual_prompt
    : codeChallenge === 'es4_masks' ? TRANSLATIONS[language].story.es4_f2_masks_prompt
    : codeChallenge === 'es4_fountain' ? TRANSLATIONS[language].es4FountainDesc
    : codeChallenge === 'es_lib_riddle' ? TRANSLATIONS[language].story.es_lib5_riddle_prompt
    : codeChallenge === 'es_lib_book' ? TRANSLATIONS[language].story.es_lib8_quiz_prompt
    : TRANSLATIONS[language].story.wl_sketch_clue_text;
  const codeChallengeRoom = codeChallenge === 'council' ? 'f3_council_room'
    : codeChallenge === 'fountain' ? 'f3_fountain_hall'
    : codeChallenge === 'metronome' ? 'f2_music_archive'
    : codeChallenge === 'observatory' ? 'f4_observatory'
    : codeChallenge === 'bell' ? 'f6_belfry'
    : codeChallenge.startsWith('es2_') ? (codeChallenge === 'es2_board' ? 'es2_classroom' : 'es2_archive_west')
    : codeChallenge === 'es4_board' ? 'es4_classroom'
    : codeChallenge === 'es4_ritual' ? 'es4_basement'
    : codeChallenge === 'es4_masks' ? 'es4_art_storage'
    : codeChallenge === 'es4_fountain' ? 'es4_f3_hall'
    : codeChallenge === 'es_lib_riddle' ? 'es_lib_5'
    : codeChallenge === 'es_lib_book' ? 'es_lib_8' : 'wl_main_wing_1';
  const codeChallengeIsText = ['observatory', 'es2_board', 'es4_ritual', 'es_lib_book'].includes(codeChallenge);

  const finishEnding = useCallback((ending: 'selfish' | 'sacrifice' | 'truth') => {
    const endingId = ending === 'selfish' ? 'good' : ending === 'sacrifice' ? 'sacrifice' : 'secret';
    const originalEnding = TRANSLATIONS[language].endings[endingId];
    stateRef.current.escaped = true;
    stateRef.current.active = false;
    stateRef.current.paused = true;
    setEndingText(`${originalEnding.title}\n\n${originalEnding.epilogue}`);
    setEndingChoice(false);
    setActive(false);
    setPaused(false);
    setEscaped(true);
    if (document.pointerLockElement) document.exitPointerLock();
  }, [language, playerName]);




  const interact = useCallback(() => {
    const game = stateRef.current;
    if (!game.active || game.paused) return;
    const room = ROOMS[game.roomId];
    const playerX = cameraState.current?.position.x ?? 0;
    const playerZ = cameraState.current?.position.z ?? 0;
    let closestDoor: { door: RoomDefinition['doors'][number]; x: number; z: number; dist: number } | null = null;
    for (const door of room.doors) {
      const p = doorPoint(door, room);
      const d = Math.hypot(playerX - p.x, playerZ - p.z);
      if (d < 2.65 && (!closestDoor || d < closestDoor.dist)) closestDoor = { door, ...p, dist: d };
    }
    const camera = cameraState.current;
    if (!camera || !rayState.current) return;
    rayState.current.setFromCamera(new THREE.Vector2(0, 0), camera);
    const hit = rayState.current.intersectObjects(roomGroupState.current?.children ?? [], true).find((h) => {
      if (h.distance >= 3.4 || !h.object.userData.prop || !isVisibleToRaycast(h.object, roomGroupState.current)) return false;
      const targetProp = h.object.userData.prop as WorldProp;
      const targetAction = targetProp.interactId ?? '';
      if ((targetAction.startsWith('lily_book_') || targetAction.startsWith('lily_battery_')) && game.items.has(targetAction)) return false;
      const storyItem = STORY_PICKUP_ITEMS[targetAction];
      return !storyItem || !game.items.has(storyItem);
    });
    // Aim at a visible prop first; only use the nearby doorway when no prop is targeted.
    if (!hit && closestDoor) {
      const { door } = closestDoor;
      const key = doorStateId(game.roomId, door.id);
      const isOpen = game.openDoors.has(key);
      if (isOpen) game.openDoors.delete(key);
      else game.openDoors.add(key);
      const leaf = roomGroupState.current?.getObjectByName(`door-leaf:${door.id}`);
      if (leaf) leaf.userData.targetAngle = isOpen ? leaf.userData.closedAngle : leaf.userData.openAngle;
      game.noiseTimer = isOpen ? 0.5 : 1.6;
      game.noiseX = playerX; game.noiseZ = playerZ;
      soundEngine.playDoorCreak();
      showStatus(language === 'en' ? (isOpen ? 'Door closed.' : 'Door open — walk through.') : (isOpen ? 'Fechaste a porta.' : 'A porta abriu. Atravessa-a.'));
      return;
    }
    if (!hit) { showStatus(t.noTarget); return; }
    const prop = hit.object.userData.prop as WorldProp | undefined;
    if (!prop) { showStatus(t.noTarget); return; }
    const key = `${game.roomId}:${prop.id}`;
    const action = prop.interactId ?? '';
    if (action.startsWith('lily_book_')) {
      const collection = collectLilyBook(game.items, action, game.booksCollected);
      if (!collection.added) return;
      game.booksCollected = collection.count;
      setBookCount(game.booksCollected);
      soundEngine.playItemPickup();
      const pickup = roomGroupState.current?.getObjectByName(prop.id);
      if (pickup) pickup.visible = false;
      if (collection.complete) {
        showStatus(storyCopy.escapeNow);
        game.noiseTimer = Math.max(game.noiseTimer, 2.4);
        if (cameraState.current) { game.noiseX = cameraState.current.position.x; game.noiseZ = cameraState.current.position.z; }
      } else {
        showStatus(`${storyCopy.bookFound} · ${game.booksCollected}/${LILY_BOOK_TOTAL}`);
        game.noiseTimer = Math.max(game.noiseTimer, 2.4);
        if (cameraState.current) { game.noiseX = cameraState.current.position.x; game.noiseZ = cameraState.current.position.z; }
      }
      return;
    }
    if (action === 'lily_escape_gate') {
      if (game.booksCollected < LILY_BOOK_TOTAL) {
        showStatus(`${storyCopy.bookProgress} · ${game.booksCollected}/${LILY_BOOK_TOTAL}`);
        return;
      }
      game.escaped = true; game.active = false; game.paused = true; game.hunterActive = false;
      setEndingText(storyCopy.escapedMessage); setActive(false); setPaused(true); setEscaped(true);
      showStatus(storyCopy.escapedTitle);
      soundEngine.stopAmbientDrone(); soundEngine.playCertificateFanfare();
      if (document.pointerLockElement) document.exitPointerLock();
      return;
    }
    if (prop.type === 'main_gate') { showStatus(storyCopy.objective); return; }
    if (action.startsWith('lily_battery_')) {
      if (game.items.has(action)) return;
      game.items.add(action);
      game.battery = Math.min(100, game.battery + 42);
      setBattery(game.battery);
      const pickup = roomGroupState.current?.getObjectByName(prop.id);
      if (pickup) pickup.visible = false;
      showStatus(`${storyCopy.batteryFound} · ${Math.round(game.battery)}%`);
      soundEngine.playItemPickup();
      return;
    }
    // This is a standalone Lily story: legacy seals, keys and chapter puzzles are scenery only.
    if (action && !STORY_PICKUP_ITEMS[action]) { showStatus(t.noTarget); return; }
    if (STORY_PICKUP_ITEMS[action]) {
      const item = STORY_PICKUP_ITEMS[action];
      if (!game.items.has(item)) {
        game.items.add(item);
        if (item.startsWith('flashlight_battery')) {
          game.battery = Math.min(100, game.battery + 55);
          setBattery(game.battery);
        }
        const seals = ['bronze_seal', 'silver_seal', 'gold_seal'].filter((id) => game.items.has(id)).length;
        const itemName = TRANSLATIONS[language].items[item as keyof typeof TRANSLATIONS[typeof language]['items']]?.name ?? item.replaceAll('_', ' ');
        showStatus(`${itemName} · ${seals}/3 ${language === 'en' ? 'Seals' : 'Selos'}`);
        if (item === 'bronze_seal' || item === 'silver_seal' || item === 'gold_seal') {
          queueHunter(game, game.roomId, 9);
          game.noiseTimer = 7;
          game.noiseX = playerX;
          game.noiseZ = playerZ;
          soundEngine.playThunderFlash();
        } else {
          soundEngine.playItemPickup();
        }
        roomGroupState.current?.getObjectByName(prop.id) && (roomGroupState.current.getObjectByName(prop.id)!.visible = false);
      }
      return;
    }
    if (action === 'infirmary_hidden_code') {
      if (!game.items.has('fountain_code_note')) { game.items.add('fountain_code_note'); showStatus(TRANSLATIONS[language].story.infirmary_code_found); soundEngine.playItemPickup(); }
      else showStatus(TRANSLATIONS[language].story.infirmary_code_already);
      return;
    }
    if (action === 'f2_metronome_puzzle') {
      if (game.items.has('tuning_fork')) showStatus(TRANSLATIONS[language].story.f2_metronome_solved);
      else { setCodeChallenge('metronome'); setSafeCode(''); setSafeCodeOpen(true); game.paused = true; setPaused(true); if (document.pointerLockElement) document.exitPointerLock(); }
      return;
    }
    if (action === 'f3_special_fountain') {
      if (game.items.has('f3_fountain_solved')) showStatus(TRANSLATIONS[language].story.fountain_code_solved.replace('{name}', playerName || ''));
      else { setCodeChallenge('fountain'); setSafeCode(''); setSafeCodeOpen(true); game.paused = true; setPaused(true); if (document.pointerLockElement) document.exitPointerLock(); }
      return;
    }
    if (action === 'f2_end_door_interact') {
      if (!game.items.has('art_pigment') || !game.items.has('tuning_fork')) {
        showStatus(TRANSLATIONS[language].story.f2_need_explore);
        return;
      }
      game.items.add('f2_rescued');
      queueHunter(game, game.roomId, 12); game.noiseTimer = 0;
      showStatus(`${TRANSLATIONS[language].story.f2_yumo_rescue_1} ${TRANSLATIONS[language].story.f2_yumo_rescue_2}`);
      soundEngine.playDoorCreak();
      return;
    }
    if (action === 'f4_knight_interact') {
      if (!game.items.has('knight_sword')) showStatus(TRANSLATIONS[language].story.knight_need_sword);
      else {
        game.items.delete('knight_sword');
        game.items.add('secret_knight_chamber');
        soundEngine.playSecretPassage();
        showStatus(TRANSLATIONS[language].story.knight_door_opened);
      }
      return;
    }
    if (action === 'past_mirror_enter') {
      game.roomId = 'past_1984'; game.visited.add('past_1984'); setRoomId('past_1984'); game.items.add('past_visited');
      const past = ROOMS.past_1984;
      const target = roomPoint(past.spawnX, past.spawnY, 0, 0, past);
      camera.position.set(target.x, PLAYER_HEIGHT, target.z);
      startStoryLines([TRANSLATIONS[language].story.past_enter_intro]);
      soundEngine.playMirrorTransport();
      return;
    }
    if (action === 'ls_past_mirror_enter') {
      game.roomId = 'ls_past_memory'; game.visited.add('ls_past_memory'); setRoomId('ls_past_memory'); game.items.add('ls_past_visited');
      const past = ROOMS.ls_past_memory;
      const target = roomPoint(past.spawnX, past.spawnY, 0, 0, past);
      camera.position.set(target.x, PLAYER_HEIGHT, target.z);
      startStoryLines([TRANSLATIONS[language].story.ls_past_enter]);
      soundEngine.playMirrorTransport();
      return;
    }
    if (/^ls_past_[1-4]$/.test(action)) {
      const act = Number(action.slice('ls_past_'.length));
      const ready = act <= 1 || game.items.has(`ls_past_${act - 1}_done`);
      if (!ready) showStatus(TRANSLATIONS[language].story.ls_past_order);
      else {
        game.items.add(`ls_past_${act}_done`);
        if (act === 4) game.items.add('ls_past_ready_return');
        const line = TRANSLATIONS[language].story[action as keyof typeof TRANSLATIONS[typeof language]['story']];
        if (typeof line === 'string') startStoryLines([line]);
        soundEngine.playItemPickup();
      }
      return;
    }
    if (action === 'ls_past_mirror_return') {
      if (!game.items.has('ls_past_ready_return')) showStatus(TRANSLATIONS[language].story.ls_past_need_4);
      else {
        game.roomId = 'ls_library'; game.visited.add('ls_library'); setRoomId('ls_library');
        const target = roomPoint(11, 3.8, 0, 0, ROOMS.ls_library); camera.position.set(target.x, PLAYER_HEIGHT, target.z);
        game.items.add('ls_lucy_ribbon'); soundEngine.playMirrorTransport();
      }
      return;
    }
    if (action.startsWith('past_act_')) {
      const act = Number(action.slice('past_act_'.length));
      const previousDone = act <= 1 || game.items.has(`past_act_${act - 1}_done`);
      if (!previousDone) showStatus(TRANSLATIONS[language].story.past_act_order);
      else {
        game.items.add(`past_act_${act}_done`);
        if (act === 5) game.items.add('past_5acts_done');
        showStatus(TRANSLATIONS[language].story[`past_act_${act}_text` as keyof typeof TRANSLATIONS[typeof language]['story']] as string);
        soundEngine.playItemPickup();
      }
      return;
    }
    if (action === 'past_mirror_return') {
      if (!game.items.has('past_5acts_done')) showStatus(TRANSLATIONS[language].story.past_need_5_acts);
      else {
        game.roomId = 'secret_f4_knight'; game.visited.add('secret_f4_knight'); setRoomId('secret_f4_knight');
        const target = roomPoint(6, 4, 0, 0, ROOMS.secret_f4_knight); camera.position.set(target.x, PLAYER_HEIGHT, target.z);
      }
      return;
    }
    if (action === 'purification_clue_interact') {
      if (!game.items.has('past_5acts_done')) showStatus(TRANSLATIONS[language].story.purification_locked);
      else { game.items.add('purification_clue'); showStatus(TRANSLATIONS[language].story.purification_revealed_1); }
      return;
    }
    if (action === 'sanctuary_altar') {
      if (game.items.has('altar_purified')) showStatus(TRANSLATIONS[language].story.altar_purified);
      else {
        const diaryPages = ['diary_1', 'diary_2', 'diary_3'].filter((id) => game.items.has(id)).length;
        if (!game.items.has('foundation_relic') || diaryPages < 3) showStatus(TRANSLATIONS[language].story.altar_incomplete.replace('{pages}', String(diaryPages)));
        else { game.items.add('altar_purified'); showStatus(TRANSLATIONS[language].story.altar_purified); soundEngine.playSecretPassage(); }
      }
      return;
    }
    if (action === 'f4_obs_puzzle') {
      if (game.items.has('stage_fuse')) showStatus(TRANSLATIONS[language].story.f4_obs_puzzle_solved);
      else { setCodeChallenge('observatory'); setSafeCode(''); setSafeCodeOpen(true); game.paused = true; setPaused(true); if (document.pointerLockElement) document.exitPointerLock(); }
      return;
    }
    if (action === 'f4_theater_fuse') {
      if (game.items.has('f4_power_on')) { showStatus(TRANSLATIONS[language].story.f4_fuse_installed); return; }
      if (!game.items.has('stage_fuse')) { showStatus(TRANSLATIONS[language].story.f4_fuse_no_item); return; }
      game.items.delete('stage_fuse');
      game.items.add('f4_power_on');
      showStatus(TRANSLATIONS[language].story.f4_fuse_installed);
      soundEngine.playItemPickup();
      return;
    }
    if (action === 'f4_theater_key') {
      if (game.items.has('floor5_key')) { showStatus(TRANSLATIONS[language].items.floor5_key.name); return; }
      if (!game.items.has('f4_power_on')) { showStatus(TRANSLATIONS[language].story.f4_theater_no_power); return; }
      game.items.add('floor5_key');
      showStatus(TRANSLATIONS[language].story.f4_theater_key_ambush);
      queueHunter(game, game.roomId, 8);
      game.noiseTimer = 5;
      soundEngine.playChaseSting();
      return;
    }
    if (action === 'f6_belfry_bell') {
      if (game.items.has('clock_gear_2')) showStatus(TRANSLATIONS[language].story.f6_bell_solved);
      else { setCodeChallenge('bell'); setSafeCode(''); setSafeCodeOpen(true); game.paused = true; setPaused(true); if (document.pointerLockElement) document.exitPointerLock(); }
      return;
    }
    if (action === 'f5_clock_vault_interact') {
      if (!game.items.has('clock_gear_1') || !game.items.has('clock_gear_2')) {
        showStatus(TRANSLATIONS[language].story.f5_clock_vault_need_gears);
        return;
      }
      game.items.add('exit_key');
      game.items.add('exit_key_found');
      roomGroupState.current?.getObjectByName(prop.id) && (roomGroupState.current.getObjectByName(prop.id)!.visible = false);
      showStatus(TRANSLATIONS[language].story.f5_clock_vault_solved);
      soundEngine.playSecretPassage();
      soundEngine.playBellToll();
      return;
    }
    if (action === 'es4_director_portrait') {
      game.items.add('es4_portrait_seen'); game.items.add('es4_secret_2');
      const flag = room.doors.find((door) => door.secretFlag === 'es4_secret_2')?.secretFlag;
      if (flag) game.items.add(flag);
      showStatus(TRANSLATIONS[language].story.es4_portrait_witness_1);
      soundEngine.playSecretPassage();
      return;
    }
    if (action === 'es4_director_desk') {
      if (!game.items.has('es4_portrait_seen')) showStatus(TRANSLATIONS[language].story.es4_dir_desk_locked);
      else { game.items.add('es4_basement_key'); showStatus(TRANSLATIONS[language].story.es4_dir_desk_found); soundEngine.playItemPickup(); }
      return;
    }
    const challengeByAction: Partial<Record<string, typeof codeChallenge>> = {
      es2_cls_board_puzzle: 'es2_board', es2_typewriter_puzzle: 'es2_typewriter',
      es4_board_puzzle: 'es4_board', es4_basement_ritual: 'es4_ritual',
      es4_f2_masks_puzzle: 'es4_masks', es4_f3_fountain: 'es4_fountain',
      es_lib5_riddle: 'es_lib_riddle', es_lib8_quiz: 'es_lib_book',
      wl_art_padlock_puzzle: 'wl_sketch',
    };
    if (challengeByAction[action]) {
      const challenge = challengeByAction[action]!;
      const repeatRewards: Partial<Record<typeof codeChallenge, string>> = {
        es2_board: 'es2_wing_key', es2_typewriter: 'es2_director_key',
        es4_board: 'es4_dir_key', es4_ritual: 'es4_f2_key',
        es4_masks: 'es4_f3_key', es4_fountain: 'es4_knight_sword',
        es_lib_riddle: 'es_lib_key_2', es_lib_book: 'es_lib_key_3', wl_sketch: 'wl_art_key',
      };
      if (repeatRewards[challenge] && game.items.has(repeatRewards[challenge]!)) showStatus(TRANSLATIONS[language].story.desk_empty);
      else { setCodeChallenge(challenge); setSafeCode(''); setSafeCodeOpen(true); game.paused = true; setPaused(true); if (document.pointerLockElement) document.exitPointerLock(); }
      return;
    }
    if (action === 'f3_council_safe_puzzle') {
      if (game.items.has('floor4_key')) { showStatus(TRANSLATIONS[language].story.f3_council_safe_solved); return; }
      game.paused = true;
      setPaused(true);
      setCodeChallenge('council');
      setSafeCode('');
      setSafeCodeOpen(true);
      if (document.pointerLockElement) document.exitPointerLock();
      showStatus(TRANSLATIONS[language].story.f3_council_safe_prompt);
      return;
    }
    if (action.startsWith('trigger_') || action.includes('_trigger_secret_')) {
      const flags = room.doors.map((door) => door.secretFlag).filter((flag): flag is string => Boolean(flag));
      const numberedSecret = action.match(/^(.*?)(?:trigger_secret_)(\d+)$/);
      const derived = numberedSecret ? `${numberedSecret[1]}secret_${numberedSecret[2]}` : null;
      const matchingFlags = flags.filter((flag) => action.includes(flag) || action.includes(flag.replace(/^secret_/, '')));
      const unlocked = derived ? [derived] : matchingFlags.length ? matchingFlags : flags.length === 1 ? flags : [action.replace('trigger_', '')];
      unlocked.forEach((flag) => game.items.add(flag));
      soundEngine.playSecretPassage();
      return;
    }
    if (/medicine_cabinet|medkit|water_fountain|first_aid/i.test(`${prop.type} ${action}`) && !game.records.has(key)) {
      game.records.add(key);
      game.sanity = Math.min(100, game.sanity + 24);
      game.stamina = Math.min(100, game.stamina + 35);
      setSanity(game.sanity);
      showStatus(language === 'en' ? 'The water steadies your thoughts.' : 'A água ajuda-te a recuperar a lucidez.');
      soundEngine.playItemPickup();
      return;
    }
    // Record inspected scenery silently; never expose secret or hide-spot labels in the HUD.
    game.records.add(key);
  }, [language, openGate, showStatus, t.noTarget, t.locked, storyCopy]);

  const cameraState = useRef<THREE.PerspectiveCamera | null>(null);
  const rayState = useRef<THREE.Raycaster | null>(null);
  const roomGroupState = useRef<THREE.Group | null>(null);
  const startGame = useCallback(() => {
    const game = stateRef.current;
    const startRoom = LILY_BOOK_ROOM;
    const room = ROOMS[startRoom];
    game.active = true;
    game.paused = true;
    game.roomId = startRoom;
    game.visited.clear(); game.visited.add(startRoom);
    game.items.clear(); game.records.clear(); game.openDoors.clear(); game.scavengerSpots.clear(); game.battery = 100; game.booksCollected = 0;
    const allPickupSpots = findLilyBookSpots(room, room.props.filter((prop) => prop.solid), LILY_BOOK_TOTAL + LILY_BATTERY_TOTAL);
    const bookSpots = allPickupSpots.slice(0, LILY_BOOK_TOTAL);
    LILY_BOOK_IDS.forEach((bookId, index) => {
      const spot = bookSpots[index];
      game.scavengerSpots.set(bookId, spot);
      const pickup = roomGroupState.current?.getObjectByName(bookId);
      if (pickup) {
        const point = roomPoint(spot.x, spot.y, 0, 0, room);
        pickup.position.set(point.x, 0.14, point.z);
        pickup.visible = true;
      }
    });
    LILY_BATTERY_IDS.forEach((batteryId, index) => {
      const spot = allPickupSpots[LILY_BOOK_TOTAL + index];
      game.scavengerSpots.set(batteryId, spot);
      const pickup = roomGroupState.current?.getObjectByName(batteryId);
      if (pickup) {
        const point = roomPoint(spot.x, spot.y, 0, 0, room);
        pickup.position.set(point.x, 0.32, point.z);
        pickup.visible = true;
      }
    });
    game.hunterActive = false; game.hunterWarmup = 18; game.hunterArrivalDelay = 0;
    game.hunterRoom = startRoom; game.hunterMood = 'stalking'; game.noiseTimer = 0; game.attackCooldown = 0; game.hunterContactTime = 0; game.breathIntensity = 0;
    game.sanity = 100; game.stamina = 100; game.crouched = false; game.caught = false; game.escaped = false;
    setRoomId(startRoom); setSanity(100); setStamina(100); setBattery(100); setBookCount(0); setBreathIntensity(0); setCaught(false); setEscaped(false); setJumpscareActive(false); setPaused(true); setActive(true);
    const spawn = roomPoint(room.spawnX, room.spawnY, 0, 0, room);
    cameraState.current?.position.set(spawn.x, PLAYER_HEIGHT, spawn.z);
    game.yaw = Math.PI;
    game.pitch = 0;
    if (cameraState.current) cameraState.current.rotation.set(0, game.yaw, 0);
    soundEngine.startAmbientDrone(false);
    startStoryLines(storyCopy.introLines);
  }, [startStoryLines, storyCopy.introLines]);
  const resumeGame = useCallback(() => {
    stateRef.current.paused = false;
    setPaused(false);
    if (controlMode !== 'touch') mountRef.current?.querySelector('canvas')?.requestPointerLock?.();
  }, [controlMode]);
  const pauseGame = useCallback(() => {
    stateRef.current.paused = true;
    setPaused(true);
    if (document.pointerLockElement) document.exitPointerLock();
  }, []);
  const submitCouncilCode = useCallback((event: React.FormEvent) => {
    event.preventDefault();
    const game = stateRef.current;
    const expected: Record<typeof codeChallenge, string> = {
      council: '1984', fountain: '806', metronome: '317', observatory: 'star-eclipse-moon-star', bell: '317',
      es2_board: 'oct26', es2_typewriter: '1984', es4_board: '1984', es4_ritual: 'csm',
      es4_masks: '317', es4_fountain: '806', es_lib_riddle: '9', es_lib_book: 'curse', wl_sketch: '0314',
    };
    const normalizeAnswer = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const correct = normalizeAnswer(safeCode) === normalizeAnswer(expected[codeChallenge]);
    if (correct) {
      if (codeChallenge === 'council') {
        game.items.add('floor4_key');
        game.records.add(`${game.roomId}:f3_council_safe_puzzle`);
        showStatus(TRANSLATIONS[language].story.f3_council_safe_solved);
        soundEngine.playThunderFlash();
      } else if (codeChallenge === 'fountain') {
        game.items.add('f3_fountain_solved');
        showStatus(TRANSLATIONS[language].story.fountain_code_solved.replace('{name}', playerName || ''));
        soundEngine.playSecretPassage();
      } else if (codeChallenge === 'metronome') {
        game.items.add('tuning_fork');
        showStatus(TRANSLATIONS[language].story.f2_metronome_solved);
      } else if (codeChallenge === 'observatory') {
        game.items.add('stage_fuse');
        showStatus(TRANSLATIONS[language].story.f4_obs_puzzle_solved);
      } else if (codeChallenge === 'bell') {
        game.items.add('clock_gear_2');
        queueHunter(game, game.roomId, 8); game.noiseTimer = 5;
        showStatus(TRANSLATIONS[language].story.f6_bell_solved);
        soundEngine.playBellToll(); soundEngine.playChaseSting();
      } else if (codeChallenge === 'es2_board') {
        game.items.add('es2_wing_key'); showStatus(TRANSLATIONS[language].story.es2_cls_board_solved);
      } else if (codeChallenge === 'es2_typewriter') {
        game.items.add('es2_director_key'); showStatus(TRANSLATIONS[language].story.es2_tw_solved);
      } else if (codeChallenge === 'es4_board') {
        game.items.add('es4_dir_key'); showStatus(TRANSLATIONS[language].story.es4_board_solved);
      } else if (codeChallenge === 'es4_ritual') {
        game.items.add('es4_watcher_awakened'); game.items.add('es4_f2_key'); queueHunter(game, game.roomId, 10);
        showStatus(TRANSLATIONS[language].story.es4_watcher_birth_1); soundEngine.playChaseSting();
      } else if (codeChallenge === 'es4_masks') {
        game.items.add('es4_f3_key'); showStatus(TRANSLATIONS[language].story.es4_f2_masks_solved);
      } else if (codeChallenge === 'es4_fountain') {
        game.items.add('es4_knight_sword'); game.items.add('es4_f3_fountain_done'); showStatus(TRANSLATIONS[language].story.es4_f3_fountain_done); soundEngine.playSecretPassage();
      } else if (codeChallenge === 'es_lib_riddle') {
        game.items.add('es_lib_key_2'); showStatus(TRANSLATIONS[language].story.es_lib5_riddle_solved.replace('{name}', playerName || ''));
      } else if (codeChallenge === 'es_lib_book') {
        game.items.add('es_lib_key_3'); showStatus(TRANSLATIONS[language].story.es_lib8_quiz_solved.replace('{name}', playerName || ''));
      } else {
        game.items.add('wl_art_key'); showStatus(TRANSLATIONS[language].story.found_item.replace('{item}', TRANSLATIONS[language].items.wl_art_key.name));
      }
      soundEngine.playItemPickup();
    } else {
      game.sanity = Math.max(0, game.sanity - 10);
      game.noiseTimer = 5;
      if (cameraState.current) { game.noiseX = cameraState.current.position.x; game.noiseZ = cameraState.current.position.z; }
      setSanity(game.sanity);
      const story = TRANSLATIONS[language].story;
      showStatus(codeChallenge === 'council' ? story.f3_council_safe_wrong : codeChallenge === 'fountain' ? TRANSLATIONS[language].fountainCodeWrong : codeChallenge === 'metronome' ? story.f2_metronome_wrong : codeChallenge === 'observatory' ? story.f4_obs_puzzle_wrong : codeChallenge === 'bell' ? story.f6_bell_wrong : codeChallenge === 'es2_board' ? story.es2_cls_board_wrong : codeChallenge === 'es2_typewriter' ? story.es2_tw_wrong : codeChallenge === 'es4_board' ? story.es4_board_wrong : codeChallenge === 'es4_ritual' ? story.es4_basement_ritual_wrong : codeChallenge === 'es4_masks' ? story.es4_f2_masks_wrong : codeChallenge === 'es4_fountain' ? TRANSLATIONS[language].es4FountainWrong : codeChallenge === 'es_lib_riddle' ? story.es_lib5_riddle_wrong : codeChallenge === 'es_lib_book' ? story.es_lib8_quiz_wrong : TRANSLATIONS[language].story.wl_need_art_key);
      soundEngine.playHitDamage();
    }
    game.paused = false;
    setPaused(false);
    setSafeCodeOpen(false);
    setSafeCode('');
    if (controlMode !== 'touch') mountRef.current?.querySelector('canvas')?.requestPointerLock?.();
  }, [codeChallenge, controlMode, language, playerName, safeCode, showStatus]);

  const restartRun = useCallback(() => {
    soundEngine.stopAmbientDrone();
    Object.assign(stateRef.current, { active: false, paused: false, roomId: LILY_BOOK_ROOM, yaw: Math.PI, pitch: 0, torchOn: true, status: '', visited: new Set<RoomId>([LILY_BOOK_ROOM]), records: new Set<string>(), items: new Set<string>(), openDoors: new Set<string>(), battery: 100, booksCollected: 0, scavengerSpots: new Map<string, { x: number; y: number }>(), hunterActive: false, hunterWarmup: 0, hunterArrivalDelay: 0, hunterRoom: LILY_BOOK_ROOM, hunterMood: 'stalking', sanity: 100, stamina: 100, breathIntensity: 0, crouched: false, noiseTimer: 0, noiseX: 0, noiseZ: 0, attackCooldown: 0, hunterContactTime: 0, damageFlash: 0, escaped: false, caught: false });
    keyRef.current.clear();
    setActive(false); setPaused(false); setRoomId(LILY_BOOK_ROOM); setTorchOn(true); setStatus(''); setSanity(100); setStamina(100); setBattery(100); setBookCount(0); setBreathIntensity(0); setEndingChoice(false); setSafeCodeOpen(false); setSafeCode(''); setStoryLines([]); storyLinesRef.current = []; setStoryLineIndex(-1); setEndingText(''); setEscaped(false); setCaught(false); setDamageFlash(false); setJumpscareActive(false); setRunEpoch((epoch) => epoch + 1);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a0e);
    scene.fog = new THREE.FogExp2(0x080b10, 0.016);
    const hemisphere = new THREE.HemisphereLight(0x788895, 0x100d0c, 0.37);
    scene.add(hemisphere);
    const camera = new THREE.PerspectiveCamera(68, 1, 0.06, 90);
    const initialRoom = ROOMS[LILY_BOOK_ROOM];
    const spawn = roomPoint(initialRoom.spawnX, initialRoom.spawnY, 0, 0, initialRoom);
    camera.position.set(spawn.x, PLAYER_HEIGHT, spawn.z);
    cameraState.current = camera;
    setWebglError(false);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: controlMode !== 'touch', alpha: false, powerPreference: 'high-performance' });
    } catch (error) {
      console.error('Não foi possível inicializar o renderer WebGL do jogo 3D:', error);
      setWebglErrorReason(error instanceof Error ? error.message : 'WebGL não suportado neste dispositivo.');
      setWebglError(true);
      setWebglReady(false);
      return;
    }
    setWebglReady(true);
    setWebglError(false);
    setWebglErrorReason('');
    let running = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, controlMode === 'touch' ? 1 : 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.97;
    renderer.shadowMap.enabled = controlMode !== 'touch';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'block h-full w-full outline-none';
    renderer.domElement.setAttribute('aria-label', 'Lily first-person school courtyard survival game');
    mount.appendChild(renderer.domElement);
    const onWebGLContextLost = (event: Event) => {
      event.preventDefault();
      running = false;
      stateRef.current.active = false;
      stateRef.current.paused = true;
      setActive(false);
      setPaused(true);
      setWebglReady(false);
      setWebglErrorReason('O contexto gráfico WebGL foi perdido. Feche outras aplicações ou reduza a carga gráfica e tente novamente.');
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onWebGLContextLost);
    const flashlight = new THREE.SpotLight(0xffe8ce, 27, 23, Math.PI / 8, 0.62, 1.75);
    flashlight.position.set(0.405, -0.265, -1.13);
    flashlight.castShadow = true;
    flashlight.shadow.mapSize.set(controlMode === 'touch' ? 256 : 512, controlMode === 'touch' ? 256 : 512);
    flashlight.shadow.camera.near = 0.3;
    flashlight.shadow.camera.far = 18;
    flashlight.shadow.camera.updateProjectionMatrix();
    const beamTarget = new THREE.Object3D();
    beamTarget.position.set(0.405, -0.265, -18);
    camera.add(flashlight, beamTarget);
    flashlight.target = beamTarget;
    const fill = new THREE.PointLight(0xffdfc2, 0.52, 3.8, 2);
    fill.position.set(0.405, -0.265, -1.08);
    camera.add(fill);
    scene.add(camera);
    // First-person hands and flashlight stay attached to the camera; the world character model is intentionally not rendered.
    const hand = new THREE.Group();
    const sleeveMaterial = new THREE.MeshStandardMaterial({ color: 0x171a1d, roughness: 0.94, metalness: 0.01 });
    const skinMaterial = new THREE.MeshStandardMaterial({ color: 0x80695d, roughness: 0.82, metalness: 0.01 });
    const cuffMaterial = new THREE.MeshStandardMaterial({ color: 0x292d30, roughness: 0.88 });
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.095, 0.36, 14), sleeveMaterial);
    sleeve.rotation.z = -0.22;
    sleeve.position.set(0.31, -0.42, -0.68);
    sleeve.castShadow = true;
    hand.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.082, 0.075, 14), cuffMaterial);
    cuff.rotation.z = -0.22; cuff.position.set(0.335, -0.285, -0.755); hand.add(cuff);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 12), skinMaterial);
    palm.scale.set(1.08, 0.68, 0.92);
    palm.position.set(0.34, -0.245, -0.805);
    palm.castShadow = true;
    hand.add(palm);
    const flashlightBodyMaterial = new THREE.MeshStandardMaterial({ color: 0x171a1b, metalness: 0.68, roughness: 0.34 });
    const flashlightGripMaterial = new THREE.MeshStandardMaterial({ color: 0x242729, metalness: 0.18, roughness: 0.82 });
    const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.31, 16), flashlightBodyMaterial);
    torchBody.rotation.x = -Math.PI / 2;
    torchBody.rotation.z = -0.12;
    torchBody.position.set(0.405, -0.265, -0.91);
    torchBody.castShadow = true;
    hand.add(torchBody);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.12, 16), flashlightGripMaterial);
    grip.rotation.x = -Math.PI / 2; grip.position.set(0.405, -0.265, -0.78); hand.add(grip);
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.075, 20), flashlightBodyMaterial);
    bezel.rotation.x = -Math.PI / 2; bezel.position.set(0.405, -0.265, -1.095); hand.add(bezel);
    const lensMaterial = new THREE.MeshStandardMaterial({ color: 0xffe8be, emissive: 0xffc36e, emissiveIntensity: 0.72, roughness: 0.2, metalness: 0.05, side: THREE.DoubleSide });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.051, 20), lensMaterial);
    lens.rotation.y = Math.PI; lens.position.set(0.405, -0.265, -1.135); hand.add(lens);
    const bezelRing = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.009, 8, 24), flashlightGripMaterial);
    bezelRing.position.set(0.405, -0.265, -1.137); hand.add(bezelRing);
    const flashlightSwitch = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 10), cuffMaterial);
    flashlightSwitch.position.set(0.405, -0.205, -0.88); hand.add(flashlightSwitch);
    for (let finger = 0; finger < 4; finger++) {
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), skinMaterial);
      knuckle.position.set(0.31 + finger * 0.045, -0.205, -0.925);
      knuckle.castShadow = true; hand.add(knuckle);
      const segment = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.065, 3, 7), skinMaterial);
      segment.rotation.z = Math.PI / 2;
      segment.position.set(0.332 + finger * 0.045, -0.222, -0.945);
      segment.castShadow = true; hand.add(segment);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.075, 3, 8), skinMaterial);
    thumb.rotation.z = -0.65; thumb.position.set(0.485, -0.248, -0.86); thumb.castShadow = true; hand.add(thumb);
    camera.add(hand);
    hand.visible = true;
    const raycaster = new THREE.Raycaster();
    rayState.current = raycaster;
    const ambient = new THREE.AmbientLight(0x53606c, 0.18);
    scene.add(ambient);
    const moonLight = new THREE.DirectionalLight(0x8293a3, 0.37);
    moonLight.position.set(24, 31, 22);
    moonLight.target.position.set(0, 0, 0);
    moonLight.castShadow = controlMode !== 'touch';
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = -39; moonLight.shadow.camera.right = 39;
    moonLight.shadow.camera.top = 30; moonLight.shadow.camera.bottom = -30;
    moonLight.shadow.camera.near = 1; moonLight.shadow.camera.far = 80;
    moonLight.shadow.camera.updateProjectionMatrix();
    moonLight.shadow.bias = -0.00018; moonLight.shadow.radius = 3;
    scene.add(moonLight, moonLight.target);
    let roomIdNow: RoomId = LILY_BOOK_ROOM;
    let patrolDoorIndex = 0;
    let nextPatrolAt = 0;
    let group: THREE.Group | null = null;
    let currentHunter: THREE.Object3D | null = null;
    let hunterParts: { leftLeg: THREE.Object3D | null; rightLeg: THREE.Object3D | null; leftArm: THREE.Object3D | null; rightArm: THREE.Object3D | null } = { leftLeg: null, rightLeg: null, leftArm: null, rightArm: null };
    let solids: WorldProp[] = [];
    let flickerLights: THREE.PointLight[] = [];
    let animatedDoorLeaves: THREE.Object3D[] = [];
    const loadRoom = (id: RoomId) => {
      if (group) {
        scene.remove(group);
        group.traverse((object) => {
          if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
            object.geometry.dispose();
            if (Array.isArray(object.material)) object.material.forEach(disposeMaterial);
            else disposeMaterial(object.material);
          } else if (object instanceof THREE.Sprite) disposeMaterial(object.material);
        });
      }
      const room = ROOMS[id];
      if (id === 'courtyard' || id === LILY_BOOK_ROOM) {
        scene.background = new THREE.Color(0x070a0e);
        scene.fog = new THREE.FogExp2(0x080b10, 0.016);
        hemisphere.intensity = 0.27;
        ambient.intensity = 0.12;
        moonLight.visible = true;
      } else {
        scene.background = new THREE.Color(0x09090d);
        scene.fog = new THREE.FogExp2(0x09090d, 0.0105);
        hemisphere.intensity = 0.52;
        ambient.intensity = 0.24;
        moonLight.visible = false;
      }
      const built = buildRoom(scene, id, stateRef.current.visited, stateRef.current.openDoors, language);
      group = built.group;
      flickerLights = [];
      animatedDoorLeaves = [];
      group.traverse((object) => {
        if (object instanceof THREE.PointLight && object.userData.flicker) flickerLights.push(object);
        if (object.name.startsWith('door-leaf:') && Number.isFinite(object.userData.targetAngle)) animatedDoorLeaves.push(object);
      });
      ROOMS[id].props.forEach((prop) => {
        const item = prop.interactId ? STORY_PICKUP_ITEMS[prop.interactId] : undefined;
        if (item && stateRef.current.items.has(item)) {
          const object = group?.getObjectByName(prop.id);
          if (object) object.visible = false;
        }
      });
      if (id === LILY_BOOK_ROOM) {
        const missingSpots = LILY_BOOK_IDS.some((bookId) => !stateRef.current.scavengerSpots.has(bookId));
        if (missingSpots) {
          const spots = findLilyBookSpots(room, built.solids, LILY_BOOK_TOTAL + LILY_BATTERY_TOTAL);
          LILY_BOOK_IDS.forEach((bookId, index) => stateRef.current.scavengerSpots.set(bookId, spots[index]));
          LILY_BATTERY_IDS.forEach((batteryId, index) => stateRef.current.scavengerSpots.set(batteryId, spots[LILY_BOOK_TOTAL + index]));
        }
        LILY_BOOK_IDS.forEach((bookId, index) => {
          if (stateRef.current.items.has(bookId)) return;
          const spot = stateRef.current.scavengerSpots.get(bookId)!;
          const pickup = buildLilyBook({ id: bookId, type: 'desk', x: spot.x, y: spot.y, w: 0.5, h: 0.5, solid: false, interactId: bookId }, room, index);
          group?.add(pickup);
        });
      }
      if (id === LILY_BOOK_ROOM) {
        const missingBatterySpots = LILY_BATTERY_IDS.some((batteryId) => !stateRef.current.scavengerSpots.has(batteryId));
        if (missingBatterySpots) {
          const spots = findLilyBookSpots(room, built.solids, LILY_BOOK_TOTAL + LILY_BATTERY_TOTAL);
          LILY_BATTERY_IDS.forEach((batteryId, index) => stateRef.current.scavengerSpots.set(batteryId, spots[LILY_BOOK_TOTAL + index]));
        }
        LILY_BATTERY_IDS.forEach((batteryId, index) => {
          if (stateRef.current.items.has(batteryId)) return;
          const spot = stateRef.current.scavengerSpots.get(batteryId)!;
          group?.add(buildLilyBattery({ id: batteryId, type: 'desk', x: spot.x, y: spot.y, w: 0.36, h: 0.36, solid: false, interactId: batteryId }, room, index));
        });
      }
      currentHunter = group.getObjectByName('3d-hunter') ?? null;
      hunterParts = {
        leftLeg: currentHunter?.getObjectByName('hunter-leg-left') ?? null,
        rightLeg: currentHunter?.getObjectByName('hunter-leg-right') ?? null,
        leftArm: currentHunter?.getObjectByName('hunter-arm-left') ?? null,
        rightArm: currentHunter?.getObjectByName('hunter-arm-right') ?? null,
      };
      const hunter = currentHunter;
      if (hunter) {
        const state = stateRef.current;
        const hunterInRoom = state.hunterActive && state.hunterArrivalDelay <= 0 && state.hunterRoom === id && !room.isSafeRoom;
        hunter.visible = hunterInRoom;
        hunter.position.set(room.width * SCALE * 0.34, 0, -room.height * SCALE * 0.34);
        if (hunterInRoom && state.active && cameraState.current) {
          const entry = cameraState.current.position;
          const spawn = findHunterSpawn(room, built.solids, entry.x, entry.z);
          hunter.position.set(spawn.x, 0, spawn.z);
        }
      }
      roomGroupState.current = group;
      solids = built.solids;
      patrolDoorIndex = 0;
      nextPatrolAt = 0;
      roomIdNow = id;
    };
    loadRoom(LILY_BOOK_ROOM);
    const keys = keyRef.current;
    const size = new THREE.Vector2();
    const resize = () => {
      const rect = mount.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const targetPixelRatio = Math.min(window.devicePixelRatio || 1, controlMode === 'touch' ? 1 : 1.5);
      if (renderer.getPixelRatio() !== targetPixelRatio) renderer.setPixelRatio(targetPixelRatio);
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.getSize(size);
    };
    resize();
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(mount);
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', resize);
    window.visualViewport?.addEventListener('resize', resize);
    let last = performance.now();
    let gamepadInteractDown = false;
    let gamepadTorchDown = false;
    let gamepadPauseDown = false;
    let lastHudUpdate = 0;
    let eyeHeight = PLAYER_HEIGHT;
    let playerIsMoving = false;
    let playerIsSprinting = false;
    let lastNoiseTime = 0;
    const direction = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const previousPosition = new THREE.Vector3();
    const hunterToPlayer = new THREE.Vector3();
    const hunterTarget = new THREE.Vector3();
    const sightDirection = new THREE.Vector3();
    const sightRay = new THREE.Raycaster();
    let lastSightCheck = 0;
    let hunterHasSight = false;
    let nextAmbientCue = performance.now() + 8500;
    let animationId = 0;
    let fpsFrameCount = 0;
    let lastFpsSample = performance.now();
    const animate = (now: number) => {
      if (!running) return;
      try {
      animationId = requestAnimationFrame(animate);
      fpsFrameCount++;
      if (now - lastFpsSample >= 1000) {
        setFps(Math.round(fpsFrameCount * 1000 / (now - lastFpsSample)));
        fpsFrameCount = 0;
        lastFpsSample = now;
      }
      const dt = Math.min(0.045, Math.max(0.001, (now - last) / 1000));
      last = now;
      const state = stateRef.current;
      if (!state.active || state.paused) { playerIsMoving = false; playerIsSprinting = false; }
      const pads = navigator.getGamepads?.() ?? [];
      const pad = [...pads].find(Boolean);
      const startPressed = Boolean(pad?.buttons[0]?.pressed);
      if (!state.active && startPressed && !gamepadInteractDown) { gamepadInteractDown = true; startGame(); }
      if (state.active && state.paused && startPressed && !gamepadInteractDown) { gamepadInteractDown = true; if (storyLineIndexRef.current >= 0) advanceStoryLine(); else resumeGame(); }
      if (!startPressed) gamepadInteractDown = false;
      for (const light of flickerLights) {
        const phase = Number(light.userData.phase) || 0;
        const baseIntensity = Number(light.userData.baseIntensity) || 1.8;
        const flutter = 0.88 + Math.sin(now * 0.012 + phase) * 0.08 + Math.sin(now * 0.037 + phase * 1.7) * 0.035;
        const briefDrop = Math.sin(now * 0.005 + phase * 3) > 0.992 ? 0.18 : 1;
        light.intensity = baseIntensity * flutter * briefDrop;
      }
      for (const leaf of animatedDoorLeaves) {
        const targetAngle = Number(leaf.userData.targetAngle);
        const angleDelta = targetAngle - leaf.rotation.y;
        leaf.rotation.y += Math.sign(angleDelta) * Math.min(Math.abs(angleDelta), dt * 1.9);
      }
      const lowBatteryMultiplier = 0.58 + 0.42 * (state.battery / 100);
      flashlight.intensity = state.torchOn ? (27 + Math.sin(now / 260) * 0.35 - (state.sanity < 38 && Math.sin(now / 41) > 0.94 ? 14 : 0)) * lowBatteryMultiplier : 0;
      fill.intensity = state.torchOn ? (state.sanity < 38 && Math.sin(now / 41) > 0.94 ? 0.08 : 0.52) * lowBatteryMultiplier : 0.035;
      lensMaterial.emissiveIntensity = state.torchOn ? 0.72 * lowBatteryMultiplier : 0.015;
      const handSway = Math.sin(now * (playerIsMoving ? (playerIsSprinting ? 0.018 : 0.012) : 0.0015));
      hand.position.set(handSway * (playerIsMoving ? 0.018 : 0.004), Math.abs(handSway) * (playerIsMoving ? 0.018 : 0.005), 0);
      hand.rotation.z = handSway * (playerIsMoving ? 0.025 : 0.008);
      if (state.active && !state.paused) {
        if (state.roomId !== roomIdNow) loadRoom(state.roomId);
        let moveX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
        let moveY = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        moveX += touchMoveRef.current.x;
        moveY += touchMoveRef.current.y;
        if (pad) {
          moveX += Math.abs(pad.axes[0] ?? 0) > 0.13 ? pad.axes[0] : 0;
          moveY -= Math.abs(pad.axes[1] ?? 0) > 0.13 ? pad.axes[1] : 0;
          const lookX = Math.abs(pad.axes[2] ?? 0) > 0.14 ? pad.axes[2] : 0;
          const lookY = Math.abs(pad.axes[3] ?? 0) > 0.14 ? pad.axes[3] : 0;
          state.yaw -= lookX * dt * 2.5;
          state.pitch = clamp(state.pitch - lookY * dt * 1.8, -1.23, 1.23);
          const interactDown = Boolean(pad.buttons[0]?.pressed);
          if (interactDown && !gamepadInteractDown) interact();
          gamepadInteractDown = interactDown;
          const torchDown = Boolean(pad.buttons[1]?.pressed);
          if (torchDown && !gamepadTorchDown) toggleTorch();
          gamepadTorchDown = torchDown;
          const pauseDown = Boolean(pad.buttons[9]?.pressed);
          if (pauseDown && !gamepadPauseDown) pauseGame();
          gamepadPauseDown = pauseDown;
        }
        moveX = clamp(moveX, -1, 1);
        moveY = clamp(moveY, -1, 1);
        const wantsCrouch = keys.has('KeyC') || keys.has('ControlLeft') || keys.has('ControlRight') || touchCrouchRef.current;
        state.crouched = wantsCrouch;
        const wantsSprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || Boolean(pad?.buttons[10]?.pressed) || touchSprintRef.current;
        const sprinting = wantsSprint && !state.crouched && state.stamina > 1 && (moveX !== 0 || moveY !== 0);
        if (sprinting) state.stamina = Math.max(0, state.stamina - dt * 24);
        else state.stamina = Math.min(100, state.stamina + dt * (state.crouched ? 10 : 18));
        playerIsSprinting = sprinting;
        if (state.torchOn) {
          state.battery = Math.max(0, state.battery - dt * 0.14);
          if (state.battery === 0) {
            state.torchOn = false; setTorchOn(false);
            showStatus(language === 'en' ? 'Flashlight battery depleted. Find a spare.' : 'A pilha da lanterna acabou. Procura uma bateria suplente.');
          }
        }
        const speed = sprinting ? 5.15 : state.crouched ? 1.55 : 3.05;
        if (Math.abs(moveX) + Math.abs(moveY) > 0.05) {
          soundEngine.playFootstep(sprinting);
          if (sprinting && now - lastNoiseTime > 1100) {
            state.noiseTimer = 5;
            state.noiseX = camera.position.x;
            state.noiseZ = camera.position.z;
            lastNoiseTime = now;
          }
        }
        forward.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
        right.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
        direction.copy(forward).multiplyScalar(moveY).addScaledVector(right, moveX);
        if (direction.lengthSq() > 1) direction.normalize();
        playerIsMoving = direction.lengthSq() > 0.01;
        previousPosition.copy(camera.position);
        const nextX = camera.position.x + direction.x * speed * dt;
        const nextZ = camera.position.z + direction.z * speed * dt;
        const room = ROOMS[roomIdNow];
        const halfW = room.width * SCALE / 2;
        const halfD = room.height * SCALE / 2;
        let allowX = Math.abs(nextX) < halfW - 0.55;
        let allowZ = Math.abs(nextZ) < halfD - 0.55;
        room.doors.forEach((door) => {
          const side = doorSide(door, room);
          const portal = doorPoint(door, room);
          const vertical = side === 'west' || side === 'east' || (side === 'inner' && door.h > door.w);
          const span = Math.max(1.02, (vertical ? door.h : door.w) * SCALE);
          const along = vertical ? nextZ : nextX;
          const portalAlong = vertical ? portal.z : portal.x;
          const aligned = Math.abs(along - portalAlong) < span / 2 - 0.18;
          if (!aligned) return;
          const canPass = state.openDoors.has(doorStateId(roomIdNow, door.id));
          if (side === 'inner') {
            const currentAxis = vertical ? previousPosition.x : previousPosition.z;
            const nextAxis = vertical ? nextX : nextZ;
            const plane = vertical ? portal.x : portal.z;
            const crossedPlane = (currentAxis - plane) * (nextAxis - plane) <= 0;
            if (crossedPlane && !canPass) { if (vertical) allowX = false; else allowZ = false; }
            return;
          }
          const nearWall = side === 'west' ? nextX < -halfW + 0.75
            : side === 'east' ? nextX > halfW - 0.75
              : side === 'north' ? nextZ < -halfD + 0.75 : nextZ > halfD - 0.75;
          if (!nearWall) return;
          if (!canPass) { if (vertical) allowX = false; else allowZ = false; return; }
          if (side === 'west') allowX = nextX > -halfW - 0.22;
          else if (side === 'east') allowX = nextX < halfW + 0.22;
          else if (side === 'north') allowZ = nextZ > -halfD - 0.22;
          else if (side === 'south') allowZ = nextZ < halfD + 0.22;
        });
        if (allowX && intersectsFloorCutout(room, nextX, previousPosition.z)) allowX = false;
        const candidateX = allowX ? nextX : previousPosition.x;
        if (allowZ && intersectsFloorCutout(room, candidateX, nextZ)) allowZ = false;
        if (allowX) camera.position.x = nextX;
        if (allowZ) camera.position.z = nextZ;
        // Simple, data-driven collision against the original game's solid props.
        solids.forEach((prop) => {
          const p = roomPoint(prop.x, prop.y, prop.w, prop.h, room);
          const hx = Math.max(0.33, prop.w * SCALE * 0.39) + 0.27;
          const hz = Math.max(0.33, prop.h * SCALE * 0.39) + 0.27;
          if (Math.abs(camera.position.x - p.x) < hx && Math.abs(camera.position.z - p.z) < hz) {
            const dx = camera.position.x - previousPosition.x;
            const dz = camera.position.z - previousPosition.z;
            if (Math.abs(dx) > Math.abs(dz)) camera.position.x = previousPosition.x;
            else camera.position.z = previousPosition.z;
          }
        });
        const exitDoor = room.doors.find((door) => {
          const side = doorSide(door, room);
          const portal = doorPoint(door, room);
          const vertical = side === 'west' || side === 'east' || (side === 'inner' && door.h > door.w);
          const span = Math.max(1.02, (vertical ? door.h : door.w) * SCALE);
          if (Math.abs((vertical ? camera.position.z : camera.position.x) - (vertical ? portal.z : portal.x)) > span / 2 - 0.18) return false;
          if (!state.openDoors.has(doorStateId(roomIdNow, door.id))) return false;
          if (side === 'inner') {
            const before = vertical ? previousPosition.x - portal.x : previousPosition.z - portal.z;
            const after = vertical ? camera.position.x - portal.x : camera.position.z - portal.z;
            return before * after <= 0 && Math.abs(after) > 0.3;
          }
          return side === 'west' ? camera.position.x < -halfW + 0.08
            : side === 'east' ? camera.position.x > halfW - 0.08
              : side === 'north' ? camera.position.z < -halfD + 0.08 : camera.position.z > halfD - 0.08;
        });
        if (exitDoor) {
          const targetRoom = ROOMS[exitDoor.targetRoom];
          const target = roomPoint(exitDoor.targetX, exitDoor.targetY, 0, 0, targetRoom);
          state.roomId = exitDoor.targetRoom;
          state.visited.add(exitDoor.targetRoom);
          if (state.hunterActive) { state.hunterRoom = exitDoor.targetRoom; state.hunterArrivalDelay = 1.8; }
          state.noiseTimer = 2.2; state.noiseX = target.x; state.noiseZ = target.z;
          camera.position.set(target.x, PLAYER_HEIGHT, target.z);
          setRoomId(exitDoor.targetRoom);
          soundEngine.playDoorCreak();
          if (exitDoor.targetRoom === 'f3_lounge' && !state.items.has('yumo_intro_done')) {
            state.items.add('yumo_intro_done');
            startStoryLines([TRANSLATIONS[language].story.yumo_intro_1, TRANSLATIONS[language].story.yumo_intro_2, TRANSLATIONS[language].story.yumo_intro_3, TRANSLATIONS[language].story.yumo_intro_4]);
          }
        }
        const targetEyeHeight = state.crouched ? 1.08 : PLAYER_HEIGHT;
        eyeHeight += (targetEyeHeight - eyeHeight) * Math.min(1, dt * 10);
        const walkBob = playerIsMoving ? Math.sin(now * (playerIsSprinting ? 0.021 : 0.015)) * (playerIsSprinting ? 0.052 : 0.025) : 0;
        const anxiousBreathBob = Math.sin(now * 0.0025) * 0.016 * state.breathIntensity;
        camera.position.y = eyeHeight + walkBob + anxiousBreathBob;
        camera.rotation.order = 'YXZ';
        camera.rotation.set(state.pitch, state.yaw, state.sanity < 45 ? Math.sin(now / 95) * (45 - state.sanity) * 0.00055 : 0);
        if (state.roomId !== roomIdNow) loadRoom(state.roomId);
        state.noiseTimer = Math.max(0, state.noiseTimer - dt);
        state.attackCooldown = Math.max(0, state.attackCooldown - dt);
        if (now >= nextAmbientCue && !ROOMS[roomIdNow].isSafeRoom && state.hunterMood !== 'chasing') {
          const cue = Math.random();
          if (roomIdNow === 'courtyard' || roomIdNow === LILY_BOOK_ROOM) {
            if (cue < 0.38) soundEngine.playPaperRustle();
            else if (cue < 0.76) soundEngine.playGhostWhisper();
            else soundEngine.playLightTubeBuzz();
          } else if (cue < 0.44) soundEngine.playDeskCreak();
          else if (cue < 0.76) soundEngine.playGhostWhisper();
          else soundEngine.playLightTubeBuzz();
          nextAmbientCue = now + 11500 + Math.random() * 14000;
        }
        state.damageFlash = Math.max(0, state.damageFlash - dt);
        const hunter = currentHunter;
        if (state.hunterArrivalDelay > 0) {
          state.hunterArrivalDelay = Math.max(0, state.hunterArrivalDelay - dt);
          if (state.hunterArrivalDelay === 0 && state.hunterRoom === roomIdNow && hunter && !ROOMS[roomIdNow].isSafeRoom) {
            const spawn = findHunterArrivalSpot(ROOMS[roomIdNow], solids, camera.position.x, camera.position.z);
            hunter.position.set(spawn.x, 0, spawn.z);
          }
        }
        if (!state.hunterActive && state.hunterWarmup > 0) {
          state.hunterWarmup = Math.max(0, state.hunterWarmup - dt);
          if (state.hunterWarmup === 0) {
            state.hunterActive = true;
            state.hunterRoom = roomIdNow;
            if (!ROOMS[roomIdNow].isSafeRoom && hunter) {
              const spawn = findHunterSpawn(ROOMS[roomIdNow], solids, camera.position.x, camera.position.z);
              hunter.position.set(spawn.x, 0, spawn.z);
            }
          }
        }
        const hunterPresent = Boolean(hunter && state.hunterActive && state.hunterArrivalDelay <= 0 && state.hunterRoom === roomIdNow && !ROOMS[roomIdNow].isSafeRoom);
        if (hunter) hunter.visible = hunterPresent;
        if (hunter && hunterPresent) {
          const gaitSpeed = state.hunterMood === 'chasing' ? 0.017 : state.hunterMood === 'searching' ? 0.01 : 0.006;
          const gait = Math.sin(now * gaitSpeed);
          const { leftLeg, rightLeg, leftArm, rightArm } = hunterParts;
          if (leftLeg) leftLeg.rotation.x = gait * (state.hunterMood === 'chasing' ? 0.5 : 0.24);
          if (rightLeg) rightLeg.rotation.x = -gait * (state.hunterMood === 'chasing' ? 0.5 : 0.24);
          if (leftArm) leftArm.rotation.x = -gait * 0.22 - (state.hunterMood === 'chasing' ? 0.16 : 0);
          if (rightArm) rightArm.rotation.x = gait * 0.22 - (state.hunterMood === 'chasing' ? 0.16 : 0);
          const walkHunterToward = (targetX: number, targetZ: number, speed: number) => {
            const roomData = ROOMS[roomIdNow];
            const next = getHunterStepToward(
              { x: hunter.position.x, z: hunter.position.z },
              { x: targetX, z: targetZ },
              speed * dt,
              (x, z) => canHunterOccupy(roomData, solids, x, z),
            );
            hunter.position.x = next.x;
            hunter.position.z = next.z;
          };
          hunterToPlayer.set(camera.position.x - hunter.position.x, 0, camera.position.z - hunter.position.z);
          const distance = hunterToPlayer.length();
          if (now - lastSightCheck > 120) {
            sightDirection.set(hunter.position.x, 1.2, hunter.position.z).sub(camera.position);
            const lineDistance = sightDirection.length();
            sightRay.set(camera.position, sightDirection.normalize());
            hunterHasSight = !sightRay.intersectObjects(group?.children ?? [], true).some((hit) => hit.distance < lineDistance - 0.55 && !isDescendantOf(hit.object, hunter));
            lastSightCheck = now;
          }
          const visibilityRange = getLilyHunterVisionRange(state.torchOn, state.crouched, sprinting, state.booksCollected);
          const seesPlayer = hunterHasSight && distance < visibilityRange;
          const heardPlayer = state.noiseTimer > 0;
          const nextMood = seesPlayer ? 'chasing' : heardPlayer ? 'searching' : 'stalking';
          if (state.hunterMood !== nextMood) state.hunterMood = nextMood;
          hunterToPlayer.normalize();
          if (seesPlayer || heardPlayer) {
            if (seesPlayer) {
              hunterTarget.set(camera.position.x, 0, camera.position.z);
              state.noiseX = camera.position.x; state.noiseZ = camera.position.z;
              // Keep a short, fair search at the last sighting instead of giving the ghost perfect tracking.
              state.noiseTimer = Math.max(state.noiseTimer, 1.8);
            } else hunterTarget.set(state.noiseX, 0, state.noiseZ);
            const speed = getLilyHunterSpeed(state.hunterMood, state.booksCollected);
            walkHunterToward(hunterTarget.x, hunterTarget.z, speed);
          } else {
            // Quietly patrol this room's existing door route instead of homing in through walls.
            const route = ROOMS[roomIdNow].doors;
            if (route.length && now >= nextPatrolAt) {
              patrolDoorIndex = (patrolDoorIndex + 1) % route.length;
              const patrolDoor = route[patrolDoorIndex];
              const patrolPoint = doorPoint(patrolDoor, ROOMS[roomIdNow]);
              hunterTarget.set(patrolPoint.x, 0, patrolPoint.z);
              nextPatrolAt = now + 4200;
            }
            if (Math.hypot(hunterTarget.x - hunter.position.x, hunterTarget.z - hunter.position.z) > 0.35) walkHunterToward(hunterTarget.x, hunterTarget.z, getLilyHunterSpeed('stalking'));
          }
          hunter.position.y = 0.22 + Math.sin(now / 510) * 0.12;
          hunter.lookAt(camera.position.x, 1.15, camera.position.z);
          const currentDistance = Math.hypot(camera.position.x - hunter.position.x, camera.position.z - hunter.position.z);
          state.breathIntensity = getLilyBreathIntensity(currentDistance);
          soundEngine.updateLilyBreathing(state.breathIntensity);
          soundEngine.updateHeartbeat(currentDistance * 48, false);
          soundEngine.playStalkerFootstep(state.hunterMood === 'chasing', currentDistance * 48);
          soundEngine.updateMusicState(state.hunterMood === 'chasing', false);
          if (currentDistance < 0.68 && state.attackCooldown <= 0) {
            state.hunterContactTime += dt;
            if (state.hunterContactTime >= 0.9) {
              state.caught = true; state.active = false; state.paused = true; state.attackCooldown = 99;
              setActive(false); setPaused(true); setCaught(true); setDamageFlash(true);
              soundEngine.playThunderFlash(); soundEngine.stopAmbientDrone();
              showStatus(storyCopy.caughtStatus);
              if (document.pointerLockElement) document.exitPointerLock();
            }
          } else state.hunterContactTime = 0;
        } else {
          state.breathIntensity = 0;
          soundEngine.updateHeartbeat(10000, false);
          soundEngine.updateMusicState(false, false);
        }
        for (const prop of room.props) {
          if (!prop.hasJumpscare || state.items.has(`jumpscare:${prop.id}`)) continue;
          const scarePoint = roomPoint(prop.x, prop.y, prop.w, prop.h, room);
          if (Math.hypot(camera.position.x - scarePoint.x, camera.position.z - scarePoint.z) < 1.45) {
            triggerJumpscare(prop.id);
            state.sanity = Math.max(20, state.sanity - 5);
            break;
          }
        }
        if (ROOMS[roomIdNow].isSafeRoom) state.hunterMood = 'stalking';
        const roomFear = ROOMS[roomIdNow].isSafeRoom ? -1.6 : 0.12;
        const fearDrain = roomFear + (state.hunterMood === 'chasing' ? 2.3 : state.hunterMood === 'searching' ? 0.8 : 0) + state.breathIntensity * 1.15 + (!state.torchOn ? 0.7 : 0);
        state.sanity = clamp(state.sanity - fearDrain * dt, 20, 100);
        if (now - lastHudUpdate > 140) {
          setSanity(state.sanity);
          setStamina(state.stamina);
          setBattery(state.battery);
          setBreathIntensity(state.breathIntensity);
          lastHudUpdate = now;
        }

      }
      renderer.render(scene, camera);
      } catch (error) {
        running = false;
        stateRef.current.active = false;
        stateRef.current.paused = true;
        const detail = error instanceof Error ? error.message : String(error);
        console.error('A atualização 3D foi interrompida:', error);
        setActive(false);
        setPaused(true);
        setWebglReady(false);
        setWebglErrorReason(`A atualização 3D foi interrompida: ${detail}`);
        setWebglError(true);
      }
    };
    animationId = requestAnimationFrame(animate);
    const onKeyDown = (event: KeyboardEvent) => {
      if (storyLineIndexRef.current >= 0) {
        if (['Enter', 'Space', 'KeyE'].includes(event.code)) advanceStoryLine();
        event.preventDefault();
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      keys.add(event.code);
      if (event.repeat) return;
      if (event.code === 'Enter' && !stateRef.current.active) startGame();
      else if (event.code === 'Enter' && stateRef.current.paused) resumeGame();
      else if (event.code === 'KeyE') interact();
      if (event.code === 'KeyF') toggleTorch();
      if (event.code === 'Escape' && stateRef.current.active) pauseGame();
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code);
    const onMouseMove = (event: MouseEvent) => {
      if (document.pointerLockElement === renderer.domElement && stateRef.current.active && !stateRef.current.paused) {
        stateRef.current.yaw -= event.movementX * 0.0022;
        stateRef.current.pitch = clamp(stateRef.current.pitch - event.movementY * 0.002, -1.23, 1.23);
      }
    };
    const onPointerLockChange = () => { if (document.pointerLockElement !== renderer.domElement && stateRef.current.active && !stateRef.current.paused && controlMode !== 'touch') { stateRef.current.paused = true; setPaused(true); } };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        if (event.clientX < window.innerWidth * 0.45) {
          joyOriginRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        } else dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      const joy = joyOriginRef.current;
      if (joy?.id === event.pointerId) {
        touchMoveRef.current = { x: clamp((event.clientX - joy.x) / 48, -1, 1), y: clamp((joy.y - event.clientY) / 48, -1, 1) };
      }
      const drag = dragRef.current;
      if (drag?.id === event.pointerId && stateRef.current.active && !stateRef.current.paused) {
        stateRef.current.yaw -= (event.clientX - drag.x) * 0.005;
        stateRef.current.pitch = clamp(stateRef.current.pitch - (event.clientY - drag.y) * 0.004, -1.23, 1.23);
        drag.x = event.clientX; drag.y = event.clientY;
      }
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'touch') touchSprintRef.current = false;
      if (joyOriginRef.current?.id === event.pointerId) { joyOriginRef.current = null; touchMoveRef.current = { x: 0, y: 0 }; }
      if (dragRef.current?.id === event.pointerId) dragRef.current = null;
    };
    mount.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    return () => {
      running = false;
      cancelAnimationFrame(animationId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      window.visualViewport?.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('webglcontextlost', onWebGLContextLost);
      mount.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      soundEngine.stopAmbientDrone();
      soundEngine.updateMusicState(false, false);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) { object.geometry.dispose(); if (Array.isArray(object.material)) object.material.forEach(disposeMaterial); else disposeMaterial(object.material); }
        else if (object instanceof THREE.Sprite) disposeMaterial(object.material);
      });
      disposeCachedSceneTextures();
      renderer.dispose();
      renderer.domElement.remove();
      cameraState.current = null; roomGroupState.current = null; rayState.current = null;
    };
  }, [advanceStoryLine, controlMode, interact, language, pauseGame, resumeGame, runEpoch, showStatus, startGame, toggleTorch, triggerJumpscare]);


  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#08090d] text-white select-none" style={{ touchAction: 'none' }}>
      <div ref={mountRef} className="absolute inset-0" onClick={() => { if (active && !paused && storyLineIndex < 0 && controlMode !== 'touch' && !document.pointerLockElement) mountRef.current?.querySelector('canvas')?.requestPointerLock?.(); }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse at center, transparent 34%, rgba(32,0,5,${0.24 + (100 - sanity) / 165}) 100%)` }} />
      {active && !paused && breathIntensity > 0.06 && <div className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-500" style={{ opacity: breathIntensity, background: 'radial-gradient(ellipse at center, transparent 42%, rgba(75, 14, 23, 0.62) 100%)' }} />}
      {active && !paused && breathIntensity > 0.58 && <p className="pointer-events-none absolute bottom-14 left-1/2 z-20 -translate-x-1/2 text-[9px] tracking-[.28em] text-red-100/70 drop-shadow-[0_1px_5px_rgba(0,0,0,.95)]">{language === 'en' ? 'LILY IS BREATHING SLOWLY' : language === 'es' ? 'LILY RESPIRA CON DIFICULTAD' : language === 'fr' ? 'LILY RESPIRE LENTEMENT' : language === 'it' ? 'LILY RESPIRA LENTAMENTE' : language === 'zh-CN' ? '莉莉的呼吸越来越缓慢' : 'LILY RESPIRA CADA VEZ MAIS DEVAGAR'}</p>}
      {webglError && <div role="alert" className="absolute inset-0 z-[80] flex flex-col items-center justify-center gap-4 bg-[#08090d]/95 p-6 text-center">
        <h2 className="font-display text-xl text-red-300">O jogo 3D não conseguiu iniciar</h2>
        <p className="max-w-md text-sm leading-relaxed text-zinc-300">{webglErrorReason || 'O WebGL ou o ciclo de desenho 3D parou. Verifica o ecrã e tenta reiniciar.'}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className="min-h-11 border border-red-700 bg-red-950 px-5 text-sm font-semibold text-white">Tentar novamente</button>
          <button type="button" onClick={() => setScreenCheckOpen(true)} className="min-h-11 border border-sky-800 bg-sky-950/40 px-5 text-sm text-sky-100">Verificar ecrã</button>
          <button type="button" onClick={onBack} className="min-h-11 border border-zinc-700 bg-zinc-900 px-5 text-sm text-zinc-200">Voltar ao menu</button>
        </div>
      </div>}
      {screenCheckOpen && <div role="dialog" aria-modal="true" aria-labelledby="screen-check-title" className="absolute inset-0 z-[90] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
        <section className="w-full max-w-md border border-sky-900/60 bg-[#090d13] p-5 text-left shadow-2xl">
          <div className="flex items-center gap-2"><Monitor className="h-5 w-5 text-sky-300"/><h2 id="screen-check-title" className="text-lg font-semibold text-white">Verificação do ecrã</h2></div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="border border-white/10 bg-black/30 p-2"><span className="block text-zinc-500">Área visível</span><strong className="text-zinc-100">{viewport.width} × {viewport.height} px</strong><span className="mt-1 block text-[10px] text-zinc-500">Físico estimado: {Math.round(viewport.width * viewport.dpr)} × {Math.round(viewport.height * viewport.dpr)}</span></div>
            <div className="border border-white/10 bg-black/30 p-2"><span className="block text-zinc-500">Orientação / densidade</span><strong className="text-zinc-100">{viewport.orientation} · {viewport.dpr.toFixed(1)}×</strong></div>
            <div className="border border-white/10 bg-black/30 p-2"><span className="block text-zinc-500">Renderização 3D</span><strong className={webglError ? 'text-red-300' : webglReady ? 'text-emerald-300' : 'text-amber-200'}>{webglError ? 'Erro detetado' : webglReady ? `WebGL ativo · ${fps || '…'} FPS` : 'A verificar'}</strong></div>
            <div className="border border-white/10 bg-black/30 p-2"><span className="block text-zinc-500">Ecrãs / dispositivo</span><strong className="text-zinc-100">{dualScreen.detected ? `${dualScreen.screenCount} · ${dualScreen.handheldModel ?? 'dual-screen'}` : `${viewport.screenCount} · ${viewport.osLabel}`}</strong></div>
          </div>
          {!screenSizeValid && <p className="mt-3 border border-amber-800/50 bg-amber-950/20 p-2 text-xs text-amber-100">Área visível muito pequena para o jogo 3D. Roda o dispositivo ou sai do modo de janela dividida.</p>}
          {webglReady && active && fps > 0 && fps < 18 && <p className="mt-3 border border-amber-800/50 bg-amber-950/20 p-2 text-xs text-amber-100">Desempenho baixo ({fps} FPS). Fecha outras aplicações 3D ou reduz a resolução do ecrã.</p>}
          {dualScreen.detected && <p className="mt-3 border border-sky-900/40 bg-sky-950/20 p-2 text-xs text-sky-100">Dispositivo de dois ecrãs detetado · {dualScreenPreset?.name ?? dualScreen.handheldModel ?? 'dispositivo dobrável'}{dualScreenPreset ? ` · ${dualScreenPreset.specs}` : ''} · orientação {dualScreen.orientation} · painel superior {dualScreen.topPanePx}px · dobradiça {dualScreen.hingePx}px · painel inferior {dualScreen.bottomPanePx}px{dualScreen.isCompactHandheld ? ' · formato compacto' : ''}</p>}
          {webglErrorReason && <p className="mt-3 break-words border border-red-900/50 bg-red-950/25 p-2 text-xs text-red-200">{webglErrorReason}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={screenCheckBusy} onClick={async () => { setScreenCheckBusy(true); await probeMultiScreenDisplays(true); setScreenCheckBusy(false); }} className="min-h-10 flex-1 border border-sky-800 bg-sky-950/50 px-3 text-xs text-sky-100 disabled:opacity-50">{screenCheckBusy ? 'A verificar…' : 'Detetar ecrãs ligados'}</button>
            {active && !webglError && <button type="button" onClick={() => { setScreenCheckOpen(false); stateRef.current.paused = false; setPaused(false); }} className="min-h-10 border border-emerald-800 bg-emerald-950/50 px-4 text-xs text-emerald-100">Retomar</button>}
            <button type="button" onClick={() => setScreenCheckOpen(false)} className="min-h-10 border border-zinc-700 px-4 text-xs text-zinc-300">Fechar</button>
          </div>
        </section>
      </div>}
      {active && !paused && <>
        <div className="pointer-events-none absolute left-4 top-4 w-36 space-y-1.5 sm:left-7 sm:top-6 sm:w-40">
          <div className="border border-amber-200/15 bg-black/50 px-2 py-1.5 backdrop-blur-sm">
            <div className="flex items-center justify-between text-[8px] font-semibold tracking-[.16em] text-amber-100"><span>{storyCopy.bookProgress}</span><span>{bookCount}/{LILY_BOOK_TOTAL}</span></div>
            <div className="mt-1 h-[3px] overflow-hidden bg-black/80"><div className="h-full bg-gradient-to-r from-amber-700 to-amber-200 transition-[width] duration-300" style={{ width: `${bookCount / LILY_BOOK_TOTAL * 100}%` }} /></div>
          </div>
          <div>
            <div className="mb-0.5 flex justify-between text-[8px] font-semibold tracking-[.18em] text-red-100/75"><span>{t.sanity}</span><span>{Math.round(sanity)}</span></div>
            <div className="h-[3px] overflow-hidden bg-black/70"><div className={`h-full transition-[width] duration-300 ${sanity < 30 ? 'bg-red-500' : sanity < 60 ? 'bg-amber-300' : 'bg-stone-200'}`} style={{ width: `${sanity}%` }} /></div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[8px] font-semibold tracking-[.2em] text-sky-100/70"><span>{language === 'en' ? 'STAMINA' : 'FÔLEGO'}</span><span>{Math.round(stamina)}</span></div>
            <div className="h-1 overflow-hidden bg-black/70"><div className="h-full bg-sky-300/80 transition-[width] duration-150" style={{ width: `${stamina}%` }} /></div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[8px] font-semibold tracking-[.2em] text-amber-100/70"><span>{language === 'en' ? 'FLASHLIGHT' : 'LANTERNA'}</span><span>{Math.round(battery)}%</span></div>
            <div className="h-1 overflow-hidden bg-black/70"><div className={`h-full transition-[width] duration-300 ${battery < 20 ? 'bg-red-500' : 'bg-amber-300/85'}`} style={{ width: `${battery}%` }} /></div>
          </div>
        </div>
        <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 border border-white/10 bg-black/40 px-3 py-1 text-center text-[9px] tracking-[.2em] text-zinc-200/75 backdrop-blur-sm">
          <span className="text-red-200/80">{roomId === LILY_BOOK_ROOM ? (language === 'en' ? 'COURTYARD' : 'PÁTIO') : language === 'en' ? `FLOOR ${ROOMS[roomId].floor ?? 1}` : `PISO ${ROOMS[roomId].floor ?? 1}`}</span><span className="mx-2 text-white/30">/</span>{TRANSLATIONS[language].rooms[roomId] ?? roomId.replaceAll('_', ' ')}
        </div>
        <button aria-label="Verificar ecrã" title="Verificar ecrã" onClick={() => { stateRef.current.paused = true; setPaused(true); setScreenCheckOpen(true); }} className="absolute right-16 top-4 flex h-10 items-center justify-center gap-1 border border-sky-200/20 bg-black/55 px-2 text-[9px] text-sky-100 backdrop-blur hover:bg-sky-950/80 sm:right-20 sm:top-6"><Monitor className="h-4 w-4"/><span>ECRÃ</span></button>
        <button aria-label={t.menu} title={t.menu} onClick={pauseGame} className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center border border-white/20 bg-black/55 text-white/85 backdrop-blur hover:bg-red-950/80 sm:right-7 sm:top-6"><Pause className="h-4 w-4" /></button>
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2"><i className="absolute left-1/2 top-0 h-2.5 w-px -translate-x-1/2 bg-white/70"/><i className="absolute left-0 top-1/2 h-px w-2.5 -translate-y-1/2 bg-white/70"/></div>
        {status && <div className="pointer-events-none absolute bottom-16 left-1/2 max-w-[88vw] -translate-x-1/2 border border-white/10 bg-black/60 px-4 py-2 text-center text-xs text-zinc-100 shadow-lg backdrop-blur">{status}</div>}
      </>}

      {jumpscareActive && <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[95] flex animate-pulse items-center justify-center overflow-hidden bg-[#080006]" style={{ background: 'radial-gradient(circle at 50% 46%, #76202a 0%, #26080e 38%, #050307 82%)' }}>
        <svg viewBox="0 0 500 700" className="h-[92vh] w-[min(78vw,34rem)] drop-shadow-[0_0_35px_rgba(255,20,35,.9)]" style={{ animation: 'lily-jumpscare-shake 90ms infinite' }} role="img">
          <path d="M42 700 Q60 560 120 505 Q175 460 250 455 Q330 460 382 505 Q447 565 460 700Z" fill="#11151a" stroke="#5a2227" strokeWidth="12" />
          <path d="M75 325 Q60 120 180 60 Q260 5 340 62 Q450 130 425 330 L390 470 Q350 535 250 550 Q140 530 105 462Z" fill="#aaa99c" stroke="#e5d5c2" strokeWidth="10" />
          <path d="M72 250 Q62 72 190 40 L152 142 L238 46 L224 135 L322 48 L306 143 L417 85 Q455 190 425 270 L390 200 L356 257 L323 180 L280 257 L238 174 L196 258 L154 183 L119 278Z" fill="#171519" />
          <path d="M112 302 Q168 252 224 304 Q176 360 117 335Z" fill="#17080d" />
          <path d="M276 304 Q337 252 393 299 Q351 360 283 337Z" fill="#17080d" />
          <ellipse cx="170" cy="310" rx="21" ry="27" fill="#e73b42" />
          <ellipse cx="336" cy="310" rx="21" ry="27" fill="#e73b42" />
          <path d="M221 343 Q251 325 276 346 L260 413 Q246 427 232 411Z" fill="#514945" />
          <path d="M165 424 Q245 385 337 427 Q322 510 250 518 Q180 503 165 424Z" fill="#09070a" stroke="#3d0d14" strokeWidth="12" />
          <path d="M187 445 L315 444 M202 470 L300 471" stroke="#d9c9b8" strokeWidth="9" />
          <path d="M137 359 L110 410 M367 365 L398 414" stroke="#711821" strokeWidth="10" />
        </svg>
        <style>{'@keyframes lily-jumpscare-shake{0%{transform:translate(0,0) scale(1.04)}25%{transform:translate(-8px,5px) scale(1.08)}50%{transform:translate(7px,-4px) scale(1.02)}75%{transform:translate(-5px,-6px) scale(1.1)}100%{transform:translate(0,0) scale(1.04)}}'}</style>
      </div>}

      {controlMode === 'touch' && active && !paused && storyLineIndex < 0 && <div className="absolute inset-0 pointer-events-none">
        <div className="pointer-events-none absolute bottom-10 left-7 flex h-28 w-28 items-center justify-center rounded-full border border-white/20 bg-black/25 sm:bottom-14 sm:left-12 sm:h-36 sm:w-36"><div className="h-9 w-9 rounded-full border border-white/20 bg-white/10" /></div>
        <div className="pointer-events-auto absolute bottom-10 right-5 grid grid-cols-2 gap-2 sm:bottom-14 sm:right-10">
          <button aria-label={t.inspect} onPointerDown={(e) => { e.preventDefault(); interact(); }} className="flex h-12 w-12 items-center justify-center rounded-full border border-red-200/40 bg-red-950/75 text-xs font-bold shadow-lg">E</button>
          <button aria-label={t.crouch} title={t.crouch} onPointerDown={(e) => { e.preventDefault(); touchCrouchRef.current = true; }} onPointerUp={() => { touchCrouchRef.current = false; }} onPointerCancel={() => { touchCrouchRef.current = false; }} className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-100/20 bg-zinc-900/80 text-xs font-bold active:border-sky-200/40 active:bg-sky-950/80">C</button>
          <button aria-label={t.run} title={t.run} onPointerDown={(e) => { e.preventDefault(); touchSprintRef.current = true; }} onPointerUp={() => { touchSprintRef.current = false; }} onPointerCancel={() => { touchSprintRef.current = false; }} className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-100/20 bg-zinc-900/80 text-[9px] font-bold">R</button>
          <button aria-label={t.inspect} onPointerDown={(e) => { e.preventDefault(); toggleTorch(); }} className={`flex h-11 w-11 items-center justify-center rounded-full border ${torchOn ? 'border-amber-100/30 bg-amber-950/75' : 'border-zinc-100/15 bg-zinc-950/75'}`}><Flashlight className="h-4 w-4" /></button>
        </div>
      </div>}

      {!active && !escaped && !caught && <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
        <div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto border border-red-950/80 bg-[#08080cf2] px-6 py-7 text-center shadow-[0_25px_90px_rgba(0,0,0,.9)] sm:px-9 sm:py-9">
          <p className="text-[9px] tracking-[.38em] text-red-300">{language === 'en' ? 'FIRST-PERSON SURVIVAL · SCHOOL COURTYARD' : language === 'es' ? 'SUPERVIVENCIA EN PRIMERA PERSONA · PATIO ESCOLAR' : language === 'fr' ? 'SURVIE À LA PREMIÈRE PERSONNE · COUR DE L’ÉCOLE' : language === 'it' ? 'SOPRAVVIVENZA IN PRIMA PERSONA · CORTILE SCOLASTICO' : language === 'zh-CN' ? '第一人称生存 · 学校庭院' : 'SOBREVIVÊNCIA EM PRIMEIRA PESSOA · PÁTIO ESCOLAR'}</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-[.12em] text-[#eee8e0] sm:text-4xl">{storyCopy.title}</h1>
          <p className="mt-2 text-xs uppercase tracking-[.18em] text-zinc-500">{storyCopy.subtitle}</p>
          <div className="my-5 h-px bg-gradient-to-r from-transparent via-red-900 to-transparent" />
          <div className="space-y-3 text-left text-sm leading-relaxed text-zinc-300">
            {storyCopy.introLines.map((line, index) => <p key={index}>{line}</p>)}
          </div>
          <p className="mt-5 border border-amber-900/40 bg-amber-950/20 p-3 text-xs font-semibold text-amber-100">{storyCopy.objective}</p>
          <button onClick={startGame} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 border border-red-500/65 bg-red-950 px-5 text-sm font-semibold text-red-50 transition hover:bg-red-900"><Play className="h-4 w-4" />{storyCopy.start}</button>
          <button type="button" onClick={() => setScreenCheckOpen(true)} className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 border border-sky-900/50 bg-sky-950/20 text-xs text-sky-100"><Monitor className="h-4 w-4"/>Verificar ecrã e dispositivo</button>
          <button onClick={onBack} className="mt-2 min-h-10 px-4 text-xs text-zinc-400 hover:text-white">{storyCopy.quit}</button>
        </div>
      </div>}

      {safeCodeOpen && <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"><form onSubmit={submitCouncilCode} className="w-full max-w-[20rem] border border-red-900/60 bg-[#100d10] p-4 text-center shadow-xl"><p className="text-[9px] tracking-[.24em] text-red-300">{TRANSLATIONS[language].rooms[codeChallengeRoom as RoomId] ?? codeChallengeRoom}</p><p className="mt-2 text-xs leading-relaxed text-zinc-200">{codeChallengePrompt}</p><input autoFocus autoComplete="off" inputMode={codeChallengeIsText ? 'text' : 'numeric'} pattern={codeChallengeIsText ? undefined : '[0-9]*'} maxLength={40} value={safeCode} onChange={(event) => setSafeCode(codeChallengeIsText ? event.target.value.replace(/[^a-z0-9-]/gi, '').slice(0, 40) : event.target.value.replace(/\D/g, '').slice(0, 4))} className="mt-3 w-full border border-zinc-700 bg-black px-3 py-2 text-center font-mono text-xl tracking-[.16em] text-amber-100 outline-none focus:border-red-500" aria-label="Puzzle answer"/><div className="mt-3 flex gap-2"><button type="submit" className="min-h-9 flex-1 bg-red-900 text-xs font-semibold">{language === 'en' ? 'Try' : 'Tentar'}</button><button type="button" onClick={() => { setSafeCodeOpen(false); stateRef.current.paused = false; setPaused(false); }} className="min-h-9 border border-zinc-700 px-3 text-xs text-zinc-400">{t.back}</button></div></form></div>}

      {storyLineIndex >= 0 && <button type="button" onClick={advanceStoryLine} className="absolute bottom-5 left-1/2 z-40 w-[min(42rem,calc(100vw-2rem))] -translate-x-1/2 border-l-2 border-red-500/80 bg-black/80 px-5 py-4 text-left shadow-2xl backdrop-blur-sm sm:bottom-8 sm:px-7 sm:py-5">
        <span className="mb-1 block text-[9px] tracking-[.25em] text-red-300">{TRANSLATIONS[language].rooms[stateRef.current.roomId] ?? stateRef.current.roomId}</span>
        <span className="text-sm leading-relaxed text-zinc-100 sm:text-base">{storyLines[storyLineIndex]}</span>
        <span className="mt-2 block text-right text-[9px] tracking-wider text-zinc-500">{language === 'en' ? 'E / ENTER' : 'E / ENTER'} · {storyLineIndex + 1}/{storyLines.length}</span>
      </button>}

            {damageFlash && <div className="pointer-events-none absolute inset-0 z-20 bg-red-800/30 transition-opacity" />}

      {endingChoice && <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"><div className="w-full max-w-sm border border-red-900/60 bg-[#100d10] p-5 text-center shadow-2xl"><h2 className="text-sm font-semibold text-zinc-100">{TRANSLATIONS[language].story.final_decision_prompt.replace('{name}', playerName || '')}</h2><div className="mt-4 grid gap-2"><button onClick={() => finishEnding('selfish')} className="min-h-10 border border-zinc-700 bg-black/40 px-3 text-xs text-zinc-100">{TRANSLATIONS[language].choices.open_main_gate_selfish}</button><button onClick={() => finishEnding('sacrifice')} className="min-h-10 border border-red-900/60 bg-red-950/35 px-3 text-xs text-zinc-100">{TRANSLATIONS[language].choices.open_main_gate_sacrifice}</button>{stateRef.current.items.has('altar_purified') && <button onClick={() => finishEnding('truth')} className="min-h-10 border border-amber-800/50 bg-amber-950/25 px-3 text-xs text-amber-100">{TRANSLATIONS[language].choices.open_main_gate_truth}</button>}<button onClick={() => { setEndingChoice(false); stateRef.current.paused = false; setPaused(false); if (controlMode !== 'touch') mountRef.current?.querySelector('canvas')?.requestPointerLock?.(); }} className="min-h-9 px-3 text-xs text-zinc-500">{TRANSLATIONS[language].choices.stay_explore}</button></div></div></div>}

      {paused && active && storyLineIndex < 0 && !safeCodeOpen && !endingChoice && !caught && !escaped && <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"><div className="w-full max-w-xs border border-zinc-700/80 bg-[#101014] p-5 text-center"><h2 className="font-display text-xl text-white">{t.menu}</h2><button onClick={resumeGame} className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 bg-red-900 px-4 text-sm font-semibold"><Play className="h-4 w-4" />{t.resume}</button><button onClick={() => { stateRef.current.active = false; setActive(false); setPaused(false); onBack(); }} className="mt-1 min-h-10 w-full text-xs text-zinc-400 hover:text-white">{t.back}</button></div></div>}

      {(caught || escaped) && <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"><div className={`w-full max-w-md border ${escaped ? 'border-emerald-700/70' : 'border-red-800/70'} bg-[#0b090df5] p-6 text-center shadow-2xl sm:p-8`}>
        <p className={`text-[9px] tracking-[.35em] ${escaped ? 'text-emerald-300' : 'text-red-300'}`}>{escaped ? 'LILY · FUGA CONCLUÍDA' : 'SÃO SILVESTRE · 00:00'}</p>
        <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">{escaped ? storyCopy.escapedTitle : storyCopy.gameOverTitle}</h2>
        <p className="mt-3 text-sm leading-relaxed text-zinc-300">{escaped ? storyCopy.escapedMessage : storyCopy.gameOverMessage}</p>
        {!escaped && <p className="mt-3 text-xs text-zinc-500">{storyCopy.bookProgress}: {bookCount}/{LILY_BOOK_TOTAL}</p>}
        <button onClick={() => { restartRun(); window.setTimeout(() => startGame(), 80); }} className="mt-6 min-h-11 w-full border border-red-500/70 bg-red-900 px-4 text-sm font-semibold text-white transition hover:bg-red-800"><RotateCcw className="mr-2 inline h-4 w-4" />{storyCopy.restart}</button>
        <button onClick={onBack} className="mt-2 min-h-10 w-full text-xs text-zinc-400 transition hover:text-white">{storyCopy.quit}</button>
      </div></div>}
    </div>
  );
};

export default ThreeDModGame;
