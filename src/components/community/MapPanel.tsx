"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState } from "react";

import { InviteFriends } from "@/components/community/InviteFriends";
import { Reveal } from "@/components/motion/Reveal";
import { useMyProfile } from "@/hooks/useMyProfile";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { ActivePlayers, PlayerHotspot } from "@/types/players";

const ActiveMap = dynamic(() => import("@/components/community/ActiveMap").then((m) => m.ActiveMap), {
  ssr: false,
  loading: () => <div aria-hidden className="bg-globe aspect-square w-full rounded-full" />,
});

const FEW_PLAYERS = 50;

export function MapPanel({
  hotspots,
  selected,
  activeTotal,
  regionCounts,
  onSelect,
  inviteTo,
  messages,
  locale,
}: {
  hotspots: readonly PlayerHotspot[];
  selected: PlayerHotspot | null;
  activeTotal: number | null;
  regionCounts: ActivePlayers["regions"];
  onSelect: (spot: PlayerHotspot) => void;
  inviteTo: PlayerHotspot | null;
  messages: Messages;
  locale: Locale;
}) {
  const t = messages.community.map;

  const me = useMyProfile();
  const mine = me.data?.regionSlug ? regionCounts.find((r) => r.slug === me.data?.regionSlug) : undefined;
  const inviteRegion = inviteTo ? { slug: inviteTo.slug, name: inviteTo.city } : mine ? { slug: mine.slug, name: mine.name } : null;
  const nudge =
    mine && mine.active < FEW_PLAYERS && (!inviteTo || inviteTo.slug === mine.slug)
      ? messages.community.invite.nudge.replaceAll("{region}", mine.name)
      : undefined;
  const place = selected ? t.place.replace("{city}", selected.city).replace("{country}", selected.country) : t.everywhere;
  const count = selected ? selected.active : activeTotal;
  const placeId = selected?.id ?? "everywhere";

  const [firstPlace] = useState(placeId);
  const redeal = placeId !== firstPlace;

  return (
    <section className="w-full px-5 pb-[8.5625rem] lg:pl-[11.4%] lg:pr-[12.8%] lg:pb-[13.625rem]">
      <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <Reveal className="mt-[6.375rem] lg:col-start-1 lg:row-start-1 lg:mt-0 lg:pt-17 lg:pr-8">
          <div key={placeId}>
            <p className="text-menu-fg font-body text-body">{t.location}</p>
            <p
              data-readout-value
              className={cn(
                "font-display text-menu-fg mt-1.75 text-[3rem] leading-none font-semibold tracking-[-0.07em] uppercase lg:mt-3",
                redeal && "readout-in",
              )}
            >
              {place}
            </p>
            <p className="text-menu-fg font-body text-body-sm mt-[4.4375rem] lg:mt-[3.4375rem]">{t.activePlayers}</p>
            <p
              data-readout-value
              className={cn(
                "font-display text-menu-fg -mt-0.5 text-[2.1875rem] leading-none font-semibold tracking-[-0.055em] lg:mt-1.5",
                redeal && "readout-in [animation-delay:70ms]",
              )}
            >
              {count === null ? "—" : new Intl.NumberFormat("en-NG").format(count)}
            </p>
          </div>
        </Reveal>

        <Reveal delay={80} className="order-first -mx-5 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:w-[50.8vw] lg:max-w-[45.75rem]">
          <ActiveMap
            hotspots={hotspots}
            selected={selected}
            onSelect={onSelect}
            messages={messages}
            discClassName="w-[174.7vw] max-w-[45.75rem] lg:w-full"
          />
        </Reveal>

        <Reveal delay={40} className="lg:col-start-1 lg:row-start-2 lg:pr-8">
          <InviteFriends region={inviteRegion} body={nudge} messages={messages} locale={locale} className="mt-[4.875rem] lg:mt-16" />
        </Reveal>
      </div>
    </section>
  );
}

export function MapSearch({
  hotspots,
  onSelect,
  messages,
  className,
}: {
  hotspots: readonly PlayerHotspot[];
  onSelect: (spot: PlayerHotspot) => void;
  messages: Messages;
  className?: string;
}) {
  const t = messages.community.map;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);

  const q = query.trim().toLowerCase();
  const matches = q
    ? hotspots.filter((h) => h.city.toLowerCase().includes(q) || h.country.toLowerCase().includes(q)).slice(0, 6)
    : [];

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const choose = (spot: PlayerHotspot) => {
    onSelect(spot);
    setQuery(t.place.replace("{city}", spot.city).replace("{country}", spot.country));
    setOpen(false);
  };

  return (
    <div ref={root} className={cn("relative w-[calc(100%+0.625rem)] max-w-[22.875rem] shrink-0", className)}>
      <label htmlFor={`${listId}-input`} className="sr-only">
        {t.searchLabel}
      </label>
      <div className="border-disabled-fg focus-within:border-menu-fg flex h-12 items-center rounded-full border pr-5 pl-4 transition-colors duration-150">
        <input
          id={`${listId}-input`}
          type="search"
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[cursor] ? `${listId}-${matches[cursor].id}` : undefined}
          value={query}
          placeholder={t.searchPlaceholder}
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
            setCursor(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setCursor((c) => Math.min(matches.length - 1, c + 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setCursor((c) => Math.max(0, c - 1));
            } else if (event.key === "Enter" && open && matches[cursor]) {
              event.preventDefault();
              choose(matches[cursor]);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          className="text-menu-fg placeholder:text-menu-fg/55 font-body h-full min-w-0 flex-1 bg-transparent text-[0.875rem] outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        <PinGlyph />
      </div>

      {open && q ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={t.results}
          className="bg-menu-fg menu-in absolute top-full left-0 z-30 mt-2 w-full origin-top p-2 text-left shadow-lg"
        >
          {matches.length ? (
            matches.map((spot, i) => (
              <li
                key={spot.id}
                id={`${listId}-${spot.id}`}
                role="option"
                aria-selected={i === cursor}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(spot)}
                className={cn(
                  "text-ash font-body flex cursor-pointer items-baseline justify-between gap-4 px-3 py-2 text-[0.875rem] leading-none",
                  i === cursor && "bg-ash/8",
                )}
              >
                <span>{t.place.replace("{city}", spot.city).replace("{country}", spot.country)}</span>
                <span className="text-ash/60 text-[0.75rem]">{spot.active}</span>
              </li>
            ))
          ) : (
            <li className="text-ash/70 font-body px-3 py-2 text-[0.875rem] leading-none">{t.noResults}</li>
          )}
        </ul>
      ) : null}
    </div>
  );
}

function PinGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="text-menu-fg/80 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.3">
      <path d="M8 14.5s4.5-4.3 4.5-8A4.5 4.5 0 0 0 3.5 6.5c0 3.7 4.5 8 4.5 8Z" />
      <circle cx="8" cy="6.5" r="1.6" />
    </svg>
  );
}
