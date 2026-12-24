"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import TornSurface from "@/components/ui/TornSurface";
import { cn } from "@/lib/utils/cn";

const DEPTH = 47.4;

const MASK_ID = "torn-band";

export function TornBand({
  children,
  seed = 3307,
  className,
}: {
  children: ReactNode;
  seed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 1440, height: 700 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBox({ width: Math.ceil(r.width), height: Math.ceil(r.height) });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("relative [mask-image:url(#torn-band)] [mask-mode:luminance]", className)}
    >
      <svg width="0" height="0" aria-hidden className="absolute">
        <mask
          id={MASK_ID}
          maskUnits="userSpaceOnUse"
          maskContentUnits="userSpaceOnUse"
          x={-DEPTH}
          y={0}
          width={box.width + DEPTH * 2}
          height={box.height}
        >
          <g transform={`translate(${-DEPTH} 0)`}>
            <TornSurface
              width={box.width + DEPTH * 2}
              height={box.height}
              depth={DEPTH}
              seed={seed}
              className="text-white"
            />
          </g>
        </mask>
      </svg>
      {children}
    </div>
  );
}
