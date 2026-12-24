import type { SceneBuilder } from "@/hooks/useGsapScene";

const CONDITIONS = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
};

const REST = { clearProps: "opacity,transform,transformOrigin" };

const wallDeal: SceneBuilder = (gsap, q, root) => {
  const wrappers = q("[data-note]") as HTMLElement[];
  if (!wrappers.length) return;

  gsap.matchMedia().add(CONDITIONS, (ctx) => {
    if ((ctx.conditions as { reduced: boolean }).reduced) {
      gsap.set(wrappers, REST);
      return;
    }
    const box = root.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const pad = 120;
    const seen = wrappers
      .map((el) => {
        const r = el.getBoundingClientRect();
        const inside = r.right > box.left - pad && r.left < box.right + pad && r.bottom > box.top - pad && r.top < box.bottom + pad;
        const d = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
        return { el, inside, d };
      })
      .filter((n) => n.inside)
      .sort((a, b) => a.d - b.d)
      .map((n) => n.el);
    if (!seen.length) return;

    gsap.from(seen, {
      opacity: 0,
      scale: 0.92,
      rotation: () => gsap.utils.random(-2.5, 2.5),
      transformOrigin: "50% 50%",
      duration: 0.55,
      ease: "back.out(1.4)",
      stagger: 0.045,
      ...REST,
    });
  });
};

export const COMMUNITY_SCENES = { wallDeal } as const;
export type CommunityScene = keyof typeof COMMUNITY_SCENES;
