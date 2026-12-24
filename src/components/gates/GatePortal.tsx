"use client";

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

import { useGateEntry, type GateStep } from "@/components/gates/GateEntry";
import { GateRiseTear, type GateRiseTearHandle } from "@/components/gates/GateRiseTear";
import { GateSection } from "@/components/gates/GateSection";
import { useGateScroll } from "@/components/gates/useGateScroll";
import { usePageTransition } from "@/components/transition/TransitionProvider";
import { gateHref, getGate, nextGate, type GateId } from "@/lib/gates";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

export function GatePortal({ entry, locale, gates }: { entry: ReactNode; locale: Locale; gates: Messages["gates"] }) {
  const { shown, step, endStep } = useGateEntry();
  const { wipeOpen } = usePageTransition();
  const incoming = useRef<HTMLDivElement>(null);
  const outgoing = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const tear = useRef<GateRiseTearHandle>(null);
  useGateScroll(shown);
  useGateRise(step, outgoing, incoming, sheet, tear, wipeOpen, endStep);
  if (!shown) return <>{entry}</>;

  const layers: { id: GateId; role: "rest" | "out" | "in" }[] = step
    ? [
        { id: step.from, role: "out" },
        { id: step.to, role: "in" },
      ]
    : [{ id: shown, role: "rest" }];

  const renderGate = (id: GateId) => {
    const gate = getGate(id);
    const next = nextGate(gate);
    const copy = gates[gate.id];
    return (
      <GateSection
        gate={gate}
        chip={copy.chip}
        title={copy.title}
        cta={copy.cta}
        href={gateHref(locale, gate)}
        plateAlt={copy.plateAlt}
        characterAlt={gates.characterAlt}
        next={next.id}
        cueLabel={gates.cue[next.id]}
      />
    );
  };

  return (
    <main data-gate={getGate(shown).slug} className="relative overflow-clip">
      {layers.map(({ id, role }) => (
        <div
          key={id}
          ref={role === "in" ? incoming : role === "out" ? outgoing : undefined}
          inert={role === "out"}
          className={role === "in" ? "absolute inset-0 z-10" : undefined}
        >
          {renderGate(id)}
        </div>
      ))}

      {step && (
        <div aria-hidden className="pointer-events-none fixed inset-0 z-50">
          <div ref={sheet} className="bg-ember absolute inset-0" />
          <GateRiseTear ref={tear} dir={step.dir} />
        </div>
      )}
    </main>
  );
}

// Layout effect so the red and the incoming door are parked before paint; a normal effect flashes them for a frame.
function useGateRise(
  step: GateStep | null,
  outgoingRef: RefObject<HTMLDivElement | null>,
  incomingRef: RefObject<HTMLDivElement | null>,
  sheetRef: RefObject<HTMLDivElement | null>,
  tearRef: RefObject<GateRiseTearHandle | null>,
  wipeOpen: (commit: () => void) => Promise<void>,
  done: () => void,
) {
  useLayoutEffect(() => {
    if (!step) return;
    const incoming = incomingRef.current;
    const outgoing = outgoingRef.current;
    const sheet = sheetRef.current;
    if (!incoming || !outgoing || !sheet) {
      done();
      return;
    }

    const { dir } = step;
    const heading = Array.from(incoming.querySelector("[data-gate-heading]")?.children ?? []) as HTMLElement[];

    const place = (progress: number, rise: number) => {
      const w = sheet.offsetWidth;
      const h = sheet.offsetHeight;
      sheet.style.transform = `translate3d(0, ${dir * (1 - progress) * 100}%, 0)`;
      sheet.style.clipPath =
        rise <= 0.5
          ? ""
          : dir === 1
            ? `path("M0 ${rise} Q ${w / 2} ${-rise} ${w} ${rise} L ${w} ${h} L 0 ${h} Z")`
            : `path("M0 0 L ${w} 0 L ${w} ${h - rise} Q ${w / 2} ${h + rise} 0 ${h - rise} Z")`;
      tearRef.current?.draw(
        dir === 1 ? h * (1 - progress) : h * progress,
        rise,
        TEAR_THICKNESS * window.innerHeight * (1 - 0.5 * progress),
        w,
      );
    };

    place(0, 0);
    incoming.style.visibility = "hidden";
    heading.forEach((el) => (el.style.opacity = "0"));

    let cancelled = false;
    let timeline: gsap.core.Timeline | undefined;

    void Promise.all([import("gsap"), imagesReady(incoming)]).then(([{ gsap }]) => {
      if (cancelled) return;
      const ease = gsap.parseEase(RISE_EASE);
      const travel = { p: 0 };

      timeline = gsap.timeline();
      timeline.to(travel, {
        p: 1,
        duration: RISE,
        ease: "none",
        onUpdate: () => {
          const eased = ease(travel.p);
          place(eased, ARCH * window.innerHeight * (1 - eased));
        },
        onComplete: () => {
          void wipeOpen(() => {
            incoming.style.visibility = "";
            if (sheet.parentElement) sheet.parentElement.style.visibility = "hidden";
            gsap.fromTo(
              heading,
              { y: 24, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, delay: 0.3, ease: "power2.out", clearProps: "transform,opacity" },
            );
          }).then(() => {
            if (!cancelled) done();
          });
        },
      });
      timeline.to(outgoing, { scale: 0.94, yPercent: -dir * 6, opacity: 0.35, duration: RISE, ease: RISE_EASE }, 0);
    });

    return () => {
      cancelled = true;
      timeline?.kill();
      incoming.style.visibility = "";
      heading.forEach((el) => {
        el.style.opacity = "";
        el.style.transform = "";
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
}

function imagesReady(root: HTMLElement) {
  const images = Array.from(root.querySelectorAll("img"));
  images.forEach((img) => {
    if (img.loading === "lazy") img.loading = "eager";
  });
  return Promise.race([
    Promise.all(images.map((img) => (img.complete ? null : img.decode().catch(() => null)))),
    new Promise((resolve) => setTimeout(resolve, IMAGE_WAIT_MS)),
  ]);
}

const RISE = 0.9;
const RISE_EASE = "power3.inOut";
const ARCH = 0.2;
const TEAR_THICKNESS = 0.05;
const IMAGE_WAIT_MS = 700;
