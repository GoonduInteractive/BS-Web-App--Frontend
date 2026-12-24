import type { TournamentPrizeType } from "@/types/hedera";

export type TournamentStatus = "registrationOpen" | "active" | "open" | "comingSoon" | "completed";

export type Tournament = {
  id: string;
  slug: string;
  name: string;
  description?: string;
  status: TournamentStatus;
  region: string;
  regionSlug?: string;
  startsAt?: string;
  endsAt?: string;
  closesAt?: string;
  participants?: number;
  rewards?: string;
  format?: string;
  prizePool?: number;
  fee?: number;
  requiresExclusive?: boolean;
  slots?: { taken: number; total: number };
  prize?: { type: TournamentPrizeType; hbar: readonly number[] };
  detail?: TournamentDetail;
};

export type StageStatus = "inProgress" | "completed" | "upcoming";

export type Stage = { key: string; label: string; status: StageStatus; startsAt?: string; endsAt?: string };

export type MatchSide = { handle: string; points?: number };

export type Match = {
  id: string;
  sides: readonly [MatchSide | null, MatchSide | null];
  endsAt?: string;
  scheduledAt?: string;
  playedAt?: string;
};

export type BracketRound = { key: string; label: string; matches: readonly Match[] };

export type TournamentDetail = {
  stages: readonly Stage[];
  matchups?: readonly Match[];
  bracket?: readonly BracketRound[];
  qualifier?: {
    cutoff: number;
    entries: readonly { rank: number; handle: string; region?: string; points: number; through: boolean }[];
  };
  stats?: {
    registered: number;
    matchesPlayed: number | null;
    roundsRemaining: number | null;
    daysToFinal: number | null;
  };
};
