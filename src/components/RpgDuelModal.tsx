import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Coffee, Flame, Heart, Package, Shield, Sparkles, Sword, Zap } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { TranslationDict } from '../i18n/translations';
import { Difficulty, Gender, Language } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

type SpellId = 'light_yumo' | 'sacred_flame' | 'ancient_seal' | 'dawn_prayer';
type BattleItemId = 'medkit' | 'coffee' | 'charm';
type EnemyIntent = 'shadow_claw' | 'soul_drain' | 'dark_veil' | 'charging' | 'lethal_fury';
type SubMenu = 'root' | 'magic' | 'items';

interface FloatingPopup {
  id: number;
  target: 'player' | 'enemy';
  label: string;
  color: string;
  isCrit?: boolean;
  offsetX: number;
  offsetY: number;
}

interface RpgDuelModalProps {
  t: TranslationDict;
  language?: Language;
  playerName: string;
  gender: Gender;
  difficulty: Difficulty;
  onVictory: () => void;
  onDefeat: () => void;
}

interface AtbLocalizedCopy {
  atbLabel: string;
  readyBadge: string;
  limitLabel: string;
  limitReadyBtn: string;
  limitSub: string;
  btnItem: string;
  btnItemDesc: string;
  limitLog: string;
  critPrefix: string;
  enemyAtbLabel: string;
  items: Record<BattleItemId, { name: string; desc: string; log: string }>;
}

const ATB_COPY: Record<Language, AtbLocalizedCopy> = {
  'pt-PT': {
    atbLabel: 'ATB',
    readyBadge: 'PRONTO',
    limitLabel: 'LIMIT',
    limitReadyBtn: 'LIMIT BREAK: Juízo 1984',
    limitSub: '4 golpes purificadores críticos',
    btnItem: 'Item',
    btnItemDesc: 'Suprimentos da mochila',
    limitLog: 'LIMIT BREAK! 4 golpes solares dilaceram o Zelador de 1984 ({dmg} de dano)!',
    critPrefix: 'CRÍTICO! ',
    enemyAtbLabel: 'ATB Inimigo',
    items: {
      medkit: {
        name: 'Kit Médico',
        desc: 'Recupera +80 HP imediatamente.',
        log: 'Usaste Kit Médico (+{heal} HP)!',
      },
      coffee: {
        name: 'Café 1984',
        desc: '+30 MP e acelera a tua barra ATB (+40%).',
        log: 'Bebeste Café 1984 (+30 MP, ATB acelerada)!',
      },
      charm: {
        name: 'Talismã Solar',
        desc: '+45 HP, +18 MP e quebra o Véu Sombrio.',
        log: 'O Talismã Solar restaurou +{heal} HP e dissipou o véu!',
      },
    },
  },
  'pt-BR': {
    atbLabel: 'ATB',
    readyBadge: 'PRONTO',
    limitLabel: 'LIMIT',
    limitReadyBtn: 'LIMIT BREAK: Juízo 1984',
    limitSub: '4 golpes purificadores críticos',
    btnItem: 'Item',
    btnItemDesc: 'Suprimentos da mochila',
    limitLog: 'LIMIT BREAK! 4 golpes solares rasgam o Zelador de 1984 ({dmg} de dano)!',
    critPrefix: 'CRÍTICO! ',
    enemyAtbLabel: 'ATB Inimigo',
    items: {
      medkit: {
        name: 'Kit Médico',
        desc: 'Recupera +80 HP imediatamente.',
        log: 'Você usou Kit Médico (+{heal} HP)!',
      },
      coffee: {
        name: 'Café 1984',
        desc: '+30 MP e acelera sua barra ATB (+40%).',
        log: 'Você tomou Café 1984 (+30 MP, ATB acelerada)!',
      },
      charm: {
        name: 'Talismã Solar',
        desc: '+45 HP, +18 MP e quebra o Véu Sombrio.',
        log: 'O Talismã Solar restaurou +{heal} HP e dissipou o véu!',
      },
    },
  },
  es: {
    atbLabel: 'ATB',
    readyBadge: 'LISTO',
    limitLabel: 'LÍMITE',
    limitReadyBtn: 'LIMIT BREAK: Juicio 1984',
    limitSub: '4 cortes purificadores críticos',
    btnItem: 'Objeto',
    btnItemDesc: 'Suministros de mochila',
    limitLog: '¡LIMIT BREAK! ¡4 golpes solares hieren al Conserje de 1984 ({dmg} de daño)!',
    critPrefix: '¡CRÍTICO! ',
    enemyAtbLabel: 'ATB Enemigo',
    items: {
      medkit: {
        name: 'Botiquín',
        desc: 'Recupera +80 HP al instante.',
        log: '¡Usaste Botiquín (+{heal} HP)!',
      },
      coffee: {
        name: 'Café 1984',
        desc: '+30 MP y acelera tu barra ATB (+40%).',
        log: '¡Bebiste Café 1984 (+30 MP, ATB acelerada)!',
      },
      charm: {
        name: 'Talismán Solar',
        desc: '+45 HP, +18 MP y rompe el Velo Oscuro.',
        log: '¡El Talismán Solar restauró +{heal} HP y disipó el velo!',
      },
    },
  },
  fr: {
    atbLabel: 'ATB',
    readyBadge: 'PRÊT',
    limitLabel: 'LIMITE',
    limitReadyBtn: 'LIMIT BREAK : Jugement 1984',
    limitSub: '4 coups purificateurs critiques',
    btnItem: 'Objet',
    btnItemDesc: 'Provisions du sac',
    limitLog: 'LIMIT BREAK ! 4 coups solaires frappent le Concierge de 1984 ({dmg} dégâts) !',
    critPrefix: 'CRITIQUE ! ',
    enemyAtbLabel: 'ATB Ennemi',
    items: {
      medkit: {
        name: 'Kit Médical',
        desc: 'Restaure +80 PV immédiatement.',
        log: 'Kit Médical utilisé (+{heal} PV) !',
      },
      coffee: {
        name: 'Café 1984',
        desc: '+30 PM et booste votre jauge ATB (+40%).',
        log: 'Café 1984 bu (+30 PM, ATB accélérée) !',
      },
      charm: {
        name: 'Talisman Solaire',
        desc: '+45 PV, +18 PM et brise le Voile Noir.',
        log: 'Le Talisman restaure +{heal} PV et brise le voile !',
      },
    },
  },
  en: {
    atbLabel: 'ATB',
    readyBadge: 'READY',
    limitLabel: 'LIMIT',
    limitReadyBtn: 'LIMIT BREAK: Judgment 1984',
    limitSub: '4 critical purifying strikes',
    btnItem: 'Item',
    btnItemDesc: 'Backpack supplies',
    limitLog: 'LIMIT BREAK! 4 solar strikes cleave the 1984 Janitor ({dmg} damage)!',
    critPrefix: 'CRIT! ',
    enemyAtbLabel: 'Enemy ATB',
    items: {
      medkit: {
        name: 'Medkit',
        desc: 'Restores +80 HP instantly.',
        log: 'Used Medkit (+{heal} HP)!',
      },
      coffee: {
        name: '1984 Coffee',
        desc: '+30 MP and boosts your ATB gauge (+40%).',
        log: 'Drank 1984 Coffee (+30 MP, ATB surged)!',
      },
      charm: {
        name: 'Solar Charm',
        desc: '+45 HP, +18 MP and shatters Dark Veil.',
        log: 'Solar Charm restored +{heal} HP and shattered the veil!',
      },
    },
  },
  it: {
    atbLabel: 'ATB',
    readyBadge: 'PRONTO',
    limitLabel: 'LIMITE',
    limitReadyBtn: 'LIMIT BREAK: Giudizio 1984',
    limitSub: '4 fendenti purificatori critici',
    btnItem: 'Oggetto',
    btnItemDesc: 'Scorte nello zaino',
    limitLog: 'LIMIT BREAK! 4 colpi solari travolgono il Custode del 1984 ({dmg} danni)!',
    critPrefix: 'CRITICO! ',
    enemyAtbLabel: 'ATB Nemico',
    items: {
      medkit: {
        name: 'Kit Medico',
        desc: 'Ripristina subito +80 HP.',
        log: 'Kit Medico usato (+{heal} HP)!',
      },
      coffee: {
        name: 'Caffè 1984',
        desc: '+30 MP e accelera la barra ATB (+40%).',
        log: 'Hai bevuto Caffè 1984 (+30 MP, ATB rapida)!',
      },
      charm: {
        name: 'Talismano Solare',
        desc: '+45 HP, +18 MP e spezza il Velo Oscuro.',
        log: 'Il Talismano ripristina +{heal} HP e dissolve il velo!',
      },
    },
  },
  'zh-CN': {
    atbLabel: 'ATB',
    readyBadge: '就绪',
    limitLabel: '极限技',
    limitReadyBtn: '极限爆发：1984 审判',
    limitSub: '4 连净化暴击斩击',
    btnItem: '道具',
    btnItemDesc: '背包应急物资',
    limitLog: '极限爆发！四道圣光斩击重创 1984 门卫怨灵（造成 {dmg} 伤害）！',
    critPrefix: '暴击！',
    enemyAtbLabel: '敌方 ATB',
    items: {
      medkit: {
        name: '急救箱',
        desc: '立即恢复 +80 生命值。',
        log: '使用了急救箱（+{heal} HP）！',
      },
      coffee: {
        name: '1984 浓咖啡',
        desc: '恢复 +30 MP 并加速 ATB 槽（+40%）。',
        log: '喝下 1984 浓咖啡（+30 MP，ATB 提速）！',
      },
      charm: {
        name: '破晓护符',
        desc: '+45 HP、+18 MP 并驱散暗影帷幕。',
        log: '破晓护符恢复了 +{heal} HP 并击碎了帷幕！',
      },
    },
  },
};

const PLAYER_MAX_HP = 150;
const PLAYER_MAX_MP = 75;

function getEnemyMaxHp(diff: Difficulty): number {
  if (diff === 'nightmare') return 660;
  if (diff === 'hard') return 580;
  return 510;
}

function pickNextIntent(
  turn: number,
  bossHp: number,
  bossMaxHp: number,
  currentIntent: EnemyIntent,
  veilTurns: number
): EnemyIntent {
  if (currentIntent === 'charging') return 'lethal_fury';
  const enraged = bossHp <= bossMaxHp * 0.45;
  if (turn >= 2 && turn % (enraged ? 3 : 4) === 0) {
    return 'charging';
  }
  if (veilTurns <= 0 && turn % 3 === 1 && turn > 1) {
    return 'dark_veil';
  }
  if (bossHp < bossMaxHp * 0.85 && turn % 2 === 0) {
    return 'soul_drain';
  }
  return 'shadow_claw';
}

export const RpgDuelModal: React.FC<RpgDuelModalProps> = ({
  t,
  language = 'pt-PT',
  playerName,
  gender,
  difficulty,
  onVictory,
  onDefeat,
}) => {
  const rb = t.rpgBattle;
  const atbText = ATB_COPY[language] ?? ATB_COPY['pt-PT'];
  const enemyMaxHp = getEnemyMaxHp(difficulty);
  const dmgScale = difficulty === 'nightmare' ? 1.18 : difficulty === 'hard' ? 1.08 : 1;

  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [playerMp, setPlayerMp] = useState(PLAYER_MAX_MP);
  const [enemyHp, setEnemyHp] = useState(enemyMaxHp);
  const [turn, setTurn] = useState(1);
  const [outcome, setOutcome] = useState<'active' | 'won' | 'lost'>('active');
  const [subMenu, setSubMenu] = useState<SubMenu>('root');

  // Final Fantasy ATB & Limit Break gauges (0..100)
  const [heroAtb, setHeroAtb] = useState(72);
  const [bossAtb, setBossAtb] = useState(20);
  const [limitGauge, setLimitGauge] = useState(25);
  const [hasteTimer, setHasteTimer] = useState(0);

  const [guarding, setGuarding] = useState(false);
  const [counterFocus, setCounterFocus] = useState(false);
  const [veilTurns, setVeilTurns] = useState(0);
  const [burnTurns, setBurnTurns] = useState(0);
  const [enemyStunned, setEnemyStunned] = useState(false);
  const [enragedAnnounced, setEnragedAnnounced] = useState(false);
  const [flameCd, setFlameCd] = useState(0);
  const [sealCd, setSealCd] = useState(0);
  const [itemStock, setItemStock] = useState<Record<BattleItemId, number>>({
    medkit: 2,
    coffee: 2,
    charm: 1,
  });

  const [intent, setIntent] = useState<EnemyIntent>('shadow_claw');
  const [combatLog, setCombatLog] = useState<string>(rb.logs.battleStart);
  const [vfxType, setVfxType] = useState<
    'slash' | 'light' | 'flame' | 'seal' | 'heal' | 'limit' | 'enemy_hit' | null
  >(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const outcomeTimerRef = useRef<number | null>(null);
  const vfxTimerRef = useRef<number | null>(null);
  const popupIdRef = useRef(1);
  const actionPauseRef = useRef(0);

  const battleStateRef = useRef({
    playerHp: PLAYER_MAX_HP,
    playerMp: PLAYER_MAX_MP,
    enemyHp: enemyMaxHp,
    turn: 1,
    outcome: 'active' as 'active' | 'won' | 'lost',
    heroAtb: 72,
    bossAtb: 20,
    limitGauge: 25,
    hasteTimer: 0,
    guarding: false,
    counterFocus: false,
    veilTurns: 0,
    burnTurns: 0,
    enemyStunned: false,
    enragedAnnounced: false,
    flameCd: 0,
    sealCd: 0,
    intent: 'shadow_claw' as EnemyIntent,
    subMenu: 'root' as SubMenu,
  });

  battleStateRef.current.subMenu = subMenu;

  const { layout, isLandscapePhone, height } = useViewportLayout();
  const ds = useDualScreen();

  const heroReady = outcome === 'active' && heroAtb >= 100;

  useGamepadNav({
    active: heroReady,
    navKey: `${subMenu}-${limitGauge >= 100 ? 'lim' : 'std'}`,
    containerRef,
    onBack: subMenu !== 'root' ? () => setSubMenu('root') : undefined,
  });

  const spawnPopup = useCallback(
    (target: 'player' | 'enemy', label: string, color: string, isCrit = false) => {
      const id = popupIdRef.current++;
      const offsetX = Math.round((Math.random() - 0.5) * 34);
      const offsetY = Math.round((Math.random() - 0.5) * 14);
      setPopups((prev) => [...prev.slice(-6), { id, target, label, color, isCrit, offsetX, offsetY }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 900);
    },
    []
  );

  const flashVfx = useCallback(
    (type: NonNullable<typeof vfxType>) => {
      setVfxType(type);
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
      vfxTimerRef.current = window.setTimeout(() => {
        setVfxType(null);
      }, 560);
    },
    []
  );

  const finishVictory = useCallback(() => {
    if (battleStateRef.current.outcome !== 'active') return;
    battleStateRef.current.outcome = 'won';
    setOutcome('won');
    soundEngine.playRpgVictory();
    setCombatLog(rb.logs.victoryLog);
    outcomeTimerRef.current = window.setTimeout(() => onVictory(), 1450);
  }, [onVictory, rb.logs.victoryLog]);

  const finishDefeat = useCallback(() => {
    if (battleStateRef.current.outcome !== 'active') return;
    battleStateRef.current.outcome = 'lost';
    setOutcome('lost');
    soundEngine.playPainScream();
    setCombatLog(rb.logs.defeatLog);
    outcomeTimerRef.current = window.setTimeout(() => onDefeat(), 1550);
  }, [onDefeat, rb.logs.defeatLog]);

  const executeBossTurn = useCallback(() => {
    const st = battleStateRef.current;
    if (st.outcome !== 'active') return;

    let bossHp = st.enemyHp;
    let burnNote = '';
    if (st.burnTurns > 0 && bossHp > 0) {
      const burnDmg = 18;
      bossHp = Math.max(0, bossHp - burnDmg);
      st.burnTurns -= 1;
      setBurnTurns(st.burnTurns);
      spawnPopup('enemy', `-${burnDmg}`, '#fb923c');
      burnNote = ' ' + rb.logs.burnTick.replace('{dmg}', String(burnDmg));
      st.enemyHp = bossHp;
      setEnemyHp(bossHp);
    }

    if (bossHp <= 0) {
      finishVictory();
      return;
    }

    let pHp = st.playerHp;
    let pMp = st.playerMp;
    let veil = Math.max(0, st.veilTurns - 1);
    const enragedNow = bossHp <= enemyMaxHp * 0.45;
    const rageMul = enragedNow ? 1.18 : 1;
    let logMsg = '';

    if (st.enemyStunned) {
      st.enemyStunned = false;
      setEnemyStunned(false);
      soundEngine.playRpgDefend();
      logMsg = rb.logs.enemyStunnedSkip + burnNote;
    } else {
      switch (st.intent) {
        case 'shadow_claw': {
          const raw = Math.round((22 + Math.floor(Math.random() * 6)) * dmgScale * rageMul);
          const dealt = st.guarding ? Math.max(4, Math.round(raw * 0.25)) : raw;
          pHp = Math.max(0, pHp - dealt);
          soundEngine.playHitDamage();
          flashVfx('enemy_hit');
          spawnPopup('player', `-${dealt}`, st.guarding ? '#38bdf8' : '#ef4444');
          st.limitGauge = Math.min(100, st.limitGauge + (st.guarding ? 18 : 24));
          logMsg = rb.logs.enemyShadowClaw.replace('{dmg}', String(dealt)) + burnNote;
          break;
        }
        case 'soul_drain': {
          if (st.guarding) {
            const blocked = Math.round(6 * dmgScale);
            pHp = Math.max(0, pHp - blocked);
            soundEngine.playRpgDefend();
            flashVfx('enemy_hit');
            spawnPopup('player', `-${blocked}`, '#38bdf8');
            st.limitGauge = Math.min(100, st.limitGauge + 18);
            logMsg = rb.logs.enemySoulDrainBlocked.replace('{dmg}', String(blocked)) + burnNote;
          } else {
            const dealt = Math.round((19 + Math.floor(Math.random() * 5)) * dmgScale * rageMul);
            const heal = 24;
            pHp = Math.max(0, pHp - dealt);
            pMp = Math.max(0, pMp - 8);
            bossHp = Math.min(enemyMaxHp, bossHp + heal);
            soundEngine.playHitDamage();
            flashVfx('enemy_hit');
            spawnPopup('player', `-${dealt}`, '#c084fc');
            spawnPopup('enemy', `+${heal}`, '#a855f7');
            st.limitGauge = Math.min(100, st.limitGauge + 24);
            logMsg =
              rb.logs.enemySoulDrain
                .replace('{dmg}', String(dealt))
                .replace('{heal}', String(heal)) + burnNote;
          }
          break;
        }
        case 'dark_veil': {
          veil = 2;
          soundEngine.playRpgEnemyCharge();
          logMsg = rb.logs.enemyVeilUp + burnNote;
          break;
        }
        case 'charging': {
          soundEngine.playRpgEnemyCharge();
          logMsg = rb.logs.enemyCharging + burnNote;
          break;
        }
        case 'lethal_fury': {
          const raw = Math.round((56 + Math.floor(Math.random() * 10)) * dmgScale * rageMul);
          const dealt = st.guarding ? Math.max(10, Math.round(raw * 0.25)) : raw;
          pHp = Math.max(0, pHp - dealt);
          soundEngine.playThunderFlash();
          flashVfx('enemy_hit');
          spawnPopup('player', `-${dealt}`, '#dc2626', !st.guarding);
          st.limitGauge = Math.min(100, st.limitGauge + 32);
          logMsg = rb.logs.enemyFury.replace('{dmg}', String(dealt)) + burnNote;
          break;
        }
      }
    }

    if (enragedNow && !st.enragedAnnounced) {
      st.enragedAnnounced = true;
      setEnragedAnnounced(true);
      logMsg = `${logMsg} ${rb.logs.enemyEnrage}`;
    }

    st.playerHp = pHp;
    st.playerMp = pMp;
    st.enemyHp = bossHp;
    st.veilTurns = veil;
    st.guarding = false;
    st.turn += 1;
    st.flameCd = Math.max(0, st.flameCd - 1);
    st.sealCd = Math.max(0, st.sealCd - 1);
    st.intent = pickNextIntent(st.turn, bossHp, enemyMaxHp, st.intent, veil);
    st.bossAtb = 0;

    setPlayerHp(pHp);
    setPlayerMp(pMp);
    setEnemyHp(bossHp);
    setVeilTurns(veil);
    setGuarding(false);
    setLimitGauge(st.limitGauge);
    setTurn(st.turn);
    setFlameCd(st.flameCd);
    setSealCd(st.sealCd);
    setIntent(st.intent);
    setBossAtb(0);
    setCombatLog(logMsg);

    actionPauseRef.current = 0.45;
    if (pHp <= 0) {
      finishDefeat();
    }
  }, [dmgScale, enemyMaxHp, finishDefeat, finishVictory, flashVfx, gender, rb.logs, spawnPopup]);

  useEffect(() => {
    return () => {
      if (outcomeTimerRef.current) window.clearTimeout(outcomeTimerRef.current);
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
    };
  }, []);

  // Real-time Final Fantasy Active Time Battle (ATB) tick loop
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = battleStateRef.current;

      if (st.outcome === 'active') {
        if (actionPauseRef.current > 0) {
          actionPauseRef.current = Math.max(0, actionPauseRef.current - dt);
        } else {
          if (st.hasteTimer > 0) {
            st.hasteTimer = Math.max(0, st.hasteTimer - dt);
            setHasteTimer(st.hasteTimer);
          }

          // Hero ATB advances unless already full (100%)
          if (st.heroAtb < 100) {
            const heroRate = st.hasteTimer > 0 ? 44 : 30;
            st.heroAtb = Math.min(100, st.heroAtb + heroRate * dt);
            setHeroAtb(st.heroAtb);
          }

          // Classic FF Wait-ATB rule: pause enemy ATB while browsing Magia/Item submenus
          const inSubmenu = st.subMenu !== 'root' && st.heroAtb >= 100;
          if (!inSubmenu) {
            const baseBossRate =
              difficulty === 'nightmare' ? 21.5 : difficulty === 'hard' ? 18.5 : 15.5;
            const enragedBoost = st.enemyHp <= enemyMaxHp * 0.45 ? 1.15 : 1;
            const stunSlow = st.enemyStunned ? 0.55 : 1;
            st.bossAtb = Math.min(100, st.bossAtb + baseBossRate * enragedBoost * stunSlow * dt);
            setBossAtb(st.bossAtb);
            if (st.bossAtb >= 100) {
              executeBossTurn();
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [difficulty, enemyMaxHp, executeBossTurn]);

  const consumeHeroTurn = useCallback(() => {
    const st = battleStateRef.current;
    st.heroAtb = 0;
    setHeroAtb(0);
    setSubMenu('root');
    actionPauseRef.current = 0.32;
  }, []);

  const handleBasicAttack = useCallback(() => {
    const st = battleStateRef.current;
    if (st.outcome !== 'active' || st.heroAtb < 100) return;

    const isCrit = st.counterFocus || Math.random() < 0.22;
    const focusMul = st.counterFocus ? 1.48 : isCrit ? 1.35 : 1;
    const rawDmg = Math.round((32 + Math.floor(Math.random() * 8)) * focusMul);
    const actualDmg = st.veilTurns > 0 ? Math.max(9, Math.round(rawDmg * 0.4)) : rawDmg;

    st.enemyHp = Math.max(0, st.enemyHp - actualDmg);
    st.playerMp = Math.min(PLAYER_MAX_MP, st.playerMp + 9);
    st.limitGauge = Math.min(100, st.limitGauge + (isCrit ? 22 : 16));
    st.counterFocus = false;
    st.guarding = false;

    soundEngine.playRpgSwordSlash();
    flashVfx('slash');
    spawnPopup(
      'enemy',
      `${isCrit ? atbText.critPrefix : ''}-${actualDmg}`,
      st.veilTurns > 0 ? '#a1a1aa' : isCrit ? '#fde047' : '#67e8f9',
      isCrit
    );

    setEnemyHp(st.enemyHp);
    setPlayerMp(st.playerMp);
    setLimitGauge(st.limitGauge);
    setCounterFocus(false);
    setGuarding(false);

    if (st.enemyHp <= 0) {
      finishVictory();
      return;
    }

    const msg =
      st.veilTurns > 0
        ? rb.logs.attackVeilBlocked.replace('{dmg}', String(actualDmg))
        : (isCrit ? atbText.critPrefix : '') + rb.logs.attackHit.replace('{dmg}', String(actualDmg));
    setCombatLog(msg);
    consumeHeroTurn();
  }, [atbText.critPrefix, consumeHeroTurn, finishVictory, flashVfx, rb.logs, spawnPopup]);

  const handleDefend = useCallback(() => {
    const st = battleStateRef.current;
    if (st.outcome !== 'active' || st.heroAtb < 100) return;

    st.playerMp = Math.min(PLAYER_MAX_MP, st.playerMp + 18);
    st.limitGauge = Math.min(100, st.limitGauge + 18);
    st.guarding = true;
    st.counterFocus = true;

    soundEngine.playRpgDefend();
    flashVfx('seal');
    spawnPopup('player', '+18 MP', '#38bdf8');

    setPlayerMp(st.playerMp);
    setLimitGauge(st.limitGauge);
    setGuarding(true);
    setCounterFocus(true);
    setCombatLog(rb.logs.defendReady);
    consumeHeroTurn();
  }, [consumeHeroTurn, flashVfx, rb.logs.defendReady, spawnPopup]);

  const handleLimitBreak = useCallback(() => {
    const st = battleStateRef.current;
    if (st.outcome !== 'active' || st.heroAtb < 100 || st.limitGauge < 100) return;

    const hits = [36, 42, 46, 62].map((b) => b + Math.floor(Math.random() * 10));
    const total = hits.reduce((acc, v) => acc + v, 0);

    st.limitGauge = 0;
    st.veilTurns = 0;
    st.enemyHp = Math.max(0, st.enemyHp - total);
    st.counterFocus = false;
    st.guarding = false;

    soundEngine.playRpgMagicCast('light');
    flashVfx('limit');
    hits.forEach((h, idx) => {
      window.setTimeout(() => {
        soundEngine.playRpgSwordSlash();
        spawnPopup('enemy', `${atbText.critPrefix}-${h}`, idx === 3 ? '#facc15' : '#fde047', true);
      }, idx * 110);
    });

    setLimitGauge(0);
    setVeilTurns(0);
    setEnemyHp(st.enemyHp);
    setCounterFocus(false);
    setGuarding(false);
    setCombatLog(atbText.limitLog.replace('{dmg}', String(total)));

    if (st.enemyHp <= 0) {
      finishVictory();
      return;
    }
    consumeHeroTurn();
  }, [atbText.critPrefix, atbText.limitLog, consumeHeroTurn, finishVictory, flashVfx, spawnPopup]);

  const handleCastSpell = useCallback(
    (spell: SpellId) => {
      const st = battleStateRef.current;
      if (st.outcome !== 'active' || st.heroAtb < 100) return;
      const costs: Record<SpellId, number> = {
        light_yumo: 16,
        sacred_flame: 24,
        ancient_seal: 20,
        dawn_prayer: 18,
      };
      const mpCost = costs[spell];
      if (st.playerMp < mpCost) {
        soundEngine.playUiClick();
        setCombatLog(rb.notEnoughMp);
        return;
      }
      if (spell === 'sacred_flame' && st.flameCd > 0) {
        soundEngine.playUiClick();
        setCombatLog(rb.onCooldown);
        return;
      }
      if (spell === 'ancient_seal' && st.sealCd > 0) {
        soundEngine.playUiClick();
        setCombatLog(rb.onCooldown);
        return;
      }

      const focusMul = st.counterFocus ? 1.45 : 1;
      st.playerMp -= mpCost;
      let msg = '';

      if (spell === 'light_yumo') {
        const dmg = Math.round((50 + Math.floor(Math.random() * 10)) * focusMul);
        const hadVeil = st.veilTurns > 0;
        st.veilTurns = 0;
        st.enemyHp = Math.max(0, st.enemyHp - dmg);
        soundEngine.playRpgMagicCast('light');
        flashVfx('light');
        spawnPopup('enemy', `-${dmg}`, '#fde047', st.counterFocus);
        msg = hadVeil
          ? rb.logs.spellLightShatter.replace('{dmg}', String(dmg))
          : rb.logs.spellLight.replace('{dmg}', String(dmg));
      } else if (spell === 'sacred_flame') {
        const dmg = Math.round((70 + Math.floor(Math.random() * 12)) * focusMul);
        st.enemyHp = Math.max(0, st.enemyHp - dmg);
        st.burnTurns = 3;
        st.flameCd = 3;
        soundEngine.playRpgMagicCast('flame');
        flashVfx('flame');
        spawnPopup('enemy', `-${dmg}`, '#fb923c', st.counterFocus);
        msg = rb.logs.spellFlame.replace('{dmg}', String(dmg));
      } else if (spell === 'ancient_seal') {
        const dmg = Math.round((38 + Math.floor(Math.random() * 8)) * focusMul);
        st.enemyHp = Math.max(0, st.enemyHp - dmg);
        st.enemyStunned = true;
        st.sealCd = 4;
        soundEngine.playRpgMagicCast('seal');
        flashVfx('seal');
        spawnPopup('enemy', `-${dmg}`, '#c084fc');
        msg = rb.logs.spellSeal.replace('{dmg}', String(dmg));
      } else {
        const heal = 58;
        st.playerHp = Math.min(PLAYER_MAX_HP, st.playerHp + heal);
        soundEngine.playRpgMagicCast('heal');
        flashVfx('heal');
        spawnPopup('player', `+${heal}`, '#34d399');
        msg = rb.logs.spellHeal.replace('{heal}', String(heal));
      }

      st.limitGauge = Math.min(100, st.limitGauge + 14);
      st.counterFocus = false;
      st.guarding = false;

      setPlayerMp(st.playerMp);
      setPlayerHp(st.playerHp);
      setEnemyHp(st.enemyHp);
      setVeilTurns(st.veilTurns);
      setBurnTurns(st.burnTurns);
      setEnemyStunned(st.enemyStunned);
      setFlameCd(st.flameCd);
      setSealCd(st.sealCd);
      setLimitGauge(st.limitGauge);
      setCounterFocus(false);
      setGuarding(false);
      setCombatLog(msg);

      if (st.enemyHp <= 0) {
        finishVictory();
        return;
      }
      consumeHeroTurn();
    },
    [consumeHeroTurn, finishVictory, flashVfx, rb, spawnPopup]
  );

  const handleUseBattleItem = useCallback(
    (itemId: BattleItemId) => {
      const st = battleStateRef.current;
      if (st.outcome !== 'active' || st.heroAtb < 100 || itemStock[itemId] <= 0) return;

      setItemStock((prev) => ({ ...prev, [itemId]: Math.max(0, prev[itemId] - 1) }));
      st.guarding = false;
      setGuarding(false);

      if (itemId === 'medkit') {
        const heal = 80;
        st.playerHp = Math.min(PLAYER_MAX_HP, st.playerHp + heal);
        setPlayerHp(st.playerHp);
        soundEngine.playRpgMagicCast('heal');
        flashVfx('heal');
        spawnPopup('player', `+${heal} HP`, '#34d399');
        setCombatLog(atbText.items.medkit.log.replace('{heal}', String(heal)));
        consumeHeroTurn();
      } else if (itemId === 'coffee') {
        st.playerMp = Math.min(PLAYER_MAX_MP, st.playerMp + 30);
        st.hasteTimer = 8;
        st.heroAtb = 40;
        setPlayerMp(st.playerMp);
        setHasteTimer(8);
        setHeroAtb(40);
        soundEngine.playItemPickup();
        flashVfx('seal');
        spawnPopup('player', '+30 MP · HASTE', '#f59e0b');
        setCombatLog(atbText.items.coffee.log);
        setSubMenu('root');
        actionPauseRef.current = 0.25;
      } else {
        const heal = 45;
        st.playerHp = Math.min(PLAYER_MAX_HP, st.playerHp + heal);
        st.playerMp = Math.min(PLAYER_MAX_MP, st.playerMp + 18);
        st.veilTurns = 0;
        setPlayerHp(st.playerHp);
        setPlayerMp(st.playerMp);
        setVeilTurns(0);
        soundEngine.playRpgMagicCast('light');
        flashVfx('light');
        spawnPopup('player', `+${heal} HP`, '#fde047');
        setCombatLog(atbText.items.charm.log.replace('{heal}', String(heal)));
        consumeHeroTurn();
      }
    },
    [atbText.items, consumeHeroTurn, flashVfx, itemStock, spawnPopup]
  );

  const intentText = enemyStunned
    ? rb.intentStunned
    : intent === 'charging' || intent === 'lethal_fury'
      ? rb.intentLethalFury
      : intent === 'dark_veil'
        ? rb.intentDarkVeil
        : intent === 'soul_drain'
          ? rb.intentSoulDrain
          : rb.intentShadowClaw;

  const isLethalWarning = !enemyStunned && (intent === 'charging' || intent === 'lethal_fury');
  const compactHeight = isLandscapePhone || height < 640;
  const maxW =
    layout === 'pc'
      ? 'max-w-2xl xl:max-w-3xl'
      : layout === 'tablet'
        ? 'max-w-xl'
        : isLandscapePhone
          ? 'max-w-xl'
          : 'max-w-md';

  const headerSection = (
    <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#252130] pb-2">
      <div className="min-w-0">
        <div className="text-[10px] sm:text-[11px] font-mono-tabular uppercase tracking-wider text-cyan-300">
          {rb.subtitle} · ATB · {rb.turnLabel} {turn}
        </div>
        <h2 className="font-display text-base sm:text-xl text-[#f5f0ea] leading-tight">{rb.title}</h2>
      </div>
      <div
        className={`px-2.5 py-1 border text-[11px] sm:text-xs font-medium flex items-center gap-1.5 ${
          isLethalWarning
            ? 'bg-red-950/90 border-red-500 text-red-200'
            : 'bg-[#14121d] border-[#2e293d] text-zinc-200'
        }`}
      >
        <span className="text-zinc-400">{rb.intentLabel}:</span>
        <span className="font-semibold">{intentText}</span>
      </div>
    </div>
  );

  const arenaSection = (
    <div
      className={`relative border border-[#2b2738] ${
        compactHeight || ds.active ? 'p-2 sm:p-3' : 'p-3 sm:p-4'
      } overflow-hidden`}
      style={{ backgroundImage: 'radial-gradient(ellipse at 22% 40%, rgba(56,189,248,.14), transparent 34%), radial-gradient(ellipse at 78% 38%, rgba(168,85,247,.15), transparent 36%), linear-gradient(180deg,#131725 0%,#0a0d16 58%,#171118 100%)' }}
    >
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 opacity-70 pointer-events-none" style={{ backgroundImage: 'linear-gradient(180deg,transparent,rgba(12,10,14,.88)), repeating-linear-gradient(90deg,transparent 0 13%,rgba(164,137,102,.08) 13.1% 13.25%,transparent 13.4% 26%)' }} />
      <div aria-hidden="true" className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-amber-100/20 to-transparent pointer-events-none" />
      <svg aria-hidden="true" viewBox="0 0 1000 400" preserveAspectRatio="none" className="absolute inset-0 h-full w-full pointer-events-none opacity-80">
        <defs>
          <linearGradient id="atbHallGlass" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#2563eb" stopOpacity=".12" /><stop offset="1" stopColor="#0b1020" stopOpacity=".02" /></linearGradient>
          <linearGradient id="atbDioramaFloor" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#baa071" stopOpacity=".08" /><stop offset="1" stopColor="#b57a42" stopOpacity=".02" /></linearGradient>
          <radialGradient id="atbBattleLight"><stop stopColor="#fde68a" stopOpacity=".24" /><stop offset="1" stopColor="#fde68a" stopOpacity="0" /></radialGradient>
        </defs>
        <path d="M90 230V114Q90 22 180 22T270 114V230M730 230V114Q730 22 820 22T910 114V230" fill="url(#atbHallGlass)" stroke="#94a3b8" strokeOpacity=".2" strokeWidth="3" />
        <path d="M115 230V118Q115 48 180 48T245 118V230M755 230V118Q755 48 820 48T885 118V230" fill="none" stroke="#c4b5fd" strokeOpacity=".12" strokeWidth="2" />
        <path d="M0 242H1000V400H0Z" fill="url(#atbDioramaFloor)" />
        <ellipse cx="500" cy="278" rx="270" ry="64" fill="url(#atbBattleLight)" />
        <ellipse cx="500" cy="286" rx="175" ry="28" fill="none" stroke="#fbbf24" strokeOpacity=".17" strokeWidth="2" />
        <ellipse cx="500" cy="286" rx="128" ry="19" fill="none" stroke="#a5b4fc" strokeOpacity=".14" strokeWidth="1" />
        <g stroke="#d6bc8b" strokeOpacity=".11" strokeWidth="1">
          <path d="M500 242L80 400M500 242L220 400M500 242L360 400M500 242L640 400M500 242L780 400M500 242L920 400" />
          <path d="M0 270H1000M0 302H1000M0 348H1000M0 385H1000" />
        </g>
      </svg>
      <div className="relative z-10 grid grid-cols-2 gap-3 sm:gap-4 items-center">
        {/* Hero (Player + Purifying Sword + ATB + Limit) */}
        <div className={`flex flex-col items-center ${compactHeight ? 'space-y-1' : 'space-y-1.5'} relative min-w-0`}>
          <div className="w-full space-y-1">
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-cyan-200">
              <span className="truncate">{playerName || rb.playerLabel}</span>
              <span className="font-mono-tabular shrink-0">
                {rb.hpLabel} {playerHp}/{PLAYER_MAX_HP}
              </span>
            </div>
            <div className="h-2 bg-zinc-900 border border-zinc-700 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${Math.max(0, playerHp / PLAYER_MAX_HP)})` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <div className="flex items-center justify-between text-[10px] text-sky-300 font-mono-tabular">
                  <span>{rb.mpLabel}</span>
                  <span>
                    {playerMp}/{PLAYER_MAX_MP}
                  </span>
                </div>
                <div className="h-1.5 bg-zinc-900 border border-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-500 transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${Math.max(0, playerMp / PLAYER_MAX_MP)})` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono-tabular">
                  <span className={heroAtb >= 100 ? 'text-amber-300 font-bold' : 'text-cyan-300'}>
                    {atbText.atbLabel}
                  </span>
                  <span className={heroAtb >= 100 ? 'text-amber-300 font-bold' : 'text-zinc-300'}>
                    {heroAtb >= 100 ? atbText.readyBadge : `${Math.floor(heroAtb)}%`}
                  </span>
                </div>
                <div className="h-1.5 bg-zinc-900 border border-zinc-800 overflow-hidden">
                  <div
                    className={`h-full transition-colors origin-left ${
                      heroAtb >= 100 ? 'bg-amber-400' : 'bg-cyan-400'
                    }`}
                    style={{ transform: `scaleX(${Math.min(1, heroAtb / 100)})` }}
                  />
                </div>
              </div>
            </div>

            {/* Limit Gauge */}
            <div>
              <div className="flex items-center justify-between text-[9px] font-mono-tabular">
                <span className={limitGauge >= 100 ? 'text-yellow-300 font-bold animate-pulse' : 'text-amber-400/80'}>
                  {atbText.limitLabel}
                </span>
                <span className="text-amber-200">{Math.floor(limitGauge)}%</span>
              </div>
              <div className="h-1 bg-zinc-900 border border-zinc-800 overflow-hidden">
                <div
                  className={`h-full origin-left ${
                    limitGauge >= 100
                      ? 'bg-gradient-to-r from-amber-300 via-yellow-300 to-rose-400'
                      : 'bg-amber-500/80'
                  }`}
                  style={{ transform: `scaleX(${Math.min(1, limitGauge / 100)})` }}
                />
              </div>
            </div>
          </div>

          <div
            className={`relative flex items-center justify-center w-full ${
              compactHeight ? 'h-20 sm:h-24' : 'h-24 sm:h-28 md:h-32'
            }`}
          >
            {popups
              .filter((p) => p.target === 'player')
              .map((p) => (
                <div
                  key={p.id}
                  style={{
                    color: p.color,
                    transform: `translate(${p.offsetX}px, ${p.offsetY}px)`,
                  }}
                  className={`absolute -top-2 z-20 font-mono-tabular font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] animate-bounce pointer-events-none ${
                    p.isCrit ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                  }`}
                >
                  {p.label}
                </div>
              ))}
            <svg
              viewBox="0 0 120 140"
              role="img"
              aria-label={playerName || rb.playerLabel}
              className={`h-full w-auto overflow-visible transition-transform duration-150 drop-shadow-[0_10px_12px_rgba(0,0,0,.72)] ${
                vfxType === 'enemy_hit' ? '-translate-x-2' : ''
              }`}
            >
              <defs>
                <linearGradient id="heroArmor" x1="0" x2="1" y1="0" y2="1"><stop stopColor={gender === 'female' ? '#6366f1' : '#3b82f6'} /><stop offset=".6" stopColor="#172554" /><stop offset="1" stopColor="#080d1a" /></linearGradient>
                <linearGradient id="heroFace" x1="0" x2="1"><stop stopColor="#f5d6bb" /><stop offset=".58" stopColor="#d5a587" /><stop offset="1" stopColor="#97685b" /></linearGradient>
                <linearGradient id="heroSteel" x1="0" x2="1"><stop stopColor="#64748b" /><stop offset=".44" stopColor="#f8fafc" /><stop offset=".7" stopColor="#bae6fd" /><stop offset="1" stopColor="#475569" /></linearGradient>
              </defs>
              <ellipse cx="60" cy="131" rx="31" ry="7" fill="rgba(0,0,0,0.68)" />
              <path d="M48 88 L45 119 L52 123 L61 118 L62 92Z M65 91 L69 118 L78 123 L85 118 L77 88Z" fill="#111827" stroke="#64748b" strokeWidth="2" />
              <path d="M45 118 L62 118 L64 124 L43 126Z M69 118 L85 118 L91 125 L70 126Z" fill="#2b2d32" stroke="#a78b5a" strokeWidth="1.5" />
              <path d="M37 62 Q39 53 48 51 L74 51 Q83 54 84 62 L88 96 L73 103 L61 96 L47 103 L33 96Z" fill="url(#heroArmor)" stroke="#93c5fd" strokeOpacity=".58" strokeWidth="1.7" />
              <path d="M49 53 L60 68 L73 53 L78 94 L61 89 L44 95Z" fill="#26344e" stroke="#64748b" strokeOpacity=".54" />
              <path d="M56 55 L61 68 L67 55 L63 88 L58 87Z" fill="#e2e8f0" />
              <path d="M52 60 L60 73 L55 85 L47 71Z" fill="#991b1b" />
              <path d="M44 59 L35 75 L40 87 M78 59 L88 72 L84 84" fill="none" stroke="url(#heroFace)" strokeWidth="7" strokeLinecap="round" />
              <path d="M46 54 Q60 49 74 54 L78 91 Q60 101 42 91Z" fill="url(#heroArmor)" stroke="#93c5fd" strokeOpacity=".65" strokeWidth="1.6" />
              <path d="M47 59 L53 91 M73 59 L67 91" stroke="rgba(226,232,240,.2)" strokeWidth="1.3" />
              <path d="M53 55 L60 72 L68 55 L64 93 L57 93Z" fill="#dbeafe" />
              <polygon points="52,54 68,54 60,72" fill="#e2e8f0" />
              <circle cx="60" cy="36" r="15" fill="url(#heroFace)" stroke="#7c5147" strokeWidth="1" />
              <path
                d={
                  gender === 'female'
                    ? 'M43 38 C43 16 77 16 77 38 L79 58 L41 58 Z'
                    : 'M44 36 C44 17 76 17 76 36 C68 27 52 27 44 36 Z'
                }
                fill="#1c1917"
              />
              <path d="M51 34 Q55 31 58 34 M63 34 Q67 31 70 34" stroke="#44313a" strokeWidth="1.5" fill="none" />
              <circle cx="55" cy="37" r="1.7" fill="#111827" />
              <circle cx="66" cy="37" r="1.7" fill="#111827" />
              <path d="M60 37 L58 43 L62 44 M56 48 Q61 51 66 47" stroke="#825b50" strokeWidth="1.2" fill="none" strokeLinecap="round" />
              <path d="M78 74 L105 22 L110 24 L83 77Z" fill="url(#heroSteel)" stroke="#e0f2fe" strokeWidth="1" />
              <line x1="78" y1="74" x2="105" y2="22" stroke="#f8fafc" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="72" y1="68" x2="86" y2="78" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
              {guarding && (
                <circle cx="64" cy="64" r="42" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" strokeWidth="2.5" />
              )}
              {vfxType === 'heal' && (
                <circle cx="60" cy="60" r="40" fill="rgba(52,211,153,0.22)" stroke="#34d399" strokeWidth="2.5" />
              )}
            </svg>
          </div>

          <div className="min-h-[16px] flex flex-wrap items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-medium">
            {counterFocus && (
              <span className="text-amber-300 flex items-center gap-1">
                <Zap className="w-3 h-3" /> {rb.statusFocusActive}
              </span>
            )}
            {guarding && (
              <span className="text-sky-300 flex items-center gap-1">
                <Shield className="w-3 h-3" /> {rb.statusGuarding}
              </span>
            )}
            {hasteTimer > 0 && (
              <span className="text-yellow-300 font-mono-tabular">HASTE {Math.ceil(hasteTimer)}s</span>
            )}
          </div>
        </div>

        {/* Boss: Spectral 1984 Janitor Stalker + ATB Bar */}
        <div className={`flex flex-col items-center ${compactHeight ? 'space-y-1' : 'space-y-1.5'} relative min-w-0`}>
          <div className="w-full space-y-1">
            <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-red-300">
              <span className="truncate">{rb.bossName}</span>
              <span className="font-mono-tabular shrink-0">
                {enemyHp}/{enemyMaxHp}
              </span>
            </div>
            <div className="h-2 bg-zinc-900 border border-red-950 overflow-hidden">
              <div
                className="h-full bg-red-600 transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${Math.max(0, enemyHp / enemyMaxHp)})` }}
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-[10px] font-mono-tabular text-rose-300/90">
                <span>{atbText.enemyAtbLabel}</span>
                <span>{Math.floor(bossAtb)}%</span>
              </div>
              <div className="h-1.5 bg-zinc-900 border border-red-950/90 overflow-hidden">
                <div
                  className="h-full bg-rose-500 origin-left"
                  style={{ transform: `scaleX(${Math.min(1, bossAtb / 100)})` }}
                />
              </div>
            </div>
          </div>

          <div
            className={`relative flex items-center justify-center w-full ${
              compactHeight ? 'h-20 sm:h-24' : 'h-24 sm:h-28 md:h-32'
            }`}
          >
            {popups
              .filter((p) => p.target === 'enemy')
              .map((p) => (
                <div
                  key={p.id}
                  style={{
                    color: p.color,
                    transform: `translate(${p.offsetX}px, ${p.offsetY}px)`,
                  }}
                  className={`absolute -top-2 z-20 font-mono-tabular font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] animate-bounce pointer-events-none ${
                    p.isCrit ? 'text-base sm:text-xl' : 'text-xs sm:text-sm'
                  }`}
                >
                  {p.label}
                </div>
              ))}
            <svg
              viewBox="0 0 120 140"
              role="img"
              aria-label={rb.bossName}
              className={`h-full w-auto overflow-visible transition-transform duration-150 drop-shadow-[0_10px_14px_rgba(0,0,0,.8)] ${
                outcome === 'won' ? 'opacity-20 scale-90' : vfxType && vfxType !== 'enemy_hit' && vfxType !== 'heal' ? 'translate-x-2' : ''
              }`}
            >
              <defs>
                <linearGradient id="janitorCoat" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#64748b" stopOpacity=".92" /><stop offset=".5" stopColor="#263244" /><stop offset="1" stopColor="#080d17" /></linearGradient>
                <linearGradient id="janitorFace" x1="0" x2="1"><stop stopColor="#e2e8f0" /><stop offset=".55" stopColor="#94a3b8" /><stop offset="1" stopColor="#475569" /></linearGradient>
                <radialGradient id="lanternAura"><stop stopColor="#fff7c2" stopOpacity=".9" /><stop offset=".35" stopColor="#f59e0b" stopOpacity=".5" /><stop offset="1" stopColor="#f97316" stopOpacity="0" /></radialGradient>
              </defs>
              <ellipse cx="60" cy="131" rx="34" ry="7" fill="rgba(0,0,0,0.78)" />
              <ellipse cx="60" cy="72" rx="48" ry="57" fill="rgba(129,140,248,.11)" />
              <path d="M40 57 L30 77 L35 96 M80 56 L91 75 L86 94" fill="none" stroke="#475569" strokeWidth="10" strokeLinecap="round" />
              <path d="M35 94 L32 106 M86 92 L91 104" fill="none" stroke="#cbd5e1" strokeOpacity=".6" strokeWidth="7" strokeLinecap="round" />
              <path d="M44 92 L42 119 L50 123 L59 118 L60 96Z M63 95 L68 118 L77 123 L85 118 L79 91Z" fill="#111827" stroke="#475569" strokeWidth="1.7" />
              <path d="M41 118 L60 118 L63 124 L39 126Z M68 118 L85 118 L91 125 L69 126Z" fill="#292c31" stroke="#a78b5a" strokeWidth="1.2" />
              {/* Tattered 1984 Janitor Coveralls */}
              <path
                d="M34 103 L42 48 C46 40 74 40 78 48 L86 103 L72 95 L60 105 L48 95 Z"
                fill="url(#janitorCoat)"
                stroke="#94a3b8"
                strokeOpacity=".55"
                strokeWidth="1.6"
              />
              <path d="M47 59 L55 98 M74 59 L66 99 M51 73 L71 73" stroke="rgba(226,232,240,.2)" strokeWidth="1.5" />
              <path d="M54 52 L60 68 L68 51 L72 96 L60 91 L48 97Z" fill="#334155" opacity=".58" />
              {/* Brass pocket name badge & phantom keyring */}
              <rect x="62" y="57" width="11" height="5" fill="#eab308" />
              <circle cx="42" cy="78" r="4" fill="none" stroke="#facc15" strokeWidth="1.6" />
              {/* Spectral male head & mustache */}
              <path d="M49 30 Q50 17 60 18 Q73 17 73 31 L70 45 Q64 52 57 47 L51 42Z" fill="url(#janitorFace)" stroke="#cbd5e1" strokeOpacity=".65" strokeWidth="1.2" />
              <path d="M51 38 Q60 34 69 38" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />
              {/* Hollow red eyes */}
              <circle cx="55" cy="32" r="2.3" fill="#ef4444" />
              <circle cx="65" cy="32" r="2.3" fill="#ef4444" />
              {/* Peaked 1984 Janitor Cap */}
              <path d="M44 26 C46 15 74 15 76 26 Z" fill="#0f172a" />
              <rect x="42" y="24" width="36" height="4" fill="#1e293b" />
              <circle cx="60" cy="21" r="2.3" fill="#eab308" />
              {/* Storm lantern + shadow claws */}
              <circle cx="24" cy="74" r="24" fill="url(#lanternAura)" />
              <path d="M19 66 Q24 61 29 66 L30 81 L18 81Z" fill="#3f2b19" stroke="#d6aa51" strokeWidth="1.5" />
              <rect x="21" y="69" width="7" height="9" rx="2" fill="#ffdc78" stroke="#fff7c2" strokeWidth=".8" />
              <path d="M84 62 L102 76 M82 68 L98 84" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
              {veilTurns > 0 && (
                <circle cx="60" cy="60" r="44" fill="rgba(88,28,135,0.28)" stroke="#a855f7" strokeWidth="2.5" strokeDasharray="6 4" />
              )}
              {(vfxType === 'slash' || vfxType === 'limit') && (
                <>
                  <line x1="25" y1="88" x2="95" y2="24" stroke="#67e8f9" strokeWidth="6" strokeLinecap="round" />
                  {vfxType === 'limit' && (
                    <line x1="22" y1="26" x2="96" y2="88" stroke="#facc15" strokeWidth="6" strokeLinecap="round" />
                  )}
                </>
              )}
              {vfxType === 'light' && (
                <circle cx="60" cy="56" r="40" fill="rgba(253,224,71,0.34)" stroke="#fde047" strokeWidth="3" />
              )}
              {vfxType === 'flame' && (
                <circle cx="60" cy="58" r="38" fill="rgba(251,146,60,0.36)" stroke="#fb923c" strokeWidth="3" />
              )}
              {vfxType === 'seal' && (
                <rect x="24" y="20" width="72" height="72" fill="rgba(192,132,252,0.22)" stroke="#c084fc" strokeWidth="3" />
              )}
            </svg>
          </div>

          <div className="min-h-[16px] flex flex-wrap items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-medium">
            {veilTurns > 0 && (
              <span className="text-purple-300">
                {rb.statusVeilActive} ({veilTurns})
              </span>
            )}
            {burnTurns > 0 && (
              <span className="text-orange-300 flex items-center gap-1">
                <Flame className="w-3 h-3" /> {rb.statusBurnActive} ({burnTurns})
              </span>
            )}
            {enemyStunned && <span className="text-cyan-300">{rb.statusStunned}</span>}
          </div>
        </div>
      </div>
    </div>
  );

  const commandSection = (
    <>
      {/* Narrative Log */}
      <div
        className={`bg-[#12101a] border border-[#2e293d] ${
          compactHeight || ds.active
            ? 'px-3 py-1.5 text-[11px] sm:text-xs min-h-[2.1rem]'
            : 'px-3.5 py-2 text-xs sm:text-sm min-h-[2.5rem]'
        } text-[#f1ece6] flex items-center`}
      >
        {combatLog}
      </div>

      {/* Limit Break Highlight Banner when gauge = 100% */}
      {subMenu === 'root' && limitGauge >= 100 && (
        <button
          data-gp-item="true"
          disabled={!heroReady}
          onClick={handleLimitBreak}
          className="w-full min-h-[42px] px-3.5 py-1.5 bg-gradient-to-r from-amber-900/90 via-yellow-800/85 to-rose-900/90 hover:brightness-110 disabled:opacity-45 border border-yellow-400 text-left flex items-center justify-between gap-2 cursor-pointer shadow-[0_0_16px_rgba(250,204,21,0.28)]"
        >
          <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-yellow-100">
            <Zap className="w-4 h-4 text-yellow-300 shrink-0" />
            <span>{atbText.limitReadyBtn}</span>
          </span>
          <span className="text-[11px] text-amber-200 hidden sm:inline">{atbText.limitSub}</span>
        </button>
      )}

      {subMenu === 'root' ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            data-gp-item="true"
            disabled={!heroReady}
            onClick={handleBasicAttack}
            className="min-h-[44px] sm:min-h-[48px] px-3 py-1.5 bg-cyan-950/85 hover:bg-cyan-900 disabled:opacity-45 border border-cyan-500/75 text-left flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Sword className="w-4 h-4 text-cyan-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">{rb.btnAttack}</div>
              {!isLandscapePhone && !ds.active && (
                <div className="text-[10px] text-cyan-200/80 truncate">{rb.btnAttackDesc}</div>
              )}
            </div>
          </button>

          <button
            data-gp-item="true"
            disabled={!heroReady}
            onClick={() => {
              soundEngine.playUiClick();
              setSubMenu('magic');
            }}
            className="min-h-[44px] sm:min-h-[48px] px-3 py-1.5 bg-purple-950/85 hover:bg-purple-900 disabled:opacity-45 border border-purple-500/75 text-left flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Sparkles className="w-4 h-4 text-purple-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">{rb.btnMagic}</div>
              {!isLandscapePhone && !ds.active && (
                <div className="text-[10px] text-purple-200/80 truncate">{rb.btnMagicDesc}</div>
              )}
            </div>
          </button>

          <button
            data-gp-item="true"
            disabled={!heroReady}
            onClick={() => {
              soundEngine.playUiClick();
              setSubMenu('items');
            }}
            className="min-h-[44px] sm:min-h-[48px] px-3 py-1.5 bg-emerald-950/85 hover:bg-emerald-900 disabled:opacity-45 border border-emerald-500/75 text-left flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Package className="w-4 h-4 text-emerald-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">{atbText.btnItem}</div>
              {!isLandscapePhone && !ds.active && (
                <div className="text-[10px] text-emerald-200/80 truncate">{atbText.btnItemDesc}</div>
              )}
            </div>
          </button>

          <button
            data-gp-item="true"
            disabled={!heroReady}
            onClick={handleDefend}
            className="min-h-[44px] sm:min-h-[48px] px-3 py-1.5 bg-sky-950/85 hover:bg-sky-900 disabled:opacity-45 border border-sky-500/75 text-left flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Shield className="w-4 h-4 text-sky-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">{rb.btnDefend}</div>
              {!isLandscapePhone && !ds.active && (
                <div className="text-[10px] text-sky-200/80 truncate">{rb.btnDefendDesc}</div>
              )}
            </div>
          </button>
        </div>
      ) : subMenu === 'magic' ? (
        <div className="space-y-2">
          <div className={`grid ${isLandscapePhone || ds.active ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'} gap-2`}>
            {(
              [
                { id: 'light_yumo' as SpellId, cost: 16, cd: 0, Icon: Sparkles, color: 'border-amber-500/75 bg-amber-950/55 hover:bg-amber-900/65 text-amber-200' },
                { id: 'sacred_flame' as SpellId, cost: 24, cd: flameCd, Icon: Flame, color: 'border-orange-500/75 bg-orange-950/55 hover:bg-orange-900/65 text-orange-200' },
                { id: 'ancient_seal' as SpellId, cost: 20, cd: sealCd, Icon: Zap, color: 'border-purple-500/75 bg-purple-950/55 hover:bg-purple-900/65 text-purple-200' },
                { id: 'dawn_prayer' as SpellId, cost: 18, cd: 0, Icon: Heart, color: 'border-emerald-500/75 bg-emerald-950/55 hover:bg-emerald-900/65 text-emerald-200' },
              ] as const
            ).map(({ id, cost, cd, Icon, color }) => {
              const spellInfo = rb.spells[id];
              const unusable = !heroReady || playerMp < cost || cd > 0;
              return (
                <button
                  key={id}
                  data-gp-item="true"
                  disabled={unusable}
                  onClick={() => handleCastSpell(id)}
                  className={`min-h-[42px] px-3 py-1.5 border text-left flex items-start gap-2 cursor-pointer transition-colors disabled:opacity-45 ${color}`}
                >
                  <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white">
                      <span className="truncate">{spellInfo.name}</span>
                      <span className="font-mono-tabular text-[11px] shrink-0">
                        {cd > 0 ? `${rb.cooldownLabel} ${cd}` : `${cost} ${rb.costLabel}`}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-snug mt-0.5 line-clamp-2">{spellInfo.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              setSubMenu('root');
            }}
            className="min-h-[38px] w-full px-4 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
          >
            {rb.backToCommands}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                { id: 'medkit' as BattleItemId, Icon: Heart, color: 'border-emerald-500/75 bg-emerald-950/55 hover:bg-emerald-900/65 text-emerald-200' },
                { id: 'coffee' as BattleItemId, Icon: Coffee, color: 'border-amber-500/75 bg-amber-950/55 hover:bg-amber-900/65 text-amber-200' },
                { id: 'charm' as BattleItemId, Icon: Sparkles, color: 'border-yellow-500/75 bg-yellow-950/55 hover:bg-yellow-900/65 text-yellow-200' },
              ] as const
            ).map(({ id, Icon, color }) => {
              const info = atbText.items[id];
              const count = itemStock[id];
              const unusable = !heroReady || count <= 0;
              return (
                <button
                  key={id}
                  data-gp-item="true"
                  disabled={unusable}
                  onClick={() => handleUseBattleItem(id)}
                  className={`min-h-[42px] px-3 py-1.5 border text-left flex items-start gap-2 cursor-pointer transition-colors disabled:opacity-45 ${color}`}
                >
                  <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white">
                      <span className="truncate">{info.name}</span>
                      <span className="font-mono-tabular text-[11px] shrink-0">x{count}</span>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-snug mt-0.5 line-clamp-2">{info.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              setSubMenu('root');
            }}
            className="min-h-[38px] w-full px-4 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
          >
            {rb.backToCommands}
          </button>
        </div>
      )}
    </>
  );

  if (ds.active && !ds.externalDisplayActive) {
    return (
      <div
        ref={containerRef}
        className={`fixed inset-0 z-50 bg-[#050509] flex ${
          ds.orientation === 'horizontal' ? 'flex-row' : 'flex-col'
        } overflow-hidden pointer-events-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={
            ds.orientation === 'horizontal'
              ? { width: ds.topPanePx, height: '100%' }
              : { height: ds.topPanePx, width: '100%' }
          }
          className="shrink-0 overflow-y-auto flex flex-col justify-center p-2.5 bg-[#07070b]"
        >
          <div
            className={`mx-auto w-full max-w-2xl bg-[#0b0a11] border-2 ${
              isLethalWarning ? 'border-red-600/85' : 'border-cyan-700/65'
            } p-2.5 space-y-2 shadow-2xl`}
          >
            {headerSection}
            {arenaSection}
          </div>
        </div>
        <div
          style={
            ds.orientation === 'horizontal'
              ? { width: ds.hingePx, height: '100%' }
              : { height: ds.hingePx, width: '100%' }
          }
          className="shrink-0 bg-[#040406] border-y border-zinc-900"
        />
        <div
          style={
            ds.orientation === 'horizontal'
              ? { width: ds.bottomPanePx, height: '100%' }
              : { height: ds.bottomPanePx, width: '100%' }
          }
          className="shrink-0 overflow-y-auto flex flex-col justify-center p-2.5 bg-[#09080f]"
        >
          <div className="mx-auto w-full max-w-2xl space-y-2">{commandSection}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-50 bg-[#050509]/95 flex flex-col p-2 sm:p-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pointer-events-auto overflow-y-auto"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={`mx-auto my-auto w-full ${maxW} bg-[#0b0a11] border-2 ${
          isLethalWarning ? 'border-red-600/85' : 'border-cyan-700/65'
        } ${compactHeight ? 'p-2.5 sm:p-3.5 space-y-2' : 'p-3.5 sm:p-5 space-y-3'} shadow-2xl`}
      >
        {headerSection}
        {arenaSection}
        {commandSection}
      </div>
    </div>
  );
};
