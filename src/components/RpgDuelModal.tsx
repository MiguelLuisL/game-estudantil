import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Heart, Shield, Sparkles, Sword, Zap } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';
import { TranslationDict } from '../i18n/translations';
import { Difficulty, Gender } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

type SpellId = 'light_yumo' | 'sacred_flame' | 'ancient_seal' | 'dawn_prayer';
type EnemyIntent = 'shadow_claw' | 'soul_drain' | 'dark_veil' | 'charging' | 'lethal_fury';

interface RpgDuelModalProps {
  t: TranslationDict;
  playerName: string;
  gender: Gender;
  difficulty: Difficulty;
  onVictory: () => void;
  onDefeat: () => void;
}

const PLAYER_MAX_HP = 140;
const PLAYER_MAX_MP = 65;

function getEnemyMaxHp(diff: Difficulty): number {
  if (diff === 'nightmare') return 620;
  if (diff === 'hard') return 540;
  return 480;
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
  if (turn >= 2 && (turn % (enraged ? 3 : 4) === 0)) {
    return 'charging';
  }
  if (veilTurns <= 0 && turn % 3 === 1 && turn > 1) {
    return 'dark_veil';
  }
  if (bossHp < bossMaxHp * 0.82 && turn % 2 === 0) {
    return 'soul_drain';
  }
  return 'shadow_claw';
}

export const RpgDuelModal: React.FC<RpgDuelModalProps> = ({
  t,
  playerName,
  gender,
  difficulty,
  onVictory,
  onDefeat,
}) => {
  const rb = t.rpgBattle;
  const enemyMaxHp = getEnemyMaxHp(difficulty);
  const dmgScale = difficulty === 'nightmare' ? 1.18 : difficulty === 'hard' ? 1.08 : 1;

  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [playerMp, setPlayerMp] = useState(PLAYER_MAX_MP);
  const [enemyHp, setEnemyHp] = useState(enemyMaxHp);
  const [turn, setTurn] = useState(1);
  const [phase, setPhase] = useState<'player' | 'enemy_busy' | 'won' | 'lost'>('player');
  const [magicMenuOpen, setMagicMenuOpen] = useState(false);

  const [guarding, setGuarding] = useState(false);
  const [counterFocus, setCounterFocus] = useState(false);
  const [veilTurns, setVeilTurns] = useState(0);
  const [burnTurns, setBurnTurns] = useState(0);
  const [enemyStunned, setEnemyStunned] = useState(false);
  const [enragedAnnounced, setEnragedAnnounced] = useState(false);
  const [flameCd, setFlameCd] = useState(0);
  const [sealCd, setSealCd] = useState(0);

  const [intent, setIntent] = useState<EnemyIntent>('shadow_claw');
  const [combatLog, setCombatLog] = useState<string>(rb.logs.battleStart);
  const [vfxType, setVfxType] = useState<'slash' | 'light' | 'flame' | 'seal' | 'heal' | 'enemy_hit' | null>(null);
  const [popText, setPopText] = useState<{ target: 'player' | 'enemy'; label: string; color: string } | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const vfxTimerRef = useRef<number | null>(null);
  const { layout, isLandscapePhone, height } = useViewportLayout();
  const ds = useDualScreen();

  useGamepadNav({
    active: phase === 'player',
    navKey: magicMenuOpen ? 'magic' : 'root',
    containerRef,
    onBack: magicMenuOpen ? () => setMagicMenuOpen(false) : undefined,
  });

  useEffect(() => {
    voiceEngine.speak(rb.logs.battleStart, 'guardian_ghost', 'menacing', gender);
    return () => {
      voiceEngine.stop();
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
    };
  }, [gender, rb.logs.battleStart]);

  const flashVfx = useCallback(
    (type: NonNullable<typeof vfxType>, target: 'player' | 'enemy', label: string, color: string) => {
      setVfxType(type);
      setPopText({ target, label, color });
      if (vfxTimerRef.current) window.clearTimeout(vfxTimerRef.current);
      vfxTimerRef.current = window.setTimeout(() => {
        setVfxType(null);
        setPopText(null);
      }, 620);
    },
    []
  );

  const triggerEnemyTurn = useCallback(
    (snap: {
      nextBossHp: number;
      nextPlayerHp: number;
      nextPlayerMp: number;
      isGuarding: boolean;
      nextVeilTurns: number;
      nextBurnTurns: number;
      nextEnemyStunned: boolean;
      curIntent: EnemyIntent;
      nextTurn: number;
      nextFlameCd: number;
      nextSealCd: number;
      wasEnraged: boolean;
    }) => {
      setPhase('enemy_busy');
      setMagicMenuOpen(false);

      timeoutRef.current = window.setTimeout(() => {
        let bossHp = snap.nextBossHp;
        let burnLeft = snap.nextBurnTurns;
        let burnNote = '';

        if (burnLeft > 0 && bossHp > 0) {
          const burnDmg = 16;
          bossHp = Math.max(0, bossHp - burnDmg);
          burnLeft -= 1;
          burnNote = ' ' + rb.logs.burnTick.replace('{dmg}', String(burnDmg));
          setEnemyHp(bossHp);
          setBurnTurns(burnLeft);
        }

        if (bossHp <= 0) {
          soundEngine.playRpgVictory();
          voiceEngine.speak(rb.logs.victoryLog, 'narrator', 'relieved', gender);
          setPhase('won');
          setCombatLog(rb.logs.victoryLog);
          timeoutRef.current = window.setTimeout(() => onVictory(), 1450);
          return;
        }

        let pHp = snap.nextPlayerHp;
        let pMp = snap.nextPlayerMp;
        let veil = Math.max(0, snap.nextVeilTurns - 1);
        let stunned = snap.nextEnemyStunned;
        let logMsg = '';
        const enragedNow = bossHp <= enemyMaxHp * 0.45;
        const rageMul = enragedNow ? 1.18 : 1;

        if (stunned) {
          stunned = false;
          soundEngine.playRpgDefend();
          logMsg = rb.logs.enemyStunnedSkip + burnNote;
        } else {
          switch (snap.curIntent) {
            case 'shadow_claw': {
              const raw = Math.round((23 + Math.floor(Math.random() * 6)) * dmgScale * rageMul);
              const dealt = snap.isGuarding ? Math.max(4, Math.round(raw * 0.25)) : raw;
              pHp = Math.max(0, pHp - dealt);
              soundEngine.playHitDamage();
              flashVfx('enemy_hit', 'player', `-${dealt}`, '#ef4444');
              logMsg = rb.logs.enemyShadowClaw.replace('{dmg}', String(dealt)) + burnNote;
              break;
            }
            case 'soul_drain': {
              if (snap.isGuarding) {
                const blocked = Math.round(6 * dmgScale);
                pHp = Math.max(0, pHp - blocked);
                soundEngine.playRpgDefend();
                flashVfx('enemy_hit', 'player', `-${blocked}`, '#38bdf8');
                logMsg = rb.logs.enemySoulDrainBlocked.replace('{dmg}', String(blocked)) + burnNote;
              } else {
                const dealt = Math.round((19 + Math.floor(Math.random() * 5)) * dmgScale * rageMul);
                const heal = 24;
                pHp = Math.max(0, pHp - dealt);
                pMp = Math.max(0, pMp - 8);
                bossHp = Math.min(enemyMaxHp, bossHp + heal);
                soundEngine.playHitDamage();
                flashVfx('enemy_hit', 'player', `-${dealt}`, '#c084fc');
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
              const raw = Math.round((58 + Math.floor(Math.random() * 10)) * dmgScale * rageMul);
              const dealt = snap.isGuarding ? Math.max(10, Math.round(raw * 0.25)) : raw;
              pHp = Math.max(0, pHp - dealt);
              soundEngine.playThunderFlash();
              flashVfx('enemy_hit', 'player', `-${dealt}`, '#dc2626');
              logMsg = rb.logs.enemyFury.replace('{dmg}', String(dealt)) + burnNote;
              break;
            }
          }
        }

        let nextEnraged = snap.wasEnraged;
        if (enragedNow && !snap.wasEnraged) {
          nextEnraged = true;
          logMsg = `${logMsg} ${rb.logs.enemyEnrage}`;
          voiceEngine.speak(rb.logs.enemyEnrage, 'guardian_ghost', 'menacing', gender);
        }

        setPlayerHp(pHp);
        setPlayerMp(pMp);
        setEnemyHp(bossHp);
        setVeilTurns(veil);
        setEnemyStunned(stunned);
        setEnragedAnnounced(nextEnraged);
        setGuarding(false);

        if (pHp <= 0) {
          soundEngine.playPainScream();
          voiceEngine.speak(rb.logs.defeatLog, 'narrator', 'hurt', gender);
          setPhase('lost');
          setCombatLog(rb.logs.defeatLog);
          timeoutRef.current = window.setTimeout(() => onDefeat(), 1550);
          return;
        }

        const upcoming = pickNextIntent(snap.nextTurn, bossHp, enemyMaxHp, snap.curIntent, veil);
        setIntent(upcoming);
        setTurn(snap.nextTurn);
        setFlameCd(Math.max(0, snap.nextFlameCd - 1));
        setSealCd(Math.max(0, snap.nextSealCd - 1));
        setCombatLog(logMsg);
        setPhase('player');
      }, 720);
    },
    [dmgScale, enemyMaxHp, flashVfx, gender, onDefeat, onVictory, rb.logs]
  );

  const handleBasicAttack = useCallback(() => {
    if (phase !== 'player') return;
    const bonusMul = counterFocus ? 1.45 : 1;
    const rawDmg = Math.round((30 + Math.floor(Math.random() * 7)) * bonusMul);
    const actualDmg = veilTurns > 0 ? Math.max(8, Math.round(rawDmg * 0.4)) : rawDmg;
    const nextBossHp = Math.max(0, enemyHp - actualDmg);
    const nextMp = Math.min(PLAYER_MAX_MP, playerMp + 8);

    soundEngine.playRpgSwordSlash();
    flashVfx('slash', 'enemy', `-${actualDmg}`, veilTurns > 0 ? '#a1a1aa' : '#67e8f9');
    setEnemyHp(nextBossHp);
    setPlayerMp(nextMp);
    setCounterFocus(false);
    setGuarding(false);

    if (nextBossHp <= 0) {
      soundEngine.playRpgVictory();
      voiceEngine.speak(rb.logs.victoryLog, 'narrator', 'relieved', gender);
      setPhase('won');
      setCombatLog(rb.logs.victoryLog);
      timeoutRef.current = window.setTimeout(() => onVictory(), 1450);
      return;
    }

    const msg =
      veilTurns > 0
        ? rb.logs.attackVeilBlocked.replace('{dmg}', String(actualDmg))
        : rb.logs.attackHit.replace('{dmg}', String(actualDmg));
    setCombatLog(msg);

    triggerEnemyTurn({
      nextBossHp,
      nextPlayerHp: playerHp,
      nextPlayerMp: nextMp,
      isGuarding: false,
      nextVeilTurns: veilTurns,
      nextBurnTurns: burnTurns,
      nextEnemyStunned: enemyStunned,
      curIntent: intent,
      nextTurn: turn + 1,
      nextFlameCd: flameCd,
      nextSealCd: sealCd,
      wasEnraged: enragedAnnounced,
    });
  }, [
    burnTurns,
    counterFocus,
    enemyHp,
    enemyStunned,
    enragedAnnounced,
    flameCd,
    flashVfx,
    gender,
    intent,
    onVictory,
    phase,
    playerHp,
    playerMp,
    rb.logs,
    sealCd,
    triggerEnemyTurn,
    turn,
    veilTurns,
  ]);

  const handleDefend = useCallback(() => {
    if (phase !== 'player') return;
    const nextMp = Math.min(PLAYER_MAX_MP, playerMp + 18);
    soundEngine.playRpgDefend();
    flashVfx('seal', 'player', '+18 MP', '#38bdf8');
    setGuarding(true);
    setCounterFocus(true);
    setPlayerMp(nextMp);
    setCombatLog(rb.logs.defendReady);

    triggerEnemyTurn({
      nextBossHp: enemyHp,
      nextPlayerHp: playerHp,
      nextPlayerMp: nextMp,
      isGuarding: true,
      nextVeilTurns: veilTurns,
      nextBurnTurns: burnTurns,
      nextEnemyStunned: enemyStunned,
      curIntent: intent,
      nextTurn: turn + 1,
      nextFlameCd: flameCd,
      nextSealCd: sealCd,
      wasEnraged: enragedAnnounced,
    });
  }, [
    burnTurns,
    enemyHp,
    enemyStunned,
    enragedAnnounced,
    flameCd,
    flashVfx,
    intent,
    phase,
    playerHp,
    playerMp,
    rb.logs,
    sealCd,
    triggerEnemyTurn,
    turn,
    veilTurns,
  ]);

  const handleCastSpell = useCallback(
    (spell: SpellId) => {
      if (phase !== 'player') return;
      const costs: Record<SpellId, number> = {
        light_yumo: 16,
        sacred_flame: 24,
        ancient_seal: 20,
        dawn_prayer: 18,
      };
      const mpCost = costs[spell];
      if (playerMp < mpCost) {
        soundEngine.playUiClick();
        setCombatLog(rb.notEnoughMp);
        return;
      }
      if (spell === 'sacred_flame' && flameCd > 0) {
        soundEngine.playUiClick();
        setCombatLog(rb.onCooldown);
        return;
      }
      if (spell === 'ancient_seal' && sealCd > 0) {
        soundEngine.playUiClick();
        setCombatLog(rb.onCooldown);
        return;
      }

      const focusMul = counterFocus ? 1.45 : 1;
      let nextMp = playerMp - mpCost;
      let nextBossHp = enemyHp;
      let nextPlayerHp = playerHp;
      let nextVeil = veilTurns;
      let nextBurn = burnTurns;
      let nextStun = enemyStunned;
      let nextFlame = flameCd;
      let nextSeal = sealCd;
      let msg = '';

      if (spell === 'light_yumo') {
        const dmg = Math.round((48 + Math.floor(Math.random() * 10)) * focusMul);
        const hadVeil = nextVeil > 0;
        nextVeil = 0;
        nextBossHp = Math.max(0, nextBossHp - dmg);
        soundEngine.playRpgMagicCast('light');
        flashVfx('light', 'enemy', `-${dmg}`, '#fde047');
        msg = hadVeil
          ? rb.logs.spellLightShatter.replace('{dmg}', String(dmg))
          : rb.logs.spellLight.replace('{dmg}', String(dmg));
      } else if (spell === 'sacred_flame') {
        const dmg = Math.round((68 + Math.floor(Math.random() * 12)) * focusMul);
        nextBossHp = Math.max(0, nextBossHp - dmg);
        nextBurn = 3;
        nextFlame = 3;
        soundEngine.playRpgMagicCast('flame');
        flashVfx('flame', 'enemy', `-${dmg}`, '#fb923c');
        msg = rb.logs.spellFlame.replace('{dmg}', String(dmg));
      } else if (spell === 'ancient_seal') {
        const dmg = Math.round((36 + Math.floor(Math.random() * 8)) * focusMul);
        nextBossHp = Math.max(0, nextBossHp - dmg);
        nextStun = true;
        nextSeal = 4;
        soundEngine.playRpgMagicCast('seal');
        flashVfx('seal', 'enemy', `-${dmg}`, '#c084fc');
        msg = rb.logs.spellSeal.replace('{dmg}', String(dmg));
      } else {
        const heal = 54;
        nextPlayerHp = Math.min(PLAYER_MAX_HP, nextPlayerHp + heal);
        soundEngine.playRpgMagicCast('heal');
        flashVfx('heal', 'player', `+${heal}`, '#34d399');
        msg = rb.logs.spellHeal.replace('{heal}', String(heal));
      }

      setPlayerMp(nextMp);
      setPlayerHp(nextPlayerHp);
      setEnemyHp(nextBossHp);
      setVeilTurns(nextVeil);
      setBurnTurns(nextBurn);
      setEnemyStunned(nextStun);
      setFlameCd(nextFlame);
      setSealCd(nextSeal);
      setCounterFocus(false);
      setGuarding(false);
      setCombatLog(msg);

      if (nextBossHp <= 0) {
        soundEngine.playRpgVictory();
        voiceEngine.speak(rb.logs.victoryLog, 'narrator', 'relieved', gender);
        setPhase('won');
        setCombatLog(rb.logs.victoryLog);
        timeoutRef.current = window.setTimeout(() => onVictory(), 1450);
        return;
      }

      triggerEnemyTurn({
        nextBossHp,
        nextPlayerHp,
        nextPlayerMp: nextMp,
        isGuarding: false,
        nextVeilTurns: nextVeil,
        nextBurnTurns: nextBurn,
        nextEnemyStunned: nextStun,
        curIntent: intent,
        nextTurn: turn + 1,
        nextFlameCd: nextFlame,
        nextSealCd: nextSeal,
        wasEnraged: enragedAnnounced,
      });
    },
    [
      burnTurns,
      counterFocus,
      enemyHp,
      enemyStunned,
      enragedAnnounced,
      flameCd,
      flashVfx,
      intent,
      onVictory,
      phase,
      playerHp,
      playerMp,
      rb,
      sealCd,
      triggerEnemyTurn,
      turn,
      veilTurns,
    ]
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
          {rb.subtitle} · {rb.turnLabel} {turn}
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
      className={`relative bg-gradient-to-b from-[#111322] via-[#0c0d16] to-[#161117] border border-[#2b2738] ${
        compactHeight || ds.active ? 'p-2 sm:p-3' : 'p-3 sm:p-4'
      } overflow-hidden`}
    >
          <div className="grid grid-cols-2 gap-3 sm:gap-4 items-center">
            {/* Hero (Player + Purifying Sword) */}
            <div className={`flex flex-col items-center ${compactHeight ? 'space-y-1.5' : 'space-y-2'} relative min-w-0`}>
              <div className="w-full space-y-1">
                <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-cyan-200">
                  <span className="truncate">{playerName || rb.playerLabel}</span>
                  <span className="font-mono-tabular shrink-0">
                    {rb.hpLabel} {playerHp}/{PLAYER_MAX_HP}
                  </span>
                </div>
                <div className="h-2 bg-zinc-900 border border-zinc-700 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-transform duration-200 origin-left"
                    style={{ transform: `scaleX(${Math.max(0, playerHp / PLAYER_MAX_HP)})` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-sky-300 font-mono-tabular">
                  <span>{rb.mpLabel}</span>
                  <span>
                    {playerMp}/{PLAYER_MAX_MP}
                  </span>
                </div>
                <div className="h-1.5 bg-zinc-900 border border-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-500 transition-transform duration-200 origin-left"
                    style={{ transform: `scaleX(${Math.max(0, playerMp / PLAYER_MAX_MP)})` }}
                  />
                </div>
              </div>

              <div
                className={`relative flex items-center justify-center w-full ${
                  compactHeight ? 'h-16 sm:h-20' : 'h-20 sm:h-24 md:h-28'
                }`}
              >
                {popText?.target === 'player' && (
                  <div
                    className="absolute -top-1 text-sm sm:text-base font-mono-tabular font-bold z-20 animate-bounce"
                    style={{ color: popText.color }}
                  >
                    {popText.label}
                  </div>
                )}
                <svg
                  viewBox="0 0 120 120"
                  className={`h-full w-auto transition-transform duration-150 ${
                    vfxType === 'enemy_hit' ? '-translate-x-2' : ''
                  }`}
                >
                  <ellipse cx="60" cy="108" rx="28" ry="7" fill="rgba(0,0,0,0.5)" />
                  {/* Hero cloak & uniform */}
                  <rect x="44" y="54" width="32" height="40" rx="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
                  <polygon points="52,54 68,54 60,72" fill="#e2e8f0" />
                  {/* Head */}
                  <circle cx="60" cy="36" r="15" fill="#f2cfb3" />
                  <path
                    d={
                      gender === 'female'
                        ? 'M43 38 C43 16 77 16 77 38 L79 58 L41 58 Z'
                        : 'M44 36 C44 17 76 17 76 36 C68 27 52 27 44 36 Z'
                    }
                    fill="#1c1917"
                  />
                  <circle cx="55" cy="37" r="2" fill="#0f172a" />
                  <circle cx="66" cy="37" r="2" fill="#0f172a" />
                  {/* Purifying Sword Held High */}
                  <line x1="78" y1="74" x2="105" y2="22" stroke="#67e8f9" strokeWidth="5" strokeLinecap="round" />
                  <line x1="78" y1="74" x2="105" y2="22" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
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
              </div>
            </div>

            {/* Boss: The Stalker */}
            <div className={`flex flex-col items-center ${compactHeight ? 'space-y-1.5' : 'space-y-2'} relative min-w-0`}>
              <div className="w-full space-y-1">
                <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-red-300">
                  <span className="truncate">{rb.bossName}</span>
                  <span className="font-mono-tabular shrink-0">
                    {enemyHp}/{enemyMaxHp}
                  </span>
                </div>
                <div className="h-2 bg-zinc-900 border border-red-950 overflow-hidden">
                  <div
                    className="h-full bg-red-600 transition-transform duration-200 origin-left"
                    style={{ transform: `scaleX(${Math.max(0, enemyHp / enemyMaxHp)})` }}
                  />
                </div>
                <div className="text-[10px] sm:text-[11px] font-mono-tabular text-zinc-400 text-right">
                  {Math.round((enemyHp / enemyMaxHp) * 100)}%
                </div>
              </div>

              <div
                className={`relative flex items-center justify-center w-full ${
                  compactHeight ? 'h-16 sm:h-20' : 'h-20 sm:h-24 md:h-28'
                }`}
              >
                {popText?.target === 'enemy' && (
                  <div
                    className="absolute -top-1 text-sm sm:text-base font-mono-tabular font-bold z-20 animate-bounce"
                    style={{ color: popText.color }}
                  >
                    {popText.label}
                  </div>
                )}
                <svg
                  viewBox="0 0 120 120"
                  className={`h-full w-auto transition-transform duration-150 ${
                    phase === 'won'
                      ? 'opacity-20 scale-90'
                      : vfxType && vfxType !== 'enemy_hit' && vfxType !== 'heal'
                        ? 'translate-x-2'
                        : ''
                  }`}
                >
                  <ellipse cx="60" cy="108" rx="32" ry="8" fill="rgba(0,0,0,0.65)" />
                  {/* Dark cloak silhouette */}
                  <path
                    d="M32 104 L42 48 C46 38 74 38 78 48 L88 104 L72 96 L60 105 L48 96 Z"
                    fill="#140b0e"
                    stroke="#7f1d1d"
                    strokeWidth="1.6"
                  />
                  {/* Faceless pale mask head */}
                  <ellipse cx="60" cy="34" rx="14" ry="17" fill="#d6d3d1" />
                  <path d="M51 24 L59 35 M69 24 L61 35" stroke="#991b1b" strokeWidth="2.2" />
                  {/* Shadow claws */}
                  <path d="M36 62 L18 76 M38 68 L22 84" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
                  <path d="M84 62 L102 76 M82 68 L98 84" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
                  {veilTurns > 0 && (
                    <circle cx="60" cy="60" r="44" fill="rgba(88,28,135,0.28)" stroke="#a855f7" strokeWidth="2.5" strokeDasharray="6 4" />
                  )}
                  {vfxType === 'slash' && (
                    <line x1="25" y1="88" x2="95" y2="24" stroke="#67e8f9" strokeWidth="6" strokeLinecap="round" />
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
      {/* Turn Narrative Log */}
      <div
        className={`bg-[#12101a] border border-[#2e293d] ${
          compactHeight || ds.active ? 'px-3 py-1.5 text-[11px] sm:text-xs min-h-[2.2rem]' : 'px-3.5 py-2.5 text-xs sm:text-sm min-h-[2.7rem]'
        } text-[#f1ece6] flex items-center`}
      >
        {combatLog}
      </div>

      {/* Command Menu: Attack / Defend / Magic OR Special Magic Submenu */}
      {!magicMenuOpen ? (
        <div className={`grid ${isLandscapePhone || ds.active ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-3'} gap-2`}>
          <button
            data-gp-item="true"
            disabled={phase !== 'player'}
            onClick={handleBasicAttack}
            className="min-h-[44px] sm:min-h-[48px] px-3 py-1.5 bg-cyan-950/85 hover:bg-cyan-900 disabled:opacity-50 border border-cyan-500/75 text-left flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <Sword className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">{rb.btnAttack}</div>
              {!isLandscapePhone && !ds.active && (
                <div className="text-[11px] text-cyan-200/80 truncate">{rb.btnAttackDesc}</div>
              )}
            </div>
          </button>

          <button
            data-gp-item="true"
            disabled={phase !== 'player'}
            onClick={handleDefend}
            className="min-h-[44px] sm:min-h-[48px] px-3 py-1.5 bg-sky-950/85 hover:bg-sky-900 disabled:opacity-50 border border-sky-500/75 text-left flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-sky-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">{rb.btnDefend}</div>
              {!isLandscapePhone && !ds.active && (
                <div className="text-[11px] text-sky-200/80 truncate">{rb.btnDefendDesc}</div>
              )}
            </div>
          </button>

          <button
            data-gp-item="true"
            disabled={phase !== 'player'}
            onClick={() => {
              soundEngine.playUiClick();
              setMagicMenuOpen(true);
            }}
            className="min-h-[44px] sm:min-h-[48px] px-3 py-1.5 bg-purple-950/85 hover:bg-purple-900 disabled:opacity-50 border border-purple-500/75 text-left flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-purple-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">{rb.btnMagic}</div>
              {!isLandscapePhone && !ds.active && (
                <div className="text-[11px] text-purple-200/80 truncate">{rb.btnMagicDesc}</div>
              )}
            </div>
          </button>
        </div>
      ) : (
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
              const unusable = phase !== 'player' || playerMp < cost || cd > 0;
              return (
                <button
                  key={id}
                  data-gp-item="true"
                  disabled={unusable}
                  onClick={() => handleCastSpell(id)}
                  className={`min-h-[44px] px-3 py-1.5 border text-left flex items-start gap-2 cursor-pointer transition-colors disabled:opacity-45 ${color}`}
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
              setMagicMenuOpen(false);
            }}
            className="min-h-[40px] w-full px-4 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 cursor-pointer"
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
          <div className="mx-auto w-full max-w-2xl space-y-2">
            {commandSection}
          </div>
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
