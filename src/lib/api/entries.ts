import { z } from "zod";

import { ApiError } from "./client";
import { startPayment } from "./payments";
import { authedRequest } from "./session";

/**
 * A player's place in a tournament, read and written in the browser as them:
 * `/v1/tournaments/{slug}/registration` and `/register`, and `/v1/payments/init`
 * for an entry fee.
 *
 * A PAID TOURNAMENT IS PAID FOR, NOT REGISTERED FOR. The payment names the
 * tournament (`purpose: tournament_entry`, `product_id` its id - the admin's
 * transactions carry a `tournament_id`), and an entry has no "awaiting payment"
 * state, so the site reads it as: the payment's webhook makes the entry. The
 * player goes to Paystack and comes back to the tournament's page. FLAGGED:
 * the API doesn't say which comes first.
 */

const registration = z.object({ registered: z.boolean() });

/** The cache key for the player's entry in a tournament, shared by the sheet and the tournament cards. */
export const entryKey = (slug: string) => ["tournament", slug, "entry"] as const;

export async function getMyEntry(slug: string): Promise<{ registered: boolean }> {
  return authedRequest("GET", `/v1/tournaments/${encodeURIComponent(slug)}/registration`, registration);
}

/**
 * Registers the player, competing from `regionId` (RegisterTournamentDto,
 * 2026-12-10: the region is chosen fresh at every registration). Already
 * registered counts as done.
 */
export async function enterTournament(slug: string, regionId: string): Promise<void> {
  try {
    await authedRequest("POST", `/v1/tournaments/${encodeURIComponent(slug)}/register`, z.unknown(), { region_id: regionId });
  } catch (e) {
    // The gate's refusals are never "already registered", whatever their wording.
    if (exclusiveRequired(e) || exclusivesUnchecked(e)) throw e;
    if (e instanceof ApiError && (e.status === 409 || /already/i.test(e.message))) return;
    throw e;
  }
}

/**
 * THE HEDERA GATE (the backend, 2026-12-17). Some tournaments only take
 * players who own a Hedera exclusive - bought, claimed free or earned, any one
 * counts. The API checks it on registering and turns a player away two ways,
 * and they must never be mixed up:
 *
 * - they own none (`exclusiveRequired`): a 403 known by its `code`, never by
 *   its wording, with the address of the page to get one from, used as sent;
 * - it couldn't check just now (`exclusivesUnchecked`): a 422 with no code.
 *   They may well own one, so it's "try again", and no store link.
 */
const storeLink = z.object({ hedera_store_url: z.url({ protocol: /^https?$/ }) });

/** The player owns no exclusive: where the API says to get one, null if it didn't say. Undefined for any other failure. */
export function exclusiveRequired(e: unknown): { storeUrl: string | null } | undefined {
  if (!(e instanceof ApiError) || e.code !== "HEDERA_EXCLUSIVE_REQUIRED") return undefined;
  return { storeUrl: storeLink.safeParse(e.body).data?.hedera_store_url ?? null };
}

/** The API couldn't check what the player owns, so it let nobody in. */
export const exclusivesUnchecked = (e: unknown): boolean => e instanceof ApiError && e.status === 422 && !exclusiveRequired(e);

/** Starts paying the entry fee. Returns where to send the player (`startPayment`). */
export function payEntryFee(tournamentId: string, callbackUrl: string): Promise<string> {
  return startPayment("tournament_entry", tournamentId, callbackUrl);
}
