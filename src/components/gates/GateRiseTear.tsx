"use client";

import { useId, useImperativeHandle, useRef, type Ref } from "react";

export type GateRiseTearHandle = {
  draw: (edge: number, rise: number, thickness: number, width: number) => void;
};

export function GateRiseTear({ ref, dir }: { ref: Ref<GateRiseTearHandle>; dir: 1 | -1 }) {
  const filterId = `gate-rise-tear-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const path = useRef<SVGPathElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      draw(edge, rise, thickness, width) {
        const el = path.current;
        if (!el) return;
        const mid = width / 2;
        const s = dir;
        const outer = (y: number) => y - s * thickness;
        const inner = (y: number) => y + s * thickness;
        const end = s * rise;
        const control = -s * rise;
        el.setAttribute(
          "d",
          `M0 ${outer(end)} Q ${mid} ${outer(control)} ${width} ${outer(end)} ` +
            `L ${width} ${inner(end)} Q ${mid} ${inner(control)} 0 ${inner(end)} Z`,
        );
        el.setAttribute("transform", `translate(0 ${edge})`);
      },
    }),
    [dir],
  );

  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 z-[5] h-full w-full overflow-visible">
      <defs>
        <filter id={filterId} x="-5%" y="-60%" width="110%" height="220%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={TEAR_FREQUENCY} numOctaves={3} seed={3137} />
          <feDisplacementMap in="SourceGraphic" scale={TEAR_SCALE} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <path ref={path} className="fill-ember" filter={`url(#${filterId})`} />
    </svg>
  );
}

const TEAR_FREQUENCY = 0.02;
const TEAR_SCALE = 40;
