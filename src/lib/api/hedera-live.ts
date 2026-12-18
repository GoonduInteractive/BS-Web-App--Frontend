import { z } from "zod";

import type {
  ClaimJob,
  ClaimStatus,
  FiatPrice,
  HederaAccess,
  HederaActivity,
  HederaAsset,
  HederaBundle,
  HederaFamily,
  HederaHoldings,
  HederaOrder,
  HederaOrderSummary,
  HederaPrize,
  HederaSeason,
  HederaShelf,
  IdentityCheck,
  OrderPayment,
  OrderRefund,
  OrderStatus,
  OwnedAsset,
  OwnedSnapshot,
  PaymentItem,
  PendingLink,
  PrizeStatus,
  WalletLink,
} from "@/types/hedera";
import { ASSET_RARITIES, BUNDLE_STATUSES } from "@/types/hedera";
import type { PlayerNotification } from "@/types/seeds";

import { ApiError, apiGet, fromMinor } from "./client";
import { startPayment } from "./payments";
import { authedRequest, readTokens } from "./session";

/**
 * THE HEDERA SECTION, LIVE: the website backend's `/v1/hedera/*` (in the API
 * spec since 2026-12-04), as the signed-in player. Only `lib/api/hedera.ts`
 * imports this, and only when `NEXT_PUBLIC_HEDERA_MODE=live`. Every reply is
 * checked with Zod and mapped onto the contracts in `types/hedera.ts`, so the
 * screens never see the API's field names.
 *
 * The spec types every reply (the update of 2026-12-04 added the claim,
 * association and activity DTOs; 2026-12-15 the orders', when the game store
 * moved to NOWPayments). Where it types a field only as `object` (an order's
 * `item`), the backend's own note gives the shape.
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

/**
 * A season tag. Known to the site by the game's own ID ("XMAS26"), which every
 * reply carries; an owned exclusive's may come without the row's `id`.
 */
const season = z
  .object({ id: z.string().nullish(), season_id: z.string().nullish(), name: z.string() })
  .transform((s): HederaSeason => ({ id: s.season_id ?? s.id ?? s.name, name: s.name }));

/** A list whose entries are read one by one: one the site can't read is left out, rather than taking the whole store down. */
const readable = <T extends z.ZodType>(entry: T) =>
  z.array(z.unknown()).transform((rows) =>
    rows.flatMap((row): z.output<T>[] => {
      const read = entry.safeParse(row);
      return read.success ? [read.data] : [];
    }),
  );

/** FamilyDto. */
const familyRow = z.object({ family: z.string(), name: z.string(), purchasable: z.boolean() });

const storefrontItem = z.object({
  asset_id: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  rarity: z.enum(ASSET_RARITIES),
  family: z.string(),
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
  season: season.nullish().catch(null),
});

/** StoreBundleItemDto: an item as its bundle carries it. */
const bundleItem = z.object({
  asset_id: z.string(),
  name: z.string(),
  rarity: z.enum(ASSET_RARITIES).nullish().catch(null),
  family: z.string().nullish(),
  image_url: z.string().nullish(),
  price_minor: z.number().nullish(),
  currency: z.string().nullish(),
});

/**
 * StoreBundleDto (dev API, 2026-12-10): a bundle on the store, by its slug.
 * `image_url` is null as a rule: the store stacks the items' pictures. On the
 * detail route it also says which items the player owns; the site works that
 * out from the wallet, the same live and in the mock.
 */
const storefrontBundle = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  image_url: z.string().nullish(),
  season: season.nullish().catch(null),
  items: z.array(bundleItem),
  price_minor: z.number(),
  currency: z.string().nullish(),
  hbar_estimate: hbarOrNull,
  sale_closes_at: z.string().nullish(),
  status: z.string().nullish(),
});

/** The store (StoreResponseDto). A shelf the API sends without bundles or seasons reads as none. */
const store = z.object({
  for_sale: readable(storefrontItem),
  free_to_claim: readable(storefrontItem),
  bundles: readable(storefrontBundle).nullish().catch(null),
  seasons: z.array(season).nullish().catch(null),
});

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
  // The wallet's own record of it: what keeps it on My Hedera Assets once the store stops listing it.
  name: z.string().nullish(),
  image_url: z.string().nullish(),
  rarity: z.string().nullish(),
  family: z.string().nullish(),
  /** The season it came out in (since 2026-12-11), so a player can filter what they own by it, past seasons too. */
  season: season.nullish().catch(null),
});

/** An owned exclusive's own record, when it says enough to draw it. */
function snapshotOf(o: z.output<typeof ownedExclusive>, families: readonly HederaFamily[]): OwnedSnapshot | undefined {
  const rarity = ASSET_RARITIES.find((r) => r === o.rarity);
  if (!o.name || !o.family || !rarity) return undefined;
  const earned = families.some((f) => f.id === o.family && !f.purchasable);
  return {
    name: o.name,
    image: o.image_url ?? "",
    family: o.family,
    familyName: familyName(o.family, families),
    rarity,
    access: earned ? "earned" : o.source === "purchase" ? "sale" : "free",
    season: o.season ?? null,
  };
}

/**
 * A trophy the player was awarded and hasn't claimed (2026-12-15). It shares
 * `claimable` with the free exclusives, told apart by `earned`, and carries
 * only what a claim needs: no price, no supply, none of the store's flags.
 */
const trophy = z.object({
  asset_id: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  image_url: z.string().nullish(),
  rarity: z.enum(ASSET_RARITIES),
  family: z.string(),
  earned: z.literal(true),
  grant_note: z.string().nullish(),
  collection: z.object({ token_id: z.string().nullish(), recognised_by: z.string().nullish() }).nullish().catch(null),
  season: season.nullish().catch(null),
});

/** Of `claimable`, only the trophies are read here: the free exclusives come with the store, which says more about them. */
const exclusives = z.object({ owned: z.array(ownedExclusive), claimable: readable(trophy) });

/** CheckoutResponseDto (2026-12-15): the order placed, unpaid. `payments/init` takes it from there. */
const checkout = z.object({ order_id: z.string() });

const ORDER_STATUSES: Record<string, OrderStatus> = {
  awaiting_payment: "awaiting",
  paid: "paid",
  minted: "minted",
  failed: "failed",
  refunded: "refunded",
};
const orderStatus = z.string().transform((s): OrderStatus => ORDER_STATUSES[s] ?? "awaiting");

/**
 * An order's `item`: `{ type: "asset", asset_id, name }`, or `{ type: "bundle",
 * slug, name, items: [{ asset_id, name }] }` as they were when bought. The
 * history's leaves out the names.
 */
const orderItem = z.object({
  type: z.string().nullish(),
  asset_id: z.string().nullish(),
  slug: z.string().nullish(),
  name: z.string().nullish(),
  items: z.array(z.object({ asset_id: z.string(), name: z.string().nullish() })).nullish(),
});

/** ReceiptPaymentDto: NOWPayments' side of the order. `pay_amount` is what it asked for, `actually_paid` what arrived. */
const receiptPayment = z.object({
  status: z.string(),
  pay_amount: hbarOrNull,
  pay_currency: z.string().nullish(),
  actually_paid: hbarOrNull,
});

/** The receipt's `refund` (2026-12-17). Its `method` isn't read: every refund is the team's own transfer, and any other word is to be shown as one. */
const receiptRefund = z.object({
  amount: hbarOrNull,
  currency: z.string().nullish(),
  tx_id: z.string().nullish(),
  note: z.string().nullish(),
  refunded_at: z.string().nullish(),
});

/** ReceiptResponseDto (2026-12-15). `mints` fills in as each NFT confirms. */
const receipt = z.object({
  order_id: z.string(),
  order_ref: z.string().nullish(),
  status: orderStatus,
  item: orderItem,
  amount_minor: z.number(),
  currency: z.string(),
  payment: receiptPayment.nullish(),
  mints: z
    .array(
      z.object({
        asset_id: z.string(),
        serial: z.union([z.string(), z.number()]).nullish(),
        tx_id: z.string().nullish(),
      }),
    )
    .nullish(),
  // A refund the site can't read mustn't cost the player the whole receipt.
  refund: receiptRefund.nullish().catch(null),
  paid_at: z.string().nullish(),
  created_at: z.string(),
});

/** PaymentIntentDto: despite the name, one order in the player's history (2026-12-15). */
const orderRow = z.object({
  order_id: z.string(),
  order_ref: z.string().nullish(),
  item: orderItem,
  amount_minor: z.number(),
  currency: z.string(),
  status: orderStatus,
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

/** ActivityResponseDto. `hbar_amount` is signed, purchases negative; a refund's names its currency too ("+1.5 hbar"). */
const activityItem = z.object({
  kind: z.string(),
  label: z.string(),
  hbar_amount: z.union([z.string(), z.number()]).nullish(),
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

/** A family as the admin named it; its slug, capitalised, while the families can't be read ("trophy" → "Trophy"). */
const familyName = (slug: string, families: readonly HederaFamily[]) =>
  families.find((f) => f.id === slug)?.name ??
  slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

function toAsset(i: z.output<typeof storefrontItem>, families: readonly HederaFamily[]): HederaAsset {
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
    familyName: familyName(i.family, families),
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
    season: i.season ?? null,
  };
}

/** A trophy waiting to be claimed. */
function toTrophy(i: z.output<typeof trophy>, families: readonly HederaFamily[]): HederaAsset {
  return {
    id: i.asset_id,
    name: i.name,
    description: i.description ?? "",
    family: i.family,
    familyName: familyName(i.family, families),
    rarity: i.rarity,
    image: i.image_url ?? "",
    imageAlt: i.name,
    games: i.collection?.recognised_by ? [i.collection.recognised_by] : [],
    access: "earned",
    grantNote: i.grant_note ?? null,
    price: null,
    supply: null,
    saleEndsAt: null,
    tokenId: i.collection?.token_id ?? "",
    season: i.season ?? null,
  };
}

/** An item of a bundle, drawn from the bundle's own copy of it. Its season isn't sent, so none is claimed. */
function toBundleItem(i: z.output<typeof bundleItem>, families: readonly HederaFamily[]): HederaAsset | null {
  if (!i.family || !i.rarity) return null;
  return {
    id: i.asset_id,
    name: i.name,
    description: "",
    family: i.family,
    familyName: familyName(i.family, families),
    rarity: i.rarity,
    image: i.image_url ?? "",
    imageAlt: i.name,
    games: [],
    access: "sale",
    price: toPrice(i.price_minor, i.currency),
    // The API sends no estimate for a bundle's item: none, so the naira shows, not a figure from the mock's rate.
    hbarEstimate: null,
    supply: null,
    saleEndsAt: null,
    tokenId: "",
    season: null,
  };
}

function toBundle(b: z.output<typeof storefrontBundle>, families: readonly HederaFamily[]): HederaBundle | null {
  const price = toPrice(b.price_minor, b.currency);
  if (!price || !b.items.length) return null;
  return {
    id: b.slug,
    name: b.name,
    description: b.description ?? "",
    image: b.image_url || null,
    imageAlt: b.name,
    season: b.season ?? null,
    assetIds: b.items.map((i) => i.asset_id),
    price,
    saleEndsAt: b.sale_closes_at ?? null,
    hbarEstimate: b.hbar_estimate,
    status: BUNDLE_STATUSES.find((s) => s === b.status),
    items: b.items.flatMap((i) => toBundleItem(i, families) ?? []),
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

const EMPTY_SHELF: HederaShelf = { assets: [], bundles: [], seasons: [], families: [] };

let named: { at: number; families: Promise<HederaFamily[]> } | null = null;

/**
 * GET /v1/hedera/families: the collections the admin has made, by name. The
 * store and My Hedera Assets build their type filters from it, so a new one
 * shows up without a change here. Asked for with every other read and kept
 * five minutes. None when it can't be read: items then show their slug.
 */
function families(): Promise<HederaFamily[]> {
  if (!named || Date.now() - named.at > 5 * 60_000) {
    const read = authedRequest("GET", "/v1/hedera/families", z.array(familyRow))
      .then((rows) => rows.map((r): HederaFamily => ({ id: r.family, name: r.name, purchasable: r.purchasable })))
      .catch((): HederaFamily[] => {
        named = null;
        return [];
      });
    named = { at: Date.now(), families: read };
  }
  return named.families;
}

/** One read of the store serves the shelf, the catalogue and a bundle asked for at the same moment. */
let reading: { at: number; shelf: Promise<HederaShelf> } | null = null;

/** The game store: exclusives, bundles and season tags. Empty on the server: the API has no anonymous store. */
export async function shelf(): Promise<HederaShelf> {
  if (!inBrowser() || !readTokens()) return EMPTY_SHELF;
  if (!reading || Date.now() - reading.at > 5_000) {
    const shelf = Promise.all([authedRequest("GET", "/v1/hedera/store", store), families()]).then(([s, known]): HederaShelf => {
      const assets = [...s.for_sale, ...s.free_to_claim].map((i) => toAsset(i, known));
      const bundles = (s.bundles ?? []).flatMap((b) => toBundle(b, known) ?? []);
      // The order the API gives, newest first; without a list, the order the shelf meets them in.
      const tagged = [...assets, ...bundles].flatMap((x) => x.season ?? []);
      const seasons: HederaSeason[] = s.seasons ?? tagged.filter((t, i) => tagged.findIndex((u) => u.id === t.id) === i);
      // Without the list, the families the shelf itself shows.
      const stocked = [...new Set(assets.map((a) => a.family))].map((id): HederaFamily => ({ id, name: familyName(id, []), purchasable: true }));
      return { assets, bundles, seasons, families: known.length ? known : stocked };
    });
    reading = { at: Date.now(), shelf };
    shelf.catch(() => (reading = null));
  }
  return reading.shelf;
}

/** The game store's exclusives, for sale and free to claim. */
export async function catalogue(): Promise<readonly HederaAsset[]> {
  return (await shelf()).assets;
}

/** GET /v1/hedera/store/bundles/{slug}: one bundle, on the shelf or not (scheduled, say). Null when there's none. */
export async function bundle(slug: string): Promise<HederaBundle | null> {
  if (!inBrowser() || !readTokens()) return null;
  try {
    const [b, known] = await Promise.all([authedRequest("GET", `/v1/hedera/store/bundles/${encodeURIComponent(slug)}`, storefrontBundle), families()]);
    return toBundle(b, known);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

export async function asset(assetId: string): Promise<HederaAsset | null> {
  if (!inBrowser() || !readTokens()) return null;
  try {
    const [i, known] = await Promise.all([authedRequest("GET", `/v1/hedera/store/${encodeURIComponent(assetId)}`, storeDetail), families()]);
    return toAsset(i, known);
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

/** The trophies last seen waiting, and those claimed in this tab whose NFT hasn't landed: meanwhile the API lists them nowhere. */
let waiting: { wallet: string | null | undefined; trophies: readonly HederaAsset[] } = { wallet: null, trophies: [] };
const onTheirWay = new Map<string, { wallet: string | null | undefined; trophy: HederaAsset }>();

/**
 * What the linked wallet holds: its HBAR (read live from the Mirror Node by
 * the backend), the exclusives in it, and - as "minting" - a free one or a
 * trophy this player has claimed that hasn't reached it yet. The trophies
 * still to claim come with it (`earned`). Associations are asked per
 * collection (`associated`), so the list here stays empty.
 */
export async function holdings(): Promise<HederaHoldings> {
  const [w, x, s, known] = await Promise.all([
    authedRequest("GET", "/v1/hedera/wallet", walletStatus),
    authedRequest("GET", "/v1/hedera/exclusives", exclusives),
    authedRequest("GET", "/v1/hedera/store", store),
    families(),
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
      snapshot: snapshotOf(o, known),
    };
  });
  const owned = new Set(assets.map((a) => a.assetId));
  for (const i of s.free_to_claim) {
    if (!i.already_claimed || owned.has(i.asset_id)) continue;
    assets.push({ assetId: i.asset_id, tokenId: i.collection?.token_id ?? "", serial: null, status: "minting", via: "claim", acquiredAt: "" });
  }
  const earned = x.claimable.map((t) => toTrophy(t, known)).filter((t) => !owned.has(t.id));
  waiting = { wallet: w.hedera_account_id, trophies: earned };
  for (const [id, { wallet, trophy: t }] of onTheirWay) {
    // Another player's, signed in to this tab before.
    if (wallet !== w.hedera_account_id) continue;
    // Landed, or waiting to be claimed after all.
    if (owned.has(id) || earned.some((e) => e.id === id)) onTheirWay.delete(id);
    else assets.push({ assetId: id, tokenId: t.tokenId, serial: null, status: "minting", via: "claim", acquiredAt: "", snapshot: t });
  }
  return { hbar: w.balance_hbar ?? 0, assets, earned, associated: [] };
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
 * Claims a free exclusive, or a trophy the player was awarded (without an
 * award the API refuses: 400 "This item is earned, not bought"). The API has
 * no claim to look up afterwards, so the claim is known by its exclusive:
 * `claim(assetId)` watches the wallet until it arrives.
 */
export async function requestClaim(assetId: string): Promise<ClaimJob> {
  const reply = await authedRequest("POST", "/v1/hedera/claims", claimReply, { asset_id: assetId });
  const status: ClaimStatus = reply.mint_status;
  const claimed = waiting.trophies.find((t) => t.id === assetId);
  if (claimed && status !== "failed") onTheirWay.set(assetId, { wallet: waiting.wallet, trophy: claimed });
  return { id: assetId, assetId, status, txId: reply.tx_id ?? null, createdAt: reply.created_at ?? new Date().toISOString() };
}

export async function claim(assetId: string): Promise<ClaimJob> {
  const x = await authedRequest("GET", "/v1/hedera/exclusives", exclusives);
  const arrived = x.owned.some((o) => o.asset_id === assetId);
  return { id: assetId, assetId, status: arrived ? "confirmed" : "submitted", txId: null, createdAt: new Date().toISOString() };
}

// ------------------------------------------------------------------ paying in HBAR

/**
 * Places an order for an exclusive (`asset_id`) or a bundle (`bundle_slug`);
 * its ID, for `payOrder`. Since 2026-12-15 the game store is paid as merch is,
 * on NOWPayments' page: no HBAR leaves the linked wallet from this site, and
 * nothing is ever sent to the Treasury. A merch or comics order is placed and
 * paid from its own checkout, never here.
 */
export async function createOrder(item: PaymentItem): Promise<string> {
  if (item.kind === "order") throw new ApiError(409, "Store orders are paid in HBAR from the merch checkout");
  const body = item.kind === "bundle" ? { bundle_slug: item.bundleId } : { asset_id: item.assetId };
  return (await authedRequest("POST", "/v1/hedera/store/checkout", checkout, body)).order_id;
}

/** NOWPayments' page for an unpaid order. Asked for again, an unpaid order gets a fresh one. */
export function payOrder(orderId: string, callbackUrl: string): Promise<string> {
  return startPayment("hedera_order", orderId, callbackUrl, "nowpayments");
}

function toPayment(p: z.output<typeof receiptPayment> | null | undefined): OrderPayment | null {
  if (!p) return null;
  return {
    failed: p.status === "failed" || p.status === "expired",
    asked: p.pay_amount,
    received: p.actually_paid,
    currency: (p.pay_currency || "HBAR").toUpperCase(),
  };
}

function toRefund(r: z.output<typeof receiptRefund> | null | undefined): OrderRefund | null {
  if (!r) return null;
  return { amount: r.amount, currency: (r.currency || "HBAR").toUpperCase(), txId: r.tx_id || null, note: r.note?.trim() || null, at: r.refunded_at ?? null };
}

export async function order(orderId: string): Promise<HederaOrder> {
  const r = await authedRequest("GET", `/v1/hedera/orders/${encodeURIComponent(orderId)}`, receipt);
  const ref = r.order_ref ?? r.order_id;
  const name = r.item.name ?? ref;
  return {
    id: r.order_id,
    ref,
    item:
      r.item.type === "bundle"
        ? { kind: "bundle", bundleId: r.item.slug ?? "", name, items: (r.item.items ?? []).map((i) => ({ assetId: i.asset_id, name: i.name ?? i.asset_id })) }
        : { kind: "asset", assetId: r.item.asset_id ?? "", name },
    fiat: toPrice(r.amount_minor, r.currency) ?? { amount: 0, currency: "NGN" },
    status: r.status,
    payment: toPayment(r.payment),
    mints: (r.mints ?? []).map((m) => ({ assetId: m.asset_id, serial: m.serial === null || m.serial === undefined ? null : String(m.serial), txId: m.tx_id ?? null })),
    refund: r.status === "refunded" ? toRefund(r.refund) : null,
    paidAt: r.paid_at ?? null,
    createdAt: r.created_at,
  };
}

/** The player's game store orders, newest first. The history names no item, so each is looked up on the shelf. */
export async function orders(): Promise<HederaOrderSummary[]> {
  const [rows, s] = await Promise.all([
    authedRequest("GET", "/v1/hedera/payment-intents", z.array(orderRow)),
    shelf().catch(() => EMPTY_SHELF),
  ]);
  return rows
    .map((r): HederaOrderSummary => ({
      id: r.order_id,
      ref: r.order_ref ?? r.order_id,
      name:
        r.item.name ??
        (r.item.type === "bundle" ? s.bundles.find((b) => b.id === r.item.slug) : s.assets.find((a) => a.id === r.item.asset_id))?.name ??
        null,
      fiat: toPrice(r.amount_minor, r.currency) ?? { amount: 0, currency: "NGN" },
      status: r.status,
      createdAt: r.created_at,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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

/** One ID picture, uploaded the way `SubmitPrizeIdentityDto` asks: its address names it in the check. */
async function uploadIdPicture(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  return (await authedRequest("POST", "/v1/files/upload", z.object({ url: z.string() }), body)).url;
}

/**
 * SubmitPrizeIdentityDto (2026-12-10): the pictures go up first through
 * `/v1/files/upload`, then the details name them. A passport sends no back
 * (the form never asks for one); a licence and a voter's card always do.
 *
 * THE USER'S DECISION (2026-12-10): live now, though that upload is the one
 * the avatars use and answers with a link. The backend keeps a key and shows
 * reviewers short-lived links; it has been asked to keep ID pictures private.
 */
export async function submitIdentity(prizeId: string, check: IdentityCheck): Promise<HederaPrize> {
  const id = encodeURIComponent(prizeId);
  const [front, back] = await Promise.all([uploadIdPicture(check.front), check.back ? uploadIdPicture(check.back) : null]);
  await authedRequest("POST", `/v1/hedera/prizes/${id}/identity`, z.unknown(), {
    full_name: check.fullName.trim(),
    date_of_birth: check.dateOfBirth,
    id_type: ID_TYPES[check.idType],
    id_document: check.idNumber.trim(),
    id_image_front: front,
    ...(back && { id_image_back: back }),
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
      if (!kind) return [];
      const { data: hbar = null } = hbarOrNull.safeParse(row.hbar_amount);
      const amountText = hbar === null && typeof row.hbar_amount === "string" ? row.hbar_amount.trim() : "";
      return [{ id: `${row.kind}-${row.at}-${i}`, kind, title: row.label, hbar, ...(amountText && { amountText }), at: row.at, txId: row.tx_id ?? null, href: null }];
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
 * GET /v1/hedera/pricing (PricingResponseDto, dev API 2026-12-11): public, no
 * login. The admin's `hbar_checkout_discount_pct` exactly as set; "0" is none.
 */
const pricing = z.object({ hbar_checkout_discount_pct: z.union([z.string(), z.number()]) });

/**
 * The HBAR checkout discount for merch and comics orders, in percent. The
 * backend applies it at the gateway (`provider: nowpayments`); the site shows
 * it from the route above. Where the route isn't (production until it's
 * deployed), or it fails, the site shows no discount rather than a guess. The
 * admin caps it at 20%.
 */
export async function hbarDiscountPct(): Promise<number> {
  try {
    const pct = Number((await apiGet("/v1/hedera/pricing", pricing)).hbar_checkout_discount_pct);
    return Number.isFinite(pct) && pct > 0 && pct <= 20 ? pct : 0;
  } catch {
    return 0;
  }
}
