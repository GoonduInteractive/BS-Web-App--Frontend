import { z } from "zod";

import type { Profile, StandingStat, TournamentStanding } from "@/types/profile";

import { apiSeeds } from "./seeds";
import { authedRequest } from "./session";

const DEFAULT_AVATAR = "/assets/comics/soma-gate-character.png";

const ranking = z.object({
  rank: z.number().nullish(),
  tournament: z.object({ id: z.string(), title: z.string(), slug: z.string(), status: z.string() }),
  points: z.coerce.number(),
  win_rate: z.number().nullish(),
  champion: z.boolean().optional(),
});

const apiProfile = z.object({
  id: z.string(),
  email: z.string(),
  first_name: z.string().nullish(),
  last_name: z.string().nullish(),
  username: z.string().nullish(),
  referral_code: z.string().nullish(),
  game_player_id: z.string().nullish(),
  game_account_status: z.enum(["linked", "not_found", "never_checked"]).nullish(),
  game_username: z.string().nullish(),
  has_linked_wallet: z.boolean().nullish(),
  avatar_url: z.string().nullish(),
  level: z.number().nullish(),
  region: z.object({ name: z.string(), slug: z.string() }).nullish(),
  game_points: z.coerce.number().default(0),
  seeds: apiSeeds.nullish(),
  stats: z
    .object({ rank: z.number().nullish(), win_rate: z.number().nullish(), loss_rate: z.number().nullish() })
    .default({}),
  tournament_rankings: z.array(ranking).default([]),
});

export type PlayerProfile = Profile & {
  firstName: string;
  lastName: string;
  username: string;
  referralCode: string;
  regionSlug: string | null;
};

const count = (n: number) => new Intl.NumberFormat("en-NG").format(n);

const WITH_PAGE = ["active", "registration_open", "coming_soon"];

function standings(rankings: readonly z.output<typeof ranking>[]): TournamentStanding[] {
  const kept = rankings.filter((r) => r.tournament.status !== "cancelled");
  const running = (r: z.output<typeof ranking>) => WITH_PAGE.includes(r.tournament.status);
  return [...kept.filter(running), ...kept.filter((r) => !running(r))].map((r) => ({
    name: r.tournament.title,
    slug: r.tournament.slug,
    hasPage: running(r),
    stats: standingStats(r),
    toNextRank: null,
  }));
}

function standingStats(r: z.output<typeof ranking>): StandingStat[] {
  return [
    { labelKey: "rank", value: r.rank != null ? `#${r.rank}` : "—", glyph: "/assets/player-profile/nsibidi-rank.svg" },
    { labelKey: "points", value: count(r.points), glyph: "/assets/player-profile/nsibidi-points.svg" },
    { labelKey: "winRate", value: r.win_rate != null ? `${Math.round(r.win_rate)}%` : "—", glyph: "/assets/player-profile/nsibidi-win.svg" },
    { labelKey: "champion", value: "—", glyph: "/assets/player-profile/nsibidi-champion.svg" },
  ];
}

export async function getMyProfile(): Promise<PlayerProfile> {
  const p = await authedRequest("GET", "/v1/player/profile", apiProfile);
  const first = p.first_name ?? "";
  const last = p.last_name ?? "";

  return {
    name: `${first} ${last}`.trim() || p.username || p.email,
    handle: `@${p.username || p.game_player_id || p.email.split("@")[0]}`,
    avatar: p.avatar_url || DEFAULT_AVATAR,
    level: p.level ?? null,
    winRate: p.stats.win_rate ?? null,
    loss: p.stats.loss_rate ?? null,
    ...(p.stats.rank != null && { rank: p.stats.rank }),
    location: !p.region ? "" : p.region.slug === "global" ? p.region.name : `${p.region.name}, Nigeria`,
    gamePoints: p.game_points,
    seeds: p.seeds ?? { calabash: 0, legacy: 0, pending: 0 },
    playGamesId: p.game_player_id ?? null,
    gameAccount: {
      status: p.game_player_id || p.game_account_status === "linked" ? "linked" : p.game_account_status === "not_found" ? "notFound" : "unchecked",
      username: p.game_username || null,
    },
    email: p.email,
    ...(typeof p.has_linked_wallet === "boolean" && { walletLinked: p.has_linked_wallet }),
    standings: standings(p.tournament_rankings),
    firstName: first,
    lastName: last,
    username: p.username ?? "",
    referralCode: p.referral_code || p.username || "",
    regionSlug: p.region?.slug ?? null,
  };
}

export type ProfileChanges = { firstName: string; lastName: string; username: string; regionId: string };

export async function updateMyProfile(changes: ProfileChanges): Promise<void> {
  const firstName = changes.firstName.trim();
  const lastName = changes.lastName.trim();
  const username = changes.username.trim().replace(/^@/, "");
  await authedRequest("PUT", "/v1/player/profile", z.unknown(), {
    ...(firstName && { first_name: firstName }),
    ...(lastName && { last_name: lastName }),
    ...(username && { username }),
    ...(changes.regionId && { region_id: changes.regionId }),
  });
}

export async function setMyRegion(regionId: string): Promise<void> {
  await authedRequest("PUT", "/v1/player/profile", z.unknown(), { region_id: regionId });
}

const uploaded = z.object({ url: z.string() });

export async function uploadMyAvatar(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const { url } = await authedRequest("POST", "/v1/files/upload", uploaded, body);
  await authedRequest("POST", "/v1/player/avatar", z.unknown(), { avatar_url: url });
  return url;
}

export async function sendHeartbeat(): Promise<void> {
  await authedRequest("POST", "/v1/player/heartbeat", z.unknown());
}

export async function getPlayConnectUrl(): Promise<string> {
  return (await authedRequest("GET", "/v1/player/play/connect-url", z.object({ url: z.string().url() }))).url;
}

export async function linkPlayAccount(authCode: string): Promise<{ playGamesId: string; name: string }> {
  const linked = await authedRequest(
    "POST",
    "/v1/player/play/link",
    z.object({ game_player_id: z.string(), display_name: z.string().default("") }),
    { auth_code: authCode },
  );
  return { playGamesId: linked.game_player_id, name: linked.display_name };
}

export async function syncGameAccount(): Promise<{ status: "linked" | "notFound" | "unavailable"; username: string | null }> {
  const r = await authedRequest(
    "POST",
    "/v1/player/game-account/sync",
    z.object({ status: z.enum(["linked", "not_found", "unavailable"]), game_player_id: z.string().nullish(), username: z.string().nullish() }),
  );
  return { status: r.status === "not_found" ? "notFound" : r.status, username: r.username || null };
}

export async function unlinkPlayAccount(): Promise<void> {
  await authedRequest("DELETE", "/v1/player/play/link", z.unknown());
}
