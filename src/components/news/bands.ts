import type { BandColour } from "@/types/news";

const BLUE_CHIP = "text-ink bg-[url('/assets/ornaments/onu-uzo-blue.svg')]";
const CREAM_CHIP = "text-ink bg-[url('/assets/ornaments/onu-uzo-chip.svg')]";

export const BAND_FIELD = "bg-abyss";

export const BAND: Record<BandColour, { seam: string; chip: string }> = {
  dusk: { seam: "text-dusk", chip: BLUE_CHIP },
  clot: { seam: "text-clot", chip: CREAM_CHIP },
  ember: { seam: "text-ember", chip: CREAM_CHIP },
  oxblood: { seam: "text-oxblood", chip: CREAM_CHIP },
  blood: { seam: "text-blood", chip: CREAM_CHIP },
  carmine: { seam: "text-carmine", chip: CREAM_CHIP },
  crimson: { seam: "text-crimson", chip: CREAM_CHIP },
  menu: { seam: "text-menu", chip: CREAM_CHIP },
  abyss: { seam: "text-abyss", chip: BLUE_CHIP },
  ash: { seam: "text-ash", chip: BLUE_CHIP },
};

export function seedFor(slug: string): number {
  let h = 7;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) % 100_003;
  return h + 1;
}
