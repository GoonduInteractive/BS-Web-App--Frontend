"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Tear } from "@/lib/animation/tear";
import { TransitionOverlay } from "./TransitionOverlay";
import { ALL_TEAR_SOURCES } from "./tear-variants";

type Phase = "idle" | "closing" | "covered" | "opening";

type PageTransition = {
  navigate: (href: string) => void;
  reveal: (commit: () => void) => void;
  claim: () => (() => void) | null;
  busy: () => boolean;
  wipeOpen: (commit: () => void) => Promise<void>;
};

const PageTransitionContext = createContext<PageTransition | null>(null);

export function usePageTransition() {
  const ctx = useContext(PageTransitionContext);
  if (!ctx) throw new Error("usePageTransition must be used inside TransitionProvider");
  return ctx;
}

const FAILSAFE_MS = 3000;

// minimum time at full cover before the reveal starts
const HOLD_MIN_MS = 220;

export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduced = useReducedMotion();

  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);

  const phase = useRef<Phase>("idle");
  const timeline = useRef<Tear | null>(null);
  const failsafe = useRef<ReturnType<typeof setTimeout> | null>(null);
  const coveredAt = useRef(0);
  const [active, setActive] = useState(false);
  const [isPending, startNavTransition] = useTransition();

  const panels = useCallback(
    () => ({ left: leftRef.current, right: rightRef.current, top: topRef.current, side: sideRef.current }),
    [],
  );

  const loadTear = () => import("@/lib/animation/tear");

  useEffect(() => {
    let cancelled = false;
    const warm = async () => {
      const tear = await loadTear();
      if (cancelled) return;
      tear.resetPanels(panels());
      await Promise.all(
        ALL_TEAR_SOURCES.map(async (src) => {
          const img = new Image();
          img.src = src;
          try {
            await img.decode();
          } catch {
            // decode can fail, the wipe still runs
          }
        }),
      );
    };
    const idle = window.requestIdleCallback?.(() => void warm()) ?? window.setTimeout(warm, 200);
    return () => {
      cancelled = true;
      window.cancelIdleCallback?.(idle as number);
    };
  }, [panels]);

  const openTear = useCallback(async () => {
    if (phase.current !== "covered") return;
    if (failsafe.current) clearTimeout(failsafe.current);
    phase.current = "opening";

    const held = performance.now() - coveredAt.current;
    if (held < HOLD_MIN_MS) {
      await new Promise((resolve) => setTimeout(resolve, HOLD_MIN_MS - held));
    }

    const done = () => {
      phase.current = "idle";
      setActive(false);
    };

    try {
      const tear = await loadTear();

      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(null)));
      });

      const tl = timeline.current;
      if (!tl) {
        tear.resetPanels(panels());
        done();
        return;
      }
      tl.open(() => {
        timeline.current = null;
        done();
      });
    } catch {
      done();
    }
  }, [panels]);

  useEffect(() => {
    if (phase.current !== "covered" || isPending) return;
    void openTear();
  }, [pathname, isPending, openTear]);

  const claimed = useRef(false);

  const busy = useCallback(() => phase.current !== "idle" || claimed.current, []);

  const claim = useCallback(() => {
    if (phase.current !== "idle" || claimed.current) return null;
    claimed.current = true;
    return () => {
      claimed.current = false;
    };
  }, []);

  const navigate = useCallback(
    (href: string) => {
      if (claimed.current) return;
      if (phase.current !== "idle") return;
      if (href === pathname) return;

      phase.current = "closing";
      setActive(true);

      void (async () => {
        try {
          const tear = await loadTear();
          const tl = tear.createTear(panels(), { reduced });
          timeline.current = tl;
          await new Promise((resolve) => {
            tl.close.eventCallback("onComplete", () => resolve(null));
            tl.close.timeScale(1).play();
          });
        } catch {
          phase.current = "idle";
          setActive(false);
          router.push(href);
          return;
        }

        phase.current = "covered";
        coveredAt.current = performance.now();
        failsafe.current = setTimeout(() => void openTear(), FAILSAFE_MS);
        startNavTransition(() => router.push(href));
      })();
    },
    [openTear, panels, pathname, reduced, router],
  );

  const reveal = useCallback(
    (commit: () => void) => {
      if (claimed.current) return;
      if (phase.current !== "idle") return;

      phase.current = "closing";
      setActive(true);

      void (async () => {
        try {
          const tear = await loadTear();
          const tl = tear.createTear(panels(), { reduced });
          timeline.current = tl;
          await new Promise((resolve) => {
            tl.close.eventCallback("onComplete", () => resolve(null));
            tl.close.timeScale(1).play();
          });
        } catch {
          phase.current = "idle";
          setActive(false);
          commit();
          return;
        }

        phase.current = "covered";
        coveredAt.current = performance.now();
        failsafe.current = setTimeout(() => void openTear(), FAILSAFE_MS);
        commit();
        void openTear();
      })();
    },
    [openTear, panels, reduced],
  );

  const wipeOpen = useCallback(
    async (commit: () => void) => {
      let committed = false;
      try {
        const tear = await loadTear();
        const tl = tear.createClassicTear(panels(), { reduced });
        tl.coverNow();
        setActive(true);
        committed = true;
        commit();
        // let the swapped content paint before the split
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await new Promise<void>((resolve) => tl.open(resolve));
      } catch {
        if (!committed) commit();
        await loadTear()
          .then((tear) => tear.resetPanels(panels()))
          .catch(() => {});
      } finally {
        setActive(false);
      }
    },
    [panels, reduced],
  );

  useEffect(() => {
    const onPopState = () => {
      if (phase.current !== "idle") return;
      void (async () => {
        const tear = await loadTear();
        const tl = tear.createTear(panels(), { reduced });
        tl.coverNow();
        timeline.current = tl;
        phase.current = "covered";
        coveredAt.current = performance.now();
        setActive(true);
        void openTear();
      })();
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [openTear, panels, reduced]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const anchor = (event.target as HTMLElement | null)?.closest?.("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href?.startsWith("/")) return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;

      event.preventDefault();
      event.stopPropagation();
      navigate(href);
    };

    // capture phase, so link clicks reach us before the router
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [navigate]);

  return (
    <PageTransitionContext.Provider value={{ navigate, reveal, claim, busy, wipeOpen }}>
      {children}
      <TransitionOverlay leftRef={leftRef} rightRef={rightRef} topRef={topRef} sideRef={sideRef} active={active} />
    </PageTransitionContext.Provider>
  );
}
