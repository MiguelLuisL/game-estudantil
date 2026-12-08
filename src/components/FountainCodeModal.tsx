import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Droplets, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { TranslationDict } from '../i18n/translations';
import { useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

interface FountainCodeModalProps {
  t: TranslationDict;
  expectedCode?: [number, number, number];
  title?: string;
  description?: string;
  submitLabel?: string;
  wrongMessage?: string;
  accent?: 'cyan' | 'red' | 'amber';
  onSuccess: () => void;
  onWrong: () => void;
  onClose: () => void;
}

export const FountainCodeModal: React.FC<FountainCodeModalProps> = ({
  t,
  expectedCode = [8, 0, 6],
  title,
  description,
  submitLabel,
  wrongMessage,
  accent = 'cyan',
  onSuccess,
  onWrong,
  onClose,
}) => {
  const [digits, setDigits] = useState<[number, number, number]>([0, 0, 0]);
  const [errorShake, setErrorShake] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const { layout, isLandscapePhone } = useViewportLayout();


  useGamepadNav({
    active: true,
    containerRef: modalRef,
    onBack: onClose,
  });

  const stepDigit = useCallback((idx: 0 | 1 | 2, delta: 1 | -1) => {
    soundEngine.playCodeBeep();
    setErrorShake(false);
    setDigits((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number];
      next[idx] = (next[idx] + delta + 10) % 10;
      return next;
    });
  }, []);

  const handleSubmit = useCallback(() => {
    if (
      digits[0] === expectedCode[0] &&
      digits[1] === expectedCode[1] &&
      digits[2] === expectedCode[2]
    ) {
      soundEngine.playCodeBeep(true);
      onSuccess();
    } else {
      soundEngine.playCodeBeep(false);
      setErrorShake(true);
      onWrong();
    }
  }, [digits, expectedCode, onSuccess, onWrong]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSubmit, onClose]);

  const maxW = layout === 'pc' ? 'max-w-md' : 'max-w-sm';
  const isRed = accent === 'red';
  const isAmber = accent === 'amber';
  const borderAccent = isRed ? 'border-red-800/75' : isAmber ? 'border-amber-700/75' : 'border-cyan-800/70';



  return (
    <div
      className="absolute inset-0 z-40 bg-black/85 flex flex-col p-3 sm:p-4 pointer-events-auto overflow-y-auto"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        ref={modalRef}
        className={`mx-auto my-auto w-full ${maxW} bg-[#0d0d13] border-2 ${borderAccent} ${
          isLandscapePhone ? 'p-3.5' : 'p-4 sm:p-6'
        } shadow-2xl ${errorShake ? 'animate-portrait-tremble border-red-600' : ''}`}
      >
        <div
          className={`flex items-center justify-between border-b ${
            isRed ? 'border-red-950/80' : isAmber ? 'border-amber-950/80' : 'border-cyan-950/80'
          } ${isLandscapePhone ? 'pb-2 mb-2.5' : 'pb-3 mb-4'}`}
        >
          <div className={`flex items-center gap-2 ${isRed ? 'text-red-200' : isAmber ? 'text-amber-200' : 'text-cyan-200'}`}>
            <Droplets
              className={`w-5 h-5 ${isRed ? 'text-red-400' : isAmber ? 'text-amber-400' : 'text-cyan-400'} shrink-0`}
            />
            <h2 className="font-display text-base sm:text-lg tracking-wide">
              {title ?? t.fountainCodeTitle}
            </h2>
          </div>
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
            aria-label={t.cancel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className={`text-xs sm:text-sm text-zinc-300 leading-relaxed ${isLandscapePhone ? 'mb-3' : 'mb-5'}`}>
          {description ?? t.fountainCodeDesc}
        </p>

        <div className={`flex items-center justify-center gap-3 sm:gap-4 ${isLandscapePhone ? 'mb-3' : 'mb-5'}`}>
          {([0, 1, 2] as const).map((idx) => (
            <div
              key={idx}
              className={`flex flex-col items-center bg-[#151822] border ${
                isRed ? 'border-red-900/70' : isAmber ? 'border-amber-800/70' : 'border-cyan-900/70'
              } p-2 w-20`}
            >
              <button
                data-gp-item="true"
                onClick={() => stepDigit(idx, 1)}
                className={`w-full min-h-[44px] flex items-center justify-center ${
                  isRed
                    ? 'text-red-300 hover:bg-red-950/60'
                    : isAmber
                      ? 'text-amber-300 hover:bg-amber-950/60'
                      : 'text-cyan-300 hover:bg-cyan-950/60'
                } cursor-pointer`}
                aria-label={`+${idx + 1}`}
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <div className="py-2 text-2xl sm:text-3xl font-mono-tabular font-bold text-[#f4f1ea]">
                {digits[idx]}
              </div>
              <button
                data-gp-item="true"
                onClick={() => stepDigit(idx, -1)}
                className={`w-full min-h-[44px] flex items-center justify-center ${
                  isRed
                    ? 'text-red-300 hover:bg-red-950/60'
                    : isAmber
                      ? 'text-amber-300 hover:bg-amber-950/60'
                      : 'text-cyan-300 hover:bg-cyan-950/60'
                } cursor-pointer`}
                aria-label={`-${idx + 1}`}
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>

        {errorShake && (
          <p className="text-xs text-red-400 text-center mb-4 font-medium">
            {wrongMessage ?? t.fountainCodeWrong}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            data-gp-item="true"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="flex-1 min-h-[44px] px-4 py-2 text-xs sm:text-sm bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            data-gp-item="true"
            onClick={handleSubmit}
            className={`flex-1 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold ${
              isRed
                ? 'bg-red-900/90 hover:bg-red-800 border-red-500/70'
                : isAmber
                  ? 'bg-amber-800/90 hover:bg-amber-700 border-amber-500/70'
                  : 'bg-cyan-900/90 hover:bg-cyan-800 border-cyan-500/70'
            } text-white border cursor-pointer`}
          >
            {submitLabel ?? t.fountainCodeSubmit}
          </button>
        </div>
      </div>
    </div>
  );
};
