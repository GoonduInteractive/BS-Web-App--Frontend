"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { usePageTransition } from "@/components/transition/TransitionProvider";
import type { GateId } from "@/lib/gates";

// The home route is the portal and shows one gate at a time; the gate pages have their own URLs.
const GateEntryContext = createContext<{
  shown: GateId | null;
  showGate: (id: GateId) => void;
  seedGate: (id: GateId) => void;
  stepGate: (id: GateId, dir: 1 | -1) => void;
  step: GateStep | null;
  endStep: () => void;
} | null>(null);

export type GateStep = { from: GateId; to: GateId; dir: 1 | -1 };

export function useGateEntry() {
  const ctx = useContext(GateEntryContext);
  if (!ctx) throw new Error("useGateEntry must be used inside GateEntryProvider");
  return ctx;
}

export function homeHref(pathname: string): string {
  return `/${pathname.split("/").filter(Boolean)[0] ?? "en"}`;
}

export function GateEntryProvider({ children }: { children: ReactNode }) {
  const { reveal, navigate, claim } = usePageTransition();
  const pathname = usePathname();
  const [shown, setShown] = useState<GateId | null>(null);
  const [step, setStep] = useState<GateStep | null>(null);
  const releaseStep = useRef<(() => void) | null>(null);

  const home = homeHref(pathname);
  const atHome = pathname === home;

  const showGate = useCallback(
    (id: GateId) => {
      if (atHome) {
        reveal(() => {
          setShown(id);
          window.scrollTo({ top: 0, behavior: "instant" });
        });
        return;
      }
      setShown(id);
      navigate(home);
    },
    [atHome, home, navigate, reveal],
  );

  const seedGate = useCallback((id: GateId) => setShown(id), []);

  const endStep = useCallback(() => {
    setStep(null);
    releaseStep.current?.();
    releaseStep.current = null;
  }, []);

  const stepGate = useCallback(
    (id: GateId, dir: 1 | -1) => {
      if (!atHome || !shown) {
        showGate(id);
        return;
      }
      if (id === shown) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setShown(id);
        window.scrollTo({ top: 0, behavior: "instant" });
        return;
      }
      const release = claim();
      if (!release) return;
      releaseStep.current = release;
      window.scrollTo({ top: 0, behavior: "instant" });
      setStep({ from: shown, to: id, dir });
      setShown(id);
    },
    [atHome, shown, showGate, claim],
  );

  useEffect(() => {
    if (!atHome && releaseStep.current) endStep();
  }, [atHome, endStep]);

  const value = useMemo(
    () => ({ shown, showGate, seedGate, stepGate, step, endStep }),
    [shown, showGate, seedGate, stepGate, step, endStep],
  );

  return <GateEntryContext.Provider value={value}>{children}</GateEntryContext.Provider>;
}
