"use client";

import Image from "next/image";
import { useRef } from "react";

import { Reveal } from "@/components/motion/Reveal";
import { BracketButton } from "@/components/ui/BracketButton";
import { TornPlate } from "@/components/ui/TornPlate";
import { useGsapScene, type SceneBuilder } from "@/hooks/useGsapScene";
import { usePointerDrift } from "@/hooks/usePointerDrift";
import { GATES } from "@/lib/gates";

export function ComingSoonHero({
  pageTitle,
  title,
  body,
  cta,
  home,
}: {
  pageTitle: string;
  title: string;
  body: string;
  cta: string;
  home: string;
}) {
  const section = useRef<HTMLElement>(null);
  const { frontRef, backRef } = usePointerDrift<HTMLDivElement, HTMLDivElement>();
  useGsapScene(section, plateScene);

  return (
    <section ref={section} className="relative flex min-h-dvh flex-col overflow-hidden pt-25 lg:pt-[7.125rem]">
      <div ref={backRef} aria-hidden className="absolute inset-x-0 top-0 h-[max(100%,50.875rem)] select-none">
        <div data-soon-plate className="absolute inset-0">
          <div className="ken-burns absolute inset-0">
            <Image
              src={GATES[0].plate}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-[calc(53.1%-3.6vw)_top]"
            />
          </div>
        </div>
        <div className="bg-ink/60 absolute inset-0" />
      </div>

      <div ref={frontRef} className="relative flex flex-1 flex-col items-center justify-center px-6 pb-2.5 text-center lg:pb-0">
        <Reveal as="p" className="relative isolate">
          <span className="text-ink font-body text-caption relative isolate inline-grid h-7.5 place-items-center px-4 leading-none font-semibold uppercase">
            <TornPlate className="text-gild" />
            {pageTitle}
          </span>
        </Reveal>
        <Reveal as="h1" delay={60} className="font-display text-menu-fg text-game-hero mt-2 font-semibold tracking-[-0.058em] uppercase lg:mt-4 lg:tracking-[-0.076em]">
          {title}
        </Reveal>
        <Reveal as="p" delay={120} className="text-menu-fg font-body text-body mt-4 max-w-[15.5rem] lg:max-w-72">
          {body}
        </Reveal>
        <Reveal delay={180} className="mt-9">
          <BracketButton href={home} className="px-4.5 py-[1.15rem] leading-none tracking-normal">
            {cta}
          </BracketButton>
        </Reveal>
      </div>
    </section>
  );
}

const plateScene: SceneBuilder = (gsap, q, section) => {
  const plate = q("[data-soon-plate]")[0] as HTMLElement | undefined;
  if (!plate) return;

  gsap.matchMedia().add(
    { motion: "(prefers-reduced-motion: no-preference)", reduced: "(prefers-reduced-motion: reduce)" },
    (ctx) => {
      if ((ctx.conditions as { reduced: boolean }).reduced) {
        gsap.set(plate, { clearProps: "transform" });
        return;
      }
      gsap.fromTo(
        plate,
        { y: 0 },
        {
          y: () => section.offsetHeight * 0.4,
          ease: "none",
          scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true },
        },
      );
    },
  );
};
