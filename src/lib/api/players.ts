import { z } from "zod";

import type { ActivePlayers, PlayerHotspot } from "@/types/players";

import { apiGet } from "./client";

const apiRegion = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  map_lat: z.coerce.number().nullish(),
  map_lng: z.coerce.number().nullish(),
  active_players: z.coerce.number().default(0),
});

const COUNTRY = "Nigeria";

export async function getActivePlayers(): Promise<ActivePlayers> {
  let regions: z.output<typeof apiRegion>[];
  try {
    regions = await apiGet("/v1/regions/active", z.array(apiRegion));
  } catch {
    return { hotspots: [], active: null, regions: [] };
  }

  const hotspots: PlayerHotspot[] = regions
    .filter((r) => r.slug !== "global" && r.map_lat != null && r.map_lng != null)
    .map((r) => ({ id: r.id, slug: r.slug, city: r.name, country: COUNTRY, lat: r.map_lat!, lon: r.map_lng!, active: r.active_players }))
    .sort((a, b) => b.active - a.active || a.city.localeCompare(b.city));

  return {
    hotspots,
    active: regions.reduce((sum, r) => sum + r.active_players, 0),
    regions: regions.filter((r) => r.slug !== "global").map((r) => ({ slug: r.slug, name: r.name, active: r.active_players })),
  };
}
