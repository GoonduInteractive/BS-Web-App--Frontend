"use client";

import Image from "next/image";
import { Children, useRef, type ReactNode } from "react";

import { useEdgeCursor } from "@/hooks/useEdgeCursor";

import { cn } from "@/lib/utils/cn";

export function Carousel({
  children,
  label,
  className,
  trackClassName,
  itemClassName,
  cursorClassName,
}: {
  children: ReactNode;
  label: string;
  className?: string;
  trackClassName?: string;
  itemClassName?: string;
  cursorClassName?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const cursor = useRef<HTMLDivElement>(null);

  useCarouselCursor({ frame, track, cursor });

  return (
    <div
      ref={frame}
      className={cn(
        "relative",
        "data-[zone=prev]:cursor-none data-[zone=next]:cursor-none",
        className,
      )}
    >
      <ul
        ref={track}
        tabIndex={0}
        role="group"
        aria-label={label}
        className={cn(
          "flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain",
          "motion-safe:scroll-smooth",
          "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "focus-visible:outline-signal focus-visible:outline-2 focus-visible:outline-offset-4",
          trackClassName,
        )}
      >
        {Children.map(children, (child, i) => (
          <li key={i} className={cn("shrink-0 snap-start", itemClassName)}>
            {child}
          </li>
        ))}
      </ul>

      <div
        ref={cursor}
        aria-hidden
        data-carousel-cursor
        className={cn(
          "group pointer-events-none invisible absolute top-0 left-0 z-30 grid h-14 w-14 place-items-center rounded-full opacity-0",
          "bg-graphite",
          cursorClassName,
        )}
      >
        <Image
          src="/assets/ornaments/arrow.svg"
          alt=""
          aria-hidden
          width={23}
          height={29}
          className="h-5 w-4 select-none group-data-[dir=prev]:rotate-90 group-data-[dir=next]:-rotate-90"
        />
      </div>
    </div>
  );
}

const EDGE_FRACTION = 0.22;
const EDGE_MAX = 180;

function pageDistance(trackEl: HTMLUListElement) {
  const first = trackEl.firstElementChild;
  if (!first) return trackEl.clientWidth;
  const gap = parseFloat(getComputedStyle(trackEl).columnGap) || 0;
  return first.getBoundingClientRect().width + gap;
}

function useCarouselCursor({
  frame,
  track,
  cursor,
}: {
  frame: React.RefObject<HTMLDivElement | null>;
  track: React.RefObject<HTMLUListElement | null>;
  cursor: React.RefObject<HTMLDivElement | null>;
}) {
  useEdgeCursor({
    frame,
    cursor,
    rescan: track,
    zoneAt: (clientX, _target, rect) => {
      const trackEl = track.current;
      if (!trackEl) return null;
      const maxScroll = trackEl.scrollWidth - trackEl.clientWidth;
      if (maxScroll < 2) return null;
      const edge = Math.min(rect.width * EDGE_FRACTION, EDGE_MAX);
      if (clientX < rect.left + edge && trackEl.scrollLeft > 1) return "prev";
      if (clientX > rect.right - edge && trackEl.scrollLeft < maxScroll - 1) return "next";
      return null;
    },
    onPick: (zone, reduced) => {
      const trackEl = track.current;
      if (!trackEl) return;
      const distance = pageDistance(trackEl);
      trackEl.scrollBy({ left: zone === "prev" ? -distance : distance, behavior: reduced ? "auto" : "smooth" });
    },
  });
}
