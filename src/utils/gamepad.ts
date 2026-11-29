import { RefObject, useEffect, useState } from 'react';

export type GamepadDirection = 'up' | 'down' | 'left' | 'right';

let globalGamepadCooldownUntil = 0;

/**
 * Blocks downstream gamepad triggers across screen/modal transitions for a brief window
 * so pressing A/B on mobile Bluetooth controllers never double-activates or re-opens a modal.
 */
export function markGamepadActionConsumed(ms = 230): void {
  globalGamepadCooldownUntil = Math.max(globalGamepadCooldownUntil, performance.now() + ms);
}

export function isGamepadActionBlocked(): boolean {
  return performance.now() < globalGamepadCooldownUntil;
}

export function getActiveGamepad(): Gamepad | null {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
  const pads = navigator.getGamepads();
  if (!pads) return null;
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (p && p.connected) return p;
  }
  return null;
}

/**
 * Decodes D-pad / Left Analog / Android-iOS POV Hat Switch (axes[9]) into discrete directions.
 * Handles mobile Bluetooth gamepads where D-pad is mapped to axes[9] or axes[6]/axes[7].
 */
export function readGamepadDirection(pad: Gamepad, deadzone = 0.52): GamepadDirection | null {
  if (pad.buttons[12]?.pressed || (pad.buttons[12]?.value ?? 0) > 0.5) return 'up';
  if (pad.buttons[13]?.pressed || (pad.buttons[13]?.value ?? 0) > 0.5) return 'down';
  if (pad.buttons[14]?.pressed || (pad.buttons[14]?.value ?? 0) > 0.5) return 'left';
  if (pad.buttons[15]?.pressed || (pad.buttons[15]?.value ?? 0) > 0.5) return 'right';

  // Mobile / HID POV Hat switch commonly placed on axes[9] (-1=N, -0.43=E, +0.14=S, +0.71=W; neutral > 1.1)
  if (pad.axes.length > 9) {
    const hat = pad.axes[9];
    if (typeof hat === 'number' && hat >= -1.05 && hat <= 1.05) {
      if (hat < -0.78 || hat > 0.85) return 'up';
      if (hat >= -0.62 && hat <= -0.24) return 'right';
      if (hat >= -0.1 && hat <= 0.32) return 'down';
      if (hat >= 0.48 && hat <= 0.85) return 'left';
    }
  }

  // Secondary digital D-pad axes (axes[6], axes[7]) on some Android OTG / HID controllers
  if (pad.axes.length > 7) {
    const dx = pad.axes[6] ?? 0;
    const dy = pad.axes[7] ?? 0;
    if (Math.abs(dy) > 0.6 || Math.abs(dx) > 0.6) {
      if (Math.abs(dy) >= Math.abs(dx)) {
        return dy < 0 ? 'up' : 'down';
      }
      return dx < 0 ? 'left' : 'right';
    }
  }

  const axX = pad.axes[0] ?? 0;
  const axY = pad.axes[1] ?? 0;
  if (Math.abs(axX) > deadzone || Math.abs(axY) > deadzone) {
    if (Math.abs(axY) >= Math.abs(axX)) {
      return axY < 0 ? 'up' : 'down';
    }
    return axX < 0 ? 'left' : 'right';
  }

  return null;
}

/**
 * Reads analog + POV Hat Switch / D-pad 2D movement vector for smooth exploration.
 */
export function readGamepadMoveVector(pad: Gamepad, deadzone = 0.2): { x: number; y: number } {
  const lx = pad.axes[0] ?? 0;
  const ly = pad.axes[1] ?? 0;
  let x = Math.abs(lx) > deadzone ? lx : 0;
  let y = Math.abs(ly) > deadzone ? ly : 0;

  if (pad.buttons[12]?.pressed) y = -1;
  if (pad.buttons[13]?.pressed) y = 1;
  if (pad.buttons[14]?.pressed) x = -1;
  if (pad.buttons[15]?.pressed) x = 1;

  // Mobile POV hat switch on axes[9]
  if (pad.axes.length > 9) {
    const hat = pad.axes[9];
    if (typeof hat === 'number' && hat >= -1.05 && hat <= 1.05) {
      if (hat < -0.82 || hat > 0.9) y = -1;
      else if (hat >= -0.82 && hat < -0.55) { x = 0.71; y = -0.71; }
      else if (hat >= -0.55 && hat < -0.28) x = 1;
      else if (hat >= -0.28 && hat < -0.02) { x = 0.71; y = 0.71; }
      else if (hat >= -0.02 && hat < 0.28) y = 1;
      else if (hat >= 0.28 && hat < 0.56) { x = -0.71; y = 0.71; }
      else if (hat >= 0.56 && hat < 0.85) x = -1;
    }
  }

  if (pad.axes.length > 7) {
    const ddx = pad.axes[6] ?? 0;
    const ddy = pad.axes[7] ?? 0;
    if (Math.abs(ddx) > 0.5) x = Math.sign(ddx);
    if (Math.abs(ddy) > 0.5) y = Math.sign(ddy);
  }

  return { x, y };
}

export function isGamepadButtonActive(pad: Gamepad, idx: number, threshold = 0.45): boolean {
  const b = pad.buttons[idx];
  return Boolean(b?.pressed || (b?.value ?? 0) > threshold);
}

export function useGamepadConnected(): boolean {
  const [connected, setConnected] = useState<boolean>(() => Boolean(getActiveGamepad()));

  useEffect(() => {
    const sync = () => {
      const next = Boolean(getActiveGamepad());
      setConnected((prev) => (prev === next ? prev : next));
    };
    sync();
    const id = window.setInterval(sync, 400);
    window.addEventListener('gamepadconnected', sync);
    window.addEventListener('gamepaddisconnected', sync);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('gamepadconnected', sync);
      window.removeEventListener('gamepaddisconnected', sync);
    };
  }, []);

  return connected;
}

/**
 * Tracks edge-triggered gamepad buttons, pre-seeded on creation so held buttons
 * from a previous screen do not immediately fire on the first frame.
 */
export class GamepadButtonTracker {
  private prev = new Set<number>();

  constructor(initialPad: Gamepad | null = getActiveGamepad()) {
    if (initialPad) {
      initialPad.buttons.forEach((b, idx) => {
        if (b?.pressed || (b?.value ?? 0) > 0.45) {
          this.prev.add(idx);
        }
      });
    }
  }

  justPressed(pad: Gamepad, idx: number, threshold = 0.45): boolean {
    const b = pad.buttons[idx];
    const pressed = Boolean(b?.pressed || (b?.value ?? 0) > threshold);
    const was = this.prev.has(idx);
    if (pressed) {
      this.prev.add(idx);
      return !was;
    }
    this.prev.delete(idx);
    return false;
  }

  isHeld(pad: Gamepad, idx: number, threshold = 0.35): boolean {
    const b = pad.buttons[idx];
    return Boolean(b?.pressed || (b?.value ?? 0) > threshold);
  }
}

/**
 * Computes exact pixel dimensions that maximally fit and center a fixed aspect-ratio
 * canvas inside its flexible parent container across all screen sizes and orientations.
 */
export function useAspectFitBox(
  containerRef: RefObject<HTMLElement | null>,
  aspectRatio: number,
  paddingPx = 12
): { width: number | undefined; height: number | undefined } {
  const [size, setSize] = useState<{ width: number | undefined; height: number | undefined }>({
    width: undefined,
    height: undefined,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const compute = () => {
      const cs = typeof window !== 'undefined' ? window.getComputedStyle(el) : null;
      const cssPadX = cs ? parseFloat(cs.paddingLeft || '0') + parseFloat(cs.paddingRight || '0') : 0;
      const cssPadY = cs ? parseFloat(cs.paddingTop || '0') + parseFloat(cs.paddingBottom || '0') : 0;
      const availW = Math.max(80, el.clientWidth - Math.max(cssPadX + 2, paddingPx * 2));
      const availH = Math.max(80, el.clientHeight - Math.max(cssPadY + 2, paddingPx * 2));
      let w = availW;
      let h = w / aspectRatio;
      if (h > availH) {
        h = availH;
        w = h * aspectRatio;
      }
      const roundedW = Math.floor(w);
      const roundedH = Math.floor(h);
      setSize((prev) =>
        prev.width === roundedW && prev.height === roundedH
          ? prev
          : { width: roundedW, height: roundedH }
      );
    };

    compute();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(compute) : null;
    ro?.observe(el);
    window.addEventListener('resize', compute);
    window.addEventListener('orientationchange', compute);
    window.visualViewport?.addEventListener('resize', compute);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', compute);
      window.removeEventListener('orientationchange', compute);
      window.visualViewport?.removeEventListener('resize', compute);
    };
  }, [aspectRatio, containerRef, paddingPx]);

  return size;
}
