import { z } from "zod";

import type { ActiveRegion } from "@/types/region";

import { apiGet } from "./client";

const apiRegion = z.object({ id: z.string(), name: z.string(), slug: z.string() });

const REGIONS_PATH = "/v1/regions/active";

export const GLOBAL_REGION = "global";

export async function getActiveRegions(): Promise<readonly ActiveRegion[]> {
  const regions = await apiGet(REGIONS_PATH, z.array(apiRegion));
  return regions.filter((r) => r.slug !== GLOBAL_REGION).map((r) => ({ slug: r.slug, name: r.name }));
}

export type PlayerRegion = { id: string; slug: string; name: string };

export async function getPlayerRegions(): Promise<readonly PlayerRegion[]> {
  const regions = await apiGet(REGIONS_PATH, z.array(apiRegion));
  const place = regions.filter((r) => r.slug !== GLOBAL_REGION);
  const global = regions.filter((r) => r.slug === GLOBAL_REGION);
  return [...place, ...global].map((r) => ({ id: r.id, slug: r.slug, name: r.name }));
}
