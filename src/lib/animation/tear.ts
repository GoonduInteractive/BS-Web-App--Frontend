import { pickVariant } from "@/components/transition/tear-variants";
import { DURATION, EASE, gsap, OPEN_TIMESCALE, RIGHT_PANEL_LEAD } from "./gsap";

export type TearPanels = {
  left: HTMLElement | null;
  right: HTMLElement | null;
  top: HTMLElement | null;
  side: HTMLElement | null;
};

type Mounted = { [K in keyof TearPanels]: HTMLElement };

type Options = { reduced: boolean };

export type Tear = {
  close: gsap.core.Timeline;
  open: (onDone: () => void) => void;
  coverNow: () => void;
};

function arts(panel: HTMLElement): HTMLElement[] {
  const els = Array.from(panel.querySelectorAll<HTMLElement>("[data-art]"));
  if (!els.length) throw new Error("Tear panel has no art layer");
  return els;
}

function assertPanels(panels: TearPanels) {
  const { left, right, top, side } = panels;
  if (!left || !right || !top || !side) throw new Error("Tear panels are not mounted");
  return { left, right, top, side };
}

export function resetPanels(panels: TearPanels) {
  const { left, right, top, side } = assertPanels(panels);
  gsap.set(left, { xPercent: -100, yPercent: 0, autoAlpha: 1 });
  gsap.set(right, { xPercent: 100, yPercent: 0, autoAlpha: 1 });
  gsap.set(top, { yPercent: -100, xPercent: 0, autoAlpha: 1 });
  gsap.set(side, { xPercent: 100, yPercent: 0, autoAlpha: 1 });
}

function dressEdges(panel: HTMLElement, flipAxis: "scaleX" | "scaleY") {
  for (const layer of arts(panel)) {
    const edge = pickVariant();
    gsap.set(layer, { backgroundImage: `url(${edge.src})`, [flipAxis]: edge.flipped ? -1 : 1 });
  }
}

let turn = 0;

export function createTear(panels: TearPanels, { reduced }: Options): Tear {
  const p = assertPanels(panels);
  const flow = turn++ % 2 === 0 ? "classic" : "sweep";
  return flow === "classic" ? classicTear(p, reduced) : sweepTear(p, reduced);
}

export function createClassicTear(panels: TearPanels, { reduced }: Options): Tear {
  return classicTear(assertPanels(panels), reduced);
}

function fadeTear(masses: HTMLElement[], all: Mounted): Tear {
  gsap.set(masses, { xPercent: 0, yPercent: 0, autoAlpha: 0 });
  const close = gsap
    .timeline({ paused: true })
    .to(masses, { autoAlpha: 1, duration: DURATION.tearFade, ease: EASE.fade });
  return {
    close,
    coverNow: () => close.progress(1).pause(),
    open: (onDone) => {
      close.eventCallback("onReverseComplete", () => {
        resetPanels(all);
        onDone();
      });
      close.timeScale(OPEN_TIMESCALE).reverse();
    },
  };
}

function classicTear(all: Mounted, reduced: boolean): Tear {
  const { left, right } = all;

  dressEdges(left, "scaleY");
  dressEdges(right, "scaleY");

  if (reduced) return fadeTear([left, right], all);

  gsap.set(left, { xPercent: -100, autoAlpha: 1 });
  gsap.set(right, { xPercent: 100, autoAlpha: 1 });

  const close = gsap
    .timeline({ paused: true })
    .to(right, { xPercent: 0, duration: DURATION.tearClose, ease: EASE.tearClose }, 0)
    .to(left, { xPercent: 0, duration: DURATION.tearClose, ease: EASE.tearClose }, RIGHT_PANEL_LEAD);

  return {
    close,
    coverNow: () => {
      close.progress(1).pause();
      gsap.set([left, right], { xPercent: 0, autoAlpha: 1 });
    },
    open: (onDone) => {
      close.eventCallback("onReverseComplete", () => {
        resetPanels(all);
        onDone();
      });
      close.timeScale(OPEN_TIMESCALE).reverse();
    },
  };
}

function sweepTear(all: Mounted, reduced: boolean): Tear {
  const { top, side } = all;

  dressEdges(top, "scaleX");
  dressEdges(side, "scaleY");

  if (reduced) return fadeTear([top, side], all);

  gsap.set(top, { yPercent: -100, xPercent: 0, autoAlpha: 1 });
  gsap.set(side, { xPercent: 100, yPercent: 0, autoAlpha: 1 });

  const close = gsap
    .timeline({ paused: true })
    .to(top, { yPercent: 0, duration: DURATION.tearClose, ease: EASE.tearClose }, 0)
    .to(side, { xPercent: 0, duration: DURATION.tearClose, ease: EASE.tearClose }, RIGHT_PANEL_LEAD);

  return {
    close,
    coverNow: () => {
      close.progress(1).pause();
      gsap.set([top, side], { xPercent: 0, yPercent: 0, autoAlpha: 1 });
    },
    open: (onDone) => {
      const exit = DURATION.tearClose / OPEN_TIMESCALE;
      gsap
        .timeline({
          onComplete: () => {
            resetPanels(all);
            onDone();
          },
        })
        .to(top, { yPercent: 100, duration: exit, ease: "power2.out" }, 0)
        .to(side, { xPercent: -100, duration: exit, ease: "power2.out" }, RIGHT_PANEL_LEAD);
    },
  };
}

export { OPEN_TIMESCALE };
