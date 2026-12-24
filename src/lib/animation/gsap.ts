import { gsap } from "gsap";

export { gsap };

export const DURATION = {
  tearClose: 0.8,
  tearFade: 0.15,
} as const;

export const OPEN_TIMESCALE = 1.15;

export const EASE = {
  tearClose: "power2.in",
  fade: "none",
} as const;

export const RIGHT_PANEL_LEAD = 0.05;
