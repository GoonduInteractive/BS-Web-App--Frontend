import { GATES, type GateId } from "@/lib/gates";

export const BED = "/audio/bgs.mp3";

export const LAYERS: Readonly<Record<GateId, string>> = {
  theGame: "/audio/gate-1.mp3",
  characters: "/audio/gate-2.mp3",
  community: "/audio/gate-3.mp3",
  competition: "/audio/gate-4.mp3",
};

export const VOLUME = 0.32;
export const FADE_MS = 700;

export function layerFor(pathname: string, shown: GateId | null): GateId | null {
  const [, ...rest] = pathname.split("/").filter(Boolean);
  const segment = rest[0];

  if (!segment) return shown;

  return GATES.find((g) => g.slug === segment)?.id ?? null;
}
