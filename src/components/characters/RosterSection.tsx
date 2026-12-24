"use client";

import { useState } from "react";

import { CharacterCard } from "@/components/characters/CharacterCard";
import { CharacterModal, type RosterEntry } from "@/components/characters/CharacterModal";
import { rosterEntry } from "@/components/characters/roster-entry";
import { Reveal } from "@/components/motion/Reveal";
import { EmptyState } from "@/components/ui/EmptyState";
import { TornDivider } from "@/components/ui/TornDivider";
import type { Messages } from "@/lib/utils/messages";
import { CHARACTER_GROUPS, type Character } from "@/types/character";

const CARD_WIDTH = [
  "[--card:100%]",
  "sm:[--card:calc((100%-1.5rem)/2)]",
  "lg:[--card:calc((100%-3rem)/3)]",
  "min-[1350px]:[--card:25.625rem]",
].join(" ");

const GRID = "grid grid-cols-1 justify-center gap-6";
const CARD = "w-full max-w-[25.625rem]";

function columnsFor(count: number): string {
  if (count <= 1) return "sm:grid-cols-[var(--card)]";
  if (count === 2) return "sm:grid-cols-[repeat(2,var(--card))]";
  return "sm:grid-cols-[repeat(2,var(--card))] lg:grid-cols-[repeat(3,var(--card))]";
}

export function RosterSection({
  characters,
  messages,
  locale,
}: {
  characters: readonly Character[];
  messages: Messages;
  locale: string;
}) {
  const t = messages.characters.roster;
  const [open, setOpen] = useState<RosterEntry | null>(null);

  const groups = CHARACTER_GROUPS.map((group) => ({
    group,
    heading: t[group].heading,
    entries: characters.filter((c) => c.group === group).map((c) => rosterEntry(c, locale)),
  })).filter((g) => g.entries.length > 0);

  return (
    <section className="relative">
      <TornDivider
        edge="top"
        seed={4821}
        className="text-roster-top absolute inset-x-0 -top-6 z-10"
      />

      <div
        className={`relative mx-auto w-full max-w-[90rem] px-6 pb-40 md:pb-[13.375rem] ${CARD_WIDTH}`}
      >
        {groups.length === 0 ? (
          <EmptyState
            glyph="mask"
            title={messages.characters.roster.empty.title}
            body={messages.characters.roster.empty.body}
            className="pt-24 md:pt-[12rem]"
          />
        ) : null}

        {groups.map(({ group, heading, entries }, i) => (
          <Group key={group} heading={heading} first={i === 0}>
            <div className={`${GRID} ${columnsFor(entries.length)}`}>
              {entries.map((entry) => (
                <Card key={entry.href} entry={entry} onSelect={setOpen} />
              ))}
            </div>
          </Group>
        ))}
      </div>

      {open ? (
        <CharacterModal
          entry={open}
          cta={t.modal.cta}
          closeLabel={t.modal.close}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </section>
  );
}

function Group({
  heading,
  children,
  first = false,
}: {
  heading: string;
  children: React.ReactNode;
  first?: boolean;
}) {
  return (
    <div className={first ? "pt-24 md:pt-[12rem]" : "pt-24 md:pt-[12.625rem]"}>
      <Reveal
        as="h2"
        className="font-display text-roster-heading text-story-title text-center leading-none font-semibold tracking-[-0.056em] uppercase"
      >
        {heading}
      </Reveal>
      <Reveal delay={80} className="mt-12 md:mt-14">
        {children}
      </Reveal>
    </div>
  );
}

function Card({ entry, onSelect }: { entry: RosterEntry; onSelect: (entry: RosterEntry) => void }) {
  return (
    <div className={CARD}>
      <CharacterCard
        variant="roster"
        name={entry.name}
        role={entry.role}
        image={entry.image}
        imageAlt={entry.alt}
        portraitClass={entry.portraitClass}
        figureClass={entry.figureClass}
        onSelect={() => onSelect(entry)}
      />
    </div>
  );
}
