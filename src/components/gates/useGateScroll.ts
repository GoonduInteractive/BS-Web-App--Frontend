"use client";

import { useEffect, useRef } from "react";

import { useGateEntry } from "@/components/gates/GateEntry";
import { usePageTransition } from "@/components/transition/TransitionProvider";
import { getGate, nextGate, prevGate, type GateId } from "@/lib/gates";

const WHEEL_THRESHOLD = 40;
const WHEEL_QUIET_MS = 220;
const SWIPE_THRESHOLD = 60;

export function useGateScroll(current: GateId | null) {
  const { stepGate } = useGateEntry();
  const { busy } = usePageTransition();
  const state = useRef({ current, stepGate, busy });
  useEffect(() => {
    state.current = { current, stepGate, busy };
  });

  useEffect(() => {
    let acc = 0;
    let lockedUntilQuiet = false;
    let quietTimer: ReturnType<typeof setTimeout> | undefined;
    let touchY: number | null = null;

    const overlayOpen = () =>
      document.documentElement.style.overflowY === "hidden" ||
      Array.from(document.querySelectorAll('[aria-modal="true"]')).some((d) => !d.closest('[aria-hidden="true"]'));

    const go = (dir: 1 | -1) => {
      const { current: id, stepGate: step, busy: isBusy } = state.current;
      if (!id || isBusy() || overlayOpen()) return false;
      const gate = getGate(id);
      step((dir === 1 ? nextGate(gate) : prevGate(gate)).id, dir);
      return true;
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      if (overlayOpen()) return;
      clearTimeout(quietTimer);
      const release = () => {
        if (state.current.busy()) {
          quietTimer = setTimeout(release, WHEEL_QUIET_MS);
          return;
        }
        lockedUntilQuiet = false;
        acc = 0;
      };
      quietTimer = setTimeout(release, WHEEL_QUIET_MS);
      if (lockedUntilQuiet) return;

      acc += event.deltaY;
      if (Math.abs(acc) < WHEEL_THRESHOLD) return;
      const moved = go(acc > 0 ? 1 : -1);
      acc = 0;
      if (moved) lockedUntilQuiet = true;
    };

    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches.length === 1 ? event.touches[0].clientY : null;
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (touchY === null) return;
      const dy = touchY - event.changedTouches[0].clientY;
      touchY = null;
      if (Math.abs(dy) >= SWIPE_THRESHOLD) go(dy > 0 ? 1 : -1);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, button, a, [contenteditable]")) return;
      const dir = ["ArrowDown", "PageDown", " "].includes(event.key)
        ? 1
        : ["ArrowUp", "PageUp"].includes(event.key)
          ? -1
          : 0;
      if (!dir) return;
      if (go(dir)) event.preventDefault();
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(quietTimer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}
