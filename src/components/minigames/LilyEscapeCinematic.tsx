import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronRight, Home, SkipForward } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { LilyEscapeCopy } from '../../i18n/dlcTranslations';
import { useGamepadNav } from '../../utils/useGamepadNav';

const HOME_IMAGE = '/src/assets/images/dlc_lily_escape_home_relief_cinematic.jpg';
const LIBRARY_IMAGE = '/src/assets/images/dlc_lily_escape_library_cinematic.jpg';

interface NarrationStep {
  speaker: string;
  text: string;
  tone: 'narrator' | 'lily';
}

interface NarrationPlayerProps {
  steps: NarrationStep[];
  backgroundSrc: string;
  accent: 'library' | 'home';
  continueHint: string;
  skipLabel?: string;
  finalLabel: string;
  finalIcon: React.ReactNode;
  onFinish: () => void;
  onBack?: () => void;
}

/**
 * Shared typewriter narration used by the Lily DLC intro and home ending.
 * Tap / click / Enter / Space / gamepad A reveals the full line first and then
 * moves to the next one; a skip button jumps straight to the last step.
 */
const NarrationPlayer: React.FC<NarrationPlayerProps> = ({
  steps,
  backgroundSrc,
  accent,
  continueHint,
  skipLabel,
  finalLabel,
  finalIcon,
  onFinish,
  onBack,
}) => {
  const [index, setIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const step = steps[Math.min(index, steps.length - 1)];
  const fullText = step?.text ?? '';
  const finished = visibleChars >= fullText.length;
  const isLast = index >= steps.length - 1;

  useEffect(() => {
    setVisibleChars(0);
  }, [index]);

  useEffect(() => {
    if (finished) return;
    const timer = window.setTimeout(() => {
      setVisibleChars((c) => Math.min(fullText.length, c + 2));
      if (visibleChars % 6 === 0) soundEngine.playDialogueBlip(step.tone === 'lily' ? 'player' : 'narrator');
    }, 22);
    return () => window.clearTimeout(timer);
  }, [visibleChars, finished, fullText.length, step.tone]);

  const advance = useCallback(() => {
    if (!finished) {
      setVisibleChars(fullText.length);
      return;
    }
    soundEngine.playUiClick();
    if (isLast) onFinish();
    else setIndex((i) => i + 1);
  }, [finished, fullText.length, isLast, onFinish]);

  // Enter / Space / gamepad A activate the highlighted button (the continue button is
  // the first focusable item), Escape / B go back, Start jumps ahead.
  useGamepadNav({
    active: true,
    containerRef,
    onBack,
    onStart: advance,
    navKey: index,
  });

  const accentBorder = accent === 'home' ? 'border-amber-500/60' : 'border-fuchsia-700/60';
  const accentText = accent === 'home' ? 'text-amber-300' : 'text-fuchsia-300';
  const accentButton =
    accent === 'home'
      ? 'bg-amber-900/90 hover:bg-amber-800 border-amber-400'
      : 'bg-fuchsia-900 hover:bg-fuchsia-800 border-fuchsia-400';
  const speakerColor = step.tone === 'lily' ? 'text-sky-300' : accent === 'home' ? 'text-amber-200' : 'text-red-300';

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-40 overflow-hidden bg-[#050408] text-white select-none"
      onPointerDown={(e) => {
        // Buttons handle their own clicks; anywhere else on the screen advances the text.
        if ((e.target as HTMLElement).closest('button')) return;
        advance();
      }}
    >
      <img
        src={backgroundSrc}
        alt=""
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
          accent === 'home' ? 'opacity-90' : 'opacity-55'
        }`}
        draggable={false}
      />
      <div
        className={`absolute inset-0 ${
          accent === 'home'
            ? 'bg-[linear-gradient(to_top,rgba(5,4,8,.96)_0%,rgba(5,4,8,.72)_38%,rgba(5,4,8,.12)_70%,rgba(5,4,8,.35)_100%)]'
            : 'bg-[linear-gradient(to_top,rgba(5,4,8,.97)_0%,rgba(5,4,8,.8)_40%,rgba(5,4,8,.3)_75%,rgba(5,4,8,.55)_100%)]'
        }`}
      />


      <div className="absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-8">
        <div className={`w-full max-w-2xl border ${accentBorder} bg-[#0c0910]/92 p-4 shadow-2xl backdrop-blur-sm sm:p-6`}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className={`font-mono-tabular text-[10px] uppercase tracking-[.24em] sm:text-xs ${speakerColor}`}>
              {step.speaker}
            </span>
            <span className={`font-mono-tabular text-[10px] ${accentText}`}>
              {index + 1} / {steps.length}
            </span>
          </div>
          <p
            className={`min-h-[4.5rem] text-sm leading-relaxed text-[#f3eee8] sm:min-h-[5rem] sm:text-base ${
              step.tone === 'lily' ? 'italic' : ''
            }`}
            aria-live="polite"
          >
            {step.tone === 'lily' ? '“' : ''}
            {fullText.slice(0, visibleChars)}
            {step.tone === 'lily' && finished ? '”' : ''}
            {!finished && <span className="ml-0.5 inline-block w-2 animate-pulse bg-current align-middle" style={{ height: '1em' }} />}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[11px] text-zinc-400">{finished ? continueHint : ''}</span>
            <button
              type="button"
              data-gp-item="true"
              onClick={advance}
              className={`flex min-h-[44px] items-center gap-2 border px-5 text-sm font-semibold text-white transition cursor-pointer ${accentButton}`}
            >
              {isLast && finished ? (
                <>
                  {finalIcon}
                  {finalLabel}
                </>
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {skipLabel && !isLast && (
        <button
          type="button"
          data-gp-item="true"
          onClick={() => {
            soundEngine.playUiClick();
            setIndex(steps.length - 1);
          }}
          className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 flex min-h-[40px] items-center gap-1.5 border border-white/15 bg-black/55 px-3 text-xs text-zinc-200 backdrop-blur-sm hover:bg-black/80 cursor-pointer"
        >
          <SkipForward className="h-3.5 w-3.5" />
          {skipLabel}
        </button>
      )}
    </div>
  );
};

interface LilyEscapeIntroProps {
  copy: LilyEscapeCopy;
  onStart: () => void;
  onBack: () => void;
}

export const LilyEscapeIntro: React.FC<LilyEscapeIntroProps> = ({ copy, onStart, onBack }) => {
  const steps: NarrationStep[] = [
    ...copy.introNarration.map((text) => ({ speaker: copy.narratorLabel, text, tone: 'narrator' as const })),
    { speaker: copy.lilyName, text: copy.lilyIntroLine, tone: 'lily' as const },
  ];
  return (
    <NarrationPlayer
      steps={steps}
      backgroundSrc={LIBRARY_IMAGE}
      accent="library"
      continueHint={copy.continueHint}
      skipLabel={copy.skipButton}
      finalLabel={copy.startButton}
      finalIcon={<BookOpen className="h-4 w-4" />}
      onFinish={onStart}
      onBack={onBack}
    />
  );
};

interface LilyEscapeHomeEndingProps {
  copy: LilyEscapeCopy;
  onReturn: () => void;
}

export const LilyEscapeHomeEnding: React.FC<LilyEscapeHomeEndingProps> = ({ copy, onReturn }) => {
  const steps: NarrationStep[] = [
    ...copy.homeNarration.map((text) => ({ speaker: copy.narratorLabel, text, tone: 'narrator' as const })),
    { speaker: copy.lilyName, text: copy.lilyReliefLine, tone: 'lily' as const },
  ];
  return (
    <NarrationPlayer
      steps={steps}
      backgroundSrc={HOME_IMAGE}
      accent="home"
      continueHint={copy.continueHint}
      finalLabel={copy.returnButton}
      finalIcon={<Home className="h-4 w-4" />}
      onFinish={onReturn}
    />
  );
};
