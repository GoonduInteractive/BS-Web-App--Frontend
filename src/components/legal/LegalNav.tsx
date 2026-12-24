"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils/cn";
import { getLenis } from "@/lib/animation/lenis";
import type { LegalSection } from "@/types/legal";

const HEADER = 120;

export function LegalNav({ sections }: { sections: readonly LegalSection[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const compute = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        setActive(sections[sections.length - 1]?.id ?? "");
        return;
      }

      let current = sections[0]?.id ?? "";
      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= HEADER + 8) current = section.id;
      }
      setActive(current);
    };

    const observer = new IntersectionObserver(compute, {
      rootMargin: `-${HEADER}px 0px 0px 0px`,
      threshold: [0, 1],
    });
    for (const section of sections) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }
    compute();
    window.addEventListener("scroll", compute, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", compute);
    };
  }, [sections]);

  const go = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    const lenis = getLenis();
    if (!el || !lenis) return;
    event.preventDefault();
    lenis.scrollTo(el.getBoundingClientRect().top + window.scrollY - HEADER);
    setActive(id);
  };

  return (
    <nav aria-label={sections[0]?.navLabel ? "Sections" : undefined} className="hidden lg:block">
      <ul className="sticky top-32 flex flex-col gap-2">
        {sections.map((section) => {
          const isActive = section.id === active;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                onClick={(event) => go(event, section.id)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "font-body text-body-sm ease-gate focus-visible:outline-signal flex h-10.5 items-center px-3 leading-none transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2",
                  isActive ? "bg-ember text-menu-fg" : "text-menu-fg/85 hover:text-menu-fg",
                )}
              >
                {section.navLabel}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
