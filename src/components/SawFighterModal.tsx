import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Shield, Sparkles, Swords } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { Difficulty, Gender, Language } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { getActiveGamepad } from '../utils/gamepad';

interface FighterCopy {
  title: string;
  subtitle: string;
  janitorName: string;
  roundLabel: string;
  finalRoundLabel: string;
  fightAnnounce: string;
  koAnnounce: string;
  youWinMatch: string;
  youLoseMatch: string;
  retryFight: string;
  controlsHint: string;
  punchBtn: string;
  kickBtn: string;
  specialBtn: string;
  blockBtn: string;
  jumpBtn: string;
}

const FIGHTER_COPY: Record<Language, FighterCopy> = {
  'pt-PT': {
    title: 'CONFRONTO FINAL · S. JULIÃO',
    subtitle: 'O Assassino foi desmascarado — derrota o Zelador em combate 2D!',
    janitorName: 'O ZELADOR',
    roundLabel: 'ROUND',
    finalRoundLabel: 'ROUND FINAL',
    fightAnnounce: 'LUTEM!',
    koAnnounce: 'K.O.!',
    youWinMatch: 'VITÓRIA! O ZELADOR FOI PRESO!',
    youLoseMatch: 'FOSTE DERROTADO PELO ZELADOR',
    retryFight: 'Tentar Luta Novamente',
    controlsHint: 'A/D Mover · duplo toque para arrancar · W Saltar · S Defender · J Soco · K Chute · L Especial (50%+)',
    punchBtn: 'SOCO',
    kickBtn: 'CHUTE',
    specialBtn: 'ESPECIAL',
    blockBtn: 'DEFESA',
    jumpBtn: 'SALTO',
  },
  'pt-BR': {
    title: 'CONFRONTO FINAL · S. JULIÃO',
    subtitle: 'O Assassino foi desmascarado — derrote o Zelador em combate 2D!',
    janitorName: 'O ZELADOR',
    roundLabel: 'ROUND',
    finalRoundLabel: 'ROUND FINAL',
    fightAnnounce: 'LUTEM!',
    koAnnounce: 'K.O.!',
    youWinMatch: 'VITÓRIA! O ZELADOR FOI PRESO!',
    youLoseMatch: 'VOCÊ FOI DERROTADO PELO ZELADOR',
    retryFight: 'Tentar Luta Novamente',
    controlsHint: 'A/D Mover · toque duplo para arrancar · W Pular · S Defender · J Soco · K Chute · L Especial (50%+)',
    punchBtn: 'SOCO',
    kickBtn: 'CHUTE',
    specialBtn: 'ESPECIAL',
    blockBtn: 'DEFESA',
    jumpBtn: 'PULO',
  },
  es: {
    title: 'DUELO FINAL · S. JULIÃO',
    subtitle: '¡El Asesino fue desenmascarado — derrota al Conserje en combate 2D!',
    janitorName: 'EL CONSERJE',
    roundLabel: 'ROUND',
    finalRoundLabel: 'ROUND FINAL',
    fightAnnounce: '¡A LUCHAR!',
    koAnnounce: 'K.O.!',
    youWinMatch: '¡VICTORIA! ¡EL CONSERJE FUE ARRESTADO!',
    youLoseMatch: 'FUISTE DERROTADO POR EL CONSERJE',
    retryFight: 'Reintentar Combate',
    controlsHint: 'A/D Mover · doble toque para avanzar rápido · W Saltar · S Bloquear · J Puño · K Patada · L Especial (50%+)',
    punchBtn: 'PUÑO',
    kickBtn: 'PATADA',
    specialBtn: 'ESPECIAL',
    blockBtn: 'DEFENSA',
    jumpBtn: 'SALTO',
  },
  fr: {
    title: 'DUEL FINAL · S. JULIÃO',
    subtitle: 'Le Tueur est démasqué — battez le Concierge en combat 2D !',
    janitorName: 'LE CONCIERGE',
    roundLabel: 'ROUND',
    finalRoundLabel: 'ROUND FINAL',
    fightAnnounce: 'COMBAT !',
    koAnnounce: 'K.O. !',
    youWinMatch: 'VICTOIRE ! LE CONCIERGE EST ARRÊTÉ !',
    youLoseMatch: 'VOUS AVEZ ÉTÉ VAINCU PAR LE CONCIERGE',
    retryFight: 'Rejouer le Combat',
    controlsHint: 'A/D Bouger · double impulsion pour foncer · W Sauter · S Parer · J Poing · K Pied · L Spécial (50%+)',
    punchBtn: 'POING',
    kickBtn: 'PIED',
    specialBtn: 'SPÉCIAL',
    blockBtn: 'GARDE',
    jumpBtn: 'SAUT',
  },
  en: {
    title: 'FINAL SHOWDOWN · S. JULIÃO',
    subtitle: 'The Killer is unmasked — defeat the School Janitor in 2D combat!',
    janitorName: 'THE JANITOR',
    roundLabel: 'ROUND',
    finalRoundLabel: 'FINAL ROUND',
    fightAnnounce: 'FIGHT!',
    koAnnounce: 'K.O.!',
    youWinMatch: 'VICTORY! THE JANITOR IS ARRESTED!',
    youLoseMatch: 'DEFEATED BY THE JANITOR',
    retryFight: 'Retry Fight',
    controlsHint: 'A/D Move · double-tap to dash · W Jump · S Block · J Punch · K Kick · L Special (50%+)',
    punchBtn: 'PUNCH',
    kickBtn: 'KICK',
    specialBtn: 'SPECIAL',
    blockBtn: 'GUARD',
    jumpBtn: 'JUMP',
  },
  it: {
    title: 'SCONTRO FINALE · S. JULIÃO',
    subtitle: 'L’Assassino è smascherato — sconfiggi il Bidello in combattimento 2D!',
    janitorName: 'IL BIDELLO',
    roundLabel: 'ROUND',
    finalRoundLabel: 'ROUND FINALE',
    fightAnnounce: 'COMBATTETE!',
    koAnnounce: 'K.O.!',
    youWinMatch: 'VITTORIA! IL BIDELLO È STATO ARRESTATO!',
    youLoseMatch: 'SCONFITTO DAL BIDELLO',
    retryFight: 'Riprova Scontro',
    controlsHint: 'A/D Muovi · doppio tocco per scattare · W Salta · S Para · J Pugno · K Calcio · L Speciale (50%+)',
    punchBtn: 'PUGNO',
    kickBtn: 'CALCIO',
    specialBtn: 'SPECIALE',
    blockBtn: 'PARATA',
    jumpBtn: 'SALTO',
  },
  'zh-CN': {
    title: '终极对决 · 圣若昂中学',
    subtitle: '真凶身份揭晓——在 2D 格斗中击败校工！',
    janitorName: '校工（真凶）',
    roundLabel: '回合',
    finalRoundLabel: '最终回合',
    fightAnnounce: '开始战斗！',
    koAnnounce: 'K.O.！',
    youWinMatch: '胜利！校工已被警方逮捕！',
    youLoseMatch: '你被校工击败了',
    retryFight: '重新挑战',
    controlsHint: 'A/D 移动 · 双击方向冲刺 · W 跳跃 · S 防御 · J 轻拳 · K 重踢 · L 必杀技（50%+）',
    punchBtn: '拳击',
    kickBtn: '重踢',
    specialBtn: '必杀',
    blockBtn: '防御',
    jumpBtn: '跳跃',
  },
};

interface SawFighterModalProps {
  language: Language;
  playerName: string;
  gender: Gender;
  difficulty: Difficulty;
  onVictory: () => void;
  onDefeat: () => void;
}

type FighterStateKind =
  | 'idle'
  | 'walk'
  | 'dash'
  | 'jump'
  | 'block'
  | 'punch'
  | 'kick'
  | 'special'
  | 'hit'
  | 'ko';

interface FighterUnit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  superMeter: number;
  state: FighterStateKind;
  stateTimer: number;
  hitRegistered: boolean;
  flashTimer: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  owner: 'player' | 'boss';
  dmg: number;
  life: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

const ARENA_W = 860;
const ARENA_H = 400;
// Render at 2x the logical canvas resolution for sharper HD presentation on
// high-density screens while keeping combat physics and layout coordinates unchanged.
const ARENA_RENDER_SCALE = 2;
const GROUND_Y = 330;

export const SawFighterModal: React.FC<SawFighterModalProps> = ({
  language,
  playerName,
  gender,
  difficulty,
  onVictory,
  onDefeat,
}) => {
  const copy = FIGHTER_COPY[language] ?? FIGHTER_COPY['pt-PT'];
  const { layout } = useViewportLayout();
  const ds = useDualScreen();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const touchRef = useRef({
    left: false,
    right: false,
    jump: false,
    block: false,
    punch: false,
    kick: false,
    special: false,
  });

  const [matchStatus, setMatchStatus] = useState<'active' | 'won' | 'lost'>('active');
  const [fightKey, setFightKey] = useState(0);
  const [hudState, setHudState] = useState({
    pHp: 120,
    pMaxHp: 120,
    pSuper: 40,
    bHp: 135,
    bMaxHp: 135,
    bSuper: 0,
    pWins: 0,
    bWins: 0,
    round: 1,
    timer: 99,
    banner: `${copy.roundLabel} 1 · ${copy.fightAnnounce}`,
    combo: 0,
  });

  const triggerAction = useCallback((action: 'punch' | 'kick' | 'special' | 'jump') => {
    touchRef.current[action] = true;
    window.setTimeout(() => {
      touchRef.current[action] = false;
    }, 90);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => {
      keysRef.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Keep all fighter positions in logical arena units, but paint into a 2x
    // backing store so sprites, particles, and HUD artwork stay crisp on HD displays.
    canvas.width = ARENA_W * ARENA_RENDER_SCALE;
    canvas.height = ARENA_H * ARENA_RENDER_SCALE;
    ctx.scale(ARENA_RENDER_SCALE, ARENA_RENDER_SCALE);

    const bossMaxHp = difficulty === 'nightmare' ? 160 : difficulty === 'hard' ? 145 : 130;
    const bossDmgScale = difficulty === 'nightmare' ? 1.25 : difficulty === 'hard' ? 1.12 : 1.0;

    const createPlayer = (): FighterUnit => ({
      x: 200,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: 120,
      maxHp: 120,
      superMeter: 40,
      state: 'idle',
      stateTimer: 0,
      hitRegistered: false,
      flashTimer: 0,
    });

    const createBoss = (): FighterUnit => ({
      x: 660,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: bossMaxHp,
      maxHp: bossMaxHp,
      superMeter: 0,
      state: 'idle',
      stateTimer: 0,
      hitRegistered: false,
      flashTimer: 0,
    });

    let player = createPlayer();
    let boss = createBoss();
    let projectiles: Projectile[] = [];
    let sparks: Spark[] = [];
    let round = 1;
    let pWins = 0;
    let bWins = 0;
    let roundTimer = 99;
    let introLock = 1.1;
    let roundEndDelay = 0;
    let roundResolved = false;
    let matchDone = false;
    let banner = `${copy.roundLabel} 1 · ${copy.fightAnnounce}`;
    let combo = 0;
    let comboTimer = 0;
    let shakeTimer = 0;
    let aiCooldown = 0.7;
    let dashCooldown = 0;
    let lastDashTapLeft = Number.NEGATIVE_INFINITY;
    let lastDashTapRight = Number.NEGATIVE_INFINITY;
    let prevMoveLeft = false;
    let prevMoveRight = false;
    let prevPunchPressed = false;
    let prevKickPressed = false;
    let prevSpecialPressed = false;
    let prevTime = performance.now();
    let rafId = 0;
    let victoryTimer = 0;
    let lastHudSync = 0;

    soundEngine.playFightSpecial();

    const addSparks = (x: number, y: number, color: string, count = 10) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 210;
        sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          life: 0.25 + Math.random() * 0.2,
          color,
          size: 2.5 + Math.random() * 3.5,
        });
      }
    };

    const startNextRound = () => {
      round += 1;
      player = createPlayer();
      boss = createBoss();
      projectiles = [];
      sparks = [];
      roundTimer = 99;
      introLock = 1.05;
      roundResolved = false;
      combo = 0;
      aiCooldown = 0.65;
      banner = `${round >= 3 ? copy.finalRoundLabel : `${copy.roundLabel} ${round}`} · ${copy.fightAnnounce}`;
      soundEngine.playFightSpecial();
    };

    const drawFighter = (u: FighterUnit, isBoss: boolean, timeSec: number) => {
      ctx.save();
      ctx.translate(u.x, u.y);
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.beginPath();
      ctx.ellipse(0, 3, isBoss ? 35 : 31, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.scale(u.facing, 1);
      if (u.state === 'ko') { ctx.translate(0, -12); ctx.rotate(-Math.PI / 2); }
      if (u.state === 'dash') {
        const trailAlpha = Math.min(0.5, Math.max(0.12, u.stateTimer * 2.8));
        ctx.strokeStyle = isBoss ? `rgba(248,113,113,${trailAlpha})` : `rgba(125,211,252,${trailAlpha})`;
        ctx.lineWidth = 3;
        for (let streak = 0; streak < 3; streak++) {
          const y = -20 - streak * 14;
          ctx.beginPath();
          ctx.moveTo(-28 - streak * 7, y);
          ctx.lineTo(-48 - streak * 9, y - 2);
          ctx.stroke();
        }
      }

      const bob = u.state === 'idle' ? Math.sin(timeSec * 5.8) * 1.8 : u.state === 'dash' ? Math.sin(timeSec * 42) * 1.2 : 0;
      const stride = u.state === 'walk' || u.state === 'dash' ? Math.sin(timeSec * (u.state === 'dash' ? 34 : 15)) * (u.state === 'dash' ? 12 : 8) : 0;
      const hitFlash = u.flashTimer > 0 && Math.floor(u.flashTimer * 28) % 2 === 0;
      const skinTop = isBoss ? '#e2c9b8' : '#f4d2b8';
      const skinShade = isBoss ? '#8c6a60' : '#a76f5f';
      const suitTop = isBoss ? '#475569' : gender === 'female' ? '#6366a1' : '#3b82f6';
      const suitShade = isBoss ? '#111827' : gender === 'female' ? '#1e1b4b' : '#172554';
      const limb = (x1: number, y1: number, x2: number, y2: number, width: number, color: string | CanvasGradient, highlight: string | CanvasGradient) => {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = highlight;
        ctx.lineWidth = Math.max(1.4, width * 0.22);
        ctx.beginPath(); ctx.moveTo(x1 - width * 0.19, y1); ctx.lineTo(x2 - width * 0.19, y2); ctx.stroke();
      };
      const roundedBox = (x: number, y: number, w: number, h: number, r: number) => {
        ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
      };

      // Rear leg and back arm are painted first for a layered, readable fighting stance.
      const trouserGrad = ctx.createLinearGradient(-20, -35, 20, 0);
      trouserGrad.addColorStop(0, isBoss ? '#334155' : '#1e293b');
      trouserGrad.addColorStop(0.55, isBoss ? '#111827' : '#172554');
      trouserGrad.addColorStop(1, '#080b12');
      limb(-7, -35 + bob, -15 - stride * 0.55, -2, 15, trouserGrad, 'rgba(203,213,225,.22)');
      limb(-9, -68 + bob, -25, -49 + bob, 10, isBoss ? '#334155' : '#263b66', 'rgba(255,255,255,.18)');
      roundedBox(-27, -54 + bob, 10, 12, 4);

      // Shoes, shin highlights and fabric seams.
      const shoeGrad = ctx.createLinearGradient(-10, 0, 16, 0);
      shoeGrad.addColorStop(0, '#111827'); shoeGrad.addColorStop(.6, '#374151'); shoeGrad.addColorStop(1, '#090b10');
      ctx.fillStyle = shoeGrad;
      ctx.beginPath(); ctx.moveTo(-23 - stride * .25, -5); ctx.lineTo(-7 - stride * .25, -5); ctx.lineTo(-1 - stride * .25, 1); ctx.quadraticCurveTo(-10 - stride * .25, 6, -27 - stride * .25, 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(226,232,240,.34)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-19, -3); ctx.lineTo(-7, -3); ctx.stroke();

      // Forward leg (extends into a proper kick pose).
      if (u.state === 'kick') {
        limb(7, -35 + bob, 39, -40, 15, trouserGrad, 'rgba(203,213,225,.25)');
        limb(35, -40, 51, -41, 10, skinTop, 'rgba(255,255,255,.25)');
        ctx.fillStyle = shoeGrad; roundedBox(46, -47, 19, 12, 5);
      } else {
        limb(7, -35 + bob, 13 + stride * .55, -2, 15, trouserGrad, 'rgba(203,213,225,.25)');
        ctx.fillStyle = shoeGrad; roundedBox(7 + stride * .55, -5, 24, 8, 4);
        ctx.strokeStyle = 'rgba(226,232,240,.32)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(12 + stride * .55, -3); ctx.lineTo(26 + stride * .55, -3); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(226,232,240,.22)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-13, -29 + bob); ctx.lineTo(-17 - stride * .4, -8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7, -29 + bob); ctx.lineTo(11 + stride * .4, -8); ctx.stroke();

      // Sculpted uniform silhouette with cloth shading and directional highlights.
      const coat = ctx.createLinearGradient(-18, -77, 17, -36);
      coat.addColorStop(0, hitFlash ? '#fff' : suitTop);
      coat.addColorStop(.48, hitFlash ? '#ddd' : isBoss ? '#7f1d1d' : suitTop);
      coat.addColorStop(1, hitFlash ? '#aaa' : suitShade);
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.moveTo(-11, -75 + bob); ctx.quadraticCurveTo(-19, -73 + bob, -20, -63 + bob);
      ctx.lineTo(-16, -40 + bob); ctx.quadraticCurveTo(0, -33 + bob, 16, -40 + bob);
      ctx.lineTo(20, -64 + bob); ctx.quadraticCurveTo(18, -73 + bob, 10, -75 + bob);
      ctx.lineTo(5, -78 + bob); ctx.lineTo(-6, -78 + bob); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = hitFlash ? '#fff' : 'rgba(226,232,240,.42)'; ctx.lineWidth = 1.5; ctx.stroke();
      // Collar, lapels, seam lines and the character's signature uniform details.
      ctx.fillStyle = isBoss ? '#cbd5e1' : '#e2e8f0';
      ctx.beginPath(); ctx.moveTo(-8, -74 + bob); ctx.lineTo(0, -63 + bob); ctx.lineTo(7, -75 + bob); ctx.lineTo(2, -78 + bob); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-13, -65 + bob); ctx.lineTo(-9, -42 + bob); ctx.moveTo(12, -65 + bob); ctx.lineTo(9, -43 + bob); ctx.stroke();
      if (isBoss) {
        ctx.fillStyle = '#1f2937'; roundedBox(-11, -72 + bob, 6, 31, 2); roundedBox(5, -72 + bob, 6, 31, 2);
        ctx.fillStyle = '#d6a951'; roundedBox(-2, -56 + bob, 9, 5, 1);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(-14, -46 + bob, 4, .2, Math.PI * 1.8); ctx.stroke();
      } else {
        ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.moveTo(-2, -67 + bob); ctx.lineTo(5, -67 + bob); ctx.lineTo(7, -49 + bob); ctx.lineTo(2, -44 + bob); ctx.lineTo(-2, -50 + bob); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, -55 + bob, 1.6, 0, Math.PI * 2); ctx.fill();
      }

      // Front arm changes pose naturally with punch, guard, special and idle states.
      limb(12, -68 + bob, 24, -53 + bob, 10, hitFlash ? '#fff' : isBoss ? '#cbd5e1' : skinTop, 'rgba(255,255,255,.3)');
      let handX = 25, handY = -51 + bob;
      if (u.state === 'block') { handX = 11; handY = -85 + bob; }
      else if (u.state === 'punch') { handX = 45; handY = -67 + bob; }
      else if (u.state === 'special') { handX = 38; handY = -77 + bob; }
      limb(12, -67 + bob, handX, handY, 10, hitFlash ? '#fff' : isBoss ? '#94a3b8' : skinTop, 'rgba(255,255,255,.34)');
      ctx.fillStyle = isBoss ? '#303a48' : '#7f1d1d';
      ctx.beginPath(); ctx.arc(handX, handY, 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.48)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(handX - 1, handY - 1, 4.3, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
      if (u.state === 'block') {
        ctx.strokeStyle = 'rgba(56,189,248,.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(7, -65 + bob, 30, -Math.PI * .5, Math.PI * .5); ctx.stroke();
      }

      // Head, facial planes, eyes, hair and a worn janitor cap/headband.
      ctx.fillStyle = hitFlash ? '#fff' : skinTop;
      ctx.beginPath(); ctx.ellipse(0, -88 + bob, 11.2, 13.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = skinShade; ctx.globalAlpha = .45; ctx.beginPath(); ctx.ellipse(5, -86 + bob, 4, 8, -.15, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(58,35,35,.72)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-6, -89 + bob); ctx.lineTo(-2, -90 + bob); ctx.moveTo(3, -90 + bob); ctx.lineTo(7, -89 + bob); ctx.stroke();
      ctx.fillStyle = isBoss ? '#b91c1c' : '#111827'; ctx.beginPath(); ctx.arc(-3, -87 + bob, 1.25, 0, Math.PI * 2); ctx.arc(4, -87 + bob, 1.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(51,31,31,.85)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(0, -86 + bob); ctx.lineTo(-1, -81 + bob); ctx.lineTo(2, -81 + bob); ctx.stroke();
      ctx.strokeStyle = 'rgba(79,39,39,.8)'; ctx.beginPath(); ctx.moveTo(-3, -77 + bob); ctx.quadraticCurveTo(1, -75 + bob, 4, -78 + bob); ctx.stroke();
      if (isBoss) {
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.ellipse(0, -98 + bob, 12, 5, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillRect(-12, -99 + bob, 24, 4); ctx.fillRect(-2, -96 + bob, 19, 3);
        ctx.fillStyle = '#d6a951'; ctx.fillRect(1, -98 + bob, 4, 2);
        ctx.strokeStyle = '#374151'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-5, -81 + bob); ctx.quadraticCurveTo(0, -84 + bob, 6, -81 + bob); ctx.stroke();
      } else {
        ctx.fillStyle = gender === 'female' ? '#3f241c' : '#17191f';
        ctx.beginPath(); ctx.arc(-1, -91 + bob, 12, Math.PI, Math.PI * 2); ctx.fill();
        if (gender === 'female') { ctx.beginPath(); ctx.moveTo(-10, -90 + bob); ctx.quadraticCurveTo(-18, -75 + bob, -12, -67 + bob); ctx.lineTo(-7, -72 + bob); ctx.lineTo(-7, -89 + bob); ctx.fill(); }
        ctx.fillStyle = '#991b1b'; roundedBox(-11, -96 + bob, 22, 3, 1);
      }

      // Metal wrench/saw guard catches the light on the boss's attack frames.
      if (isBoss && (u.state === 'punch' || u.state === 'special')) {
        const metal = ctx.createLinearGradient(30, -78, 58, -67); metal.addColorStop(0, '#e2e8f0'); metal.addColorStop(.45, '#64748b'); metal.addColorStop(1, '#f8fafc');
        ctx.fillStyle = metal; ctx.fillRect(handX + 1, handY - 3, 22, 6);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(handX + 23, handY, 7, -.9, .9); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(handX + 23, handY - 7); ctx.lineTo(handX + 29, handY - 10); ctx.moveTo(handX + 23, handY + 7); ctx.lineTo(handX + 29, handY + 10); ctx.stroke();
      }
      ctx.restore();
    };

    const stepAndRender = (nowMs: number) => {
      const dt = Math.min(0.035, Math.max(0.008, (nowMs - prevTime) / 1000));
      prevTime = nowMs;
      const timeSec = nowMs / 1000;

      if (!matchDone) {
        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
        if (comboTimer > 0) {
          comboTimer -= dt;
          if (comboTimer <= 0) combo = 0;
        }

        if (introLock > 0) {
          introLock -= dt;
          if (introLock <= 0) banner = '';
        } else if (roundResolved) {
          roundEndDelay -= dt;
          if (roundEndDelay <= 0) {
            if (pWins >= 2) {
              matchDone = true;
              setMatchStatus('won');
              banner = copy.youWinMatch;
              soundEngine.playRpgVictory();
              victoryTimer = window.setTimeout(() => onVictory(), 1250);
            } else if (bWins >= 2) {
              matchDone = true;
              setMatchStatus('lost');
              banner = copy.youLoseMatch;
              soundEngine.playPainScream();
              onDefeat();
            } else {
              startNextRound();
            }
          }
        } else {
          // Active round
          roundTimer = Math.max(0, roundTimer - dt);

          const pad = getActiveGamepad();
          const ks = keysRef.current;
          const tc = touchRef.current;

          const gpLeft = !!(pad && ((pad.axes[0] ?? 0) < -0.35 || pad.buttons[14]?.pressed));
          const gpRight = !!(pad && ((pad.axes[0] ?? 0) > 0.35 || pad.buttons[15]?.pressed));
          const gpJump = !!(pad && ((pad.axes[1] ?? 0) < -0.5 || pad.buttons[12]?.pressed));
          const gpBlock = !!(pad && ((pad.axes[1] ?? 0) > 0.5 || pad.buttons[13]?.pressed || pad.buttons[4]?.pressed));
          const gpPunch = !!(pad && pad.buttons[0]?.pressed);
          const gpKick = !!(pad && pad.buttons[2]?.pressed);
          const gpSpecial = !!(pad && (pad.buttons[3]?.pressed || pad.buttons[5]?.pressed));

          const moveLeft = ks.has('KeyA') || ks.has('ArrowLeft') || tc.left || gpLeft;
          const moveRight = ks.has('KeyD') || ks.has('ArrowRight') || tc.right || gpRight;
          const wantJump = ks.has('KeyW') || ks.has('ArrowUp') || tc.jump || gpJump;
          const wantBlock = ks.has('KeyS') || ks.has('ArrowDown') || tc.block || gpBlock;
          const wantPunch = ks.has('KeyJ') || ks.has('KeyZ') || ks.has('Space') || tc.punch || gpPunch;
          const wantKick = ks.has('KeyK') || ks.has('KeyX') || tc.kick || gpKick;
          const wantSpecial = ks.has('KeyL') || ks.has('KeyC') || ks.has('Enter') || tc.special || gpSpecial;

          const punchEdge = wantPunch && !prevPunchPressed;
          const kickEdge = wantKick && !prevKickPressed;
          const specialEdge = wantSpecial && !prevSpecialPressed;
          const moveLeftEdge = moveLeft && !prevMoveLeft;
          const moveRightEdge = moveRight && !prevMoveRight;
          prevMoveLeft = moveLeft;
          prevMoveRight = moveRight;
          dashCooldown = Math.max(0, dashCooldown - dt);
          const dashLeft = moveLeftEdge && timeSec - lastDashTapLeft <= 0.24 && dashCooldown <= 0;
          const dashRight = moveRightEdge && timeSec - lastDashTapRight <= 0.24 && dashCooldown <= 0;
          if (moveLeftEdge) lastDashTapLeft = timeSec;
          if (moveRightEdge) lastDashTapRight = timeSec;
          prevPunchPressed = wantPunch;
          prevKickPressed = wantKick;
          prevSpecialPressed = wantSpecial;

          // Update player facing when neutral
          if (player.state === 'idle' || player.state === 'walk' || player.state === 'block') {
            player.facing = boss.x >= player.x ? 1 : -1;
          }

          // Player state machine
          if (player.flashTimer > 0) player.flashTimer = Math.max(0, player.flashTimer - dt);
          if (player.stateTimer > 0) {
            player.stateTimer -= dt;
            if (player.stateTimer <= 0 && player.state !== 'ko') {
              player.state = player.y < GROUND_Y ? 'jump' : 'idle';
              player.hitRegistered = false;
            }
          }

          const pBusy =
            player.state === 'punch' ||
            player.state === 'kick' ||
            player.state === 'special' ||
            player.state === 'dash' ||
            player.state === 'hit' ||
            player.state === 'ko';

          if (!pBusy) {
            if (specialEdge && player.superMeter >= 50) {
              player.superMeter -= 50;
              player.state = 'special';
              player.stateTimer = 0.36;
              player.vx = 0;
              soundEngine.playFightSpecial();
              projectiles.push({
                x: player.x + player.facing * 40,
                y: player.y - 68,
                vx: player.facing * 520,
                owner: 'player',
                dmg: 24,
                life: 1.6,
                color: '#38bdf8',
              });
            } else if (kickEdge) {
              player.state = 'kick';
              player.stateTimer = 0.32;
              player.hitRegistered = false;
              player.vx = player.facing * 75;
            } else if (punchEdge) {
              player.state = 'punch';
              player.stateTimer = 0.22;
              player.hitRegistered = false;
              player.vx = player.facing * 45;
            } else if ((dashLeft || dashRight) && player.y >= GROUND_Y) {
              const dashDirection = dashLeft ? -1 : 1;
              player.state = 'dash';
              player.stateTimer = 0.16;
              player.vx = dashDirection * 450;
              player.hitRegistered = false;
              dashCooldown = 0.42;
              addSparks(player.x - dashDirection * 22, player.y - 5, '#7dd3fc', 5);
            } else if (wantBlock && player.y >= GROUND_Y) {
              player.state = 'block';
              player.vx = 0;
            } else {
              let moveVx = 0;
              if (moveLeft) moveVx -= 255;
              if (moveRight) moveVx += 255;
              player.vx = moveVx;
              if (wantJump && player.y >= GROUND_Y) {
                player.vy = -520;
                player.state = 'jump';
              } else if (player.y >= GROUND_Y) {
                player.state = moveVx !== 0 ? 'walk' : 'idle';
              }
            }
          }

          // Boss AI
          if (boss.flashTimer > 0) boss.flashTimer = Math.max(0, boss.flashTimer - dt);
          if (boss.stateTimer > 0) {
            boss.stateTimer -= dt;
            if (boss.stateTimer <= 0 && boss.state !== 'ko') {
              boss.state = 'idle';
              boss.hitRegistered = false;
            }
          }

          const bBusy =
            boss.state === 'punch' ||
            boss.state === 'kick' ||
            boss.state === 'special' ||
            boss.state === 'hit' ||
            boss.state === 'ko';

          if (!bBusy) {
            boss.facing = player.x >= boss.x ? 1 : -1;
            const distX = Math.abs(player.x - boss.x);
            aiCooldown -= dt;

            if (aiCooldown <= 0) {
              const r = Math.random();
              if (distX < 92) {
                if (r < 0.48) {
                  boss.state = 'punch';
                  boss.stateTimer = 0.32;
                  boss.hitRegistered = false;
                  boss.vx = boss.facing * 50;
                  aiCooldown = difficulty === 'nightmare' ? 0.55 : 0.78;
                } else if (r < 0.82) {
                  boss.state = 'kick';
                  boss.stateTimer = 0.4;
                  boss.hitRegistered = false;
                  boss.vx = boss.facing * 80;
                  aiCooldown = difficulty === 'nightmare' ? 0.65 : 0.9;
                } else {
                  boss.state = 'block';
                  boss.stateTimer = 0.45;
                  boss.vx = 0;
                  aiCooldown = 0.6;
                }
              } else if (distX > 240 && r < 0.42) {
                boss.state = 'special';
                boss.stateTimer = 0.46;
                boss.vx = 0;
                soundEngine.playSawBuzz();
                projectiles.push({
                  x: boss.x + boss.facing * 42,
                  y: boss.y - 68,
                  vx: boss.facing * 410,
                  owner: 'boss',
                  dmg: Math.round(16 * bossDmgScale),
                  life: 1.8,
                  color: '#ef4444',
                });
                aiCooldown = difficulty === 'nightmare' ? 0.95 : 1.35;
              } else {
                boss.state = 'walk';
                boss.vx = boss.facing * (difficulty === 'nightmare' ? 215 : 178);
                aiCooldown = 0.25;
              }
            } else if (distX > 84) {
              boss.state = 'walk';
              boss.vx = boss.facing * (difficulty === 'nightmare' ? 205 : 170);
            } else {
              boss.state = 'idle';
              boss.vx = 0;
            }
          }

          // Physics integration
          [player, boss].forEach((u) => {
            u.x = Math.max(46, Math.min(ARENA_W - 46, u.x + u.vx * dt));
            u.y += u.vy * dt;
            if (u.y < GROUND_Y) {
              u.vy += 1280 * dt;
            } else {
              u.y = GROUND_Y;
              u.vy = 0;
            }
            if (u.state === 'hit') u.vx *= 0.88;
          });

          // Prevent overlapping bodies completely
          const dx = boss.x - player.x;
          if (Math.abs(dx) < 48 && Math.abs(boss.y - player.y) < 60) {
            const push = (48 - Math.abs(dx)) * 0.5;
            if (dx >= 0) {
              player.x = Math.max(46, player.x - push);
              boss.x = Math.min(ARENA_W - 46, boss.x + push);
            } else {
              player.x = Math.min(ARENA_W - 46, player.x + push);
              boss.x = Math.max(46, boss.x - push);
            }
          }

          // Melee hit detection
          const checkMelee = (attacker: FighterUnit, defender: FighterUnit, isPlayerAtk: boolean) => {
            if (
              (attacker.state !== 'punch' && attacker.state !== 'kick') ||
              attacker.hitRegistered
            ) {
              return;
            }
            const reach = attacker.state === 'kick' ? 92 : 76;
            const forward = (defender.x - attacker.x) * attacker.facing;
            if (forward > -10 && forward <= reach && Math.abs(defender.y - attacker.y) < 72) {
              attacker.hitRegistered = true;
              const rawDmg = attacker.state === 'kick' ? 16 : 10;
              const scaled = isPlayerAtk ? rawDmg : Math.round(rawDmg * bossDmgScale);
              const blocked = defender.state === 'block';
              const finalDmg = blocked ? Math.max(2, Math.round(scaled * 0.2)) : scaled;

              defender.hp = Math.max(0, defender.hp - finalDmg);
              defender.flashTimer = 0.18;
              defender.vx = attacker.facing * (blocked ? 90 : attacker.state === 'kick' ? 210 : 130);
              if (!blocked) {
                defender.state = 'hit';
                defender.stateTimer = 0.2;
                soundEngine.playFightHit(attacker.state === 'kick');
                shakeTimer = attacker.state === 'kick' ? 0.14 : 0.08;
              } else {
                soundEngine.playFightBlock();
              }

              if (isPlayerAtk) {
                player.superMeter = Math.min(100, player.superMeter + (blocked ? 8 : 16));
                if (!blocked) {
                  combo += 1;
                  comboTimer = 1.6;
                }
              } else {
                player.superMeter = Math.min(100, player.superMeter + 10);
              }
              addSparks(
                defender.x - attacker.facing * 12,
                defender.y - 66,
                blocked ? '#38bdf8' : '#fbbf24',
                blocked ? 6 : 12
              );
            }
          };

          checkMelee(player, boss, true);
          checkMelee(boss, player, false);

          // Projectiles update
          projectiles = projectiles.filter((p) => {
            p.x += p.vx * dt;
            p.life -= dt;
            if (p.life <= 0 || p.x < 0 || p.x > ARENA_W) return false;
            const target = p.owner === 'player' ? boss : player;
            if (Math.abs(p.x - target.x) < 28 && Math.abs(p.y - (target.y - 54)) < 50) {
              const blocked = target.state === 'block';
              const dealt = blocked ? Math.max(3, Math.round(p.dmg * 0.25)) : p.dmg;
              target.hp = Math.max(0, target.hp - dealt);
              target.flashTimer = 0.22;
              target.vx = (p.vx >= 0 ? 1 : -1) * 180;
              if (!blocked) {
                target.state = 'hit';
                target.stateTimer = 0.24;
                soundEngine.playFightHit(true);
                shakeTimer = 0.16;
                if (p.owner === 'player') {
                  combo += 1;
                  comboTimer = 1.6;
                }
              } else {
                soundEngine.playFightBlock();
              }
              addSparks(p.x, p.y, p.color, 14);
              return false;
            }
            return true;
          });

          // Check KO / Time Up
          if (boss.hp <= 0 || player.hp <= 0 || roundTimer <= 0) {
            roundResolved = true;
            roundEndDelay = 1.5;
            if (boss.hp <= 0 || (player.hp > 0 && roundTimer <= 0 && player.hp / player.maxHp >= boss.hp / boss.maxHp)) {
              boss.state = 'ko';
              pWins += 1;
              banner = copy.koAnnounce;
            } else {
              player.state = 'ko';
              bWins += 1;
              banner = copy.koAnnounce;
            }
            soundEngine.playFightKO();
            shakeTimer = 0.3;
          }
        }

        // Update sparks
        sparks = sparks.filter((s) => {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vy += 420 * dt;
          s.life -= dt;
          return s.life > 0;
        });
      }

      // Draw Arena
      ctx.save();
      if (shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }

      // Background wall & red siren pulses
      const bgGrad = ctx.createLinearGradient(0, 0, 0, ARENA_H);
      bgGrad.addColorStop(0, '#09060b');
      bgGrad.addColorStop(0.75, '#160b10');
      bgGrad.addColorStop(1, '#1e1419');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Layered industrial gym depth: steel uprights, dusty high windows and focused stage lights.
      const coolBeam = ctx.createRadialGradient(ARENA_W * 0.22, 90, 8, ARENA_W * 0.22, 90, 250);
      coolBeam.addColorStop(0, 'rgba(125,211,252,.19)');
      coolBeam.addColorStop(1, 'rgba(125,211,252,0)');
      ctx.fillStyle = coolBeam; ctx.fillRect(0, 0, ARENA_W, 290);
      const redBeam = ctx.createRadialGradient(ARENA_W * 0.78, 75, 6, ARENA_W * 0.78, 75, 240);
      redBeam.addColorStop(0, 'rgba(239,68,68,.2)'); redBeam.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = redBeam; ctx.fillRect(0, 0, ARENA_W, 290);
      [34, 286, 574, 826].forEach((x, i) => {
        const panel = ctx.createLinearGradient(x, 0, x + 11, 0);
        panel.addColorStop(0, '#10151c'); panel.addColorStop(.5, i % 2 ? '#34313a' : '#263340'); panel.addColorStop(1, '#080a0f');
        ctx.fillStyle = panel; ctx.fillRect(x, 0, 11, GROUND_Y - 18);
        ctx.fillStyle = 'rgba(148,163,184,.12)'; ctx.fillRect(x + 2, 40, 7, 96);
      });
      ctx.strokeStyle = 'rgba(148,163,184,.16)'; ctx.lineWidth = 1;
      for (let y = 54; y < GROUND_Y - 26; y += 44) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ARENA_W, y); ctx.stroke();
      }
      [126, ARENA_W - 126].forEach((x, i) => {
        ctx.fillStyle = i ? 'rgba(248,113,113,.5)' : 'rgba(186,230,253,.46)';
        ctx.shadowColor = i ? '#ef4444' : '#7dd3fc'; ctx.shadowBlur = 20;
        ctx.fillRect(x - 32, 26, 64, 5); ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x - 25, 27, 50, 1);
      });

      // Siren glow
      const pulse = 0.14 + Math.sin(timeSec * 5) * 0.08;
      ctx.fillStyle = `rgba(220, 38, 38, ${pulse})`;
      ctx.beginPath();
      ctx.arc(ARENA_W / 2, 120, 220, 0, Math.PI * 2);
      ctx.fill();

      // Hanging chains in background
      ctx.strokeStyle = 'rgba(113, 113, 122, 0.35)';
      ctx.lineWidth = 3;
      [90, 220, 640, 770].forEach((cx) => {
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, 220);
        ctx.stroke();
      });

      // Convincing old CRT monitor with glass reflection and a tiny puppet feed.
      const mx = ARENA_W / 2 - 56;
      const monitorShell = ctx.createLinearGradient(mx, 116, mx + 112, 180);
      monitorShell.addColorStop(0, '#39404a'); monitorShell.addColorStop(.18, '#171a20'); monitorShell.addColorStop(.82, '#0b0d12'); monitorShell.addColorStop(1, '#42404a');
      ctx.fillStyle = monitorShell; ctx.fillRect(mx, 116, 112, 70);
      ctx.strokeStyle = 'rgba(226,232,240,.46)'; ctx.lineWidth = 2; ctx.strokeRect(mx + 1, 117, 110, 68);
      const screen = ctx.createLinearGradient(0, 126, 0, 170);
      screen.addColorStop(0, '#12312c'); screen.addColorStop(.5, '#071916'); screen.addColorStop(1, '#020806');
      ctx.fillStyle = screen; ctx.fillRect(mx + 10, 124, 92, 48);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.4; ctx.strokeRect(mx + 10, 124, 92, 48);
      ctx.fillStyle = 'rgba(52,211,153,.16)';
      for (let y = 128; y < 169; y += 5) ctx.fillRect(mx + 12, y, 88, 1);
      ctx.fillStyle = 'rgba(226,232,240,.12)'; ctx.beginPath(); ctx.moveTo(mx + 13, 126); ctx.lineTo(mx + 49, 126); ctx.lineTo(mx + 24, 170); ctx.lineTo(mx + 13, 170); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4f4f5';
      ctx.beginPath();
      ctx.arc(ARENA_W / 2, 146, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(ARENA_W / 2 - 7, 150, 3.2, 0, Math.PI * 2);
      ctx.arc(ARENA_W / 2 + 7, 150, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Concrete workshop floor
      const floorGrad = ctx.createLinearGradient(0, GROUND_Y, 0, ARENA_H);
      floorGrad.addColorStop(0, '#30282a'); floorGrad.addColorStop(.22, '#1c1a20'); floorGrad.addColorStop(1, '#08090d');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, GROUND_Y, ARENA_W, ARENA_H - GROUND_Y);
      ctx.strokeStyle = 'rgba(148,163,184,.16)'; ctx.lineWidth = 1;
      for (let i = -4; i <= 12; i++) {
        ctx.beginPath(); ctx.moveTo(ARENA_W / 2 + i * 60, GROUND_Y); ctx.lineTo(ARENA_W / 2 + i * 125, ARENA_H); ctx.stroke();
      }
      for (let y = GROUND_Y + 15; y < ARENA_H; y += 18) {
        ctx.strokeStyle = `rgba(148,163,184,${0.1 - (y - GROUND_Y) * 0.00022})`;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ARENA_W, y); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(248,113,113,.82)'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 12; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(ARENA_W, GROUND_Y); ctx.stroke(); ctx.shadowBlur = 0;
      const floorGlow = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 45);
      floorGlow.addColorStop(0, 'rgba(239,68,68,.18)'); floorGlow.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = floorGlow; ctx.fillRect(0, GROUND_Y, ARENA_W, 45);

      // Draw fighters
      drawFighter(boss, true, timeSec);
      drawFighter(player, false, timeSec);

      // Draw projectiles
      projectiles.forEach((p) => {
        ctx.save();
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw sparks
      sparks.forEach((s) => {
        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.max(0, s.life * 2.5);
        ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
      });
      ctx.globalAlpha = 1;

      // Center Arcade Banner
      if (banner) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect(140, 145, ARENA_W - 280, 66);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.strokeRect(140, 145, ARENA_W - 280, 66);
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 26px Cinzel, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(banner, ARENA_W / 2, 187);
      }

      if (combo >= 2) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`COMBO x${combo}!`, 28, 125);
      }

      ctx.restore();

      if (nowMs - lastHudSync > 55) {
        lastHudSync = nowMs;
        setHudState({
          pHp: player.hp,
          pMaxHp: player.maxHp,
          pSuper: Math.round(player.superMeter),
          bHp: boss.hp,
          bMaxHp: boss.maxHp,
          bSuper: Math.round(boss.superMeter),
          pWins,
          bWins,
          round,
          timer: Math.ceil(roundTimer),
          banner,
          combo,
        });
      }

      rafId = requestAnimationFrame(stepAndRender);
    };

    rafId = requestAnimationFrame(stepAndRender);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(victoryTimer);
    };
  }, [
    copy.fightAnnounce,
    copy.finalRoundLabel,
    copy.koAnnounce,
    copy.roundLabel,
    copy.youLoseMatch,
    copy.youWinMatch,
    difficulty,
    fightKey,
    gender,
    onDefeat,
    onVictory,
  ]);

  const setHold = (key: 'left' | 'right' | 'block', val: boolean) => {
    touchRef.current[key] = val;
  };

  const pPct = Math.max(0, Math.min(100, (hudState.pHp / hudState.pMaxHp) * 100));
  const bPct = Math.max(0, Math.min(100, (hudState.bHp / hudState.bMaxHp) * 100));
  const maxW = layout === 'pc' && !ds.active ? 'max-w-4xl' : 'max-w-2xl';

  return (
    <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className={`w-full ${maxW} bg-[#09070b] border border-red-700/80 p-3 sm:p-5 space-y-2.5 text-zinc-100`}>
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#291b22] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <Swords className="w-5 h-5 text-red-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg text-[#f7efef] truncate">
                {copy.title}
              </h2>
              <p className="text-[11px] sm:text-xs text-zinc-400 truncate">{copy.subtitle}</p>
            </div>
          </div>
          <div className="text-[11px] font-mono-tabular text-amber-300">
            {copy.roundLabel} {hudState.round}/3
          </div>
        </div>

        {/* Classic Street Fighter HUD Bars */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
          {/* Player Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular">
              <span className="font-bold text-sky-300 truncate">{playerName}</span>
              <span className="text-amber-300">
                {'●'.repeat(hudState.pWins)}
                {'○'.repeat(Math.max(0, 2 - hudState.pWins))}
              </span>
            </div>
            <div className="h-4 bg-[#1a131b] border border-zinc-600 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-amber-500 to-yellow-400 transition-all duration-100"
                style={{ width: `${pPct}%` }}
              />
            </div>
            <div className="h-1.5 bg-[#121017] border border-sky-900/70 overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-all duration-100"
                style={{ width: `${hudState.pSuper}%` }}
              />
            </div>
          </div>

          {/* Center KO Timer */}
          <div className="px-2.5 py-1 bg-[#160d12] border border-amber-500/70 text-center font-mono-tabular">
            <div className="text-lg sm:text-2xl font-black text-amber-300 leading-none">
              {String(hudState.timer).padStart(2, '0')}
            </div>
          </div>

          {/* Boss Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular">
              <span className="text-red-300">
                {'●'.repeat(hudState.bWins)}
                {'○'.repeat(Math.max(0, 2 - hudState.bWins))}
              </span>
              <span className="font-bold text-red-400 truncate">{copy.janitorName}</span>
            </div>
            <div className="h-4 bg-[#1a131b] border border-zinc-600 overflow-hidden flex justify-end">
              <div
                className="h-full bg-gradient-to-l from-red-600 via-amber-500 to-yellow-400 transition-all duration-100"
                style={{ width: `${bPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 2D Canvas */}
        <div className="relative w-full aspect-[860/400] bg-black border border-[#302029] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={ARENA_W * ARENA_RENDER_SCALE}
            height={ARENA_H * ARENA_RENDER_SCALE}
            className="w-full h-full block"
            aria-label="High-definition 2D fighting arena"
          />

          {matchStatus === 'lost' && (
            <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-3 p-4">
              <div className="font-display text-xl sm:text-2xl text-red-300 text-center">
                {copy.youLoseMatch}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setMatchStatus('active');
                  setFightKey((k) => k + 1);
                }}
                className="min-h-[44px] px-5 py-2.5 bg-red-800 hover:bg-red-700 border border-red-400 text-sm font-semibold text-white flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{copy.retryFight}</span>
              </button>
            </div>
          )}
        </div>

        {/* Touch & On-Screen Arcade Controls + Desktop Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={() => setHold('left', true)}
              onPointerUp={() => setHold('left', false)}
              onPointerLeave={() => setHold('left', false)}
              className="min-w-[46px] min-h-[44px] px-3 bg-[#17131d] active:bg-zinc-700 border border-[#382d3f] text-sm font-bold cursor-pointer select-none"
            >
              ◀
            </button>
            <button
              type="button"
              onClick={() => triggerAction('jump')}
              className="min-h-[44px] px-3 bg-[#17131d] active:bg-zinc-700 border border-[#382d3f] text-xs font-semibold cursor-pointer select-none"
            >
              {copy.jumpBtn}
            </button>
            <button
              type="button"
              onPointerDown={() => setHold('block', true)}
              onPointerUp={() => setHold('block', false)}
              onPointerLeave={() => setHold('block', false)}
              className="min-h-[44px] px-3 bg-sky-950/60 active:bg-sky-800 border border-sky-700/70 text-xs font-semibold text-sky-200 flex items-center gap-1 cursor-pointer select-none"
            >
              <Shield className="w-3.5 h-3.5" />
              {copy.blockBtn}
            </button>
            <button
              type="button"
              onPointerDown={() => setHold('right', true)}
              onPointerUp={() => setHold('right', false)}
              onPointerLeave={() => setHold('right', false)}
              className="min-w-[46px] min-h-[44px] px-3 bg-[#17131d] active:bg-zinc-700 border border-[#382d3f] text-sm font-bold cursor-pointer select-none"
            >
              ▶
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => triggerAction('punch')}
              className="min-h-[44px] px-3.5 bg-amber-900/75 active:bg-amber-700 border border-amber-500/75 text-xs font-bold text-amber-100 cursor-pointer select-none"
            >
              {copy.punchBtn}
            </button>
            <button
              type="button"
              onClick={() => triggerAction('kick')}
              className="min-h-[44px] px-3.5 bg-red-900/80 active:bg-red-700 border border-red-500/80 text-xs font-bold text-red-100 cursor-pointer select-none"
            >
              {copy.kickBtn}
            </button>
            <button
              type="button"
              disabled={hudState.pSuper < 50}
              onClick={() => triggerAction('special')}
              className={`min-h-[44px] px-3.5 border text-xs font-bold flex items-center gap-1 cursor-pointer select-none ${
                hudState.pSuper >= 50
                  ? 'bg-sky-700 active:bg-sky-500 border-sky-300 text-white'
                  : 'bg-[#131117] border-[#2b2530] text-zinc-500 opacity-60 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {copy.specialBtn}
            </button>
          </div>
        </div>

        <div className="text-[11px] text-zinc-400 text-center font-mono-tabular">
          {copy.controlsHint}
        </div>
      </div>
    </div>
  );
};
