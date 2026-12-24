"use client";

import Image from "next/image";

import { Reveal } from "@/components/motion/Reveal";
import { BracketButton } from "@/components/ui/BracketButton";
import { TornPlate } from "@/components/ui/TornPlate";
import { TornDivider } from "@/components/ui/TornDivider";
import { usePointerDrift } from "@/hooks/usePointerDrift";
import type { Messages } from "@/lib/utils/messages";


export function AboutHero({ messages }: { messages: Messages }) {
  const t = messages.about.hero;
  const { backRef } = usePointerDrift<HTMLDivElement, HTMLDivElement>();

  return (
    <section className="relative flex min-h-dvh flex-col overflow-hidden">
      <div
        ref={backRef}
        aria-hidden
        className="absolute inset-0 scale-105 md:scale-[1.208]"
      >
        <div className="ken-burns absolute inset-0" style={{ "--kb-origin": "50% 40%" } as React.CSSProperties}>
          <Image
            src="/assets/about/HERO.jpeg"
            alt={t.plateAlt}
            fill
            priority
            sizes="100vw"
            className="object-contain object-[50%_40%]"
          />
        </div>
      </div>

      <div aria-hidden className="bg-ink/70 absolute inset-0" />

      <div className="relative z-10 mx-auto grid w-full max-w-360 flex-1 grid-cols-1 px-6 pb-28 md:px-27 lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:pb-24">
        <div className="pt-32 md:pt-40 lg:pt-72.75">
          <Reveal>
            <span className="text-ink font-body relative isolate inline-flex h-7.5 items-center px-4 text-caption leading-none font-semibold select-none">
              <TornPlate className="text-gild" />
              {t.chip}
            </span>
          </Reveal>
          <Reveal
            as="h1"
            className="font-display text-menu-fg text-game-hero mt-7 font-semibold tracking-[-0.055em] uppercase"
          >
            {t.title.split("\n").map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </Reveal>

          <Reveal delay={80} className="mt-9.5 max-w-90 lg:mt-4.25">
            <p className="text-menu-fg font-body text-body">{t.tagline}</p>
            <p className="text-menu-fg font-body text-body mt-1.75">{t.body}</p>
            <p className="text-menu-fg font-body text-body mt-1.25 font-bold">{t.emphasis}</p>
          </Reveal>
        </div>

        <Reveal delay={160} className="mt-12 lg:mt-0 lg:pt-104">
          <p className="text-menu-fg font-body text-body">{t.aside}</p>

          <div className="mt-8 -ml-0.75 lg:mt-12.75">
            <BracketButton className="px-4.5 py-[1.15rem] tracking-normal">{t.cta}</BracketButton>
          </div>
        </Reveal>
      </div>

      <TornDivider edge="top" seed={4821} className="text-ink absolute inset-x-0 bottom-0 z-20" />
    </section>
  );
}
