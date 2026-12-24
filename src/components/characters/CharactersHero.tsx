"use client";

import Image from "next/image";

import { GateReturn } from "@/components/gates/GateReturn";
import { Reveal } from "@/components/motion/Reveal";
import { DownloadGameButton } from "@/components/ui/DownloadGameButton";
import { usePointerDrift } from "@/hooks/usePointerDrift";
import type { Messages } from "@/lib/utils/messages";


export function CharactersHero({ messages }: { messages: Messages }) {
  const t = messages.characters.hero;
  const { frontRef, backRef } = usePointerDrift<HTMLDivElement, HTMLDivElement>();

  return (
    <section className="relative min-h-dvh overflow-hidden">

      <div ref={backRef} aria-hidden className="absolute inset-0 scale-105">

        <Image
          src="/assets/character/hero-plate.png"
          alt={t.plateAlt}
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>

      <FloatingBlade alt={t.bladeAlt} layerRef={frontRef} />

      <div className="relative z-10 mx-auto grid w-full max-w-[90rem] grid-cols-1 px-6 pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(15.25rem,19.93%)] lg:px-27 lg:pb-[7.25rem]">
        <div className="pt-32 lg:pt-[14.1875rem]">
          <Reveal className="hidden lg:-ml-4 lg:block">
            <GateReturn label={messages.characters.backToGate} />
          </Reveal>

          <Reveal
            as="p"
            className="font-display text-menu-fg text-h6 mt-[1.625rem] leading-none font-semibold uppercase lg:mt-13"
          >
            {t.eyebrow}
          </Reveal>

          <Reveal
            as="h1"
            className="font-display text-menu-fg text-game-hero mt-6 max-w-[36rem] leading-[0.86] font-semibold tracking-[-0.058em] uppercase"
          >
            {t.title}
          </Reveal>

          <Reveal delay={80} className="mt-10 max-w-[29.5rem] lg:mt-7">
            <p className="text-menu-fg/85 font-body text-body">{t.body}</p>
          </Reveal>
        </div>

        <Reveal delay={160} className="hidden lg:block lg:pt-[29rem]">
          <p className="text-menu-fg/85 font-body text-body w-[17rem]">{t.aside}</p>

          <div className="mt-[4.625rem]">
            <JoinButton label={messages.site.downloadCta} />
          </div>
        </Reveal>

        <div className="mt-[3.125rem] -ml-1 lg:hidden">
          <JoinButton label={messages.site.downloadCta} />
        </div>
      </div>
    </section>
  );
}

function FloatingBlade({
  alt,
  layerRef,
}: {
  alt: string;
  layerRef: React.Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={layerRef}
      aria-hidden
      style={
        {
          "--plate-px": "max(0.034722vw, 0.058343dvh)",
          left: "calc(50% + 278 * var(--plate-px))",
          top: "calc(50% + 66 * var(--plate-px))",
        } as React.CSSProperties
      }
      className="pointer-events-none absolute hidden -translate-x-1/2 -translate-y-1/2 select-none lg:block"
    >
      <Image
        src="/assets/game/weapon-machete.png"
        alt={alt}
        width={954}
        height={1309}
        className="h-auto w-[calc(964*var(--plate-px))]"
        sizes="50vw"
      />
    </div>
  );
}

function JoinButton({ label }: { label: string }) {
  return <DownloadGameButton label={label} className="px-4 py-[1.1875rem] leading-none tracking-normal whitespace-nowrap" />;
}
