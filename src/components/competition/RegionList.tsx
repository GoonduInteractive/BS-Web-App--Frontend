"use client";

import Image from "next/image";
import { useId, useLayoutEffect, useRef, useState } from "react";

import { getLenis } from "@/lib/animation/lenis";
import { cn } from "@/lib/utils/cn";
import type { ActiveRegion } from "@/types/region";

/**
 * ACTIVE REGIONS, folded (human, 2026-12-18: "the list is too long"). The
 * backend runs a league in every state and Abuja, 37 rows of 50px: 1850px of
 * list beside a left column a fifth of that. No frame draws a folded list; the
 * rows are the section's own and the control is the site's Load More, its
 * arrow and its Teko label, set in the rows' arrow column so it reads as the
 * list's last line. Six rows end level with VIEW ACTIVE PLAYER MAP at 1440.
 *
 * ONE LIST, EVERY NAME IN THE PAGE. The folded rows stay in the `ul`, `hidden`,
 * so a crawler reads all 37 and a screen reader hears one list. Opening, they
 * rise in with the map readout's `panel-in`, the first eight past the fold one
 * after another (RISE). Growing the rows' height instead was tried: mid-way
 * every name showed as a clipped sliver, stacked like blinds.
 *
 * FOLDING BACK KEEPS THE CONTROL WHERE IT WAS ON SCREEN. The 31 rows above it
 * go at once, so without help the page would jump to the next section and the
 * control would be gone from under the pointer. The scroll moves up by exactly
 * what the control moved (through Lenis where it runs), so it stays put with
 * the six rows above it.
 *
 * A list with at most one row past the fold is shown whole: a control the
 * height of a row, to show one row, is no saving.
 */

/** Rows shown before VIEW ALL. */
const SHOWN = 6;

/**
 * The rise, delay included, as whole classes so Tailwind finds them: the
 * first eight rows past the fold 30ms apart, every row after them with the
 * eighth. The delay is in the shorthand so nothing can reset it.
 */
const RISE = [
  "animate-[panel-in_450ms_var(--ease-gate)_both]",
  "animate-[panel-in_450ms_var(--ease-gate)_30ms_both]",
  "animate-[panel-in_450ms_var(--ease-gate)_60ms_both]",
  "animate-[panel-in_450ms_var(--ease-gate)_90ms_both]",
  "animate-[panel-in_450ms_var(--ease-gate)_120ms_both]",
  "animate-[panel-in_450ms_var(--ease-gate)_150ms_both]",
  "animate-[panel-in_450ms_var(--ease-gate)_180ms_both]",
  "animate-[panel-in_450ms_var(--ease-gate)_210ms_both]",
] as const;

export function RegionList({
  regions,
  moreLabel,
  fewerLabel,
}: {
  regions: readonly ActiveRegion[];
  /** "VIEW ALL {n} REGIONS". */
  moreLabel: string;
  fewerLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  /** Where the control was on screen when folding began. */
  const anchor = useRef<number | null>(null);
  const folds = regions.length > SHOWN + 1;

  const toggle = () => {
    if (open && buttonRef.current) anchor.current = buttonRef.current.getBoundingClientRect().top;
    setOpen((o) => !o);
  };

  // Before paint, so the jump and its correction are never seen.
  useLayoutEffect(() => {
    const was = anchor.current;
    anchor.current = null;
    if (was === null || !buttonRef.current) return;
    const moved = buttonRef.current.getBoundingClientRect().top - was;
    if (moved === 0) return;
    const target = window.scrollY + moved;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(target, { immediate: true });
    else window.scrollTo({ top: target });
  }, [open]);

  return (
    <>
      <ul id={listId} className="mt-4">
        {regions.map((region, i) => {
          const folded = folds && i >= SHOWN;
          return (
            <li
              key={region.slug}
              hidden={folded && !open}
              className={cn(
                "border-ash text-menu-fg font-body text-body flex h-12.5 items-center gap-3.5 border-b pt-2",
                folded && cn(RISE[Math.min(i - SHOWN, RISE.length - 1)], "motion-reduce:animate-none"),
              )}
            >
              <Image
                src="/assets/competition/arrow-pointer.svg"
                alt=""
                aria-hidden
                width={28}
                height={23}
                className="h-5.75 w-7 shrink-0 select-none"
              />
              {region.name}
            </li>
          );
        })}
      </ul>

      {folds ? (
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={toggle}
          className="group focus-visible:outline-signal mt-5 flex cursor-pointer items-center gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <span aria-hidden className="flex w-7 shrink-0 justify-center">
            <Image
              src="/assets/ornaments/arrow.svg"
              alt=""
              width={23}
              height={29}
              className={cn(
                "ease-gate h-5 w-auto select-none transition-transform duration-300",
                open ? "rotate-180 group-hover:-translate-y-0.5" : "group-hover:translate-y-0.5",
              )}
            />
          </span>
          <span className="text-menu-fg font-display text-body-sm pt-0.5 font-semibold tracking-widest uppercase">
            {open ? fewerLabel : moreLabel.replace("{n}", String(regions.length))}
          </span>
        </button>
      ) : null}
    </>
  );
}
