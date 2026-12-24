"use client";

import { cn } from "@/lib/utils/cn";

export function PanelTab({
  id,
  panelId,
  label,
  active,
  onSelect,
  disabled = false,
  indicator = true,
}: {
  id: string;
  panelId: string;
  label: string;
  active: boolean;
  onSelect: () => void;
  disabled?: boolean;
  indicator?: boolean;
}) {
  return (
    <button
      id={id}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={panelId}
      tabIndex={active ? 0 : -1}
      disabled={disabled}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        const list = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>("[role=tab]");
        if (!list?.length) return;
        const tabs = [...list];
        const step = event.key === "ArrowRight" ? 1 : -1;
        const next = tabs[(tabs.indexOf(event.currentTarget) + step + tabs.length) % tabs.length];
        next?.focus();
        next?.click();
      }}

      className="text-menu-fg font-body text-body focus-visible:outline-signal flex cursor-pointer flex-col focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default"
    >
      <span className="flex items-center gap-2 px-2.5 whitespace-nowrap">
        <span
          aria-hidden
          className={cn("ease-gate size-1.5 shrink-0 transition-colors duration-300", active ? "bg-signal" : "bg-disabled-fg")}
        />
        {label}
      </span>

      <span
        aria-hidden
        className={cn("border-signal relative mt-0.5 h-1.5 w-full border-x-2", (!active || !indicator) && "invisible")}
      >
        <span className="bg-signal absolute inset-x-0 top-0.5 h-px" />
      </span>
    </button>
  );
}
