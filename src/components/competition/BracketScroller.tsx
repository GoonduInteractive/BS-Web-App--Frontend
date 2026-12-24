"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function BracketScroller({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(min-width: 64rem)").matches) return;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
