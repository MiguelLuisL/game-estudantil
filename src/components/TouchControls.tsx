import React, { useRef, useState } from 'react';
import { Crosshair, Hand, Pause, Smartphone, Zap } from 'lucide-react';
import { TranslationDict } from '../i18n/translations';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';

interface TouchControlsProps {
  t: TranslationDict;
  hasSmartphone?: boolean;
  hasInfinitePistol?: boolean;
  pistolReady?: boolean;
  inlineDualScreen?: boolean;
  onMoveVector: (dx: number, dy: number) => void;
  onSprintChange: (sprinting: boolean) => void;
  onInteract: () => void;
  onFirePistol?: () => void;
  onOpenSmartphone?: () => void;
  onPause: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  t,
  hasSmartphone,
  hasInfinitePistol,
  pistolReady = true,
  inlineDualScreen = false,
  onMoveVector,
  onSprintChange,
  onInteract,
  onFirePistol,
  onOpenSmartphone,
  onPause,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const { layout, isLandscapePhone } = useViewportLayout();
  const ds = useDualScreen();
  const compactDual = inlineDualScreen && ds.bottomPanePx < 225;

  const maxR = compactDual
    ? 22
    : inlineDualScreen
      ? 30
      : layout === 'tablet'
        ? 44
        : isLandscapePhone
          ? 30
          : 36;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMoveVector(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    setKnob({ x: 0, y: 0 });
    onMoveVector(0, 0);
  };

  const containerPadding = compactDual
    ? 'px-2 py-1'
    : inlineDualScreen
      ? 'px-3 py-1.5'
      : layout === 'tablet'
        ? 'pl-[max(2rem,env(safe-area-inset-left))] pr-[max(2rem,env(safe-area-inset-right))] pb-[max(2rem,env(safe-area-inset-bottom))] pt-6'
        : isLandscapePhone
          ? 'pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3'
          : 'pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4';

  const padSizeClass = compactDual
    ? 'w-16 h-16'
    : inlineDualScreen
      ? 'w-24 h-24'
      : layout === 'tablet'
        ? 'w-36 h-36'
        : isLandscapePhone
          ? 'w-24 h-24'
          : 'w-28 h-28';

  const knobSizeClass = compactDual
    ? 'w-7 h-7'
    : inlineDualScreen
      ? 'w-10 h-10'
      : layout === 'tablet'
        ? 'w-14 h-14'
        : isLandscapePhone
          ? 'w-10 h-10'
          : 'w-11 h-11';

  return (
    <div
      className={
        inlineDualScreen
          ? `relative w-full h-full pointer-events-auto flex items-center justify-between gap-1.5 ${containerPadding}`
          : `absolute inset-0 z-20 pointer-events-none flex items-end justify-between ${containerPadding}`
      }
    >
      {/* Virtual Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className={`pointer-events-auto relative ${padSizeClass} rounded-full bg-black/45 border border-zinc-400/35 backdrop-blur-[1px] flex items-center justify-center touch-none shrink-0`}
      >
        <div
          style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
          className={`${knobSizeClass} rounded-full bg-zinc-300/70 border border-zinc-100/50 shadow-lg`}
        />
      </div>

      {/* Action Cluster (all >= 40-44px touch targets; Inventory accessed via Pause) */}
      <div
        className={`pointer-events-auto flex flex-col items-end ${
          compactDual ? 'gap-1' : inlineDualScreen || isLandscapePhone ? 'gap-1.5' : 'gap-2.5 sm:gap-3'
        }`}
      >
        <div className="flex items-center gap-1.5">
          {hasInfinitePistol && onFirePistol && compactDual && (
            <button
              onClick={onFirePistol}
              className={`min-w-[38px] min-h-[38px] w-9.5 h-9.5 rounded-full border flex items-center justify-center active:scale-95 shadow-lg transition-colors ${
                pistolReady
                  ? 'bg-sky-950/90 border-sky-400 text-sky-200'
                  : 'bg-zinc-900/80 border-zinc-600 text-zinc-500 opacity-75'
              }`}
              aria-label={t.hudShootPistol}
            >
              <Crosshair className="w-4 h-4" />
            </button>
          )}
          {hasSmartphone && onOpenSmartphone && (
            <button
              onClick={onOpenSmartphone}
              className={`${
                compactDual ? 'min-w-[38px] min-h-[38px] w-9.5 h-9.5' : 'min-w-[44px] min-h-[44px] w-11 h-11 md:w-12 md:h-12'
              } rounded-full bg-purple-950/85 border border-purple-400/70 text-purple-200 flex items-center justify-center active:scale-95`}
              aria-label="Smartphone"
            >
              <Smartphone className={compactDual ? 'w-4 h-4' : 'w-5 h-5'} />
            </button>
          )}
          <button
            onClick={onPause}
            className={`${
              compactDual ? 'min-w-[38px] min-h-[38px] w-9.5 h-9.5' : 'min-w-[44px] min-h-[44px] w-11 h-11 md:w-12 md:h-12'
            } rounded-full bg-black/70 border border-zinc-600/75 text-zinc-200 flex items-center justify-center active:scale-95`}
            aria-label={t.hudPause}
          >
            <Pause className={compactDual ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>
        </div>

        {hasInfinitePistol && onFirePistol && !compactDual && (
          <button
            onClick={onFirePistol}
            className={`min-w-[44px] min-h-[44px] w-11 h-11 md:w-13 md:h-13 rounded-full border flex items-center justify-center active:scale-95 shadow-lg transition-colors ${
              pistolReady
                ? 'bg-sky-950/90 border-sky-400 text-sky-200'
                : 'bg-zinc-900/80 border-zinc-600 text-zinc-500 opacity-75'
            }`}
            aria-label={t.hudShootPistol}
          >
            <Crosshair className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-1.5 sm:gap-3">
          <button
            onPointerDown={() => onSprintChange(true)}
            onPointerUp={() => onSprintChange(false)}
            onPointerCancel={() => onSprintChange(false)}
            onPointerLeave={() => onSprintChange(false)}
            className={`rounded-full bg-amber-950/80 border border-amber-500/65 text-amber-200 flex items-center justify-center active:scale-95 touch-none ${
              compactDual
                ? 'min-w-[40px] min-h-[40px] w-10 h-10'
                : inlineDualScreen
                  ? 'min-w-[46px] min-h-[46px] w-12 h-12'
                  : layout === 'tablet'
                    ? 'w-16 h-16'
                    : isLandscapePhone
                      ? 'min-w-[48px] min-h-[48px] w-12 h-12'
                      : 'min-w-[52px] min-h-[52px] w-13 h-13'
            }`}
            aria-label="Sprint"
          >
            <Zap className={compactDual ? 'w-4 h-4' : 'w-5 h-5 md:w-6 md:h-6'} />
          </button>
          <button
            onClick={onInteract}
            className={`rounded-full bg-red-900/90 border border-red-400/75 text-white flex items-center justify-center active:scale-95 shadow-lg ${
              compactDual
                ? 'min-w-[44px] min-h-[44px] w-11 h-11'
                : inlineDualScreen
                  ? 'min-w-[54px] min-h-[54px] w-14 h-14'
                  : layout === 'tablet'
                    ? 'w-20 h-20'
                    : isLandscapePhone
                      ? 'min-w-[56px] min-h-[56px] w-14 h-14'
                      : 'min-w-[60px] min-h-[60px] w-15 h-15'
            }`}
            aria-label={t.hudInteract}
          >
            <Hand className={compactDual ? 'w-5 h-5' : 'w-6 h-6 md:w-7 md:h-7'} />
          </button>
        </div>
      </div>
    </div>
  );
};
