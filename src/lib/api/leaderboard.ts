import { z } from "zod";

import type { LeaderboardEntry, PodiumEntry } from "@/types/leaderboard";

import { apiGet } from "./client";
import { apiEntry, toEntry } from "./leaderboard-entry";

const TOP = 50;

const STEPS: Record<number, PodiumEntry["step"]> = { 1: "gold", 2: "silver", 3: "bronze" };

export async function getLeaderboard(): Promise<{
  podium: readonly PodiumEntry[];
  rows: readonly LeaderboardEntry[];
}> {

  const { items } = await apiGet(`/v1/leaderboards?page=1&limit=${TOP}`, z.object({ items: z.array(apiEntry) }));
  const entries = items.map(toEntry);
  return {
    podium: entries.flatMap((e) => (STEPS[e.rank] ? [{ ...e, step: STEPS[e.rank] }] : [])),
    rows: entries.filter((e) => !STEPS[e.rank]),
  };
}

