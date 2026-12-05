import { z } from "zod";

import type { ActiveRegion } from "@/types/region";

import { apiGet } from "./client";

/**
 * The regions with a league running, from the game backend: the list admins
 * manage in the admin's Regions page, so the site and the admin name the same
 * places (human, 2026-10-15). It replaced the Competition frame's five
 * designed rows.
 *
 * GLOBAL IS LEFT OUT. The backend keeps it as a region so a tournament can be
 * open to everyone; it is not a place, and not a league.
 *
 * The backend's order is kept (it sorts by name). Read on the server: at build,
 * and again whenever the Competition page revalidates.
 */
const apiRegion = z.object({ id: z.string(), name: z.string(), slug: z.string() });

/** The slug of the backend's "every region" region. */
export const GLOBAL_REGION = "global";

export async function getActiveRegions(): Promise<readonly ActiveRegion[]> {
  const regions = await apiGet("/v1/regions", z.array(apiRegion));
  return regions.filter((r) => r.slug !== GLOBAL_REGION).map((r) => ({ slug: r.slug, name: r.name }));
}

/**
 * A region a player can choose: the API's id goes with the sign-up or the
 * profile edit; the slug matches it to the region a profile reports.
 */
export type SignUpRegion = { id: string; slug: string; name: string };

/**
 * The regions Create Account knows. It no longer asks (human, 2026-12-05): it
 * takes an invite's region from this list, else Global. The list is offered as
 * a picker only if it has no Global. Global stays last for that case.
 */
export async function getSignUpRegions(): Promise<readonly SignUpRegion[]> {
  const regions = await apiGet("/v1/regions", z.array(apiRegion));
  const place = regions.filter((r) => r.slug !== GLOBAL_REGION);
  const global = regions.filter((r) => r.slug === GLOBAL_REGION);
  return [...place, ...global].map((r) => ({ id: r.id, slug: r.slug, name: r.name }));
}
