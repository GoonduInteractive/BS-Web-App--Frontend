"use client";

import Image from "next/image";
import { useId, useLayoutEffect, useRef, useState } from "react";

import { getLenis } from "@/lib/animation/lenis";
import { cn } from "@/lib/utils/cn";
import type { ActiveRegion } from "@/types/region";

const SHOWN = 6;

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
  moreLabel: string;
  fewerLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const anchor = useRef<number | null>(null);
  const folds = regions.length > SHOWN + 1;

  const toggle = () => {
    if (open && buttonRef.current) anchor.current = buttonRef.current.getBoundingClientRect().top;
    setOpen((o) => !o);
  };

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
