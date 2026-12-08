import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, RotateCcw, Skull, Target } from 'lucide-react';
import { ControlMode } from '../../types/game';
import { GamepadButtonTracker, getActiveGamepad } from '../../utils/gamepad';
import { soundEngine } from '../../audio/soundEngine';

const RENDER_SCALE = 1.25;
const LOGICAL_W = 320;
const LOGICAL_H = 200;
const W = LOGICAL_W * RENDER_SCALE;
const H = LOGICAL_H * RENDER_SCALE;
const VIEW_H = 158 * RENDER_SCALE;
const HUD_Y = VIEW_H;
const TILE = 64;
const FOV = Math.PI / 3;
const MAP_W = 30;
const MAP_H = 19;

type EnemyKind = 'imp' | 'witch' | 'demon' | 'keeper';
type GameStatus = 'intro' | 'playing' | 'won' | 'lost';
type PickupKind = 'health' | 'ammo' | 'armor' | 'shotgun' | 'superShotgun' | 'goldKey';
interface Enemy { x: number; y: number; kind: EnemyKind; hp: number; maxHp: number; attack: number; alive: boolean; miniBoss?: boolean; }
interface Pickup { x: number; y: number; kind: PickupKind; alive: boolean; }
const pickupSpriteCache: Partial<Record<PickupKind, HTMLCanvasElement>> = {};
interface Shot { x: number; y: number; dx: number; dy: number; speed: number; damage: number; friendly: boolean; life: number; }
interface InputState { forward: number; strafe: number; turn: number; fire: boolean; run: boolean; interact: boolean; }
interface GameState {
  x: number; y: number; angle: number; health: number; armor: number; ammo: number; weaponLevel: number; hasGoldKey: boolean;
  secretsFound: number; message: string; messageTimer: number; status: GameStatus;
  frame: number; fireCooldown: number; hurtCooldown: number; score: number; shots: Shot[]; enemies: Enemy[]; pickups: Pickup[];
  flash: number; bob: number; map: number[][];
}
interface Props { language: string; controlMode?: ControlMode; pauseLabel: string; resumeLabel: string; onBack: () => void; onRecordScore: (score: number) => void; }

const textFor = (language: string) => {
  const pt={subtitle:'O CASTELO DO ZELADOR',start:'ENTER / A PARA ENTRAR NA FORTALEZA',controls:'WASD / SETAS MOVEM · RATO / A DISPARA · E ABRE / EXAMINA · GAMEPAD',health:'VIDA',armor:'ARMADURA',ammo:'MUNIÇÃO',score:'BAIXAS',objective:'ENCONTRA A BRUXA · APANHA A CHAVE DE OURO · ABRE O CASTELO',objectiveWitch:'DERROTA A BRUXA PARA OBTER A CHAVE DE OURO',objectiveKey:'CHAVE DE OURO OBTIDA · ABRE A PORTA DO CASTELO',objectivePickupKey:'A BRUXA CAIU · APANHA A CHAVE DE OURO',objectiveKeeper:'A PORTA ESTÁ ABERTA · ENCONTRA O FANTASMA DO ZELADOR',boss:'FANTASMA DO ZELADOR',witchBoss:'BRUXA · MINI-CHEFE',win:'O ZELADOR FOI DERROTADO',lose:'MORRESTE',restart:'JOGAR DE NOVO',shoot:'DISPARAR',forward:'AVANÇAR',back:'RECUAR',left:'ESQ.',right:'DIR.',pause:'EM PAUSA',interact:'E · ABRIR / EXAMINAR',goldKey:'CHAVE DE OURO',secretsFoundLabel:'SEGREDOS',locked:'A PORTA PRECISA DA CHAVE DE OURO',unlocked:'A CHAVE DE OURO ABREU O CASTELO',keyDropped:'A BRUXA LARGOU A CHAVE · APANHA-A',secretFound:'ÁREA SECRETA ENCONTRADA',pickupHealth:'VIDA +25',pickupAmmo:'MUNIÇÃO +12',pickupArmor:'ARMADURA +25',pickupShotgun:'CAÇADEIRA OBTIDA',pickupSuperShotgun:'SUPER CAÇADEIRA OBTIDA',pickupGoldKey:'CHAVE DE OURO OBTIDA',weaponPistol:'PISTOLA',weaponShotgun:'CAÇADEIRA',weaponSuperShotgun:'SUPER CAÇADEIRA'};
  const copy:Record<string,typeof pt>={
    'pt-PT':pt,'pt-BR':{...pt,subtitle:'O CASTELO DO ZELADOR',start:'ENTER / A PARA ENTRAR NA FORTALEZA',controls:'WASD / SETAS MOVEM · RATO / A DISPARA · E ABRE / EXAMINA · GAMEPAD',health:'VIDA',ammo:'MUNIÇÃO',score:'ABATES',objective:'ENCONTRE A BRUXA · PEGUE A CHAVE DE OURO · ABRA O CASTELO',objectiveWitch:'DERROTE A BRUXA PARA OBTER A CHAVE DE OURO',objectivePickupKey:'A BRUXA CAIU · PEGUE A CHAVE DE OURO',objectiveKeeper:'A PORTA ESTÁ ABERTA · ENCONTRE O FANTASMA DO ZELADOR',interact:'E · ABRIR / EXAMINAR',goldKey:'CHAVE DE OURO',secretsFoundLabel:'SEGREDOS',locked:'A PORTA PRECISA DA CHAVE DE OURO',unlocked:'A CHAVE DE OURO ABRIU O CASTELO',keyDropped:'A BRUXA LARGOU A CHAVE · APANHA-A',secretFound:'ÁREA SECRETA ENCONTRADA',boss:'ESPÍRITO DO ZELADOR',win:'O ZELADOR FOI DERROTADO',lose:'VOCÊ MORREU',restart:'JOGAR NOVAMENTE',shoot:'ATIRAR',forward:'AVANÇAR',back:'RECUAR',left:'ESQ.',right:'DIR.',pause:'PAUSADO'},
    es:{...pt,subtitle:'CASTILLO DEL CONSERJE',start:'PULSA INTRO / A PARA ENTRAR',controls:'WASD / FLECHAS MOVER · RATÓN / A DISPARAR · E ABRIR · GAMEPAD',health:'VIDA',armor:'ARMADURA',ammo:'MUNICIÓN',score:'BAJAS',objective:'ENCUENTRA A LA BRUJA · CONSIGUE LA LLAVE DORADA',objectiveWitch:'DERROTA A LA BRUJA PARA OBTENER LA LLAVE DORADA',objectivePickupKey:'LA BRUJA CAYÓ · RECOGE LA LLAVE DORADA',objectiveKeeper:'PUERTA ABIERTA · ENCUENTRA AL FANTASMA DEL CONSERJE',interact:'E · ABRIR / EXAMINAR',goldKey:'LLAVE DORADA',secretsFoundLabel:'SECRETOS',locked:'LA PUERTA NECESITA LA LLAVE DORADA',unlocked:'LA LLAVE DORADA ABRIÓ EL CASTILLO',keyDropped:'LA BRUJA SOLTÓ LA LLAVE · RECOGÉLA',secretFound:'ZONA SECRETA ENCONTRADA',pickupShotgun:'ESCOPETA RECOGIDA',pickupSuperShotgun:'SUPER ESCOPETA RECOGIDA',pickupGoldKey:'LLAVE DORADA RECOGIDA',weaponPistol:'PISTOLA',weaponShotgun:'ESCOPETA',weaponSuperShotgun:'SUPER ESCOPETA',boss:'ESPÍRITU DEL CONSERJE',win:'EL CONSERJE HA CAÍDO',lose:'HAS MUERTO',restart:'JUGAR DE NUEVO',shoot:'DISPARAR',forward:'AVANZAR',back:'ATRÁS',left:'IZQ.',right:'DER.',pause:'EN PAUSA'},
    fr:{...pt,subtitle:'LE CHÂTEAU DU GARDIEN',start:'ENTRÉE / A POUR ENTRER',controls:'WASD / FLÈCHES BOUGER · SOURIS / A TIRER · E OUVRIR · MANETTE',health:'VIE',armor:'ARMURE',ammo:'MUNITIONS',score:'ÉLIMINATIONS',objective:'TROUVE LA SORCIÈRE · PRENDS LA CLÉ D’OR',objectiveWitch:'VAINCS LA SORCIÈRE POUR OBTENIR LA CLÉ D’OR',objectivePickupKey:'LA SORCIÈRE EST VAINCUE · PRENDS LA CLÉ',objectiveKeeper:'PORTE OUVERTE · TROUVE LE FANTÔME DU GARDIEN',interact:'E · OUVRIR / EXAMINER',goldKey:'CLÉ D’OR',secretsFoundLabel:'SECRETS',locked:'IL FAUT LA CLÉ D’OR POUR OUVRIR',unlocked:'LA CLÉ D’OR A OUVERT LE CHÂTEAU',secretFound:'ZONE SECRÈTE TROUVÉE',boss:'ESPRIT DU GARDIEN',win:'LE GARDIEN EST VAINCU',lose:'VOUS ÊTES MORT',restart:'REJOUER',shoot:'TIRER',forward:'AVANCER',back:'RECULER',left:'GAUCHE',right:'DROITE',pause:'EN PAUSE'},
    en:{...pt,subtitle:'THE KEEPER’S CASTLE',start:'PRESS ENTER / A TO ENTER THE FORTRESS',controls:'WASD / ARROWS MOVE · MOUSE / A FIRE · E OPEN / SEARCH · GAMEPAD',health:'HEALTH',armor:'ARMOR',ammo:'AMMO',score:'KILLS',objective:'FIND THE WITCH · TAKE THE GOLD KEY · OPEN THE KEEP',objectiveWitch:'DEFEAT THE WITCH TO CLAIM THE GOLD KEY',objectivePickupKey:'THE WITCH IS DOWN · COLLECT THE GOLD KEY',objectiveKeeper:'GATE OPEN · FIND THE KEEPER’S GHOST',interact:'E · OPEN / SEARCH',goldKey:'GOLD KEY',secretsFoundLabel:'SECRETS',locked:'THE GOLD KEY IS NEEDED FOR THIS DOOR',unlocked:'THE GOLD KEY OPENS THE KEEP',keyDropped:'THE WITCH DROPPED THE KEY · PICK IT UP',secretFound:'SECRET AREA FOUND',witchBoss:'WITCH · MINI-BOSS',pickupShotgun:'SHOTGUN PICKED UP',pickupSuperShotgun:'SUPER SHOTGUN PICKED UP',pickupGoldKey:'GOLD KEY PICKED UP',weaponPistol:'PISTOL',weaponShotgun:'SHOTGUN',weaponSuperShotgun:'SUPER SHOTGUN',boss:'THE KEEPER’S SPIRIT',win:'THE KEEPER HAS FALLEN',lose:'YOU DIED',restart:'PLAY AGAIN',shoot:'FIRE',forward:'MOVE',back:'BACK',left:'TURN LEFT',right:'TURN RIGHT',pause:'PAUSED',pickupHealth:'HEALTH +25',pickupAmmo:'AMMO +12',pickupArmor:'ARMOR +25'},
    it:{...pt,subtitle:'IL CASTELLO DEL CUSTODE',start:'PREMI INVIO / A PER ENTRARE',controls:'WASD / FRECCE MUOVI · MOUSE / A SPARA · E APRI · GAMEPAD',health:'SALUTE',armor:'ARMATURA',ammo:'MUNIZIONI',score:'UCCISIONI',objective:'TROVA LA STREGA · PRENDI LA CHIAVE D’ORO',objectiveWitch:'SCONFIGGI LA STREGA PER OTTENERE LA CHIAVE D’ORO',objectivePickupKey:'LA STREGA È CADUTA · PRENDI LA CHIAVE',objectiveKeeper:'PORTA APERTA · TROVA IL FANTASMA DEL CUSTODE',interact:'E · APRI / ESAMINA',goldKey:'CHIAVE D’ORO',secretsFoundLabel:'SEGRETI',locked:'SERVE LA CHIAVE D’ORO PER APRIRE',unlocked:'LA CHIAVE D’ORO HA APERTO IL CASTELLO',secretFound:'AREA SEGRETA TROVATA',boss:'SPIRITO DEL CUSTODE',win:'IL CUSTODE È CADUTO',lose:'SEI MORTO',restart:'RIGIOCA',shoot:'SPARA',forward:'AVANTI',back:'INDIETRO',left:'SIN.',right:'DES.',pause:'IN PAUSA'},
    'zh-CN':{...pt,subtitle:'看守者的城堡',start:'按回车 / A 进入堡垒',controls:'WASD / 方向键移动 · 鼠标 / A 射击 · E 开门 · 手柄',health:'生命',armor:'护甲',ammo:'弹药',score:'击杀',objective:'找到女巫 · 取得金钥匙 · 打开城堡',objectiveWitch:'击败女巫以取得金钥匙',objectivePickupKey:'女巫已被击败 · 拾取金钥匙',objectiveKeeper:'大门已开 · 寻找看守者幽灵',interact:'E · 开门 / 搜查',goldKey:'金钥匙',secretsFoundLabel:'秘密区域',locked:'这扇门需要金钥匙',unlocked:'金钥匙打开了城堡',secretFound:'发现秘密区域',witchBoss:'女巫 · 小头目',boss:'看守者之魂',win:'看守者已被击败',lose:'你阵亡了',restart:'重新开始',shoot:'开火',forward:'前进',back:'后退',left:'左转',right:'右转',pause:'已暂停'}
  };
  return copy[language]??pt;
};

function makeMap(): number[][] {
  const map = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(1));
  const room = (x1: number, y1: number, x2: number, y2: number) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) map[y][x] = 0;
  };
  // Interconnected Doom-like route: entrance -> hub -> witch's crypt -> keep.
  // The hub loops back through a gallery; two visually marked secret walls hide loot.
  room(1, 1, 5, 5); room(8, 1, 12, 5); room(8, 8, 13, 12);
  room(16, 8, 21, 12); room(16, 1, 21, 5); room(24, 1, 28, 6);
  room(8, 15, 13, 17); room(16, 15, 21, 17);
  room(1, 7, 4, 10); // sealed first secret cache
  room(4, 15, 6, 17); // sealed crypt cache
  const hall = (x1: number, y1: number, x2: number, y2: number) => room(x1, y1, x2, y2);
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

function makeEnemies(): Enemy[] {
  const spawn = (x: number, y: number, kind: EnemyKind, hp: number, miniBoss = false): Enemy => ({
    x: (x + .5) * TILE, y: (y + .5) * TILE, kind, hp, maxHp: hp, attack: Math.random() * 80, alive: true, miniBoss,
  });
  return [
    spawn(4, 2, 'imp', 3), spawn(10, 2, 'imp', 3), spawn(11, 9, 'imp', 3),
    spawn(9, 10, 'witch', 15, true), // the gold key drops only from this crypt mini-boss
    spawn(18, 11, 'demon', 6), spawn(19, 2, 'imp', 4), spawn(17, 16, 'witch', 5),
    spawn(26, 3, 'keeper', 28), spawn(27, 5, 'demon', 7),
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

function makeInitialState(): GameState {
  return {
    x:2.5*TILE,y:3.5*TILE,angle:0,health:100,armor:0,ammo:48,weaponLevel:0,hasGoldKey:false,secretsFound:0,
    message:'',messageTimer:0,status:'intro',frame:0,fireCooldown:0,hurtCooldown:0,score:0,shots:[],enemies:makeEnemies(),pickups:[
      {x:2.4*TILE,y:8.3*TILE,kind:'shotgun',alive:true},
      {x:2.8*TILE,y:9.2*TILE,kind:'ammo',alive:true},
      {x:5.4*TILE,y:16.3*TILE,kind:'superShotgun',alive:true},
      {x:11.3*TILE,y:16.5*TILE,kind:'ammo',alive:true},
      {x:19.5*TILE,y:16*TILE,kind:'armor',alive:true},
      {x:18.5*TILE,y:10.5*TILE,kind:'health',alive:true},
      {x:25.5*TILE,y:5.5*TILE,kind:'health',alive:true},
      {x:5.5*TILE,y:15.4*TILE,kind:'ammo',alive:true},
    ],flash:0,bob:0,map:makeMap(),
  };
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
  const goldDoor=document.createElement('canvas');goldDoor.width=64;goldDoor.height=64;
  const gd=goldDoor.getContext('2d')!;gd.fillStyle='#17120c';gd.fillRect(0,0,64,64);gd.fillStyle='#71521b';gd.fillRect(4,2,56,60);gd.fillStyle='#c79a35';gd.fillRect(8,5,48,56);gd.fillStyle='#392812';gd.fillRect(12,9,40,52);gd.strokeStyle='#edc75a';gd.lineWidth=3;gd.strokeRect(14,11,36,48);gd.fillStyle='#f6df89';gd.beginPath();gd.arc(32,34,9,0,Math.PI*2);gd.fill();gd.fillStyle='#482d0b';gd.fillRect(29,33,6,17);gd.fillStyle='#f8e5aa';gd.fillRect(30,45,4,7);
  const secretDoor=document.createElement('canvas');secretDoor.width=64;secretDoor.height=64;
  const sd=secretDoor.getContext('2d')!;sd.fillStyle='#17201a';sd.fillRect(0,0,64,64);for(let y=0;y<64;y+=16){const offset=(y/16%2)*13;for(let x=-13;x<64;x+=26){sd.fillStyle='#3a4936';sd.fillRect(x+offset,y+2,23,12);sd.fillStyle='#202c22';sd.fillRect(x+offset+1,y+3,21,10);}}sd.strokeStyle='rgba(177,172,107,.75)';sd.lineWidth=2;sd.beginPath();sd.moveTo(19,3);sd.lineTo(42,3);sd.lineTo(42,61);sd.lineTo(19,61);sd.stroke();sd.fillStyle='#bec17a';sd.fillRect(38,31,3,4);
  textures.push(goldDoor,secretDoor);
  return textures;
}

function makeEnemySprites(): Record<EnemyKind, HTMLCanvasElement> {
  const sprite=(kind:EnemyKind)=>{
    const canvas=document.createElement('canvas');canvas.width=32;canvas.height=40;const c=canvas.getContext('2d')!;
    const body=kind==='imp'?'#8d4c35':kind==='witch'?'#644478':kind==='demon'?'#a93b27':'#c0bca5';
    const shadow='#21171a', glow=kind==='keeper'?'#91dada':'#ffb84a';
    c.fillStyle='rgba(0,0,0,.35)';c.fillRect(7,36,19,3);
    if(kind==='imp'||kind==='demon'){c.fillStyle='#6e2d24';c.fillRect(3,7,7,11);c.fillRect(22,7,7,11);c.fillStyle='#d7a27c';c.fillRect(5,4,5,8);c.fillRect(22,4,5,8);}
    if(kind==='witch'){c.fillStyle='#23182e';c.fillRect(11,3,10,7);c.beginPath();c.moveTo(7,9);c.lineTo(16,0);c.lineTo(25,9);c.fill();c.fillStyle='#c8a769';c.fillRect(14,2,4,2);}
    if(kind==='keeper'){c.fillStyle='#e2dacc';c.fillRect(6,7,20,28);c.fillStyle='#acaeaa';c.fillRect(3,13,26,18);c.fillStyle='#e8f2d5';c.fillRect(10,12,4,3);c.fillRect(21,12,4,3);}
    c.fillStyle=body;c.fillRect(8,13,16,18);c.fillRect(10,9,12,8);c.fillStyle='#5b2424';c.fillRect(10,28,5,9);c.fillRect(19,28,5,9);c.fillStyle=shadow;c.fillRect(9,34,7,3);c.fillRect(18,34,7,3);
    c.fillStyle=glow;c.fillRect(11,12,4,3);c.fillRect(19,12,4,3);c.fillStyle='#1a1214';c.fillRect(12,13,2,2);c.fillRect(20,13,2,2);
    if(kind==='demon'||kind==='keeper'){c.fillStyle=kind==='keeper'?'#d6d3c7':'#b98c55';c.fillRect(12,23,8,2);c.fillRect(14,26,4,2);}
    c.fillStyle='#d5c29d';c.fillRect(4,17,4,4);c.fillRect(24,17,4,4);
    if(kind==='witch'){c.fillStyle='#24172e';c.fillRect(9,20,14,13);c.fillStyle='#8d68a3';c.fillRect(13,20,6,13);c.fillStyle='#c9a75e';c.fillRect(25,13,2,22);c.fillStyle='#f3d16b';c.beginPath();c.arc(26,11,3,0,Math.PI*2);c.fill();c.fillStyle='#d5b8e3';c.fillRect(10,31,3,3);c.fillRect(19,30,4,4);}
    if(kind==='demon'){c.fillStyle='#481a18';c.beginPath();c.moveTo(8,11);c.lineTo(2,0);c.lineTo(13,8);c.moveTo(23,11);c.lineTo(30,0);c.lineTo(20,8);c.fill();c.fillStyle='#e45b3d';c.fillRect(11,11,3,2);c.fillRect(20,11,3,2);}
    if(kind==='keeper'){c.fillStyle='rgba(130,228,236,.38)';c.fillRect(4,30,5,10);c.fillRect(24,28,5,12);c.fillStyle='#efffe9';c.fillRect(10,5,4,4);c.fillRect(20,5,4,4);c.fillStyle='#7bd7e3';c.fillRect(5,20,3,8);c.fillRect(24,19,3,9);}
    return canvas;
  };
  return {imp:sprite('imp'),witch:sprite('witch'),demon:sprite('demon'),keeper:sprite('keeper')};
}

export function CrishdoomGame({ language, controlMode, pauseLabel, resumeLabel, onBack, onRecordScore }: Props) {
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const gameRef=useRef<GameState>(makeInitialState());
  const inputRef=useRef<InputState>({forward:0,strafe:0,turn:0,fire:false,run:false,interact:false});
  const keysRef=useRef(new Set<string>());
  const [paused,setPaused]=useState(false);
  const pausedRef=useRef(false);pausedRef.current=paused;
  const [hud,setHud]=useState({health:100,armor:0,ammo:48,score:0,status:'intro' as GameStatus,bossHp:0,witchHp:0,hasGoldKey:false,secretsFound:0,weaponLevel:0,nearDoor:0,message:''});
  const [touchVisible,setTouchVisible]=useState(controlMode==='touch');
  const text=textFor(language);
  const onRecordRef=useRef(onRecordScore);onRecordRef.current=onRecordScore;
  const onBackRef=useRef(onBack);onBackRef.current=onBack;
  const [runToken,setRunToken]=useState(0);

  const reset=useCallback(()=>{gameRef.current=makeInitialState();inputRef.current={forward:0,strafe:0,turn:0,fire:false,run:false,interact:false};keysRef.current.clear();setHud({health:100,armor:0,ammo:48,score:0,status:'intro',bossHp:0,witchHp:0,hasGoldKey:false,secretsFound:0,weaponLevel:0,nearDoor:0,message:''});setPaused(false);setRunToken(v=>v+1);},[]);
  const fire=useCallback(()=>{
    const g=gameRef.current;
    if(g.status==='intro'){g.status='playing';setHud(v=>({...v,status:'playing'}));return;}
    if(g.status!=='playing'||pausedRef.current||g.fireCooldown>0)return;
    const ammoCost=g.weaponLevel===2?2:1;
    if(g.ammo<ammoCost){soundEngine.playCrishDryFire();return;}
    g.ammo-=ammoCost;g.fireCooldown=g.weaponLevel===0?11:g.weaponLevel===1?16:23;g.flash=6;
    soundEngine.playCrishShot(g.weaponLevel);
    const pellets=g.weaponLevel===0?1:g.weaponLevel===1?5:9;
    const spread=g.weaponLevel===0?0:g.weaponLevel===1?.09:.2;
    for(let i=0;i<pellets;i++){
      const angle=g.angle+(pellets===1?0:(i/(pellets-1)-.5)*spread);
      const dx=Math.cos(angle),dy=Math.sin(angle);
      g.shots.push({x:g.x+dx*20,y:g.y+dy*20,dx,dy,speed:g.weaponLevel===0?23:20,damage:1,friendly:true,life:52});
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

  useEffect(()=>{
    const keyDown=(e:KeyboardEvent)=>{const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();keysRef.current.add(key);if(key==='enter'){if(gameRef.current.status==='intro')begin();else if(gameRef.current.status==='won'||gameRef.current.status==='lost')reset();}if(key===' '||key==='control'||key==='j')fire();if(key==='e'||key==='f')interact();if(key==='escape'&&gameRef.current.status==='playing')setPaused(v=>!v);};
    const keyUp=(e:KeyboardEvent)=>keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);return()=>{window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);};
  },[begin,fire,interact,reset]);

  useEffect(()=>{
    const canvas=canvasRef.current;const ctx=canvas?.getContext('2d',{alpha:false});if(!canvas||!ctx)return;
    const walls=makeWallTextures(),sprites=makeEnemySprites(),depth=new Float32Array(W);
    const buffer=document.createElement('canvas');buffer.width=W;buffer.height=H;const b=buffer.getContext('2d',{alpha:false})!;b.imageSmoothingEnabled=false;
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
          p.alive=false;
          if(p.kind==='health'){g.health=Math.min(100,g.health+25);showMessage(g,textFor(language).pickupHealth);}
          if(p.kind==='ammo'){g.ammo+=12;showMessage(g,textFor(language).pickupAmmo);}
          if(p.kind==='armor'){g.armor=Math.min(100,g.armor+25);showMessage(g,textFor(language).pickupArmor);}
          if(p.kind==='shotgun'){g.weaponLevel=Math.max(g.weaponLevel,1);g.ammo+=12;showMessage(g,textFor(language).pickupShotgun);}
          if(p.kind==='superShotgun'){g.weaponLevel=2;g.ammo+=16;showMessage(g,textFor(language).pickupSuperShotgun);}
          if(p.kind==='goldKey'){g.hasGoldKey=true;showMessage(g,textFor(language).pickupGoldKey);}
          soundEngine.playCrishPickup(p.kind);
        }
        if(g.health<=0){g.status='lost';soundEngine.playCrishDeath();}
      }
      // Sky, red hellish horizon and textured floor cast like a classic software renderer.
      const horizon=VIEW_H/2+Math.sin(g.bob)*1.5;
      const sky=b.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#7e181b');sky.addColorStop(.55,'#c64b2d');sky.addColorStop(1,'#e9a65d');b.fillStyle=sky;b.fillRect(0,0,W,horizon);
      for(let i=0;i<10;i++){const hx=(i*53-g.frame*.12%(W+80)+W+80)%(W+80)-40;b.fillStyle=i%2?'rgba(247,188,111,.23)':'rgba(62,26,31,.22)';b.fillRect(hx,18+(i*19%48),20+(i*11%42),2+(i%4));}
      b.fillStyle='#261d21';b.fillRect(0,horizon-2,W,3);
      const dirX=Math.cos(g.angle),dirY=Math.sin(g.angle),planeX=-dirY*Math.tan(FOV/2),planeY=dirX*Math.tan(FOV/2);
      for(let y=Math.floor(horizon);y<VIEW_H;y++){
        const p=y-horizon||.001,rowDist=(VIEW_H*.52)/p;
        const leftX=dirX-planeX,leftY=dirY-planeY,rightX=dirX+planeX,rightY=dirY+planeY;
        let worldX=g.x+rowDist*TILE*leftX,worldY=g.y+rowDist*TILE*leftY;const stepX=rowDist*TILE*(rightX-leftX)/W,stepY=rowDist*TILE*(rightY-leftY)/W;
        for(let x=0;x<W;x++){const tx=Math.floor(worldX/TILE),ty=Math.floor(worldY/TILE);let shade=1/(1+rowDist*.0036);if((tx+ty)%2===0)shade*=.86;const grit=((tx*13+ty*7+x+y)%9===0)?1.08:1;const base=(y>horizon+25)?[74,72,59]:[90,72,48];b.fillStyle=`rgb(${Math.min(255,base[0]*shade*grit)|0},${Math.min(255,base[1]*shade*grit)|0},${Math.min(255,base[2]*shade*grit)|0})`;b.fillRect(x,y,1,1);if((Math.floor(worldX/16)+Math.floor(worldY/16))%17===0){b.fillStyle=`rgba(170,139,89,${.12*shade})`;b.fillRect(x,y,1,1);}worldX+=stepX;worldY+=stepY;}
      }
      // Raycast textured walls; one column at a time keeps the low-resolution GBA pixel look.
      for(let x=0;x<W;x++){
        const cameraX=2*x/W-1,rayX=dirX+planeX*cameraX,rayY=dirY+planeY*cameraX;let mapX=Math.floor(g.x/TILE),mapY=Math.floor(g.y/TILE);
        const deltaX=Math.abs(1/(rayX||.0001)),deltaY=Math.abs(1/(rayY||.0001));let stepX=0,stepY=0,sideX=0,sideY=0;
        if(rayX<0){stepX=-1;sideX=(g.x/TILE-mapX)*deltaX;}else{stepX=1;sideX=(mapX+1-g.x/TILE)*deltaX;}
        if(rayY<0){stepY=-1;sideY=(g.y/TILE-mapY)*deltaY;}else{stepY=1;sideY=(mapY+1-g.y/TILE)*deltaY;}
        let side=0,cell=0,steps=0;while(!cell&&steps++<40){if(sideX<sideY){sideX+=deltaX;mapX+=stepX;side=0;}else{sideY+=deltaY;mapY+=stepY;side=1;}cell=mapY<0||mapY>=MAP_H||mapX<0||mapX>=MAP_W?1:g.map[mapY][mapX];}
        let dist=side===0?sideX-deltaX:sideY-deltaY;dist=Math.max(.02,dist);depth[x]=dist*TILE;
        let wallX=side===0?g.y/TILE+dist*rayY:g.x/TILE+dist*rayX;wallX-=Math.floor(wallX);let texX=Math.floor(wallX*64);if((side===0&&rayX>0)||(side===1&&rayY<0))texX=63-texX;
        const wallH=Math.min(VIEW_H*2,Math.floor(VIEW_H*1.08/dist));let top=Math.max(0,Math.floor(horizon-wallH/2)),bottom=Math.min(VIEW_H,Math.floor(horizon+wallH/2));const tex=cell===3?walls[4]:cell===4?walls[5]:walls[(cell===2?2:((mapX*7+mapY*13+cell)%4+4)%4)];
        b.drawImage(tex,texX,0,1,64,x,top,1,bottom-top);if(side===1){b.fillStyle='rgba(0,0,0,.22)';b.fillRect(x,top,1,bottom-top);}const fog=Math.min(.48,dist*.018);if(fog){b.fillStyle=`rgba(18,13,19,${fog})`;b.fillRect(x,top,1,bottom-top);}
      }
      // Billboard foes and pickups with the wall depth buffer providing proper occlusion.
      const renderBillboard=(wx:number,wy:number,bitmap:HTMLCanvasElement,scale:number)=>{const rx=wx-g.x,ry=wy-g.y,inv=1/(planeX*dirY-dirX*planeY),transX=inv*(dirY*rx-dirX*ry),transY=inv*(-planeY*rx+planeX*ry);if(transY<=8)return;const screenX=Math.floor(W/2*(1+transX/transY)),height=Math.min(VIEW_H*1.4,Math.abs(VIEW_H*TILE/transY)*scale),width=height*bitmap.width/bitmap.height,top=Math.floor(horizon-height/2),left=Math.floor(screenX-width/2);
        for(let stripe=Math.max(0,left);stripe<Math.min(W,left+width);stripe++){if(transY>=depth[stripe])continue;const texX=Math.floor((stripe-left)/width*bitmap.width);b.drawImage(bitmap,texX,0,1,bitmap.height,stripe,top,width/bitmap.width,height);}
      };
      const visible=[...g.enemies.filter(e=>e.alive).map(e=>({x:e.x,y:e.y,bitmap:sprites[e.kind],scale:e.kind==='keeper'?1.72:e.miniBoss?1.58:1,enemy:e})),...g.pickups.filter(p=>p.alive).map(p=>({x:p.x,y:p.y,bitmap:pickupSprite(p.kind),scale:p.kind==='goldKey' ? 0.78 : (p.kind==='shotgun'||p.kind==='superShotgun' ? 0.68 : 0.48),enemy:null}))].sort((a,c)=>Math.hypot(c.x-g.x,c.y-g.y)-Math.hypot(a.x-g.x,a.y-g.y));
      for(const object of visible)renderBillboard(object.x,object.y,object.bitmap,object.scale);
      // Enemy bolts are visible and color-coded, so the improved attack patterns are readable.
      for(const shot of g.shots){const rx=shot.x-g.x,ry=shot.y-g.y,inv=1/(planeX*dirY-dirX*planeY),tx=inv*(dirY*rx-dirX*ry),ty=inv*(-planeY*rx+planeX*ry);if(ty>0){const sx=W/2*(1+tx/ty),sy=horizon+VIEW_H*.035;if(sx>0&&sx<W&&ty<depth[Math.floor(sx)]){const size=Math.max(2,Math.min(8,Math.floor(VIEW_H/ty*5)));b.fillStyle=shot.friendly?'#ffec9e':'#ff684e';b.fillRect(sx-size/2,sy-size/2,size,size);if(!shot.friendly){b.fillStyle='#fff1a1';b.fillRect(sx-1,sy-1,2,2);}}}}
      // Soft colored horizon bloom plus a dark edge vignette add depth without
      // the multi-pass shadow cost of a full 3D post-processing pipeline.
      const horizonBloom = b.createRadialGradient(W * 0.5, horizon, 2, W * 0.5, horizon, W * 0.62);
      horizonBloom.addColorStop(0, 'rgba(248,113,113,.12)');
      horizonBloom.addColorStop(1, 'rgba(248,113,113,0)');
      b.fillStyle = horizonBloom;
      b.fillRect(0, 0, W, VIEW_H);
      const vignette = b.createRadialGradient(W * 0.5, horizon, VIEW_H * 0.18, W * 0.5, horizon, W * 0.72);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(4,2,6,.46)');
      b.fillStyle = vignette;
      b.fillRect(0, 0, W, VIEW_H);
      // The weapon changes as hidden caches are found, with a lightweight banner for discoveries.
      if(g.status==='playing'||g.status==='won'||g.status==='lost')drawShotgun(b,g);
      if(g.messageTimer>0){b.fillStyle='rgba(10,8,5,.78)';b.fillRect(W*.18,VIEW_H-68,W*.64,15);b.textAlign='center';b.fillStyle='#ffdf81';b.font='bold 7px monospace';b.fillText(g.message,W/2,VIEW_H-58);b.textAlign='left';}
      drawHud(b,g,text);
      if(g.status==='intro'){b.fillStyle='rgba(10,8,8,.64)';b.fillRect(0,0,W,VIEW_H);b.textAlign='center';b.fillStyle='#ffe1ae';b.font='bold 17px monospace';b.fillText('CRISHDOOM',W/2,43);b.fillStyle='#fff';b.font='bold 8px monospace';b.fillText(text.subtitle,W/2,58);b.fillStyle='#e8d5a9';b.fillText(text.start,W/2,83);b.fillStyle='#ded4c5';b.font='6px monospace';b.fillText(text.controls,W/2,98);b.textAlign='left';}
      if(pausedRef.current){b.fillStyle='rgba(4,4,5,.72)';b.fillRect(0,0,W,VIEW_H);b.textAlign='center';b.fillStyle='#eee';b.font='bold 16px monospace';b.fillText(text.pause,W/2,72);b.textAlign='left';}
      if(g.status==='won'||g.status==='lost'){b.fillStyle='rgba(0,0,0,.72)';b.fillRect(0,0,W,VIEW_H);b.textAlign='center';b.fillStyle=g.status==='won'?'#ffe1a4':'#e45b49';b.font='bold 13px monospace';b.fillText(g.status==='won'?text.win:text.lose,W/2,70);b.font='7px monospace';b.fillStyle='#fff';b.fillText(g.status==='won'?text.boss:`${text.health}: 0`,W/2,84);b.textAlign='left';}
      ctx.imageSmoothingEnabled=false;ctx.drawImage(buffer,0,0,canvas.width,canvas.height);
      hudTimer+=dt;if(hudTimer>.12){hudTimer=0;const boss=g.enemies.find(e=>e.kind==='keeper'),witch=g.enemies.find(e=>e.miniBoss),door=getDoorInFront(g);setHud({health:Math.ceil(g.health),armor:Math.ceil(g.armor),ammo:g.ammo,score:g.score,status:g.status,bossHp:boss?.alive?Math.ceil(100*boss.hp/boss.maxHp):0,witchHp:witch?.alive?Math.ceil(100*witch.hp/witch.maxHp):0,hasGoldKey:g.hasGoldKey,secretsFound:g.secretsFound,weaponLevel:g.weaponLevel,nearDoor:door?.type??0,message:g.messageTimer>0?g.message:''});}
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
  },[fire,begin,interact,language,runToken]);

  useEffect(()=>{setTouchVisible(controlMode==='touch'||(typeof navigator!=='undefined'&&navigator.maxTouchPoints>0));},[controlMode]);
  const setMove=(key:keyof InputState,value:number)=>{inputRef.current[key]=value as never;};
  const pointerButton=(key:keyof InputState,value:number)=>({onPointerDown:(e:React.PointerEvent)=>{e.preventDefault();(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);setMove(key,value);},onPointerUp:()=>setMove(key,0),onPointerCancel:()=>setMove(key,0),onPointerLeave:()=>setMove(key,0)});
  const game=gameRef.current;
  const witchAlive=game.enemies.some(e=>e.miniBoss&&e.alive);
  const objectiveLabel=!hud.hasGoldKey?(witchAlive?text.objectiveWitch:text.objectivePickupKey):game.map[3][22]===3?text.objectiveKey:text.objectiveKeeper;
  const keeperGateOpen=game.map[3][22]===0;
  const activeBossHp=hud.witchHp>0?hud.witchHp:keeperGateOpen?hud.bossHp:0;
  const activeBossName=hud.witchHp>0?text.witchBoss:text.boss;
  const reservedHeight=touchVisible?'220px':'150px';
  const textControls=<div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[9px] sm:text-[10px] tracking-wide text-amber-100/75"><span>WASD / ↑↓ andar</span><span>←→ virar</span><span>ESPAÇO disparar</span><span>E abrir / examinar</span><span>SHIFT correr</span></div>;

  return <div className="w-full h-[100dvh] min-h-0 bg-[#100d0c] text-zinc-100 flex flex-col items-center justify-center p-1 sm:p-2 gap-1 select-none overflow-hidden">
    <div className="w-full shrink-0 flex items-center justify-between gap-2"><button onClick={onBack} className="min-h-9 px-2 sm:px-3 border border-[#57473c] bg-[#201a18] flex items-center gap-2 text-xs"><ArrowLeft size={15}/>Voltar</button><div className="font-mono text-[10px] sm:text-sm text-amber-100 tracking-[.18em] truncate">CRISHDOOM <span className="text-red-400">·</span> {text.subtitle}</div><button onClick={()=>setPaused(v=>!v)} disabled={hud.status!=='playing'} className="min-h-9 px-3 border border-[#57473c] bg-[#201a18] disabled:opacity-40"><Pause size={16}/></button></div>
    <div className="relative w-full flex flex-1 justify-center items-center min-h-0">
      <canvas ref={canvasRef} width={W} height={H} onPointerDown={e=>{if(e.pointerType==='mouse'&&e.button===0){if(gameRef.current.status==='intro')begin();else fire();}else if(gameRef.current.status==='intro')begin();}} onContextMenu={e=>{e.preventDefault();fire();}} style={{width:`min(100%, calc((100dvh - ${reservedHeight}) * 1.6))`,maxHeight:`calc(100dvh - ${reservedHeight})`}} className="aspect-[8/5] border-[3px] border-[#746250] shadow-[0_0_32px_#a4442544] [image-rendering:pixelated] touch-none" />
      <div className="absolute left-2 right-2 top-2 flex flex-col items-start gap-0.5 text-[8px] sm:text-[10px] font-bold font-mono text-red-100 bg-black/55 px-2 py-1 pointer-events-none"><span><Skull size={11} className="inline mr-1"/>{hud.score} · {text.secretsFoundLabel} {hud.secretsFound}/2 · {hud.hasGoldKey?text.goldKey:'—'}</span><span className="max-w-full leading-tight"><Target size={11} className="inline mr-1"/>{objectiveLabel}</span></div>
      {hud.nearDoor>0&&hud.status==='playing'&&<div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/80 border border-amber-400 px-3 py-1 text-[10px] sm:text-xs font-bold text-amber-100 pointer-events-none">E · {hud.nearDoor===3&&!hud.hasGoldKey?text.locked:text.interact}</div>}
      {activeBossHp>0&&<div className="absolute top-9 left-1/4 right-1/4 flex flex-col gap-0.5"><span className="text-center text-[8px] font-mono text-red-100 drop-shadow">{activeBossName}</span><div className="h-2 bg-black/80 border border-red-900"><div className="h-full bg-red-600 transition-[width]" style={{width:`${activeBossHp}%`}}/></div></div>}
      {paused&&<div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 gap-3"><h2 className="font-mono text-xl">{pauseLabel}</h2><button onClick={()=>setPaused(false)} className="px-6 py-2 bg-red-900 border border-red-400">{resumeLabel}</button><button onClick={reset} className="px-6 py-2 bg-zinc-800 border border-zinc-500"><RotateCcw size={14} className="inline mr-2"/>{text.restart}</button><button onClick={onBack} className="px-6 py-2 bg-zinc-900 border border-zinc-600">Voltar</button></div>}
      {(hud.status==='won'||hud.status==='lost')&&<div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 gap-3"><h2 className="font-mono text-xl font-black text-amber-100">{hud.status==='won'?text.win:text.lose}</h2><button onClick={reset} className="px-5 py-2 bg-red-900 border border-red-400 font-bold"><RotateCcw size={14} className="inline mr-2"/>{text.restart}</button></div>}
    </div>
    {!touchVisible&&<div className="w-full flex items-center justify-center">{textControls}</div>}
    {touchVisible&&<div className="w-full max-w-2xl flex items-center justify-between gap-2 shrink-0">
      <div className="grid grid-cols-3 grid-rows-2 gap-1"><span/><button {...pointerButton('forward',1)} className="h-9 w-11 sm:h-10 sm:w-12 bg-[#352a25] border border-[#8e7158]">▲</button><span/><button {...pointerButton('turn',-1)} className="h-9 w-11 sm:h-10 sm:w-12 bg-[#352a25] border border-[#8e7158]">◀</button><button {...pointerButton('forward',-1)} className="h-9 w-11 sm:h-10 sm:w-12 bg-[#352a25] border border-[#8e7158]">▼</button><button {...pointerButton('turn',1)} className="h-9 w-11 sm:h-10 sm:w-12 bg-[#352a25] border border-[#8e7158]">▶</button></div>
      <button {...pointerButton('fire',1)} onPointerDown={e=>{e.preventDefault();(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);if(gameRef.current.status==='intro')begin();setMove('fire',1);}} className="h-12 sm:h-14 px-4 sm:px-6 bg-red-900 border-2 border-red-400 text-xs font-black tracking-widest shadow-lg">{text.shoot}</button>
      <div className="flex flex-col gap-1"><button {...pointerButton('strafe',-1)} className="h-7 w-14 bg-[#352a25] border border-[#8e7158] text-xs">STR ◀</button><button {...pointerButton('strafe',1)} className="h-7 w-14 bg-[#352a25] border border-[#8e7158] text-xs">STR ▶</button><button onClick={interact} title={text.interact} className="h-7 w-14 bg-amber-800 border border-amber-300 text-[10px] font-bold">E · USAR</button></div>
    </div>}
  </div>;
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
  }else if(kind==='goldKey'){
    x.shadowColor='#ffd74c';x.shadowBlur=5;x.strokeStyle='#ffdc51';x.lineWidth=3;x.beginPath();x.arc(8,9,5,0,Math.PI*2);x.stroke();x.fillStyle='#ffdf62';x.fillRect(11,8,10,4);x.fillRect(17,11,3,4);x.fillRect(14,11,2,3);x.shadowBlur=0;x.fillStyle='#fff1ab';x.fillRect(6,6,2,2);
  }
  pickupSpriteCache[kind]=c;return c;
}

function drawShotgun(c:CanvasRenderingContext2D,g:GameState){
  c.save();c.scale(RENDER_SCALE,RENDER_SCALE);
  const bob=Math.sin(g.bob)*2,x=150,y=116+bob;
  if(g.flash>0){c.fillStyle='#fff3b0';c.fillRect(x+4,y-19,20,14);c.fillStyle='#ff8b32';c.fillRect(x+8,y-26,12,12);c.fillStyle='#fff9d4';c.fillRect(x+11,y-28,6,8);}
  if(g.weaponLevel===0){
    c.fillStyle='#17191a';c.fillRect(x+7,y+8,17,27);c.fillStyle='#413b32';c.fillRect(x+9,y-3,14,21);c.fillStyle='#25282b';c.fillRect(x+11,y-13,12,15);c.fillStyle='#a39b83';c.fillRect(x+13,y-16,8,4);c.fillStyle='#17181a';c.fillRect(x+15,y-13,3,13);c.fillStyle='#6c5136';c.fillRect(x+4,y+23,8,13);
  }else{
    c.fillStyle='#18191a';c.fillRect(x+4,y+4,22,31);c.fillStyle='#57534a';c.fillRect(x+7,y-4,16,22);c.fillStyle='#242528';c.fillRect(x+9,y-16,12,19);c.fillStyle='#9c9278';c.fillRect(x+11,y-19,8,5);c.fillStyle='#111214';c.fillRect(x+12,y-16,3,14);c.fillRect(x+17,y-16,3,14);c.fillStyle='#78634b';c.fillRect(x+5,y+21,7,15);c.fillStyle='#a38a65';c.fillRect(x+6,y+20,5,2);c.fillStyle='#343437';c.fillRect(x+19,y+20,5,14);c.fillStyle='#bba477';c.fillRect(x+8,y+5,13,3);
    if(g.weaponLevel===2){c.fillStyle='#c0b59b';c.fillRect(x+9,y-23,14,4);c.fillStyle='#101214';c.fillRect(x+11,y-22,4,17);c.fillRect(x+18,y-22,4,17);c.fillStyle='#825f3c';c.fillRect(x+4,y+14,6,12);}
  }
  c.restore();
}

function drawHud(c:CanvasRenderingContext2D,g:GameState,t:ReturnType<typeof textFor>){
  c.save();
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
  c.fillStyle='#aeb2ae';c.fillRect(239,logicalHudY+11,2,33);c.font='bold 5px monospace';c.textAlign='left';c.fillStyle='#dfd8b7';c.fillText(g.weaponLevel===2?'SUPER SHOTGUN':g.weaponLevel===1?'SHOTGUN':'PISTOL',246,logicalHudY+17);c.fillText(g.hasGoldKey?'GOLD KEY: YES':'GOLD KEY: NO',246,logicalHudY+25);c.fillText('SECRETS',246,logicalHudY+33);c.fillText('AMMO',246,logicalHudY+41);c.fillStyle='#f0d27c';c.fillText(`${String(g.ammo).padStart(3,'0')}`,294,logicalHudY+17);c.fillText(`${g.secretsFound}/2`,294,logicalHudY+33);c.fillText(`${String(g.ammo).padStart(3,'0')}`,294,logicalHudY+41);
  c.textAlign='left';
  c.restore();
}
