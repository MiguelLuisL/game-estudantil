import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, KeyRound, Lock, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { EXPANSION_UI_TEXT } from '../i18n/expansionTranslations';
import { TranslationDict } from '../i18n/translations';
import { Language } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

interface LockerCodeModalProps {
  t: TranslationDict;
  language: Language;
  expectedCode: string;
  hintText: string;
  onSuccess: () => void;
  onWrong?: () => void;
  onClose: () => void;
}

const KEYPAD_ROWS: Array<Array<string>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['CLEAR', '0', 'BACK'],
];

export const LockerCodeModal: React.FC<LockerCodeModalProps> = ({
  t,
  language,
  expectedCode,
  hintText,
  onSuccess,
  onWrong,
  onClose,
}) => {
  const [code, setCode] = useState('');
  const [errorShake, setErrorShake] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const { layout, isLandscapePhone } = useViewportLayout();
  const ds = useDualScreen();
  const ui = EXPANSION_UI_TEXT[language] ?? EXPANSION_UI_TEXT.en;
  const targetLen = expectedCode.length || 4;

  useGamepadNav({
    active: true,
    containerRef: modalRef,
    onBack: onClose,
  });

  const appendDigit = useCallback(
    (digit: string) => {
      soundEngine.playCodeBeep();
      setErrorShake(false);
      setCode((prev) => (prev.length >= targetLen ? digit : prev + digit));
    },
    [targetLen]
  );

  const backspaceDigit = useCallback(() => {
    soundEngine.playUiClick();
    setErrorShake(false);
    setCode((prev) => prev.slice(0, -1));
  }, []);

  const clearCode = useCallback(() => {
    soundEngine.playUiClick();
    setErrorShake(false);
    setCode('');
  }, []);

  const handleSubmit = useCallback(() => {
    if (code === expectedCode) {
      soundEngine.playCodeBeep(true);
      onSuccess();
    } else {
      soundEngine.playCodeBeep(false);
      setErrorShake(true);
      setCode('');
      onWrong?.();
    }
  }, [code, expectedCode, onSuccess, onWrong]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspaceDigit();
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appendDigit, backspaceDigit, handleSubmit, onClose]);

  const slots = Array.from({ length: targetLen }, (_, idx) => code[idx] ?? '·');
  const maxW = layout === 'pc' ? 'max-w-md' : 'max-w-sm';

  if (ds.active && !ds.externalDisplayActive) {
    const compactDual = ds.bottomPanePx < 225;
    return (
      <div
        className={`fixed inset-0 z-50 bg-[#07070b] flex ${ds.orientation === 'horizontal' ? 'flex-row' : 'flex-col'} overflow-hidden pointer-events-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Screen: Locker Header, Clue & 4-Digit Readout */}
        <div
          style={ds.orientation === 'horizontal' ? { width: ds.topPanePx, height: '100%' } : { height: ds.topPanePx, width: '100%' }}
          className="shrink-0 flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-[#13151e] to-[#07070b] overflow-y-auto"
        >
          <div className="flex items-center gap-2 mb-1.5 text-amber-200">
            <Lock className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display text-lg sm:text-xl tracking-wide">
              {ui.lockerKeypadTitle}
            </h2>
          </div>

          <p className="text-xs text-zinc-300 max-w-md leading-relaxed mb-3">
            <span className="text-zinc-400">{ui.lockerKeypadHintLabel}: </span>
            <span>{hintText}</span>
          </p>

          <div
            className={`flex items-center justify-center gap-2.5 px-4 py-2.5 bg-[#0d0f17] border-2 ${
              errorShake ? 'animate-portrait-tremble border-red-500' : 'border-amber-700/70'
            }`}
          >
            {slots.map((ch, idx) => (
              <div
                key={idx}
                className="w-11 h-12 bg-[#161a24] border border-zinc-700 flex items-center justify-center text-2xl font-mono-tabular font-bold text-[#f4f1ea]"
              >
                {ch}
              </div>
            ))}
          </div>

          {errorShake && (
            <p className="text-xs text-red-400 mt-2 font-medium">
              {ui.lockerKeypadWrong}
            </p>
          )}
        </div>

        <div style={ds.orientation === 'horizontal' ? { width: ds.hingePx, height: '100%' } : { height: ds.hingePx, width: '100%' }} className={`shrink-0 bg-[#040406] ${ds.orientation === 'horizontal' ? 'border-x' : 'border-y'} border-zinc-900`} />

        {/* Bottom Screen: Numeric Keypad + Submit/Cancel */}
        <div
          style={ds.orientation === 'horizontal' ? { width: ds.bottomPanePx, height: '100%' } : { height: ds.bottomPanePx, width: '100%' }}
          ref={modalRef}
          className={`shrink-0 bg-[#0a0b10] flex flex-col items-center justify-between overflow-y-auto ${
            compactDual ? 'p-2 gap-1.5' : 'p-3 gap-2'
          }`}
        >
          <div className="w-full max-w-sm grid grid-cols-3 gap-1.5 flex-1">
            {KEYPAD_ROWS.flat().map((key) => {
              if (key === 'CLEAR') {
                return (
                  <button
                    key={key}
                    data-gp-item="true"
                    onClick={clearCode}
                    className={`${
                      compactDual ? 'min-h-[34px]' : 'min-h-[42px]'
                    } bg-[#151720] hover:bg-[#1f2330] border border-zinc-700 text-xs font-medium text-zinc-300 cursor-pointer`}
                  >
                    {ui.lockerKeypadClear}
                  </button>
                );
              }
              if (key === 'BACK') {
                return (
                  <button
                    key={key}
                    data-gp-item="true"
                    onClick={backspaceDigit}
                    aria-label={ui.lockerKeypadClear}
                    className={`${
                      compactDual ? 'min-h-[34px]' : 'min-h-[42px]'
                    } bg-[#151720] hover:bg-[#1f2330] border border-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer`}
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                );
              }
              return (
                <button
                  key={key}
                  data-gp-item="true"
                  onClick={() => appendDigit(key)}
                  className={`${
                    compactDual ? 'min-h-[34px] text-base' : 'min-h-[42px] text-lg'
                  } bg-[#171b26] hover:bg-[#23293a] border border-zinc-600/80 font-mono-tabular font-bold text-[#f4f1ea] cursor-pointer`}
                >
                  {key}
                </button>
              );
            })}
          </div>

          <div className="w-full max-w-sm flex items-center gap-2 shrink-0">
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="flex-1 min-h-[42px] px-4 py-2 text-xs sm:text-sm bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              data-gp-item="true"
              onClick={handleSubmit}
              className="flex-1 min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold bg-amber-800/90 hover:bg-amber-700 border border-amber-500/75 text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>{ui.lockerKeypadSubmit}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 z-40 bg-black/85 flex flex-col p-3 sm:p-4 pointer-events-auto overflow-y-auto"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        ref={modalRef}
        className={`mx-auto my-auto w-full ${maxW} bg-[#0d0f16] border-2 ${
          errorShake ? 'animate-portrait-tremble border-red-600' : 'border-amber-700/75'
        } ${isLandscapePhone ? 'p-3.5' : 'p-4 sm:p-6'} shadow-2xl`}
      >
        <div
          className={`flex items-center justify-between border-b border-zinc-800 ${
            isLandscapePhone ? 'pb-2 mb-2.5' : 'pb-3 mb-4'
          }`}
        >
          <div className="flex items-center gap-2 text-amber-200">
            <Lock className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="font-display text-base sm:text-lg tracking-wide">
              {ui.lockerKeypadTitle}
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

        <div className={`border border-zinc-800 bg-[#12151f] px-3 py-2 text-xs sm:text-sm text-zinc-300 leading-relaxed ${isLandscapePhone ? 'mb-3' : 'mb-4'}`}>
          <span className="text-amber-300/90 font-medium">{ui.lockerKeypadHintLabel}: </span>
          <span>{hintText}</span>
        </div>

        <div className={`flex items-center justify-center gap-2.5 sm:gap-3 ${isLandscapePhone ? 'mb-3' : 'mb-4'}`}>
          {slots.map((ch, idx) => (
            <div
              key={idx}
              className="w-12 h-14 sm:w-14 sm:h-16 bg-[#151822] border border-zinc-700 flex items-center justify-center text-2xl sm:text-3xl font-mono-tabular font-bold text-[#f4f1ea]"
            >
              {ch}
            </div>
          ))}
        </div>

        {errorShake && (
          <p className="text-xs text-red-400 text-center mb-3 font-medium">
            {ui.lockerKeypadWrong}
          </p>
        )}

        <div className={`grid grid-cols-3 gap-2 ${isLandscapePhone ? 'mb-3' : 'mb-4'}`}>
          {KEYPAD_ROWS.flat().map((key) => {
            if (key === 'CLEAR') {
              return (
                <button
                  key={key}
                  data-gp-item="true"
                  onClick={clearCode}
                  className="min-h-[44px] bg-[#161923] hover:bg-[#212534] border border-zinc-700 text-xs sm:text-sm font-medium text-zinc-300 cursor-pointer"
                >
                  {ui.lockerKeypadClear}
                </button>
              );
            }
            if (key === 'BACK') {
              return (
                <button
                  key={key}
                  data-gp-item="true"
                  onClick={backspaceDigit}
                  aria-label={ui.lockerKeypadClear}
                  className="min-h-[44px] bg-[#161923] hover:bg-[#212534] border border-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                </button>
              );
            }
            return (
              <button
                key={key}
                data-gp-item="true"
                onClick={() => appendDigit(key)}
                className="min-h-[44px] bg-[#171b26] hover:bg-[#23293a] active:scale-95 border border-zinc-600/80 text-lg font-mono-tabular font-bold text-[#f4f1ea] cursor-pointer"
              >
                {key}
              </button>
            );
          })}
        </div>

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
            className="flex-1 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold bg-amber-800/90 hover:bg-amber-700 border border-amber-500/75 text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            <span>{ui.lockerKeypadSubmit}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
