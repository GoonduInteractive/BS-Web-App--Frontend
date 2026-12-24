"use client";

import { useEffect, useRef, type RefObject } from "react";

export type EdgeZone = "prev" | "next";

export function useEdgeCursor({
  frame,
  cursor,
  zoneAt,
  onPick,
  rescan,
}: {
  frame: RefObject<HTMLElement | null>;
  cursor: RefObject<HTMLElement | null>;
  zoneAt: (clientX: number, target: Element | null, rect: DOMRect) => EdgeZone | null;
  onPick: (zone: EdgeZone, reduced: boolean) => void;
  rescan?: RefObject<HTMLElement | null>;
}) {
  const zoneAtRef = useRef(zoneAt);
  const onPickRef = useRef(onPick);
  useEffect(() => {
    zoneAtRef.current = zoneAt;
    onPickRef.current = onPick;
  });

  useEffect(() => {
    const frameEl = frame.current;
    const cursorEl = cursor.current;
    const rescanEl = rescan?.current ?? null;
    if (!frameEl || !cursorEl) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let cancelled = false;
    let teardown: (() => void) | undefined;

    void (async () => {
      const { gsap } = await import("gsap");
      if (cancelled) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const followDuration = reduced ? 0 : 0.35;

      gsap.set(cursorEl, { xPercent: -50, yPercent: -50, scale: reduced ? 1 : 0, autoAlpha: 0 });
      const xTo = gsap.quickTo(cursorEl, "x", { duration: followDuration, ease: "power3" });
      const yTo = gsap.quickTo(cursorEl, "y", { duration: followDuration, ease: "power3" });

      let zone: EdgeZone | null = null;
      let lastX = 0;
      let lastTarget: Element | null = null;

      const setZone = (next: EdgeZone | null) => {
        if (next === zone) return;
        zone = next;
        if (next) {
          cursorEl.dataset.dir = next;
          frameEl.dataset.zone = next;
        } else {
          delete frameEl.dataset.zone;
        }
        gsap.to(cursorEl, {
          scale: next ? 1 : reduced ? 1 : 0,
          autoAlpha: next ? 1 : 0,
          duration: reduced ? 0 : 0.25,
          ease: "power3.out",
          overwrite: "auto",
        });
      };

      const test = () => setZone(zoneAtRef.current(lastX, lastTarget, frameEl.getBoundingClientRect()));

      const onMove = (event: PointerEvent) => {
        const rect = frameEl.getBoundingClientRect();
        lastX = event.clientX;
        lastTarget = event.target as Element | null;
        xTo(event.clientX - rect.left);
        yTo(event.clientY - rect.top);
        test();
      };
      const onLeave = () => setZone(null);
      const onClick = () => {
        if (zone) onPickRef.current(zone, reduced);
      };

      frameEl.addEventListener("pointermove", onMove);
      frameEl.addEventListener("pointerleave", onLeave);
      frameEl.addEventListener("click", onClick);
      rescanEl?.addEventListener("scroll", test, { passive: true });

      teardown = () => {
        frameEl.removeEventListener("pointermove", onMove);
        frameEl.removeEventListener("pointerleave", onLeave);
        frameEl.removeEventListener("click", onClick);
        rescanEl?.removeEventListener("scroll", test);
        gsap.killTweensOf(cursorEl);
        delete frameEl.dataset.zone;
      };
    })();

    return () => {
      cancelled = true;
      teardown?.();
    };
  }, [frame, cursor, rescan]);
}
