"use client";

import { useLayoutEffect, useRef } from "react";

export function TabSlider({ activeId }: { activeId: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const slider = ref.current;
    const list = slider?.parentElement;
    if (!slider || !list) return;

    const place = () => {
      const tab = document.getElementById(activeId);
      if (!tab || tab.parentElement !== list) return;
      // offsetTop is relative to the list, not the tab, so measure the slot with rects
      const slot = tab.lastElementChild as HTMLElement | null;
      const inTab = slot ? slot.getBoundingClientRect().top - tab.getBoundingClientRect().top : tab.offsetHeight - 6;
      const top = tab.offsetTop + inTab;
      slider.style.left = `${tab.offsetLeft}px`;
      slider.style.top = `${top}px`;
      slider.style.width = `${tab.offsetWidth}px`;
      slider.dataset.placed = "";
    };

    place();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeId]);

  return (
    <span
      ref={ref}
      aria-hidden
      className="border-signal ease-gate pointer-events-none absolute h-1.5 border-x-2 opacity-0 transition-[left,width,opacity] duration-400 data-placed:opacity-100 motion-reduce:transition-none"
    >
      <span className="bg-signal absolute inset-x-0 top-0.5 h-px" />
    </span>
  );
}
