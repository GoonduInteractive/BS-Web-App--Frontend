/**
 * The Hedera section's contracts, after Sophia's "Hedera on the Website (v2
 * Scope)" (2026-11-09). Live, `lib/api/hedera-live.ts` maps the API's
 * `/v1/hedera/*` replies onto these; in mock mode `lib/api/hedera-mock.ts`
 * serves them. The screens only ever see these shapes.
 *
 * WHO OWNS WHAT (the doc's table): the asset catalogue is the game backend's,
 * the wallet link the website backend's, ownership, mints, payments and
 * payouts the Hedera service's. Seeds never touch Hedera, and Seeds and HBAR
 * never convert into each other.
 */

/**
 * A family's slug, "skin" or "trophy". The set is open (the backend,
 * 2026-12-15): a family exists once the admin makes its collection, so it is
 * read from the API (`HederaFamily`) and never listed here.
 */
export type AssetFamily = string;

/** A family as the admin named it. `purchasable` false: earned in the game (Trophy Cards), never on the store. */
export type HederaFamily = { id: AssetFamily; name: string; purchasable: boolean };

export type AssetRarity = "common" | "rare" | "epic" | "legendary" | "mythic";

/**
 * Every rarity the site can draw. An exclusive is Epic, Legendary or Mythic
 * (the backend, 2026-12-15); Common and Rare are only for items made before
 * that rule, so the filters offer `EXCLUSIVE_RARITIES` alone.
 */
export const ASSET_RARITIES = ["common", "rare", "epic", "legendary", "mythic"] as const satisfies readonly AssetRarity[];
export const EXCLUSIVE_RARITIES: readonly AssetRarity[] = ["epic", "legendary", "mythic"];

/** A price as the game store sets it: naira or US dollars. HBAR is only ever a quote of it. */
export type FiatPrice = { amount: number; currency: "NGN" | "USD" };

/**
 * A season tag: the release an exclusive or a bundle came out in, such as
 * "Christmas 2026" (the team, 2026-12-08: "filter based on what type or what
 * season that particular skin or weapon or character was released"). The
 * admin keeps one list of them and picks from it, so a release is always
 * tagged the same way. The type is the family.
 */
export type HederaSeason = { id: string; name: string };

/** One Hedera exclusive from the game's catalogue (asset IDs are stable across Goondu games). */
export type HederaAsset = {
  id: string;
  name: string;
  description: string;
  family: AssetFamily;
  /** The family as the admin named it: "Skins", "Trophies". */
  familyName: string;
  rarity: AssetRarity;
  image: string;
  imageAlt: string;
  /** The Goondu games that recognise it. */
  games: string[];
  /**
   * Sold in the game store, free to every player who links a wallet, or
   * earned in the game (a trophy): never on the store, claimed by the player
   * it was awarded to.
   */
  access: "sale" | "free" | "earned";
  /** A trophy: why it was awarded ("Won Lagos Weekly Clash"), when the game said. */
  grantNote?: string | null;
  /** Null for one that isn't sold. */
  price: FiatPrice | null;
  /** A limited edition's size and what's left; null when unlimited. */
  supply: { total: number; remaining: number } | null;
  /** ISO instant a limited-time sale ends; null when it doesn't. */
  saleEndsAt: string | null;
  /** Its HTS token (one collection per family). */
  tokenId: string;
  /** Live: the backend's HBAR estimate for the price (the checkout quotes exactly). The mock works its own out. */
  hbarEstimate?: number | null;
  /** Live: this player has already claimed this free exclusive (it may still be on its way to the wallet). */
  alreadyClaimed?: boolean;
  /** The release it came out in; null when it has no season tag. */
  season: HederaSeason | null;
};

/**
 * A bundle (Glory, 2026-12-08): exclusives on sale, grouped under a name the
 * admin gives it and sold at a price the admin sets. Its items are still sold
 * one by one as well. It is bought whole, so a player who already holds one
 * of its items buys the others on their own.
 */
export type HederaBundle = {
  id: string;
  name: string;
  description: string;
  /** The admin's cover. Null: the items' own pictures stand in. */
  image: string | null;
  imageAlt: string;
  season: HederaSeason | null;
  /** Its exclusives, in the admin's order. */
  assetIds: readonly string[];
  price: FiatPrice;
  /** ISO instant the bundle's sale ends; null when it doesn't. */
  saleEndsAt: string | null;
  /** Live: the backend's HBAR estimate for the price. The mock works its own out. */
  hbarEstimate?: number | null;
  /** Live: the API's word on it (StoreBundleDto). The mock works it out from the items. */
  status?: BundleStatus;
  /** Live: its items as the bundle itself carries them, so one the shelf doesn't list still shows. */
  items?: readonly HederaAsset[];
};

/** A bundle's state on the store, as the API reports it. */
export type BundleStatus = "on_store" | "sold_out" | "scheduled" | "ended";
export const BUNDLE_STATUSES: readonly BundleStatus[] = ["on_store", "sold_out", "scheduled", "ended"];

/** The store's shelf: the exclusives, the bundles and the season tags in use, newest season first, with every family there is. */
export type HederaShelf = {
  assets: readonly HederaAsset[];
  bundles: readonly HederaBundle[];
  seasons: readonly HederaSeason[];
  families: readonly HederaFamily[];
};

/**
 * The two wallet providers (the PM, 2026-12-01): HashPack, or Magic - an
 * embedded wallet behind an email or Google sign-in. A player may already
 * have a wallet with either, and a new wallet is made with Magic.
 */
export type WalletProvider = "hashpack" | "magic";

/** The player's verified wallet, stored on their community account. */
export type WalletLink = {
  /** Hedera account ID, `0.0.x`. Public on the network. */
  accountId: string;
  /**
   * Who holds the keys, and so who signs for this account: the link, a
   * collection's approval. `other`: a wallet the backend linked that is neither (the API
   * allows it); it signs through WalletConnect, as HashPack does.
   */
  provider: WalletProvider | "other";
  linkedAt: string;
  /** Magic wallets are made with automatic token association on. */
  autoAssociation: boolean;
};

/**
 * The account a wallet answered with, waiting for the player to say it's
 * theirs; the challenge is signed after that. `publicKey`: the key the wallet
 * reports, which the backend needs for a fresh Magic account the Mirror Node
 * doesn't know yet.
 */
export type PendingLink = Omit<WalletLink, "linkedAt"> & { publicKey?: string };

export type ChainStatus = "minting" | "owned" | "failed";

/** An exclusive in the player's wallet, as the Hedera service's ownership table has it. */
export type OwnedAsset = {
  assetId: string;
  tokenId: string;
  /** The NFT's serial number; null until minted. */
  serial: number | null;
  status: ChainStatus;
  via: "claim" | "purchase";
  acquiredAt: string;
  /**
   * The wallet's own record of it (the API's owned exclusive), so it stays on
   * My Hedera Assets once the store stops listing it: a season over, a sale
   * closed. Absent when the record doesn't say enough to show it.
   */
  snapshot?: OwnedSnapshot;
};

/** Enough to draw an owned exclusive the store no longer lists. `image` is empty when there is none. */
export type OwnedSnapshot = Pick<HederaAsset, "name" | "image" | "family" | "familyName" | "rarity" | "access" | "season">;

/** What the linked wallet holds, read from the Mirror Node through the Hedera service. */
export type HederaHoldings = {
  hbar: number;
  assets: OwnedAsset[];
  /** Trophies this player has been awarded and not claimed yet. Not in the store's catalogue, so they come whole. */
  earned: HederaAsset[];
  /** Collections the wallet has associated (an embedded wallet associates automatically). */
  associated: string[];
};

/** The mint queue's statuses for one claim. */
export type ClaimStatus = "queued" | "submitted" | "confirmed" | "failed";

export type ClaimJob = {
  id: string;
  assetId: string;
  status: ClaimStatus;
  txId: string | null;
  createdAt: string;
};

/** What a payment is for: an exclusive, a bundle of them, or (the mock only) an order from the merch or comics checkout. */
export type PaymentItem =
  | { kind: "asset"; assetId: string; name: string }
  /** `items`: the bundle's exclusives as they were when bought. */
  | { kind: "bundle"; bundleId: string; name: string; items: readonly { assetId: string; name: string }[] }
  | { kind: "order"; orderId: string; name: string };

/**
 * Where a game store order stands, in the API's own steps: `awaiting` until
 * NOWPayments confirms the payment, `paid` while the NFTs mint, `minted` once
 * every one of them has.
 */
export type OrderStatus = "awaiting" | "paid" | "minted" | "failed" | "refunded";

/** The payment behind an order, as NOWPayments has it. Null on the order until the player has opened the payment page. */
export type OrderPayment = {
  /** The payment itself failed, so the player can try again. */
  failed: boolean;
  /** What NOWPayments asked for, and what arrived, in `currency` ("HBAR"). */
  asked: number | null;
  received: number | null;
  currency: string;
};

/** One of an order's NFTs. No `txId`: not minted yet. */
export type OrderMint = { assetId: string; serial: string | null; txId: string | null };

/**
 * The money sent back on a refunded order (the backend, 2026-12-17). Goondu's
 * team sends it by hand and records it, so there's nothing here to wait for.
 */
export type OrderRefund = {
  /** What was sent back, in `currency` ("HBAR"); null if the API's figure can't be read. */
  amount: number | null;
  currency: string;
  /** Null when the team recorded none. */
  txId: string | null;
  /** Why, in the team's words. */
  note: string | null;
  at: string | null;
};

/**
 * A game store order (the backend, 2026-12-15): placed for one exclusive or
 * one bundle, paid in HBAR on NOWPayments' page as merch is, then minted to the
 * linked wallet, one NFT per item.
 */
export type HederaOrder = {
  id: string;
  /** The reference people read, "HO-35". */
  ref: string;
  item: PaymentItem;
  fiat: FiatPrice;
  status: OrderStatus;
  payment: OrderPayment | null;
  mints: readonly OrderMint[];
  /** Only on a refunded order. */
  refund: OrderRefund | null;
  /** Null until paid: what tells a payment that failed from a mint that did. */
  paidAt: string | null;
  createdAt: string;
};

/** An order in the player's history. `name` is null once the store no longer lists its item. */
export type HederaOrderSummary = Pick<HederaOrder, "id" | "ref" | "fiat" | "status" | "createdAt"> & { name: string | null };

/**
 * Where a prize stands, as the player sees it. Above the identity-check
 * threshold it goes `verify` (send your ID) → `reviewing` (the team checks it)
 * → `pending`, or back to `resubmit` with the team's note; every prize then
 * waits for an admin's approval, and is `sent` or `failed` (the team,
 * 2026-11-23: the KYC flow).
 */
export type PrizeStatus = "verify" | "reviewing" | "resubmit" | "pending" | "sent" | "failed";

/** A tournament prize paid in HBAR. Every payout waits for an admin. */
export type HederaPrize = {
  id: string;
  /** The tournament as it was played: the prize page shows it whole, not just the receipt. */
  tournament: string;
  /** Null when the backend doesn't say which tournament page it was: no link is drawn. */
  tournamentSlug: string | null;
  region: string | null;
  startedAt: string | null;
  endedAt: string | null;
  players: number | null;
  place: number;
  hbar: number;
  /** Above the identity-check threshold. */
  needsIdentity: boolean;
  status: PrizeStatus;
  /** What the team asked the player to fix, when it sent the identity check back. */
  identityNote?: string;
  txId: string | null;
  updatedAt: string;
};

export type IdType = "nin" | "passport" | "drivers" | "voters";

/**
 * What the identity check asks for, above the threshold: the details as
 * typed, and pictures of the ID itself (the team, 2026-12-08: typed details
 * alone aren't enough). `back` is null when the ID type doesn't ask for one
 * (`ID_BACK` in `lib/hedera/id-picture.ts`).
 */
export type IdentityCheck = { fullName: string; dateOfBirth: string; idType: IdType; idNumber: string; front: File; back: File | null };

export type ActivityKind = "purchase" | "claim" | "payout" | "refund";

export type HederaActivity = {
  id: string;
  kind: ActivityKind;
  title: string;
  /** HBAR in (payout, refund) or out (purchase); null for a free claim. */
  hbar: number | null;
  /** The amount as the API wrote it, currency and all ("+1.5 hbar"), when it isn't a plain HBAR figure: a refund's. Printed as it is. */
  amountText?: string;
  at: string;
  txId: string | null;
  /** Where the screen links: the order, the prize, or nothing. */
  href: { kind: "order" | "prize"; id: string } | null;
};

/**
 * Whether the player can use the section right now. `needsGame`: the API
 * answers every Hedera call with "No game profile linked" until the player
 * connects their Beyond Service game account on the profile.
 */
export type HederaAccess = { up: boolean; needsGame: boolean };

/** How a tournament pays, set per tournament by an admin. */
export type TournamentPrizeType = "cash" | "hbar" | "both";
