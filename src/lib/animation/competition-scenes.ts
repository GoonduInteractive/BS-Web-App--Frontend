import type { SceneBuilder } from "@/hooks/useGsapScene";

type Media = { motion: boolean; reduced: boolean; wide: boolean };

const CONDITIONS = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
  wide: "(min-width: 64rem)",
};

const STEPPER_CONDITIONS = { ...CONDITIONS, wide: "(min-width: 80rem)" };

const REST = { clearProps: "opacity,transform,transformOrigin" };

const heroFigure: SceneBuilder = (gsap, _q, root) => {
  gsap.matchMedia().add(CONDITIONS, (ctx) => {
    if ((ctx.conditions as Media).reduced) {
      gsap.set(root, REST);
      return;
    }
    gsap.from(root, { opacity: 0, x: 40, scale: 1.05, duration: 1.3, ease: "power2.out", ...REST });
  });
};

const facts: SceneBuilder = (gsap, q, root) => {
  const items = q("[data-fact]");
  gsap.matchMedia().add(CONDITIONS, (ctx) => {
    if ((ctx.conditions as Media).reduced) {
      gsap.set(items, REST);
      return;
    }
    gsap.from(items, {
      y: 18,
      opacity: 0,
      duration: 0.7,
      stagger: 0.08,
      ease: "power3.out",
      scrollTrigger: { trigger: root, start: "top 88%", once: true },
      ...REST,
    });
  });
};

const stepper: SceneBuilder = (gsap, q, root) => {
  const stages = q("[data-stage]");
  const links = q("[data-link]");
  gsap.matchMedia().add(STEPPER_CONDITIONS, (ctx) => {
    const { reduced, wide } = ctx.conditions as Media;
    if (reduced) {
      gsap.set([stages, links], REST);
      return;
    }
    const tl = gsap.timeline({
      defaults: { ease: "power3.out", ...REST },
      scrollTrigger: { trigger: root, start: "top 80%", once: true },
    });
    tl.from(stages, { y: 22, opacity: 0, duration: 0.65, stagger: 0.14 }).from(
      links,
      wide
        ? { scaleX: 0, transformOrigin: "left center", duration: 0.45, stagger: 0.14 }
        : { scaleY: 0, transformOrigin: "center top", duration: 0.45, stagger: 0.14 },
      0.3,
    );
  });
};

const matchups: SceneBuilder = (gsap, q, root) => {
  const cards = q("[data-match]");
  gsap.matchMedia().add(CONDITIONS, (ctx) => {
    if ((ctx.conditions as Media).reduced) {
      gsap.set(cards, REST);
      return;
    }
    gsap.from(cards, {
      y: 30,
      opacity: 0,
      duration: 0.75,
      stagger: 0.1,
      ease: "power3.out",
      scrollTrigger: { trigger: root, start: "top 80%", once: true },
      ...REST,
    });
  });
};

const stats: SceneBuilder = (gsap, q, root) => {
  const cards = q("[data-stat]");
  const counts = q("[data-count]") as HTMLElement[];
  gsap.matchMedia().add(CONDITIONS, (ctx) => {
    if ((ctx.conditions as Media).reduced) {
      gsap.set(cards, REST);
      return;
    }
    const tl = gsap.timeline({
      defaults: { ease: "power3.out" },
      scrollTrigger: { trigger: root, start: "top 82%", once: true },
    });
    tl.from(cards, { y: 26, opacity: 0, duration: 0.7, stagger: 0.1, ...REST });
    counts.forEach((el, i) => {
      const target = Number(el.dataset.count);
      if (!Number.isFinite(target)) return;
      const proxy = { value: 0 };
      const format = new Intl.NumberFormat("en-NG");
      tl.to(
        proxy,
        {
          value: target,
          duration: 1.2,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = format.format(Math.round(proxy.value));
          },
        },
        0.15 + i * 0.1,
      );
    });
  });
};

const bracket: SceneBuilder = (gsap, q, root) => {
  gsap.matchMedia().add(CONDITIONS, (ctx) => {
    const { reduced } = ctx.conditions as Media;
    const everything = q("[data-bracket-card], [data-stub], [data-bus]");
    if (reduced) {
      gsap.set(everything, REST);
      return;
    }
    const tl = gsap.timeline({
      defaults: { ease: "power3.out", ...REST },
      scrollTrigger: { trigger: root, start: "top 75%", once: true },
    });

    const rounds = q("[data-round]").length;
    for (let r = 0; r < rounds; r += 1) {
      const cards = q(`[data-round="${r}"] [data-bracket-card]`);
      tl.from(cards, { y: 24, opacity: 0, duration: 0.6, stagger: 0.06 }, r ? "-=0.25" : 0);
      if (r === rounds - 1) break;
      const gutter = `[data-gutter="${r}"]`;
      tl.from(q(`${gutter} [data-stub="out"]`), { scaleX: 0, transformOrigin: "left center", duration: 0.35, stagger: 0.04 }, "-=0.3")
        .from(q(`${gutter} [data-bus]`), { scaleY: 0, transformOrigin: "center top", duration: 0.35, stagger: 0.04 }, "-=0.2")
        .from(q(`${gutter} [data-stub="in"]`), { scaleX: 0, transformOrigin: "left center", duration: 0.3, stagger: 0.04 }, "-=0.2");
    }
  });
};

const podium: SceneBuilder = (gsap, q, root) => {
  gsap.matchMedia().add(CONDITIONS, (ctx) => {
    const { reduced, wide } = ctx.conditions as Media;
    const everything = q("[data-podium-block], [data-podium-portrait], [data-podium-name], [data-podium-chip], [data-podium-card]");
    if (reduced) {
      gsap.set(everything, REST);
      return;
    }
    const tl = gsap.timeline({
      defaults: { ease: "power3.out", ...REST },
      scrollTrigger: { trigger: root, start: "top 80%", once: true },
    });
    if (!wide) {
      tl.from(q("[data-podium-card]"), { y: 28, opacity: 0, duration: 0.7, stagger: 0.12 });
      return;
    }
    tl.from(q("[data-podium-block]"), {
      scaleY: 0,
      transformOrigin: "center bottom",
      duration: 0.8,
      stagger: { each: 0.14, from: "edges" },
    })
      .from(q("[data-podium-portrait]"), { y: -28, opacity: 0, duration: 0.7, stagger: { each: 0.14, from: "edges" } }, 0.25)
      .from(q("[data-podium-name]"), { y: 12, opacity: 0, duration: 0.6, stagger: { each: 0.14, from: "edges" } }, 0.4)
      .from(q("[data-podium-chip]"), { scale: 0.6, opacity: 0, duration: 0.5, ease: "back.out(2)", stagger: { each: 0.14, from: "edges" } }, 0.55);
  });
};

const board: SceneBuilder = (gsap, q, root) => {
  const rows = q("[data-row]");
  gsap.matchMedia().add(CONDITIONS, (ctx) => {
    if ((ctx.conditions as Media).reduced) {
      gsap.set(rows, REST);
      return;
    }
    gsap.from(rows, {
      y: 14,
      opacity: 0,
      duration: 0.55,
      stagger: 0.06,
      ease: "power2.out",
      scrollTrigger: { trigger: root, start: "top 85%", once: true },
      ...REST,
    });
  });
};

export const COMPETITION_SCENES = {
  heroFigure,
  facts,
  stepper,
  matchups,
  stats,
  bracket,
  podium,
  board,
} satisfies Record<string, SceneBuilder>;

export type CompetitionScene = keyof typeof COMPETITION_SCENES;
