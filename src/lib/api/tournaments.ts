import { cache } from "react";
import { z } from "zod";

import type { Locale } from "@/lib/utils/locales";
import { getMessages, type Messages } from "@/lib/utils/messages";
import { HEDERA_ON } from "@/lib/hedera/mode";
import { formatPrice } from "@/lib/utils/price";
import type {
  BracketRound,
  Match,
  MatchSide,
  Stage,
  Tournament,
  TournamentDetail,
  TournamentStatus,
} from "@/types/tournament";

import { ApiError, apiGet, fromMinor, publicHandle } from "./client";
import { GLOBAL_REGION } from "./regions";

const apiTournament = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullish(),
  mode: z.string().nullish(),
  featured: z.boolean().default(false),
  status: z.string(),
  registration_closes_at: z.string().nullish(),
  starts_at: z.string().nullish(),
  ends_at: z.string().nullish(),
  is_paid: z.boolean().default(false),
  fee_minor: z.coerce.number().nullish(),
  prize_pool_minor: z.coerce.number().nullish(),
  player_slots: z.number().nullish(),
  entries: z.coerce.number().default(0),
  region: z.object({ name: z.string(), slug: z.string() }).nullish(),
  prize_paid_in: z.enum(["cash", "hbar", "cash_hbar"]).nullish(),
  requires_hedera_exclusive: z.boolean().nullish(),
});
type ApiTournament = z.output<typeof apiTournament>;

const apiPlayer = z.object({ username: z.string().nullish(), game_player_id: z.string().nullish() }).nullish();

const apiMatch = z.object({
  id: z.string(),
  stage: z.string(),
  position: z.number().default(0),
  status: z.string(),
  scheduled_at: z.string().nullish(),
  played_at: z.string().nullish(),
  player1: apiPlayer,
  player2: apiPlayer,
  player1_score: z.number().nullish(),
  player2_score: z.number().nullish(),
});
type ApiMatch = z.output<typeof apiMatch>;

const apiDetail = apiTournament.extend({
  stats: z
    .object({
      matches_played: z.number().nullish(),
      rounds_remaining: z.number().nullish(),
      days_to_final: z.number().nullish(),
      registered: z.coerce.number().default(0),
    })
    .nullish(),
  journey: z
    .array(z.object({ key: z.string(), label: z.string(), state: z.string(), started_at: z.unknown().optional(), ended_at: z.unknown().optional() }))
    .default([]),
  current_matchups: z.array(apiMatch).default([]),
  prize_splits: z.array(z.object({ position: z.number(), payout_hbar: z.string().nullish() })).default([]),
});

const apiBracket = z.object({
  drawn: z.boolean().default(false),
  stages: z.array(z.object({ stage: z.string(), label: z.string(), matches: z.array(apiMatch) })).default([]),
  qualifier: z
    .object({
      cutoff: z.number(),
      entries: z.array(
        z.object({
          rank: z.number(),
          username: z.string().nullish(),
          region_name: z.string().nullish(),
          points: z.coerce.number().default(0),
          through: z.boolean().default(false),
        }),
      ),
    })
    .nullish(),
});

type Slot = "card" | "featured" | "page";

function statusOf(status: string, slot: Slot): TournamentStatus | null {
  switch (status) {
    case "registration_open":
      return slot === "card" ? "open" : "registrationOpen";
    case "active":
      return "active";
    case "coming_soon":
      return "comingSoon";
    case "completed":
      return HEDERA_ON && slot === "page" ? "completed" : null;
    default:
      return null;
  }
}

const shown = (t: ApiTournament) => statusOf(t.status, "card") !== null;

const PRIZE_TYPE = { cash: "cash", hbar: "hbar", cash_hbar: "both" } as const;

function fromApi(t: ApiTournament, slot: Slot, locale: Locale, messages: Messages): Tournament | null {
  const status = statusOf(t.status, slot);
  if (!status) return null;
  const prizePool = t.prize_pool_minor ? fromMinor(t.prize_pool_minor) : undefined;
  return {
    id: t.id,
    slug: t.slug,
    name: t.title,
    ...(t.description && { description: t.description }),
    status,
    region: t.region?.name ?? messages.competition.regions.global,
    ...(t.region && t.region.slug !== GLOBAL_REGION && { regionSlug: t.region.slug }),
    ...(t.starts_at && { startsAt: t.starts_at }),
    ...(t.ends_at && { endsAt: t.ends_at }),
    ...(t.registration_closes_at && { closesAt: t.registration_closes_at }),
    participants: t.entries,
    ...(prizePool !== undefined && {
      prizePool,
      rewards: formatPrice(prizePool, locale, messages.merch.price),
    }),
    ...(t.mode && { format: t.mode }),
    ...(t.is_paid && t.fee_minor ? { fee: fromMinor(t.fee_minor) } : {}),
    ...(t.requires_hedera_exclusive && { requiresExclusive: true }),
    ...(t.player_slots != null && { slots: { taken: t.entries, total: t.player_slots } }),
    ...(t.prize_paid_in && { prize: { type: PRIZE_TYPE[t.prize_paid_in], hbar: [] } }),
    detail: { stages: [] },
  };
}

const liveList = cache(() => apiGet("/v1/tournaments", z.array(apiTournament)));

const STAGE_COPY: Record<string, keyof Messages["competition"]["detail"]["stages"]> = {
  registration: "registration",
  qualifiers: "qualifiers",
  group_stage: "groupStage",
  quarter_finals: "quarterFinals",
  semi_finals: "semiFinals",
  finals: "finals",
};
const ROUND_COPY: Record<string, keyof Messages["competition"]["detail"]["rounds"]> = {
  round_of_16: "roundOf16",
  quarter_finals: "quarterFinals",
  semi_finals: "semiFinals",
  finals: "finals",
};
const KNOCKOUT = ["round_of_32", "round_of_16", "quarter_finals", "semi_finals", "finals"];

function toSide(player: ApiMatch["player1"], score: number | null | undefined): MatchSide | null {
  if (!player) return null;
  return {
    handle: publicHandle(player.username, player.game_player_id) ?? "—",
    ...(score != null && { points: score }),
  };
}

function toMatch(m: ApiMatch): Match {
  const played = m.status === "played";
  return {
    id: m.id,
    sides: [toSide(m.player1, m.player1_score), toSide(m.player2, m.player2_score)],
    ...(played && m.played_at && { playedAt: m.played_at }),
    ...(!played && m.scheduled_at && { scheduledAt: m.scheduled_at }),
  };
}

const JOURNEY_STATE: Record<string, Stage["status"]> = { done: "completed", in_progress: "inProgress" };

async function liveTournament(slug: string, locale: Locale): Promise<Tournament | undefined> {
  const messages = getMessages(locale);
  const t = messages.competition.detail;
  let detail: z.output<typeof apiDetail>;
  try {
    detail = await apiGet(`/v1/tournaments/${encodeURIComponent(slug)}`, apiDetail);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return undefined;
    throw e;
  }
  const tournament = fromApi(detail, "page", locale, messages);
  if (!tournament) return undefined;

  const bracket = await apiGet(`/v1/tournaments/${encodeURIComponent(slug)}/bracket`, apiBracket).catch(() => null);
  const rounds: BracketRound[] = !bracket?.drawn
    ? []
    : KNOCKOUT.flatMap((key) => {
        const stage = bracket.stages.find((s) => s.stage === key);
        if (!stage?.matches.length) return [];
        const copy = ROUND_COPY[key];
        return [
          {
            key,
            label: copy ? t.rounds[copy] : stage.label,
            matches: [...stage.matches].sort((a, b) => a.position - b.position).map(toMatch),
          },
        ];
      });

  const running = tournament.status === "active";
  const page: TournamentDetail = {
    stages: detail.journey
      .filter((s) => s.state !== "skipped")
      .map((s) => ({
        key: s.key,
        label: STAGE_COPY[s.key] ? t.stages[STAGE_COPY[s.key]] : s.label,
        status: JOURNEY_STATE[s.state] ?? "upcoming",
        ...(typeof s.started_at === "string" && s.started_at && { startsAt: s.started_at }),
        ...(typeof s.ended_at === "string" && s.ended_at && { endsAt: s.ended_at }),
      })),
    ...(detail.current_matchups.length > 0 && { matchups: detail.current_matchups.map(toMatch) }),
    ...(rounds.length > 0 && { bracket: rounds }),
    ...(rounds.length === 0 &&
      bracket?.qualifier?.entries.length && {
        qualifier: {
          cutoff: bracket.qualifier.cutoff,
          entries: [...bracket.qualifier.entries]
            .sort((a, b) => a.rank - b.rank)
            .map((q) => ({
              rank: q.rank,
              handle: publicHandle(q.username) ?? "—",
              ...(q.region_name && { region: q.region_name }),
              points: q.points,
              through: q.through,
            })),
        },
      }),
    ...(running &&
      detail.stats && {
        stats: {
          registered: detail.stats.registered,
          matchesPlayed: detail.stats.matches_played ?? null,
          roundsRemaining: detail.stats.rounds_remaining ?? null,
          daysToFinal: detail.stats.days_to_final ?? null,
        },
      }),
  };
  const hbar = [...detail.prize_splits]
    .sort((a, b) => a.position - b.position)
    .flatMap((s) => (s.payout_hbar && Number(s.payout_hbar) > 0 ? [Number(s.payout_hbar)] : []));
  return {
    ...tournament,
    ...(tournament.prize && tournament.prize.type !== "cash" && { prize: { type: tournament.prize.type, hbar } }),
    detail: page,
  };
}

export async function getFeaturedTournament(locale: Locale): Promise<Tournament | null> {
  const messages = getMessages(locale);

  const list = (await liveList()).filter(shown);
  const pick =
    list.find((t) => t.featured) ?? list.find((t) => t.status === "registration_open") ?? list[0];
  return pick ? fromApi(pick, "featured", locale, messages) : null;
}

export async function getActiveTournaments(locale: Locale): Promise<readonly Tournament[]> {
  const messages = getMessages(locale);

  const featured = await getFeaturedTournament(locale);
  return (await liveList())
    .filter((t) => t.slug !== featured?.slug)
    .flatMap((t) => fromApi(t, "card", locale, messages) ?? []);
}

export async function getTournament(slug: string, locale: Locale): Promise<Tournament | undefined> {
  return liveTournament(slug, locale);
}

export async function getTournamentSlugs(): Promise<readonly string[]> {
  return (await liveList()).filter(shown).map((t) => t.slug);
}

export function daysUntil(iso: string, now: number = Date.now()): number {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.max(0, Math.ceil((then - now) / 86_400_000));
}
