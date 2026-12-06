import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, Compass, Eye, Flashlight, Map, Pause, Play, RotateCcw } from 'lucide-react';
import { ROOMS } from '../game/worldData';
import { soundEngine } from '../audio/soundEngine';
import { ControlMode, Language, RoomDefinition, RoomId, WorldProp } from '../types/game';
import { TRANSLATIONS } from '../i18n/translations';

interface ThreeDModGameProps {
  language: Language;
  controlMode: ControlMode;
  onBack: () => void;
}

const SCALE = 1.35;
const WALL_HEIGHT = 4.4;
export const THREE_D_MOD_NOTEBOOK_ROOMS: Partial<Record<RoomId, number>> = { classroom: 1, library: 9, lab: 8, director: 4 };
export const THREE_D_MOD_NOTEBOOK_POSITIONS: Partial<Record<RoomId, { x: number; y: number }>> = { classroom: { x: 7, y: 9 }, library: { x: 12.4, y: 10.8 }, lab: { x: 4.4, y: 5.8 }, director: { x: 12.4, y: 10.8 } };
export const THREE_D_MOD_EXIT_CODE = '1984';
const PLAYER_HEIGHT = 1.68;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const roomPoint = (x: number, y: number, w: number, h: number, room: RoomDefinition) => ({
  x: (x + w / 2 - room.width / 2) * SCALE,
  z: (y + h / 2 - room.height / 2) * SCALE,
});

const UI: Record<Language, { title: string; subtitle: string; start: string; back: string; map: string; torch: string; inspect: string; leave: string; notebook: string; noTarget: string; locked: string; help: string; hide: string; room: string; objective: string; roomCount: string; allRooms: string; health: string; stamina: string; battery: string; notes: string; noteGoal: string; needNotes: string; enterCode: string; wrongCode: string; caught: string; escaped: string; hideAction: string; crouch: string; threat: string; resume: string }> = {
  'pt-PT': { title: '3D MOD', subtitle: 'A escola não está vazia.', start: 'ENTRAR NA ESCOLA', back: 'Voltar ao menu', map: 'Mapa', torch: 'Lanterna', inspect: 'Interagir', leave: 'Sair', notebook: 'Registos', noTarget: 'Não há nada ao alcance.', locked: 'A porta não cede. Procura uma rota alternativa.', help: 'WASD mover · rato olhar · Shift correr · C agachar · H esconder · E interagir · F lanterna · M mapa', hide: 'Exploração em primeira pessoa', room: 'Localização', objective: 'Recolhe quatro cadernos, decifra o portão e foge. Correr faz barulho.', roomCount: 'divisões acessíveis', allRooms: 'MAPA DA ESCOLA', health: 'SAÚDE', stamina: 'FÔLEGO', battery: 'PILHA', notes: 'CADERNOS', noteGoal: 'Recolhe 4 cadernos para descobrir o código do portão.', needNotes: 'O portão está preso. Ainda faltam cadernos.', enterCode: 'Insere o código de quatro dígitos', wrongCode: 'Código errado. A presença ouviu o teclado.', caught: 'A presença apanhou-te.', escaped: 'Escapaste da escola… por agora.', hideAction: 'H · esconder/sair', crouch: 'C · agachar', threat: 'PRESENÇA', resume: 'Continuar' },
  'pt-BR': { title: '3D MOD', subtitle: 'A escola não está vazia.', start: 'ENTRAR NA ESCOLA', back: 'Voltar ao menu', map: 'Mapa', torch: 'Lanterna', inspect: 'Interagir', leave: 'Sair', notebook: 'Registos', noTarget: 'Não há nada ao alcance.', locked: 'A porta não cede. Procure uma rota alternativa.', help: 'WASD mover · mouse olhar · Shift correr · C agachar · H esconder · E interagir · F lanterna · M mapa', hide: 'Exploração em primeira pessoa', room: 'Localização', objective: 'Explore a escola e investigue cada divisão.', roomCount: 'salas acessíveis', allRooms: 'MAPA DA ESCOLA', health: 'SAÚDE', stamina: 'FÔLEGO', battery: 'BATERIA', notes: 'CADERNOS', noteGoal: 'Encontre 4 cadernos para descobrir o código do portão.', needNotes: 'O portão está trancado. Ainda faltam cadernos.', enterCode: 'Digite o código de quatro dígitos', wrongCode: 'Código errado. A presença ouviu o teclado.', caught: 'A presença apanhou-te.', escaped: 'Você escapou da escola… por enquanto.', hideAction: 'H · esconder/sair', crouch: 'C · agachar', threat: 'PRESENÇA', resume: 'Continuar' },
  es: { title: '3D MOD', subtitle: 'La escuela no está vacía.', start: 'ENTRAR EN LA ESCUELA', back: 'Volver al menú', map: 'Mapa', torch: 'Linterna', inspect: 'Interactuar', leave: 'Salir', notebook: 'Registros', noTarget: 'No hay nada al alcance.', locked: 'La puerta no cede. Busca otra ruta.', help: 'WASD mover · ratón mirar · E interactuar · F linterna · M mapa · Esc pausa', hide: 'Exploración en primera persona', room: 'Ubicación', objective: 'Explora la escuela e investiga cada sala.', roomCount: 'salas accesibles', allRooms: 'MAPA DE LA ESCUELA', health: 'SALUD', stamina: 'RESISTENCIA', battery: 'BATERÍA', notes: 'CUADERNOS', noteGoal: 'Encuentra 4 cuadernos para revelar el código de salida.', needNotes: 'La salida sigue cerrada. Faltan cuadernos.', enterCode: 'Introduce el código de cuatro cifras', wrongCode: 'Código incorrecto. Algo oyó el teclado.', caught: 'La presencia te ha atrapado.', escaped: 'Has escapado… por ahora.', hideAction: 'H · esconderse/salir', crouch: 'C · agacharse', threat: 'PRESENCIA', resume: 'Continuar' },
  fr: { title: '3D MOD', subtitle: "L'école n'est pas vide.", start: "ENTRER DANS L'ÉCOLE", back: 'Retour au menu', map: 'Carte', torch: 'Lampe', inspect: 'Interagir', leave: 'Quitter', notebook: 'Journal', noTarget: 'Rien à portée.', locked: 'La porte résiste. Cherchez un autre passage.', help: 'WASD bouger · souris regarder · E interagir · F lampe · M carte · Échap pause', hide: 'Exploration à la première personne', room: 'Lieu', objective: 'Explorez le bâtiment et inspectez chaque salle.', roomCount: 'salles accessibles', allRooms: "PLAN DE L'ÉCOLE", health: 'SANTÉ', stamina: 'ENDURANCE', battery: 'BATTERIE', notes: 'CAHIERS', noteGoal: "Trouvez 4 cahiers pour découvrir le code de sortie.", needNotes: "La sortie reste fermée. Il manque des cahiers.", enterCode: 'Saisissez le code à quatre chiffres', wrongCode: "Code incorrect. Quelqu'un a entendu le clavier.", caught: 'La présence vous a attrapé.', escaped: "Vous vous êtes échappé… pour l'instant.", hideAction: 'H · se cacher/sortir', crouch: 'C · s’accroupir', threat: 'PRÉSENCE', resume: 'Reprendre' },
  en: { title: '3D MOD', subtitle: 'The school is not empty.', start: 'ENTER THE SCHOOL', back: 'Return to menu', map: 'Map', torch: 'Flashlight', inspect: 'Interact', leave: 'Leave', notebook: 'Journal', noTarget: 'Nothing within reach.', locked: 'The door will not give. Find another route.', help: 'WASD move · mouse look · Shift sprint · C crouch · H hide · E interact · F flashlight · M map', hide: 'First-person exploration', room: 'Location', objective: 'Find four notebooks, crack the exit code, and escape. Running makes noise.', roomCount: 'accessible rooms', allRooms: 'SCHOOL MAP', health: 'HEALTH', stamina: 'STAMINA', battery: 'BATTERY', notes: 'NOTEBOOKS', noteGoal: 'Find 4 notebooks to reveal the exit code.', needNotes: 'The exit is still locked. More notebooks are needed.', enterCode: 'Enter the four-digit code', wrongCode: 'Wrong code. Something heard the keypad.', caught: 'The presence caught you.', escaped: 'You escaped… for now.', hideAction: 'H · hide/leave', crouch: 'C · crouch', threat: 'PRESENCE', resume: 'Resume' },
  it: { title: '3D MOD', subtitle: 'La scuola non è vuota.', start: 'ENTRA NELLA SCUOLA', back: 'Torna al menu', map: 'Mappa', torch: 'Torcia', inspect: 'Interagisci', leave: 'Esci', notebook: 'Diario', noTarget: 'Niente a portata.', locked: 'La porta non cede. Cerca un altro percorso.', help: 'WASD muovi · mouse guarda · E interagisci · F torcia · M mappa · Esc pausa', hide: 'Esplorazione in prima persona', room: 'Posizione', objective: 'Esplora la scuola e indaga ogni stanza.', roomCount: 'stanze accessibili', allRooms: 'MAPPA DELLA SCUOLA', health: 'SALUTE', stamina: 'FIATO', battery: 'BATTERIA', notes: 'QUADERNI', noteGoal: 'Trova 4 quaderni per scoprire il codice di uscita.', needNotes: 'L’uscita è ancora bloccata. Mancano dei quaderni.', enterCode: 'Inserisci il codice a quattro cifre', wrongCode: 'Codice errato. Qualcuno ha sentito i tasti.', caught: 'La presenza ti ha preso.', escaped: 'Sei fuggito… per ora.', hideAction: 'H · nasconditi/esci', crouch: 'C · accovacciati', threat: 'PRESENZA', resume: 'Riprendi' },
  'zh-CN': { title: '3D MOD', subtitle: '这所学校并非空无一人。', start: '进入学校', back: '返回菜单', map: '地图', torch: '手电筒', inspect: '互动', leave: '离开', notebook: '记录', noTarget: '附近没有可互动的东西。', locked: '门打不开。寻找其他路线。', help: 'WASD 移动 · 鼠标视角 · E 互动 · F 手电筒 · M 地图 · Esc 暂停', hide: '第一人称探索', room: '位置', objective: '探索学校并调查每个房间。', roomCount: '个可进入房间', allRooms: '学校地图', health: '生命', stamina: '体力', battery: '电量', notes: '笔记本', noteGoal: '找到4本笔记，拼出出口密码。', needNotes: '出口仍然锁着。还需要更多笔记。', enterCode: '输入四位密码', wrongCode: '密码错误。有东西听见了按键声。', caught: '你被它抓住了。', escaped: '你逃出去了……暂时。', hideAction: 'H · 躲藏/离开', crouch: 'C · 蹲下', threat: '追踪者', resume: '继续' },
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
function readableProp(prop: WorldProp): string {
  return prop.type.replaceAll('_', ' ').replace(/\b\w/g, (s) => s.toUpperCase());
}

function buildNotebook(room: RoomDefinition, digit: number, collected: boolean): THREE.Group {
  const group = new THREE.Group();
  group.name = `notebook-${room.id}`;
  group.userData.notebookDigit = digit;
  group.visible = !collected;
  const spot = THREE_D_MOD_NOTEBOOK_POSITIONS[room.id] ?? { x: room.spawnX + 1.4, y: room.spawnY - 2.2 };
  const spawn = roomPoint(spot.x, spot.y, 0, 0, room);
  group.position.set(spawn.x, 0, spawn.z);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.29), new THREE.MeshStandardMaterial({ color: 0x315a66, emissive: 0x0a2b35, emissiveIntensity: 0.8, roughness: 0.7 }));
  book.position.y = 0.48;
  book.userData.notebookDigit = digit;
  group.add(book);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.24), new THREE.MeshStandardMaterial({ color: 0xc7bb9d, roughness: 0.95 }));
  pages.position.set(0, 0.555, 0);
  pages.userData.notebookDigit = digit;
  group.add(pages);
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.025, 0.3), new THREE.MeshStandardMaterial({ color: 0x6b252d, roughness: 0.8 }));
  cover.position.set(0, 0.6, 0);
  cover.userData.notebookDigit = digit;
  group.add(cover);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.012, 5, 20), new THREE.MeshBasicMaterial({ color: 0x8ee8e1, transparent: true, opacity: 0.75 }));
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.78;
  halo.userData.notebookDigit = digit;
  group.add(halo);
  group.add(new THREE.PointLight(0x6edbd3, 0.72, 3.4));
  return group;
}

function buildHunter(): THREE.Group {
  const hunter = new THREE.Group();
  hunter.name = '3d-hunter';
  const cloth = new THREE.MeshStandardMaterial({ color: 0x17151a, roughness: 1, emissive: 0x090507, emissiveIntensity: 0.4 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x62524f, roughness: 1 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.45, 7), cloth);
  body.position.y = 0.88;
  hunter.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), skin);
  head.position.y = 1.72;
  hunter.add(head);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.62, 7), cloth);
  hood.position.y = 1.9;
  hunter.add(hood);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2437 });
  for (const x of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), eyeMat);
    eye.position.set(x, 1.72, 0.22);
    hunter.add(eye);
  }
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.82, 6), cloth);
    arm.position.set(side * 0.38, 0.95, 0);
    arm.rotation.z = side * -0.2;
    hunter.add(arm);
  }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0x09080a, roughness: 1 }));
  base.position.y = 0.09;
  hunter.add(base);
  hunter.visible = false;
  return hunter;
}

function buildProp(prop: WorldProp, room: RoomDefinition, target: THREE.Group) {
  const group = new THREE.Group();
  const p = roomPoint(prop.x, prop.y, prop.w, prop.h, room);
  group.position.set(p.x, 0, p.z);
  group.userData.prop = prop;
  const width = Math.max(0.45, prop.w * SCALE * 0.78);
  const depth = Math.max(0.45, prop.h * SCALE * 0.78);
  const height = /locker|bookshelf|portrait|clock|cabinet|skeleton|altar|mirror|tree|statue|guardian|fountain|trophy|door|gate|window|portrait|easel|painting|talisman|bell|theater|stage|bunk|bed|sword|telescope|sink|stall|sign|banner|organ/i.test(prop.type) ? 2.15 : 0.95;
  const color = propColor(prop.type);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: /metal|locker|cabinet|grate|vault/i.test(prop.type) ? 0.25 : 0.02 });
  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, mat = material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.prop = prop;
    group.add(mesh);
    return mesh;
  };
  if (/blood|carpet|paper|scattered|circle|stain/i.test(prop.type)) {
    const decal = new THREE.Mesh(new THREE.CircleGeometry(Math.max(0.28, Math.min(width, depth) * 0.34), 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
    decal.rotation.x = -Math.PI / 2;
    decal.position.y = 0.025;
    group.add(decal);
  } else if (/desk|table|reception|teacher|typewriter|map_table|council_safe/i.test(prop.type)) {
    addBox(width, 0.15, depth, 0, 0.78, 0);
    for (const x of [-width * 0.42, width * 0.42]) for (const z of [-depth * 0.38, depth * 0.38]) addBox(0.10, 0.76, 0.10, x, 0.38, z);
  } else if (/bookshelf|shelf|library/i.test(prop.type)) {
    addBox(width, height, Math.min(depth, 0.7), 0, height / 2, 0);
    for (let i = 1; i < 4; i++) addBox(width * 0.94, 0.055, Math.min(depth, 0.7) * 1.06, 0, height * i / 4, 0);
    const bookColors = [0x62353a, 0x7a6844, 0x3f5660, 0x67604c, 0x523c59];
    for (let i = 0; i < 7; i++) addBox(width * 0.09, 0.42, 0.35, -width * 0.39 + i * width * 0.125, 0.5, 0.05, new THREE.MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.94 }));
  } else if (/chair|seat|pew/i.test(prop.type)) {
    addBox(width * 0.75, 0.12, depth * 0.72, 0, 0.55, 0);
    addBox(width * 0.75, 0.62, 0.12, 0, 0.92, -depth * 0.28);
    for (const x of [-width * 0.28, width * 0.28]) for (const z of [-depth * 0.25, depth * 0.25]) addBox(0.08, 0.52, 0.08, x, 0.27, z);
  } else if (/window|mirror|portrait|photo|poster|board|painting|chart/i.test(prop.type)) {
    const pane = new THREE.MeshStandardMaterial({ color: /window|mirror/i.test(prop.type) ? 0x223f4d : 0x3e2929, emissive: /window/i.test(prop.type) ? 0x091823 : 0x000000, roughness: 0.35, metalness: 0.12 });
    addBox(width, height * 0.72, 0.12, 0, Math.max(1.25, height * 0.68), 0, pane);
    const frame = new THREE.MeshStandardMaterial({ color: 0x201c1d, roughness: 0.96 });
    addBox(width + 0.12, 0.09, 0.17, 0, Math.max(1.25, height * 0.68) + height * 0.36, 0, frame);
  } else if (/lamp|light|candle|lantern|exit_sign|fire/i.test(prop.type)) {
    addBox(width * 0.45, 0.18, depth * 0.45, 0, Math.max(2.5, height), 0, new THREE.MeshStandardMaterial({ color: 0x755b36, emissive: 0x6b3716, emissiveIntensity: 1.1 }));
  } else {
    addBox(width, height, depth, 0, height / 2, 0);
    if (/locker|cabinet|door|vault|altar|chest/i.test(prop.type)) {
      addBox(width * 0.82, 0.045, 0.04, 0, height * 0.7, depth * 0.51, new THREE.MeshStandardMaterial({ color: 0x786348, roughness: 0.65 }));
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8c7955, metalness: 0.35, roughness: 0.55 }));
      knob.position.set(width * 0.32, height * 0.48, depth * 0.53);
      group.add(knob);
    }
  }
  if (prop.isSecretTrigger || prop.hasJumpscare || /secret|cursed|corpse|altar|summoning/i.test(prop.type)) {
    const glow = new THREE.PointLight(0xa21d29, 0.45, 2.3);
    glow.position.set(0, 1.2, 0);
    group.add(glow);
  }
  target.add(group);
}

function buildRoom(scene: THREE.Scene, roomId: RoomId, visited: Set<RoomId>, collectedDigits: Set<number>): { group: THREE.Group; solids: WorldProp[] } {
  const room = ROOMS[roomId];
  const group = new THREE.Group();
  group.name = `3d-room-${roomId}`;
  const width = room.width * SCALE;
  const depth = room.height * SCALE;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshStandardMaterial({ color: floorColor(room.floorStyle), roughness: 0.96, metalness: 0.01 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshStandardMaterial({ color: 0x17171b, roughness: 1, side: THREE.DoubleSide }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = WALL_HEIGHT;
  group.add(ceiling);
  const wallMat = new THREE.MeshStandardMaterial({ color: room.floor && room.floor > 1 ? 0x29252a : 0x342d2e, roughness: 0.98, side: THREE.DoubleSide });
  const addWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const portals = room.doors.map((door) => {
    const side = door.x <= 0.25 ? 'west' : door.x + door.w >= room.width - 0.25 ? 'east' : door.y <= 0.25 ? 'north' : door.y + door.h >= room.height - 0.25 ? 'south' : 'inner';
    const center = roomPoint(door.x, door.y, door.w, door.h, room);
    const vertical = side === 'west' || side === 'east';
    return { door, side, center, vertical, span: Math.max(1.35, (vertical ? door.h : door.w) * SCALE) };
  }).filter((p) => p.side !== 'inner');
  // Four continuous walls are built as segments, leaving real passable doorways.
  for (const side of ['north', 'south', 'east', 'west'] as const) {
    const vertical = side === 'east' || side === 'west';
    const length = vertical ? depth : width;
    const wallPos = side === 'north' ? -depth / 2 : side === 'south' ? depth / 2 : side === 'west' ? -width / 2 : width / 2;
    const gaps = portals.filter((p) => p.side === side).map((p) => ({ start: (vertical ? p.center.z : p.center.x) - p.span / 2, end: (vertical ? p.center.z : p.center.x) + p.span / 2 })).sort((a, b) => a.start - b.start);
    let cursor = -length / 2;
    const createSegment = (start: number, end: number) => {
      if (end - start < 0.12) return;
      const mid = (start + end) / 2;
      if (vertical) addWall(0.38, WALL_HEIGHT, end - start, wallPos, WALL_HEIGHT / 2, mid);
      else addWall(end - start, WALL_HEIGHT, 0.38, mid, WALL_HEIGHT / 2, wallPos);
    };
    gaps.forEach((gap) => { createSegment(cursor, gap.start); cursor = Math.max(cursor, gap.end); });
    createSegment(cursor, length / 2);
    // Lintel over each doorway keeps the opening framed and readable.
    portals.filter((p) => p.side === side).forEach((p) => {
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.46 : p.span, 0.55, vertical ? p.span : 0.46), new THREE.MeshStandardMaterial({ color: 0x392321, roughness: 0.9 }));
      lintel.position.set(vertical ? wallPos : p.center.x, WALL_HEIGHT - 0.275, vertical ? p.center.z : wallPos);
      group.add(lintel);
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x674c3b, roughness: 0.82 });
      for (const offset of [-p.span / 2 + 0.08, p.span / 2 - 0.08]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.5 : 0.16, 2.8, vertical ? 0.16 : 0.5), frameMat);
        post.position.set(vertical ? wallPos : p.center.x + offset, 1.4, vertical ? p.center.z + offset : wallPos);
        group.add(post);
      }
      const glow = new THREE.PointLight(0x7b2528, visited.has(p.door.targetRoom) ? 0.2 : 0.65, 4.8);
      glow.position.set(p.center.x, 2.15, p.center.z);
      group.add(glow);
    });
  }
  // Low, broken-looking ceiling lamps and cool moonlit pools retain enough visibility to navigate.
  room.lights.forEach((light, i) => {
    const p = roomPoint(light.x, light.y, 0.3, 0.3, room);
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.38), new THREE.MeshStandardMaterial({ color: 0x5a5046, emissive: i % 2 ? 0x241612 : 0x111a27, emissiveIntensity: 0.8 }));
    fixture.position.set(p.x, WALL_HEIGHT - 0.12, p.z);
    group.add(fixture);
    const lamp = new THREE.PointLight(i % 2 ? 0xd18a53 : 0x89a9ca, 1.25, 7.4, 2.2);
    lamp.position.set(p.x, WALL_HEIGHT - 0.4, p.z);
    group.add(lamp);
  });
  room.props.forEach((prop) => buildProp(prop, room, group));
  const notebookDigit = THREE_D_MOD_NOTEBOOK_ROOMS[roomId];
  if (notebookDigit !== undefined) group.add(buildNotebook(room, notebookDigit, collectedDigits.has(notebookDigit)));
  group.add(buildHunter());
  // A few cracked ceiling beams add depth without hiding the broad view of the room.
  for (let x = -width / 2 + 2.4; x < width / 2; x += 5.4) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, depth), new THREE.MeshStandardMaterial({ color: 0x211d20, roughness: 1 }));
    beam.position.set(x, WALL_HEIGHT - 0.08, 0);
    group.add(beam);
  }
  scene.add(group);
  return { group, solids: room.props.filter((prop) => prop.solid) };
}

export const ThreeDModGame: React.FC<ThreeDModGameProps> = ({ language, controlMode, onBack }) => {
  const t = UI[language] ?? UI.en;
  const mountRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef(new Set<string>());
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const touchMoveRef = useRef({ x: 0, y: 0 });
  const touchSprintRef = useRef(false);
  const touchCrouchRef = useRef(false);
  const joyOriginRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const stateRef = useRef({ active: false, paused: false, roomId: 'atrium' as RoomId, yaw: Math.PI, pitch: 0, torchOn: true, mapOpen: false, inventoryOpen: false, status: '', visited: new Set<RoomId>(['atrium']), records: new Set<string>(), notebooks: new Set<number>(), hunterActive: false, hunterRoom: 'atrium' as RoomId, hunterMood: 'stalking' as 'stalking' | 'searching' | 'chasing', health: 100, stamina: 100, battery: 100, hidden: false, crouched: false, noiseTimer: 0, noiseX: 0, noiseZ: 0, attackCooldown: 0, damageFlash: 0, codeOpen: false, escaped: false, caught: false });
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [roomId, setRoomId] = useState<RoomId>('atrium');
  const [torchOn, setTorchOn] = useState(true);
  const [mapOpen, setMapOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [visitedCount, setVisitedCount] = useState(1);
  const [foundCount, setFoundCount] = useState(0);
  const [health, setHealth] = useState(100);
  const [stamina, setStamina] = useState(100);
  const [battery, setBattery] = useState(100);
  const [notebooks, setNotebooks] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [hunterMood, setHunterMood] = useState<'stalking' | 'searching' | 'chasing'>('stalking');
  const [gateCodeOpen, setGateCodeOpen] = useState(false);
  const [gateCode, setGateCode] = useState('');
  const [escaped, setEscaped] = useState(false);
  const [caught, setCaught] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);
  const [runEpoch, setRunEpoch] = useState(0);

  const showStatus = useCallback((message: string) => {
    stateRef.current.status = message;
    setStatus(message);
    window.setTimeout(() => { if (stateRef.current.status === message) { stateRef.current.status = ''; setStatus(''); } }, 3600);
  }, []);

  const toggleTorch = useCallback(() => {
    if (stateRef.current.battery < 2 && stateRef.current.torchOn) {
      showStatus(language === 'en' ? 'Flashlight battery is empty.' : 'A pilha da lanterna está descarregada.');
      return;
    }
    stateRef.current.torchOn = !stateRef.current.torchOn;
    setTorchOn(stateRef.current.torchOn);
  }, [language, showStatus]);

  const openGate = useCallback(() => {
    const game = stateRef.current;
    if (game.notebooks.size < 4) { showStatus(t.needNotes); return; }
    game.codeOpen = true;
    game.paused = true;
    setGateCode('');
    setGateCodeOpen(true);
    setPaused(true);
    if (document.pointerLockElement) document.exitPointerLock();
  }, [showStatus, t.needNotes]);

  const toggleHide = useCallback(() => {
    const game = stateRef.current;
    if (game.hidden) {
      game.hidden = false;
      game.crouched = false;
      setHidden(false);
      soundEngine.playLockerRattle();
      return;
    }
    const camera = cameraState.current;
    if (!camera) return;
    const room = ROOMS[game.roomId];
    const spot = room.props.find((prop) => {
      const type = prop.type.toLowerCase();
      if (!prop.isHideSpot && !type.includes('locker') && !type.includes('toilet_stall')) return false;
      const p = roomPoint(prop.x, prop.y, prop.w, prop.h, room);
      return Math.hypot(camera.position.x - p.x, camera.position.z - p.z) < 2.35;
    });
    if (!spot) { showStatus(language === 'en' ? 'Find a locker or stall to hide in.' : 'Procura um cacifo ou uma casa de banho para te esconderes.'); return; }
    game.hidden = true;
    game.crouched = true;
    game.noiseTimer = 0;
    setHidden(true);
    soundEngine.playLockerRattle();
    showStatus(language === 'en' ? 'Hidden. Stay quiet.' : 'Escondido. Mantém o silêncio.');
  }, [language, showStatus]);

  const submitGateCode = useCallback((event: React.FormEvent) => {
    event.preventDefault();
    const game = stateRef.current;
    if (gateCode === THREE_D_MOD_EXIT_CODE) {
      game.escaped = true;
      game.active = false;
      game.codeOpen = false;
      setGateCodeOpen(false);
      setActive(false);
      setPaused(false);
      setEscaped(true);
      return;
    }
    game.codeOpen = false;
    game.paused = false;
    game.noiseTimer = 7;
    if (cameraState.current) { game.noiseX = cameraState.current.position.x; game.noiseZ = cameraState.current.position.z; }
    setGateCodeOpen(false);
    setPaused(false);
    setGateCode('');
    showStatus(t.wrongCode);
  }, [gateCode, showStatus, t.wrongCode]);

  const interact = useCallback(() => {
    const game = stateRef.current;
    if (!game.active || game.paused) return;
    const room = ROOMS[game.roomId];
    const playerX = cameraState.current?.position.x ?? 0;
    const playerZ = cameraState.current?.position.z ?? 0;
    let closestDoor: { door: RoomDefinition['doors'][number]; x: number; z: number; dist: number } | null = null;
    for (const door of room.doors) {
      const p = roomPoint(door.x, door.y, door.w, door.h, room);
      const d = Math.hypot(playerX - p.x, playerZ - p.z);
      if (d < 2.65 && (!closestDoor || d < closestDoor.dist)) closestDoor = { door, ...p, dist: d };
    }
    if (closestDoor) {
      const { door } = closestDoor;
      const targetRoom = ROOMS[door.targetRoom];
      const target = roomPoint(door.targetX, door.targetY, 0, 0, targetRoom);
      game.roomId = door.targetRoom;
      game.visited.add(door.targetRoom);
      if (game.hunterActive) game.hunterRoom = door.targetRoom;
      game.noiseTimer = 3.5;
      game.noiseX = target.x;
      game.noiseZ = target.z;
      setRoomId(door.targetRoom);
      setVisitedCount(game.visited.size);
      const camera = cameraState.current;
      if (camera) { camera.position.set(target.x, PLAYER_HEIGHT, target.z); }
      showStatus(`${t.room}: ${TRANSLATIONS[language].rooms[door.targetRoom] ?? door.targetRoom}`);
      return;
    }
    const camera = cameraState.current;
    if (!camera || !rayState.current) return;
    rayState.current.setFromCamera(new THREE.Vector2(0, 0), camera);
    const hit = rayState.current.intersectObjects(roomGroupState.current?.children ?? [], true).find((h) => h.distance < 3.4 && (h.object.userData.prop || typeof h.object.userData.notebookDigit === 'number'));
    if (typeof hit?.object.userData.notebookDigit === 'number') {
      const digit = hit.object.userData.notebookDigit as number;
      if (!game.notebooks.has(digit)) {
        game.notebooks.add(digit);
        game.hunterActive = true;
        game.hunterRoom = game.roomId;
        game.noiseTimer = 8;
        game.noiseX = playerX;
        game.noiseZ = playerZ;
        setNotebooks(game.notebooks.size);
        roomGroupState.current?.getObjectByName(`notebook-${game.roomId}`) && (roomGroupState.current.getObjectByName(`notebook-${game.roomId}`)!.visible = false);
        const hunter = roomGroupState.current?.getObjectByName('3d-hunter');
        if (hunter) hunter.visible = true;
        soundEngine.playThunderFlash();
        showStatus(`${t.notes} ${game.notebooks.size}/4 · cifra ${digit}. A presença acordou.`);
      }
      return;
    }
    const prop = hit?.object.userData.prop as WorldProp | undefined;
    if (!prop) { showStatus(t.noTarget); return; }
    if (prop.type === 'main_gate') { openGate(); return; }
    const key = `${game.roomId}:${prop.id}`;
    if (/medicine_cabinet|medkit|water_fountain|first_aid/i.test(`${prop.type} ${prop.interactId ?? ''}`) && !game.records.has(key)) {
      game.records.add(key);
      game.health = Math.min(100, game.health + 35);
      game.battery = Math.min(100, game.battery + 45);
      setHealth(game.health);
      setBattery(game.battery);
      setFoundCount(game.records.size);
      showStatus(language === 'en' ? 'Supplies found: health and flashlight restored.' : 'Encontraste provisões: saúde e lanterna recuperadas.');
      return;
    }
    const wasNew = !game.records.has(key);
    game.records.add(key);
    if (wasNew) setFoundCount(game.records.size);
    const label = readableProp(prop);
    const extra = prop.isSecretTrigger ? ' · SECRET' : prop.isHideSpot ? ' · HIDE SPOT' : prop.hasJumpscare ? ' · ...' : '';
    showStatus(`${label}${extra}`);
    setInventoryOpen(true);
    window.setTimeout(() => setInventoryOpen(false), 2400);
  }, [language, openGate, showStatus, t.noTarget, t.notes, t.room]);

  const cameraState = useRef<THREE.PerspectiveCamera | null>(null);
  const rayState = useRef<THREE.Raycaster | null>(null);
  const roomGroupState = useRef<THREE.Group | null>(null);
  const startGame = useCallback(() => {
    stateRef.current.active = true;
    stateRef.current.paused = false;
    setActive(true);
    setPaused(false);
    soundEngine.startAmbientDrone(false);
    if (controlMode !== 'touch') mountRef.current?.querySelector('canvas')?.requestPointerLock?.();
  }, [controlMode]);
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
  const restartRun = useCallback(() => {
    soundEngine.stopAmbientDrone();
    Object.assign(stateRef.current, { active: false, paused: false, roomId: 'atrium', yaw: Math.PI, pitch: 0, torchOn: true, mapOpen: false, inventoryOpen: false, status: '', visited: new Set<RoomId>(['atrium']), records: new Set<string>(), notebooks: new Set<number>(), hunterActive: false, hunterRoom: 'atrium', hunterMood: 'stalking', health: 100, stamina: 100, battery: 100, hidden: false, crouched: false, noiseTimer: 0, noiseX: 0, noiseZ: 0, attackCooldown: 0, damageFlash: 0, codeOpen: false, escaped: false, caught: false });
    keyRef.current.clear();
    setActive(false); setPaused(false); setRoomId('atrium'); setTorchOn(true); setMapOpen(false); setInventoryOpen(false); setStatus(''); setVisitedCount(1); setFoundCount(0); setHealth(100); setStamina(100); setBattery(100); setNotebooks(0); setHidden(false); setHunterMood('stalking'); setGateCodeOpen(false); setGateCode(''); setEscaped(false); setCaught(false); setDamageFlash(false); setRunEpoch((epoch) => epoch + 1);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09090d);
    scene.fog = new THREE.FogExp2(0x09090d, 0.019);
    scene.add(new THREE.HemisphereLight(0x8797b0, 0x170d0e, 0.44));
    const camera = new THREE.PerspectiveCamera(74, 1, 0.06, 90);
    const initialRoom = ROOMS.atrium;
    const spawn = roomPoint(initialRoom.spawnX, initialRoom.spawnY, 0, 0, initialRoom);
    camera.position.set(spawn.x, PLAYER_HEIGHT, spawn.z);
    cameraState.current = camera;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'block h-full w-full outline-none';
    renderer.domElement.setAttribute('aria-label', '3D Mod first-person school exploration');
    mount.appendChild(renderer.domElement);
    const flashlight = new THREE.SpotLight(0xffe7c4, 34, 25, Math.PI / 6.2, 0.78, 1.55);
    flashlight.position.set(0.2, -0.17, -0.02);
    flashlight.castShadow = true;
    flashlight.shadow.mapSize.set(512, 512);
    flashlight.shadow.camera.near = 0.3;
    flashlight.shadow.camera.far = 24;
    const beamTarget = new THREE.Object3D();
    beamTarget.position.set(0, -0.25, -1);
    camera.add(flashlight, beamTarget);
    flashlight.target = beamTarget;
    const fill = new THREE.PointLight(0xffd9ad, 1.4, 5.5, 2);
    fill.position.set(0.18, -0.12, -0.18);
    camera.add(fill);
    scene.add(camera);
    // Small, deliberately cropped forearm and lantern: it occupies only the lower-right corner.
    const hand = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.085, 0.29, 7), new THREE.MeshStandardMaterial({ color: 0x25212a, roughness: 0.96 }));
    sleeve.rotation.z = -0.22;
    sleeve.position.set(0.31, -0.39, -0.71);
    hand.add(sleeve);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.074, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9b7261, roughness: 0.9 }));
    palm.scale.set(1.15, 0.66, 0.82);
    palm.position.set(0.31, -0.265, -0.75);
    hand.add(palm);
    const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.058, 0.23, 9), new THREE.MeshStandardMaterial({ color: 0x25292a, metalness: 0.5, roughness: 0.52 }));
    torchBody.rotation.x = Math.PI / 2.1;
    torchBody.rotation.z = -0.18;
    torchBody.position.set(0.39, -0.26, -0.83);
    hand.add(torchBody);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.043, 10), new THREE.MeshStandardMaterial({ color: 0xffdfa0, emissive: 0xffb74d, emissiveIntensity: 0.85, side: THREE.DoubleSide }));
    lens.position.set(0.39, -0.26, -0.96);
    hand.add(lens);
    camera.add(hand);
    const raycaster = new THREE.Raycaster();
    rayState.current = raycaster;
    const ambient = new THREE.AmbientLight(0x727984, 0.25);
    scene.add(ambient);
    let roomIdNow: RoomId = 'atrium';
    let group: THREE.Group | null = null;
    let solids: WorldProp[] = [];
    const loadRoom = (id: RoomId) => {
      if (group) {
        scene.remove(group);
        group.traverse((object) => {
          if (object instanceof THREE.Mesh) { object.geometry.dispose(); if (Array.isArray(object.material)) object.material.forEach((m) => m.dispose()); else object.material.dispose(); }
        });
      }
      const built = buildRoom(scene, id, stateRef.current.visited, stateRef.current.notebooks);
      group = built.group;
      const hunter = group.getObjectByName('3d-hunter');
      const room = ROOMS[id];
      if (hunter) {
        hunter.visible = stateRef.current.hunterActive && stateRef.current.hunterRoom === id;
        hunter.position.set(room.width * SCALE * 0.34, 0, -room.height * SCALE * 0.34);
      }
      roomGroupState.current = group;
      solids = built.solids;
      roomIdNow = id;
    };
    loadRoom('atrium');
    const keys = keyRef.current;
    const size = new THREE.Vector2();
    const resize = () => {
      const rect = mount.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.getSize(size);
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    let last = performance.now();
    let gamepadInteractDown = false;
    let gamepadTorchDown = false;
    let gamepadHideDown = false;
    let gamepadPauseDown = false;
    let lastHudUpdate = 0;
    let lastNoiseTime = 0;
    let running = true;
    const direction = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const previousPosition = new THREE.Vector3();
    const hunterToPlayer = new THREE.Vector3();
    const playerFacing = new THREE.Vector3();
    const hunterTarget = new THREE.Vector3();
    const sightDirection = new THREE.Vector3();
    const sightRay = new THREE.Raycaster();
    const centerRay = new THREE.Raycaster();
    let lastSightCheck = 0;
    let hunterHasSight = false;
    let animationId = 0;
    const animate = (now: number) => {
      if (!running) return;
      animationId = requestAnimationFrame(animate);
      const dt = Math.min(0.045, Math.max(0.001, (now - last) / 1000));
      last = now;
      const state = stateRef.current;
      const pads = navigator.getGamepads?.() ?? [];
      const pad = [...pads].find(Boolean);
      const startPressed = Boolean(pad?.buttons[0]?.pressed);
      if (!state.active && startPressed && !gamepadInteractDown) { state.active = true; state.paused = false; gamepadInteractDown = true; setActive(true); setPaused(false); soundEngine.startAmbientDrone(false); }
      if (state.active && state.paused && startPressed && !gamepadInteractDown) { gamepadInteractDown = true; resumeGame(); }
      if (!startPressed) gamepadInteractDown = false;
      flashlight.intensity = state.torchOn ? 32 + Math.sin(now / 210) * 0.65 : 0;
      fill.intensity = state.torchOn ? 1.15 : 0.08;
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
          const hideDown = Boolean(pad.buttons[2]?.pressed);
          if (hideDown && !gamepadHideDown) toggleHide();
          gamepadHideDown = hideDown;
          const pauseDown = Boolean(pad.buttons[9]?.pressed);
          if (pauseDown && !gamepadPauseDown) pauseGame();
          gamepadPauseDown = pauseDown;
        }
        moveX = clamp(moveX, -1, 1);
        moveY = clamp(moveY, -1, 1);
        const wantsCrouch = keys.has('KeyC') || keys.has('ControlLeft') || keys.has('ControlRight') || touchCrouchRef.current;
        if (!state.hidden) state.crouched = wantsCrouch;
        const wantsSprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || Boolean(pad?.buttons[10]?.pressed) || touchSprintRef.current;
        const sprinting = wantsSprint && !state.crouched && state.stamina > 1 && (moveX !== 0 || moveY !== 0);
        if (sprinting) state.stamina = Math.max(0, state.stamina - dt * 24);
        else state.stamina = Math.min(100, state.stamina + dt * (state.crouched ? 10 : 18));
        state.battery = state.torchOn ? Math.max(0, state.battery - dt * 0.55) : Math.min(100, state.battery + dt * 2.4);
        if (state.battery <= 0 && state.torchOn) { state.torchOn = false; setTorchOn(false); showStatus(language === 'en' ? 'Flashlight battery depleted.' : 'A pilha da lanterna descarregou.'); }
        const speed = state.hidden ? 0 : sprinting ? 5.15 : state.crouched ? 1.55 : 3.05;
        if (Math.abs(moveX) + Math.abs(moveY) > 0.05 && !state.hidden) {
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
        previousPosition.copy(camera.position);
        const nextX = camera.position.x + direction.x * speed * dt;
        const nextZ = camera.position.z + direction.z * speed * dt;
        const room = ROOMS[roomIdNow];
        const halfW = room.width * SCALE / 2;
        const halfD = room.height * SCALE / 2;
        let allowX = Math.abs(nextX) < halfW - 0.55;
        let allowZ = Math.abs(nextZ) < halfD - 0.55;
        room.doors.forEach((door) => {
          const portal = roomPoint(door.x, door.y, door.w, door.h, room);
          const isSide = door.x <= 0.25 || door.x + door.w >= room.width - 0.25 || door.y <= 0.25 || door.y + door.h >= room.height - 0.25;
          if (!isSide) return;
          const gap = Math.max(1.35, (door.x <= 0.25 || door.x + door.w >= room.width - 0.25 ? door.h : door.w) * SCALE / 2);
          const nearPortal = Math.abs((door.x <= 0.25 || door.x + door.w >= room.width - 0.25 ? nextZ : nextX) - (door.x <= 0.25 || door.x + door.w >= room.width - 0.25 ? portal.z : portal.x)) < gap - 0.18;
          if (nearPortal) {
            if (door.x <= 0.25) allowX = nextX > -halfW - 0.2;
            if (door.x + door.w >= room.width - 0.25) allowX = nextX < halfW + 0.2;
            if (door.y <= 0.25) allowZ = nextZ > -halfD - 0.2;
            if (door.y + door.h >= room.height - 0.25) allowZ = nextZ < halfD + 0.2;
          }
        });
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
        camera.position.y = PLAYER_HEIGHT;
        camera.rotation.order = 'YXZ';
        camera.rotation.set(state.pitch, state.yaw, 0);
        if (state.roomId !== roomIdNow) loadRoom(state.roomId);
        state.noiseTimer = Math.max(0, state.noiseTimer - dt);
        state.attackCooldown = Math.max(0, state.attackCooldown - dt);
        state.damageFlash = Math.max(0, state.damageFlash - dt);
        const hunter = group?.getObjectByName('3d-hunter');
        const hunterPresent = Boolean(hunter && state.hunterActive && state.hunterRoom === roomIdNow);
        if (hunter) hunter.visible = hunterPresent;
        if (hunter && hunterPresent) {
          hunterToPlayer.set(camera.position.x - hunter.position.x, 0, camera.position.z - hunter.position.z);
          const distance = hunterToPlayer.length();
          if (now - lastSightCheck > 120) {
            sightDirection.set(hunter.position.x, 1.2, hunter.position.z).sub(camera.position);
            const lineDistance = sightDirection.length();
            sightRay.set(camera.position, sightDirection.normalize());
            hunterHasSight = !sightRay.intersectObjects(group?.children ?? [], true).some((hit) => hit.distance < lineDistance - 0.55 && !isDescendantOf(hit.object, hunter));
            lastSightCheck = now;
          }
          const seesPlayer = hunterHasSight && !state.hidden && distance < (state.crouched ? 5.5 : sprinting ? 17 : 11);
          const heardPlayer = state.noiseTimer > 0;
          const nextMood = seesPlayer ? 'chasing' : heardPlayer ? 'searching' : 'stalking';
          if (state.hunterMood !== nextMood) { state.hunterMood = nextMood; setHunterMood(nextMood); }
          const beamDirection = camera.getWorldDirection(playerFacing);
          hunterToPlayer.normalize();
          const litByFlashlight = hunterHasSight && state.torchOn && state.battery > 0 && distance < 14 && beamDirection.dot(hunterToPlayer) > 0.91;
          if (seesPlayer || heardPlayer) {
            if (seesPlayer) hunterTarget.set(camera.position.x, 0, camera.position.z);
            else hunterTarget.set(state.noiseX, 0, state.noiseZ);
            const speed = state.hunterMood === 'chasing' ? 2.65 + state.notebooks.size * 0.32 : 0.82;
            if (!litByFlashlight) {
              const stepX = hunterTarget.x - hunter.position.x;
              const stepZ = hunterTarget.z - hunter.position.z;
              const stepLen = Math.hypot(stepX, stepZ) || 1;
              hunter.position.x += (stepX / stepLen) * speed * dt;
              hunter.position.z += (stepZ / stepLen) * speed * dt;
            }
          } else if (!litByFlashlight) {
            hunterTarget.set(camera.position.x, 0, camera.position.z);
            const stepX = hunterTarget.x - hunter.position.x;
            const stepZ = hunterTarget.z - hunter.position.z;
            const stepLen = Math.hypot(stepX, stepZ) || 1;
            hunter.position.x += (stepX / stepLen) * (0.42 + state.notebooks.size * 0.12) * dt;
            hunter.position.z += (stepZ / stepLen) * (0.42 + state.notebooks.size * 0.12) * dt;
          }
          hunter.lookAt(camera.position.x, 1.15, camera.position.z);
          const currentDistance = Math.hypot(camera.position.x - hunter.position.x, camera.position.z - hunter.position.z);
          soundEngine.updateHeartbeat(currentDistance * 48, false);
          soundEngine.playStalkerFootstep(state.hunterMood === 'chasing', currentDistance * 48);
          soundEngine.updateMusicState(state.hunterMood === 'chasing', false);
          if (currentDistance < 1.2 && !state.hidden && state.attackCooldown <= 0) {
            state.health = Math.max(0, state.health - 28);
            state.attackCooldown = 1.45;
            state.damageFlash = 0.45;
            setDamageFlash(true);
            window.setTimeout(() => setDamageFlash(false), 300);
            soundEngine.playThunderFlash();
            showStatus(language === 'en' ? 'The presence struck you. Break its line of sight!' : 'A presença atingiu-te. Quebra a linha de visão!');
            if (state.health <= 0) {
              state.caught = true;
              state.active = false;
              state.paused = true;
              setActive(false);
              setCaught(true);
              if (document.pointerLockElement) document.exitPointerLock();
            }
          }
        } else {
          soundEngine.updateHeartbeat(10000, false);
          soundEngine.updateMusicState(false, false);
        }
        if (now - lastHudUpdate > 140) {
          setStamina(state.stamina);
          setBattery(state.battery);
          setHealth(state.health);
          lastHudUpdate = now;
        }
        // Proximity hint for doors / props that can be examined.
        let nearDoor = false;
        room.doors.forEach((door) => { const p = roomPoint(door.x, door.y, door.w, door.h, room); if (Math.hypot(camera.position.x - p.x, camera.position.z - p.z) < 2.4) nearDoor = true; });
        centerRay.setFromCamera(new THREE.Vector2(0, 0), camera);
        const nearProp = centerRay.intersectObjects(group?.children ?? [], true).some((hit) => hit.distance < 2.8 && hit.object.userData.prop);
        if (nearDoor || nearProp) mount.dataset.canInteract = 'true'; else delete mount.dataset.canInteract;
      }
      renderer.render(scene, camera);
    };
    animationId = requestAnimationFrame(animate);
    const onKeyDown = (event: KeyboardEvent) => {
      if (stateRef.current.codeOpen) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      keys.add(event.code);
      if (event.repeat) return;
      if (event.code === 'Enter' && !stateRef.current.active) startGame();
      else if (event.code === 'Enter' && stateRef.current.paused) resumeGame();
      else if (event.code === 'KeyE') interact();
      if (event.code === 'KeyF') toggleTorch();
      if (event.code === 'KeyH') toggleHide();
      if (event.code === 'KeyM') { stateRef.current.mapOpen = !stateRef.current.mapOpen; setMapOpen(stateRef.current.mapOpen); }
      if (event.code === 'KeyI') { stateRef.current.inventoryOpen = !stateRef.current.inventoryOpen; setInventoryOpen(stateRef.current.inventoryOpen); }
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
      resizeObserver.disconnect();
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
        if (object instanceof THREE.Mesh) { object.geometry.dispose(); if (Array.isArray(object.material)) object.material.forEach((m) => m.dispose()); else object.material.dispose(); }
      });
      renderer.dispose();
      renderer.domElement.remove();
      cameraState.current = null; roomGroupState.current = null; rayState.current = null;
    };
  }, [controlMode, interact, language, pauseGame, resumeGame, runEpoch, showStatus, startGame, toggleHide, toggleTorch]);

  const allRooms = Object.keys(ROOMS) as RoomId[];
  const currentRoom = ROOMS[roomId];
  const roomName = TRANSLATIONS[language].rooms[roomId] ?? roomId;

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#08090d] text-white select-none" style={{ touchAction: 'none' }}>
      <div ref={mountRef} className="absolute inset-0" onClick={() => { if (active && !paused && controlMode !== 'touch' && !document.pointerLockElement) mountRef.current?.querySelector('canvas')?.requestPointerLock?.(); }} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_48%,rgba(0,0,0,.62)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/75 to-transparent" />
      <div className="absolute left-3 right-3 top-3 flex items-start justify-between gap-3 sm:left-6 sm:right-6 sm:top-5">
        <div className="max-w-[56%] min-w-0 sm:max-w-[68%]">
          <div className="flex items-center gap-2 text-[10px] tracking-[.26em] text-red-200/90 sm:text-xs"><Eye className="h-4 w-4" /> 3D · FPS · {t.hide}</div>
          <h1 className="mt-1 font-display text-xl font-bold tracking-wide text-[#eee8e0] drop-shadow sm:text-3xl">{roomName}</h1>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] text-zinc-400 sm:text-xs"><Compass className="h-3.5 w-3.5" />{visitedCount}/{allRooms.length} {t.roomCount}</div>
          <div className="mt-2 w-40 space-y-1.5 sm:w-52">
            <div className="flex justify-between text-[9px] uppercase tracking-wider text-zinc-400"><span>{t.notes}</span><span className="text-cyan-100">{notebooks}/4</span></div>
            <div className="h-1.5 bg-zinc-800"><div className="h-full bg-cyan-300 transition-all" style={{ width: `${notebooks * 25}%` }} /></div>
            <div className="flex justify-between text-[8px] text-zinc-400"><span>{t.health}</span><span>{Math.round(health)}%</span></div>
            <div className="h-1 bg-zinc-800"><div className="h-full bg-red-500 transition-all" style={{ width: `${health}%` }} /></div>
            <div className="flex justify-between text-[8px] text-zinc-500"><span>{t.stamina}</span><span>{Math.round(stamina)}%</span></div>
            <div className="h-1 bg-zinc-800"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${stamina}%` }} /></div>
            <div className="flex justify-between text-[8px] text-zinc-500"><span>{t.battery}</span><span>{Math.round(battery)}%</span></div>
            <div className="h-1 bg-zinc-800"><div className="h-full bg-amber-300 transition-all" style={{ width: `${battery}%` }} /></div>
          </div>
        </div>
        <div className="flex items-center gap-2 pointer-events-auto">
          <button aria-label={t.map} onClick={() => { stateRef.current.mapOpen = !mapOpen; setMapOpen(!mapOpen); }} className="flex min-h-10 items-center gap-2 border border-white/15 bg-black/55 px-3 text-xs text-zinc-200 backdrop-blur hover:bg-black/80"><Map className="h-4 w-4" /><span className="hidden sm:inline">{t.map}</span></button>
          <button aria-label={t.torch} onClick={toggleTorch} className={`flex min-h-10 items-center gap-2 border px-3 text-xs backdrop-blur ${torchOn ? 'border-amber-300/40 bg-amber-950/65 text-amber-100' : 'border-white/15 bg-black/55 text-zinc-400'}`}><Flashlight className="h-4 w-4" /><span className="hidden sm:inline">{t.torch}</span></button>
          <button aria-label={t.leave} onClick={pauseGame} className="flex min-h-10 w-10 items-center justify-center border border-white/15 bg-black/55 text-zinc-200 backdrop-blur hover:bg-red-950/80"><Pause className="h-4 w-4" /></button>
          {notebooks > 0 && <span className={`hidden border px-2 py-2 text-[9px] tracking-widest sm:block ${hunterMood === 'chasing' ? 'border-red-500/50 bg-red-950/60 text-red-200 animate-pulse' : 'border-zinc-700 bg-black/55 text-zinc-300'}`}>{t.threat} · {hunterMood === 'chasing' ? '!' : hunterMood === 'searching' ? '…' : '◌'}</span>}
        </div>
      </div>
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2"><i className="absolute left-1/2 top-0 h-3 w-px -translate-x-1/2 bg-white/65"/><i className="absolute left-0 top-1/2 h-px w-3 -translate-y-1/2 bg-white/65"/></div>
      <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-white/10 bg-black/65 px-4 py-2 text-xs text-zinc-200 backdrop-blur sm:bottom-6 sm:text-sm" style={{ opacity: status ? 1 : 0.72 }}>{status || (hidden ? t.hideAction : `${t.noteGoal} · E ${t.inspect}`)}</div>
      <div className="pointer-events-none absolute bottom-3 left-3 max-w-[70%] text-[9px] text-zinc-500 sm:bottom-5 sm:left-6 sm:text-[11px]">{t.help}</div>
      <div className="pointer-events-none absolute bottom-3 right-3 text-[9px] uppercase tracking-widest text-zinc-500/80 sm:bottom-5 sm:right-6">{t.title} · {visitedCount}/{allRooms.length}</div>

      {/* Touch movement pad and interaction controls */}
      {controlMode === 'touch' && active && !paused && <div className="absolute inset-0 pointer-events-none">
        <div className="pointer-events-none absolute bottom-12 left-7 flex h-28 w-28 items-center justify-center rounded-full border border-white/20 bg-black/25 sm:bottom-16 sm:left-12 sm:h-36 sm:w-36"><div className="h-10 w-10 rounded-full border border-white/20 bg-white/10" /></div>
        <div className="pointer-events-auto absolute bottom-12 right-5 flex flex-col gap-3 sm:bottom-16 sm:right-10">
          <button onPointerDown={(e) => { e.preventDefault(); interact(); }} className="flex h-14 w-14 items-center justify-center rounded-full border border-red-200/40 bg-red-950/75 text-[10px] font-bold shadow-lg">E</button>
          <button onPointerDown={(e) => { e.preventDefault(); toggleHide(); }} className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-100/20 bg-zinc-900/80 text-xs font-bold">H</button>
          <button onPointerDown={(e) => { e.preventDefault(); touchCrouchRef.current = !touchCrouchRef.current; }} className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-100/20 bg-emerald-950/75 text-xs font-bold">C</button>
          <button onPointerDown={(e) => { e.preventDefault(); touchSprintRef.current = true; }} onPointerUp={() => { touchSprintRef.current = false; }} onPointerCancel={() => { touchSprintRef.current = false; }} className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-100/20 bg-amber-950/75 text-[9px] font-bold">RUN</button>
          <button onPointerDown={(e) => { e.preventDefault(); toggleTorch(); }} className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-100/30 bg-amber-950/75"><Flashlight className="h-5 w-5" /></button>
        </div>
      </div>}

      {mapOpen && <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => setMapOpen(false)}>
        <div className="max-h-[86dvh] w-full max-w-3xl overflow-auto border border-zinc-700 bg-[#111116] p-4 shadow-2xl sm:p-6" onClick={(e) => e.stopPropagation()}>
          <div className="mb-4 flex items-start justify-between"><div><h2 className="font-display text-xl text-zinc-100 sm:text-2xl">{t.allRooms}</h2><p className="mt-1 text-xs text-zinc-400">{visitedCount} / {allRooms.length} · {roomName}</p></div><button onClick={() => setMapOpen(false)} className="border border-zinc-700 px-3 py-2 text-sm text-zinc-300">×</button></div>
          <div className="mx-auto max-h-[58vh] max-w-3xl overflow-y-auto border border-zinc-700 bg-[#09090c] p-2">
            <div className="grid grid-cols-3 gap-1 sm:grid-cols-5 md:grid-cols-7">
              {allRooms.map((id) => {
                const room = ROOMS[id];
                const isCurrent = id === roomId;
                const seen = stateRef.current.visited.has(id);
                return <button key={id} onClick={() => { if (!seen) { stateRef.current.visited.add(id); setVisitedCount(stateRef.current.visited.size); } setRoomId(id); stateRef.current.roomId = id; if (stateRef.current.hunterActive) stateRef.current.hunterRoom = id; const r = ROOMS[id]; const p = roomPoint(r.spawnX, r.spawnY, 0, 0, r); cameraState.current?.position.set(p.x, PLAYER_HEIGHT, p.z); setMapOpen(false); }} className={`flex min-h-14 flex-col items-center justify-center border px-1 py-1 text-center text-[9px] leading-tight sm:text-[10px] ${isCurrent ? 'border-red-300 bg-red-950/80 text-red-100' : seen ? 'border-emerald-900 bg-emerald-950/40 text-emerald-100 hover:bg-emerald-900/60' : 'border-zinc-800 bg-zinc-950 text-zinc-600'}`}><span className="line-clamp-2">{TRANSLATIONS[language].rooms[id] ?? id}</span><span className="mt-1 text-[8px] opacity-65">{seen ? `${room.props.length} props` : '· · ·'}</span></button>;
              })}
            </div>
          </div>
          <p className="mt-3 text-[10px] text-zinc-500">{foundCount} {t.notebook} · {allRooms.length} salas da base de dados original.</p>
        </div>
      </div>}

      {inventoryOpen && <div className="pointer-events-none absolute right-4 top-20 z-10 border border-red-900/50 bg-black/75 px-4 py-3 text-xs text-red-100 backdrop-blur"><div className="mb-1 flex items-center gap-2 text-[10px] uppercase tracking-[.2em] text-red-300"><RotateCcw className="h-3 w-3" />{t.notebook}</div>{status || `${currentRoom.props.length} props`}</div>}
      {hidden && active && <div className="pointer-events-none absolute left-1/2 top-24 -translate-x-1/2 border border-emerald-500/30 bg-emerald-950/75 px-4 py-2 text-[10px] font-bold tracking-[.25em] text-emerald-100">{language === 'en' ? 'HIDDEN · STAY QUIET' : 'ESCONDIDO · MANTÉM O SILÊNCIO'}</div>}
      {damageFlash && <div className="pointer-events-none absolute inset-0 z-20 bg-red-800/35 transition-opacity" />}

      {gateCodeOpen && <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm"><form onSubmit={submitGateCode} className="w-full max-w-sm border border-red-800/70 bg-[#100d10] p-6 text-center shadow-2xl"><div className="text-[10px] tracking-[.3em] text-red-300">MALDIÇÃO ESTUDANTIL</div><h2 className="mt-2 font-display text-2xl text-zinc-100">{t.enterCode}</h2><p className="mt-2 text-xs text-zinc-400">{notebooks}/4 · {Object.entries(THREE_D_MOD_NOTEBOOK_ROOMS).map(([room, digit]) => stateRef.current.notebooks.has(digit as number) ? digit : '＿').join(' · ')}</p><input autoFocus autoComplete="off" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={gateCode} onChange={(e) => setGateCode(e.target.value.replace(/\D/g, '').slice(0, 4))} className="mt-5 w-full border border-zinc-600 bg-black px-4 py-3 text-center font-mono text-3xl tracking-[.5em] text-amber-100 outline-none focus:border-red-400" aria-label={t.enterCode} /><div className="mt-4 flex gap-2"><button type="submit" className="min-h-11 flex-1 bg-red-900 px-4 text-sm font-semibold text-white">{language === 'en' ? 'Unlock' : language === 'es' ? 'Abrir' : language === 'fr' ? 'Ouvrir' : 'Abrir'}</button><button type="button" onClick={() => { stateRef.current.codeOpen = false; stateRef.current.paused = false; setGateCodeOpen(false); setPaused(false); }} className="min-h-11 border border-zinc-700 px-4 text-sm text-zinc-300">{t.back}</button></div></form></div>}

      {!active && !escaped && !caught && <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050509]/50 p-5 backdrop-blur-[2px]">
        <div className="w-full max-w-xl border border-red-950/80 bg-[#09090cf0] p-6 text-center shadow-[0_25px_100px_rgba(0,0,0,.8)] sm:p-10">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center border border-red-800/60 bg-red-950/30 text-red-200"><Eye className="h-6 w-6" /></div>
          <p className="text-[10px] tracking-[.34em] text-red-300">MALDIÇÃO ESTUDANTIL</p>
          <h2 className="mt-2 font-display text-4xl font-bold tracking-widest text-[#ece4dc] sm:text-6xl">{t.title}</h2>
          <p className="mt-4 text-sm text-red-200/80">{t.subtitle}</p>
          <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-zinc-400">{t.objective} {allRooms.length} salas, todos os objetos, passagens secretas e espaços da escola original foram reconstruídos em 3D.</p>
          <button onClick={startGame} className="mt-7 inline-flex min-h-12 items-center justify-center gap-3 border border-red-500/70 bg-red-950 px-7 text-sm font-bold tracking-[.15em] text-red-50 transition hover:bg-red-900"><Play className="h-4 w-4" />{t.start}</button>
          <div><button onClick={onBack} className="mt-4 inline-flex min-h-10 items-center gap-2 px-4 text-xs text-zinc-400 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" />{t.back}</button></div>
        </div>
      </div>}
      {(caught || escaped) && <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/85 p-5 backdrop-blur-sm"><div className="w-full max-w-md border border-red-800/70 bg-[#100d10] p-7 text-center shadow-2xl"><div className="text-[10px] tracking-[.3em] text-red-300">MALDIÇÃO ESTUDANTIL · 3D MOD</div><h2 className="mt-3 font-display text-3xl text-white">{escaped ? t.escaped : t.caught}</h2><p className="mt-3 text-sm text-zinc-400">{escaped ? t.notes : `${t.health}: 0%`}</p><div className="mt-6 flex flex-col gap-2"><button onClick={restartRun} className="min-h-11 bg-red-900 px-4 text-sm font-semibold">{t.start}</button><button onClick={onBack} className="min-h-11 border border-zinc-700 px-4 text-sm text-zinc-300">{t.back}</button></div></div></div>}
      {paused && active && !gateCodeOpen && !caught && !escaped && <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-5 backdrop-blur-sm"><div className="w-full max-w-sm border border-zinc-700 bg-[#101014] p-7 text-center"><Pause className="mx-auto h-7 w-7 text-red-300"/><h2 className="mt-3 font-display text-2xl text-white">{t.title} · PAUSA</h2><p className="mt-2 text-sm text-zinc-400">{roomName}</p><div className="mt-6 flex flex-col gap-2"><button onClick={resumeGame} className="flex min-h-11 items-center justify-center gap-2 bg-red-900 px-4 text-sm font-semibold"><Play className="h-4 w-4"/>{t.resume}</button><button onClick={() => { stateRef.current.active = false; setActive(false); setPaused(false); onBack(); }} className="min-h-11 border border-zinc-700 px-4 text-sm text-zinc-300">{t.back}</button><button onClick={restartRun} className="min-h-10 text-xs text-zinc-500 hover:text-zinc-200">{language === 'en' ? 'Restart run' : language === 'es' ? 'Reiniciar partida' : language === 'fr' ? 'Recommencer' : language === 'it' ? 'Ricomincia' : 'Reiniciar partida'}</button></div></div></div>}
    </div>
  );
};

export default ThreeDModGame;
