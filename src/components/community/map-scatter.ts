import type { PlayerHotspot } from "@/types/players";

export type ScatterPin = { id: string; lon: number; lat: number };

const SPREAD = 0.06;
const MAX_PINS = 300;

function random(seed: string): () => number {
  let a = 0;
  for (const ch of seed) a = (a * 31 + ch.charCodeAt(0)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalPair(next: () => number): [number, number] {
  const u = Math.max(next(), 1e-9);
  const v = next();
  const r = Math.sqrt(-2 * Math.log(u));
  return [r * Math.cos(2 * Math.PI * v), r * Math.sin(2 * Math.PI * v)];
}

export function scatterPins(spot: PlayerHotspot): readonly ScatterPin[] {
  const next = random(spot.id);
  const lonSpread = SPREAD / Math.cos((spot.lat * Math.PI) / 180);
  return Array.from({ length: Math.min(spot.active, MAX_PINS) }, (_, i) => {
    const [dx, dy] = normalPair(next);
    return { id: `${spot.id}-${i + 1}`, lon: spot.lon + dx * lonSpread, lat: spot.lat + dy * SPREAD };
  });
}
