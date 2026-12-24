"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { CompetitionTabs, TOURNAMENTS_ANCHOR, type CompetitionView } from "@/components/competition/CompetitionTabs";
import { TornDivider } from "@/components/ui/TornDivider";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Messages } from "@/lib/utils/messages";

export function CompetitionPanels({
  messages,
  tournaments,
  leaderboard,
}: {
  messages: Messages;
  tournaments: ReactNode;
  leaderboard: ReactNode;
}) {
  const [view, setView] = useState<CompetitionView>("tournaments");
  const panels = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    const panel = panels.current?.querySelector<HTMLElement>(`#competition-panel-${view}`);
    if (!panel) return;
    let cancelled = false;
    void import("gsap").then(({ gsap }) => {
      if (cancelled) return;
      gsap.fromTo(
        panel,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.55, ease: "power3.out", clearProps: "opacity,transform", overwrite: "auto" },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [view, reduced]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (
        link instanceof HTMLAnchorElement &&
        link.hash === `#${TOURNAMENTS_ANCHOR}` &&
        link.pathname === window.location.pathname
      ) {
        setView("tournaments");
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      <TornDivider edge="top" seed={6104} className="text-roster-top relative z-20 -mt-14" />
      <CompetitionTabs messages={messages} active={view} onChange={setView} />

      <div ref={panels}>
        <div
          id="competition-panel-tournaments"
          role="tabpanel"
          aria-labelledby="competition-tab-tournaments"
          hidden={view !== "tournaments"}
        >
          {tournaments}
        </div>
        <div
          id="competition-panel-leaderboard"
          role="tabpanel"
          aria-labelledby="competition-tab-leaderboard"
          hidden={view !== "leaderboard"}
        >
          {leaderboard}
        </div>
      </div>
    </>
  );
}
