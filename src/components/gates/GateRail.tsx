"use client";

import { usePathname } from "next/navigation";

import { homeHref, useGateEntry } from "@/components/gates/GateEntry";
import { cn } from "@/lib/utils/cn";
import { GATES, type GateId } from "@/lib/gates";

export function GateRail({
  railLabel,
  labels,
}: {
  railLabel: string;
  labels: Record<GateId, string>;
}) {
  const pathname = usePathname();
  const { shown, showGate } = useGateEntry();

  if (pathname !== homeHref(pathname) || !shown) return null;

  return (
    <nav aria-label={railLabel} className="fixed right-[3.875rem] bottom-[7.8125rem] z-30 hidden lg:block">
      <ul className="flex flex-col items-end">
        {GATES.map((gate) => {
          const isActive = gate.id === shown;
          return (
            <li key={gate.id} className="flex h-[2.9375rem] items-center">
              <button
                type="button"
                onClick={() => !isActive && showGate(gate.id)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "font-body focus-visible:outline-signal group flex cursor-pointer items-center gap-3 px-4 leading-none whitespace-nowrap transition-colors duration-150 ease-gate focus-visible:outline-2 focus-visible:outline-offset-2",
                  isActive
                    ? "bg-ink/60 text-mist h-[1.9375rem] rounded-full text-[0.875rem] backdrop-blur-xs"
                    : "text-menu-fg/55 hover:text-menu-fg/85 text-[0.75rem]",
                )}
              >
                <span>{labels[gate.id]}</span>
                <span aria-hidden className="grid size-3 shrink-0 place-items-center">
                  {isActive ? (
                    <span className="border-signal grid size-3 place-items-center rounded-full border">
                      <span className="bg-signal size-2 rounded-full" />
                    </span>
                  ) : (
                    <span className="border-menu-fg/55 group-hover:border-menu-fg/85 size-2.5 rounded-full border transition-colors duration-150 ease-gate" />
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
