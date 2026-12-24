import { z } from "zod";

import type { JourneyEntry } from "@/types/leaderboard";

import { ApiError } from "./client";
import { apiEntry, toEntry } from "./leaderboard-entry";
import { authedRequest } from "./session";

const me = apiEntry.extend({ points_to_next_rank: z.number().nullish() });

export async function getMyStanding(): Promise<JourneyEntry | null> {
  try {
    const row = await authedRequest("GET", "/v1/leaderboards/me", me.nullable());
    return row ? { ...toEntry(row), pointsToNextRank: row.points_to_next_rank ?? null } : null;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}
