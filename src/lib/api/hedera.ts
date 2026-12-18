import { HEDERA_LIVE, HEDERA_NETWORK } from "@/lib/hedera/mode";
import type {
  ClaimJob,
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
  PaymentItem,
  PendingLink,
  TournamentPrizeType,
  WalletLink,
} from "@/types/hedera";
import type { PlayerNotification } from "@/types/seeds";
import type { Tournament } from "@/types/tournament";

import { MOCK_HBAR_PRIZES, mockPrizeType, quoteHbar } from "./hedera-mock-data";

/**
 * The Hedera section's data, the one door the screens use. Live
 * (`NEXT_PUBLIC_HEDERA_MODE=live`) every call goes to the website backend's
 * `/v1/hedera/*` through `hedera-live.ts`; in mock mode to the in-browser mock
 * (`hedera-mock.ts`). The mode is inlined at build, so a live bundle carries
 * no mock backend and a mock bundle no live one.
 *
 * Live, everything is one player's, the store included (the API has no
 * anonymous store), and read in the browser.
 */

/** What either back end answers. Each module is checked against it. */
type Backend = {
  catalogue(): Promise<readonly HederaAsset[]>;
  asset(assetId: string): Promise<HederaAsset | null>;
  shelf(): Promise<HederaShelf>;
  bundle(bundleId: string): Promise<HederaBundle | null>;
  access(): Promise<HederaAccess>;
  walletLink(): Promise<WalletLink | null>;
  linkChallenge(): Promise<string>;
  link(account: PendingLink, signature: string): Promise<WalletLink>;
  unlink(): Promise<void>;
  holdings(): Promise<HederaHoldings>;
  associated(tokenId: string): Promise<boolean | null>;
  requestClaim(assetId: string): Promise<ClaimJob>;
  claim(claimId: string): Promise<ClaimJob>;
  createOrder(item: PaymentItem, fiat: HederaOrder["fiat"]): Promise<string>;
  payOrder(orderId: string, callbackUrl: string): Promise<string>;
  order(orderId: string): Promise<HederaOrder>;
  orders(): Promise<HederaOrderSummary[]>;
  prizes(): Promise<HederaPrize[]>;
  submitIdentity(prizeId: string, check: IdentityCheck): Promise<HederaPrize>;
  activity(): Promise<HederaActivity[]>;
  notices(): Promise<PlayerNotification[]>;
  readNotices(ids: readonly string[]): Promise<void>;
  hbarDiscountPct(): Promise<number>;
};

const backend = (): Promise<Backend> => (HEDERA_LIVE ? import("./hedera-live") : import("./hedera-mock"));

// ------------------------------------------------------------------ the store

/** GET /v1/hedera/store - the game store's exclusives, for sale and free to claim. Live: [] on the server. */
export const getCatalogue = async (): Promise<readonly HederaAsset[]> => (await backend()).catalogue();

/** GET /v1/hedera/store/{asset_id}. Live: null on the server. */
export const getAsset = async (assetId: string): Promise<HederaAsset | null> => (await backend()).asset(assetId);

/**
 * GET /v1/hedera/store again, whole - the exclusives with the bundles and the
 * season tags - and GET /v1/hedera/families. Live: empty on the server.
 */
export const getShelf = async (): Promise<HederaShelf> => (await backend()).shelf();

/** One bundle, off the shelf. Live: null on the server. */
export const getBundle = async (bundleId: string): Promise<HederaBundle | null> => (await backend()).bundle(bundleId);

/** The store's HBAR figure for a price, an exclusive's or a bundle's: the backend's estimate live, worked out from the mock rate otherwise. */
export const estimateHbar = (priced: Pick<HederaAsset, "price" | "hbarEstimate">): number | null =>
  priced.hbarEstimate !== undefined ? priced.hbarEstimate : priced.price ? quoteHbar(priced.price) : null;

/**
 * A tournament's prize: cash, HBAR or both, with HBAR per place. It comes
 * with the tournament (`prize_paid_in`, `payout_hbar`, since 2026-12-05).
 * When the API doesn't say: none live, and in the mock the made-up one, so
 * the mock tournaments still show every kind.
 */
export function getTournamentPrize(tournament: Tournament): { type: TournamentPrizeType; hbar: readonly number[] } | null {
  if (tournament.prize) return tournament.prize;
  if (HEDERA_LIVE) return null;
  const type = mockPrizeType(tournament.slug);
  return { type, hbar: type === "cash" ? [] : MOCK_HBAR_PRIZES };
}

// ----------------------------------------------------- the signed-in player

/** GET /v1/hedera/hub - whether the section can be used: up, and the player has a game account. */
export const getHederaAccess = async (): Promise<HederaAccess> => (await backend()).access();

/** GET /v1/hedera/wallet - the linked wallet. Null when none. */
export const getWalletLink = async (): Promise<WalletLink | null> => (await backend()).walletLink();

/**
 * POST /v1/hedera/wallet/challenge - the message for the wallet to sign. Asked
 * for only once the player has said "this is my wallet", and signed at once:
 * it expires quickly, and a new one sets an already verified link back to
 * pending (the backend dev, 2026-12-04).
 */
export const createLinkChallenge = async (): Promise<string> => (await backend()).linkChallenge();

/** POST /v1/hedera/wallet/verify - the signed challenge: the wallet is linked. */
export const linkWallet = async (account: PendingLink, signature: string): Promise<WalletLink> => (await backend()).link(account, signature);

/** DELETE /v1/hedera/wallet - unlink. Exclusives stay in the wallet they were sent to. */
export const unlinkWallet = async (): Promise<void> => (await backend()).unlink();

/** GET /v1/hedera/wallet + /exclusives - HBAR and exclusives in the linked wallet, and the trophies waiting to be claimed. */
export const getHoldings = async (): Promise<HederaHoldings> => (await backend()).holdings();

/** GET /v1/hedera/wallet/association/{token_id} - null when the answer can't be read. */
export const isAssociated = async (tokenId: string): Promise<boolean | null> => (await backend()).associated(tokenId);

/** POST /v1/hedera/claims - claim a free exclusive, or a trophy the player was awarded. */
export const requestClaim = async (assetId: string): Promise<ClaimJob> => (await backend()).requestClaim(assetId);

/** Where a claim stands. Live, it's known by its exclusive: confirmed once it's in the wallet. */
export const getClaim = async (claimId: string): Promise<ClaimJob> => (await backend()).claim(claimId);

/** POST /v1/hedera/store/checkout - places the order, unpaid; its ID. */
export const createHbarOrder = async (item: PaymentItem, fiat: HederaOrder["fiat"]): Promise<string> =>
  (await backend()).createOrder(item, fiat);

/** POST /v1/payments/init (`hedera_order`) - NOWPayments' page for an unpaid order, which sends the player back to `callbackUrl`. */
export const payHbarOrder = async (orderId: string, callbackUrl: string): Promise<string> => (await backend()).payOrder(orderId, callbackUrl);

/** GET /v1/hedera/orders/{order_id} - polled while the payment is awaited and the NFTs mint. */
export const getHbarOrder = async (orderId: string): Promise<HederaOrder> => (await backend()).order(orderId);

/** GET /v1/hedera/payment-intents - the player's game store orders, newest first. */
export const getHbarOrders = async (): Promise<HederaOrderSummary[]> => (await backend()).orders();

/** GET /v1/hedera/prizes (+ each /prizes/{payout_id}) - the player's HBAR tournament prizes. */
export const getPrizes = async (): Promise<HederaPrize[]> => (await backend()).prizes();

/** POST /v1/hedera/prizes/{payout_id}/identity - the identity check, above the threshold. */
export const submitPrizeIdentity = async (prizeId: string, check: IdentityCheck): Promise<HederaPrize> =>
  (await backend()).submitIdentity(prizeId, check);

/** GET /v1/hedera/activity - purchases, claims, payouts and refunds. */
export const getHederaActivity = async (): Promise<HederaActivity[]> => (await backend()).activity();

/**
 * The player's Hedera notifications in the bell: the mock's, merged in by
 * `lib/api/notifications.ts`. Live they are ordinary rows in
 * `GET /v1/notifications`, so this is empty.
 */
export const getHederaNotices = async (): Promise<PlayerNotification[]> => (await backend()).notices();

export const readHederaNotices = async (ids: readonly string[]): Promise<void> => (await backend()).readNotices(ids);

/** The HBAR checkout discount for merch and comics orders, in percent. 0 offers none. */
export const getHbarDiscountPct = async (): Promise<number> => (await backend()).hbarDiscountPct();

// ------------------------------------------------------------------ links

/** A transaction, or an account, on HashScan. */
export function hashscanUrl(kind: "transaction" | "account" | "token", value: string): string {
  return `https://hashscan.io/${HEDERA_NETWORK}/${kind}/${encodeURIComponent(value)}`;
}
