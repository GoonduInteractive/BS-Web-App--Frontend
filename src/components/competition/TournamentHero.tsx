"use client";

import Image from "next/image";

import { RegisterFlow } from "@/components/competition/RegisterFlow";
import { Scene } from "@/components/competition/Scene";
import { GateReturn } from "@/components/gates/GateReturn";
import { Reveal } from "@/components/motion/Reveal";
import { usePointerDrift } from "@/hooks/usePointerDrift";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { Tournament } from "@/types/tournament";

export function TournamentHero({
  tournament,
  messages,
  locale,
}: {
  tournament: Tournament;
  messages: Messages;
  locale: Locale;
}) {
  const t = messages.competition;
  const { backRef } = usePointerDrift<HTMLDivElement, HTMLDivElement>();
  const canRegister = tournament.status === "registrationOpen" || tournament.status === "open";

  return (
    <section className="bg-competition-hero relative flex min-h-dvh flex-col overflow-hidden">
      <div className="@container relative mx-auto flex w-full flex-1 flex-col">
        <div className="flex flex-1 flex-col px-5 pt-34 pb-1.5 lg:relative lg:z-10 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:px-27 lg:pt-56.75 lg:pb-27.5">
          <div className="lg:self-start">
            <Reveal className="lg:-ml-4">
              <GateReturn label={t.detail.backToTournaments} href={`/${locale}/competition`} />
            </Reveal>

            <Reveal
              as="h1"
              className="font-display text-menu-fg text-game-hero mt-13 max-w-144 font-semibold tracking-[-0.058em] uppercase lg:mt-10"
            >
              {tournament.name}
            </Reveal>

            {tournament.description ? (
              <Reveal delay={80} className="mt-5 max-w-128 lg:mt-2.5">
                <p className="text-menu-fg font-body text-body">{tournament.description}</p>
              </Reveal>
            ) : null}
          </div>

          {canRegister ? (
            <Reveal
              delay={160}
              className="absolute inset-x-0 bottom-[4.875rem] z-10 flex justify-center lg:static lg:mr-2 lg:block lg:self-end lg:justify-self-end"
            >
              <RegisterFlow
                tournament={tournament}
                messages={messages}
                locale={locale}
                profileHref={`/${locale}/profile`}
                registeredHref="#details"
                label={t.detail.register}
                tone="signal"
                field="dark"
              />
            </Reveal>
          ) : null}
        </div>

        <div
          ref={backRef}
          aria-hidden
          className="pointer-events-none relative mt-auto h-[146.4cqw] select-none [--fx:0.069444cqw] lg:absolute lg:inset-0 lg:h-auto"
        >
          <Scene
            scene="heroFigure"
            className="absolute bottom-[-20.8cqw] left-[-31.1cqw] w-[178.9cqw] lg:bottom-[calc(-32*var(--fx))] lg:left-[calc(740*var(--fx))] lg:w-[calc(644*var(--fx))]"
          >
            <Image
              src="/assets/competition/nze.png"
              alt=""
              width={631}
              height={590}
              sizes="(min-width: 1024px) 45vw, 90vw"
              priority
              className="h-auto w-full"
            />
          </Scene>
        </div>
      </div>
    </section>
  );
}
