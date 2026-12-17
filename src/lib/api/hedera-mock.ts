import type {
  ClaimJob,
  ClaimStatus,
  HederaAccess,
  HederaActivity,
  HederaAsset,
  HederaBundle,
  HederaHoldings,
  HederaOrder,
  HederaOrderSummary,
  HederaPrize,
  HederaShelf,
  IdentityCheck,
  OwnedAsset,
  PaymentItem,
  PendingLink,
  WalletLink,
} from "@/types/hedera";
import type { PlayerNotification } from "@/types/seeds";

import { z } from "zod";

import { ID_BACK } from "@/lib/hedera/id-picture";

import { ApiError, apiGet } from "./client";
import {
  MOCK_BUNDLES,
  MOCK_CATALOGUE,
  MOCK_COLLECTIONS,
  MOCK_FAMILIES,
  MOCK_HBAR_DISCOUNT_PCT,
  MOCK_PAST_HOLDING,
  MOCK_PRIZES,
  MOCK_SEASON_ORDER,
  MOCK_TREASURY,
  MOCK_TROPHIES,
  quoteHbar,
} from "./hedera-mock-data";

/**
 * THE HEDERA SECTION'S MOCK BACKEND - nothing here touches Hedera. It stands
 * in for the website backend and the Hedera service until their endpoints
 * exist, and only runs while `NEXT_PUBLIC_HEDERA_MOCK=1` (`lib/hedera/mode.ts`).
 *
 * ONE BROWSER, ONE PLAYER: the state lives in this browser's storage
 * (`bs.hedera.mock`), so a link, a claim or a purchase survives a reload.
 * Clear it to start again.
 *
 * TIME MOVES THINGS ON, as the real queues will: a mint is queued, then
 * submitted, then confirmed over ~4s; a payment is confirmed ~2.5s after the
 * player comes back from the payment page (NOWPayments' word to the backend),
 * then the NFTs mint; the team checks an identity check ~12s after it is sent;
 * an admin approves a payout ~15s after it is ready.
 *
 * `?mock=<scenario>` on any page forces a failure for the rest of the tab -
 * `?mock=off` clears it - so every state the doc asks to design can be seen:
 * down (the Hedera service), rejected (the wallet refuses to sign), timeout
 * (pairing), createfail (Magic sign-in), unpaid (back from the payment page
 * without paying), payfail (the payment itself fails), mintfail, refunded (the
 * mint fails and the team sends the money back), payoutfail, idreject (the
 * team sends an identity check back).
 */

export type MockScenario =
  | "down"
  | "rejected"
  | "timeout"
  | "createfail"
  | "unpaid"
  | "payfail"
  | "mintfail"
  | "refunded"
  | "payoutfail"
  | "idreject";

const SCENARIOS: readonly MockScenario[] = ["down", "rejected", "timeout", "createfail", "unpaid", "payfail", "mintfail", "refunded", "payoutfail", "idreject"];
// v2 (2026-11-23): prizes carry their tournament and the identity-check states; an older state starts again.
// v3 (2026-12-01): a link names its provider (HashPack or Magic), not the door it came in by.
// v4 (2026-12-15): an order is paid on NOWPayments' page; it has no quote, memo or wallet payment.
const STATE_KEY = "bs.hedera.mock.v4";
const SCENARIO_KEY = "bs.hedera.scenario";

const CLAIM_QUEUED_MS = 1_500;
const MINT_MS = 4_000;
const CONFIRM_MS = 2_500;
const PAYOUT_MS = 15_000;
const REVIEW_MS = 12_000;
/** How long after a failed mint the team sends the money back (`?mock=refunded`), and what it says. */
const REFUND_MS = 4_000;
const REFUND_NOTE = "Mint failed after retries";
/** What the team says when it sends an identity check back (`?mock=idreject`). */
const ID_REJECT_NOTE = "The photo of the ID is too blurry to read. Send it again with every corner in view.";
/** What a wallet holds when it is linked: a HashPack user arrives with HBAR, a Magic wallet with a little. */
const OPENING_BALANCE = { hashpack: 2_450.5, magic: 600 } as const;

/** The forced failure for this tab, from `?mock=` on any page. */
export function scenario(): MockScenario | null {
  try {
    const asked = new URLSearchParams(window.location.search).get("mock");
    if (asked === "off") sessionStorage.removeItem(SCENARIO_KEY);
    else if (asked && (SCENARIOS as readonly string[]).includes(asked)) sessionStorage.setItem(SCENARIO_KEY, asked);
    const kept = sessionStorage.getItem(SCENARIO_KEY);
    return (SCENARIOS as readonly string[]).includes(kept ?? "") ? (kept as MockScenario) : null;
  } catch {
    return null;
  }
}

// A page opened with `?mock=` takes it (or `?mock=off` drops it) as soon as it loads, not
// at its first mock call - which a page that moves on quickly might never make.
if (typeof window !== "undefined") scenario();

// ---------------------------------------------------------------- the state

type StoredClaim = ClaimJob & { accountId: string; fails: boolean };
type StoredOrder = {
  id: string;
  item: PaymentItem;
  fiat: HederaOrder["fiat"];
  hbar: number;
  createdAt: string;
  accountId: string;
  /** The payment page was opened; `paidAt` once the player paid there. */
  opened: boolean;
  paidAt: string | null;
  payFails: boolean;
  mintFails: boolean;
  /** Its mint failed and the team refunds it. */
  refunds?: boolean;
};
type State = {
  link: WalletLink | null;
  challenge: string | null;
  balances: Record<string, number>;
  associated: Record<string, string[]>;
  claims: StoredClaim[];
  orders: StoredOrder[];
  prizes: HederaPrize[];
  /** The Hedera notifications this player has read (`notices`). */
  noticesRead: string[];
};

function fresh(): State {
  const now = new Date().toISOString();
  return {
    link: null,
    challenge: null,
    balances: {},
    associated: {},
    claims: [],
    orders: [],
    // The pending prize waits from now, so its approval can be watched.
    prizes: MOCK_PRIZES.map((p) => (p.status === "pending" ? { ...p, updatedAt: now } : { ...p })),
    noticesRead: [],
  };
}

function read(): State {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    return raw ? { ...fresh(), ...(JSON.parse(raw) as State) } : fresh();
  } catch {
    return fresh();
  }
}

function write(state: State) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // No storage: the mock forgets on reload, which is all it can do.
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const latency = () => wait(250 + Math.random() * 250);
const id = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const txIdAt = (account: string, ms: number) => `${account}@${Math.floor(ms / 1000)}.${String(ms % 1000).padStart(3, "0")}000000`;
const since = (iso: string, now: number) => now - Date.parse(iso);

function up() {
  if (scenario() === "down") throw new ApiError(503, "The Hedera service is not answering");
}

function linked(state: State): WalletLink {
  if (!state.link) throw new ApiError(409, "No wallet is linked");
  return state.link;
}

// ---------------------------------------------------------- what time decides

function claimStatus(c: StoredClaim, now: number): ClaimStatus {
  const t = since(c.createdAt, now);
  if (t < CLAIM_QUEUED_MS) return "queued";
  if (t < MINT_MS) return "submitted";
  return c.fails ? "failed" : "confirmed";
}

const toClaim = (c: StoredClaim, now: number): ClaimJob => {
  const status = claimStatus(c, now);
  return {
    id: c.id,
    assetId: c.assetId,
    status,
    txId: status === "confirmed" ? txIdAt(MOCK_TREASURY, Date.parse(c.createdAt) + MINT_MS) : null,
    createdAt: c.createdAt,
  };
};

/** The exclusives an order mints: one, or every one in the bundle. A merch order mints nothing. */
const itemIds = (item: PaymentItem): string[] =>
  item.kind === "asset" ? [item.assetId] : item.kind === "bundle" ? item.items.map((i) => i.assetId) : [];

/** Paid, then one NFT at a time: a bundle's arrive one after the other, so the receipt is seen filling in. */
function toOrder(o: StoredOrder, now: number): HederaOrder {
  const base = {
    id: o.id,
    ref: `HO-${o.id.slice(-4).toUpperCase()}`,
    item: o.item,
    fiat: o.fiat,
    mints: [],
    refund: null,
    paidAt: null,
    createdAt: o.createdAt,
  };
  const payment = o.opened ? { failed: o.payFails, asked: o.hbar, received: null, currency: "HBAR" } : null;
  if (!o.paidAt || o.payFails) return { ...base, status: "awaiting", payment };
  const sincePaid = now - Date.parse(o.paidAt) - CONFIRM_MS;
  if (sincePaid < 0) return { ...base, status: "awaiting", payment };
  const paid = { ...base, paidAt: o.paidAt, payment: { failed: false, asked: o.hbar, received: o.hbar, currency: "HBAR" } };
  const ids = itemIds(o.item);
  const landed = o.mintFails ? 0 : Math.min(ids.length, Math.floor(sincePaid / MINT_MS));
  const mints = ids.map((assetId, i) => ({
    assetId,
    serial: i < landed ? String(501 + i) : null,
    txId: i < landed ? txIdAt(MOCK_TREASURY, Date.parse(o.paidAt ?? o.createdAt) + (i + 1) * MINT_MS) : null,
  }));
  const refundedAt = Date.parse(o.paidAt) + CONFIRM_MS + MINT_MS + REFUND_MS;
  if (o.refunds && now >= refundedAt) {
    const refund = { amount: o.hbar, currency: "HBAR", txId: txIdAt(MOCK_TREASURY, refundedAt), note: REFUND_NOTE, at: new Date(refundedAt).toISOString() };
    return { ...paid, status: "refunded", mints, refund };
  }
  const status = o.mintFails && sincePaid > MINT_MS ? "failed" : ids.length && landed === ids.length ? "minted" : "paid";
  return { ...paid, status, mints };
}

function toPrize(stored: HederaPrize, state: State, now: number): HederaPrize {
  let p = stored;
  // The team checks a sent identity check: it passes, or (`?mock=idreject`) comes back with a note.
  if (p.status === "reviewing") {
    const reviewed = Date.parse(p.updatedAt) + REVIEW_MS;
    if (now < reviewed) return p;
    const at = new Date(reviewed).toISOString();
    p =
      scenario() === "idreject"
        ? { ...p, status: "resubmit", identityNote: ID_REJECT_NOTE, updatedAt: at }
        : { ...p, status: "pending", identityNote: undefined, updatedAt: at };
  }
  // An admin approves a ready payout; it can only go to a linked wallet.
  if (p.status !== "pending" || !state.link) return p;
  const from = Math.max(Date.parse(p.updatedAt), Date.parse(state.link.linkedAt));
  if (now - from < PAYOUT_MS) return p;
  const at = new Date(from + PAYOUT_MS).toISOString();
  return scenario() === "payoutfail"
    ? { ...p, status: "failed", updatedAt: at }
    : { ...p, status: "sent", updatedAt: at, txId: txIdAt(MOCK_TREASURY, from + PAYOUT_MS) };
}

const chainStatus = (s: ClaimStatus): OwnedAsset["status"] => (s === "confirmed" ? "owned" : s === "failed" ? "failed" : "minting");

// ------------------------------------------------------------- the "endpoints"

/** The catalogue is fixed data: it reads the same on the server (at build) as in the browser. */
export async function catalogue(): Promise<readonly HederaAsset[]> {
  return MOCK_CATALOGUE;
}

export async function asset(assetId: string): Promise<HederaAsset | null> {
  return MOCK_CATALOGUE.find((a) => a.id === assetId) ?? null;
}

export async function shelf(): Promise<HederaShelf> {
  return { assets: MOCK_CATALOGUE, bundles: MOCK_BUNDLES, seasons: MOCK_SEASON_ORDER, families: MOCK_FAMILIES };
}

export async function bundle(bundleId: string): Promise<HederaBundle | null> {
  return MOCK_BUNDLES.find((b) => b.id === bundleId) ?? null;
}

/** The mock's player always has a game account; only `?mock=down` stops the section. */
export async function access(): Promise<HederaAccess> {
  await latency();
  return { up: scenario() !== "down", needsGame: false };
}

/** Whether the linked wallet has associated a collection, as the chain would record it. */
export async function associated(tokenId: string): Promise<boolean | null> {
  const state = read();
  return state.link ? (state.associated[state.link.accountId] ?? []).includes(tokenId) : null;
}

export async function walletLink(): Promise<WalletLink | null> {
  await latency();
  return read().link;
}

export async function linkChallenge(): Promise<string> {
  await latency();
  up();
  const state = read();
  state.challenge = `Beyond Service wallet link ${id("ch")}`;
  write(state);
  return state.challenge;
}

/** The signature a mock wallet gives for a challenge; the backend checks it. */
export const mockSignature = (challenge: string) => `sig:${challenge}`;

/** Verify: the signature must answer the challenge just issued; then the wallet is linked. */
export async function link(account: PendingLink, signature: string): Promise<WalletLink> {
  await latency();
  up();
  const state = read();
  if (!state.challenge || signature !== mockSignature(state.challenge)) throw new ApiError(401, "The signature doesn't match the challenge");
  const linked: WalletLink = { accountId: account.accountId, provider: account.provider, autoAssociation: account.autoAssociation, linkedAt: new Date().toISOString() };
  state.link = linked;
  state.challenge = null;
  state.balances[linked.accountId] ??= OPENING_BALANCE[linked.provider === "magic" ? "magic" : "hashpack"];
  state.associated[linked.accountId] ??= linked.autoAssociation ? Object.values(MOCK_COLLECTIONS) : [];
  write(state);
  return linked;
}

export async function unlink(): Promise<void> {
  await latency();
  const state = read();
  state.link = null;
  write(state);
}

export async function holdings(): Promise<HederaHoldings> {
  await latency();
  up();
  const state = read();
  const account = linked(state).accountId;
  const now = Date.now();
  const assets: OwnedAsset[] = [MOCK_PAST_HOLDING];
  // What the store sells is paid on NOWPayments' page, from any wallet, so it isn't taken off this one.
  let hbar = state.balances[account] ?? 0;

  state.claims
    .filter((c) => c.accountId === account)
    .forEach((c, i) => {
      const status = claimStatus(c, now);
      assets.push({ assetId: c.assetId, tokenId: tokenOf(c.assetId), serial: status === "confirmed" ? 101 + i : null, status: chainStatus(status), via: "claim", acquiredAt: c.createdAt, snapshot: MOCK_TROPHIES.find((t) => t.id === c.assetId) });
    });
  for (const o of state.orders) {
    const order = toOrder(o, now);
    if (o.accountId !== account || (order.status !== "paid" && order.status !== "minted")) continue;
    for (const assetId of itemIds(o.item)) {
      const serial = order.mints.find((m) => m.assetId === assetId)?.serial;
      assets.push({ assetId, tokenId: tokenOf(assetId), serial: serial ? Number(serial) : null, status: serial ? "owned" : "minting", via: "purchase", acquiredAt: o.paidAt ?? o.createdAt });
    }
  }
  // A payout lands in the wallet that was linked when it went out.
  const linkedAt = Date.parse(linked(state).linkedAt);
  for (const p of state.prizes.map((p) => toPrize(p, state, now))) {
    if (p.status === "sent" && Date.parse(p.updatedAt) >= linkedAt) hbar += p.hbar;
  }

  const earned = MOCK_TROPHIES.filter((t) => !assets.some((a) => a.assetId === t.id && a.status !== "failed"));
  return { hbar: Math.round(hbar * 100) / 100, assets, earned, associated: state.associated[account] ?? [] };
}

const tokenOf = (assetId: string) => [...MOCK_CATALOGUE, ...MOCK_TROPHIES].find((a) => a.id === assetId)?.tokenId ?? MOCK_COLLECTIONS.skin;

/** The wallet's association, as the chain would record it (called by the mock wallet). */
export function recordAssociation(accountId: string, tokenIds: readonly string[]) {
  const state = read();
  state.associated[accountId] = [...new Set([...(state.associated[accountId] ?? []), ...tokenIds])];
  write(state);
}

export async function requestClaim(assetId: string): Promise<ClaimJob> {
  await latency();
  up();
  const state = read();
  const account = linked(state).accountId;
  const asset = [...MOCK_CATALOGUE, ...MOCK_TROPHIES].find((a) => a.id === assetId);
  if (!asset || asset.access === "sale") throw new ApiError(404, "Not a free exclusive");
  if (!(state.associated[account] ?? []).includes(asset.tokenId)) throw new ApiError(409, "The wallet hasn't associated this collection");
  const now = Date.now();
  // One claim per player per exclusive (the idempotency key): asking again returns it, unless it failed.
  const earlier = state.claims.find((c) => c.accountId === account && c.assetId === assetId && claimStatus(c, now) !== "failed");
  if (earlier) return toClaim(earlier, now);
  const claim: StoredClaim = { id: id("clm"), assetId, status: "queued", txId: null, createdAt: new Date(now).toISOString(), accountId: account, fails: scenario() === "mintfail" };
  state.claims.push(claim);
  write(state);
  return toClaim(claim, now);
}

export async function claim(claimId: string): Promise<ClaimJob> {
  await latency();
  const found = read().claims.find((c) => c.id === claimId);
  if (!found) throw new ApiError(404, "No such claim");
  return toClaim(found, Date.now());
}

export async function createOrder(item: PaymentItem, fiat: HederaOrder["fiat"]): Promise<string> {
  await latency();
  up();
  const state = read();
  const account = linked(state).accountId;
  const now = Date.now();
  // As the API should: each exclusive on sale and its window open, and none of them in the wallet already.
  const wanted = item.kind === "asset" ? [item.assetId] : item.kind === "bundle" ? bundleAssets(item.bundleId, now) : [];
  for (const assetId of wanted) {
    const asset = MOCK_CATALOGUE.find((a) => a.id === assetId);
    const closed = asset?.saleEndsAt ? Date.parse(asset.saleEndsAt) < now : false;
    if (!asset || asset.access !== "sale" || asset.supply?.remaining === 0 || closed) throw new ApiError(400, "Item is not available in the store");
    if (bought(state, account, now).has(assetId)) throw new ApiError(400, "Already in the wallet");
  }
  const order: StoredOrder = {
    id: id("hso"),
    item,
    fiat,
    hbar: quoteHbar(fiat),
    createdAt: new Date(now).toISOString(),
    accountId: account,
    opened: false,
    paidAt: null,
    payFails: false,
    mintFails: scenario() === "mintfail" || scenario() === "refunded",
    refunds: scenario() === "refunded",
  };
  state.orders.push(order);
  write(state);
  return order.id;
}

/** There is no payment page to show: the player is sent straight back, paid - or not, as `?mock=` asks. */
export async function payOrder(orderId: string, callbackUrl: string): Promise<string> {
  await latency();
  up();
  const state = read();
  const found = state.orders.find((o) => o.id === orderId);
  if (!found) throw new ApiError(404, "No such order");
  const now = Date.now();
  if (toOrder(found, now).status !== "awaiting") throw new ApiError(400, "This order is already paid");
  found.opened = true;
  found.payFails = scenario() === "payfail";
  found.paidAt = scenario() === "unpaid" ? null : new Date(now).toISOString();
  write(state);
  return callbackUrl;
}

/** A bundle's exclusives, refused when the bundle is gone or its own window has closed. */
function bundleAssets(bundleId: string, now: number): readonly string[] {
  const found = MOCK_BUNDLES.find((b) => b.id === bundleId);
  if (!found || (found.saleEndsAt && Date.parse(found.saleEndsAt) < now)) throw new ApiError(400, "Bundle is not available in the store");
  return found.assetIds;
}

/** The exclusives a player has paid for, alone or in a bundle, that didn't fail to arrive. */
function bought(state: State, account: string, now: number): Set<string> {
  const paid = state.orders.filter((o) => o.accountId === account && ["paid", "minted"].includes(toOrder(o, now).status));
  return new Set(paid.flatMap((o) => itemIds(o.item)));
}

export async function order(orderId: string): Promise<HederaOrder> {
  await latency();
  const found = read().orders.find((o) => o.id === orderId);
  if (!found) throw new ApiError(404, "No such order");
  return toOrder(found, Date.now());
}

export async function orders(): Promise<HederaOrderSummary[]> {
  await latency();
  const now = Date.now();
  return read()
    .orders.map((o): HederaOrderSummary => {
      const { id, ref, fiat, status, createdAt, item } = toOrder(o, now);
      return { id, ref, fiat, status, createdAt, name: item.name };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * THE SAMPLE PRIZES SIT ON THE LIVE TOURNAMENTS: each takes the name, slug and
 * region of one the API lists (in turn), so its VIEW TOURNAMENT opens a real
 * page (2026-11-23). With none listed, or the API down, they keep their own
 * invented ones. Read once per page load.
 */
let liveTournaments: Promise<{ slug: string; title: string; region: string | null }[]> | null = null;
function onLiveTournaments(): Promise<{ slug: string; title: string; region: string | null }[]> {
  liveTournaments ??= apiGet(
    "/v1/tournaments",
    z.array(z.object({ slug: z.string(), title: z.string(), region: z.object({ name: z.string() }).nullish() })),
  )
    .then((list) => list.map((t) => ({ slug: t.slug, title: t.title, region: t.region?.name ?? null })))
    .catch(() => []);
  return liveTournaments;
}

async function playerPrizes(state: State, now: number): Promise<HederaPrize[]> {
  const live = await onLiveTournaments();
  return state.prizes.map((stored, i) => {
    const p = toPrize(stored, state, now);
    const t = live.length ? live[i % live.length] : null;
    return t ? { ...p, tournament: t.title, tournamentSlug: t.slug, region: t.region ?? p.region } : p;
  });
}

export async function prizes(): Promise<HederaPrize[]> {
  await latency();
  return playerPrizes(read(), Date.now());
}

export async function submitIdentity(prizeId: string, check: IdentityCheck): Promise<HederaPrize> {
  await latency();
  if (!check.fullName.trim() || !check.dateOfBirth || !check.idNumber.trim()) throw new ApiError(400, "Every field is needed");
  // The pictures are checked, not kept: the mock's state lives in this browser's storage.
  if (!check.front || (ID_BACK[check.idType] === "required" && !check.back)) throw new ApiError(400, "The ID's pictures are needed");
  const state = read();
  const found = state.prizes.find((p) => p.id === prizeId);
  if (!found) throw new ApiError(404, "No such prize");
  if (found.status !== "verify" && found.status !== "resubmit") throw new ApiError(409, "This prize isn't waiting for an identity check");
  found.status = "reviewing";
  delete found.identityNote;
  found.updatedAt = new Date().toISOString();
  write(state);
  return toPrize(found, state, Date.now());
}

/**
 * What the website backend would tell the player about their prizes, in the
 * bell (the team, 2026-11-23: an identity check is asked for by email and in
 * the app). Worked out from the prizes; the words are the backend's to write.
 */
export async function notices(): Promise<PlayerNotification[]> {
  await latency();
  const state = read();
  const now = Date.now();
  const hbar = (n: number) => `${n.toLocaleString("en-NG")} HBAR`;
  const rows: PlayerNotification[] = [];
  for (const p of await playerPrizes(state, now)) {
    const href = `/hedera/prize?id=${encodeURIComponent(p.id)}`;
    const add = (key: string, title: string, body: string) => {
      const id = `hedera-${p.id}-${key}`;
      rows.push({ id, title, body, read: state.noticesRead.includes(id), sentAt: p.updatedAt, href });
    };
    if (p.status === "verify")
      add("verify", "Confirm it's you to get your prize", `Your ${hbar(p.hbar)} prize from ${p.tournament} is waiting for a quick identity check.`);
    else if (p.status === "resubmit")
      add(`resubmit-${p.updatedAt}`, "We couldn't confirm your ID", `Your ${hbar(p.hbar)} prize from ${p.tournament} is waiting. ${p.identityNote ?? ""}`.trim());
    else if (p.status === "pending" && p.needsIdentity)
      add("verified", "Your ID is confirmed", `Your ${hbar(p.hbar)} prize from ${p.tournament} is waiting for our team's approval.`);
    else if (p.status === "sent") add("sent", "Your HBAR prize was sent", `${hbar(p.hbar)} from ${p.tournament} went to your linked wallet.`);
  }
  return rows.sort((a, b) => b.sentAt.localeCompare(a.sentAt));
}

export async function readNotices(ids: readonly string[]): Promise<void> {
  const state = read();
  state.noticesRead = [...new Set([...state.noticesRead, ...ids])];
  write(state);
}

/** The HBAR checkout discount, in percent: the admin's Treasury setting. */
export async function hbarDiscountPct(): Promise<number> {
  return MOCK_HBAR_DISCOUNT_PCT;
}

export async function activity(): Promise<HederaActivity[]> {
  await latency();
  const state = read();
  const now = Date.now();
  const name = (assetId: string) => [...MOCK_CATALOGUE, ...MOCK_TROPHIES].find((a) => a.id === assetId)?.name ?? assetId;
  const rows: HederaActivity[] = [];

  for (const c of state.claims) {
    const job = toClaim(c, now);
    if (job.status === "confirmed") rows.push({ id: c.id, kind: "claim", title: name(c.assetId), hbar: null, at: c.createdAt, txId: job.txId, href: null });
  }
  for (const o of state.orders) {
    const view = toOrder(o, now);
    if (!view.paidAt) continue;
    const txId = view.mints.find((m) => m.txId)?.txId ?? null;
    rows.push({ id: o.id, kind: "purchase", title: o.item.name, hbar: -o.hbar, at: view.paidAt, txId, href: { kind: "order", id: o.id } });
    if (view.refund) {
      // As the API writes it: the amount with its currency.
      rows.push({ id: `${o.id}-refund`, kind: "refund", title: `Refund — ${view.ref}`, hbar: null, amountText: `+${view.refund.amount} hbar`, at: view.refund.at ?? view.paidAt, txId: view.refund.txId, href: { kind: "order", id: o.id } });
    }
  }
  for (const p of state.prizes.map((p) => toPrize(p, state, now))) {
    if (p.status === "sent") rows.push({ id: p.id, kind: "payout", title: p.tournament, hbar: p.hbar, at: p.updatedAt, txId: p.txId, href: { kind: "prize", id: p.id } });
  }
  return rows.sort((a, b) => b.at.localeCompare(a.at));
}
