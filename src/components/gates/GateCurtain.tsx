"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type ReactNode } from "react";

import { useGateEntry } from "@/components/gates/GateEntry";
import { usePageTransition } from "@/components/transition/TransitionProvider";
import { useGsapScene, type SceneBuilder } from "@/hooks/useGsapScene";
import { getLenis } from "@/lib/animation/lenis";
import type { GateId } from "@/lib/gates";


export function GateCurtain({
  children,
  preview,
  href,
  title,
  gate,
}: {
  children: ReactNode;
  preview: ReactNode;
  href: string;
  title: string;
  gate?: GateId;
}) {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { claim, busy } = usePageTransition();
  const { seedGate } = useGateEntry();

  const swap = useRef<() => void>(() => {});
  useEffect(() => {
    swap.current = () => {
      const release = claim();
      if (!release) return;

      // before the push, so the portal renders this gate on its first paint
      if (gate) seedGate(gate);

      router.push(href, { scroll: false });
      const lenis = getLenis();
      if (lenis) {
        lenis.scrollTo(0, { immediate: true, force: true });
        lenis.start();
      } else {
        window.scrollTo(0, 0);
      }
      requestAnimationFrame(() => release());
    };
  }, [claim, router, href, gate, seedGate]);

  const scene = useCallback<SceneBuilder>(
    (gsap, q, host) => {
      const sheet = q("[data-pullup-sheet]")[0] as HTMLElement | undefined;
      const plate = q("[data-pullup-plate]")[0] as HTMLElement | undefined;
      const seam = q("[data-pullup-seam]")[0] as HTMLElement | undefined;
      if (!sheet || !plate) return;

      gsap.matchMedia().add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          still: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { motion } = context.conditions as { motion: boolean };
          if (!motion) {
            gsap.set([sheet, plate, seam].filter(Boolean) as HTMLElement[], { clearProps: "all" });
            return;
          }

          const atFoot = () =>
            window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - FOOT_ZONE;
          const threshold = () => (window.innerWidth < MOBILE_BREAKPOINT ? MOBILE_THRESHOLD : THRESHOLD);
          const stripTop = () => host.getBoundingClientRect().top;
          const crown = (arc: number) => Math.max(0, arc) * ARC_HEIGHT * window.innerHeight;
          const sweepEase = gsap.parseEase("power1.inOut");

          let arc = 0;
          let active = false;
          let completing = false;
          let idleFrames = -1;
          let springVelocity = 0;
          let springing = false;

          const draw = (edge: number, rise: number) => {
            const room = crown(ARC_MAX);
            gsap.set(sheet, { y: edge - room, height: `calc(100dvh + ${room}px)` });
            const w = sheet.offsetWidth;
            const h = sheet.offsetHeight;
            gsap.set(sheet, {
              clipPath: `path("M0 ${room} A ${w / 2} ${rise} 0 0 1 ${w} ${room} L ${w} ${h} L 0 ${h} Z")`,
            });
            gsap.set(plate, { top: room, y: -Math.min((Math.PI / 4) * rise, Math.max(0, edge)) });
          };

          const tick = () => {
            if (!active || completing) return;

            if (springing) {
              const dt = Math.min(gsap.ticker.deltaRatio(60) / 60, 1 / 30) / 4;
              for (let i = 0; i < 4; i++) {
                const force = -SPRING.stiffness * arc - SPRING.damping * springVelocity;
                springVelocity += (force / SPRING.mass) * dt;
                arc += springVelocity * dt;
              }
              if (Math.abs(arc) < 0.0005 && Math.abs(springVelocity) < 0.01) {
                settle();
                return;
              }
            } else if (idleFrames >= 0 && ++idleFrames > IDLE_FRAMES) {
              springing = true;
              springVelocity = 0;
            }

            draw(stripTop(), crown(arc));
          };

          const lift = () => {
            active = true;
            gsap.set(sheet, { position: "fixed", top: 0, left: 0, width: "100%", zIndex: 30 });
            if (seam) gsap.set(seam, { zIndex: 31 });
            gsap.ticker.add(tick);
          };

          const settle = () => {
            gsap.ticker.remove(tick);
            active = false;
            springing = false;
            idleFrames = -1;
            arc = 0;
            gsap.set(sheet, { clearProps: "position,top,left,width,height,zIndex,transform,clipPath" });
            gsap.set(plate, { clearProps: "top,transform" });
            if (seam) gsap.set(seam, { clearProps: "opacity,zIndex" });
          };

          const complete = () => {
            completing = true;
            gsap.ticker.remove(tick);
            getLenis()?.stop();

            const fromArc = arc;
            const fromEdge = stripTop();
            const sweep = { t: 0 };

            const tween = gsap.to(sweep, {
              t: 1,
              duration: SWEEP,
              ease: "none",
              onUpdate: () => {
                const t = sweep.t;
                const sweepArc = Math.max(fromArc * (1 - t) ** 2, Math.sin(t * Math.PI) * ARC_MAX);
                draw(fromEdge * (1 - sweepEase(t)), crown(sweepArc));
                if (seam) gsap.set(seam, { opacity: Math.max(0, 1 - t / 0.3) });
              },
              onComplete: () => {
                if (busy()) {
                  tween.reverse();
                  return;
                }
                swap.current();
              },
              onReverseComplete: () => {
                completing = false;
                getLenis()?.start();
                springing = true;
                springVelocity = 0;
                gsap.ticker.add(tick);
              },
            });
          };

          const nudge = (delta: number) => {
            if (completing || delta <= 0) return;
            if (!active) {
              if (!atFoot() || busy()) return;
              lift();
            }
            springing = false;
            idleFrames = 0;
            arc = Math.min(ARC_MAX, arc + delta * SENSITIVITY * (1 - arc / ARC_MAX));
            draw(stripTop(), crown(arc));
            if (arc >= threshold()) complete();
          };

          const onWheel = (event: WheelEvent) => {
            if ((event.target as Element | null)?.closest?.("[role='dialog'], [data-lenis-prevent]")) return;
            // Firefox reports lines or pages, normalise to px
            const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? window.innerHeight : 1;
            if (atFoot() || active) nudge(event.deltaY * unit);
          };

          let touchY = 0;
          const onTouchStart = (event: TouchEvent) => {
            touchY = event.touches[0]?.clientY ?? 0;
          };
          const onTouchMove = (event: TouchEvent) => {
            const y = event.touches[0]?.clientY;
            if (y === undefined) return;
            const delta = touchY - y;
            touchY = y;
            if (atFoot() || active) nudge(delta);
          };

          window.addEventListener("wheel", onWheel, { passive: true });
          window.addEventListener("touchstart", onTouchStart, { passive: true });
          window.addEventListener("touchmove", onTouchMove, { passive: true });

          return () => {
            window.removeEventListener("wheel", onWheel);
            window.removeEventListener("touchstart", onTouchStart);
            window.removeEventListener("touchmove", onTouchMove);
            gsap.ticker.remove(tick);
            if (completing) getLenis()?.start();
          };
        },
      );
    },
    [busy],
  );

  useGsapScene(root, scene);

  return (
    <>
      {children}

      <div ref={root} data-pullup className="relative h-[8.4375rem] lg:h-[14.8125rem]">
        <div className="absolute inset-0 overflow-clip">
          <div data-pullup-sheet className="absolute top-0 left-0 h-dvh w-full overflow-hidden">
            <div data-pullup-plate inert className="pointer-events-none absolute inset-0 select-none">
              {preview}
            </div>
          </div>
        </div>

        <h2
          data-pullup-seam
          aria-hidden
          className="font-display text-menu-fg/80 pointer-events-none absolute inset-x-0 -top-16.75 text-center text-[clamp(4rem,16.6vw,14.9375rem)] leading-none font-semibold tracking-[-0.062em] uppercase"
        >
          {title}
        </h2>
      </div>
    </>
  );
}

const FOOT_ZONE = 50;
const SENSITIVITY = 0.001;
const ARC_MAX = 1.5;
const ARC_HEIGHT = 0.18;
const THRESHOLD = 0.7;
const MOBILE_THRESHOLD = 0.3;
const MOBILE_BREAKPOINT = 768;
const IDLE_FRAMES = 6;
const SPRING = { stiffness: 300, damping: 25, mass: 0.8 };
const SWEEP = 0.7;
