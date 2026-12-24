import { z } from "zod";

import { ApiError } from "./client";
import { startPayment } from "./payments";
import { authedRequest } from "./session";

const registration = z.object({ registered: z.boolean() });

export const entryKey = (slug: string) => ["tournament", slug, "entry"] as const;

export async function getMyEntry(slug: string): Promise<{ registered: boolean }> {
  return authedRequest("GET", `/v1/tournaments/${encodeURIComponent(slug)}/registration`, registration);
}

export async function enterTournament(slug: string, regionId: string): Promise<void> {
  try {
    await authedRequest("POST", `/v1/tournaments/${encodeURIComponent(slug)}/register`, z.unknown(), { region_id: regionId });
  } catch (e) {
    if (exclusiveRequired(e) || exclusivesUnchecked(e)) throw e;
    if (e instanceof ApiError && (e.status === 409 || /already/i.test(e.message))) return;
    throw e;
  }
}

const storeLink = z.object({ hedera_store_url: z.url({ protocol: /^https?$/ }) });

export function exclusiveRequired(e: unknown): { storeUrl: string | null } | undefined {
  if (!(e instanceof ApiError) || e.code !== "HEDERA_EXCLUSIVE_REQUIRED") return undefined;
  return { storeUrl: storeLink.safeParse(e.body).data?.hedera_store_url ?? null };
}

export const exclusivesUnchecked = (e: unknown): boolean => e instanceof ApiError && e.status === 422 && !exclusiveRequired(e);

export function payEntryFee(tournamentId: string, callbackUrl: string): Promise<string> {
  return startPayment("tournament_entry", tournamentId, callbackUrl);
}
