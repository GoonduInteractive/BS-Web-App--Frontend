"use client";

import type { RefObject } from "react";

const STRIP = "55vh";
const SOLID_INSET = "40vh";

export function TransitionOverlay({
  leftRef,
  rightRef,
  topRef,
  sideRef,
  active,
}: {
  leftRef: RefObject<HTMLDivElement | null>;
  rightRef: RefObject<HTMLDivElement | null>;
  topRef: RefObject<HTMLDivElement | null>;
  sideRef: RefObject<HTMLDivElement | null>;
  active: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 overflow-hidden ${active ? "" : "pointer-events-none"}`}
    >
      {/* tear-panel starts at opacity 0, otherwise a slow first load paints the page red before GSAP runs */}
      <Panel ref={leftRef} className="tear-panel -left-[20vw]" side="left" />
      <Panel ref={rightRef} className="tear-panel -right-[20vw]" side="right" />

      <SweepPanel ref={sideRef} axis="x" className="tear-panel" />
      <SweepPanel ref={topRef} axis="y" className="tear-panel" />
    </div>
  );
}

const SWEEP_INSET = SOLID_INSET;

function SweepPanel({
  ref,
  axis,
  className,
}: {
  ref: RefObject<HTMLDivElement | null>;
  axis: "x" | "y";
  className: string;
}) {
  const vertical = axis === "y";

  return (
    <div
      ref={ref}
      className={`absolute overflow-hidden will-change-transform ${className}`}
      style={
        vertical
          ? { left: "-15vw", width: "130vw", top: `-${SWEEP_INSET}`, height: `calc(100vh + 2 * ${SWEEP_INSET})`, rotate: "-6deg" }
          : { top: 0, height: "100%", left: `-${SWEEP_INSET}`, width: `calc(100vw + 2 * ${SWEEP_INSET})` }
      }
    >
      <div
        className="bg-ember absolute"
        style={vertical ? { left: 0, right: 0, top: SWEEP_INSET, bottom: SWEEP_INSET } : { top: 0, bottom: 0, left: SWEEP_INSET, right: SWEEP_INSET }}
      />
      {(["start", "end"] as const).map((end) => (
        <div
          key={end}
          className="absolute overflow-hidden"
          style={
            vertical
              ? { left: 0, right: 0, height: STRIP, [end === "start" ? "top" : "bottom"]: 0 }
              : { top: 0, bottom: 0, width: STRIP, [end === "start" ? "left" : "right"]: 0 }
          }
        >
          <div
            data-art
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-cover bg-center bg-no-repeat ${vertical ? "" : "rotate-90"}`}
            style={vertical ? { width: "max(130vw, 140vh)", height: STRIP } : { width: "140vh", height: STRIP }}
          />
        </div>
      ))}
    </div>
  );
}

function Panel({
  ref,
  className,
  side,
}: {
  ref: RefObject<HTMLDivElement | null>;
  className: string;
  side: "left" | "right";
}) {
  const inner = side === "left" ? "right-0" : "left-0";
  const outer = side === "left" ? "left-0" : "right-0";

  return (
    <div
      ref={ref}
      className={`absolute top-0 h-full w-[100vw] overflow-hidden will-change-transform ${className}`}
    >
      <div
        className={`bg-ember absolute inset-y-0 ${outer}`}
        style={{ width: `calc(100% - ${SOLID_INSET})` }}
      />

      <div className={`absolute inset-y-0 ${inner} overflow-hidden`} style={{ width: STRIP }}>
        <div
          data-art
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90 bg-cover bg-center bg-no-repeat"
          style={{ width: "140vh", height: STRIP }}
        />
      </div>
    </div>
  );
}
