"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

import { DetailEdgeNav, type AdjacentLinks } from "@/components/characters/DetailEdgeNav";
import { useGsapScene, type SceneBuilder } from "@/hooks/useGsapScene";
import { figureClass, heroBoxClass } from "@/lib/characters";
import { TornDivider } from "@/components/ui/TornDivider";
import { TornPlate } from "@/components/ui/TornPlate";
import type { Messages } from "@/lib/utils/messages";
import type { Character } from "@/types/character";

export function DetailHero({
  character,
  messages,
  backHref,
  adjacent,
}: {
  character: Character;
  messages: Messages;
  backHref: string;
  adjacent: AdjacentLinks | null;
}) {
  const t = messages.characters.detail;
  const root = useRef<HTMLElement>(null);

  useGsapScene(root, heroScene);

  return (
    <section
      ref={root}
      className="bg-detail-hero relative overflow-hidden pb-28 data-[zone=next]:cursor-none data-[zone=prev]:cursor-none lg:pb-0"
    >
      <div
        data-hero-figure
        className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center lg:inset-y-0 lg:items-end"
      >
        <div className={`relative h-136 lg:h-full ${heroBoxClass(character.image) ?? "w-full max-w-228"}`}>
          <Image
            src={character.image}
            alt={character.alt}
            fill
            priority
            sizes="(max-width: 767px) 100vw, 57rem"
            className={`object-cover object-top opacity-40 lg:opacity-100 ${figureClass(character.image) ?? ""}`}
          />
        </div>
      </div>

      <Image
        src="/assets/ornaments/nsibidi-glyphs-1.svg"
        alt=""
        aria-hidden
        width={28}
        height={227}
        className="pointer-events-none absolute top-78.75 left-19.5 hidden h-35 w-auto opacity-100 lg:block"
      />

      <div className="relative z-10 mx-auto w-full max-w-360">
       <div className="grid grid-cols-1 gap-16 px-6 pt-32 pb-16 lg:grid-cols-[minmax(0,1fr)_23.6%] lg:gap-0 lg:pt-56.75 lg:pr-[8.68%] lg:pb-28 lg:pl-[11.11%]">
        <div>
          <div data-hero-item className="lg:-ml-18">
            <BackChip href={backHref} label={t.back} />
          </div>

          <span className="mt-29.25 block overflow-hidden pb-[0.08em]">
            <h1
              data-hero-name
              className="font-display text-menu-fg text-detail-name block leading-none font-semibold tracking-[-0.055em] uppercase"
            >
              {character.name}
            </h1>
          </span>

          <p
            data-hero-item
            className="font-display text-menu-fg text-h3 mt-5.75 leading-none font-semibold tracking-[-0.02em] uppercase"
          >
            {character.role}
          </p>
          <div data-hero-rule className="mt-12.25 w-full max-w-87.25 origin-left">
            <Image
              src="/assets/ornaments/Arrow-border-hero.svg"
              alt=""
              aria-hidden
              width={349}
              height={11}
              className="h-2.75 w-full object-fill"
            />
          </div>

          <dl data-hero-item className="mt-7 flex gap-13">
            {character.weapon ? <Stat label={t.weaponLabel} value={character.weapon} mark="weapon" /> : null}
            {character.chi ? <Stat label={t.chiLabel} value={character.chi} mark="chi" /> : null}
          </dl>
        </div>

        <div data-hero-item className="flex flex-col gap-6.25 lg:pt-23.75">
          {character.intro.map((paragraph) => (
            <p key={paragraph.slice(0, 24)} className="text-menu-fg/85 font-body text-body">
              {paragraph}
            </p>
          ))}
        </div>
       </div>
      </div>

      {adjacent ? <DetailEdgeNav frame={root} adjacent={adjacent} messages={messages} /> : null}

      <TornDivider
        edge="top"
        seed={5140}
        className="text-roster-top absolute inset-x-0 bottom-0 z-20"
      />
    </section>
  );
}

function BackChip({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="text-ink font-body focus-visible:outline-signal text-caption relative isolate inline-flex h-7.5 items-center gap-2.5 px-4 leading-none font-semibold transition-opacity duration-150 ease-gate hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <TornPlate className="text-gild" />
      <svg
        aria-hidden
        viewBox="0 0 14 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        className="h-3 w-3.5 shrink-0"
      >
        <path d="M13.2 6H1M1 6 6 1M1 6 6 11" />
      </svg>
      {label}
    </Link>
  );
}

const STAT_MARK = {
  weapon: "/assets/ornaments/nisibidi-role.svg",
  chi: "/assets/ornaments/nisibi-difficult.svg",
} as const;

function Stat({
  label,
  value,
  mark,
}: {
  label: string;
  value: string;
  mark: keyof typeof STAT_MARK;
}) {
  return (
    <div>
      <dt className="text-menu-fg/70 font-body text-caption tracking-[0.08em] uppercase">{label}</dt>
      <dd className="mt-3 flex items-center gap-3.5">
        <span className="bg-gild grid h-11 w-11 shrink-0 place-items-center">
          <Image
            src={STAT_MARK[mark]}
            alt=""
            aria-hidden
            width={30}
            height={30}
            className="h-5.5 w-5.5 object-contain"
          />
        </span>
        <span className="font-display text-menu-fg text-h6 max-w-36 leading-[1.1] font-semibold uppercase">
          {value}
        </span>
      </dd>
    </div>
  );
}

const heroScene: SceneBuilder = (gsap, q) => {
  const media = gsap.matchMedia();

  media.add(
    { motion: "(prefers-reduced-motion: no-preference)", reduced: "(prefers-reduced-motion: reduce)" },
    (context) => {
      const { reduced } = context.conditions as { reduced: boolean };

      if (reduced) {
        gsap.set([q("[data-hero-name]"), q("[data-hero-item]"), q("[data-hero-rule]"), q("[data-hero-figure]")], {
          clearProps: "all",
        });
        return;
      }

      const timeline = gsap.timeline({
        defaults: { ease: "power3.out", clearProps: "opacity,transform" },
      });

      timeline
        .from(q("[data-hero-figure]"), { opacity: 0, scale: 1.06, duration: 1.6, ease: "power2.out" })
        .from(q("[data-hero-name]"), { yPercent: 110, duration: 1.1 }, 0.15)
        .from(q("[data-hero-item]"), { y: 24, opacity: 0, duration: 0.8, stagger: 0.09 }, 0.4)
        .from(q("[data-hero-rule]"), { scaleX: 0, duration: 0.9, clearProps: "transform" }, 0.55);
    },
  );
};
