"use client";

import { useEffect } from "react";

import { getLenis } from "@/lib/animation/lenis";

// Locks overflow on <html>, not <body>: html already has overflow-x hidden, so body overflow never reaches the viewport.
// Lenis is stopped too, so a scrollable dialog body needs data-lenis-prevent.
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    const { overflowY } = root.style;
    root.style.overflowY = "hidden";
    getLenis()?.stop();
    return () => {
      root.style.overflowY = overflowY;
      getLenis()?.start();
    };
  }, [active]);
}
