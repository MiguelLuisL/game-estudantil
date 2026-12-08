import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, RotateCcw, Skull, Target } from 'lucide-react';
import { ControlMode } from '../../types/game';
import { GamepadButtonTracker, getActiveGamepad } from '../../utils/gamepad';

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
interface Enemy { x: number; y: number; kind: EnemyKind; hp: number; maxHp: number; attack: number; alive: boolean; }
interface Pickup { x: number; y: number; kind: 'health' | 'ammo' | 'armor'; alive: boolean; }
const pickupSpriteCache: Partial<Record<Pickup['kind'], HTMLCanvasElement>> = {};
interface Shot { x: number; y: number; dx: number; dy: number; speed: number; friendly: boolean; life: number; }
interface InputState { forward: number; strafe: number; turn: number; fire: boolean; run: boolean; }
interface GameState {
  x: number; y: number; angle: number; health: number; armor: number; ammo: number; status: GameStatus;
  frame: number; fireCooldown: number; hurtCooldown: number; score: number; shots: Shot[]; enemies: Enemy[]; pickups: Pickup[];
  flash: number; bob: number; map: number[][];
}
interface Props { language: string; controlMode?: ControlMode; pauseLabel: string; resumeLabel: string; onBack: () => void; onRecordScore: (score: number) => void; }

const textFor = (language: string) => {
  const pt={subtitle:'O CASTELO DO ZELADOR',start:'ENTER / A PARA ENTRAR NA FORTALEZA',controls:'WASD / SETAS MOVEM · RATO / A DISPARA · GAMEPAD',health:'VIDA',armor:'ARMADURA',ammo:'MUNIÇÃO',score:'BAIXAS',objective:'ENCONTRA O CASTELO · DERROTA O ZELADOR',boss:'ESPÍRITO DO ZELADOR',win:'O ZELADOR FOI DERROTADO',lose:'MORRESTE',restart:'JOGAR DE NOVO',shoot:'DISPARAR',forward:'AVANÇAR',back:'RECUAR',left:'ESQ.',right:'DIR.',pause:'EM PAUSA',pickupHealth:'VIDA +25',pickupAmmo:'MUNIÇÃO +12',pickupArmor:'ARMADURA +25'};
  const copy:Record<string,typeof pt>={
    'pt-PT':pt,'pt-BR':{...pt,subtitle:'O CASTELO DO ZELADOR',start:'ENTER / A PARA ENTRAR NA FORTALEZA',controls:'WASD / SETAS MOVEM · RATO / A DISPARA · GAMEPAD',health:'VIDA',ammo:'MUNIÇÃO',score:'ABATES',objective:'ENCONTRE O CASTELO · DERROTE O ZELADOR',boss:'ESPÍRITO DO ZELADOR',win:'O ZELADOR FOI DERROTADO',lose:'VOCÊ MORREU',restart:'JOGAR NOVAMENTE',shoot:'ATIRAR',forward:'AVANÇAR',back:'RECUAR',left:'ESQ.',right:'DIR.',pause:'PAUSADO'},
    es:{...pt,subtitle:'CASTILLO DEL CONSERJE',start:'PULSA INTRO / A PARA ENTRAR',controls:'WASD / FLECHAS MOVER · RATÓN / A DISPARAR · GAMEPAD',health:'VIDA',armor:'ARMADURA',ammo:'MUNICIÓN',score:'BAJAS',objective:'ENCUENTRA EL CASTILLO · DERROTA AL CONSERJE',boss:'ESPÍRITU DEL CONSERJE',win:'EL CONSERJE HA CAÍDO',lose:'HAS MUERTO',restart:'JUGAR DE NUEVO',shoot:'DISPARAR',forward:'AVANZAR',back:'ATRÁS',left:'IZQ.',right:'DER.',pause:'EN PAUSA'},
    fr:{...pt,subtitle:'LE CHÂTEAU DU GARDIEN',start:'ENTRÉE / A POUR ENTRER',controls:'WASD / FLÈCHES BOUGER · SOURIS / A TIRER · MANETTE',health:'VIE',armor:'ARMURE',ammo:'MUNITIONS',score:'ÉLIMINATIONS',objective:'TROUVE LE CHÂTEAU · VAINCS LE GARDIEN',boss:'ESPRIT DU GARDIEN',win:'LE GARDIEN EST VAINCU',lose:'VOUS ÊTES MORT',restart:'REJOUER',shoot:'TIRER',forward:'AVANCER',back:'RECULER',left:'GAUCHE',right:'DROITE',pause:'EN PAUSE'},
    en:{...pt,subtitle:'THE KEEPER’S CASTLE',start:'PRESS ENTER / A TO ENTER THE FORTRESS',controls:'WASD / ARROWS MOVE · MOUSE / A FIRE · GAMEPAD',health:'HEALTH',armor:'ARMOR',ammo:'AMMO',score:'KILLS',objective:'FIND THE CASTLE · DEFEAT THE KEEPER',boss:'THE KEEPER’S SPIRIT',win:'THE KEEPER HAS FALLEN',lose:'YOU DIED',restart:'PLAY AGAIN',shoot:'FIRE',forward:'MOVE',back:'BACK',left:'TURN LEFT',right:'TURN RIGHT',pause:'PAUSED',pickupHealth:'HEALTH +25',pickupAmmo:'AMMO +12',pickupArmor:'ARMOR +25'},
    it:{...pt,subtitle:'IL CASTELLO DEL CUSTODE',start:'PREMI INVIO / A PER ENTRARE',controls:'WASD / FRECCE MUOVI · MOUSE / A SPARA · GAMEPAD',health:'SALUTE',armor:'ARMATURA',ammo:'MUNIZIONI',score:'UCCISIONI',objective:'TROVA IL CASTELLO · SCONFIGGI IL CUSTODE',boss:'SPIRITO DEL CUSTODE',win:'IL CUSTODE È CADUTO',lose:'SEI MORTO',restart:'RIGIOCA',shoot:'SPARA',forward:'AVANTI',back:'INDIETRO',left:'SIN.',right:'DES.',pause:'IN PAUSA'},
    'zh-CN':{...pt,subtitle:'看守者的城堡',start:'按回车 / A 进入堡垒',controls:'WASD / 方向键移动 · 鼠标 / A 射击 · 手柄',health:'生命',armor:'护甲',ammo:'弹药',score:'击杀',objective:'找到城堡 · 击败看守者',boss:'看守者之魂',win:'看守者已被击败',lose:'你阵亡了',restart:'重新开始',shoot:'开火',forward:'前进',back:'后退',left:'左转',right:'右转',pause:'已暂停'}
  };
  return copy[language]??pt;
};

function makeMap(): number[][] {
  const map = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(1));
  const room = (x1: number, y1: number, x2: number, y2: number) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) map[y][x] = 0;
  };
  const hall = (x1: number, y1: number, x2: number, y2: number) => room(x1, y1, x2, y2);
  // A long route through ruined courtyards, catacombs, chapel and the castle keep.
  room(1, 1, 5, 5); hall(5, 3, 8, 3); room(8, 1, 12, 5);
  hall(10, 5, 10, 8); room(8, 8, 13, 12); hall(4, 5, 4, 9); room(1, 9, 4, 13);
  hall(13, 10, 16, 10); room(16, 8, 21, 12); hall(18, 5, 18, 8); room(16, 1, 21, 5);
  hall(21, 3, 24, 3); room(24, 1, 28, 6);
  hall(10, 12, 10, 15); room(8, 15, 13, 17); hall(18, 12, 18, 15); room(16, 15, 21, 17);
  hall(4, 3, 4, 5);
  // Stone pillars and short cover blocks add shape without closing the critical route.
  for (const [x, y] of [[2,2],[11,2],[9,9],[12,11],[17,9],[20,11],[17,2],[20,4],[26,2],[27,5],[2,11],[12,16],[20,16]] as const) map[y][x] = 2;
  // Re-open the start and central path tiles after decorative pillars.
  map[3][2] = 0; map[3][10] = 0; map[10][10] = 0; map[10][18] = 0; map[3][18] = 0; map[3][26] = 0;
  return map;
}

function makeEnemies(): Enemy[] {
  const spawn = (x: number, y: number, kind: EnemyKind, hp: number): Enemy => ({ x: (x + .5) * TILE, y: (y + .5) * TILE, kind, hp, maxHp: hp, attack: Math.random() * 80, alive: true });
  return [
    spawn(4, 2, 'imp', 2), spawn(10, 4, 'witch', 3), spawn(11, 9, 'imp', 2), spawn(3, 11, 'demon', 4),
    spawn(9, 10, 'witch', 3), spawn(18, 11, 'demon', 4), spawn(19, 2, 'imp', 3), spawn(17, 16, 'witch', 3),
    spawn(26, 3, 'keeper', 18), spawn(27, 5, 'demon', 5),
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

function hasLineOfSight(map:number[][],x1:number,y1:number,x2:number,y2:number):boolean {
  const distance=Math.hypot(x2-x1,y2-y1),steps=Math.ceil(distance/16);
  for(let i=1;i<steps;i++){const t=i/steps;if(tileAt(map,x1+(x2-x1)*t,y1+(y2-y1)*t)>0)return false;}
  return true;
}

function makeInitialState(): GameState {
  return { x: 2.5*TILE, y: 3.5*TILE, angle: 0, health: 100, armor: 0, ammo: 48, status: 'intro', frame: 0, fireCooldown: 0, hurtCooldown: 0, score: 0, shots: [], enemies: makeEnemies(), pickups:[
    {x:3.5*TILE,y:11.5*TILE,kind:'health',alive:true},{x:10.5*TILE,y:16.5*TILE,kind:'ammo',alive:true},{x:19.5*TILE,y:16*TILE,kind:'armor',alive:true},{x:25.5*TILE,y:5.5*TILE,kind:'health',alive:true},
  ], flash:0, bob:0, map:makeMap() };
}

function makeWallTextures(): HTMLCanvasElement[] {
  const palettes = [ ['#554638','#907752','#332b2d'], ['#51585b','#88908c','#2f373b'], ['#4e3838','#a0644a','#291e27'], ['#314b3d','#6a7a4c','#212c27'] ];
  return palettes.map((colors, variant) => {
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
    c.fillStyle='#d5c29d';c.fillRect(4,17,4,4);c.fillRect(24,17,4,4);return canvas;
  };
  return {imp:sprite('imp'),witch:sprite('witch'),demon:sprite('demon'),keeper:sprite('keeper')};
}

export function CrishdoomGame({ language, controlMode, pauseLabel, resumeLabel, onBack, onRecordScore }: Props) {
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  const gameRef=useRef<GameState>(makeInitialState());
  const inputRef=useRef<InputState>({forward:0,strafe:0,turn:0,fire:false,run:false});
  const keysRef=useRef(new Set<string>());
  const [paused,setPaused]=useState(false);
  const pausedRef=useRef(false);pausedRef.current=paused;
  const [hud,setHud]=useState({health:100,armor:0,ammo:48,score:0,status:'intro' as GameStatus,bossHp:0});
  const [touchVisible,setTouchVisible]=useState(controlMode==='touch');
  const text=textFor(language);
  const onRecordRef=useRef(onRecordScore);onRecordRef.current=onRecordScore;
  const onBackRef=useRef(onBack);onBackRef.current=onBack;
  const [runToken,setRunToken]=useState(0);

  const reset=useCallback(()=>{gameRef.current=makeInitialState();inputRef.current={forward:0,strafe:0,turn:0,fire:false,run:false};keysRef.current.clear();setPaused(false);setRunToken(v=>v+1);},[]);
  const fire=useCallback(()=>{const g=gameRef.current;if(g.status==='intro'){g.status='playing';setHud(v=>({...v,status:'playing'}));return;}if(g.status!=='playing'||pausedRef.current||g.fireCooldown>0)return;if(g.ammo<=0)return;g.ammo--;g.fireCooldown=11;g.flash=5;const dx=Math.cos(g.angle),dy=Math.sin(g.angle);g.shots.push({x:g.x+dx*20,y:g.y+dy*20,dx,dy,speed:21,friendly:true,life:52});},[]);
  const begin=useCallback(()=>{if(gameRef.current.status==='intro')gameRef.current.status='playing';},[]);

  useEffect(()=>{
    const keyDown=(e:KeyboardEvent)=>{const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();keysRef.current.add(key);if(key==='enter'){if(gameRef.current.status==='intro')begin();else if(gameRef.current.status==='won'||gameRef.current.status==='lost')reset();}if(key===' '||key==='control'||key==='j')fire();if(key==='escape'&&gameRef.current.status==='playing')setPaused(v=>!v);};
    const keyUp=(e:KeyboardEvent)=>keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);return()=>{window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);};
  },[begin,fire,reset]);

  useEffect(()=>{
    const canvas=canvasRef.current;const ctx=canvas?.getContext('2d',{alpha:false});if(!canvas||!ctx)return;
    const walls=makeWallTextures(),sprites=makeEnemySprites(),depth=new Float32Array(W);
    const buffer=document.createElement('canvas');buffer.width=W;buffer.height=H;const b=buffer.getContext('2d',{alpha:false})!;b.imageSmoothingEnabled=false;
    const tracker=new GamepadButtonTracker();let raf=0,last=performance.now(),hudTimer=0;
    const fireEnemy=(e:Enemy,g:GameState)=>{const dx=g.x-e.x,dy=g.y-e.y,len=Math.hypot(dx,dy)||1;g.shots.push({x:e.x,y:e.y,dx:dx/len,dy:dy/len,speed:5.2,friendly:false,life:100});};
    const tick=(now:number)=>{
      const dt=Math.min(.04,(now-last)/1000||.016);last=now;const g=gameRef.current;g.frame++;
      const touch=inputRef.current;const input:InputState={...touch};const pad=getActiveGamepad();
      if(pad){
        if(tracker.justPressed(pad,9)&&g.status==='playing')setPaused(v=>!v);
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
        for(const e of g.enemies){if(!e.alive)continue;const ex=g.x-e.x,ey=g.y-e.y,dist=Math.hypot(ex,ey);e.attack-=dt*60;
          if(dist<500&&dist>34){const step=dist<170?-.18:1;const nx=e.x+ex/dist*step,ny=e.y+ey/dist*step;if(!wallCollision(g.map,nx,e.y))e.x=nx;if(!wallCollision(g.map,e.x,ny))e.y=ny;}
          if(dist<420&&e.attack<=0&&hasLineOfSight(g.map,e.x,e.y,g.x,g.y)){e.attack=e.kind==='keeper'?54:90;fireEnemy(e,g);}
        }
        for(const shot of g.shots){if(!shot.friendly)continue;const endX=shot.x+shot.dx*shot.speed,endY=shot.y+shot.dy*shot.speed;
          let nearest:Enemy|undefined,nearDist=Infinity;
          const hitsWall=tileAt(g.map,endX,endY)>0;
          if(!hitsWall)for(const e of g.enemies){if(!e.alive)continue;const vx=e.x-shot.x,vy=e.y-shot.y,along=vx*shot.dx+vy*shot.dy;if(along<0||along>shot.speed+35)continue;const perp=Math.abs(vx*shot.dy-vy*shot.dx);if(perp<22&&along<nearDist){nearest=e;nearDist=along;}}
          if(nearest){nearest.hp--;shot.life=0;if(nearest.hp<=0){nearest.alive=false;g.score+=nearest.kind==='keeper'?1000:100;if(nearest.kind==='keeper'){g.status='won';onRecordRef.current(g.score);}}}
          else if(hitsWall)shot.life=0;else{shot.x=endX;shot.y=endY;shot.life--;}
        }
        for(const shot of g.shots){if(shot.friendly||shot.life<=0)continue;const nextX=shot.x+shot.dx*shot.speed,nextY=shot.y+shot.dy*shot.speed;if(tileAt(g.map,nextX,nextY)>0){shot.life=0;continue;}shot.x=nextX;shot.y=nextY;shot.life--;if(Math.hypot(shot.x-g.x,shot.y-g.y)<20&&g.hurtCooldown<=0){const damage=shot.friendly?0:12;const absorbed=Math.min(g.armor,damage);g.armor-=absorbed;g.health=Math.max(0,g.health-(damage-absorbed));g.hurtCooldown=45;shot.life=0;}}
        g.shots=g.shots.filter(s=>s.life>0);
        for(const p of g.pickups){if(!p.alive||Math.hypot(g.x-p.x,g.y-p.y)>28)continue;p.alive=false;if(p.kind==='health')g.health=Math.min(100,g.health+25);if(p.kind==='ammo')g.ammo+=12;if(p.kind==='armor')g.armor=Math.min(100,g.armor+25);}
        if(g.health<=0)g.status='lost';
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
        const wallH=Math.min(VIEW_H*2,Math.floor(VIEW_H*1.08/dist));let top=Math.max(0,Math.floor(horizon-wallH/2)),bottom=Math.min(VIEW_H,Math.floor(horizon+wallH/2));const tex=walls[(cell===2?2:((mapX*7+mapY*13+cell)%4+4)%4)];
        b.drawImage(tex,texX,0,1,64,x,top,1,bottom-top);if(side===1){b.fillStyle='rgba(0,0,0,.22)';b.fillRect(x,top,1,bottom-top);}const fog=Math.min(.48,dist*.018);if(fog){b.fillStyle=`rgba(18,13,19,${fog})`;b.fillRect(x,top,1,bottom-top);}
      }
      // Billboard foes and pickups with the wall depth buffer providing proper occlusion.
      const renderBillboard=(wx:number,wy:number,bitmap:HTMLCanvasElement,scale:number)=>{const rx=wx-g.x,ry=wy-g.y,inv=1/(planeX*dirY-dirX*planeY),transX=inv*(dirY*rx-dirX*ry),transY=inv*(-planeY*rx+planeX*ry);if(transY<=8)return;const screenX=Math.floor(W/2*(1+transX/transY)),height=Math.min(VIEW_H*1.4,Math.abs(VIEW_H*TILE/transY)*scale),width=height*bitmap.width/bitmap.height,top=Math.floor(horizon-height/2),left=Math.floor(screenX-width/2);
        for(let stripe=Math.max(0,left);stripe<Math.min(W,left+width);stripe++){if(transY>=depth[stripe])continue;const texX=Math.floor((stripe-left)/width*bitmap.width);b.drawImage(bitmap,texX,0,1,bitmap.height,stripe,top,width/bitmap.width,height);}
      };
      const visible=[...g.enemies.filter(e=>e.alive).map(e=>({x:e.x,y:e.y,bitmap:sprites[e.kind],scale:e.kind==='keeper'?1.5:1,enemy:e})),...g.pickups.filter(p=>p.alive).map(p=>({x:p.x,y:p.y,bitmap:pickupSprite(p.kind),scale:.48,enemy:null}))].sort((a,c)=>Math.hypot(c.x-g.x,c.y-g.y)-Math.hypot(a.x-g.x,a.y-g.y));
      for(const object of visible)renderBillboard(object.x,object.y,object.bitmap,object.scale);
      // Projectiles and crosshair.
      for(const shot of g.shots){if(!shot.friendly)continue;const rx=shot.x-g.x,ry=shot.y-g.y,inv=1/(planeX*dirY-dirX*planeY),tx=inv*(dirY*rx-dirX*ry),ty=inv*(-planeY*rx+planeX*ry);if(ty>0){const sx=W/2*(1+tx/ty),sy=horizon; if(sx>0&&sx<W&&ty<depth[Math.floor(sx)]){b.fillStyle='#ffec9e';b.fillRect(sx-2,sy-2,4,4);}}}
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
      // Classic first-person shotgun at the foot of the viewport.
      if(g.status==='playing'||g.status==='won'||g.status==='lost')drawShotgun(b,g);
      drawHud(b,g,text);
      if(g.status==='intro'){b.fillStyle='rgba(10,8,8,.64)';b.fillRect(0,0,W,VIEW_H);b.textAlign='center';b.fillStyle='#ffe1ae';b.font='bold 17px monospace';b.fillText('CRISHDOOM',W/2,43);b.fillStyle='#fff';b.font='bold 8px monospace';b.fillText(text.subtitle,W/2,58);b.fillStyle='#e8d5a9';b.fillText(text.start,W/2,83);b.fillStyle='#ded4c5';b.font='6px monospace';b.fillText(text.controls,W/2,98);b.textAlign='left';}
      if(pausedRef.current){b.fillStyle='rgba(4,4,5,.72)';b.fillRect(0,0,W,VIEW_H);b.textAlign='center';b.fillStyle='#eee';b.font='bold 16px monospace';b.fillText(text.pause,W/2,72);b.textAlign='left';}
      if(g.status==='won'||g.status==='lost'){b.fillStyle='rgba(0,0,0,.72)';b.fillRect(0,0,W,VIEW_H);b.textAlign='center';b.fillStyle=g.status==='won'?'#ffe1a4':'#e45b49';b.font='bold 13px monospace';b.fillText(g.status==='won'?text.win:text.lose,W/2,70);b.font='7px monospace';b.fillStyle='#fff';b.fillText(g.status==='won'?text.boss:`${text.health}: 0`,W/2,84);b.textAlign='left';}
      ctx.imageSmoothingEnabled=false;ctx.drawImage(buffer,0,0,canvas.width,canvas.height);
      hudTimer+=dt;if(hudTimer>.12){hudTimer=0;const boss=g.enemies.find(e=>e.kind==='keeper');setHud({health:Math.ceil(g.health),armor:Math.ceil(g.armor),ammo:g.ammo,score:g.score,status:g.status,bossHp:boss?.alive?Math.ceil(100*boss.hp/boss.maxHp):0});}
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
  },[fire,begin,runToken]);

  useEffect(()=>{setTouchVisible(controlMode==='touch'||(typeof navigator!=='undefined'&&navigator.maxTouchPoints>0));},[controlMode]);
  const setMove=(key:keyof InputState,value:number)=>{inputRef.current[key]=value as never;};
  const pointerButton=(key:keyof InputState,value:number)=>({onPointerDown:(e:React.PointerEvent)=>{e.preventDefault();(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);setMove(key,value);},onPointerUp:()=>setMove(key,0),onPointerCancel:()=>setMove(key,0),onPointerLeave:()=>setMove(key,0)});
  const textControls=<div className="flex items-center gap-2 text-[9px] sm:text-[10px] tracking-wide text-amber-100/75"><span>WASD / ↑↓ andar</span><span>←→ virar</span><span>ESPAÇO disparar</span><span>SHIFT correr</span></div>;

  return <div className="w-full h-[100dvh] bg-[#100d0c] text-zinc-100 flex flex-col items-center justify-center p-2 sm:p-4 gap-2 select-none overflow-hidden">
    <div className="w-full max-w-5xl flex items-center justify-between gap-2"><button onClick={onBack} className="min-h-10 px-3 border border-[#57473c] bg-[#201a18] flex items-center gap-2 text-xs"><ArrowLeft size={15}/>Voltar</button><div className="font-mono text-[10px] sm:text-sm text-amber-100 tracking-[.18em]">CRISHDOOM <span className="text-red-400">·</span> {text.subtitle}</div><button onClick={()=>setPaused(v=>!v)} disabled={hud.status!=='playing'} className="min-h-10 px-3 border border-[#57473c] bg-[#201a18] disabled:opacity-40"><Pause size={16}/></button></div>
    <div className="relative w-full max-w-5xl flex justify-center min-h-0">
      <canvas ref={canvasRef} width={W} height={H} onPointerDown={e=>{if(e.pointerType==='mouse'&&e.button===0){if(gameRef.current.status==='intro')begin();else fire();}else if(gameRef.current.status==='intro')begin();}} onContextMenu={e=>{e.preventDefault();fire();}} className="w-full max-h-[calc(100dvh-145px)] aspect-[8/5] border-[3px] border-[#746250] shadow-[0_0_32px_#a4442544] [image-rendering:pixelated] touch-none" />
      <div className="absolute left-3 top-2 flex gap-3 text-[9px] font-bold font-mono text-red-200 bg-black/45 px-2 py-1"><span><Skull size={11} className="inline mr-1"/>{hud.score}</span><span><Target size={11} className="inline mr-1"/>{text.objective}</span></div>
      {hud.bossHp>0&&<div className="absolute top-6 left-1/4 right-1/4 h-2 bg-black/80 border border-red-900"><div className="h-full bg-red-600" style={{width:`${hud.bossHp}%`}}/></div>}
      {paused&&<div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 gap-3"><h2 className="font-mono text-xl">{pauseLabel}</h2><button onClick={()=>setPaused(false)} className="px-6 py-2 bg-red-900 border border-red-400">{resumeLabel}</button><button onClick={reset} className="px-6 py-2 bg-zinc-800 border border-zinc-500"><RotateCcw size={14} className="inline mr-2"/>{text.restart}</button><button onClick={onBack} className="px-6 py-2 bg-zinc-900 border border-zinc-600">Voltar</button></div>}
      {(hud.status==='won'||hud.status==='lost')&&<div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 gap-3"><h2 className="font-mono text-xl font-black text-amber-100">{hud.status==='won'?text.win:text.lose}</h2><button onClick={reset} className="px-5 py-2 bg-red-900 border border-red-400 font-bold"><RotateCcw size={14} className="inline mr-2"/>{text.restart}</button></div>}
    </div>
    {!touchVisible&&<div className="w-full max-w-5xl flex items-center justify-between">{textControls}<span className="text-[9px] text-zinc-500">PC · GAMEPAD · TOQUE</span></div>}
    {touchVisible&&<div className="w-full max-w-xl flex items-center justify-between gap-2">
      <div className="grid grid-cols-3 grid-rows-2 gap-1"><span/><button {...pointerButton('forward',1)} className="h-10 w-12 bg-[#352a25] border border-[#8e7158]">▲</button><span/><button {...pointerButton('turn',-1)} className="h-10 w-12 bg-[#352a25] border border-[#8e7158]">◀</button><button {...pointerButton('forward',-1)} className="h-10 w-12 bg-[#352a25] border border-[#8e7158]">▼</button><button {...pointerButton('turn',1)} className="h-10 w-12 bg-[#352a25] border border-[#8e7158]">▶</button></div>
      <button {...pointerButton('fire',1)} onPointerDown={e=>{e.preventDefault();(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);if(gameRef.current.status==='intro')begin();setMove('fire',1);}} className="h-14 px-6 bg-red-900 border-2 border-red-400 text-xs font-black tracking-widest shadow-lg">{text.shoot}</button>
      <div className="flex flex-col gap-1"><button {...pointerButton('strafe',-1)} className="h-8 w-14 bg-[#352a25] border border-[#8e7158] text-xs">STR ◀</button><button {...pointerButton('strafe',1)} className="h-8 w-14 bg-[#352a25] border border-[#8e7158] text-xs">STR ▶</button></div>
    </div>}
  </div>;
}

function pickupSprite(kind:Pickup['kind']):HTMLCanvasElement {
  const cached=pickupSpriteCache[kind];if(cached)return cached;
  const c=document.createElement('canvas');c.width=16;c.height=20;const x=c.getContext('2d')!;const color=kind==='health'?'#d53d35':kind==='ammo'?'#d5b14a':'#4e8cbb';
  x.fillStyle='rgba(0,0,0,.35)';x.fillRect(2,18,12,2);x.fillStyle=color;x.fillRect(3,3,10,13);x.fillStyle='#f3e5b2';x.fillRect(6,1,4,3);x.fillStyle='#2b2222';x.fillRect(5,7,2,2);x.fillRect(9,7,2,2);pickupSpriteCache[kind]=c;return c;
}

function drawShotgun(c:CanvasRenderingContext2D,g:GameState){
  c.save();
  c.scale(RENDER_SCALE, RENDER_SCALE);
  const bob=Math.sin(g.bob)*2, x=150, y=116+bob;
  if(g.flash>0){c.fillStyle='#fff3b0';c.fillRect(x+4,y-19,20,14);c.fillStyle='#ff8b32';c.fillRect(x+8,y-26,12,12);c.fillStyle='#fff9d4';c.fillRect(x+11,y-28,6,8);}
  c.fillStyle='#18191a';c.fillRect(x+4,y+4,22,31);c.fillStyle='#57534a';c.fillRect(x+7,y-4,16,22);c.fillStyle='#242528';c.fillRect(x+9,y-16,12,19);c.fillStyle='#9c9278';c.fillRect(x+11,y-19,8,5);c.fillStyle='#111214';c.fillRect(x+12,y-16,3,14);c.fillRect(x+17,y-16,3,14);c.fillStyle='#78634b';c.fillRect(x+5,y+21,7,15);c.fillStyle='#a38a65';c.fillRect(x+6,y+20,5,2);c.fillStyle='#343437';c.fillRect(x+19,y+20,5,14);c.fillStyle='#bba477';c.fillRect(x+8,y+5,13,3);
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
  c.fillStyle='#aeb2ae';c.fillRect(239,logicalHudY+11,2,33);c.font='bold 6px monospace';c.textAlign='left';c.fillStyle='#dfd8b7';c.fillText('BUL',246,logicalHudY+17);c.fillText('SHELL',246,logicalHudY+25);c.fillText('ROCK',246,logicalHudY+33);c.fillText('CELL',246,logicalHudY+41);c.fillStyle='#f0d27c';c.fillText(`${String(g.ammo).padStart(3,'0')}/200`,276,logicalHudY+17);c.fillText('048/050',276,logicalHudY+25);c.fillText('000/050',276,logicalHudY+33);c.fillText('000/300',276,logicalHudY+41);
  c.textAlign='left';
  c.restore();
}
