import { RefObject, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  GamepadDirection,
  isGamepadActionBlocked,
  isGamepadButtonActive,
  markGamepadActionConsumed,
  readGamepadDirection,
} from './gamepad';

interface UseGamepadNavOptions {
  active: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onBack?: () => void;
  onStart?: () => void;
  itemSelector?: string;
  navKey?: string | number;
}

type NavDirection = GamepadDirection;

function setNativeRangeValue(el: HTMLInputElement, dir: -1 | 1) {
  const min = Number(el.min || 0);
  const max = Number(el.max || 1);
  const step = Number(el.step || 0.05) || 0.05;
  const cur = Number(el.value || 0);
  const next = Math.min(max, Math.max(min, Math.round((cur + dir * step) * 1000) / 1000));
  if (next === cur) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(el, String(next));
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function cycleSelectValue(el: HTMLSelectElement, dir: -1 | 1) {
  const len = el.options.length;
  if (len === 0) return;
  const nextIdx = (el.selectedIndex + dir + len) % len;
  const nextVal = el.options[nextIdx]?.value ?? '';
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
  setter?.call(el, nextVal);
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function findNextSpatialIndex(
  items: HTMLElement[],
  currentIndex: number,
  dir: NavDirection
): number {
  const len = items.length;
  if (len <= 1) return 0;

  const rects = items.map((el) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      w: r.width,
      h: r.height,
    };
  });

  const cur = rects[currentIndex];
  if (!cur) return 0;

  if (dir === 'up' || dir === 'down') {
    const isDown = dir === 'down';
    const rowTol = Math.max(8, Math.min(cur.h, 42) * 0.38);
    const candidates = rects
      .map((r, idx) => ({ r, idx }))
      .filter(({ r, idx }) => idx !== currentIndex && (isDown ? r.cy > cur.cy + rowTol : r.cy < cur.cy - rowTol));

    if (candidates.length > 0) {
      let bestDy = Infinity;
      let anchorCy = cur.cy;
      for (const c of candidates) {
        const dy = Math.abs(c.r.cy - cur.cy);
        if (dy < bestDy) {
          bestDy = dy;
          anchorCy = c.r.cy;
        }
      }
      const bandTol = Math.max(22, cur.h * 0.72);
      const rowItems = candidates.filter((c) => Math.abs(c.r.cy - anchorCy) <= bandTol);

      let best = rowItems[0];
      let bestScore = Infinity;
      for (const c of rowItems) {
        const overlapX = Math.max(0, Math.min(cur.right, c.r.right) - Math.max(cur.left, c.r.left));
        const dx = Math.abs(c.r.cx - cur.cx);
        const dy = Math.abs(c.r.cy - cur.cy);
        const score = dy * 0.35 + dx - (overlapX > 0 ? 120 : 0);
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
      }
      return best.idx;
    }

    // Wrap cleanly across top/bottom edge to the opposite extreme row
    const extremeCy = isDown
      ? Math.min(...rects.map((r) => r.cy))
      : Math.max(...rects.map((r) => r.cy));
    const edgeBand = rects
      .map((r, idx) => ({ r, idx }))
      .filter((c) => Math.abs(c.r.cy - extremeCy) <= 28);
    edgeBand.sort((a, b) => Math.abs(a.r.cx - cur.cx) - Math.abs(b.r.cx - cur.cx));
    return edgeBand[0]?.idx ?? (isDown ? 0 : len - 1);
  }

  // Left / Right navigation: move horizontally within the same visual row first, then fall back to DOM order
  const isRight = dir === 'right';
  const sameRowTol = Math.max(22, cur.h * 0.65);
  const rowCandidates = rects
    .map((r, idx) => ({ r, idx }))
    .filter(
      ({ r, idx }) =>
        idx !== currentIndex &&
        Math.abs(r.cy - cur.cy) <= sameRowTol &&
        (isRight ? r.cx > cur.cx + 4 : r.cx < cur.cx - 4)
    );

  if (rowCandidates.length > 0) {
    rowCandidates.sort((a, b) => Math.abs(a.r.cx - cur.cx) - Math.abs(b.r.cx - cur.cx));
    return rowCandidates[0].idx;
  }

  return (currentIndex + (isRight ? 1 : -1) + len) % len;
}

/**
 * Unified keyboard + gamepad navigation for menus, options, dialogue choices, and modals.
 * Supports mobile Bluetooth POV hat switches (axes[9]), 2D grids, range sliders, and select dropdowns
 * while preventing synthetic mobile focus/touch double-activation bugs.
 */
export function useGamepadNav({
  active,
  containerRef,
  onBack,
  onStart,
  itemSelector = '[data-gp-item="true"]',
  navKey,
}: UseGamepadNavOptions): number {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const onBackRef = useRef(onBack);
  const onStartRef = useRef(onStart);
  onBackRef.current = onBack;
  onStartRef.current = onStart;

  useEffect(() => {
    if (!active) return;
    setSelectedIndex(0);
    const root = containerRef.current;
    if (root) {
      root.scrollTop = 0;
    }
  }, [active, navKey, containerRef]);

  useEffect(() => {
    if (!active) return;

    // Cooldown when a modal/screen opens so the button press that opened it doesn't double-fire inside
    markGamepadActionConsumed(170);

    const prevButtons = new Set<number>();
    if (navigator.getGamepads) {
      const pad = Array.from(navigator.getGamepads()).find((p) => p && p.connected);
      if (pad) {
        pad.buttons.forEach((b, i) => {
          if (b?.pressed || (b?.value ?? 0) > 0.45) prevButtons.add(i);
        });
      }
    }

    let lastMoveTime = 0;
    let lastGamepadInputTime = 0;
    let currentIndex = 0;
    let lastItemCount = -1;

    const getItems = (): HTMLElement[] => {
      const root = containerRef.current;
      if (!root) return [];
      return Array.from(root.querySelectorAll<HTMLElement>(itemSelector)).filter(
        (el) =>
          !el.hasAttribute('disabled') &&
          (el.offsetParent !== null || el.getClientRects().length > 0)
      );
    };

    const applyHighlight = (idx: number, shouldScroll: boolean, syncDomFocus = false) => {
      const items = getItems();
      if (items.length === 0) return;
      const safeIdx = Math.max(0, Math.min(items.length - 1, idx));
      currentIndex = safeIdx;

      items.forEach((el, i) => {
        if (i === safeIdx) {
          el.setAttribute('data-gp-focused', 'true');
          if (shouldScroll) {
            el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }
          if (syncDomFocus && document.activeElement !== el) {
            const tag = el.tagName.toLowerCase();
            const isText = tag === 'input' && (el as HTMLInputElement).type !== 'range';
            if (!isText && tag !== 'textarea') {
              try {
                el.focus({ preventScroll: true });
              } catch {}
            }
          }
        } else {
          el.removeAttribute('data-gp-focused');
        }
      });
    };

    const moveFocus = (dir: NavDirection, fromKeyboard: boolean) => {
      const items = getItems();
      if (items.length === 0) return;

      const curEl = items[currentIndex];
      if (curEl instanceof HTMLInputElement && curEl.type === 'range' && (dir === 'left' || dir === 'right')) {
        setNativeRangeValue(curEl, dir === 'right' ? 1 : -1);
        soundEngine.playUiClick();
        return;
      }
      if (curEl instanceof HTMLSelectElement && (dir === 'left' || dir === 'right')) {
        cycleSelectValue(curEl, dir === 'right' ? 1 : -1);
        soundEngine.playUiClick();
        return;
      }

      // Note: Do NOT focus buttons via DOM .focus() when navigating by gamepad on mobile,
      // because Android/iOS browsers often translate controller A on focused buttons into a duplicate synthetic click!
      currentIndex = findNextSpatialIndex(items, currentIndex, dir);
      setSelectedIndex(currentIndex);
      applyHighlight(currentIndex, true, fromKeyboard);
      soundEngine.playUiClick();
    };

    const activateCurrent = (fromGamepad: boolean) => {
      if (fromGamepad && isGamepadActionBlocked()) return;

      const items = getItems();
      if (items.length === 0) return;
      if (currentIndex >= items.length) {
        currentIndex = 0;
        setSelectedIndex(0);
      }
      const target = items[currentIndex];
      if (!target) return;

      if (fromGamepad) {
        markGamepadActionConsumed(220);
        // Blur active element on mobile so Chromium doesn't also dispatch Enter/click to a stale control
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl && activeEl !== target && typeof activeEl.blur === 'function') {
          try {
            activeEl.blur();
          } catch {}
        }
      }

      if (target instanceof HTMLSelectElement) {
        cycleSelectValue(target, 1);
        soundEngine.playUiClick();
        return;
      }
      if (target instanceof HTMLInputElement && target.type !== 'range') {
        target.focus({ preventScroll: true });
        return;
      }
      target.click();
    };

    applyHighlight(0, false, false);

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTextInput =
        tag === 'textarea' ||
        (tag === 'input' && (target as HTMLInputElement).type !== 'range');

      if (e.key === 'Escape') {
        if (onBackRef.current) {
          e.preventDefault();
          soundEngine.playUiClick();
          onBackRef.current();
        }
        return;
      }

      if (isTextInput) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          target?.blur();
          moveFocus('down', true);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          target?.blur();
          moveFocus('up', true);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          target?.blur();
          moveFocus('down', true);
        }
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveFocus('down', true);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveFocus('up', true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveFocus('right', true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveFocus('left', true);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateCurrent(false);
      }
    };

    const isTouchOnlyScreen =
      typeof window !== 'undefined' && (window.matchMedia?.('(hover: none)')?.matches ?? false);

    const syncFromTarget = (rawTarget: EventTarget | null, isMouseHover: boolean) => {
      // Ignore synthetic mouseover generated by touch scrolls/taps or right after gamepad navigation
      if (isMouseHover && (isTouchOnlyScreen || performance.now() - lastGamepadInputTime < 450)) {
        return;
      }
      const target = (rawTarget as HTMLElement | null)?.closest?.(itemSelector) as HTMLElement | null;
      if (!target) return;
      const items = getItems();
      const idx = items.indexOf(target);
      if (idx >= 0 && idx !== currentIndex) {
        currentIndex = idx;
        setSelectedIndex(idx);
        applyHighlight(idx, false, false);
      }
    };

    const onPointerEnterItem = (e: Event) => syncFromTarget(e.target, true);
    const onFocusInItem = (e: FocusEvent) => syncFromTarget(e.target, false);

    const rootEl = containerRef.current;
    window.addEventListener('keydown', onKeyDown);
    rootEl?.addEventListener('mouseover', onPointerEnterItem);
    rootEl?.addEventListener('focusin', onFocusInItem);

    // Watch DOM changes inside scrollable lists/modals (e.g. item consumed in Inventory) to keep focus ring synced
    const observer =
      rootEl && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            const items = getItems();
            if (items.length === 0) return;
            if (currentIndex >= items.length) {
              currentIndex = Math.max(0, items.length - 1);
              setSelectedIndex(currentIndex);
            }
            if (!items[currentIndex]?.hasAttribute('data-gp-focused')) {
              applyHighlight(currentIndex, false, false);
            }
          })
        : null;
    if (rootEl && observer) {
      observer.observe(rootEl, { childList: true, subtree: true });
    }

    const interval = window.setInterval(() => {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (!pad) return;

      const items = getItems();
      if (items.length !== lastItemCount && items.length > 0) {
        lastItemCount = items.length;
        if (currentIndex >= items.length) {
          currentIndex = Math.max(0, items.length - 1);
          setSelectedIndex(currentIndex);
        }
        applyHighlight(currentIndex, false, false);
      }

      const now = performance.now();
      const dir = readGamepadDirection(pad);

      const activeItem = items[currentIndex];
      const isSliderActive =
        activeItem instanceof HTMLInputElement &&
        activeItem.type === 'range' &&
        (dir === 'left' || dir === 'right');
      const repeatMs = isSliderActive ? 110 : 175;

      if (dir && items.length > 0 && now - lastMoveTime > repeatMs) {
        lastMoveTime = now;
        lastGamepadInputTime = now;
        moveFocus(dir, false);
      }

      const checkEdge = (indices: number[], fn: () => void) => {
        const pressed = indices.some((idx) => isGamepadButtonActive(pad, idx));
        const key = indices[0];
        if (pressed && !prevButtons.has(key)) {
          prevButtons.add(key);
          lastGamepadInputTime = now;
          fn();
        } else if (!pressed) {
          // Require clear release hysteresis on mobile triggers/buttons
          const stillHeld = indices.some((idx) => isGamepadButtonActive(pad, idx, 0.25));
          if (!stillHeld) {
            prevButtons.delete(key);
          }
        }
      };

      // A button = Confirm / Click / Cycle select element
      checkEdge([0], () => {
        activateCurrent(true);
      });

      // B button = Back / Cancel ONLY (never Exit)
      checkEdge([1], () => {
        if (isGamepadActionBlocked()) return;
        if (onBackRef.current) {
          markGamepadActionConsumed(220);
          soundEngine.playUiClick();
          onBackRef.current();
        }
      });

      // Start button (9 standard, 7 on some Android/mobile HID mappings)
      checkEdge([9, 7], () => {
        if (isGamepadActionBlocked()) return;
        if (onStartRef.current) {
          markGamepadActionConsumed(220);
          onStartRef.current();
        }
      });
    }, 32);

    return () => {
      window.clearInterval(interval);
      observer?.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      rootEl?.removeEventListener('mouseover', onPointerEnterItem);
      rootEl?.removeEventListener('focusin', onFocusInItem);
      const root = containerRef.current;
      if (root) {
        root.querySelectorAll<HTMLElement>('[data-gp-focused]').forEach((el) => {
          el.removeAttribute('data-gp-focused');
        });
      }
    };
  }, [active, containerRef, itemSelector, navKey]);

  return selectedIndex;
}
