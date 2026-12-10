import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, DoorOpen, Footprints, Map as MapIcon, Pause, RotateCcw, Skull, Target } from 'lucide-react';
import { ControlMode } from '../../types/game';
import { GamepadButtonTracker, getActiveGamepad } from '../../utils/gamepad';
import { soundEngine } from '../../audio/soundEngine';

const RENDER_SCALE = 1.25;
const LOGICAL_W = 320;
const LOGICAL_H = 200;
const BASE_RENDER_W = LOGICAL_W * RENDER_SCALE;
const BASE_RENDER_H = LOGICAL_H * RENDER_SCALE;
const BASE_VIEW_H = 158 * RENDER_SCALE;
const TILE = 64;
const FOV = Math.PI / 3;
const MAP_W = 30;
const MAP_H = 19;

type EnemyKind = 'imp' | 'witch' | 'demon' | 'keeper';
type GameStatus = 'intro' | 'playing' | 'won' | 'lost';
type PickupKind = 'health' | 'ammo' | 'armor' | 'shotgun' | 'superShotgun' | 'chaingun' | 'goldKey';
interface Enemy { x: number; y: number; kind: EnemyKind; hp: number; maxHp: number; attack: number; alive: boolean; miniBoss?: boolean; }
interface Pickup { x: number; y: number; kind: PickupKind; alive: boolean; }
const pickupSpriteCache: Partial<Record<PickupKind, HTMLCanvasElement>> = {};
interface Shot { x: number; y: number; dx: number; dy: number; speed: number; damage: number; friendly: boolean; life: number; }
interface InputState { forward: number; strafe: number; turn: number; fire: boolean; run: boolean; interact: boolean; }
interface GameState {
  x: number; y: number; angle: number; health: number; armor: number; ammo: number; weaponLevel: number; hasGoldKey: boolean;
  secretsFound: number; message: string; messageTimer: number; status: GameStatus;
  frame: number; fireCooldown: number; hurtCooldown: number; score: number; shots: Shot[]; enemies: Enemy[]; pickups: Pickup[];
  flash: number; bob: number; map: number[][]; explored: boolean[][]; mapOpen: boolean;
}
interface Props { language: string; controlMode?: ControlMode; pauseLabel: string; resumeLabel: string; onBack: () => void; onRecordScore: (score: number) => void; }

const textFor = (language: string) => {
  const pt={subtitle:'O CASTELO DO ZELADOR',start:'ENTER / A PARA ENTRAR NA FORTALEZA',controls:'WASD / SETAS MOVEM · RATO / A DISPARA · E ABRE / EXAMINA · GAMEPAD',health:'VIDA',armor:'ARMADURA',ammo:'MUNIÇÃO',score:'BAIXAS',objective:'ENCONTRA A BRUXA · APANHA A CHAVE DE OURO · ABRE O CASTELO',objectiveWitch:'DERROTA A BRUXA PARA OBTER A CHAVE DE OURO',objectiveKey:'CHAVE DE OURO OBTIDA · ABRE A PORTA DO CASTELO',objectivePickupKey:'A BRUXA CAIU · APANHA A CHAVE DE OURO',objectiveKeeper:'A PORTA ESTÁ ABERTA · ENCONTRA O FANTASMA DO ZELADOR',boss:'FANTASMA DO ZELADOR',witchBoss:'BRUXA · MINI-CHEFE',win:'O ZELADOR FOI DERROTADO',lose:'MORRESTE',restart:'JOGAR DE NOVO',shoot:'DISPARAR',forward:'AVANÇAR',back:'RECUAR',left:'ESQ.',right:'DIR.',pause:'EM PAUSA',interact:'E · ABRIR / EXAMINAR',goldKey:'CHAVE DE OURO',secretsFoundLabel:'SEGREDOS',locked:'A PORTA PRECISA DA CHAVE DE OURO',unlocked:'A CHAVE DE OURO ABREU O CASTELO',keyDropped:'A BRUXA LARGOU A CHAVE · APANHA-A',secretFound:'ÁREA SECRETA ENCONTRADA',pickupHealth:'VIDA +25',pickupAmmo:'MUNIÇÃO +12',pickupArmor:'ARMADURA +25',pickupShotgun:'CAÇADEIRA OBTIDA',pickupSuperShotgun:'SUPER CAÇADEIRA OBTIDA',pickupChaingun:'METRALHADORA OBTIDA',pickupGoldKey:'CHAVE DE OURO OBTIDA',weaponPistol:'PISTOLA',weaponShotgun:'CAÇADEIRA',weaponSuperShotgun:'SUPER CAÇADEIRA',weaponChaingun:'METRALHADORA',enemyImpName:'IMP RASTEJANTE',enemyImpDesc:'Persegue-te de perto; dispara projéteis lentos.',enemyWitchName:'BRUXA DA CRIPTA',enemyWitchDesc:'Mini-chefe móvel; usa rajadas em leque e guarda a chave de ouro.',enemyDemonName:'DEMÓNIO DE CHIFRES',enemyDemonDesc:'Avança para te esmagar; conserva distância e armadura.',enemyKeeperName:'FANTASMA DO ZELADOR',enemyKeeperDesc:'Guardião final depois da porta de ouro; alterna perseguição e salvas espectrais.'};
  const copy:Record<string,typeof pt>={
    'pt-PT':pt,'pt-BR':{...pt,subtitle:'O CASTELO DO ZELADOR',start:'ENTER / A PARA ENTRAR NA FORTALEZA',controls:'WASD / SETAS MOVEM · RATO / A DISPARA · E ABRE / EXAMINA · GAMEPAD',health:'VIDA',ammo:'MUNIÇÃO',score:'ABATES',objective:'ENCONTRE A BRUXA · PEGUE A CHAVE DE OURO · ABRA O CASTELO',objectiveWitch:'DERROTE A BRUXA PARA OBTER A CHAVE DE OURO',objectivePickupKey:'A BRUXA CAIU · PEGUE A CHAVE DE OURO',objectiveKeeper:'A PORTA ESTÁ ABERTA · ENCONTRE O FANTASMA DO ZELADOR',interact:'E · ABRIR / EXAMINAR',goldKey:'CHAVE DE OURO',secretsFoundLabel:'SEGREDOS',locked:'A PORTA PRECISA DA CHAVE DE OURO',unlocked:'A CHAVE DE OURO ABRIU O CASTELO',keyDropped:'A BRUXA LARGOU A CHAVE · APANHA-A',secretFound:'ÁREA SECRETA ENCONTRADA',boss:'ESPÍRITO DO ZELADOR',win:'O ZELADOR FOI DERROTADO',lose:'VOCÊ MORREU',restart:'JOGAR NOVAMENTE',shoot:'ATIRAR',forward:'AVANÇAR',back:'RECUAR',left:'ESQ.',right:'DIR.',pause:'PAUSADO'},
    es:{...pt,subtitle:'CASTILLO DEL CONSERJE',start:'PULSA INTRO / A PARA ENTRAR',controls:'WASD / FLECHAS MOVER · RATÓN / A DISPARAR · E ABRIR · GAMEPAD',health:'VIDA',armor:'ARMADURA',ammo:'MUNICIÓN',score:'BAJAS',objective:'ENCUENTRA A LA BRUJA · CONSIGUE LA LLAVE DORADA',objectiveWitch:'DERROTA A LA BRUJA PARA OBTENER LA LLAVE DORADA',objectivePickupKey:'LA BRUJA CAYÓ · RECOGE LA LLAVE DORADA',objectiveKeeper:'PUERTA ABIERTA · ENCUENTRA AL FANTASMA DEL CONSERJE',interact:'E · ABRIR / EXAMINAR',goldKey:'LLAVE DORADA',secretsFoundLabel:'SECRETOS',locked:'LA PUERTA NECESITA LA LLAVE DORADA',unlocked:'LA LLAVE DORADA ABRIÓ EL CASTILLO',keyDropped:'LA BRUJA SOLTÓ LA LLAVE · RECOGÉLA',secretFound:'ZONA SECRETA ENCONTRADA',pickupShotgun:'ESCOPETA RECOGIDA',pickupSuperShotgun:'SUPER ESCOPETA RECOGIDA',pickupGoldKey:'LLAVE DORADA RECOGIDA',weaponPistol:'PISTOLA',weaponShotgun:'ESCOPETA',weaponSuperShotgun:'SUPER ESCOPETA',weaponChaingun:'METRALLETA',pickupChaingun:'METRALLETA RECOGIDA',enemyImpName:'DIABLILLO DEL CASTILLO',enemyImpDesc:'Te persigue de cerca y lanza proyectiles lentos.',enemyWitchName:'BRUJA DE LA CRIPTA',enemyWitchDesc:'Minijefa móvil; dispara ráfagas en abanico y protege la llave dorada.',enemyDemonName:'DEMONIO CORNUDO',enemyDemonDesc:'Se abalanza para aplastarte; conserva distancia y armadura.',enemyKeeperName:'FANTASMA DEL CONSERJE',enemyKeeperDesc:'Guardián final tras la puerta dorada; alterna persecución y salvas espectrales.',boss:'ESPÍRITU DEL CONSERJE',win:'EL CONSERJE HA CAÍDO',lose:'HAS MUERTO',restart:'JUGAR DE NUEVO',shoot:'DISPARAR',forward:'AVANZAR',back:'ATRÁS',left:'IZQ.',right:'DER.',pause:'EN PAUSA'},
    fr:{...pt,subtitle:'LE CHÂTEAU DU GARDIEN',start:'ENTRÉE / A POUR ENTRER',controls:'WASD / FLÈCHES BOUGER · SOURIS / A TIRER · E OUVRIR · MANETTE',health:'VIE',armor:'ARMURE',ammo:'MUNITIONS',score:'ÉLIMINATIONS',objective:'TROUVE LA SORCIÈRE · PRENDS LA CLÉ D’OR',objectiveWitch:'VAINCS LA SORCIÈRE POUR OBTENIR LA CLÉ D’OR',objectivePickupKey:'LA SORCIÈRE EST VAINCUE · PRENDS LA CLÉ',objectiveKeeper:'PORTE OUVERTE · TROUVE LE FANTÔME DU GARDIEN',interact:'E · OUVRIR / EXAMINER',goldKey:'CLÉ D’OR',secretsFoundLabel:'SECRETS',locked:'IL FAUT LA CLÉ D’OR POUR OUVRIR',unlocked:'LA CLÉ D’OR A OUVERT LE CHÂTEAU',secretFound:'ZONE SECRÈTE TROUVÉE',weaponChaingun:'MITRAILLEUSE',pickupChaingun:'MITRAILLEUSE TROUVÉE',enemyImpName:'DIABLOTIN DU CHÂTEAU',enemyImpDesc:'Te traque de près et tire des projectiles lents.',enemyWitchName:'SORCIÈRE DE LA CRYPTE',enemyWitchDesc:'Mini-boss mobile; lance des salves en éventail et garde la clé d’or.',enemyDemonName:'DÉMON CORNU',enemyDemonDesc:'Charge pour t’écraser; garde tes distances et ton armure.',enemyKeeperName:'FANTÔME DU GARDIEN',enemyKeeperDesc:'Boss final derrière la porte dorée; alterne poursuite et salves spectrales.',boss:'ESPRIT DU GARDIEN',win:'LE GARDIEN EST VAINCU',lose:'VOUS ÊTES MORT',restart:'REJOUER',shoot:'TIRER',forward:'AVANCER',back:'RECULER',left:'GAUCHE',right:'DROITE',pause:'EN PAUSE'},
    en:{...pt,subtitle:'THE KEEPER’S CASTLE',start:'PRESS ENTER / A TO ENTER THE FORTRESS',controls:'WASD / ARROWS MOVE · MOUSE / A FIRE · E OPEN / SEARCH · GAMEPAD',health:'HEALTH',armor:'ARMOR',ammo:'AMMO',score:'KILLS',objective:'FIND THE WITCH · TAKE THE GOLD KEY · OPEN THE KEEP',objectiveWitch:'DEFEAT THE WITCH TO CLAIM THE GOLD KEY',objectivePickupKey:'THE WITCH IS DOWN · COLLECT THE GOLD KEY',objectiveKeeper:'GATE OPEN · FIND THE KEEPER’S GHOST',interact:'E · OPEN / SEARCH',goldKey:'GOLD KEY',secretsFoundLabel:'SECRETS',locked:'THE GOLD KEY IS NEEDED FOR THIS DOOR',unlocked:'THE GOLD KEY OPENS THE KEEP',keyDropped:'THE WITCH DROPPED THE KEY · PICK IT UP',secretFound:'SECRET AREA FOUND',witchBoss:'WITCH · MINI-BOSS',pickupShotgun:'SHOTGUN PICKED UP',pickupSuperShotgun:'SUPER SHOTGUN PICKED UP',pickupChaingun:'CHAINGUN PICKED UP',pickupGoldKey:'GOLD KEY PICKED UP',weaponPistol:'PISTOL',weaponShotgun:'SHOTGUN',weaponSuperShotgun:'SUPER SHOTGUN',weaponChaingun:'CHAINGUN',boss:'THE KEEPER’S SPIRIT',enemyImpName:'CASTLE IMP',enemyImpDesc:'Hunts you at close range and fires slow bolts.',enemyWitchName:'CRYPT WITCH',enemyWitchDesc:'A mobile miniboss that fires fan-shaped volleys and guards the golden key.',enemyDemonName:'HORNED DEMON',enemyDemonDesc:'Charges to crush you; keep your distance and armor.',enemyKeeperName:'THE KEEPER’S GHOST',enemyKeeperDesc:'Final guardian beyond the gold door; alternates pursuit with spectral volleys.',win:'THE KEEPER HAS FALLEN',lose:'YOU DIED',restart:'PLAY AGAIN',shoot:'FIRE',forward:'MOVE',back:'BACK',left:'TURN LEFT',right:'TURN RIGHT',pause:'PAUSED',pickupHealth:'HEALTH +25',pickupAmmo:'AMMO +12',pickupArmor:'ARMOR +25'},
    it:{...pt,subtitle:'IL CASTELLO DEL CUSTODE',start:'PREMI INVIO / A PER ENTRARE',controls:'WASD / FRECCE MUOVI · MOUSE / A SPARA · E APRI · GAMEPAD',health:'SALUTE',armor:'ARMATURA',ammo:'MUNIZIONI',score:'UCCISIONI',objective:'TROVA LA STREGA · PRENDI LA CHIAVE D’ORO',objectiveWitch:'SCONFIGGI LA STREGA PER OTTENERE LA CHIAVE D’ORO',objectivePickupKey:'LA STREGA È CADUTA · PRENDI LA CHIAVE',objectiveKeeper:'PORTA APERTA · TROVA IL FANTASMA DEL CUSTODE',interact:'E · APRI / ESAMINA',goldKey:'CHIAVE D’ORO',secretsFoundLabel:'SEGRETI',locked:'SERVE LA CHIAVE D’ORO PER APRIRE',unlocked:'LA CHIAVE D’ORO HA APERTO IL CASTELLO',secretFound:'AREA SEGRETA TROVATA',weaponChaingun:'MITRAGLIATRICE',pickupChaingun:'MITRAGLIATRICE TROVATA',enemyImpName:'IMP DEL CASTELLO',enemyImpDesc:'Ti insegue da vicino e spara proiettili lenti.',enemyWitchName:'STREGA DELLA CRIPTA',enemyWitchDesc:'Mini-boss mobile; spara raffiche a ventaglio e custodisce la chiave d’oro.',enemyDemonName:'DEMONE CORNUTO',enemyDemonDesc:'Carica per schiacciarti; mantieni distanza e armatura.',enemyKeeperName:'FANTASMA DEL CUSTODE',enemyKeeperDesc:'Boss finale oltre la porta dorata; alterna inseguimenti e raffiche spettrali.',boss:'SPIRITO DEL CUSTODE',win:'IL CUSTODE È CADUTO',lose:'SEI MORTO',restart:'RIGIOCA',shoot:'SPARA',forward:'AVANTI',back:'INDIETRO',left:'SIN.',right:'DES.',pause:'IN PAUSA'},
    'zh-CN':{...pt,subtitle:'看守者的城堡',start:'按回车 / A 进入堡垒',controls:'WASD / 方向键移动 · 鼠标 / A 射击 · E 开门 · 手柄',health:'生命',armor:'护甲',ammo:'弹药',score:'击杀',objective:'找到女巫 · 取得金钥匙 · 打开城堡',objectiveWitch:'击败女巫以取得金钥匙',objectivePickupKey:'女巫已被击败 · 拾取金钥匙',objectiveKeeper:'大门已开 · 寻找看守者幽灵',interact:'E · 开门 / 搜查',goldKey:'金钥匙',secretsFoundLabel:'秘密区域',locked:'这扇门需要金钥匙',unlocked:'金钥匙打开了城堡',secretFound:'发现秘密区域',witchBoss:'女巫 · 小头目',weaponChaingun:'链式机枪',pickupChaingun:'获得链式机枪',enemyImpName:'城堡小恶魔',enemyImpDesc:'近距离追猎你，并发射缓慢的弹丸。',enemyWitchName:'墓穴女巫',enemyWitchDesc:'灵活的小头目，会扇形齐射并守护金钥匙。',enemyDemonName:'角魔',enemyDemonDesc:'会冲锋撞击；保持距离并利用护甲。',enemyKeeperName:'看守者幽灵',enemyKeeperDesc:'金门之后的最终守卫，会交替追击并发射幽灵弹幕。',boss:'看守者之魂',win:'看守者已被击败',lose:'你阵亡了',restart:'重新开始',shoot:'开火',forward:'前进',back:'后退',left:'左转',right:'右转',pause:'已暂停'}
  };
  return copy[language]??pt;
};

interface AutomapCopy {
  title: string;
  hint: string;
  you: string;
  wall: string;
  goldDoor: string;
  button: string;
  close: string;
  keyHint: string;
}

function automapCopyFor(language: string): AutomapCopy {
  const portuguese: AutomapCopy = {
    title: 'MAPA DA FORTALEZA', hint: 'MAPA EXPLORADO · TAB / M PARA FECHAR', you: 'TU', wall: 'PAREDE',
    goldDoor: 'PORTA DE OURO', button: 'MAPA', close: 'FECHAR MAPA', keyHint: 'TAB / M · MAPA',
  };
  const copy: Record<string, AutomapCopy> = {
    'pt-PT': portuguese,
    'pt-BR': { ...portuguese, hint: 'ÁREAS EXPLORADAS · TAB / M PARA FECHAR' },
    en: { title: 'KEEP AUTOMAP', hint: 'EXPLORED AREAS · TAB / M TO CLOSE', you: 'YOU', wall: 'WALL', goldDoor: 'GOLD GATE', button: 'MAP', close: 'CLOSE MAP', keyHint: 'TAB / M · MAP' },
    es: { title: 'MAPA DE LA FORTALEZA', hint: 'ZONAS EXPLORADAS · TAB / M PARA CERRAR', you: 'TÚ', wall: 'MURO', goldDoor: 'PUERTA DORADA', button: 'MAPA', close: 'CERRAR MAPA', keyHint: 'TAB / M · MAPA' },
    fr: { title: 'PLAN DU DONJON', hint: 'ZONES EXPLORÉES · TAB / M POUR FERMER', you: 'VOUS', wall: 'MUR', goldDoor: 'PORTE DORÉE', button: 'PLAN', close: 'FERMER LE PLAN', keyHint: 'TAB / M · PLAN' },
    it: { title: 'MAPPA DEL CASTELLO', hint: 'AREE ESPLORATE · TAB / M PER CHIUDERE', you: 'TU', wall: 'MURO', goldDoor: 'PORTA D’ORO', button: 'MAPPA', close: 'CHIUDI MAPPA', keyHint: 'TAB / M · MAPPA' },
    'zh-CN': { title: '城堡地图', hint: '仅显示已探索区域 · 按 TAB / M 关闭', you: '你', wall: '墙壁', goldDoor: '金色大门', button: '地图', close: '关闭地图', keyHint: 'TAB / M · 地图' },
  };
  return copy[language] ?? portuguese;
}

export function makeMap(): number[][] {
  const map = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(1));
  const room = (x1: number, y1: number, x2: number, y2: number) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) map[y][x] = 0;
  };
  // Doom-inspired interconnected route: entrance -> hub -> witch's crypt -> keep.
  // The halls loop back through a gallery; three subtly marked secret walls hide useful loot.
  room(1, 1, 5, 5); room(8, 1, 12, 5); room(8, 8, 13, 12);
  room(16, 8, 21, 12); room(16, 1, 21, 5); room(24, 1, 28, 6);
  room(8, 15, 13, 17); room(16, 15, 21, 17);
  room(1, 7, 4, 10); // sealed first secret cache
  room(4, 15, 6, 17); // sealed crypt cache
  room(24, 9, 28, 13); // hidden reliquary beneath the keep
  const hall = (x1: number, y1: number, x2: number, y2: number) => room(x1, y1, x2, y2);
  hall(26, 6, 26, 9);
  map[7][26] = 4; // third secret door, inside the gold-key keep
  hall(5, 3, 8, 3); hall(10, 5, 10, 8); hall(13, 10, 16, 10);
  hall(18, 5, 18, 8); hall(21, 3, 24, 3);
  hall(10, 12, 10, 15); hall(18, 12, 18, 15);
  // Doors are solid wall tiles until the player deliberately opens them.
  map[3][22] = 3; // golden-key keep door
  map[6][3] = 4;  // secret cache door from the entrance
  map[16][7] = 4; // second secret door beside the witch's crypt
  // Cover pillars make the central fights about movement and sightlines.
  for (const [x, y] of [[2,2],[11,2],[9,9],[12,11],[17,9],[20,11],[17,2],[20,4],[26,2],[27,5],[10,16],[18,16]] as const) map[y][x] = 2;
  // Re-open the key path after placing cover; all critical passages stay traversable.
  map[3][2] = 0; map[3][10] = 0; map[10][10] = 0; map[10][18] = 0;
  map[3][18] = 0; map[3][26] = 0; map[10][13] = 0; map[16][10] = 0;
  return map;
}

export function makeEnemies(): Enemy[] {
  const spawn = (x: number, y: number, kind: EnemyKind, hp: number, miniBoss = false): Enemy => ({
    x: (x + .5) * TILE, y: (y + .5) * TILE, kind, hp, maxHp: hp, attack: Math.random() * 80, alive: true, miniBoss,
  });
  return [
    spawn(4, 2, 'imp', 3), spawn(10, 2, 'imp', 3), spawn(11, 9, 'imp', 3),
    spawn(9, 10, 'witch', 15, true), // the gold key drops only from this crypt mini-boss
    spawn(18, 11, 'demon', 6), spawn(19, 2, 'imp', 4), spawn(17, 16, 'witch', 5),
    spawn(26, 3, 'keeper', 28), spawn(27, 5, 'demon', 7), spawn(27, 11, 'imp', 5),
  ];
}

function tileAt(map: number[][], x: number, y: number): number {
  const mx = Math.floor(x / TILE), my = Math.floor(y / TILE);
  if (mx < 0 || my < 0 || mx >= MAP_W || my >= MAP_H) return 1;
  return map[my][mx];
}

function wallCollision(map: number[][], x: number, y: number): boolean {
  const r = 14;
  return tileAt(map, x-r, y-r) > 0 || tileAt(map, x+r, y-r) > 0 || tileAt(map, x-r, y+r) > 0 || tileAt(map, x+r, y+r) > 0;
}

function getDoorInFront(g: GameState): { x: number; y: number; type: number } | null {
  const dx = Math.cos(g.angle), dy = Math.sin(g.angle);
  for (const distance of [30, 44, 58]) {
    const x = Math.floor((g.x + dx * distance) / TILE);
    const y = Math.floor((g.y + dy * distance) / TILE);
    const type = g.map[y]?.[x] ?? 1;
    if (type === 3 || type === 4) return { x, y, type };
  }
  return null;
}

function showMessage(g: GameState, message: string) {
  g.message = message;
  g.messageTimer = 2.8;
}

function hasLineOfSight(map:number[][],x1:number,y1:number,x2:number,y2:number):boolean {
  const distance=Math.hypot(x2-x1,y2-y1),steps=Math.ceil(distance/16);
  for(let i=1;i<steps;i++){const t=i/steps;if(tileAt(map,x1+(x2-x1)*t,y1+(y2-y1)*t)>0)return false;}
  return true;
}

function findAimedEnemy(g:GameState):EnemyKind|null {
  let closest:Enemy|undefined;
  let closestDistance=520;
  for(const enemy of g.enemies){
    if(!enemy.alive)continue;
    const dx=enemy.x-g.x,dy=enemy.y-g.y,distance=Math.hypot(dx,dy);
    const difference=Math.atan2(Math.sin(Math.atan2(dy,dx)-g.angle),Math.cos(Math.atan2(dy,dx)-g.angle));
    if(distance<closestDistance&&Math.abs(difference)<0.13&&hasLineOfSight(g.map,g.x,g.y,enemy.x,enemy.y)){
      closest=enemy;closestDistance=distance;
    }
  }
  return closest?.kind??null;
}

function getEnemyDescription(kind:EnemyKind,text:ReturnType<typeof textFor>){
  switch(kind){
    case 'imp':return {name:text.enemyImpName,description:text.enemyImpDesc};
    case 'witch':return {name:text.enemyWitchName,description:text.enemyWitchDesc};
    case 'demon':return {name:text.enemyDemonName,description:text.enemyDemonDesc};
    case 'keeper':return {name:text.enemyKeeperName,description:text.enemyKeeperDesc};
  }
}

function revealAutomap(g: GameState) {
  const startX = Math.floor(g.x / TILE);
  const startY = Math.floor(g.y / TILE);
  const radius = 6;
  const minX = Math.max(0, startX - radius);
  const maxX = Math.min(MAP_W - 1, startX + radius);
  const minY = Math.max(0, startY - radius);
  const maxY = Math.min(MAP_H - 1, startY + radius);

  for (let targetY = minY; targetY <= maxY; targetY++) {
    for (let targetX = minX; targetX <= maxX; targetX++) {
      let x = startX;
      let y = startY;
      const dx = Math.abs(targetX - startX);
      const dy = Math.abs(targetY - startY);
      const stepX = startX < targetX ? 1 : -1;
      const stepY = startY < targetY ? 1 : -1;
      let error = dx - dy;

      while (true) {
        g.explored[y][x] = true;
        if (g.map[y][x] > 0 || (x === targetX && y === targetY)) break;
        const doubledError = error * 2;
        if (doubledError > -dy) { error -= dy; x += stepX; }
        if (doubledError < dx) { error += dx; y += stepY; }
        if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) break;
      }
    }
  }
}

export function makeInitialState(): GameState {
  const map = makeMap();
  const state: GameState = {
    x: 2.5 * TILE,
    y: 3.5 * TILE,
    angle: 0,
    health: 100,
    armor: 0,
    ammo: 48,
    weaponLevel: 0,
    hasGoldKey: false,
    secretsFound: 0,
    message: '',
    messageTimer: 0,
    status: 'intro',
    frame: 0,
    fireCooldown: 0,
    hurtCooldown: 0,
    score: 0,
    shots: [],
    enemies: makeEnemies(),
    pickups: [
      { x: 2.4 * TILE, y: 8.3 * TILE, kind: 'shotgun', alive: true },
      { x: 2.8 * TILE, y: 9.2 * TILE, kind: 'ammo', alive: true },
      { x: 2.2 * TILE, y: 8.9 * TILE, kind: 'health', alive: true },
      { x: 5.4 * TILE, y: 16.3 * TILE, kind: 'superShotgun', alive: true },
      { x: 4.5 * TILE, y: 16.6 * TILE, kind: 'health', alive: true },
      { x: 11.3 * TILE, y: 16.5 * TILE, kind: 'ammo', alive: true },
      { x: 19.5 * TILE, y: 16 * TILE, kind: 'armor', alive: true },
      { x: 18.5 * TILE, y: 10.5 * TILE, kind: 'health', alive: true },
      { x: 25.5 * TILE, y: 5.5 * TILE, kind: 'health', alive: true },
      { x: 5.5 * TILE, y: 15.4 * TILE, kind: 'ammo', alive: true },
      { x: 25.2 * TILE, y: 10.7 * TILE, kind: 'armor', alive: true },
      { x: 27.3 * TILE, y: 11.5 * TILE, kind: 'ammo', alive: true },
      { x: 25.5 * TILE, y: 12.1 * TILE, kind: 'health', alive: true },
      { x: 26.8 * TILE, y: 12 * TILE, kind: 'chaingun', alive: true },
    ],
    flash: 0,
    bob: 0,
    map,
    explored: Array.from({ length: MAP_H }, () => Array(MAP_W).fill(false)),
    mapOpen: false,
  };
  revealAutomap(state);
  return state;
}

function makeWallTextures(): HTMLCanvasElement[] {
  const palettes = [ ['#554638','#907752','#332b2d'], ['#51585b','#88908c','#2f373b'], ['#4e3838','#a0644a','#291e27'], ['#314b3d','#6a7a4c','#212c27'] ];
  const textures=palettes.map((colors, variant) => {
    const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64;
    const c = canvas.getContext('2d')!; c.fillStyle=colors[0];c.fillRect(0,0,64,64);
    if (variant === 1) {
      for(let y=0;y<64;y+=16){c.fillStyle=colors[2];c.fillRect(0,y,64,2);for(let x=(y%32?0:8);x<64;x+=16){c.fillStyle=colors[1];c.fillRect(x,y+2,13,12);c.fillStyle=colors[0];c.fillRect(x+1,y+3,11,10);}}
      c.fillStyle=colors[1];c.fillRect(7,7,4,3);c.fillRect(39,39,4,3);
    } else if (variant === 2) {
      for(let y=0;y<64;y+=16){c.fillStyle=colors[1];c.fillRect(0,y,64,2);c.fillRect(0,y+14,64,2);c.fillStyle=colors[2];for(let x=0;x<64;x+=16)c.fillRect(x,y,2,16);c.fillStyle='#d4bd81';c.fillRect(4,y+5,3,3);c.fillRect(56,y+5,3,3);}
      c.fillStyle=colors[2];c.fillRect(27,0,10,64);c.fillStyle='#9b734c';c.fillRect(29,0,2,64);
    } else if (variant === 3) {
      const moss = c.createLinearGradient(0, 0, 64, 64);
      moss.addColorStop(0, 'rgba(105,136,75,.48)'); moss.addColorStop(.42, 'rgba(71,91,52,.05)'); moss.addColorStop(1, 'rgba(25,36,28,.52)');
      c.fillStyle = moss; c.fillRect(0, 0, 64, 64);
      for(let y=0;y<64;y+=16){c.fillStyle=colors[2];c.fillRect(0,y,64,2);const offset=(y/16%2)*14;for(let x=-14;x<64;x+=28){c.fillStyle=colors[1];c.fillRect(x+offset,y+3,24,12);c.fillStyle=colors[0];c.fillRect(x+offset+1,y+4,22,10);}}
      c.strokeStyle='rgba(18,26,20,.8)';c.lineWidth=2;c.beginPath();c.moveTo(45,0);c.lineTo(39,14);c.lineTo(47,23);c.lineTo(38,36);c.lineTo(42,52);c.stroke();
      for(let i=0;i<24;i++){const x=(i*17+variant*13)%64,y=(i*29+variant*7)%64;c.fillStyle=i%3?'rgba(12,20,14,.34)':'rgba(174,151,86,.34)';c.fillRect(x,y,1+(i%3),1+(i%2));}
    } else {
      for(let y=0;y<64;y+=16){const offset=(y/16%2)*12;c.fillStyle=colors[2];c.fillRect(0,y,64,2);for(let x=-12;x<64;x+=24){c.fillRect(x+offset,y,2,16);c.fillStyle=colors[1];c.fillRect(x+offset+3,y+4,2,2);c.fillStyle=colors[0];}}
      for(let i=0;i<22;i++){const x=(i*29+variant*13)%64,y=(i*17+variant*21)%64;c.fillStyle=i%3?'rgba(16,13,14,.25)':'rgba(222,177,120,.25)';c.fillRect(x,y,1+(i%3),1+(i%2));}
    }
    return canvas;
  });
  const carvedPillar=document.createElement('canvas');carvedPillar.width=64;carvedPillar.height=64;
  const pillar=carvedPillar.getContext('2d')!;pillar.fillStyle='#625b50';pillar.fillRect(0,0,64,64);pillar.fillStyle='#aaa08b';pillar.fillRect(5,0,8,64);pillar.fillRect(51,0,8,64);pillar.fillStyle='#403a35';pillar.fillRect(0,6,64,5);pillar.fillRect(0,54,64,5);pillar.fillStyle='#887e69';pillar.fillRect(17,0,30,64);pillar.fillStyle='#b7a88b';pillar.fillRect(20,0,3,64);pillar.fillRect(42,0,3,64);pillar.fillStyle='#4a433d';pillar.fillRect(25,15,14,2);pillar.fillRect(25,46,14,2);pillar.strokeStyle='#403a35';pillar.lineWidth=2;pillar.beginPath();pillar.moveTo(22,18);pillar.lineTo(32,27);pillar.lineTo(42,18);pillar.moveTo(22,45);pillar.lineTo(32,36);pillar.lineTo(42,45);pillar.stroke();
  textures.push(carvedPillar);
  const goldDoor=document.createElement('canvas');goldDoor.width=64;goldDoor.height=64;
  const gd=goldDoor.getContext('2d')!;gd.fillStyle='#17120c';gd.fillRect(0,0,64,64);gd.fillStyle='#71521b';gd.fillRect(4,2,56,60);gd.fillStyle='#c79a35';gd.fillRect(8,5,48,56);gd.fillStyle='#392812';gd.fillRect(12,9,40,52);gd.strokeStyle='#edc75a';gd.lineWidth=3;gd.strokeRect(14,11,36,48);gd.fillStyle='#f6df89';gd.beginPath();gd.arc(32,34,9,0,Math.PI*2);gd.fill();gd.fillStyle='#482d0b';gd.fillRect(29,33,6,17);gd.fillStyle='#f8e5aa';gd.fillRect(30,45,4,7);
  const secretDoor=document.createElement('canvas');secretDoor.width=64;secretDoor.height=64;
  const sd=secretDoor.getContext('2d')!;sd.fillStyle='#17201a';sd.fillRect(0,0,64,64);for(let y=0;y<64;y+=16){const offset=(y/16%2)*13;for(let x=-13;x<64;x+=26){sd.fillStyle='#3a4936';sd.fillRect(x+offset,y+2,23,12);sd.fillStyle='#202c22';sd.fillRect(x+offset+1,y+3,21,10);}}sd.strokeStyle='rgba(177,172,107,.75)';sd.lineWidth=2;sd.beginPath();sd.moveTo(19,3);sd.lineTo(42,3);sd.lineTo(42,61);sd.lineTo(19,61);sd.stroke();sd.fillStyle='#bec17a';sd.fillRect(38,31,3,4);
  textures.push(goldDoor,secretDoor);
  return textures;
}

function makeEnemySprites(): Record<EnemyKind, HTMLCanvasElement> {
  const sprite = (kind: EnemyKind) => {
    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 48;
    const c = canvas.getContext('2d')!;
    const rect = (x: number, y: number, w: number, h: number, color: string) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const polygon = (points: [number, number][], color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(points[0][0], points[0][1]);
      for (let index = 1; index < points.length; index++) c.lineTo(points[index][0], points[index][1]);
      c.closePath();
      c.fill();
    };

    rect(7, 44, 27, 3, 'rgba(0,0,0,.48)');
    if (kind === 'imp') {
      polygon([[10,14],[5,4],[13,9],[17,3],[20,10],[25,4],[28,14]], '#572521');
      polygon([[10,13],[6,6],[13,10],[16,5],[18,13]], '#bc6942');
      polygon([[25,13],[28,6],[26,11],[23,8],[22,14]], '#bc6942');
      rect(8, 13, 24, 20, '#7f382e');
      rect(11, 10, 18, 16, '#a95137');
      rect(12, 12, 16, 3, '#d08053');
      rect(12, 18, 5, 4, '#ffbd4e');rect(23, 18, 5, 4, '#ffbd4e');
      rect(13, 19, 2, 3, '#271416');rect(24, 19, 2, 3, '#271416');
      rect(17, 22, 7, 3, '#351b1b');rect(18, 23, 2, 3, '#eee0bd');rect(22, 23, 2, 3, '#eee0bd');
      polygon([[8,20],[3,22],[8,29],[12,27]], '#6a2b29');polygon([[31,20],[37,22],[32,29],[28,27]], '#6a2b29');
      rect(11, 30, 7, 12, '#662c27');rect(23, 30, 7, 12, '#662c27');
      rect(9, 40, 10, 4, '#30201e');rect(22, 40, 10, 4, '#30201e');
      rect(5, 27, 5, 3, '#d1a171');rect(31, 27, 5, 3, '#d1a171');
    } else if (kind === 'witch') {
      rect(32, 15, 3, 28, '#73543c');
      rect(30, 12, 7, 3, '#d2b168');
      c.fillStyle = '#ffe681';c.beginPath();c.arc(33.5, 10, 4, 0, Math.PI * 2);c.fill();
      polygon([[6,44],[10,25],[13,20],[15,15],[25,15],[29,21],[34,44],[25,40],[20,45],[14,40]], '#21182b');
      polygon([[11,29],[14,20],[17,17],[25,19],[29,31],[25,40],[19,36],[14,41]], '#57396c');
      polygon([[8,13],[13,7],[19,1],[23,8],[31,13],[25,16],[13,16]], '#241b35');
      rect(10, 13, 22, 3, '#3b2a4f');
      rect(14, 11, 4, 3, '#e4c992');rect(23, 11, 4, 3, '#e4c992');
      rect(15, 12, 2, 2, '#bdc8ff');rect(24, 12, 2, 2, '#bdc8ff');
      rect(17, 19, 7, 8, '#d0b78a');rect(18, 23, 6, 2, '#593c53');
      polygon([[15,27],[20,30],[25,27],[22,36],[18,36]], '#9a70ad');
      rect(18, 31, 4, 5, '#f3da79');
      rect(11, 40, 6, 4, '#bca6cc');rect(25, 40, 6, 4, '#bca6cc');
    } else if (kind === 'demon') {
      polygon([[12,16],[3,2],[15,8],[18,13]], '#431b1d');
      polygon([[27,16],[37,2],[25,8],[22,13]], '#431b1d');
      polygon([[12,14],[8,5],[15,11],[18,13]], '#c78a4d');
      polygon([[27,14],[33,5],[25,11],[22,13]], '#c78a4d');
      polygon([[5,21],[9,14],[15,12],[25,12],[32,16],[36,24],[31,34],[27,41],[12,41],[8,34]], '#762622');
      rect(10, 18, 20, 14, '#b13b2d');rect(13, 16, 14, 5, '#d05a3a');
      rect(12, 22, 6, 4, '#ffca52');rect(23, 22, 6, 4, '#ffca52');
      rect(14, 23, 2, 3, '#271313');rect(25, 23, 2, 3, '#271313');
      polygon([[15,29],[20,32],[25,29],[23,35],[17,35]], '#421b1c');
      rect(16, 29, 3, 4, '#eee0c0');rect(22, 29, 3, 4, '#eee0c0');
      rect(13, 36, 5, 8, '#512021');rect(23, 36, 5, 8, '#512021');
      rect(9, 42, 10, 3, '#291a1b');rect(22, 42, 10, 3, '#291a1b');
      polygon([[7,22],[1,26],[7,34],[12,31]], '#7f2e27');polygon([[33,22],[39,26],[33,34],[28,31]], '#7f2e27');
      rect(3, 32, 5, 4, '#d59c62');rect(32, 32, 5, 4, '#d59c62');
    } else {
      c.fillStyle = 'rgba(83,221,233,.16)';c.beginPath();c.ellipse(20, 28, 18, 21, 0, 0, Math.PI * 2);c.fill();
      polygon([[7,43],[10,19],[13,13],[15,10],[25,10],[29,15],[33,43],[27,39],[22,45],[17,40],[12,45]], '#aebbb6');
      polygon([[11,34],[13,19],[17,16],[27,18],[30,34],[25,41],[20,37],[15,42]], '#566970');
      polygon([[10,15],[12,7],[17,11],[20,3],[23,10],[29,6],[30,16]], '#d9ded4');
      rect(13, 13, 5, 3, '#f4fff0');rect(23, 13, 5, 3, '#f4fff0');
      rect(14, 14, 3, 3, '#5ce4ee');rect(24, 14, 3, 3, '#5ce4ee');
      rect(18, 18, 5, 3, '#697878');rect(17, 24, 7, 3, '#202e37');
      rect(18, 29, 4, 5, '#c7d8ca');
      rect(7, 23, 5, 11, '#708f91');rect(28, 21, 5, 12, '#708f91');
      rect(8, 32, 4, 4, '#9ce8e8');rect(29, 31, 4, 4, '#9ce8e8');
      rect(13, 39, 5, 6, '#dce8d7');rect(23, 39, 5, 6, '#dce8d7');
      rect(18, 43, 5, 2, '#82e1e9');
    }
    return canvas;
  };
  return { imp: sprite('imp'), witch: sprite('witch'), demon: sprite('demon'), keeper: sprite('keeper') };
}

export function CrishdoomGame({ language, controlMode, pauseLabel, resumeLabel, onBack, onRecordScore }: Props) {
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const gameRef=useRef<GameState>(makeInitialState());
  const inputRef=useRef<InputState>({forward:0,strafe:0,turn:0,fire:false,run:false,interact:false});
  const keysRef=useRef(new Set<string>());
  const [paused,setPaused]=useState(false);
  const [mapOpen,setMapOpen]=useState(false);
  const pausedRef=useRef(false);pausedRef.current=paused;
  const [hud,setHud]=useState({health:100,armor:0,ammo:48,score:0,status:'intro' as GameStatus,bossHp:0,witchHp:0,hasGoldKey:false,secretsFound:0,weaponLevel:0,nearDoor:0,message:'',targetKind:null as EnemyKind|null});
  const touchVisible = controlMode === 'touch';
  const text=textFor(language);
  const automapText=automapCopyFor(language);
  const onRecordRef=useRef(onRecordScore);onRecordRef.current=onRecordScore;
  const onBackRef=useRef(onBack);onBackRef.current=onBack;
  const [runToken,setRunToken]=useState(0);

  const reset=useCallback(()=>{gameRef.current=makeInitialState();inputRef.current={forward:0,strafe:0,turn:0,fire:false,run:false,interact:false};keysRef.current.clear();setHud({health:100,armor:0,ammo:48,score:0,status:'intro',bossHp:0,witchHp:0,hasGoldKey:false,secretsFound:0,weaponLevel:0,nearDoor:0,message:'',targetKind:null});setPaused(false);setMapOpen(false);setRunToken(v=>v+1);},[]);
  const fire=useCallback(()=>{
    const g=gameRef.current;
    if(g.status==='intro'){g.status='playing';setHud(v=>({...v,status:'playing'}));return;}
    if(g.status!=='playing'||pausedRef.current||g.fireCooldown>0)return;
    const ammoCost=g.weaponLevel===2?2:1;
    if(g.ammo<ammoCost){soundEngine.playCrishDryFire();return;}
    g.ammo-=ammoCost;g.fireCooldown=g.weaponLevel===0?11:g.weaponLevel===1?16:g.weaponLevel===2?23:4;g.flash=6;
    soundEngine.playCrishShot(g.weaponLevel);
    const pellets=g.weaponLevel===0||g.weaponLevel===3?1:g.weaponLevel===1?5:9;
    const spread=g.weaponLevel===0?0:g.weaponLevel===1?.09:g.weaponLevel===2?.2:.025;
    for(let i=0;i<pellets;i++){
      const angle=g.angle+(pellets===1?0:(i/(pellets-1)-.5)*spread);
      const dx=Math.cos(angle),dy=Math.sin(angle);
      g.shots.push({x:g.x+dx*20,y:g.y+dy*20,dx,dy,speed:g.weaponLevel===0?23:20,damage:g.weaponLevel===3?2:1,friendly:true,life:52});
    }
  },[]);
  const interact=useCallback(()=>{
    const g=gameRef.current;
    if(g.status==='intro'){g.status='playing';return;}
    if(g.status!=='playing'||pausedRef.current)return;
    const target=getDoorInFront(g);
    if(!target)return;
    const text=textFor(language);
    if(target.type===3){
      if(!g.hasGoldKey){showMessage(g,text.locked);soundEngine.playCrishDoor(false);return;}
      g.map[target.y][target.x]=0;showMessage(g,text.unlocked);soundEngine.playCrishDoor(true);return;
    }
    g.map[target.y][target.x]=0;g.secretsFound++;showMessage(g,text.secretFound);soundEngine.playCrishSecret();
  },[language]);
  const begin=useCallback(()=>{if(gameRef.current.status==='intro')gameRef.current.status='playing';},[]);
  const toggleMap=useCallback(()=>{
    const g=gameRef.current;
    if(g.status!=='playing')return;
    g.mapOpen=!g.mapOpen;
    setMapOpen(g.mapOpen);
  },[]);

  useEffect(()=>{
    const keyDown=(e:KeyboardEvent)=>{const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' ','tab'].includes(key))e.preventDefault();keysRef.current.add(key);if(key==='enter'){if(gameRef.current.status==='intro')begin();else if(gameRef.current.status==='won'||gameRef.current.status==='lost')reset();}if(key===' '||key==='control'||key==='j')fire();if(key==='e'||key==='f')interact();if((key==='m'||key==='tab')&&!e.repeat)toggleMap();if(key==='escape'&&gameRef.current.status==='playing')setPaused(v=>!v);};
    const keyUp=(e:KeyboardEvent)=>keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);return()=>{window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);};
  },[begin,fire,interact,reset,toggleMap]);

  useEffect(()=>{
    const canvas=canvasRef.current;const ctx=canvas?.getContext('2d',{alpha:false});if(!canvas||!ctx)return;
    const walls=makeWallTextures(),sprites=makeEnemySprites();
    let renderW=BASE_RENDER_W,renderH=BASE_RENDER_H,viewH=BASE_VIEW_H;
    let depth=new Float32Array(renderW);
    const buffer=document.createElement('canvas');const b=buffer.getContext('2d',{alpha:false})!;
    const resizeRenderTarget=()=>{
      const rect=canvas.getBoundingClientRect();
      const cssW=Math.max(240,rect.width||BASE_RENDER_W),cssH=Math.max(180,rect.height||BASE_RENDER_H);
      const scale=Math.min(1,480/Math.max(cssW,cssH));
      renderW=Math.max(200,Math.round(cssW*scale));renderH=Math.max(180,Math.round(cssH*scale));
      viewH=Math.max(140,Math.round(renderH*(BASE_VIEW_H/BASE_RENDER_H)));
      if(canvas.width!==renderW||canvas.height!==renderH){canvas.width=renderW;canvas.height=renderH;}
      if(buffer.width!==renderW||buffer.height!==renderH){buffer.width=renderW;buffer.height=renderH;depth=new Float32Array(renderW);}
      ctx.imageSmoothingEnabled=false;b.imageSmoothingEnabled=false;
    };
    const resizeObserver=typeof ResizeObserver!=='undefined'?new ResizeObserver(resizeRenderTarget):null;
    resizeObserver?.observe(canvas);
    window.addEventListener('resize',resizeRenderTarget);
    resizeRenderTarget();
    const tracker=new GamepadButtonTracker();let raf=0,last=performance.now(),hudTimer=0;
    const fireEnemy=(e:Enemy,g:GameState)=>{
      const base=Math.atan2(g.y-e.y,g.x-e.x);
      const count=e.kind==='witch'?(e.miniBoss?5:3):e.kind==='keeper'?(e.hp<e.maxHp/2?5:3):1;
      const spread=e.kind==='witch'?.34:e.kind==='keeper'?.46:0;
      const damage=e.kind==='keeper'?13:e.kind==='witch'?9:10;
      for(let i=0;i<count;i++){
        const angle=base+(count===1?0:(i/(count-1)-.5)*spread);
        g.shots.push({x:e.x,y:e.y,dx:Math.cos(angle),dy:Math.sin(angle),speed:e.kind==='keeper'?6:5.2,damage,friendly:false,life:100});
      }
      soundEngine.playCrishEnemyAttack(e.kind);
    };
    const tick=(now:number)=>{
      const dt=Math.min(.04,(now-last)/1000||.016);last=now;const g=gameRef.current;g.frame++;
      const touch=inputRef.current;const input:InputState={...touch};const pad=getActiveGamepad();
      if(pad){
        if(tracker.justPressed(pad,9)&&g.status==='playing')setPaused(v=>!v);
        if(g.status==='playing'&&tracker.justPressed(pad,8)){g.mapOpen=!g.mapOpen;setMapOpen(g.mapOpen);}
        if(g.status==='playing'&&tracker.justPressed(pad,3))interact();
        if(pausedRef.current&&tracker.justPressed(pad,1))setPaused(false);
        if((g.status==='won'||g.status==='lost')&&tracker.justPressed(pad,0))reset();
        if((g.status==='won'||g.status==='lost')&&tracker.justPressed(pad,1))onBackRef.current();
        if(g.status==='intro'&&(tracker.justPressed(pad,0)||tracker.justPressed(pad,7)))begin();
        const lx=pad.axes[0]??0,ly=pad.axes[1]??0,rx=pad.axes[2]??0;
        input.turn=Math.abs(lx)>.18?lx:((pad.buttons[14]?.pressed?-1:0)+(pad.buttons[15]?.pressed?1:0));
        input.forward=Math.abs(ly)>.18?-ly:((pad.buttons[12]?.pressed?1:0)-(pad.buttons[13]?.pressed?1:0));
        input.strafe=Math.abs(rx)>.18?rx:0;
        input.run=!!pad.buttons[6]?.pressed||!!pad.buttons[4]?.pressed;
        input.fire=!!pad.buttons[0]?.pressed||!!pad.buttons[2]?.pressed||!!pad.buttons[7]?.pressed;
      }
      const keys=keysRef.current;
      if(keys.has('arrowleft'))input.turn=-1;if(keys.has('arrowright'))input.turn=1;
      if(keys.has('arrowup'))input.forward=1;if(keys.has('arrowdown'))input.forward=-1;
      if(keys.has('w'))input.forward=1;if(keys.has('s'))input.forward=-1;
      if(keys.has('a'))input.strafe=-1;if(keys.has('d'))input.strafe=1;
      if(keys.has('shift'))input.run=true;
      input.fire=input.fire||keys.has(' ')||keys.has('control');
      if(g.status==='playing'&&!pausedRef.current){
        const moveSpeed=(input.run?178:118)*dt,turnSpeed=2.25*dt;g.angle+=input.turn*turnSpeed;
        const dx=Math.cos(g.angle),dy=Math.sin(g.angle),sx=Math.cos(g.angle+Math.PI/2),sy=Math.sin(g.angle+Math.PI/2);
        const mx=dx*input.forward*moveSpeed+sx*input.strafe*moveSpeed,my=dy*input.forward*moveSpeed+sy*input.strafe*moveSpeed;
        if(!wallCollision(g.map,g.x+mx,g.y))g.x+=mx;if(!wallCollision(g.map,g.x,g.y+my))g.y+=my;
        if(g.frame%4===0)revealAutomap(g);
        g.bob+=Math.hypot(mx,my)*.09;g.fireCooldown=Math.max(0,g.fireCooldown-dt*60);g.hurtCooldown=Math.max(0,g.hurtCooldown-dt*60);g.flash=Math.max(0,g.flash-dt*60);
        if(input.fire&&g.fireCooldown<=0)fire();input.fire=false;
        g.messageTimer=Math.max(0,g.messageTimer-dt);
        for(const e of g.enemies){
          if(!e.alive)continue;
          const ex=g.x-e.x,ey=g.y-e.y,dist=Math.hypot(ex,ey);e.attack-=dt*60;
          const canSee=dist<560&&hasLineOfSight(g.map,e.x,e.y,g.x,g.y);
          if(canSee&&dist>38){
            const move=dt*60*(e.kind==='demon'&&dist<230?2.15:e.kind==='keeper'&&e.hp<e.maxHp/2?1.45:e.miniBoss?1.1:.72);
            const orbit=e.kind==='witch'&&dist<260?(g.frame%180<90?1:-1):0;
            const nx=e.x+ex/dist*move+(-ey/dist)*orbit*move*.75;
            const ny=e.y+ey/dist*move+(ex/dist)*orbit*move*.75;
            if(!wallCollision(g.map,nx,e.y))e.x=nx;
            if(!wallCollision(g.map,e.x,ny))e.y=ny;
          }
          if(e.kind==='demon'&&dist<42&&e.attack<=0){
            e.attack=68;const absorbed=Math.min(g.armor,18);g.armor-=absorbed;g.health=Math.max(0,g.health-(18-absorbed));g.hurtCooldown=30;soundEngine.playCrishEnemyAttack('demon');
          }else if(canSee&&dist<470&&e.attack<=0){
            e.attack=e.miniBoss?70:e.kind==='keeper'?(e.hp<e.maxHp/2?42:64):e.kind==='witch'?92:104;
            fireEnemy(e,g);
          }
        }
        for(const shot of g.shots){
          if(!shot.friendly||shot.life<=0)continue;
          const endX=shot.x+shot.dx*shot.speed,endY=shot.y+shot.dy*shot.speed;
          let nearest:Enemy|undefined,nearDist=Infinity;
          const hitsWall=tileAt(g.map,endX,endY)>0;
          if(!hitsWall)for(const e of g.enemies){
            if(!e.alive)continue;
            const vx=e.x-shot.x,vy=e.y-shot.y,along=vx*shot.dx+vy*shot.dy;
            if(along<0||along>shot.speed+42)continue;
            const perp=Math.abs(vx*shot.dy-vy*shot.dx);
            if(perp<(e.miniBoss?32:24)&&along<nearDist){nearest=e;nearDist=along;}
          }
          if(nearest){
            nearest.hp-=shot.damage;shot.life=0;soundEngine.playCrishEnemyHit(nearest.kind);
            if(nearest.hp<=0){
              nearest.alive=false;g.score+=nearest.kind==='keeper'?1500:nearest.miniBoss?600:100;
              if(nearest.miniBoss){g.pickups.push({x:nearest.x,y:nearest.y,kind:'goldKey',alive:true});showMessage(g,textFor(language).keyDropped);soundEngine.playCrishKeyDrop();}
              else if(nearest.kind==='keeper'){g.status='won';onRecordRef.current(g.score);soundEngine.playCrishVictory();}
              else if(Math.random()<.24)g.pickups.push({x:nearest.x,y:nearest.y,kind:'ammo',alive:true});
            }
          }else if(hitsWall)shot.life=0;else{shot.x=endX;shot.y=endY;shot.life--;}
        }
        for(const shot of g.shots){
          if(shot.friendly||shot.life<=0)continue;
          const nextX=shot.x+shot.dx*shot.speed,nextY=shot.y+shot.dy*shot.speed;
          if(tileAt(g.map,nextX,nextY)>0){shot.life=0;continue;}
          shot.x=nextX;shot.y=nextY;shot.life--;
          if(Math.hypot(shot.x-g.x,shot.y-g.y)<20&&g.hurtCooldown<=0){
            const absorbed=Math.min(g.armor,shot.damage);g.armor-=absorbed;g.health=Math.max(0,g.health-(shot.damage-absorbed));g.hurtCooldown=38;shot.life=0;soundEngine.playHitDamage();
          }
        }
        g.shots=g.shots.filter(s=>s.life>0);
        for(const p of g.pickups){
          if(!p.alive||Math.hypot(g.x-p.x,g.y-p.y)>30)continue;
          if(p.kind==='health'&&g.health>=100)continue;
          p.alive=false;
          if(p.kind==='health'){g.health=Math.min(100,g.health+25);showMessage(g,textFor(language).pickupHealth);}
          if(p.kind==='ammo'){g.ammo+=12;showMessage(g,textFor(language).pickupAmmo);}
          if(p.kind==='armor'){g.armor=Math.min(100,g.armor+25);showMessage(g,textFor(language).pickupArmor);}
          if(p.kind==='shotgun'){g.weaponLevel=Math.max(g.weaponLevel,1);g.ammo+=12;showMessage(g,textFor(language).pickupShotgun);}
          if(p.kind==='superShotgun'){g.weaponLevel=Math.max(g.weaponLevel,2);g.ammo+=16;showMessage(g,textFor(language).pickupSuperShotgun);}
          if(p.kind==='chaingun'){g.weaponLevel=3;g.ammo+=24;showMessage(g,textFor(language).pickupChaingun);}
          if(p.kind==='goldKey'){g.hasGoldKey=true;showMessage(g,textFor(language).pickupGoldKey);}
          soundEngine.playCrishPickup(p.kind);
        }
        if(g.health<=0){g.status='lost';soundEngine.playCrishDeath();}
      }
      // Sky, red hellish horizon and textured floor cast like a classic software renderer.
      const horizon=viewH/2+Math.sin(g.bob)*1.5;
      const sky=b.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#101216');sky.addColorStop(.52,'#35312f');sky.addColorStop(1,'#8e6847');b.fillStyle=sky;b.fillRect(0,0,renderW,horizon);
      // Ribbed stone vault and distant torch niches establish a castle interior instead of an open hell-sky.
      b.strokeStyle='rgba(175,151,113,.32)';b.lineWidth=Math.max(1,renderW/400*2);
      for(let i=0;i<5;i++){const x=renderW*(i/4);b.beginPath();b.moveTo(x,0);b.quadraticCurveTo(renderW/2,horizon*.72,renderW/2+(x-renderW/2)*.72,horizon);b.stroke();}
      for(let i=0;i<7;i++){const lx=renderW*(i+.5)/7,ly=horizon*(.22+(i%2)*.09),glow=b.createRadialGradient(lx,ly,1,lx,ly,renderW*.09);glow.addColorStop(0,'rgba(255,190,99,.22)');glow.addColorStop(1,'rgba(255,150,60,0)');b.fillStyle=glow;b.fillRect(lx-renderW*.09,ly-renderW*.09,renderW*.18,renderW*.18);b.fillStyle='#cf9c56';b.fillRect(lx-2,ly,4,Math.max(4,renderW/100));}
      b.fillStyle='#261d21';b.fillRect(0,horizon-2,renderW,3);
      const dirX=Math.cos(g.angle),dirY=Math.sin(g.angle),planeX=-dirY*Math.tan(FOV/2),planeY=dirX*Math.tan(FOV/2);
      for(let y=Math.floor(horizon);y<viewH;y++){
        const p=y-horizon||.001,rowDist=(viewH*.52)/p;
        const leftX=dirX-planeX,leftY=dirY-planeY,rightX=dirX+planeX,rightY=dirY+planeY;
        let worldX=g.x+rowDist*TILE*leftX,worldY=g.y+rowDist*TILE*leftY;const stepX=rowDist*TILE*(rightX-leftX)/renderW,stepY=rowDist*TILE*(rightY-leftY)/renderW;
        for(let x=0;x<renderW;x++){
          const tx=Math.floor(worldX/TILE),ty=Math.floor(worldY/TILE);
          const shade=1,grit=((tx*13+ty*7+x+y)%9===0)?1.04:1;
          const greatHall=tx>=8&&tx<=12&&ty<=5,keep=tx>=24&&tx<=28&&ty<=6,crypt=ty>=15;
          const tile=((Math.floor(worldX/64)+Math.floor(worldY/64))%2===0);
          const palette=greatHall?(tile?[110,94,69]:[83,75,63]):keep?(tile?[111,91,60]:[82,70,52]):crypt?(tile?[69,73,67]:[49,55,53]):(tile?[82,76,66]:[66,63,58]);
          const mortar=(worldX%64<1.5||worldY%64<1.5)?0.68:1;
          b.fillStyle=`rgb(${Math.min(255,palette[0]*shade*grit*mortar)|0},${Math.min(255,palette[1]*shade*grit*mortar)|0},${Math.min(255,palette[2]*shade*grit*mortar)|0})`;
          b.fillRect(x,y,1,1);
          if(greatHall&&Math.floor(worldY/16)%4===0){b.fillStyle=`rgba(196,151,83,${.09*shade})`;b.fillRect(x,y,1,1);}
          worldX+=stepX;worldY+=stepY;
        }
      }
      // Raycast textured walls; one column at a time keeps the low-resolution GBA pixel look.
      for(let x=0;x<renderW;x++){
        const cameraX=2*x/renderW-1,rayX=dirX+planeX*cameraX,rayY=dirY+planeY*cameraX;let mapX=Math.floor(g.x/TILE),mapY=Math.floor(g.y/TILE);
        const deltaX=Math.abs(1/(rayX||.0001)),deltaY=Math.abs(1/(rayY||.0001));let stepX=0,stepY=0,sideX=0,sideY=0;
        if(rayX<0){stepX=-1;sideX=(g.x/TILE-mapX)*deltaX;}else{stepX=1;sideX=(mapX+1-g.x/TILE)*deltaX;}
        if(rayY<0){stepY=-1;sideY=(g.y/TILE-mapY)*deltaY;}else{stepY=1;sideY=(mapY+1-g.y/TILE)*deltaY;}
        let side=0,cell=0,steps=0;while(!cell&&steps++<40){if(sideX<sideY){sideX+=deltaX;mapX+=stepX;side=0;}else{sideY+=deltaY;mapY+=stepY;side=1;}cell=mapY<0||mapY>=MAP_H||mapX<0||mapX>=MAP_W?1:g.map[mapY][mapX];}
        let dist=side===0?sideX-deltaX:sideY-deltaY;dist=Math.max(.02,dist);depth[x]=dist*TILE;
        let wallX=side===0?g.y/TILE+dist*rayY:g.x/TILE+dist*rayX;wallX-=Math.floor(wallX);let texX=Math.floor(wallX*64);if((side===0&&rayX>0)||(side===1&&rayY<0))texX=63-texX;
        const wallH=Math.min(viewH*2,Math.floor(viewH*1.08/dist));let top=Math.max(0,Math.floor(horizon-wallH/2)),bottom=Math.min(viewH,Math.floor(horizon+wallH/2));const material=cell===3?5:cell===4?6:cell===2?4:mapY>=15?3:(mapX>=24||(mapX>=16&&mapY<=5)?2:(mapX>=8&&mapX<=12&&mapY<=5?1:((mapX*7+mapY*13+cell)%4+4)%4));const tex=walls[material];
        b.drawImage(tex,texX,0,1,64,x,top,1,bottom-top);
        const distanceShade=Math.min(.68,dist*.025+(side===1?.13:0));
        b.fillStyle=`rgba(0,0,0,${distanceShade})`;b.fillRect(x,top,1,bottom-top);
      }
      // Billboard foes and pickups with the wall depth buffer providing proper occlusion.
      const renderBillboard=(wx:number,wy:number,bitmap:HTMLCanvasElement,scale:number,screenBob=0)=>{const rx=wx-g.x,ry=wy-g.y,inv=1/(planeX*dirY-dirX*planeY),transX=inv*(dirY*rx-dirX*ry),transY=inv*(-planeY*rx+planeX*ry);if(transY<=8)return;const screenX=Math.floor(renderW/2*(1+transX/transY)),height=Math.min(viewH*1.4,Math.abs(viewH*TILE/transY)*scale),width=height*bitmap.width/bitmap.height,top=Math.floor(horizon-height/2+screenBob),left=Math.floor(screenX-width/2);
        for(let stripe=Math.max(0,left);stripe<Math.min(renderW,left+width);stripe++){if(transY>=depth[stripe])continue;const texX=Math.floor((stripe-left)/width*bitmap.width);b.drawImage(bitmap,texX,0,1,bitmap.height,stripe,top,width/bitmap.width,height);}
      };
      const visible=[...g.enemies.filter(e=>e.alive).map(e=>({x:e.x,y:e.y,bitmap:sprites[e.kind],scale:e.kind==='keeper'?1.72:e.miniBoss?1.58:1,enemy:e})),...g.pickups.filter(p=>p.alive).map(p=>({x:p.x,y:p.y,bitmap:pickupSprite(p.kind),scale:p.kind==='goldKey' ? 0.78 : (p.kind==='shotgun'||p.kind==='superShotgun'||p.kind==='chaingun' ? 0.68 : 0.48),enemy:null}))].sort((a,c)=>Math.hypot(c.x-g.x,c.y-g.y)-Math.hypot(a.x-g.x,a.y-g.y));
      for(const object of visible){const bob=object.enemy?Math.sin(g.frame*.08+object.x*.035)*1.7:Math.sin(g.frame*.07+object.x*.04)*1.2;renderBillboard(object.x,object.y,object.bitmap,object.scale,bob);}
      // Enemy bolts are visible and color-coded, so the improved attack patterns are readable.
      for(const shot of g.shots){const rx=shot.x-g.x,ry=shot.y-g.y,inv=1/(planeX*dirY-dirX*planeY),tx=inv*(dirY*rx-dirX*ry),ty=inv*(-planeY*rx+planeX*ry);if(ty>0){const sx=renderW/2*(1+tx/ty),sy=horizon+viewH*.035;if(sx>0&&sx<renderW&&ty<depth[Math.floor(sx)]){const size=Math.max(2,Math.min(8,Math.floor(viewH/ty*5)));b.fillStyle=shot.friendly?'#ffec9e':'#ff684e';b.fillRect(sx-size/2,sy-size/2,size,size);if(!shot.friendly){b.fillStyle='#fff1a1';b.fillRect(sx-1,sy-1,2,2);}}}}
      // Soft colored horizon bloom plus a dark edge vignette add depth without
      // the multi-pass shadow cost of a full 3D post-processing pipeline.
      const horizonBloom = b.createRadialGradient(renderW * 0.5, horizon, 2, renderW * 0.5, horizon, renderW * 0.62);
      horizonBloom.addColorStop(0, 'rgba(248,113,113,.12)');
      horizonBloom.addColorStop(1, 'rgba(248,113,113,0)');
      b.fillStyle = horizonBloom;
      b.fillRect(0, 0, renderW, viewH);
      const vignette = b.createRadialGradient(renderW * 0.5, horizon, viewH * 0.18, renderW * 0.5, horizon, renderW * 0.72);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(4,2,6,.46)');
      b.fillStyle = vignette;
      b.fillRect(0, 0, renderW, viewH);
      // The weapon changes as hidden caches are found, with a lightweight banner for discoveries.
      if(g.status==='playing'||g.status==='won'||g.status==='lost')drawShotgun(b,g,renderW,renderH);
      if(g.messageTimer>0){b.fillStyle='rgba(10,8,5,.78)';b.fillRect(renderW*.18,viewH-68,renderW*.64,15);b.textAlign='center';b.fillStyle='#ffdf81';b.font='bold 7px monospace';b.fillText(g.message,renderW/2,viewH-58);b.textAlign='left';}
      drawHud(b,g,text,renderW,renderH);
      if(g.mapOpen&&g.status==='playing')drawAutomap(b,g,renderW,viewH,automapText);
      if(g.status==='intro'){const introScale=Math.max(.5,Math.min(2,Math.min(renderW/BASE_RENDER_W,viewH/BASE_VIEW_H)));b.fillStyle='rgba(10,8,8,.64)';b.fillRect(0,0,renderW,viewH);b.textAlign='center';b.fillStyle='#ffe1ae';b.font=`bold ${17*introScale}px monospace`;b.fillText('CRISHDOOM',renderW/2,viewH*.22);b.fillStyle='#fff';b.font=`bold ${8*introScale}px monospace`;b.fillText(text.subtitle,renderW/2,viewH*.3);b.fillStyle='#e8d5a9';b.fillText(text.start,renderW/2,viewH*.42);b.fillStyle='#ded4c5';b.font=`${6*introScale}px monospace`;b.fillText(text.controls,renderW/2,viewH*.5);b.textAlign='left';}
      if(pausedRef.current){b.fillStyle='rgba(4,4,5,.72)';b.fillRect(0,0,renderW,viewH);b.textAlign='center';b.fillStyle='#eee';b.font='bold 16px monospace';b.fillText(text.pause,renderW/2,72);b.textAlign='left';}
      if(g.status==='won'||g.status==='lost'){b.fillStyle='rgba(0,0,0,.72)';b.fillRect(0,0,renderW,viewH);b.textAlign='center';b.fillStyle=g.status==='won'?'#ffe1a4':'#e45b49';b.font='bold 13px monospace';b.fillText(g.status==='won'?text.win:text.lose,renderW/2,70);b.font='7px monospace';b.fillStyle='#fff';b.fillText(g.status==='won'?text.boss:`${text.health}: 0`,renderW/2,84);b.textAlign='left';}
      ctx.imageSmoothingEnabled=false;ctx.drawImage(buffer,0,0,canvas.width,canvas.height);
      hudTimer+=dt;if(hudTimer>.12){hudTimer=0;const boss=g.enemies.find(e=>e.kind==='keeper'),witch=g.enemies.find(e=>e.miniBoss),door=getDoorInFront(g);setHud({health:Math.ceil(g.health),armor:Math.ceil(g.armor),ammo:g.ammo,score:g.score,status:g.status,bossHp:boss?.alive?Math.ceil(100*boss.hp/boss.maxHp):0,witchHp:witch?.alive?Math.ceil(100*witch.hp/witch.maxHp):0,hasGoldKey:g.hasGoldKey,secretsFound:g.secretsFound,weaponLevel:g.weaponLevel,nearDoor:door?.type??0,message:g.messageTimer>0?g.message:'',targetKind:findAimedEnemy(g)});}
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(raf);resizeObserver?.disconnect();window.removeEventListener('resize',resizeRenderTarget);};
  },[fire,begin,interact,language,runToken]);

  const setMove=(key:keyof InputState,value:number)=>{inputRef.current[key]=value as never;};
  const pointerButton=(key:keyof InputState,value:number)=>({onPointerDown:(e:React.PointerEvent)=>{e.preventDefault();(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);if(gameRef.current.status==='intro')begin();setMove(key,value);},onPointerUp:()=>setMove(key,0),onPointerCancel:()=>setMove(key,0),onLostPointerCapture:()=>setMove(key,0)});
  const game=gameRef.current;
  const witchAlive=game.enemies.some(e=>e.miniBoss&&e.alive);
  const objectiveLabel=!hud.hasGoldKey?(witchAlive?text.objectiveWitch:text.objectivePickupKey):game.map[3][22]===3?text.objectiveKey:text.objectiveKeeper;
  const keeperGateOpen=game.map[3][22]===0;
  const activeBossHp=hud.witchHp>0?hud.witchHp:keeperGateOpen?hud.bossHp:0;
  const activeBossName=hud.witchHp>0?text.witchBoss:text.boss;
  const enemyInfo = hud.targetKind ? getEnemyDescription(hud.targetKind, text) : null;
  const textControls=<div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border border-[#89724d]/40 bg-black/55 px-4 py-2 text-[9px] tracking-wide text-amber-100/80 backdrop-blur-sm sm:text-[10px]"><span>WASD / ↑↓ andar</span><span>←→ virar</span><span>ESPAÇO disparar</span><span>E abrir / examinar</span><span>SHIFT correr</span><span>{automapText.keyHint}</span></div>;
  const touchButtonClass='pointer-events-auto touch-manipulation select-none rounded-2xl border border-amber-100/35 bg-gradient-to-br from-[#5f5140]/90 via-[#292724]/95 to-[#171719]/95 text-amber-50 shadow-[0_8px_20px_rgba(0,0,0,.5),inset_0_1px_0_rgba(255,255,255,.18)] backdrop-blur-sm transition active:scale-95 active:brightness-125';
  const fireButtonClass='pointer-events-auto touch-manipulation select-none flex h-[min(5.25rem,18vw)] w-[min(5.25rem,18vw)] items-center justify-center rounded-full border-2 border-rose-200/80 bg-gradient-to-br from-[#ff8261] via-[#a82825] to-[#451416] text-white shadow-[0_0_26px_rgba(220,45,40,.38),inset_0_2px_5px_rgba(255,255,255,.35)] transition active:scale-90 active:brightness-125';

  return (
    <div className="relative isolate h-[100dvh] min-h-[100svh] w-full overflow-hidden bg-[#100d0c] text-zinc-100 select-none">
      <canvas
        ref={canvasRef}
        width={BASE_RENDER_W}
        height={BASE_RENDER_H}
        onPointerDown={e=>{
          if(e.pointerType==='mouse'&&e.button===0){
            if(gameRef.current.status==='intro')begin();else fire();
          }else if(gameRef.current.status==='intro')begin();
        }}
        onContextMenu={e=>{e.preventDefault();fire();}}
        style={{imageRendering:'pixelated',touchAction:'none'}}
        className="absolute inset-0 h-full w-full touch-none [image-rendering:pixelated]"
        aria-label="Crishdoom: O Castelo do Zelador"
      />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-2 pt-[max(.5rem,env(safe-area-inset-top))] sm:px-4">
        <button onClick={onBack} className="pointer-events-auto flex min-h-10 items-center gap-2 rounded-xl border border-white/15 bg-black/60 px-3 text-xs font-semibold text-zinc-100 shadow-lg backdrop-blur-md transition hover:bg-black/80 active:scale-95">
          <ArrowLeft size={16}/><span>Voltar</span>
        </button>
        <div className="min-w-0 rounded-xl border border-amber-100/15 bg-black/55 px-3 py-1.5 text-center font-mono text-[10px] font-bold tracking-[.16em] text-amber-100 shadow-lg backdrop-blur-md sm:text-sm">
          <span className="text-red-400">CRISHDOOM</span><span className="text-white/40"> · </span><span className="truncate">{text.subtitle}</span>
        </div>
        <div className="pointer-events-auto flex gap-1.5">
          <button onClick={toggleMap} disabled={hud.status!=='playing'} aria-pressed={mapOpen} aria-label={mapOpen?automapText.close:automapText.button} title={mapOpen?automapText.close:automapText.button} className={`flex h-10 w-10 items-center justify-center rounded-xl border text-zinc-100 shadow-lg backdrop-blur-md transition hover:bg-black/80 active:scale-95 disabled:opacity-40 ${mapOpen?'border-cyan-200/70 bg-cyan-950/75 text-cyan-100':'border-white/15 bg-black/60'}`}>
            <MapIcon size={17}/>
          </button>
          <button onClick={()=>setPaused(v=>!v)} disabled={hud.status!=='playing'} aria-label={pauseLabel} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/60 text-zinc-100 shadow-lg backdrop-blur-md transition hover:bg-black/80 active:scale-95 disabled:opacity-40">
            <Pause size={17}/>
          </button>
        </div>
      </header>

      {!mapOpen&&<div className="pointer-events-none absolute left-2 right-2 top-[max(3.5rem,calc(env(safe-area-inset-top)+3rem))] z-10 flex flex-col items-start gap-1 sm:left-4 sm:right-auto sm:max-w-[min(34rem,65vw)]">
        <div className="rounded-lg border border-red-200/20 bg-[#110d0c]/75 px-2.5 py-1.5 font-mono text-[9px] font-bold leading-snug text-red-50 shadow-lg backdrop-blur-sm sm:text-[11px]">
          <div><Skull size={12} className="mr-1 inline text-rose-300"/>{hud.score} · {text.secretsFoundLabel} {hud.secretsFound}/3 · {hud.hasGoldKey?text.goldKey:'—'}</div>
          <div className="mt-0.5 flex items-start gap-1 text-amber-100"><Target size={12} className="mt-0.5 shrink-0 text-amber-300"/><span>{objectiveLabel}</span></div>
        </div>
      </div>}

      {!mapOpen&&hud.status==='playing'&&<Crosshair className="pointer-events-none absolute left-1/2 top-[39.5%] z-10 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 text-amber-100/65 drop-shadow" aria-hidden="true"/>}

      {!mapOpen&&enemyInfo&&hud.status==='playing'&&(
        <div className="pointer-events-none absolute right-2 top-[max(6.5rem,calc(env(safe-area-inset-top)+6rem))] z-10 w-[min(15rem,46vw)] rounded-lg border border-cyan-100/30 bg-[#071316]/75 px-2.5 py-2 shadow-lg backdrop-blur-sm sm:right-4 sm:w-64">
          <div className="font-mono text-[9px] font-black tracking-wider text-cyan-100 sm:text-[11px]">{enemyInfo.name}</div>
          <p className="mt-0.5 text-[8px] leading-snug text-slate-100/85 sm:text-[10px]">{enemyInfo.description}</p>
        </div>
      )}

      {!mapOpen&&hud.nearDoor>0&&hud.status==='playing'&&(
        <div className="pointer-events-none absolute bottom-[max(6.5rem,calc(env(safe-area-inset-bottom)+6rem))] left-1/2 z-10 -translate-x-1/2 rounded-lg border border-amber-300/70 bg-black/80 px-3 py-1.5 text-center text-[9px] font-bold text-amber-100 shadow-xl sm:text-xs">
          <DoorOpen size={13} className="mr-1 inline"/>{hud.nearDoor===3&&!hud.hasGoldKey?text.locked:text.interact}
        </div>
      )}

      {!mapOpen&&activeBossHp>0&&(
        <div className="pointer-events-none absolute left-1/4 right-1/4 top-[max(3.5rem,calc(env(safe-area-inset-top)+3.25rem))] z-10 flex flex-col gap-1 rounded-md bg-black/45 px-2 py-1 backdrop-blur-sm">
          <span className="text-center font-mono text-[8px] font-bold text-red-100 drop-shadow sm:text-[10px]">{activeBossName}</span>
          <div className="h-2 overflow-hidden rounded-full border border-red-900 bg-black/80"><div className="h-full bg-gradient-to-r from-red-950 via-red-600 to-amber-300 transition-[width]" style={{width:`${activeBossHp}%`}}/></div>
        </div>
      )}

      {touchVisible&&!mapOpen&&(
        <div className="pointer-events-none absolute inset-x-0 bottom-[max(7.5rem,calc(env(safe-area-inset-bottom)+17vh))] z-30 flex items-end justify-between gap-2 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-10 sm:px-6 sm:pb-5">
          <div className="pointer-events-auto flex flex-col items-center gap-1 rounded-[1.6rem] border border-white/10 bg-black/25 p-1.5 backdrop-blur-[2px]">
            <button {...pointerButton('forward',1)} aria-label={text.forward} className={`${touchButtonClass} flex h-11 w-11 items-center justify-center sm:h-14 sm:w-14`}><ArrowUp size={22}/></button>
            <div className="flex items-center gap-1">
              <button {...pointerButton('turn',-1)} aria-label={text.left} className={`${touchButtonClass} flex h-11 w-11 items-center justify-center sm:h-14 sm:w-14`}><ArrowLeft size={22}/></button>
              <button {...pointerButton('forward',-1)} aria-label={text.back} className={`${touchButtonClass} flex h-11 w-11 items-center justify-center sm:h-14 sm:w-14`}><ArrowDown size={22}/></button>
              <button {...pointerButton('turn',1)} aria-label={text.right} className={`${touchButtonClass} flex h-11 w-11 items-center justify-center sm:h-14 sm:w-14`}><ArrowRight size={22}/></button>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <button {...pointerButton('run',1)} aria-label="Correr" className={`${touchButtonClass} flex h-10 w-10 items-center justify-center rounded-full text-amber-200 sm:h-12 sm:w-12`}><Footprints size={18}/></button>
              <button onClick={()=>{if(gameRef.current.status==='intro')begin();interact();}} aria-label={text.interact} className={`${touchButtonClass} flex h-10 w-10 items-center justify-center rounded-full text-amber-100 sm:h-12 sm:w-12`}><DoorOpen size={18}/></button>
              <button onClick={()=>setPaused(v=>!v)} aria-label={pauseLabel} className={`${touchButtonClass} flex h-10 w-10 items-center justify-center rounded-full text-zinc-100 sm:h-12 sm:w-12`}><Pause size={18}/></button>
            </div>
            <button {...pointerButton('fire',1)} aria-label={text.shoot} className={fireButtonClass}>
              <span className="flex flex-col items-center gap-0.5"><Crosshair size={27}/><span className="text-[8px] font-black tracking-[.15em]">{text.shoot}</span></span>
            </button>
          </div>
        </div>
      )}

      {!touchVisible&&!mapOpen&&<div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3">{textControls}</div>}

      {paused&&(
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-black/75 p-4 backdrop-blur-sm">
          <h2 className="font-mono text-xl font-black text-amber-100">{pauseLabel}</h2>
          <button onClick={()=>setPaused(false)} className="min-h-12 rounded-xl border border-red-200/60 bg-gradient-to-br from-red-700 to-red-950 px-7 font-bold shadow-lg">{resumeLabel}</button>
          <button onClick={reset} className="min-h-11 rounded-xl border border-zinc-400/30 bg-zinc-800/90 px-6 text-sm"><RotateCcw size={14} className="mr-2 inline"/>{text.restart}</button>
          <button onClick={onBack} className="min-h-11 rounded-xl border border-zinc-400/20 bg-zinc-950/90 px-6 text-sm">Voltar</button>
        </div>
      )}
      {(hud.status==='won'||hud.status==='lost')&&(
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-black/70 p-4 backdrop-blur-sm">
          <h2 className="font-mono text-xl font-black text-amber-100">{hud.status==='won'?text.win:text.lose}</h2>
          <button onClick={reset} className="min-h-12 rounded-xl border border-red-200/70 bg-gradient-to-br from-red-700 to-red-950 px-6 font-bold shadow-lg"><RotateCcw size={14} className="mr-2 inline"/>{text.restart}</button>
          <button onClick={onBack} className="min-h-11 rounded-xl border border-zinc-400/20 bg-zinc-950/90 px-6 text-sm">Voltar</button>
        </div>
      )}
    </div>
  );
}

function pickupSprite(kind:PickupKind):HTMLCanvasElement {
  const cached=pickupSpriteCache[kind];if(cached)return cached;
  const c=document.createElement('canvas');c.width=24;c.height=26;const x=c.getContext('2d')!;
  x.fillStyle='rgba(0,0,0,.45)';x.fillRect(3,23,18,2);
  if(kind==='health'){
    x.fillStyle='#541b20';x.fillRect(4,6,16,15);x.fillStyle='#c83337';x.fillRect(5,5,14,15);x.fillStyle='#e6dfbf';x.fillRect(10,7,4,11);x.fillRect(7,10,10,4);
  }else if(kind==='ammo'){
    x.fillStyle='#5b3b16';x.fillRect(4,8,16,13);x.fillStyle='#d4aa45';x.fillRect(5,7,14,13);x.fillStyle='#f6dc82';x.fillRect(7,5,3,7);x.fillRect(14,5,3,7);x.fillStyle='#6c491d';x.fillRect(7,14,10,2);
  }else if(kind==='armor'){
    x.fillStyle='#1c3d50';x.beginPath();x.moveTo(12,3);x.lineTo(20,7);x.lineTo(18,18);x.lineTo(12,22);x.lineTo(6,18);x.lineTo(4,7);x.closePath();x.fill();x.fillStyle='#66a6be';x.beginPath();x.moveTo(12,5);x.lineTo(18,8);x.lineTo(16,16);x.lineTo(12,19);x.lineTo(8,16);x.lineTo(6,8);x.closePath();x.fill();x.fillStyle='#d3e7d2';x.fillRect(11,7,2,10);
  }else if(kind==='shotgun'||kind==='superShotgun'){
    x.fillStyle='#4b3320';x.fillRect(4,14,8,7);x.fillStyle='#92704b';x.fillRect(6,12,13,5);x.fillStyle='#272b2e';x.fillRect(11,8,11,5);x.fillStyle='#aeb4ae';x.fillRect(13,7,8,2);x.fillStyle='#101417';x.fillRect(15,8,2,5);if(kind==='superShotgun'){x.fillStyle='#c3c1aa';x.fillRect(13,5,9,2);x.fillStyle='#111518';x.fillRect(18,8,2,5);}
  }else if(kind==='chaingun'){
    x.fillStyle='#282a2a';x.fillRect(3,11,18,8);x.fillStyle='#8d8c79';x.fillRect(7,8,13,6);x.fillStyle='#161819';x.fillRect(17,6,7,3);x.fillRect(20,7,3,11);x.fillStyle='#bbad81';x.fillRect(5,18,7,4);x.fillStyle='#d8c998';x.fillRect(9,9,7,2);
  }else if(kind==='goldKey'){
    x.shadowColor='#ffd74c';x.shadowBlur=5;x.strokeStyle='#ffdc51';x.lineWidth=3;x.beginPath();x.arc(8,9,5,0,Math.PI*2);x.stroke();x.fillStyle='#ffdf62';x.fillRect(11,8,10,4);x.fillRect(17,11,3,4);x.fillRect(14,11,2,3);x.shadowBlur=0;x.fillStyle='#fff1ab';x.fillRect(6,6,2,2);
  }
  pickupSpriteCache[kind]=c;return c;
}

function drawShotgun(c:CanvasRenderingContext2D,g:GameState,renderW:number,renderH:number){
  c.save();c.scale(renderW/BASE_RENDER_W,renderH/BASE_RENDER_H);c.scale(RENDER_SCALE,RENDER_SCALE);
  const bob=Math.sin(g.bob)*2,x=150,y=116+bob;
  if(g.flash>0){c.fillStyle='#fff3b0';c.fillRect(x+4,y-19,20,14);c.fillStyle='#ff8b32';c.fillRect(x+8,y-26,12,12);c.fillStyle='#fff9d4';c.fillRect(x+11,y-28,6,8);}
  if(g.weaponLevel===0){
    c.fillStyle='#17191a';c.fillRect(x+7,y+8,17,27);c.fillStyle='#413b32';c.fillRect(x+9,y-3,14,21);c.fillStyle='#25282b';c.fillRect(x+11,y-13,12,15);c.fillStyle='#a39b83';c.fillRect(x+13,y-16,8,4);c.fillStyle='#17181a';c.fillRect(x+15,y-13,3,13);c.fillStyle='#6c5136';c.fillRect(x+4,y+23,8,13);
  }else if(g.weaponLevel===3){
    c.fillStyle='#151819';c.fillRect(x+3,y+9,25,27);c.fillStyle='#4d514b';c.fillRect(x+6,y-1,21,23);c.fillStyle='#252a2d';c.fillRect(x+12,y-16,19,10);c.fillStyle='#a6a38c';c.fillRect(x+19,y-14,14,4);c.fillStyle='#171a1c';c.fillRect(x+27,y-13,7,3);c.fillStyle='#706148';c.fillRect(x+4,y+24,12,13);c.fillStyle='#bfaa74';c.fillRect(x+8,y+3,15,3);c.fillRect(x+20,y-5,5,10);
  }else{
    c.fillStyle='#18191a';c.fillRect(x+4,y+4,22,31);c.fillStyle='#57534a';c.fillRect(x+7,y-4,16,22);c.fillStyle='#242528';c.fillRect(x+9,y-16,12,19);c.fillStyle='#9c9278';c.fillRect(x+11,y-19,8,5);c.fillStyle='#111214';c.fillRect(x+12,y-16,3,14);c.fillRect(x+17,y-16,3,14);c.fillStyle='#78634b';c.fillRect(x+5,y+21,7,15);c.fillStyle='#a38a65';c.fillRect(x+6,y+20,5,2);c.fillStyle='#343437';c.fillRect(x+19,y+20,5,14);c.fillStyle='#bba477';c.fillRect(x+8,y+5,13,3);
    if(g.weaponLevel===2){c.fillStyle='#c0b59b';c.fillRect(x+9,y-23,14,4);c.fillStyle='#101214';c.fillRect(x+11,y-22,4,17);c.fillRect(x+18,y-22,4,17);c.fillStyle='#825f3c';c.fillRect(x+4,y+14,6,12);}
  }
  c.restore();
}

function drawHud(c:CanvasRenderingContext2D,g:GameState,t:ReturnType<typeof textFor>,renderW:number,renderH:number){
  c.save();
  c.scale(renderW/BASE_RENDER_W,renderH/BASE_RENDER_H);
  c.scale(RENDER_SCALE, RENDER_SCALE);
  const logicalW = LOGICAL_W;
  const logicalH = LOGICAL_H;
  const logicalHudY = 158;
  c.fillStyle='#575957';c.fillRect(0,logicalHudY,logicalW,logicalH-logicalHudY);c.fillStyle='#a8aaa3';c.fillRect(0,logicalHudY,logicalW,2);c.fillStyle='#373b3c';c.fillRect(0,logicalHudY+3,logicalW,1);
  for(let x=2;x<logicalW;x+=12){c.fillStyle=x%24?'#6d706e':'#8b8d87';c.fillRect(x,logicalHudY+5,7,2);}
  c.fillStyle='#17191b';c.fillRect(0,logicalHudY+9,logicalW,logicalH-logicalHudY-9);c.fillStyle='#82847e';c.fillRect(1,logicalHudY+10,logicalW-2,1);
  const red='#d52e2c';c.font='bold 13px monospace';c.textAlign='center';c.fillStyle=red;c.fillText(String(g.ammo).padStart(3,'0'),32,logicalHudY+25);c.font='bold 6px monospace';c.fillStyle='#e3ddd2';c.fillText(t.ammo.toUpperCase(),32,logicalHudY+34);
  c.font='bold 13px monospace';c.fillStyle=red;c.fillText(`${Math.ceil(g.health)}%`,88,logicalHudY+25);c.font='bold 6px monospace';c.fillStyle='#e3ddd2';c.fillText(t.health.toUpperCase(),88,logicalHudY+34);
  // Tiny pixel portrait and armor plate inspired by the handheld game's metal status bar.
  c.fillStyle='#2c2b28';c.fillRect(133,logicalHudY+10,42,36);c.fillStyle='#9a8766';c.fillRect(138,logicalHudY+13,32,30);c.fillStyle='#d7c39b';c.fillRect(142,logicalHudY+15,24,25);c.fillStyle='#786349';c.fillRect(143,logicalHudY+14,22,4);c.fillStyle='#24211d';c.fillRect(145,logicalHudY+23,5,3);c.fillRect(158,logicalHudY+23,5,3);c.fillStyle='#e3c89a';c.fillRect(146,logicalHudY+23,2,2);c.fillRect(159,logicalHudY+23,2,2);c.fillStyle='#6e2823';c.fillRect(150,logicalHudY+32,9,3);c.fillStyle='#c8b791';c.fillRect(153,logicalHudY+27,3,5);
  c.font='bold 13px monospace';c.fillStyle='#ddd3ae';c.fillText(`${Math.ceil(g.armor)}%`,208,logicalHudY+25);c.font='bold 6px monospace';c.fillStyle='#ddd3ae';c.fillText(t.armor.toUpperCase(),208,logicalHudY+34);
  c.fillStyle='#aeb2ae';c.fillRect(239,logicalHudY+11,2,33);c.font='bold 5px monospace';c.textAlign='left';c.fillStyle='#dfd8b7';c.fillText(g.weaponLevel===3?t.weaponChaingun:g.weaponLevel===2?t.weaponSuperShotgun:g.weaponLevel===1?t.weaponShotgun:t.weaponPistol,246,logicalHudY+17);c.fillText(g.hasGoldKey?'GOLD KEY: YES':'GOLD KEY: NO',246,logicalHudY+25);c.fillText('SECRETS',246,logicalHudY+33);c.fillText('AMMO',246,logicalHudY+41);c.fillStyle='#f0d27c';c.fillText(`${String(g.ammo).padStart(3,'0')}`,294,logicalHudY+17);c.fillText(`${g.secretsFound}/3`,294,logicalHudY+33);c.fillText(`${String(g.ammo).padStart(3,'0')}`,294,logicalHudY+41);
  c.textAlign='left';
  c.restore();
}

function drawAutomap(c:CanvasRenderingContext2D,g:GameState,renderW:number,viewH:number,text:AutomapCopy){
  c.save();
  c.fillStyle='rgba(1,3,5,.78)';
  c.fillRect(0,0,renderW,viewH);
  const cellSize=Math.max(2,Math.floor(Math.min((renderW-44)/MAP_W,(viewH-44)/MAP_H)));
  const mapW=MAP_W*cellSize,mapH=MAP_H*cellSize,panelW=mapW+20,panelH=mapH+43;
  const panelX=Math.floor((renderW-panelW)/2),panelY=Math.max(2,Math.floor((viewH-panelH)/2));
  const mapX=panelX+10,mapY=panelY+18;
  c.fillStyle='rgba(8,11,13,.97)';c.fillRect(panelX,panelY,panelW,panelH);
  c.strokeStyle='rgba(218,190,132,.8)';c.lineWidth=1;c.strokeRect(panelX+.5,panelY+.5,panelW-1,panelH-1);
  c.textAlign='center';c.textBaseline='middle';c.font=`bold ${Math.max(6,Math.floor(cellSize*.9))}px monospace`;c.fillStyle='#f1d99f';c.fillText(text.title,renderW/2,panelY+9);

  for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++){
    if(!g.explored[y]?.[x])continue;
    const px=mapX+x*cellSize,py=mapY+y*cellSize,tile=g.map[y]?.[x]??1;
    if(tile===0){
      const keep=x>=24&&x<=28&&y<=6,crypt=y>=15,gallery=x>=8&&x<=12&&y<=5;
      c.fillStyle=keep?'#51462f':crypt?'#38443c':gallery?'#4a4336':'#303a40';
      c.fillRect(px,py,cellSize,cellSize);
      c.strokeStyle='rgba(190,196,177,.17)';c.lineWidth=.5;c.strokeRect(px+.25,py+.25,cellSize-.5,cellSize-.5);
    }else if(tile===3){
      c.fillStyle='#d5a73e';c.fillRect(px,py,cellSize,cellSize);
      c.fillStyle='#fff0a4';c.fillRect(px+cellSize*.28,py+cellSize*.15,Math.max(1,cellSize*.44),cellSize*.7);
    }else if(tile===2){
      c.fillStyle='#b3a38a';c.fillRect(px,py,cellSize,cellSize);
      c.fillStyle='#51493d';c.fillRect(px+cellSize*.2,py+cellSize*.2,cellSize*.6,cellSize*.6);
    }else{
      // Secret doors intentionally share the solid-wall color until opened, as on Doom's automap.
      c.fillStyle='#a84d42';c.fillRect(px,py,cellSize,cellSize);
      c.fillStyle='rgba(42,20,21,.55)';c.fillRect(px+cellSize*.18,py+cellSize*.18,cellSize*.64,cellSize*.64);
    }
  }

  const playerX=mapX+(g.x/TILE)*cellSize,playerY=mapY+(g.y/TILE)*cellSize;
  c.save();c.translate(playerX,playerY);c.rotate(g.angle+Math.PI/2);
  c.beginPath();c.moveTo(0,-cellSize*.62);c.lineTo(cellSize*.48,cellSize*.48);c.lineTo(0,cellSize*.25);c.lineTo(-cellSize*.48,cellSize*.48);c.closePath();
  c.fillStyle='#76e6f0';c.fill();c.strokeStyle='#e5ffff';c.lineWidth=1;c.stroke();c.restore();

  const legendY=mapY+mapH+10,swatch=Math.max(3,Math.floor(cellSize*.55)),fontSize=Math.max(4,Math.floor(cellSize*.68));
  c.textAlign='left';c.font=`bold ${fontSize}px monospace`;c.textBaseline='middle';
  c.fillStyle='#a84d42';c.fillRect(panelX+8,legendY-swatch/2,swatch,swatch);c.fillStyle='#d9d1c2';c.fillText(text.wall,panelX+12+swatch,legendY);
  const doorX=panelX+panelW*.42;c.fillStyle='#d5a73e';c.fillRect(doorX,legendY-swatch/2,swatch,swatch);c.fillStyle='#f4dfaa';c.fillText(text.goldDoor,doorX+4+swatch,legendY);
  const playerLegendX=panelX+panelW*.77;c.fillStyle='#76e6f0';c.beginPath();c.arc(playerLegendX,legendY,swatch*.55,0,Math.PI*2);c.fill();c.fillStyle='#dffcff';c.fillText(text.you,playerLegendX+4+swatch,legendY);
  c.textAlign='center';c.font=`${Math.max(4,Math.floor(cellSize*.58))}px monospace`;c.fillStyle='rgba(218,228,224,.7)';c.fillText(text.hint,renderW/2,panelY+panelH-5);
  c.restore();
}
