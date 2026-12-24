"use client";

import Image from "next/image";

import { ScrollCue } from "@/components/gates/ScrollCue";
import { BracketButton } from "@/components/ui/BracketButton";
import { Chip } from "@/components/ui/Chip";
import { usePointerDrift } from "@/hooks/usePointerDrift";
import { GATE_CHARACTER, type Gate, type GateId } from "@/lib/gates";

// Vertical offsets use dvh: percentage padding resolves against the width, not the height.
export function GateSection({
  gate,
  chip,
  title,
  cta,
  href,
  plateAlt,
  characterAlt,
  next,
  cueLabel,
}: {
  gate: Gate;
  chip: string;
  title: string;
  cta: string;
  href: string;
  plateAlt: string;
  characterAlt: string;
  next: GateId;
  cueLabel: string;
}) {
  const { frontRef, backRef } = usePointerDrift<HTMLDivElement, HTMLDivElement>();

  return (
    <section
      className="relative flex h-dvh flex-col items-center overflow-hidden"
    >
      <div ref={backRef} aria-hidden className="absolute inset-0 scale-105">
        <div className="ken-burns absolute inset-0" style={{ "--kb-origin": gate.kenBurnsOrigin } as React.CSSProperties}>
          <Image
            src={gate.plate}
            alt={plateAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </div>
      </div>

      <div aria-hidden className="bg-ink/50 absolute inset-0" />

      <div
        ref={frontRef}
        className="pointer-events-none absolute bottom-0 left-1/2 aspect-square h-[min(62dvh,140vw)] -translate-x-1/2 translate-y-[13%] select-none md:h-[min(78.4dvh,76vw)] md:translate-y-[24%]"
      >
        <Image
          src={GATE_CHARACTER}
          alt={characterAlt}
          fill
          priority
          sizes="(max-width: 767px) 140vh, 80vh"
          className="object-contain object-top"
        />
      </div>

      <div className="relative z-10 flex h-full w-full flex-col items-center px-6">
        <div data-gate-heading className="flex flex-col items-center gap-[3.1dvh] pt-[28.4dvh]">
          <Chip>{chip}</Chip>
          <h1 className="font-display text-gate text-menu-fg text-center leading-[0.78] font-semibold tracking-[-0.02em] uppercase">
            {title}
          </h1>
        </div>

        <div className="mt-auto flex flex-col items-center gap-[6.8dvh] pb-[3.35dvh]">
          <BracketButton
            href={href}
            className="text-[length:clamp(0.625rem,calc(6vw-0.55rem),1rem)] leading-none tracking-[0.04em] px-4.5 whitespace-nowrap"
          >
            {cta}
          </BracketButton>
          <ScrollCue gate={next} label={cueLabel} arrowOnly />
        </div>
      </div>
    </section>
  );
}

