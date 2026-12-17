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
 *
 * READ FROM `/v1/regions/active`, NOT `/v1/regions` (2026-12-05). On
 * production `/v1/regions` answered with the DEVELOPMENT backend's regions and
 * ids (likely a cache shared between the two), so Create Account sent ids the
 * production database doesn't have and every sign-up got 404 "Provided region
 * does not exist". `/v1/regions/active` reads the right database: the same
 * regions the admin's Regions page lists, with the player counts the map uses.
 */
const apiRegion = z.object({ id: z.string(), name: z.string(), slug: z.string() });

const REGIONS_PATH = "/v1/regions/active";

/** The slug of the backend's "every region" region. */
export const GLOBAL_REGION = "global";

export async function getActiveRegions(): Promise<readonly ActiveRegion[]> {
  const regions = await apiGet(REGIONS_PATH, z.array(apiRegion));
  return regions.filter((r) => r.slug !== GLOBAL_REGION).map((r) => ({ slug: r.slug, name: r.name }));
}

/**
 * A region a player can choose: the API's id goes with the profile edit; the
 * slug matches it to the region a profile reports.
 */
export type PlayerRegion = { id: string; slug: string; name: string };

/**
 * The regions a player can be in, Global last (if the backend has one). A
 * region is the league a player competes in, not where they live (the team,
 * 2026-12-08), so it's chosen at a tournament's registration and on Edit
 * Profile, never at sign-up. Edit Profile offers them all; the registration
 * sheet leaves Global out. Read on the server for Edit Profile, in the browser
 * for the registration sheet.
 */
export async function getPlayerRegions(): Promise<readonly PlayerRegion[]> {
  const regions = await apiGet(REGIONS_PATH, z.array(apiRegion));
  const place = regions.filter((r) => r.slug !== GLOBAL_REGION);
  const global = regions.filter((r) => r.slug === GLOBAL_REGION);
  return [...place, ...global].map((r) => ({ id: r.id, slug: r.slug, name: r.name }));
}
