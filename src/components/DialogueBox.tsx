import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';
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
    cx?: number;
    eyeY?: number;
    mouthY?: number;
    irisColor?: string;
    browColor?: string;
    mouthColor?: string;
    hasMustache?: boolean;
    softSmileDefault?: boolean;
  } = {}
) => {
  const cx = opts.cx ?? 60;
  const eyeY = opts.eyeY ?? 45;
  const mouthY = opts.mouthY ?? 54.5;
  const irisColor = opts.irisColor ?? '#1e293b';
  const browColor = opts.browColor ?? '#1c1917';
  const mouthColor = opts.mouthColor ?? '#8b4a39';

  const isWorried = emotion === 'scared' || emotion === 'panicked';
  const isHurt = emotion === 'hurt';
  const isDetermined = emotion === 'determined';
  const isRelieved = emotion === 'relieved';
  const isMenacing = emotion === 'menacing';

  const lx = cx - 6.8;
  const rx = cx + 6.8;

  return (
    <g>
      {isRelieved && (
        <>
          <ellipse cx={cx - 12} cy={eyeY + 5.2} rx="3.5" ry="1.8" fill="#fb7185" fillOpacity="0.34" />
          <ellipse cx={cx + 12} cy={eyeY + 5.2} rx="3.5" ry="1.8" fill="#fb7185" fillOpacity="0.34" />
        </>
      )}
      {isWorried && (
        <ellipse cx={cx} cy={eyeY - 6.5} rx="12" ry="4.5" fill="#6366f1" fillOpacity="0.16" />
      )}
      {isHurt && (
        <>
          <path
            d={`M${cx + 8} ${eyeY + 4} L${cx + 13} ${eyeY + 2} M${cx + 9} ${eyeY + 6} L${cx + 14} ${eyeY + 4}`}
            stroke="#b91c1c"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <rect
            x={cx - 13}
            y={eyeY + 3.5}
            width="6"
            height="2.8"
            rx="0.7"
            transform={`rotate(-12 ${cx - 10} ${eyeY + 4.5})`}
            fill="#fef3c7"
            stroke="#d97706"
            strokeWidth="0.55"
          />
        </>
      )}

      {/* Eyebrows */}
      {isWorried ? (
        <>
          <path d={`M${lx - 4.5} ${eyeY - 4.5} Q${lx} ${eyeY - 8.2} ${lx + 3.5} ${eyeY - 5.5}`} stroke={browColor} strokeWidth="1.55" fill="none" strokeLinecap="round" />
          <path d={`M${rx - 3.5} ${eyeY - 5.5} Q${rx} ${eyeY - 8.2} ${rx + 4.5} ${eyeY - 4.5}`} stroke={browColor} strokeWidth="1.55" fill="none" strokeLinecap="round" />
        </>
      ) : isDetermined || isMenacing ? (
        <>
          <path d={`M${lx - 4.5} ${eyeY - 6.8} L${lx + 3.5} ${eyeY - 3.8}`} stroke={browColor} strokeWidth="1.85" fill="none" strokeLinecap="round" />
          <path d={`M${rx + 4.5} ${eyeY - 6.8} L${rx - 3.5} ${eyeY - 3.8}`} stroke={browColor} strokeWidth="1.85" fill="none" strokeLinecap="round" />
        </>
      ) : isHurt ? (
        <>
          <path d={`M${lx - 4.5} ${eyeY - 4} L${lx + 3.5} ${eyeY - 6.2}`} stroke={browColor} strokeWidth="1.65" fill="none" strokeLinecap="round" />
          <path d={`M${rx + 4.5} ${eyeY - 4} L${rx - 3.5} ${eyeY - 6.2}`} stroke={browColor} strokeWidth="1.65" fill="none" strokeLinecap="round" />
        </>
      ) : isRelieved ? (
        <>
          <path d={`M${lx - 4} ${eyeY - 5.5} Q${lx} ${eyeY - 7.8} ${lx + 3.5} ${eyeY - 5.2}`} stroke={browColor} strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <path d={`M${rx - 3.5} ${eyeY - 5.2} Q${rx} ${eyeY - 7.8} ${rx + 4} ${eyeY - 5.5}`} stroke={browColor} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d={`M${lx - 4} ${eyeY - 5.2} Q${lx} ${eyeY - 6.4} ${lx + 3.5} ${eyeY - 5.2}`} stroke={browColor} strokeWidth="1.35" fill="none" strokeLinecap="round" />
          <path d={`M${rx - 3.5} ${eyeY - 5.2} Q${rx} ${eyeY - 6.4} ${rx + 4} ${eyeY - 5.2}`} stroke={browColor} strokeWidth="1.35" fill="none" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      {isHurt ? (
        <>
          <path d={`M${lx - 3.5} ${eyeY + 1} Q${lx} ${eyeY - 2.3} ${lx + 3.5} ${eyeY + 1}`} stroke="#1c1917" strokeWidth="1.95" fill="none" strokeLinecap="round" />
          <path d={`M${rx - 3.5} ${eyeY + 1} Q${rx} ${eyeY - 2.3} ${rx + 3.5} ${eyeY + 1}`} stroke="#1c1917" strokeWidth="1.95" fill="none" strokeLinecap="round" />
          <circle cx={lx - 3.2} cy={eyeY + 2.8} r="1.15" fill="#60a5fa" />
        </>
      ) : isRelieved ? (
        <>
          <path d={`M${lx - 3.3} ${eyeY + 0.6} Q${lx} ${eyeY - 2.7} ${lx + 3.3} ${eyeY + 0.6}`} stroke="#1c1917" strokeWidth="1.85" fill="none" strokeLinecap="round" />
          <path d={`M${rx - 3.3} ${eyeY + 0.6} Q${rx} ${eyeY - 2.7} ${rx + 3.3} ${eyeY + 0.6}`} stroke="#1c1917" strokeWidth="1.85" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse
            cx={lx}
            cy={eyeY}
            rx={isWorried ? 3.7 : 3.25}
            ry={emotion === 'panicked' ? 3.4 : isDetermined ? 2.2 : 2.65}
            fill="#ffffff"
          />
          <circle
            cx={lx}
            cy={eyeY + (isMenacing ? 0.3 : 0)}
            r={emotion === 'panicked' ? 1.3 : 2.05}
            fill={irisColor}
          />
          <circle cx={lx + 0.85} cy={eyeY - 0.7} r={emotion === 'panicked' ? 0.9 : 0.72} fill="#ffffff" />

          <ellipse
            cx={rx}
            cy={eyeY}
            rx={isWorried ? 3.7 : 3.25}
            ry={emotion === 'panicked' ? 3.4 : isDetermined ? 2.2 : 2.65}
            fill="#ffffff"
          />
          <circle
            cx={rx}
            cy={eyeY + (isMenacing ? 0.3 : 0)}
            r={emotion === 'panicked' ? 1.3 : 2.05}
            fill={irisColor}
          />
          <circle cx={rx + 0.85} cy={eyeY - 0.7} r={emotion === 'panicked' ? 0.9 : 0.72} fill="#ffffff" />

          {emotion === 'scared' && (
            <>
              <circle cx={lx - 3} cy={eyeY + 2.7} r="1" fill="#93c5fd" />
              <circle cx={rx + 3} cy={eyeY + 2.7} r="1" fill="#93c5fd" />
            </>
          )}
        </>
      )}

      {opts.hasMustache && (
        <path d={`M${cx - 9} ${mouthY - 0.5} Q${cx} ${mouthY - 3.4} ${cx + 9} ${mouthY - 0.5}`} stroke="#475569" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      )}

      {/* Mouth */}
      {emotion === 'panicked' ? (
        <ellipse cx={cx} cy={mouthY + 1} rx="3.6" ry="4" fill="#450a0a" stroke={mouthColor} strokeWidth="1.25" />
      ) : emotion === 'scared' ? (
        <path d={`M${cx - 4.6} ${mouthY + 1.2} Q${cx - 2.3} ${mouthY - 0.8} ${cx} ${mouthY + 1} Q${cx + 2.3} ${mouthY - 0.8} ${cx + 4.6} ${mouthY + 1.2}`} stroke={mouthColor} strokeWidth="1.65" fill="none" strokeLinecap="round" />
      ) : isHurt ? (
        <path d={`M${cx - 5.5} ${mouthY + 2} Q${cx} ${mouthY - 1.5} ${cx + 5.5} ${mouthY + 2}`} stroke={mouthColor} strokeWidth="1.85" fill="none" strokeLinecap="round" />
      ) : isDetermined ? (
        <path d={`M${cx - 4.6} ${mouthY + 0.5} L${cx + 4.6} ${mouthY - 0.4}`} stroke={mouthColor} strokeWidth="1.75" fill="none" strokeLinecap="round" />
      ) : isMenacing ? (
        <path d={`M${cx - 5.5} ${mouthY} Q${cx} ${mouthY + 2.9} ${cx + 6} ${mouthY - 1.2}`} stroke={mouthColor} strokeWidth="1.75" fill="none" strokeLinecap="round" />
      ) : isRelieved || opts.softSmileDefault ? (
        <path d={`M${cx - 5.5} ${mouthY - 0.5} Q${cx} ${mouthY + 4.2} ${cx + 5.5} ${mouthY - 0.5}`} stroke={mouthColor} strokeWidth="1.75" fill="none" strokeLinecap="round" />
      ) : (
        <path d={`M${cx - 4.2} ${mouthY} Q${cx} ${mouthY + 1.5} ${cx + 4.2} ${mouthY}`} stroke={mouthColor} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      )}
    </g>
  );
};

/**
 * Half-body (waist-up) horror visual-novel torso, arms & reactive hands
 */
const renderHalfBodyUniformTorso = (
  emotion: DialogueEmotion,
  opts: {
    jacketFill: string;
    jacketStroke: string;
    shirtFill: string;
    tieFill: string;
    skinMid: string;
    skinDark: string;
    pantsOrSkirtFill: string;
    isFemaleUniform?: boolean;
    beltBuckle?: boolean;
    badge?: boolean;
    bowtie?: boolean;
    cyanTrim?: boolean;
  }
) => {
  const worriedPose = emotion === 'scared' || emotion === 'panicked' || emotion === 'hurt';
  const determinedPose = emotion === 'determined' || emotion === 'menacing';

  return (
    <g>
      {/* Sleeves / Arms */}
      {worriedPose ? (
        <>
          <path d="M26 74 C16 98 18 124 38 112 L45 102 L34 80 Z" fill={opts.jacketFill} stroke={opts.jacketStroke} strokeWidth="1.1" />
          <path d="M94 74 C104 98 102 124 82 112 L75 102 L86 80 Z" fill={opts.jacketFill} stroke={opts.jacketStroke} strokeWidth="1.1" />
        </>
      ) : (
        <>
          <path d="M27 72 C14 96 12 132 15 162 L27 162 L33 96 Z" fill={opts.jacketFill} stroke={opts.jacketStroke} strokeWidth="1.1" />
          <path d="M93 72 C106 96 108 132 105 162 L93 162 L87 96 Z" fill={opts.jacketFill} stroke={opts.jacketStroke} strokeWidth="1.1" />
        </>
      )}

      {/* Main Blazer / Coat Torso down to waist */}
      <path
        d="M27 71 C35 61 85 61 93 71 L89 144 L31 144 Z"
        fill={opts.jacketFill}
        stroke={opts.jacketStroke}
        strokeWidth="1.2"
      />
      {/* Jacket Lapels */}
      <path d="M44 63 L55 96 L38 92 L34 70 Z" fill={opts.jacketFill} stroke={opts.jacketStroke} strokeWidth="0.9" />
      <path d="M76 63 L65 96 L82 92 L86 70 Z" fill={opts.jacketFill} stroke={opts.jacketStroke} strokeWidth="0.9" />

      {/* Crisp inner shirt & tie / ribbon */}
      <polygon points="46,63 60,98 74,63" fill={opts.shirtFill} />
      {opts.bowtie ? (
        <>
          <polygon points="50,69 60,74 50,79" fill={opts.tieFill} />
          <polygon points="70,69 60,74 70,79" fill={opts.tieFill} />
          <circle cx="60" cy="74" r="2.6" fill="#7f1d1d" />
        </>
      ) : opts.isFemaleUniform ? (
        <>
          <polygon points="51,66 60,73 53,82" fill={opts.tieFill} />
          <polygon points="69,66 60,73 67,82" fill={opts.tieFill} />
          <path d="M56 71 L53 94 L59 94 Z" fill={opts.tieFill} />
          <path d="M64 71 L67 94 L61 94 Z" fill={opts.tieFill} />
          <circle cx="60" cy="71" r="2.5" fill={opts.tieFill} />
        </>
      ) : (
        <polygon points="57,66 63,66 64,95 60,104 56,95" fill={opts.tieFill} />
      )}

      {opts.badge && (
        <polygon points="35,84 44,84 42,94 37,94" fill="#fbbf24" stroke="#92400e" strokeWidth="0.8" />
      )}
      {opts.cyanTrim && (
        <>
          <line x1="31" y1="142" x2="89" y2="142" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.65" />
          <line x1="45" y1="64" x2="58" y2="96" stroke="#38bdf8" strokeWidth="0.9" strokeOpacity="0.55" />
          <line x1="75" y1="64" x2="62" y2="96" stroke="#38bdf8" strokeWidth="0.9" strokeOpacity="0.55" />
        </>
      )}

      {/* Lower Waistband + Pleated Skirt or Slacks */}
      <path d="M29 143 L91 143 L96 175 L24 175 Z" fill={opts.pantsOrSkirtFill} />
      <rect x="30" y="142" width="60" height="5" rx="1" fill="#0f1117" />
      {opts.beltBuckle && <rect x="56" y="142" width="8" height="5" rx="1" fill="#cbd5e1" />}
      {opts.isFemaleUniform && (
        <g stroke="#090a0f" strokeOpacity="0.48" strokeWidth="1.3">
          <line x1="38" y1="147" x2="35" y2="175" />
          <line x1="50" y1="147" x2="49" y2="175" />
          <line x1="60" y1="147" x2="60" y2="175" />
          <line x1="70" y1="147" x2="71" y2="175" />
          <line x1="82" y1="147" x2="85" y2="175" />
        </g>
      )}

      {/* Hands */}
      {worriedPose ? (
        <>
          <ellipse cx="44" cy="99" rx="5.5" ry="4.8" fill={opts.skinMid} stroke={opts.skinDark} strokeWidth="0.9" />
          <ellipse cx="76" cy="99" rx="5.5" ry="4.8" fill={opts.skinMid} stroke={opts.skinDark} strokeWidth="0.9" />
        </>
      ) : determinedPose ? (
        <>
          <ellipse cx="21" cy="162" rx="5.2" ry="5.5" fill={opts.skinMid} stroke={opts.skinDark} strokeWidth="0.9" />
          <ellipse cx="99" cy="162" rx="5.2" ry="5.5" fill={opts.skinMid} stroke={opts.skinDark} strokeWidth="0.9" />
        </>
      ) : (
        <>
          <ellipse cx="20" cy="164" rx="4.8" ry="5.5" fill={opts.skinMid} stroke={opts.skinDark} strokeWidth="0.9" />
          <ellipse cx="100" cy="164" rx="4.8" ry="5.5" fill={opts.skinMid} stroke={opts.skinDark} strokeWidth="0.9" />
        </>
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
  voiceEnabled = false,
  t,
  onAdvance,
  onChoice,
}) => {
  const [visibleChars, setVisibleChars] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState(0);
  const [imgError, setImgError] = useState(false);
  const { layout, isLandscapePhone } = useViewportLayout();
  const ds = useDualScreen();
  const compactDual = inlineDualScreen && ds.bottomPanePx < 225;
  const gamepadConnected = useGamepadConnected();
  const showGamepadHighlight = controlMode === 'gamepad' || gamepadConnected;

  const activePlayerLabel = protagonistNameOverride || playerName;
  const fullText = line.text.replace(/\{name\}/g, activePlayerLabel);
  const isFinished = visibleChars >= fullText.length;

  useEffect(() => {
    setVisibleChars(0);
    setSelectedChoice(0);
  }, [line]);

  useEffect(() => {
    if (!voiceEnabled) {
      voiceEngine.stop();
      return;
    }

    const voiceSpeaker =
      line.speaker === 'player' && protagonistNameOverride === t.sebastianName
        ? 'sebastian'
        : line.speaker === 'player' && protagonistNameOverride === t.firstVictimName
          ? 'mateus_1984'
          : line.speaker;
    voiceEngine.speak(fullText, voiceSpeaker, line.emotion ?? 'neutral', playerGender);
    return () => voiceEngine.stop();
  }, [
    fullText,
    line.speaker,
    line.emotion,
    playerGender,
    protagonistNameOverride,
    t.firstVictimName,
    t.sebastianName,
    voiceEnabled,
  ]);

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

  useEffect(() => {
    setImgError(false);
  }, [portraitSrc, line.speaker]);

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
      ? 'border-red-600/90 shadow-[0_8px_24px_rgba(0,0,0,0.75),inset_0_0_12px_rgba(220,38,38,0.45)]'
      : emotion === 'panicked' || emotion === 'scared'
        ? 'border-indigo-400/80 shadow-[0_8px_24px_rgba(0,0,0,0.75),inset_0_0_10px_rgba(99,102,241,0.35)]'
        : emotion === 'determined'
          ? 'border-amber-400/85 shadow-[0_8px_24px_rgba(0,0,0,0.75),inset_0_0_10px_rgba(245,158,11,0.35)]'
          : emotion === 'relieved'
            ? 'border-emerald-400/85 shadow-[0_8px_24px_rgba(0,0,0,0.75),inset_0_0_10px_rgba(52,211,153,0.35)]'
            : 'border-[#5c4f5a] shadow-[0_8px_24px_rgba(0,0,0,0.75)]';

  const showPortrait = Boolean(
    portraitSrc ||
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
      line.speaker === 'first_victim'
  );

  // Corpse Party HD half-body bust proportions
  const isBustFloating = !inlineDualScreen && !isLandscapePhone && (layout === 'pc' || layout === 'tablet');
  const boxWidthClass = compactDual
    ? 'max-w-none p-2 gap-2'
    : inlineDualScreen
      ? 'max-w-none p-3 gap-3'
      : layout === 'pc'
        ? 'max-w-4xl p-5 gap-5'
        : layout === 'tablet'
          ? 'max-w-3xl p-4 gap-4'
          : isLandscapePhone
            ? 'max-w-2xl p-3 gap-3'
            : 'max-w-xl p-3.5 gap-3';

  const portraitSizeClass = compactDual
    ? 'w-14 h-20'
    : inlineDualScreen
      ? 'w-16 h-24 sm:w-20 sm:h-28'
      : layout === 'pc'
        ? 'w-32 h-44 -mt-12'
        : layout === 'tablet'
          ? 'w-28 h-40 -mt-10'
          : isLandscapePhone
            ? 'w-14 h-20'
            : 'w-20 h-28';

  const renderFallbackHumanPortrait = () => (
    <svg
      viewBox="0 0 120 175"
      className="w-full h-full bg-gradient-to-b from-[#171822] via-[#0d0c12] to-[#050507]"
      aria-label={speakerLabel}
    >
      <circle cx="60" cy="48" r="48" fill="#64748b" fillOpacity="0.14" />
      {renderHalfBodyUniformTorso(emotion, {
        jacketFill: '#1e293b',
        jacketStroke: '#475569',
        shirtFill: '#f1f5f9',
        tieFill: '#991b1b',
        skinMid: '#e6c0a2',
        skinDark: '#a87c5d',
        pantsOrSkirtFill: '#111827',
        isFemaleUniform: playerGender === 'female',
      })}
      <path d="M53 56 L67 56 L66 66 Q60 69 54 66 Z" fill="#b88969" />
      <path d="M44 40 C43 54 49 62 60 63 C71 62 77 54 76 40 C76 26 44 26 44 40 Z" fill="#ebd0b8" />
      <path d="M40 42 C39 14 81 14 80 42 C74 30 66 27 60 25 C54 27 46 30 40 42 Z" fill="#1c1917" />
      {renderHumanDynamicExpression(emotion, { cx: 60, eyeY: 45, mouthY: 54.5 })}
    </svg>
  );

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
        className={`w-full ${boxWidthClass} relative bg-[#09080c]/94 border-2 border-[#463d46] shadow-2xl flex flex-row items-end sm:items-end cursor-pointer ${
          isBustFloating ? 'overflow-visible' : ''
        }`}
      >
        {showPortrait && (
          <div
            className={`${portraitSizeClass} relative shrink-0 border-2 ${portraitBorderClass} bg-[#070709] overflow-hidden self-end ${
              isTrembling ? 'animate-portrait-tremble' : ''
            }`}
          >
            {portraitSrc && !imgError ? (
              <img
                src={portraitSrc}
                alt={speakerLabel}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className={`w-full h-full object-cover object-top transition-all duration-200 ${portraitFilterClass}`}
              />
            ) : portraitSrc && imgError ? (
              renderFallbackHumanPortrait()
            ) : useMateus1984Portrait ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#1f181c] via-[#0e0b10] to-[#050507]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="mateus1984Bg" cx="50%" cy="38%" r="54%">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="mateusSkin" cx="46%" cy="38%" r="58%">
                    <stop offset="0%" stopColor="#f7dcc4" />
                    <stop offset="65%" stopColor="#e4bc9b" />
                    <stop offset="100%" stopColor="#b08262" />
                  </radialGradient>
                  <linearGradient id="mateusHair" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#3a2f2a" />
                    <stop offset="55%" stopColor="#1c1614" />
                    <stop offset="100%" stopColor="#0b0808" />
                  </linearGradient>
                  <radialGradient id="mateusVig" cx="50%" cy="45%" r="60%">
                    <stop offset="60%" stopColor="#000000" stopOpacity="0" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.58" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="48" r="52" fill="url(#mateus1984Bg)" />
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#231c22',
                  jacketStroke: '#524650',
                  shirtFill: '#ede7df',
                  tieFill: '#991b1b',
                  skinMid: '#e4bc9b',
                  skinDark: '#9f7053',
                  pantsOrSkirtFill: '#141116',
                  beltBuckle: true,
                })}
                <path d="M53 56 L67 56 L66 66 Q60 69 54 66 Z" fill="#b88969" />
                <ellipse cx="60" cy="59" rx="8" ry="3.5" fill="#7c533a" fillOpacity="0.45" />
                <path d="M44 40 C43 54 49 62 60 63 C71 62 77 54 76 40 C76 26 44 26 44 40 Z" fill="url(#mateusSkin)" />
                <path d="M59 44 L58 50 L61 50.5" stroke="#9f7053" strokeWidth="1" fill="none" strokeLinecap="round" />
                <path d="M40 42 C39 14 81 14 80 42 C75 30 68 27 60 25 C52 27 45 30 40 42 Z" fill="url(#mateusHair)" />
                <path d="M44 34 L52 42 L58 30 L66 41 L75 32 L79 39 C78 23 68 17 59 17 C49 17 43 24 44 34 Z" fill="#29211d" />
                <path d="M49 21 Q60 18 71 23" stroke="#574740" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                {renderHumanDynamicExpression(emotion, {
                  cx: 60,
                  eyeY: 45,
                  mouthY: 54.5,
                  irisColor: '#292524',
                  browColor: '#1c1917',
                  mouthColor: '#9a6b52',
                })}
                <rect width="120" height="175" fill="url(#mateusVig)" />
              </svg>
            ) : line.speaker === 'night_guard' ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#131922] via-[#0a0d12] to-[#040507]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="guardLanternBg" cx="50%" cy="40%" r="54%">
                    <stop offset="0%" stopColor="#fde047" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="guardSkin" cx="46%" cy="40%" r="56%">
                    <stop offset="0%" stopColor="#efd0b7" />
                    <stop offset="68%" stopColor="#d4aa8a" />
                    <stop offset="100%" stopColor="#9c7256" />
                  </radialGradient>
                  <radialGradient id="guardVig" cx="50%" cy="45%" r="60%">
                    <stop offset="60%" stopColor="#000000" stopOpacity="0" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.58" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="48" r="52" fill="url(#guardLanternBg)" />
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#1a2433',
                  jacketStroke: '#475569',
                  shirtFill: '#cbd5e1',
                  tieFill: '#0f172a',
                  skinMid: '#d4aa8a',
                  skinDark: '#8f6348',
                  pantsOrSkirtFill: '#0f172a',
                  beltBuckle: true,
                  badge: true,
                })}
                <path d="M53 56 L67 56 L66 65 L54 65 Z" fill="#a87d60" />
                <path d="M44 41 C44 55 49 62 60 62.5 C71 62 76 55 76 41 C76 28 44 28 44 41 Z" fill="url(#guardSkin)" />
                <path d="M59 44 L58 50 L61 50.5" stroke="#8f6348" strokeWidth="1.1" fill="none" strokeLinecap="round" />
                <path d="M40 34 L80 34 L75 19 L45 19 Z" fill="#0f172a" stroke="#334155" strokeWidth="1.1" />
                <rect x="57" y="22" width="6" height="5" rx="1" fill="#eab308" />
                <path d="M36 35 L84 35 L79 39.5 L41 39.5 Z" fill="#070b14" />
                {renderHumanDynamicExpression(emotion, {
                  cx: 60,
                  eyeY: 45,
                  mouthY: 56,
                  irisColor: '#0f172a',
                  browColor: '#334155',
                  mouthColor: '#7c2d12',
                  hasMustache: true,
                })}
                <rect width="120" height="175" fill="url(#guardVig)" />
              </svg>
            ) : line.speaker === 'mother' ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#33221d] via-[#1c1311] to-[#0b0807]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="motherWarmBg" cx="50%" cy="40%" r="54%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="motherSkin" cx="46%" cy="38%" r="56%">
                    <stop offset="0%" stopColor="#fae0cb" />
                    <stop offset="68%" stopColor="#e8bf9f" />
                    <stop offset="100%" stopColor="#b88868" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="48" r="52" fill="url(#motherWarmBg)" />
                {/* Long hair behind shoulders */}
                <path d="M36 48 C34 18 86 18 84 48 L88 104 L32 104 Z" fill="#5c3a21" />
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#9f1239',
                  jacketStroke: '#fb7185',
                  shirtFill: '#fff1f2',
                  tieFill: '#be123c',
                  skinMid: '#e8bf9f',
                  skinDark: '#a67456',
                  pantsOrSkirtFill: '#291c1a',
                  isFemaleUniform: true,
                })}
                <path d="M54 56 L66 56 L65 65 L55 65 Z" fill="#c79575" />
                <path d="M44.5 42 C44.5 55 50 61 60 61.5 C70 61 75.5 55 75.5 42 C75.5 29 44.5 29 44.5 42 Z" fill="url(#motherSkin)" />
                <path d="M59 44 L58.5 49.5 L61 50" stroke="#a67456" strokeWidth="1" fill="none" strokeLinecap="round" />
                <path d="M41 40 C42 20 78 20 79 40 C70 28 50 28 41 40 Z" fill="#4a2c18" />
                <path d="M48 24 Q60 20 72 25" stroke="#855836" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                {renderHumanDynamicExpression(emotion, {
                  cx: 60,
                  eyeY: 44,
                  mouthY: 54,
                  irisColor: '#292524',
                  browColor: '#4a2c18',
                  mouthColor: '#991b1b',
                  softSmileDefault: true,
                })}
              </svg>
            ) : useSebastianPortrait ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#171b26] via-[#0c0e14] to-[#050608]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="sebastianBg" cx="50%" cy="38%" r="54%">
                    <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="sebastianSkin" cx="46%" cy="38%" r="56%">
                    <stop offset="0%" stopColor="#fae0ca" />
                    <stop offset="68%" stopColor="#e6bfa0" />
                    <stop offset="100%" stopColor="#b08463" />
                  </radialGradient>
                  <radialGradient id="sebastianVig" cx="50%" cy="45%" r="60%">
                    <stop offset="60%" stopColor="#000000" stopOpacity="0" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.55" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="48" r="52" fill="url(#sebastianBg)" />
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#1e293b',
                  jacketStroke: '#475569',
                  shirtFill: '#f8fafc',
                  tieFill: '#334155',
                  skinMid: '#e6bfa0',
                  skinDark: '#9f7053',
                  pantsOrSkirtFill: '#0f172a',
                  beltBuckle: true,
                })}
                <path d="M53 56 L67 56 L66 65 L54 65 Z" fill="#b88968" />
                <path d="M44 40 C43 54 49 62 60 63 C71 62 77 54 76 40 C76 26 44 26 44 40 Z" fill="url(#sebastianSkin)" />
                <path d="M59 44 L58 50 L61 50.5" stroke="#9f7053" strokeWidth="1" fill="none" strokeLinecap="round" />
                <path d="M40 42 C39 16 81 16 80 42 C75 30 68 27 60 25 C52 27 45 30 40 42 Z" fill="#eab308" />
                <path d="M44 34 L52 43 L58 31 L66 42 L74 32 L79 39 C78 23 68 17 59 17 C49 17 43 24 44 34 Z" fill="#ca8a04" />
                <path d="M49 21 Q60 18 71 23" stroke="#fef08a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                {renderHumanDynamicExpression(emotion, {
                  cx: 60,
                  eyeY: 45,
                  mouthY: 54.5,
                  irisColor: '#2563eb',
                  browColor: '#a16207',
                  mouthColor: '#9a6b52',
                })}
                <rect width="120" height="175" fill="url(#sebastianVig)" />
              </svg>
            ) : line.speaker === 'janitor' ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#17090b] via-[#09090b] to-[#030304]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="janitorRedAura" cx="50%" cy="40%" r="52%">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity="0.48" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="janitorSkin" cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor="#3f434d" />
                    <stop offset="65%" stopColor="#1e2028" />
                    <stop offset="100%" stopColor="#09090d" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="48" r="52" fill="url(#janitorRedAura)" />
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#18181b',
                  jacketStroke: '#3f3f46',
                  shirtFill: '#3f3f46',
                  tieFill: '#27272a',
                  skinMid: '#2d313b',
                  skinDark: '#09090d',
                  pantsOrSkirtFill: '#09090b',
                  beltBuckle: true,
                })}
                {/* Heavy steel wrench held in lower shadow */}
                <path d="M96 122 L106 168 L100 170 L90 124 Z" fill="#52525b" stroke="#09090b" strokeWidth="1" />
                <path d="M44 43 C44 56 50 62 60 62.5 C70 62 76 56 76 43 C76 30 44 30 44 43 Z" fill="url(#janitorSkin)" />
                <path d="M40 35 L80 35 L75 21 L45 21 Z" fill="#09090b" stroke="#27272a" strokeWidth="1.2" />
                <rect x="57" y="24" width="6" height="4" fill="#92400e" />
                <path d="M36 36 L84 36 L79 40 L41 40 Z" fill="#050507" />
                <circle cx="53" cy="46" r="5" fill="#dc2626" fillOpacity="0.48" />
                <circle cx="53" cy="46" r="2.5" fill="#ef4444" />
                <circle cx="53" cy="46" r="0.9" fill="#fecaca" />
                <circle cx="67" cy="46" r="5" fill="#dc2626" fillOpacity="0.48" />
                <circle cx="67" cy="46" r="2.5" fill="#ef4444" />
                <circle cx="67" cy="46" r="0.9" fill="#fecaca" />
                <path d="M50 53.5 Q60 51 70 53.5" stroke="#3f3f46" strokeWidth="2.5" fill="none" />
                <path d="M53 57 Q60 54 67 57" stroke="#52525b" strokeWidth="1.4" fill="none" />
              </svg>
            ) : line.speaker === 'first_victim' ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#16111e] via-[#0b0910] to-[#050508]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="victimGhostAura" cx="50%" cy="42%" r="52%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="victimSkin" cx="46%" cy="38%" r="58%">
                    <stop offset="0%" stopColor="#e2e8f0" />
                    <stop offset="70%" stopColor="#94a3b8" />
                    <stop offset="100%" stopColor="#475569" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="48" r="52" fill="url(#victimGhostAura)" />
                <g opacity="0.88">
                  {renderHalfBodyUniformTorso(emotion, {
                    jacketFill: '#1e293b',
                    jacketStroke: '#94a3b8',
                    shirtFill: '#cbd5e1',
                    tieFill: '#475569',
                    skinMid: '#cbd5e1',
                    skinDark: '#475569',
                    pantsOrSkirtFill: '#0f172a',
                  })}
                </g>
                <path d="M44 41 C44 53 50 59 60 60 C70 59 76 53 76 41 C76 28 44 28 44 41 Z" fill="url(#victimSkin)" fillOpacity="0.92" />
                <path d="M42 41 C42 21 78 21 78 41 C71 32 63 34 60 29 C55 34 48 33 42 41 Z" fill="#0f172a" />
                <circle cx="53.5" cy="43" r="3.4" fill="#09090b" />
                <circle cx="53.5" cy="43" r="1.6" fill="#fde047" />
                <circle cx="66.5" cy="43" r="3.4" fill="#09090b" />
                <circle cx="66.5" cy="43" r="1.6" fill="#fde047" />
                <path d="M55 53 Q60 51 65 53" stroke="#1e293b" strokeWidth="1.8" fill="none" />
              </svg>
            ) : line.speaker === 'red_girl' ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#2b0509] via-[#130305] to-[#050102]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="redGirlAura" cx="50%" cy="42%" r="54%">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity="0.48" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="redGirlSkin" cx="46%" cy="38%" r="58%">
                    <stop offset="0%" stopColor="#e7e5e4" />
                    <stop offset="70%" stopColor="#a8a29e" />
                    <stop offset="100%" stopColor="#57534e" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="48" r="52" fill="url(#redGirlAura)" />
                {/* Long jagged dark hair cascading to waist */}
                <path d="M32 60 C28 18 92 18 88 60 L96 155 L82 142 L74 162 L46 162 L38 142 L24 155 Z" fill="#09090b" />
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#7f1d1d',
                  jacketStroke: '#dc2626',
                  shirtFill: '#991b1b',
                  tieFill: '#450a0a',
                  skinMid: '#a8a29e',
                  skinDark: '#57534e',
                  pantsOrSkirtFill: '#450a0a',
                  isFemaleUniform: true,
                })}
                <path d="M44.5 42 C44.5 55 50 61 60 61.5 C70 61 75.5 55 75.5 42 C75.5 29 44.5 29 44.5 42 Z" fill="url(#redGirlSkin)" />
                <path d="M42 38 C44 21 76 21 78 38 L71 30 L62 37 L55 29 L47 37 Z" fill="#09090b" />
                <path d="M50 47 L49 58 M70 47 L72 59 M58 31 L59 39" stroke="#b91c1c" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="53" cy="44" r="4.4" fill="#991b1b" fillOpacity="0.6" />
                <circle cx="53" cy="44" r="2.3" fill="#ef4444" />
                <circle cx="53" cy="44" r="0.9" fill="#fef2f2" />
                <circle cx="67" cy="44" r="4.4" fill="#991b1b" fillOpacity="0.6" />
                <circle cx="67" cy="44" r="2.3" fill="#ef4444" />
                <circle cx="67" cy="44" r="0.9" fill="#fef2f2" />
                <path d="M52 54 Q60 57 68 54" stroke="#7f1d1d" strokeWidth="1.8" fill="none" />
              </svg>
            ) : line.speaker === 'fg_puppet' ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#170508] via-[#0c0406] to-[#040203]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="fgPuppetGlow" cx="50%" cy="40%" r="54%">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity="0.44" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="puppetPorcelain" cx="45%" cy="36%" r="58%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="68%" stopColor="#e4e4e7" />
                    <stop offset="100%" stopColor="#a1a1aa" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="48" r="52" fill="url(#fgPuppetGlow)" />
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#18181b',
                  jacketStroke: '#3f3f46',
                  shirtFill: '#f4f4f5',
                  tieFill: '#dc2626',
                  skinMid: '#f4f4f5',
                  skinDark: '#a1a1aa',
                  pantsOrSkirtFill: '#09090b',
                  bowtie: true,
                })}
                <path d="M38 45 C37 15 83 15 82 45 Z" fill="#09090b" />
                <ellipse cx="60" cy="44" rx="16.5" ry="18.5" fill="url(#puppetPorcelain)" stroke="#a1a1aa" strokeWidth="0.9" />
                <circle cx="47" cy="48" r="3.6" fill="none" stroke="#dc2626" strokeWidth="1.5" />
                <circle cx="47" cy="48" r="1.2" fill="#dc2626" />
                <circle cx="73" cy="48" r="3.6" fill="none" stroke="#dc2626" strokeWidth="1.5" />
                <circle cx="73" cy="48" r="1.2" fill="#dc2626" />
                <circle cx="53" cy="40" r="4.2" fill="#09090b" />
                <circle cx="53" cy="40" r="1.7" fill="#ef4444" />
                <circle cx="67" cy="40" r="4.2" fill="#09090b" />
                <circle cx="67" cy="40" r="1.7" fill="#ef4444" />
                <line x1="50" y1="52" x2="50" y2="61" stroke="#52525b" strokeWidth="1.2" />
                <line x1="70" y1="52" x2="70" y2="61" stroke="#52525b" strokeWidth="1.2" />
                <path d="M52 55 Q60 58 68 55" stroke="#09090b" strokeWidth="1.8" fill="none" />
              </svg>
            ) : line.speaker === 'fg_teacher' ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#0b1815] via-[#091112] to-[#050608]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="teacherSkin" cx="46%" cy="38%" r="56%">
                    <stop offset="0%" stopColor="#f5d4ba" />
                    <stop offset="68%" stopColor="#dcb191" />
                    <stop offset="100%" stopColor="#a6795a" />
                  </radialGradient>
                </defs>
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#1e293b',
                  jacketStroke: '#475569',
                  shirtFill: '#e2e8f0',
                  tieFill: '#0f766e',
                  skinMid: '#dcb191',
                  skinDark: '#a6795a',
                  pantsOrSkirtFill: '#0f172a',
                  beltBuckle: true,
                })}
                <path d="M54 55 L66 55 L65 64 L55 64 Z" fill="#b48464" />
                <path d="M45 41 C45 54 50 60 60 60.5 C70 60 75 54 75 41 C75 28 45 28 45 41 Z" fill="url(#teacherSkin)" />
                <path d="M59 43 L58.5 48.5 L61 49" stroke="#9f7053" strokeWidth="1" fill="none" strokeLinecap="round" />
                <path d="M43 37 C43 19 77 19 77 37 C71 29 49 29 43 37 Z" fill="#334155" />
                {renderHumanDynamicExpression(emotion, {
                  cx: 60,
                  eyeY: 43,
                  mouthY: 53,
                  irisColor: '#0f172a',
                  browColor: '#334155',
                  mouthColor: '#7c2d12',
                })}
                <rect x="48" y="39.5" width="10" height="7" rx="1.5" fill="none" stroke="#cbd5e1" strokeWidth="1.4" />
                <rect x="62" y="39.5" width="10" height="7" rx="1.5" fill="none" stroke="#cbd5e1" strokeWidth="1.4" />
                <line x1="58" y1="43" x2="62" y2="43" stroke="#cbd5e1" strokeWidth="1.4" />
              </svg>
            ) : useSikoPortrait ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#0f172a] via-[#0c111e] to-[#05060a]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="sikoSkin" cx="46%" cy="38%" r="56%">
                    <stop offset="0%" stopColor="#fae0cb" />
                    <stop offset="68%" stopColor="#e6bfa0" />
                    <stop offset="100%" stopColor="#b08463" />
                  </radialGradient>
                </defs>
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#1e293b',
                  jacketStroke: '#38bdf8',
                  shirtFill: '#f8fafc',
                  tieFill: '#0284c7',
                  skinMid: '#e6bfa0',
                  skinDark: '#9f7053',
                  pantsOrSkirtFill: '#0f172a',
                  beltBuckle: true,
                  cyanTrim: true,
                })}
                <path d="M54 55 L66 55 L65 64 L55 64 Z" fill="#b88968" />
                <path d="M44.5 42 C44.5 55 50 61 60 61.5 C70 61 75.5 55 75.5 42 C75.5 29 44.5 29 44.5 42 Z" fill="url(#sikoSkin)" />
                <path d="M59 44 L58.5 49.5 L61 50" stroke="#9f7053" strokeWidth="1" fill="none" strokeLinecap="round" />
                <path d="M39 38 C37 15 83 15 81 38 C73 26 47 26 39 38 Z" fill="#292524" />
                <ellipse cx="59" cy="23" rx="18" ry="6.8" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
                {renderHumanDynamicExpression(emotion, {
                  cx: 60,
                  eyeY: 44.5,
                  mouthY: 54,
                  irisColor: '#0f172a',
                  browColor: '#292524',
                  mouthColor: '#9a6b52',
                })}
              </svg>
            ) : line.speaker === 'wl_milita' ? (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#172536] via-[#0d141f] to-[#05080d]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="militaSkin" cx="46%" cy="38%" r="56%">
                    <stop offset="0%" stopColor="#fde3cf" />
                    <stop offset="68%" stopColor="#eac4a8" />
                    <stop offset="100%" stopColor="#b5876b" />
                  </radialGradient>
                </defs>
                {/* Long chestnut hair flowing down to waist */}
                <path d="M36 52 C34 16 86 16 84 52 L90 138 L30 138 Z" fill="#3f2720" />
                {renderHalfBodyUniformTorso(emotion, {
                  jacketFill: '#1e293b',
                  jacketStroke: '#7dd3fc',
                  shirtFill: '#f8fafc',
                  tieFill: '#38bdf8',
                  skinMid: '#eac4a8',
                  skinDark: '#a67456',
                  pantsOrSkirtFill: '#172536',
                  isFemaleUniform: true,
                })}
                <path d="M54 55 L66 55 L65 64 L55 64 Z" fill="#bd8c6f" />
                <path d="M45 42 C45 54 50 60 60 60.5 C70 60 75 54 75 42 C75 29 45 29 45 42 Z" fill="url(#militaSkin)" />
                <path d="M59 44 L58.5 49.5 L61 50" stroke="#a67456" strokeWidth="1" fill="none" strokeLinecap="round" />
                <path d="M42 38 C44 21 76 21 78 38 C70 28 50 28 42 38 Z" fill="#2b1914" />
                <path d="M49 23 Q60 19 71 24" stroke="#664137" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                {renderHumanDynamicExpression(emotion, {
                  cx: 60,
                  eyeY: 44.5,
                  mouthY: 53.5,
                  irisColor: '#1e293b',
                  browColor: '#2b1914',
                  mouthColor: '#9a5b52',
                })}
              </svg>
            ) : (
              <svg
                viewBox="0 0 120 175"
                className="w-full h-full bg-gradient-to-b from-[#0b1322] via-[#090910] to-[#050507]"
                aria-label={speakerLabel}
              >
                <defs>
                  <radialGradient id="ghostAura" cx="50%" cy="40%" r="54%">
                    <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="48" r="52" fill="url(#ghostAura)" />
                <path
                  d="M20 170 L32 48 C32 20 88 20 88 48 L100 170 L80 156 L70 172 L60 154 L50 172 L40 156 Z"
                  fill="#cbd5e1"
                  fillOpacity="0.86"
                  stroke="#38bdf8"
                  strokeWidth="1.6"
                />
                <ellipse cx="60" cy="46" rx="17" ry="22" fill="#0f172a" />
                <ellipse cx="60" cy="47" rx="13" ry="17" fill="#e2e8f0" fillOpacity="0.92" />
                <ellipse cx="53.5" cy="45" rx="3.4" ry="2.8" fill="#0891b2" />
                <circle cx="53.5" cy="45" r="1.4" fill="#f87171" />
                <ellipse cx="66.5" cy="45" rx="3.4" ry="2.8" fill="#0891b2" />
                <circle cx="66.5" cy="45" r="1.4" fill="#f87171" />
                <ellipse cx="60" cy="56" rx="3.8" ry="4.8" fill="#1e293b" />
              </svg>
            )}

            {/* Subtle bottom vignette blending torso into dialogue frame */}
            <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#070709] via-[#070709]/45 to-transparent pointer-events-none" />

            {/* Expressive VN Emotion Overlays */}
            {(emotion === 'scared' || emotion === 'panicked') && (
              <>
                <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/75 via-transparent to-black/60 pointer-events-none" />
                <svg viewBox="0 0 120 175" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
                  <line x1="14" y1="0" x2="14" y2="42" stroke="#6366f1" strokeOpacity="0.6" strokeWidth="2.2" />
                  <line x1="23" y1="0" x2="23" y2="32" stroke="#6366f1" strokeOpacity="0.45" strokeWidth="1.6" />
                  <path
                    d="M96 20 C96 20 103 31 103 36 A7 7 0 1 1 89 36 C89 31 96 20 96 20 Z"
                    fill="#93c5fd"
                    fillOpacity="0.9"
                    stroke="#1e3a8a"
                    strokeWidth="1.5"
                  />
                  {emotion === 'panicked' && (
                    <text x="16" y="29" fill="#f87171" fontSize="20" fontWeight="bold" fontFamily="monospace">
                      !!
                    </text>
                  )}
                </svg>
              </>
            )}

            {emotion === 'hurt' && (
              <>
                <div className="absolute inset-0 bg-gradient-to-tr from-red-950/75 via-transparent to-red-900/45 pointer-events-none" />
                <svg viewBox="0 0 120 175" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
                  <path d="M12 18 L40 36 M20 12 L36 45" stroke="#ef4444" strokeWidth="2.5" strokeOpacity="0.85" />
                  <circle cx="96" cy="28" r="6" fill="#dc2626" fillOpacity="0.65" />
                  <circle cx="87" cy="21" r="3" fill="#dc2626" fillOpacity="0.7" />
                </svg>
              </>
            )}

            {emotion === 'determined' && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-amber-950/40 via-transparent to-amber-500/15 pointer-events-none" />
                <svg viewBox="0 0 120 175" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
                  <path d="M96 14 L99 22 L107 25 L99 28 L96 36 L93 28 L85 25 L93 22 Z" fill="#fbbf24" fillOpacity="0.9" />
                </svg>
              </>
            )}

            {emotion === 'relieved' && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/40 via-transparent to-amber-300/20 pointer-events-none" />
                <svg viewBox="0 0 120 175" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
                  <path d="M94 16 L96 22 L102 24 L96 26 L94 32 L92 26 L86 24 L92 22 Z" fill="#6ee7b7" fillOpacity="0.95" />
                </svg>
              </>
            )}

            {emotion === 'menacing' && (
              <>
                <div className="absolute inset-0 bg-gradient-to-b from-red-950/65 via-transparent to-black/75 pointer-events-none" />
                <svg viewBox="0 0 120 175" className="absolute inset-0 w-full h-full pointer-events-none animate-pulse" aria-hidden="true">
                  <circle cx="44" cy="48" r="3.6" fill="#ef4444" />
                  <circle cx="76" cy="48" r="3.6" fill="#ef4444" />
                  <path d="M10 10 L26 26 M110 10 L94 26" stroke="#dc2626" strokeWidth="2" strokeOpacity="0.7" />
                </svg>
              </>
            )}
          </div>
        )}

        <div
          className={`flex-1 flex flex-col justify-between w-full min-w-0 ${
            inlineDualScreen ? 'max-h-full' : 'max-h-[58dvh]'
          } overflow-y-auto ${compactDual ? 'min-h-[3.1rem]' : 'min-h-[4.5rem] sm:min-h-[6.5rem]'}`}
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
