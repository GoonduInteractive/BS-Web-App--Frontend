import type { LeaderboardEntry, LeaderboardFilter } from "@/types/leaderboard";

export function filterEntries<T extends LeaderboardEntry>(
  entries: readonly T[],
  filter: LeaderboardFilter,
): readonly T[] {
  return entries.filter(
    (entry) =>
      (filter.region === "all" || entry.region === filter.region) &&
      (filter.season === "all" || entry.season === filter.season),
  );
}
