"use client";

import { Info } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export function InfoTip({
  label,
  tip,
  tone = "light",
  className,
  children,
}: {
  label: string;
  tip: string;
  tone?: "light" | "ink";
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const tipId = useId();

  return (
    <div className={cn("relative flex items-center gap-1.5", className)}>
      {children}
      <button
        type="button"
        aria-label={label}
        aria-describedby={tipId}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          setOpen((o) => !o);
        }}
        onBlur={() => setOpen(false)}
        onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        className={cn(
          "peer focus-visible:outline-signal -my-1 grid size-5 cursor-help place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1",
          tone === "light" ? "text-menu-fg/70 hover:text-menu-fg" : "text-ash hover:text-ink",
        )}
      >
        <Info aria-hidden className="size-4" strokeWidth={1.75} />
      </button>
      <span
        id={tipId}
        role="tooltip"
        // not cn(): tailwind-merge treats text-body-sm as a color and drops text-menu-fg
        className={`bg-ink text-menu-fg font-body text-body-sm ease-gate absolute top-full left-0 z-20 mt-2 w-64 max-w-[calc(100vw-3rem)] rounded-md px-3.5 py-3 text-left leading-snug font-normal tracking-normal normal-case shadow-lg transition-opacity duration-150 ${
          tone === "light" ? "ring-menu-fg/20 ring-1" : ""
        } ${open ? "opacity-100" : "pointer-events-none opacity-0 peer-focus-visible:opacity-100"}`}
      >
        {tip}
      </span>
    </div>
  );
}
