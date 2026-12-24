import type { SeedsBalance } from "@/types/seeds";

export type StandingStat = {
  labelKey: "rank" | "points" | "winRate" | "champion";
  value: string;
  glyph: string;
};

export type TournamentStanding = {
  name: string;
  slug: string;
  hasPage: boolean;
  stats: readonly StandingStat[];
  toNextRank: number | null;
};

export type Profile = {
  name: string;
  handle: string;
  avatar: string;
  level: number | null;
  winRate: number | null;
  loss: number | null;
  rank?: number;
  location: string;
  gamePoints: number;
  seeds: SeedsBalance;
  playGamesId: string | null;
  gameAccount: { status: "linked" | "notFound" | "unchecked"; username: string | null };
  email: string;
  walletLinked?: boolean;
  standings: readonly TournamentStanding[];
};

export type SavedAddress = {
  firstName: string;
  lastName: string;
  phone: string;
  line1: string;
  city: string;
  zip: string;
  state: string;
  lgaId: string;
  method?: "homeDelivery" | "pickup";
};
