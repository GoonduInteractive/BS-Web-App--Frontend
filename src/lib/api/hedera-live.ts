import { z } from "zod";

import type {
  ClaimJob,
  ClaimStatus,
  FiatPrice,
  HederaAccess,
  HederaActivity,
  HederaAsset,
  HederaHoldings,
  HederaOrder,
  HederaPrize,
  IdentityCheck,
  OwnedAsset,
  PaymentItem,
  PendingLink,
  PrizeStatus,
  WalletLink,
} from "@/types/hedera";
import type { PlayerNotification } from "@/types/seeds";

import { ApiError, fromMinor } from "./client";
import { authedRequest, readTokens } from "./session";

/**
 * THE HEDERA SECTION, LIVE: the website backend's `/v1/hedera/*` (in the API
 * spec since 2026-12-04), as the signed-in player. Only `lib/api/hedera.ts`
 * imports this, and only when `NEXT_PUBLIC_HEDERA_MODE=live`. Every reply is
 * checked with Zod and mapped onto the contracts in `types/hedera.ts`, so the
 * screens never see the API's field names.
 *
 * The spec types every reply (the update of 2026-12-04 added the claim,
 * association, activity and payment-intent DTOs). Where it types a field only
 * as `object` (a receipt's `item`), that field is read leniently.
 *
 * EVERYTHING HERE IS ONE PLAYER'S, store included: the API answers the store
 * with 401 to anyone signed out. So nothing is read on the server (no session
 * there): the store and an exclusive's page read in the browser.
 *
 * Every call also needs the player's game account: without one the API
 * answers 400 "No game profile linked" (`access` says so, and the pages show
 * the profile's CONNECT GAME ACCOUNT).
 */

// ------------------------------------------------------------------ shapes

/** HBAR amounts arrive as strings ("17.31"), sometimes as numbers. */
const hbarAmount = z.union([z.string(), z.number()]).transform((v) => Number(v));
const hbarOrNull = hbarAmount.nullish().transform((v) => (v === undefined || v === null || Number.isNaN(v) ? null : v));

const storefrontItem = z.object({
  asset_id: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  rarity: z.enum(["common", "rare", "epic", "legendary"]),
  family: z.enum(["skin", "weapon", "character"]),
  image_url: z.string().nullish(),
  free_on_link: z.boolean(),
  price_minor: z.number().nullish(),
  currency: z.string().nullish(),
  hbar_estimate: hbarOrNull,
  supply_limit: z.number().nullish(),
  supply_remaining: z.number().nullish(),
  sold_out: z.boolean(),
  sale_closes_at: z.string().nullish(),
  already_claimed: z.boolean().nullish(),
  collection: z.object({ token_id: z.string().nullish(), recognised_by: z.string().nullish() }).nullish(),
});

const store = z.object({ for_sale: z.array(storefrontItem), free_to_claim: z.array(storefrontItem) });

const storeDetail = storefrontItem.extend({
  claimable: z.boolean().nullish(),
  buyable: z.boolean().nullish(),
  association_required: z.boolean().nullish(),
});

const walletStatus = z.object({
  linked: z.boolean(),
  hedera_account_id: z.string().nullish(),
  provider: z.string().nullish(),
  linked_at: z.string().nullish(),
  balance_hbar: hbarOrNull,
});

const challenge = z.object({ challenge: z.string(), expires_at: z.string().nullish(), message: z.string() });

const verified = z.object({ hedera_account_id: z.string(), status: z.string() });

const ownedExclusive = z.object({
  asset_id: z.string(),
  token_id: z.string(),
  serial: z.union([z.string(), z.number()]).nullish(),
  source: z.string().nullish(),
});

const exclusives = z.object({ owned: z.array(ownedExclusive), claimable: z.array(storefrontItem) });

const checkout = z.object({
  order_id: z.string(),
  order_ref: z.string().nullish(),
  hbar_amount: hbarAmount,
  treasury_account_id: z.string(),
  memo: z.string(),
  expires_at: z.string(),
});

/** A receipt's `item` is typed `object` in the spec: read what it carries, by the storefront's names. */
const receiptItem = z
  .object({ asset_id: z.string().nullish(), name: z.string().nullish(), image_url: z.string().nullish() })
  .partial()
  .nullish()
  .catch(null);

const receipt = z.object({
  order_id: z.string(),
  order_ref: z.string().nullish(),
  status: z.string(),
  item: receiptItem,
  amount_minor: z.number(),
  currency: z.string(),
  hbar_amount: hbarOrNull,
  memo: z.string().nullish(),
  paid_at: z.string().nullish(),
  tx_id: z.string().nullish(),
  created_at: z.string(),
});

/**
 * PaymentIntentDto: the quote behind an order, with what the receipt leaves
 * out - where to pay, until when, and what actually arrived (in tinybar).
 */
const paymentIntent = z.object({
  order_id: z.string(),
  hbar_amount: hbarAmount,
  memo: z.string(),
  treasury_account_id: z.string().nullish(),
  status: z.enum(["awaiting_payment", "confirmed", "expired", "underpaid", "paid_after_expiry", "refunded"]),
  expires_at: z.string(),
  tx_id: z.string().nullish(),
  received_tinybar: hbarOrNull,
  created_at: z.string(),
});

const prizeItem = z.object({
  id: z.string(),
  payout_ref: z.string().nullish(),
  prize_label: z.string().nullish(),
  hbar_amount: hbarAmount,
  status: z.string(),
  identity_status: z.string(),
  tx_id: z.string().nullish(),
  sent_at: z.string().nullish(),
  needs_identity: z.boolean(),
  identity_under_review: z.boolean(),
});

const prizeDetail = prizeItem.extend({
  identity_rejected_reason: z.string().nullish(),
  tournament: z
    .object({
      title: z.string(),
      slug: z.string().nullish(),
      region: z.string().nullish(),
      starts_at: z.string().nullish(),
      ends_at: z.string().nullish(),
      player_count: z.number().nullish(),
      final_position: z.number().nullish(),
    })
    .nullish(),
});

/** ActivityResponseDto. `hbar_amount` is signed: purchases negative. */
const activityItem = z.object({
  kind: z.string(),
  label: z.string(),
  hbar_amount: hbarOrNull,
  tx_id: z.string().nullish(),
  at: z.string(),
});
const activityReply = z.object({ items: z.array(activityItem) });

/** WalletAssociationResponseDto. `associated` is null while the Mirror Node can't answer (a fresh, unfunded Magic wallet). */
const association = z.object({ associated: z.boolean().nullish() });

/** ClaimResponseDto: the claim and where its mint stands. */
const claimReply = z.object({
  asset_id: z.string(),
  mint_status: z.enum(["queued", "submitted", "confirmed", "failed"]),
  tx_id: z.string().nullish(),
  created_at: z.string().nullish(),
});

// ------------------------------------------------------------------ mapping

const inBrowser = () => typeof window !== "undefined";

function toPrice(minor: number | null | undefined, currency: string | null | undefined): FiatPrice | null {
  if (minor === null || minor === undefined) return null;
  return { amount: fromMinor(minor), currency: currency === "USD" ? "USD" : "NGN" };
}

function toAsset(i: z.output<typeof storefrontItem>): HederaAsset {
  const free = i.free_on_link;
  const supply =
    i.supply_limit !== null && i.supply_limit !== undefined
      ? { total: i.supply_limit, remaining: i.sold_out ? 0 : (i.supply_remaining ?? i.supply_limit) }
      : i.sold_out
        ? { total: 0, remaining: 0 }
        : null;
  return {
    id: i.asset_id,
    name: i.name,
    description: i.description ?? "",
    family: i.family,
    rarity: i.rarity,
    image: i.image_url ?? "",
    imageAlt: i.name,
    games: i.collection?.recognised_by ? [i.collection.recognised_by] : [],
    access: free ? "free" : "sale",
    price: free ? null : toPrice(i.price_minor, i.currency),
    supply,
    saleEndsAt: i.sale_closes_at ?? null,
    tokenId: i.collection?.token_id ?? "",
    hbarEstimate: i.hbar_estimate,
    alreadyClaimed: i.already_claimed ?? false,
  };
}

const toProvider = (p: string | null | undefined): WalletLink["provider"] => (p === "hashpack" || p === "magic" ? p : "other");

const ID_TYPES: Record<IdentityCheck["idType"], string> = {
  nin: "nin",
  passport: "international_passport",
  drivers: "drivers_licence",
  voters: "voters_card",
};

/**
 * Where a prize stands for the player, from the payout's status and its
 * identity check: the player's move first (send or resend the ID), then the
 * team's (reviewing, approval), then the outcome.
 */
function prizeStatus(p: z.output<typeof prizeItem>): PrizeStatus {
  if (p.status === "sent") return "sent";
  if (p.status === "failed" || p.status === "rejected") return "failed";
  if (p.needs_identity) return p.identity_status === "rejected" ? "resubmit" : "verify";
  if (p.identity_under_review || p.identity_status === "to_review") return "reviewing";
  return "pending";
}

/** "Lagos Weekly Clash · 1st place" → the tournament and the place, when the detail has no card. */
function fromLabel(label: string | null | undefined): { tournament: string; place: number | null } {
  const [tournament = "", place = ""] = (label ?? "").split(" · ");
  const n = /\d+/.exec(place)?.[0];
  return { tournament, place: n ? Number(n) : null };
}

function toPrize(p: z.output<typeof prizeDetail>): HederaPrize {
  const label = fromLabel(p.prize_label);
  const t = p.tournament;
  return {
    id: p.id,
    tournament: t?.title ?? label.tournament,
    tournamentSlug: t?.slug ?? null,
    region: t?.region ?? null,
    startedAt: t?.starts_at ?? null,
    endedAt: t?.ends_at ?? null,
    players: t?.player_count ?? null,
    place: t?.final_position ?? label.place ?? 0,
    hbar: p.hbar_amount,
    needsIdentity: p.identity_status !== "not_needed",
    status: prizeStatus(p),
    identityNote: p.identity_rejected_reason ?? undefined,
    txId: p.tx_id ?? null,
    updatedAt: p.sent_at ?? new Date().toISOString(),
  };
}

// ------------------------------------------------------------------ the store

/** The game store's exclusives, for sale and free to claim. Empty on the server: the API has no anonymous store. */
export async function catalogue(): Promise<readonly HederaAsset[]> {
  if (!inBrowser() || !readTokens()) return [];
  const s = await authedRequest("GET", "/v1/hedera/store", store);
  return [...s.for_sale, ...s.free_to_claim].map(toAsset);
}

export async function asset(assetId: string): Promise<HederaAsset | null> {
  if (!inBrowser() || !readTokens()) return null;
  try {
    return toAsset(await authedRequest("GET", `/v1/hedera/store/${encodeURIComponent(assetId)}`, storeDetail));
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

// ------------------------------------------------------------------ access

/** Whether the section can be used: the hub answers, or says why not (no game account; the service down). */
export async function access(): Promise<HederaAccess> {
  try {
    await authedRequest("GET", "/v1/hedera/hub", z.unknown());
    return { up: true, needsGame: false };
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    if (e.status === 400 && /game profile/i.test(e.message)) return { up: true, needsGame: true };
    if (e.status === 0 || e.status >= 500 || /not configured/i.test(e.message)) return { up: false, needsGame: false };
    throw e;
  }
}

// ------------------------------------------------------------------ the wallet link

export async function walletLink(): Promise<WalletLink | null> {
  const w = await authedRequest("GET", "/v1/hedera/wallet", walletStatus);
  if (!w.linked || !w.hedera_account_id) return null;
  const provider = toProvider(w.provider);
  return {
    accountId: w.hedera_account_id,
    provider,
    linkedAt: w.linked_at ?? new Date().toISOString(),
    // A Magic wallet is made with automatic token association on.
    autoAssociation: provider === "magic",
  };
}

/** The exact message the wallet must sign: the API issues it and checks it on verify. */
export async function linkChallenge(): Promise<string> {
  return (await authedRequest("POST", "/v1/hedera/wallet/challenge", challenge)).message;
}

/**
 * The API links on verify. The screens ask "is this your wallet?" BEFORE the
 * challenge is issued (`ConnectFlow`), so nothing waits here: the signature
 * comes straight from the wallet. `public_key` goes with a Magic wallet (a
 * fresh one isn't on the Mirror Node, so the backend checks against it);
 * HashPack's key is read from the chain.
 */
export async function link(account: PendingLink, signature: string): Promise<WalletLink> {
  await authedRequest("POST", "/v1/hedera/wallet/verify", verified, {
    hedera_account_id: account.accountId,
    signature,
    provider: account.provider,
    ...(account.publicKey && { public_key: account.publicKey }),
  });
  const linked = await walletLink();
  if (!linked) throw new ApiError(502, "POST /v1/hedera/wallet/verify: the wallet isn't linked after verifying");
  return linked;
}

export async function unlink(): Promise<void> {
  await authedRequest("DELETE", "/v1/hedera/wallet", z.unknown());
}

// ------------------------------------------------------------------ holdings

/**
 * What the linked wallet holds: its HBAR (read live from the Mirror Node by
 * the backend), the exclusives in it, and - as "minting" - a free one this
 * player has claimed that hasn't reached it yet. Associations are asked per
 * collection (`associated`), so the list here stays empty.
 */
export async function holdings(): Promise<HederaHoldings> {
  const [w, x, s] = await Promise.all([
    authedRequest("GET", "/v1/hedera/wallet", walletStatus),
    authedRequest("GET", "/v1/hedera/exclusives", exclusives),
    authedRequest("GET", "/v1/hedera/store", store),
  ]);
  const assets: OwnedAsset[] = x.owned.map((o) => {
    const serial = Number(o.serial);
    return {
      assetId: o.asset_id,
      tokenId: o.token_id,
      serial: o.serial === null || o.serial === undefined || Number.isNaN(serial) ? null : serial,
      status: "owned",
      via: o.source === "purchase" ? "purchase" : "claim",
      acquiredAt: "",
    };
  });
  const owned = new Set(assets.map((a) => a.assetId));
  for (const i of s.free_to_claim) {
    if (!i.already_claimed || owned.has(i.asset_id)) continue;
    assets.push({ assetId: i.asset_id, tokenId: i.collection?.token_id ?? "", serial: null, status: "minting", via: "claim", acquiredAt: "" });
  }
  return { hbar: w.balance_hbar ?? 0, assets, associated: [] };
}

/**
 * Whether the linked wallet has associated a collection. Null while the
 * Mirror Node can't say (a fresh Magic wallet, which associates by itself),
 * and the claim then decides as it would for one.
 */
export async function associated(tokenId: string): Promise<boolean | null> {
  const reply = await authedRequest("GET", `/v1/hedera/wallet/association/${encodeURIComponent(tokenId)}`, association);
  return reply.associated ?? null;
}

// ------------------------------------------------------------------ claims

/**
 * Claims a free exclusive. The API has no claim to look up afterwards, so
 * the claim is known by its exclusive: `claim(assetId)` watches the wallet
 * until it arrives.
 */
export async function requestClaim(assetId: string): Promise<ClaimJob> {
  const reply = await authedRequest("POST", "/v1/hedera/claims", claimReply, { asset_id: assetId });
  const status: ClaimStatus = reply.mint_status;
  return { id: assetId, assetId, status, txId: reply.tx_id ?? null, createdAt: reply.created_at ?? new Date().toISOString() };
}

export async function claim(assetId: string): Promise<ClaimJob> {
  const x = await authedRequest("GET", "/v1/hedera/exclusives", exclusives);
  const arrived = x.owned.some((o) => o.asset_id === assetId);
  return { id: assetId, assetId, status: arrived ? "confirmed" : "submitted", txId: null, createdAt: new Date().toISOString() };
}

// ------------------------------------------------------------------ paying in HBAR

/**
 * A quote, as the checkout gave it, kept in this tab for what no later read
 * gives back whole: the item's name and picture (a receipt's `item` is
 * untyped). Where to pay and until when come from the order's payment intent;
 * this copy covers a moment when that can't be read.
 */
const QUOTES_KEY = "bs.hedera.quotes";
const QUOTE_MS = 30 * 60_000;
type Quote = Pick<HederaOrder, "item" | "fiat" | "hbar" | "memo" | "payTo" | "expiresAt" | "createdAt">;

function quotes(): Record<string, Quote> {
  try {
    return JSON.parse(sessionStorage.getItem(QUOTES_KEY) ?? "{}") as Record<string, Quote>;
  } catch {
    return {};
  }
}

function keepQuote(id: string, q: Quote) {
  try {
    sessionStorage.setItem(QUOTES_KEY, JSON.stringify({ ...quotes(), [id]: q }));
  } catch {
    // No storage: a reload reads the receipt alone.
  }
}

/**
 * An HBAR order for an exclusive: the exact quote, held for 30 minutes, the
 * treasury to pay and the memo to pay with. A merch or comics order isn't
 * paid here live: it goes to the payment gateway (`payments.ts`, `nowpayments`).
 */
export async function createOrder(item: PaymentItem, fiat: HederaOrder["fiat"]): Promise<HederaOrder> {
  if (item.kind !== "asset") throw new ApiError(409, "Store orders are paid in HBAR through the payment gateway");
  const c = await authedRequest("POST", "/v1/hedera/store/checkout", checkout, { asset_id: item.assetId });
  const quote: Quote = { item, fiat, hbar: c.hbar_amount, memo: c.memo, payTo: c.treasury_account_id, expiresAt: c.expires_at, createdAt: new Date().toISOString() };
  keepQuote(c.order_id, quote);
  return { id: c.order_id, ...quote, status: "awaiting", paidHbar: null, txId: null, mint: null, refund: null };
}

/** The order's payment intent: the newest, should it have been quoted more than once. Null when the list can't be read. */
async function intentFor(orderId: string): Promise<z.output<typeof paymentIntent> | null> {
  try {
    const all = await authedRequest("GET", "/v1/hedera/payment-intents", z.array(paymentIntent));
    return all.filter((i) => i.order_id === orderId).sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
  } catch {
    return null;
  }
}

const TINYBAR = 100_000_000;

export async function order(orderId: string): Promise<HederaOrder> {
  const [r, intent] = await Promise.all([authedRequest("GET", `/v1/hedera/orders/${encodeURIComponent(orderId)}`, receipt), intentFor(orderId)]);
  const kept = quotes()[orderId];
  const hbar = intent?.hbar_amount ?? r.hbar_amount ?? kept?.hbar ?? 0;
  const expiresAt = intent?.expires_at ?? kept?.expiresAt ?? new Date(Date.parse(r.created_at) + QUOTE_MS).toISOString();
  const received = intent?.received_tinybar ? intent.received_tinybar / TINYBAR : null;
  const item: PaymentItem = kept?.item ?? {
    kind: "asset",
    assetId: r.item?.asset_id ?? "",
    name: r.item?.name ?? r.order_ref ?? "",
    image: r.item?.image_url ?? "",
  };
  const base = {
    id: r.order_id,
    item,
    fiat: kept?.fiat ?? toPrice(r.amount_minor, r.currency) ?? { amount: 0, currency: "NGN" as const },
    hbar,
    memo: intent?.memo ?? r.memo ?? kept?.memo ?? "",
    payTo: intent?.treasury_account_id ?? kept?.payTo ?? "",
    expiresAt,
    createdAt: r.created_at,
    txId: r.tx_id ?? null,
  };
  const paid = { paidHbar: hbar };
  switch (r.status) {
    case "paid":
      return { ...base, ...paid, status: "confirmed", mint: "submitted", refund: null };
    case "minted":
      return { ...base, ...paid, status: "confirmed", mint: "confirmed", refund: null };
    case "refunded":
      return { ...base, ...paid, status: "confirmed", mint: "failed", refund: { status: "sent", txId: null } };
    case "failed":
      // Paid and never minted (the refund path), or a payment that failed.
      return r.paid_at
        ? { ...base, ...paid, status: "confirmed", mint: "failed", refund: null }
        : { ...base, paidHbar: null, status: "failed", mint: null, refund: null };
    default:
      break;
  }
  // Not paid yet, as far as the order goes: the payment intent says what did arrive.
  switch (intent?.status) {
    case "confirmed":
      // The payment landed a moment before the order caught up.
      return { ...base, paidHbar: received ?? hbar, status: "confirmed", mint: "submitted", refund: null };
    case "underpaid":
      // The copy says the HBAR is going back; the receipt turns `refunded` once it has.
      return { ...base, paidHbar: received ?? 0, status: "underpaid", mint: null, refund: null };
    case "paid_after_expiry":
      // Paid, but after the quote ran out: the team accepts it or sends it back. Never "get a new quote".
      return { ...base, paidHbar: received ?? hbar, status: "awaiting", mint: null, refund: null };
    case "expired":
      return { ...base, paidHbar: null, status: "expired", mint: null, refund: null };
    default:
      return { ...base, paidHbar: null, status: Date.now() > Date.parse(expiresAt) ? "expired" : "awaiting", mint: null, refund: null };
  }
}

// ------------------------------------------------------------------ prizes

/** The player's HBAR prizes, each with its tournament (the list carries only a label, so each detail is read). */
export async function prizes(): Promise<HederaPrize[]> {
  const list = await authedRequest("GET", "/v1/hedera/prizes", z.array(prizeItem));
  return Promise.all(
    list.map((p) =>
      authedRequest("GET", `/v1/hedera/prizes/${encodeURIComponent(p.id)}`, prizeDetail)
        .catch(() => p)
        .then(toPrize),
    ),
  );
}

export async function submitIdentity(prizeId: string, check: IdentityCheck): Promise<HederaPrize> {
  const id = encodeURIComponent(prizeId);
  await authedRequest("POST", `/v1/hedera/prizes/${id}/identity`, z.unknown(), {
    full_name: check.fullName.trim(),
    date_of_birth: check.dateOfBirth,
    id_type: ID_TYPES[check.idType],
    id_document: check.idNumber.trim(),
  });
  return toPrize(await authedRequest("GET", `/v1/hedera/prizes/${id}`, prizeDetail));
}

// ------------------------------------------------------------------ activity

const ACTIVITY_KINDS: Record<string, HederaActivity["kind"]> = { prize: "payout", purchase: "purchase", refund: "refund", claim: "claim" };

/** Purchases, claims, prizes and refunds, newest first. The API gives no order or prize ID, so rows don't link. */
export async function activity(): Promise<HederaActivity[]> {
  const { items } = await authedRequest("GET", "/v1/hedera/activity", activityReply);
  return items
    .flatMap((row, i): HederaActivity[] => {
      const kind = ACTIVITY_KINDS[row.kind];
      return kind ? [{ id: `${row.kind}-${row.at}-${i}`, kind, title: row.label, hbar: row.hbar_amount, at: row.at, txId: row.tx_id ?? null, href: null }] : [];
    })
    .sort((a, b) => b.at.localeCompare(a.at));
}

// ------------------------------------------------------------------ the rest

/** Live, a prize's notifications are ordinary rows in `GET /v1/notifications`, written by the backend. */
export async function notices(): Promise<PlayerNotification[]> {
  return [];
}

export async function readNotices(): Promise<void> {}

/**
 * The HBAR checkout discount for merch and comics orders. The backend applies
 * it at the gateway (`provider: nowpayments`), and no player route reports
 * it, so the site shows none rather than a guess.
 */
export async function hbarDiscountPct(): Promise<number> {
  return 0;
}
