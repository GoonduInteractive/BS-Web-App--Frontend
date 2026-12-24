"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import TornSurface from "@/components/ui/TornSurface";
import { cn } from "@/lib/utils/cn";

export function TornPanel({
  children,
  seed = 4428,
  depth = 20,
  frequency = 0.05,
  bleed,
  className,
}: {
  children: ReactNode;
  seed?: number;
  depth?: number;
  frequency?: number;
  bleed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      setBox({ width: el.offsetWidth, height: el.offsetHeight });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const out = bleed ?? depth / 2;

  return (
    <div ref={ref} className={cn("relative isolate", className)}>
      {/* nothing until measured, rather than a flash of the wrong shape */}
      {box.width > 0 ? (
        <span
          aria-hidden
          className="pointer-events-none absolute -z-10"
          style={{ left: -out, top: -out }}
        >
          <TornSurface
            width={box.width + out * 2}
            height={box.height + out * 2}
            depth={depth}
            frequency={frequency}
            seed={seed}
          />
        </span>
      ) : null}
      {children}
    </div>
  );
}
