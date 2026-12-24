export type AssetFamily = string;

export type HederaFamily = { id: AssetFamily; name: string; purchasable: boolean };

export type AssetRarity = "common" | "rare" | "epic" | "legendary" | "mythic";

export const ASSET_RARITIES = ["common", "rare", "epic", "legendary", "mythic"] as const satisfies readonly AssetRarity[];
export const EXCLUSIVE_RARITIES: readonly AssetRarity[] = ["epic", "legendary", "mythic"];

export type FiatPrice = { amount: number; currency: "NGN" | "USD" };

export type HederaSeason = { id: string; name: string };

export type HederaAsset = {
  id: string;
  name: string;
  description: string;
  family: AssetFamily;
  familyName: string;
  rarity: AssetRarity;
  image: string;
  imageAlt: string;
  games: string[];
  access: "sale" | "free" | "earned";
  grantNote?: string | null;
  price: FiatPrice | null;
  supply: { total: number; remaining: number } | null;
  saleEndsAt: string | null;
  tokenId: string;
  hbarEstimate?: number | null;
  alreadyClaimed?: boolean;
  season: HederaSeason | null;
};

export type HederaBundle = {
  id: string;
  name: string;
  description: string;
  image: string | null;
  imageAlt: string;
  season: HederaSeason | null;
  assetIds: readonly string[];
  price: FiatPrice;
  saleEndsAt: string | null;
  hbarEstimate?: number | null;
  status?: BundleStatus;
  items?: readonly HederaAsset[];
};

export type BundleStatus = "on_store" | "sold_out" | "scheduled" | "ended";
export const BUNDLE_STATUSES: readonly BundleStatus[] = ["on_store", "sold_out", "scheduled", "ended"];

export type HederaShelf = {
  assets: readonly HederaAsset[];
  bundles: readonly HederaBundle[];
  seasons: readonly HederaSeason[];
  families: readonly HederaFamily[];
};

export type WalletProvider = "hashpack" | "magic";

export type WalletLink = {
  accountId: string;
  provider: WalletProvider | "other";
  linkedAt: string;
  autoAssociation: boolean;
};

export type PendingLink = Omit<WalletLink, "linkedAt"> & { publicKey?: string };

export type ChainStatus = "minting" | "owned" | "failed";

export type OwnedAsset = {
  assetId: string;
  tokenId: string;
  serial: number | null;
  status: ChainStatus;
  via: "claim" | "purchase";
  acquiredAt: string;
  snapshot?: OwnedSnapshot;
};

export type OwnedSnapshot = Pick<HederaAsset, "name" | "image" | "family" | "familyName" | "rarity" | "access" | "season">;

export type HederaHoldings = {
  hbar: number;
  assets: OwnedAsset[];
  earned: HederaAsset[];
  associated: string[];
};

export type ClaimStatus = "queued" | "submitted" | "confirmed" | "failed";

export type ClaimJob = {
  id: string;
  assetId: string;
  status: ClaimStatus;
  txId: string | null;
  createdAt: string;
};

export type PaymentItem =
  | { kind: "asset"; assetId: string; name: string }
  | { kind: "bundle"; bundleId: string; name: string; items: readonly { assetId: string; name: string }[] }
  | { kind: "order"; orderId: string; name: string };

export type OrderStatus = "awaiting" | "paid" | "minted" | "failed" | "refunded";

export type OrderPayment = {
  failed: boolean;
  asked: number | null;
  received: number | null;
  currency: string;
};

export type OrderMint = { assetId: string; serial: string | null; txId: string | null };

export type OrderRefund = {
  amount: number | null;
  currency: string;
  txId: string | null;
  note: string | null;
  at: string | null;
};

export type HederaOrder = {
  id: string;
  ref: string;
  item: PaymentItem;
  fiat: FiatPrice;
  status: OrderStatus;
  payment: OrderPayment | null;
  mints: readonly OrderMint[];
  refund: OrderRefund | null;
  paidAt: string | null;
  createdAt: string;
};

export type HederaOrderSummary = Pick<HederaOrder, "id" | "ref" | "fiat" | "status" | "createdAt"> & { name: string | null };

export type PrizeStatus = "verify" | "reviewing" | "resubmit" | "pending" | "sent" | "failed";

export type HederaPrize = {
  id: string;
  tournament: string;
  tournamentSlug: string | null;
  region: string | null;
  startedAt: string | null;
  endedAt: string | null;
  players: number | null;
  place: number;
  hbar: number;
  needsIdentity: boolean;
  status: PrizeStatus;
  identityNote?: string;
  txId: string | null;
  updatedAt: string;
};

export type IdType = "nin" | "passport" | "drivers" | "voters";

export type IdentityCheck = { fullName: string; dateOfBirth: string; idType: IdType; idNumber: string; front: File; back: File | null };

export type ActivityKind = "purchase" | "claim" | "payout" | "refund";

export type HederaActivity = {
  id: string;
  kind: ActivityKind;
  title: string;
  hbar: number | null;
  amountText?: string;
  at: string;
  txId: string | null;
  href: { kind: "order" | "prize"; id: string } | null;
};

export type HederaAccess = { up: boolean; needsGame: boolean };

export type TournamentPrizeType = "cash" | "hbar" | "both";
