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

export const getCatalogue = async (): Promise<readonly HederaAsset[]> => (await backend()).catalogue();

export const getAsset = async (assetId: string): Promise<HederaAsset | null> => (await backend()).asset(assetId);

export const getShelf = async (): Promise<HederaShelf> => (await backend()).shelf();

export const getBundle = async (bundleId: string): Promise<HederaBundle | null> => (await backend()).bundle(bundleId);

export const estimateHbar = (priced: Pick<HederaAsset, "price" | "hbarEstimate">): number | null =>
  priced.hbarEstimate !== undefined ? priced.hbarEstimate : priced.price ? quoteHbar(priced.price) : null;

export function getTournamentPrize(tournament: Tournament): { type: TournamentPrizeType; hbar: readonly number[] } | null {
  if (tournament.prize) return tournament.prize;
  if (HEDERA_LIVE) return null;
  const type = mockPrizeType(tournament.slug);
  return { type, hbar: type === "cash" ? [] : MOCK_HBAR_PRIZES };
}

export const getHederaAccess = async (): Promise<HederaAccess> => (await backend()).access();

export const getWalletLink = async (): Promise<WalletLink | null> => (await backend()).walletLink();

export const createLinkChallenge = async (): Promise<string> => (await backend()).linkChallenge();

export const linkWallet = async (account: PendingLink, signature: string): Promise<WalletLink> => (await backend()).link(account, signature);

export const unlinkWallet = async (): Promise<void> => (await backend()).unlink();

export const getHoldings = async (): Promise<HederaHoldings> => (await backend()).holdings();

export const isAssociated = async (tokenId: string): Promise<boolean | null> => (await backend()).associated(tokenId);

export const requestClaim = async (assetId: string): Promise<ClaimJob> => (await backend()).requestClaim(assetId);

export const getClaim = async (claimId: string): Promise<ClaimJob> => (await backend()).claim(claimId);

export const createHbarOrder = async (item: PaymentItem, fiat: HederaOrder["fiat"]): Promise<string> =>
  (await backend()).createOrder(item, fiat);

export const payHbarOrder = async (orderId: string, callbackUrl: string): Promise<string> => (await backend()).payOrder(orderId, callbackUrl);

export const getHbarOrder = async (orderId: string): Promise<HederaOrder> => (await backend()).order(orderId);

export const getHbarOrders = async (): Promise<HederaOrderSummary[]> => (await backend()).orders();

export const getPrizes = async (): Promise<HederaPrize[]> => (await backend()).prizes();

export const submitPrizeIdentity = async (prizeId: string, check: IdentityCheck): Promise<HederaPrize> =>
  (await backend()).submitIdentity(prizeId, check);

export const getHederaActivity = async (): Promise<HederaActivity[]> => (await backend()).activity();

export const getHederaNotices = async (): Promise<PlayerNotification[]> => (await backend()).notices();

export const readHederaNotices = async (ids: readonly string[]): Promise<void> => (await backend()).readNotices(ids);

export const getHbarDiscountPct = async (): Promise<number> => (await backend()).hbarDiscountPct();

export function hashscanUrl(kind: "transaction" | "account" | "token", value: string): string {
  return `https://hashscan.io/${HEDERA_NETWORK}/${kind}/${encodeURIComponent(value)}`;
}
