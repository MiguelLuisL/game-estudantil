import React, { useRef } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {  } from '../../utils/deviceLayout';
import { useGamepadNav } from '../../utils/useGamepadNav';

interface MinigamePauseModalProps {
  open: boolean;
  title: string;
  pauseHeading: string;
  resumeLabel: string;
  restartLabel: string;
  backHubLabel: string;
  onResume: () => void;
  onRestart: () => void;
  onBackHub: () => void;
}

export const MinigamePauseModal: React.FC<MinigamePauseModalProps> = ({
  open,
  title,
  pauseHeading,
  resumeLabel,
  restartLabel,
  backHubLabel,
  onResume,
  onRestart,
  onBackHub,
}) => {
  const modalRef = useRef<HTMLDivElement | null>(null);


  useGamepadNav({
    active: open,
    containerRef: modalRef,
    onBack: onResume,
    onStart: onResume,
  });

  if (!open) return null;

  const actionButtons = (
    <div ref={modalRef} className="w-full max-w-xs sm:max-w-sm space-y-2.5 sm:space-y-3">
      <button
        data-gp-item="true"
        onClick={() => {
          soundEngine.playUiClick();
          onResume();
        }}
        className="min-h-[44px] w-full py-2.5 bg-red-900/90 hover:bg-red-800 border border-red-500 text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
      >
        <Play className="w-4 h-4" />
        {resumeLabel}
      </button>

      <button
        data-gp-item="true"
        onClick={() => {
          soundEngine.playUiClick();
          onRestart();
        }}
        className="min-h-[44px] w-full py-2.5 bg-[#181322] hover:bg-[#231b32] border border-[#3a2f4a] text-xs sm:text-sm text-zinc-200 flex items-center justify-center gap-2 cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        {restartLabel}
      </button>

      <button
        data-gp-item="true"
        onClick={() => {
          soundEngine.playUiClick();
          onBackHub();
        }}
        className="min-h-[44px] w-full py-2.5 bg-[#120e19] hover:bg-zinc-900 border border-[#2c2437] text-xs sm:text-sm text-zinc-300 flex items-center justify-center gap-2 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {backHubLabel}
      </button>
    </div>
  );



  return (
    <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-xs sm:max-w-sm bg-[#0f0c16] border border-[#3c2f4d] p-4 sm:p-6 text-center space-y-2.5 sm:space-y-3 shadow-2xl max-h-[94%] overflow-y-auto">
        <div className="flex items-center justify-center gap-2 text-amber-300">
          <Pause className="w-5 h-5" />
          <span className="text-xs uppercase tracking-widest font-semibold">{pauseHeading}</span>
        </div>
        <h2 className="font-display text-lg sm:text-xl text-[#f5f0ea] pb-1">{title}</h2>
        {actionButtons}
      </div>
    </div>
  );
};
