"use client";

import Image from "next/image";
import { useId, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export function TournamentAccordion({
  title,
  defaultOpen,
  expandLabel,
  collapseLabel,
  children,
}: {
  title: string;
  defaultOpen: boolean;
  expandLabel: string;
  collapseLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="group bg-umber focus-visible:outline-signal ease-gate flex h-[3.6875rem] w-full cursor-pointer items-center justify-between px-3 text-left transition-[filter] duration-300 hover:brightness-125 focus-visible:outline-2 focus-visible:-outline-offset-2 lg:h-19.5 lg:px-10"
        >
          <span className="font-display text-menu-fg text-[1.8125rem] leading-none font-semibold tracking-[-0.06em] uppercase lg:text-h2 lg:leading-[3.5rem]">
            {title}
          </span>
          <span className="sr-only">{open ? collapseLabel : expandLabel}</span>
          <Image
            src="/assets/ornaments/arrow.svg"
            alt=""
            aria-hidden
            width={23}
            height={29}
            className={cn(
              "ease-gate h-5 w-auto shrink-0 select-none transition-transform duration-300 lg:h-5.25",
              open ? "rotate-180 group-hover:-translate-y-0.5" : "group-hover:translate-y-0.5",
            )}
          />
        </button>
      </h2>
      <div
        id={panelId}
        inert={!open}
        className={cn(
          "ease-gate grid transition-[grid-template-rows] duration-400",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              "ease-gate px-4 pt-4.5 transition-[opacity,translate] duration-400 lg:px-9",
              open ? "translate-y-0 opacity-100 delay-75" : "-translate-y-2 opacity-0",
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
