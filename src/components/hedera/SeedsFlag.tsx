"use client";

import { Info } from "lucide-react";
import { useId, useState } from "react";

import { cn } from "@/lib/utils/cn";
import type { Messages } from "@/lib/utils/messages";

export function SeedsFlag({ messages, tone = "light", className }: { messages: Messages; tone?: "light" | "ink"; className?: string }) {
  const t = messages.hedera.seedsFlag;
  const [open, setOpen] = useState(false);
  const tipId = useId();

  return (
    <span className={cn("relative inline-flex", className)}>
      <button
        type="button"
        aria-describedby={tipId}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        className={cn(
          "peer font-body focus-visible:outline-signal inline-flex cursor-help items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.75rem] leading-none tracking-[0.02em] focus-visible:outline-2 focus-visible:outline-offset-2",
          tone === "light" ? "border-menu-fg/35 text-menu-fg/85" : "border-ink/40 text-ink",
        )}
      >
        <Info aria-hidden className="size-3.5" strokeWidth={1.75} />
        {t.label}
      </button>
      <span
        id={tipId}
        role="tooltip"
        // not cn(): tailwind-merge treats text-body-sm as a color and drops text-menu-fg
        className={`bg-ink text-menu-fg font-body text-body-sm ease-gate absolute top-full left-0 z-20 mt-2 w-64 rounded-md px-3.5 py-3 text-left leading-snug font-normal tracking-normal normal-case shadow-lg transition-opacity duration-150 ${
          open ? "opacity-100" : "pointer-events-none opacity-0 peer-focus-visible:opacity-100"
        }`}
      >
        {t.tip}
      </span>
    </span>
  );
}
