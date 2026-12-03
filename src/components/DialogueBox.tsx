import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine, VoiceStateSnapshot } from '../audio/voiceEngine';
import { TranslationDict } from '../i18n/translations';
import { ControlMode, DialogueEmotion, DialogueLine, Gender } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import {
  getActiveGamepad,
  isGamepadActionBlocked,
  isGamepadButtonActive,
  markGamepadActionConsumed,
  readGamepadDirection,
  useGamepadConnected,
} from '../utils/gamepad';

interface DialogueBoxProps {
  line: DialogueLine;
  playerName: string;
  playerGender: Gender;
  controlMode: ControlMode;
  playerHp?: number;
  playerSanity?: number;
  isDanger?: boolean;
  protagonistNameOverride?: string;
  inlineDualScreen?: boolean;
  voiceEnabled?: boolean;
  t: TranslationDict;
  onAdvance: () => void;
  onChoice: (actionId: string) => void;
}

const PORTRAIT_MAP = {
  male: '/src/assets/images/portrait_male_student_1795122373764.jpg',
  female: '/src/assets/images/portrait_female_student_1795122374057.jpg',
  stalker: '/src/assets/images/portrait_stalker_1795122373246.jpg',
  yumo: '/src/assets/images/portrait_yumo_student_1795212731099.jpg',
  blonde_ghost: '/src/assets/images/portrait_blonde_ghost_1795457961911.jpg',
  lucy: '/src/assets/images/portrait_lucy_ghost_1795459809531.jpg',
};

const renderHumanDynamicExpression = (
  emotion: DialogueEmotion,
  opts: {
    eyeY?: number;
    mouthY?: number;
    irisColor?: string;
    browColor?: string;
    mouthColor?: string;
    hasMustache?: boolean;
    softSmileDefault?: boolean;
  } = {}
) => {
  const eyeY = opts.eyeY ?? 41;
  const mouthY = opts.mouthY ?? 49.5;
  const irisColor = opts.irisColor ?? '#1e293b';
  const browColor = opts.browColor ?? '#1c1917';
  const mouthColor = opts.mouthColor ?? '#8b4a39';

  const isWorried = emotion === 'scared' || emotion === 'panicked';
  const isHurt = emotion === 'hurt';
  const isDetermined = emotion === 'determined';
  const isRelieved = emotion === 'relieved';
  const isMenacing = emotion === 'menacing';

  return (
    <g>
      {/* Cheek emotion tint / sweat / scuff */}
      {isRelieved && (
        <>
          <ellipse cx="38.5" cy={eyeY + 5} rx="3.2" ry="1.6" fill="#fb7185" fillOpacity="0.32" />
          <ellipse cx="61.5" cy={eyeY + 5} rx="3.2" ry="1.6" fill="#fb7185" fillOpacity="0.32" />
        </>
      )}
      {isWorried && (
        <ellipse cx="50" cy={eyeY - 6} rx="11" ry="4" fill="#6366f1" fillOpacity="0.14" />
      )}
      {isHurt && (
        <>
          <path d="M58 45 L63 43 M59 47 L64 45" stroke="#b91c1c" strokeWidth="1.2" strokeLinecap="round" />
          <rect x="37" y="44.5" width="5.5" height="2.6" rx="0.6" transform="rotate(-12 39 45)" fill="#fef3c7" stroke="#d97706" strokeWidth="0.5" />
        </>
      )}

      {/* Dynamic Eyebrows */}
      {isWorried ? (
        <>
          <path d={`M39 ${eyeY - 4.5} Q43.5 ${eyeY - 8} 47 ${eyeY - 5.5}`} stroke={browColor} strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <path d={`M53 ${eyeY - 5.5} Q56.5 ${eyeY - 8} 61 ${eyeY - 4.5}`} stroke={browColor} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </>
      ) : isDetermined || isMenacing ? (
        <>
          <path d={`M39 ${eyeY - 6.5} L47 ${eyeY - 3.8}`} stroke={browColor} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d={`M61 ${eyeY - 6.5} L53 ${eyeY - 3.8}`} stroke={browColor} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      ) : isHurt ? (
        <>
          <path d={`M39 ${eyeY - 4} L47 ${eyeY - 6}`} stroke={browColor} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d={`M61 ${eyeY - 4} L53 ${eyeY - 6}`} stroke={browColor} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </>
      ) : isRelieved ? (
        <>
          <path d={`M39.5 ${eyeY - 5.5} Q43.5 ${eyeY - 7.5} 46.8 ${eyeY - 5.2}`} stroke={browColor} strokeWidth="1.35" fill="none" strokeLinecap="round" />
          <path d={`M53.2 ${eyeY - 5.2} Q56.5 ${eyeY - 7.5} 60.5 ${eyeY - 5.5}`} stroke={browColor} strokeWidth="1.35" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d={`M39.5 ${eyeY - 5} Q43.5 ${eyeY - 6} 46.8 ${eyeY - 5}`} stroke={browColor} strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <path d={`M53.2 ${eyeY - 5} Q56.5 ${eyeY - 6} 60.5 ${eyeY - 5}`} stroke={browColor} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </>
      )}

      {/* Dynamic Eyes */}
      {isHurt ? (
        <>
          <path d={`M40 ${eyeY + 1} Q43.5 ${eyeY - 2.2} 47 ${eyeY + 1}`} stroke="#1c1917" strokeWidth="1.9" fill="none" strokeLinecap="round" />
          <path d={`M53 ${eyeY + 1} Q56.5 ${eyeY - 2.2} 60 ${eyeY + 1}`} stroke="#1c1917" strokeWidth="1.9" fill="none" strokeLinecap="round" />
          <circle cx="40.2" cy={eyeY + 2.8} r="1.1" fill="#60a5fa" />
        </>
      ) : isRelieved ? (
        <>
          <path d={`M40.2 ${eyeY + 0.6} Q43.5 ${eyeY - 2.6} 46.8 ${eyeY + 0.6}`} stroke="#1c1917" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d={`M53.2 ${eyeY + 0.6} Q56.5 ${eyeY - 2.6} 59.8 ${eyeY + 0.6}`} stroke="#1c1917" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse
            cx="43.5"
            cy={eyeY}
            rx={isWorried ? 3.5 : 3.1}
            ry={emotion === 'panicked' ? 3.2 : isDetermined ? 2.1 : 2.5}
            fill="#ffffff"
          />
          <circle
            cx="43.5"
            cy={eyeY + (isMenacing ? 0.3 : 0)}
            r={emotion === 'panicked' ? 1.25 : 1.95}
            fill={irisColor}
          />
          <circle cx="44.3" cy={eyeY - 0.7} r={emotion === 'panicked' ? 0.85 : 0.7} fill="#ffffff" />

          <ellipse
            cx="56.5"
            cy={eyeY}
            rx={isWorried ? 3.5 : 3.1}
            ry={emotion === 'panicked' ? 3.2 : isDetermined ? 2.1 : 2.5}
            fill="#ffffff"
          />
          <circle
            cx="56.5"
            cy={eyeY + (isMenacing ? 0.3 : 0)}
            r={emotion === 'panicked' ? 1.25 : 1.95}
            fill={irisColor}
          />
          <circle cx="57.3" cy={eyeY - 0.7} r={emotion === 'panicked' ? 0.85 : 0.7} fill="#ffffff" />

          {emotion === 'scared' && (
            <>
              <circle cx="40.5" cy={eyeY + 2.6} r="0.95" fill="#93c5fd" />
              <circle cx="59.5" cy={eyeY + 2.6} r="0.95" fill="#93c5fd" />
            </>
          )}
        </>
      )}

      {opts.hasMustache && (
        <path d={`M41 ${mouthY - 0.5} Q50 ${mouthY - 3.2} 59 ${mouthY - 0.5}`} stroke="#475569" strokeWidth="2.5" fill="none" />
      )}

      {/* Dynamic Mouth */}
      {emotion === 'panicked' ? (
        <ellipse cx="50" cy={mouthY + 1} rx="3.4" ry="3.8" fill="#450a0a" stroke={mouthColor} strokeWidth="1.2" />
      ) : emotion === 'scared' ? (
        <path d={`M45.5 ${mouthY + 1.2} Q47.8 ${mouthY - 0.8} 50 ${mouthY + 1} Q52.2 ${mouthY - 0.8} 54.5 ${mouthY + 1.2}`} stroke={mouthColor} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      ) : isHurt ? (
        <path d={`M44.5 ${mouthY + 2} Q50 ${mouthY - 1.5} 55.5 ${mouthY + 2}`} stroke={mouthColor} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      ) : isDetermined ? (
        <path d={`M45.5 ${mouthY + 0.5} L54.5 ${mouthY - 0.4}`} stroke={mouthColor} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      ) : isMenacing ? (
        <path d={`M44.5 ${mouthY} Q50 ${mouthY + 2.8} 56 ${mouthY - 1.2}`} stroke={mouthColor} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      ) : isRelieved || opts.softSmileDefault ? (
        <path d={`M44.5 ${mouthY - 0.5} Q50 ${mouthY + 4} 55.5 ${mouthY - 0.5}`} stroke={mouthColor} strokeWidth="1.7" fill="none" strokeLinecap="round" />
      ) : (
        <path d={`M46 ${mouthY} Q50 ${mouthY + 1.4} 54 ${mouthY}`} stroke={mouthColor} strokeWidth="1.55" fill="none" strokeLinecap="round" />
      )}
    </g>
  );
};

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  line,
  playerName,
  playerGender,
  controlMode,
  playerHp = 100,
  playerSanity = 100,
  isDanger = false,
  protagonistNameOverride,
  inlineDualScreen = false,
  voiceEnabled = true,
  t,
  onAdvance,
  onChoice,
}) => {
  const [visibleChars, setVisibleChars] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState(0);
  const [voiceState, setVoiceState] = useState<VoiceStateSnapshot>(() => voiceEngine.getState());
  const { layout, isLandscapePhone } = useViewportLayout();
  const ds = useDualScreen();
  const compactDual = inlineDualScreen && ds.bottomPanePx < 225;
  const gamepadConnected = useGamepadConnected();
  const showGamepadHighlight = controlMode === 'gamepad' || gamepadConnected;

  useEffect(() => voiceEngine.subscribe(setVoiceState), []);
  const activePlayerLabel = protagonistNameOverride || playerName;
  const fullText = line.text.replace(/\{name\}/g, activePlayerLabel);
  const isFinished = visibleChars >= fullText.length;

  useEffect(() => {
    setVisibleChars(0);
    setSelectedChoice(0);
  }, [line]);

  useEffect(() => {
    if (visibleChars >= fullText.length) return;
    const blipSpeaker =
      line.speaker === 'player' && protagonistNameOverride === t.sebastianName
        ? 'sebastian'
        : line.speaker === 'player' && protagonistNameOverride === t.firstVictimName
          ? 'mateus_1984'
          : line.speaker;
    const timer = window.setTimeout(() => {
      setVisibleChars((c) => c + 2);
      if (visibleChars % 4 === 0 && !voiceEnabled) {
        soundEngine.playDialogueBlip(blipSpeaker);
      }
    }, 18);
    return () => window.clearTimeout(timer);
  }, [visibleChars, fullText, line.speaker, protagonistNameOverride, t.firstVictimName, t.sebastianName, voiceEnabled]);

  const handleInteract = useCallback(() => {
    if (!isFinished) {
      setVisibleChars(fullText.length);
      return;
    }
    if (!line.choices || line.choices.length === 0) {
      markGamepadActionConsumed(200);
      soundEngine.playUiClick();
      onAdvance();
    }
  }, [fullText.length, isFinished, line.choices, onAdvance]);

  // Keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isFinished && line.choices && line.choices.length > 0) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          soundEngine.playUiClick();
          setSelectedChoice((idx) => (idx + 1) % line.choices!.length);
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          soundEngine.playUiClick();
          setSelectedChoice((idx) => (idx - 1 + line.choices!.length) % line.choices!.length);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const picked = line.choices[selectedChoice] ?? line.choices[0];
          markGamepadActionConsumed(220);
          soundEngine.playUiClick();
          onChoice(picked.actionId);
          return;
        }
      }
      if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e') {
        if (!line.choices || line.choices.length === 0 || !isFinished) {
          e.preventDefault();
          handleInteract();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleInteract, isFinished, line.choices, onChoice, selectedChoice]);

  // Gamepad support inside dialogue (persistent button state across lines + mobile POV hat axes[9] + transition cooldown)
  const selectedChoiceRef = useRef(selectedChoice);
  selectedChoiceRef.current = selectedChoice;
  const isFinishedRef = useRef(isFinished);
  isFinishedRef.current = isFinished;
  const lineRef = useRef(line);
  lineRef.current = line;
  const fullTextLenRef = useRef(fullText.length);
  fullTextLenRef.current = fullText.length;
  const onAdvanceRef = useRef(onAdvance);
  onAdvanceRef.current = onAdvance;
  const onChoiceRef = useRef(onChoice);
  onChoiceRef.current = onChoice;

  useEffect(() => {
    markGamepadActionConsumed(170);
    const prevButtons = new Set<number>();
    const initialPad = getActiveGamepad();
    if (initialPad) {
      initialPad.buttons.forEach((b, i) => {
        if (b?.pressed || (b?.value ?? 0) > 0.45) prevButtons.add(i);
      });
    }

    let lastDirMove = 0;

    const interval = window.setInterval(() => {
      const pad = getActiveGamepad();
      if (!pad) return;

      const curLine = lineRef.current;
      const choices = curLine.choices;
      if (isFinishedRef.current && choices && choices.length > 0) {
        const now = performance.now();
        const dir = readGamepadDirection(pad);
        const step =
          dir === 'left' || dir === 'up' ? -1 : dir === 'right' || dir === 'down' ? 1 : 0;
        if (step !== 0 && now - lastDirMove > 175) {
          lastDirMove = now;
          setSelectedChoice((idx) => (idx + step + choices.length) % choices.length);
          soundEngine.playUiClick();
        }
      }

      const checkEdge = (idx: number, fn: () => void) => {
        const pressed = isGamepadButtonActive(pad, idx, 0.45);
        if (pressed && !prevButtons.has(idx)) {
          prevButtons.add(idx);
          fn();
        } else if (!pressed && !isGamepadButtonActive(pad, idx, 0.25)) {
          prevButtons.delete(idx);
        }
      };

      // A button
      checkEdge(0, () => {
        if (isGamepadActionBlocked()) return;
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl && typeof activeEl.blur === 'function') {
          try {
            activeEl.blur();
          } catch {}
        }

        if (!isFinishedRef.current) {
          markGamepadActionConsumed(140);
          setVisibleChars(fullTextLenRef.current);
          return;
        }
        const liveChoices = lineRef.current.choices;
        if (liveChoices && liveChoices.length > 0) {
          const picked = liveChoices[selectedChoiceRef.current] ?? liveChoices[0];
          markGamepadActionConsumed(230);
          soundEngine.playUiClick();
          onChoiceRef.current(picked.actionId);
        } else {
          markGamepadActionConsumed(210);
          soundEngine.playUiClick();
          onAdvanceRef.current();
        }
      });

      // B button skips typing or advances non-choice dialogue cleanly
      checkEdge(1, () => {
        if (isGamepadActionBlocked()) return;
        if (!isFinishedRef.current) {
          markGamepadActionConsumed(140);
          setVisibleChars(fullTextLenRef.current);
        } else if (!lineRef.current.choices || lineRef.current.choices.length === 0) {
          markGamepadActionConsumed(210);
          soundEngine.playUiClick();
          onAdvanceRef.current();
        }
      });
    }, 32);

    return () => {
      markGamepadActionConsumed(200);
      window.clearInterval(interval);
    };
  }, []);

  const useSebastianPortrait =
    line.speaker === 'sebastian' ||
    (line.speaker === 'player' && protagonistNameOverride === t.sebastianName);

  const useMateus1984Portrait =
    line.speaker === 'mateus_1984' ||
    (line.speaker === 'player' && protagonistNameOverride === t.firstVictimName);

  const useSikoPortrait =
    line.speaker === 'player' && protagonistNameOverride === t.sikoName;

  const portraitSrc =
    useSebastianPortrait ||
    useMateus1984Portrait ||
    useSikoPortrait ||
    line.speaker === 'janitor' ||
    line.speaker === 'night_guard' ||
    line.speaker === 'mother' ||
    line.speaker === 'red_girl' ||
    line.speaker === 'fg_puppet' ||
    line.speaker === 'fg_teacher' ||
    line.speaker === 'wl_milita' ||
    line.speaker === 'wl_spirit'
      ? null
      : line.speaker === 'player'
        ? PORTRAIT_MAP[playerGender]
        : line.speaker === 'stalker'
          ? PORTRAIT_MAP.stalker
          : line.speaker === 'blonde_ghost'
            ? PORTRAIT_MAP.blonde_ghost
            : line.speaker === 'lucy'
              ? PORTRAIT_MAP.lucy
              : line.speaker === 'yumo'
                ? PORTRAIT_MAP.yumo
                : null;

  const speakerLabel =
    line.customSpeaker ||
    (line.speaker === 'sebastian'
      ? t.sebastianName
      : line.speaker === 'mateus_1984'
        ? t.firstVictimName
        : line.speaker === 'night_guard'
          ? t.nightGuardName
          : line.speaker === 'mother'
            ? t.motherName
            : line.speaker === 'red_girl'
              ? t.redGirlName
              : line.speaker === 'fg_puppet'
                ? t.fgPuppetName
                : line.speaker === 'fg_teacher'
                  ? t.fgTeacherName
                  : line.speaker === 'wl_milita'
                    ? t.wlMilitaName
                    : line.speaker === 'wl_spirit'
                      ? t.wlSpiritName
                      : line.speaker === 'janitor'
                        ? t.janitorName
                        : line.speaker === 'player'
                          ? activePlayerLabel
                          : line.speaker === 'stalker'
                            ? t.stalkerName
                            : line.speaker === 'blonde_ghost'
                              ? t.blondeGhostName
                              : line.speaker === 'lucy'
                                ? t.lucyName
                                : line.speaker === 'guardian_ghost'
                                  ? t.guardianGhostName
                                  : line.speaker === 'first_victim'
                                    ? t.firstVictimName
                                    : line.speaker === 'yumo'
                                      ? t.yumoName
                                      : t.narratorName);

  // Determine character facial/atmospheric expression
  const emotion: DialogueEmotion =
    line.emotion ??
    (line.speaker === 'stalker' ||
    line.speaker === 'janitor' ||
    line.speaker === 'blonde_ghost' ||
    line.speaker === 'red_girl' ||
    line.speaker === 'fg_puppet' ||
    line.speaker === 'wl_spirit' ||
    line.speaker === 'guardian_ghost' ||
    line.speaker === 'first_victim'
      ? 'menacing'
      : playerHp <= 35
        ? 'hurt'
        : playerSanity < 35 || isDanger
          ? 'panicked'
          : 'neutral');

  const emotionLabel = t.emotions?.[emotion];
  const isTrembling = emotion === 'panicked' || emotion === 'hurt';

  const effectiveVoiceSpeaker = useSebastianPortrait
    ? 'sebastian'
    : useMateus1984Portrait
      ? 'mateus_1984'
      : line.speaker;
  const effectiveVoiceGender: Gender =
    useSikoPortrait || useSebastianPortrait || useMateus1984Portrait ? 'male' : playerGender;

  const voiceParamsRef = useRef({
    speaker: effectiveVoiceSpeaker,
    emotion,
    gender: effectiveVoiceGender,
  });
  voiceParamsRef.current = {
    speaker: effectiveVoiceSpeaker,
    emotion,
    gender: effectiveVoiceGender,
  };

  // Character & Narrator voice narration synchronized with active dialogue line
  useEffect(() => {
    if (!voiceEnabled) {
      voiceEngine.stop();
      return;
    }
    const { speaker, emotion: activeEmotion, gender } = voiceParamsRef.current;
    const timer = window.setTimeout(() => {
      voiceEngine.speak(fullText, speaker, activeEmotion, gender);
    }, 45);
    return () => {
      window.clearTimeout(timer);
      voiceEngine.stop();
    };
  }, [line, fullText, voiceEnabled]);

  const portraitFilterClass =
    emotion === 'hurt'
      ? 'contrast-125 saturate-75 brightness-90 scale-[1.03]'
      : emotion === 'panicked'
        ? 'contrast-125 saturate-50 brightness-90 scale-[1.05]'
        : emotion === 'scared'
          ? 'contrast-115 saturate-60 brightness-90 scale-[1.02]'
          : emotion === 'menacing'
            ? 'contrast-130 brightness-75 scale-[1.04]'
            : emotion === 'determined'
              ? 'contrast-110 saturate-115 brightness-105 scale-[1.02]'
              : emotion === 'relieved'
                ? 'brightness-110 saturate-115'
                : '';

  const portraitBorderClass =
    emotion === 'hurt' || emotion === 'menacing'
      ? 'border-red-600/90 shadow-[inset_0_0_12px_rgba(220,38,38,0.45)]'
      : emotion === 'panicked' || emotion === 'scared'
        ? 'border-indigo-400/80 shadow-[inset_0_0_10px_rgba(99,102,241,0.35)]'
        : emotion === 'determined'
          ? 'border-amber-400/85 shadow-[inset_0_0_10px_rgba(245,158,11,0.35)]'
          : emotion === 'relieved'
            ? 'border-emerald-400/85 shadow-[inset_0_0_10px_rgba(52,211,153,0.35)]'
            : 'border-[#524650]';

  const boxWidthClass = compactDual
    ? 'max-w-none p-2 gap-2'
    : inlineDualScreen
      ? 'max-w-none p-3 gap-3'
      : layout === 'pc'
        ? 'max-w-4xl p-5 gap-4'
        : layout === 'tablet'
          ? 'max-w-3xl p-4 gap-4'
          : isLandscapePhone
            ? 'max-w-2xl p-3 gap-3'
            : 'max-w-xl p-3.5 gap-3';

  const portraitSizeClass = compactDual
    ? 'w-12 h-12'
    : inlineDualScreen
      ? 'w-16 h-16 sm:w-20 sm:h-20'
      : layout === 'pc'
        ? 'w-28 h-28'
        : layout === 'tablet'
          ? 'w-24 h-24'
          : isLandscapePhone
            ? 'w-14 h-14'
            : 'w-16 h-16';

  return (
    <div
      className={
        inlineDualScreen
          ? 'relative w-full h-full flex flex-col justify-center p-1 pointer-events-auto'
          : 'absolute inset-x-0 bottom-2.5 sm:bottom-4 z-30 flex justify-center px-2.5 sm:px-4 pb-[env(safe-area-inset-bottom)] pointer-events-auto'
      }
    >
      <div
        onClick={handleInteract}
        className={`w-full ${boxWidthClass} ${
          inlineDualScreen ? 'h-full max-h-full' : 'max-h-[68dvh]'
        } overflow-y-auto bg-[#0b0a0e]/95 border-2 border-[#3f383f] shadow-2xl flex flex-row items-start sm:items-stretch cursor-pointer`}
      >
        {(portraitSrc ||
          useSebastianPortrait ||
          useMateus1984Portrait ||
          useSikoPortrait ||
          line.speaker === 'janitor' ||
          line.speaker === 'night_guard' ||
          line.speaker === 'mother' ||
          line.speaker === 'red_girl' ||
          line.speaker === 'fg_puppet' ||
          line.speaker === 'fg_teacher' ||
          line.speaker === 'wl_milita' ||
          line.speaker === 'wl_spirit' ||
          line.speaker === 'guardian_ghost' ||
          line.speaker === 'first_victim') && (
          <div
            className={`${portraitSizeClass} relative shrink-0 border-2 ${portraitBorderClass} bg-[#070709] overflow-hidden ${
              isTrembling ? 'animate-portrait-tremble' : ''
            }`}
          >
            {portraitSrc ? (
              <img
                src={portraitSrc}
                alt={speakerLabel}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover transition-all duration-200 ${portraitFilterClass}`}
              />
            ) : useMateus1984Portrait ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#1f181c] via-[#0e0b10] to-[#050507]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="mateus1984Bg" cx="50%" cy="44%" r="54%">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="46" r="46" fill="url(#mateus1984Bg)" />
                {/* 1984 Academy Blazer & Crimson Tie */}
                <path d="M20 98 L28 60 C32 52 68 52 72 60 L80 98 Z" fill="#272026" stroke="#524650" strokeWidth="1.4" />
                <polygon points="41,56 50,74 59,56" fill="#f3eee8" />
                <polygon points="47,59 50,76 53,59" fill="#991b1b" />
                {/* Face */}
                <ellipse cx="50" cy="40" rx="15" ry="17" fill="#eecab0" />
                {/* Dark tousled 1984 student hair */}
                <path
                  d="M32 39 C31 15 69 15 68 39 C64 28 57 25 50 23 C43 25 36 28 32 39 Z"
                  fill="#1c1917"
                />
                <path
                  d="M35 32 L42 39 L48 28 L55 38 L64 30 L67 37 C66 22 57 16 49 16 C40 16 34 23 35 32 Z"
                  fill="#292524"
                />
                {/* Dynamic expression features */}
                {renderHumanDynamicExpression(emotion, {
                  eyeY: 42,
                  mouthY: 50,
                  irisColor: '#292524',
                  browColor: '#1c1917',
                  mouthColor: '#9a6b52',
                })}
              </svg>
            ) : line.speaker === 'night_guard' ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#131922] via-[#0a0d12] to-[#040507]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="guardLanternBg" cx="50%" cy="46%" r="52%">
                    <stop offset="0%" stopColor="#fde047" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="46" r="46" fill="url(#guardLanternBg)" />
                {/* Night Watchman Jacket & Badge */}
                <path d="M18 98 L26 58 C30 50 70 50 74 58 L82 98 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.4" />
                <polygon points="33,66 39,66 37,74 35,74" fill="#fbbf24" />
                {/* Intact living watchman face */}
                <ellipse cx="50" cy="42" rx="14.5" ry="16" fill="#e7c3a8" />
                <path d="M32 31 L68 31 L64 19 L36 19 Z" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
                <path d="M29 32 L71 32 L67 36 L33 36 Z" fill="#0f172a" />
                {renderHumanDynamicExpression(emotion, {
                  eyeY: 42,
                  mouthY: 52.5,
                  irisColor: '#0f172a',
                  browColor: '#334155',
                  mouthColor: '#7c2d12',
                  hasMustache: true,
                })}
              </svg>
            ) : line.speaker === 'mother' ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#33221d] via-[#1c1311] to-[#0b0807]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="motherWarmBg" cx="50%" cy="44%" r="54%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="46" r="46" fill="url(#motherWarmBg)" />
                {/* Warm cardigan & morning scarf */}
                <path d="M18 98 L27 59 C31 51 69 51 73 59 L82 98 Z" fill="#b45309" stroke="#f59e0b" strokeWidth="1.2" />
                <polygon points="40,56 50,74 60,56" fill="#fef3c7" />
                {/* Shoulder-length chestnut hair */}
                <path d="M30 46 C28 18 72 18 70 46 L74 72 L26 72 Z" fill="#5c3a21" />
                {/* Warm expressive face */}
                <ellipse cx="50" cy="41" rx="14.5" ry="16" fill="#f5d0b5" />
                <path d="M33 38 C34 19 66 19 67 38 C59 27 42 27 33 38 Z" fill="#4a2c18" />
                {renderHumanDynamicExpression(emotion, {
                  eyeY: 41,
                  mouthY: 50,
                  irisColor: '#292524',
                  browColor: '#4a2c18',
                  mouthColor: '#991b1b',
                  softSmileDefault: true,
                })}
              </svg>
            ) : useSebastianPortrait ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#171b26] via-[#0c0e14] to-[#050608]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="sebastianBg" cx="50%" cy="42%" r="54%">
                    <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="46" r="46" fill="url(#sebastianBg)" />
                {/* 1985 School Blazer & Tie */}
                <path d="M20 98 L28 60 C32 52 68 52 72 60 L80 98 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.4" />
                <polygon points="41,56 50,74 59,56" fill="#f8fafc" />
                <polygon points="47,59 50,76 53,59" fill="#334155" />
                {/* Face */}
                <ellipse cx="50" cy="40" rx="15" ry="17" fill="#f5d6bc" />
                {/* Tousled Blonde Hair */}
                <path
                  d="M32 39 C31 15 69 15 68 39 C64 28 57 25 50 23 C43 25 36 28 32 39 Z"
                  fill="#facc15"
                />
                <path
                  d="M35 32 L42 40 L48 29 L55 39 L63 30 L67 37 C66 22 57 16 49 16 C40 16 34 23 35 32 Z"
                  fill="#eab308"
                />
                {renderHumanDynamicExpression(emotion, {
                  eyeY: 42,
                  mouthY: 50,
                  irisColor: '#2563eb',
                  browColor: '#a16207',
                  mouthColor: '#9a6b52',
                })}
              </svg>
            ) : line.speaker === 'janitor' ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#17090b] via-[#09090b] to-[#030304]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="janitorRedAura" cx="50%" cy="44%" r="48%">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="45" r="46" fill="url(#janitorRedAura)" />
                {/* Dark Janitor Overalls & Coat */}
                <path d="M18 98 L26 58 C30 50 70 50 74 58 L82 98 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="1.4" />
                {/* Shadowed gaunt face under janitor cap */}
                <ellipse cx="50" cy="42" rx="14" ry="16" fill="#18181b" />
                <path d="M32 32 L68 32 L64 20 L36 20 Z" fill="#09090b" stroke="#27272a" strokeWidth="1.2" />
                <path d="M29 33 L71 33 L67 37 L33 37 Z" fill="#09090b" />
                {/* Piercing glowing red eyes */}
                <circle cx="43.5" cy="43" r="4.5" fill="#dc2626" fillOpacity="0.45" />
                <circle cx="43.5" cy="43" r="2.4" fill="#ef4444" />
                <circle cx="43.5" cy="43" r="0.9" fill="#fecaca" />
                <circle cx="56.5" cy="43" r="4.5" fill="#dc2626" fillOpacity="0.45" />
                <circle cx="56.5" cy="43" r="2.4" fill="#ef4444" />
                <circle cx="56.5" cy="43" r="0.9" fill="#fecaca" />
                <path d="M44 52 Q50 49 56 52" stroke="#52525b" strokeWidth="1.6" fill="none" />
              </svg>
            ) : line.speaker === 'first_victim' ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#16111e] via-[#0b0910] to-[#050508]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="victimGhostAura" cx="50%" cy="45%" r="50%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="48" r="46" fill="url(#victimGhostAura)" />
                {/* Ghostly 1984 student uniform silhouette */}
                <path
                  d="M24 96 L30 56 C33 48 67 48 70 56 L76 96 Z"
                  fill="#1e293b"
                  fillOpacity="0.88"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                />
                <polygon points="44,54 50,64 56,54" fill="#cbd5e1" fillOpacity="0.7" />
                <ellipse cx="50" cy="39" rx="14" ry="16" fill="#cbd5e1" fillOpacity="0.9" />
                {/* Dark tousled student hair */}
                <path
                  d="M34 38 C34 20 66 20 66 38 C60 30 52 32 50 28 C46 32 40 31 34 38 Z"
                  fill="#0f172a"
                />
                {/* Hollow amber-white haunted eyes */}
                <circle cx="44" cy="40" r="3" fill="#09090b" />
                <circle cx="44" cy="40" r="1.5" fill="#fde047" />
                <circle cx="56" cy="40" r="3" fill="#09090b" />
                <circle cx="56" cy="40" r="1.5" fill="#fde047" />
                <path d="M46 49 Q50 47 54 49" stroke="#1e293b" strokeWidth="1.8" fill="none" />
              </svg>
            ) : line.speaker === 'red_girl' ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#2b0509] via-[#130305] to-[#050102]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="redGirlAura" cx="50%" cy="44%" r="52%">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="46" r="46" fill="url(#redGirlAura)" />
                {/* Blood-soaked crimson dress */}
                <path
                  d="M18 98 L28 56 C32 49 68 49 72 56 L82 98 Z"
                  fill="#7f1d1d"
                  stroke="#dc2626"
                  strokeWidth="1.4"
                />
                <polygon points="40,56 50,74 60,56" fill="#991b1b" />
                {/* Dark jagged bob hair */}
                <path
                  d="M27 56 C24 18 76 18 73 56 L77 74 L68 68 L64 76 L36 76 L32 68 L23 74 Z"
                  fill="#09090b"
                />
                {/* Corpse-pale blood-splattered face */}
                <ellipse cx="50" cy="41" rx="14.5" ry="16" fill="#d6d3d1" />
                <path
                  d="M34 35 C36 20 64 20 66 35 L60 28 L52 34 L46 27 L39 34 Z"
                  fill="#09090b"
                />
                {/* Crimson blood streaks */}
                <path d="M41 44 L40 54 M59 44 L61 55 M48 29 L49 36" stroke="#b91c1c" strokeWidth="1.6" strokeLinecap="round" />
                {/* Glowing bloodshot eyes */}
                <circle cx="43.5" cy="41" r="4" fill="#991b1b" fillOpacity="0.6" />
                <circle cx="43.5" cy="41" r="2.2" fill="#ef4444" />
                <circle cx="43.5" cy="41" r="0.9" fill="#fef2f2" />
                <circle cx="56.5" cy="41" r="4" fill="#991b1b" fillOpacity="0.6" />
                <circle cx="56.5" cy="41" r="2.2" fill="#ef4444" />
                <circle cx="56.5" cy="41" r="0.9" fill="#fef2f2" />
                {/* Eerie unmoving grin */}
                <path d="M43 50 Q50 53 57 50" stroke="#7f1d1d" strokeWidth="1.8" fill="none" />
              </svg>
            ) : line.speaker === 'fg_puppet' ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#170508] via-[#0c0406] to-[#040203]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="fgPuppetGlow" cx="50%" cy="44%" r="52%">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="46" r="46" fill="url(#fgPuppetGlow)" />
                {/* Suit & Red Bowtie */}
                <path d="M18 98 L28 60 C33 53 67 53 72 60 L82 98 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
                <polygon points="41,58 50,74 59,58" fill="#f4f4f5" />
                <polygon points="43,63 50,67 43,71" fill="#dc2626" />
                <polygon points="57,63 50,67 57,71" fill="#dc2626" />
                <circle cx="50" cy="67" r="2.2" fill="#991b1b" />
                {/* Puppet Head & Hair */}
                <path d="M30 42 C29 14 71 14 70 42 Z" fill="#09090b" />
                <ellipse cx="50" cy="41" rx="15" ry="17" fill="#f4f4f5" stroke="#a1a1aa" strokeWidth="1" />
                {/* Red cheek spirals */}
                <circle cx="38" cy="45" r="3.4" fill="none" stroke="#dc2626" strokeWidth="1.5" />
                <circle cx="38" cy="45" r="1.1" fill="#dc2626" />
                <circle cx="62" cy="45" r="3.4" fill="none" stroke="#dc2626" strokeWidth="1.5" />
                <circle cx="62" cy="45" r="1.1" fill="#dc2626" />
                {/* Dark sockets & glowing red pupils */}
                <circle cx="43.5" cy="37" r="4" fill="#09090b" />
                <circle cx="43.5" cy="37" r="1.6" fill="#ef4444" />
                <circle cx="56.5" cy="37" r="4" fill="#09090b" />
                <circle cx="56.5" cy="37" r="1.6" fill="#ef4444" />
                {/* Articulated jaw lines */}
                <line x1="41" y1="48" x2="41" y2="57" stroke="#52525b" strokeWidth="1.2" />
                <line x1="59" y1="48" x2="59" y2="57" stroke="#52525b" strokeWidth="1.2" />
                <path d="M43 51 Q50 54 57 51" stroke="#09090b" strokeWidth="1.8" fill="none" />
              </svg>
            ) : line.speaker === 'fg_teacher' ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#0b1815] via-[#091112] to-[#050608]"
                aria-label={speakerLabel}
              >
                <path d="M18 98 L28 58 C33 52 67 52 72 58 L82 98 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.4" />
                <polygon points="42,56 50,74 58,56" fill="#e2e8f0" />
                <polygon points="48,59 50,75 52,59" fill="#0f766e" />
                <ellipse cx="50" cy="39" rx="14" ry="16" fill="#e6bfa3" />
                <path d="M35 35 C35 18 65 18 65 35 C60 27 40 27 35 35 Z" fill="#334155" />
                {renderHumanDynamicExpression(emotion, {
                  eyeY: 39.5,
                  mouthY: 49,
                  irisColor: '#0f172a',
                  browColor: '#334155',
                  mouthColor: '#7c2d12',
                })}
                {/* Glasses over dynamic eyes */}
                <rect x="38.5" y="36" width="9.5" height="7" rx="1.5" fill="none" stroke="#cbd5e1" strokeWidth="1.4" />
                <rect x="52" y="36" width="9.5" height="7" rx="1.5" fill="none" stroke="#cbd5e1" strokeWidth="1.4" />
                <line x1="48" y1="39.5" x2="52" y2="39.5" stroke="#cbd5e1" strokeWidth="1.4" />
              </svg>
            ) : useSikoPortrait ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#0f172a] via-[#0c111e] to-[#05060a]"
                aria-label={speakerLabel}
              >
                <path d="M18 98 L28 58 C33 52 67 52 72 58 L82 98 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.4" />
                <polygon points="41,56 50,74 59,56" fill="#f8fafc" />
                <polygon points="47,59 50,75 53,59" fill="#0284c7" />
                {/* Artist beret & chestnut hair */}
                <ellipse cx="50" cy="40" rx="14.5" ry="16" fill="#f3d2b8" />
                <path d="M31 35 C29 14 71 14 69 35 C62 24 38 24 31 35 Z" fill="#292524" />
                <ellipse cx="49" cy="21" rx="17" ry="6.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
                {renderHumanDynamicExpression(emotion, {
                  eyeY: 41,
                  mouthY: 49.5,
                  irisColor: '#0f172a',
                  browColor: '#292524',
                  mouthColor: '#9a6b52',
                })}
              </svg>
            ) : line.speaker === 'wl_milita' ? (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#172536] via-[#0d141f] to-[#05080d]"
                aria-label={speakerLabel}
              >
                <path d="M18 98 L28 58 C33 52 67 52 72 58 L82 98 Z" fill="#1e293b" stroke="#7dd3fc" strokeWidth="1.4" />
                <polygon points="42,57 50,72 58,57" fill="#f8fafc" />
                <polygon points="46,60 50,66 54,60" fill="#e0f2fe" />
                <path d="M27 52 C26 16 74 16 73 52 L76 76 L24 76 Z" fill="#3f2720" />
                <ellipse cx="50" cy="40" rx="14" ry="15.5" fill="#f6d8c0" />
                <path d="M34 36 C36 20 64 20 66 36 C59 27 41 27 34 36 Z" fill="#2b1914" />
                {renderHumanDynamicExpression(emotion, {
                  eyeY: 41,
                  mouthY: 49.5,
                  irisColor: '#1e293b',
                  browColor: '#2b1914',
                  mouthColor: '#9a5b52',
                })}
              </svg>
            ) : (
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full bg-gradient-to-b from-[#0b1322] via-[#090910] to-[#050508]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="ghostAura" cx="50%" cy="45%" r="50%">
                    <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="50" cy="48" r="46" fill="url(#ghostAura)" />
                {/* Spectral tattered shroud */}
                <path
                  d="M22 96 L28 42 C28 20 72 20 72 42 L78 96 L65 86 L56 96 L50 85 L44 96 L35 86 Z"
                  fill="#cbd5e1"
                  fillOpacity="0.88"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                />
                {/* Hood / inner shadow */}
                <ellipse cx="50" cy="42" rx="16" ry="20" fill="#0f172a" />
                <ellipse cx="50" cy="43" rx="12" ry="15" fill="#e2e8f0" fillOpacity="0.92" />
                {/* Glowing cyan-red spectral eyes */}
                <ellipse cx="44" cy="41" rx="3.2" ry="2.6" fill="#0891b2" />
                <circle cx="44" cy="41" r="1.4" fill="#f87171" />
                <ellipse cx="56" cy="41" rx="3.2" ry="2.6" fill="#0891b2" />
                <circle cx="56" cy="41" r="1.4" fill="#f87171" />
                {/* Hollow wailing mouth */}
                <ellipse cx="50" cy="51" rx="3.5" ry="4.5" fill="#1e293b" />
              </svg>
            )}

            {/* Ib-style Visual Novel Expression Overlays */}
            {(emotion === 'scared' || emotion === 'panicked') && (
              <>
                <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/75 via-transparent to-black/60 pointer-events-none" />
                {/* Manga dread sweat drop + vertical gloom lines */}
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <line x1="12" y1="0" x2="12" y2="34" stroke="#6366f1" strokeOpacity="0.6" strokeWidth="2" />
                  <line x1="20" y1="0" x2="20" y2="26" stroke="#6366f1" strokeOpacity="0.45" strokeWidth="1.5" />
                  <path
                    d="M80 18 C80 18 87 28 87 33 A7 7 0 1 1 73 33 C73 28 80 18 80 18 Z"
                    fill="#93c5fd"
                    fillOpacity="0.9"
                    stroke="#1e3a8a"
                    strokeWidth="1.5"
                  />
                  {emotion === 'panicked' && (
                    <text
                      x="14"
                      y="26"
                      fill="#f87171"
                      fontSize="18"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      !!
                    </text>
                  )}
                </svg>
              </>
            )}

            {emotion === 'hurt' && (
              <>
                <div className="absolute inset-0 bg-gradient-to-tr from-red-950/75 via-transparent to-red-900/45 pointer-events-none" />
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <path d="M10 15 L36 32 M18 10 L32 40" stroke="#ef4444" strokeWidth="2.5" strokeOpacity="0.85" />
                  <circle cx="80" cy="24" r="6" fill="#dc2626" fillOpacity="0.65" />
                  <circle cx="72" cy="18" r="3" fill="#dc2626" fillOpacity="0.7" />
                </svg>
              </>
            )}

            {emotion === 'determined' && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-amber-950/40 via-transparent to-amber-500/15 pointer-events-none" />
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <path
                    d="M80 12 L83 20 L91 23 L83 26 L80 34 L77 26 L69 23 L77 20 Z"
                    fill="#fbbf24"
                    fillOpacity="0.9"
                  />
                </svg>
              </>
            )}

            {emotion === 'relieved' && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/40 via-transparent to-amber-300/20 pointer-events-none" />
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <path
                    d="M78 14 L80 20 L86 22 L80 24 L78 30 L76 24 L70 22 L76 20 Z"
                    fill="#6ee7b7"
                    fillOpacity="0.95"
                  />
                </svg>
              </>
            )}

            {emotion === 'menacing' && (
              <>
                <div className="absolute inset-0 bg-gradient-to-b from-red-950/65 via-transparent to-black/75 pointer-events-none" />
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 w-full h-full pointer-events-none animate-pulse"
                  aria-hidden="true"
                >
                  <circle cx="38" cy="44" r="3.5" fill="#ef4444" />
                  <circle cx="62" cy="44" r="3.5" fill="#ef4444" />
                  <path d="M8 8 L22 22 M92 8 L78 22" stroke="#dc2626" strokeWidth="2" strokeOpacity="0.7" />
                </svg>
              </>
            )}
          </div>
        )}

        <div
          className={`flex-1 flex flex-col justify-between w-full min-w-0 ${
            compactDual ? 'min-h-[3.1rem]' : 'min-h-[4rem] sm:min-h-[5.5rem]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wider uppercase mb-1">
              <span
                className={
                  line.speaker === 'yumo'
                    ? 'text-emerald-300'
                    : line.speaker === 'lucy'
                      ? 'text-cyan-300'
                      : line.speaker === 'guardian_ghost'
                        ? 'text-sky-300'
                        : line.speaker === 'blonde_ghost'
                          ? 'text-amber-300'
                          : line.speaker === 'red_girl'
                            ? 'text-red-500'
                            : line.speaker === 'fg_puppet'
                              ? 'text-rose-400'
                              : line.speaker === 'fg_teacher'
                                ? 'text-emerald-300'
                                : line.speaker === 'wl_milita'
                                  ? 'text-sky-200'
                                  : useSikoPortrait
                                    ? 'text-sky-300'
                                    : line.speaker === 'night_guard'
                                      ? 'text-emerald-200'
                                      : line.speaker === 'mother'
                                        ? 'text-amber-300'
                                        : useSebastianPortrait
                                          ? 'text-sky-300'
                                          : useMateus1984Portrait
                                            ? 'text-amber-200'
                                            : 'text-red-400'
                }
              >
                {speakerLabel}
              </span>
              {emotion !== 'neutral' && emotionLabel && (
                <>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span
                    className={
                      emotion === 'hurt' || emotion === 'menacing'
                        ? 'text-red-300'
                        : emotion === 'panicked' || emotion === 'scared'
                          ? 'text-indigo-300'
                          : emotion === 'determined'
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                    }
                  >
                    {emotionLabel}
                  </span>
                </>
              )}
              {voiceEnabled && (
                <button
                  type="button"
                  data-testid="dialogue-replay-voice-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playUiClick();
                    voiceEngine.speak(fullText, effectiveVoiceSpeaker, emotion, effectiveVoiceGender);
                  }}
                  title={t.voiceReplay}
                  aria-label={t.voiceReplay}
                  className={`ml-auto inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    voiceState.speaking
                      ? 'bg-emerald-950/75 border-emerald-500/70 text-emerald-200 animate-pulse'
                      : 'bg-[#1a151d] border-[#3b303e] text-zinc-300 hover:text-white hover:border-zinc-500'
                  }`}
                >
                  <Volume2 className="w-3 h-3 shrink-0" />
                  <span className="hidden sm:inline">
                    {voiceState.speaking ? t.voiceSpeaking : t.voiceReplay}
                  </span>
                </button>
              )}
            </div>
            <p
              className={`${
                compactDual ? 'text-xs leading-snug min-h-[1.8rem]' : 'text-xs sm:text-sm md:text-base leading-relaxed min-h-[2.4rem]'
              } text-[#f1ece6]`}
            >
              {fullText.slice(0, visibleChars)}
            </p>
          </div>

          {isFinished && line.choices && line.choices.length > 0 ? (
            <div
              className={`${compactDual ? 'mt-1.5 gap-1.5' : 'mt-2.5 gap-2'} flex flex-wrap`}
              onClick={(e) => e.stopPropagation()}
            >
              {line.choices.map((choice, idx) => (
                <button
                  key={choice.actionId}
                  data-gp-focused={showGamepadHighlight && selectedChoice === idx ? 'true' : undefined}
                  onMouseEnter={() => setSelectedChoice(idx)}
                  onClick={() => {
                    markGamepadActionConsumed(220);
                    soundEngine.playUiClick();
                    onChoice(choice.actionId);
                  }}
                  className={`${
                    compactDual ? 'min-h-[34px] px-3 py-1 text-xs' : 'min-h-[44px] px-4 py-2 text-xs sm:text-sm'
                  } text-left font-medium bg-[#1f171c] hover:bg-red-950/90 text-[#f8f4ef] border border-red-800/70 transition-colors cursor-pointer`}
                >
                  {t.choices[choice.actionId] || choice.labelKey}
                </button>
              ))}
            </div>
          ) : (
            isFinished && (
              <div className="mt-1.5 text-right text-xs text-zinc-400">
                ▾
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
