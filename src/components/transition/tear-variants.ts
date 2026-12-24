export type TearVariant = {
  src: string;
  flipped: boolean;
};

const SOURCES: readonly string[] = [
  "/assets/ornaments/tear-horizontal-1.svg",
  "/assets/ornaments/tear-horizontal-2.svg",
];

export const ALL_TEAR_SOURCES = SOURCES;

export function pickVariant(): TearVariant {
  return {
    src: SOURCES[Math.floor(Math.random() * SOURCES.length)],
    flipped: Math.random() < 0.5,
  };
}
