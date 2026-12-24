"use client";

import { useEffect, type RefObject } from "react";

export type SceneBuilder = (
  gsap: typeof import("gsap").gsap,
  q: (selector: string) => Element[],
  section: HTMLElement,
) => void;

export function useGsapScene(
  root: RefObject<HTMLElement | null>,
  scene: SceneBuilder,
) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;

    let cancelled = false;
    let ctx: { revert: () => void } | undefined;
    let refresh: (() => void) | undefined;
    let building = false;

    const build = async () => {
      // The direct call and the observer both fire before the import resolves. Two contexts means two
      // from() tweens on the same nodes and the section ends up stuck at opacity 0.
      if (building || ctx) return;
      building = true;

      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) {
        building = false;
        return;
      }
      gsap.registerPlugin(ScrollTrigger);
      refresh = () => ScrollTrigger.refresh();

      ctx = gsap.context(() => {
        scene(gsap, gsap.utils.selector(el), el);
      }, el);
      building = false;
    };

    const laidOut = () => el.getBoundingClientRect().height > 0;

    if (laidOut() || typeof ResizeObserver === "undefined") void build();

    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(() => {
            if (!laidOut()) return;
            if (ctx) refresh?.();
            else void build();
          });
    observer?.observe(el);

    return () => {
      cancelled = true;
      observer?.disconnect();
      ctx?.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);
}
