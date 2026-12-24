"use client";

import { useEffect, useRef, useState } from "react";

import TornSurface from "@/components/ui/TornSurface";
import { cn } from "@/lib/utils/cn";

const DEPTH = 47.4;

const HEIGHT = 56;

// first paint before the observer measures; the tear is clipped, so this doesn't need to be exact
const FALLBACK_WIDTH = 1440;

export function TornDivider({
  edge,
  seed,
  depth = DEPTH,
  className,
}: {
  edge: "top" | "bottom";
  seed?: number;
  depth?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(FALLBACK_WIDTH);
  const height = HEIGHT - DEPTH + depth;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(Math.ceil(el.getBoundingClientRect().width));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn("pointer-events-none relative w-full overflow-hidden", className)}
      style={{ height }}
    >
      <div
        className={cn("absolute", edge === "top" ? "top-0" : "bottom-0")}
        style={{ left: -depth }}
      >
        <TornSurface
          width={width + depth * 2}
          height={height + depth}
          depth={depth}
          seed={seed}
          className="block"
        />
      </div>
    </div>
  );
}
