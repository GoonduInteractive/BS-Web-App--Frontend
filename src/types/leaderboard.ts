export type LeaderboardEntry = {
  rank: number;
  player: {
    name: string;
    handle: string;
    avatar: string;
  };
  region: string;
  points: number;
  champion: string | null;
  winRate: number | null;
  season: number | null;
};

export type PodiumEntry = LeaderboardEntry & {
  step: "gold" | "silver" | "bronze";
};

export type JourneyEntry = LeaderboardEntry & {
  pointsToNextRank: number | null;
};

export type LeaderboardFilter = {
  region: string | "all";
  season: number | "all";
};
