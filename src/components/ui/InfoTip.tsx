"use client";

import { Info } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * A field's label with an (i) beside it and a line that explains the field:
 * shown on hover, on a tap for touch screens, and on keyboard focus. The same
 * behaviour as `SeedsFlag`, icon only. `tone` follows the ground: light on the
 * dark forms, ink on the linen sheets. No frame draws it: a Lucide `Info` and
 * the site's small body type.
 *
 * IT DRAWS THE LABEL'S ROW ITSELF (the label comes in as `children`), and the
 * tip hangs from that row: under the label, lined up with the field's left
 * edge. Hung from the icon, it ran off a 380 screen (the icon sits halfway
 * across). Hung from a row the caller had to make `relative`, it fell to the
 * next positioned box whenever that class was missing - on the registration
 * sheet, under the whole sheet (2026-12-08). Owning the row, it can't.
 */
export function InfoTip({
  label,
  tip,
  tone = "light",
  className,
  children,
}: {
  /** The button's accessible name: the question the tip answers. */
  label: string;
  tip: string;
  tone?: "light" | "ink";
  /** For the row. */
  className?: string;
  /** The field's label. */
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
        // A mouse shows it on hover; a tap toggles it (a tap also fires the hover events,
        // which would open it and the click shut it again); the keyboard shows it on focus, in CSS.
        onClick={(e) => {
          // Inside a <label>, a click would also move focus to the field.
          e.preventDefault();
          setOpen((o) => !o);
        }}
        onBlur={() => setOpen(false)}
        onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        className={cn(
          // -my-1: the 20px target doesn't make the label's row taller.
          "peer focus-visible:outline-signal -my-1 grid size-5 cursor-help place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1",
          tone === "light" ? "text-menu-fg/70 hover:text-menu-fg" : "text-ash hover:text-ink",
        )}
      >
        <Info aria-hidden className="size-4" strokeWidth={1.75} />
      </button>
      <span
        id={tipId}
        role="tooltip"
        // NOT `cn()`: tailwind-merge reads `text-body-sm` as a colour and drops `text-menu-fg`.
        // On the dark forms an edge, or the ink tip melts into the card over the field below.
        className={`bg-ink text-menu-fg font-body text-body-sm ease-gate absolute top-full left-0 z-20 mt-2 w-64 max-w-[calc(100vw-3rem)] rounded-md px-3.5 py-3 text-left leading-snug font-normal tracking-normal normal-case shadow-lg transition-opacity duration-150 ${
          tone === "light" ? "ring-menu-fg/20 ring-1" : ""
        } ${open ? "opacity-100" : "pointer-events-none opacity-0 peer-focus-visible:opacity-100"}`}
      >
        {tip}
      </span>
    </div>
  );
}
