import type { FiatPrice, HederaAsset, HederaBundle, HederaFamily, HederaPrize, HederaSeason, OwnedAsset, TournamentPrizeType } from "@/types/hedera";

/**
 * THE MOCK'S FIXED DATA - NOT REAL, and only ever read while the Hedera
 * section runs on mocks (`lib/hedera/mode.ts`). Safe on the server: no
 * browser storage here, so the store's public pages are still built static.
 *
 * The exclusives are drawn from the cast the site already shows, with the
 * character art already in `public/assets/characters`; their names, prices
 * and editions are invented to exercise every state the doc asks for (on
 * sale, limited, limited time, sold out, free on wallet link). Leslie's asset
 * management doc replaces them.
 */

/** One collection per asset family (the doc), on testnet. */
export const MOCK_COLLECTIONS = { skin: "0.0.5104201", weapon: "0.0.5104202", character: "0.0.5104203", trophy: "0.0.5104204" } as const;

/** The families, as the admin's collections name them. Trophies are earned in the game, never sold. */
export const MOCK_FAMILIES: readonly HederaFamily[] = [
  { id: "skin", name: "Skins", purchasable: true },
  { id: "weapon", name: "Weapons", purchasable: true },
  { id: "character", name: "Characters", purchasable: true },
  { id: "trophy", name: "Trophies", purchasable: false },
];

/** The account mints and prizes come from. */
export const MOCK_TREASURY = "0.0.5104100";

/** A fixed rate for the estimates. Live, NOWPayments works out the HBAR on its page. */
export const MOCK_RATE = { NGN: 260, USD: 0.18 } as const;

/** A store price in HBAR, to two places. */
export function quoteHbar(price: FiatPrice): number {
  return Math.round((price.amount / MOCK_RATE[price.currency]) * 100) / 100;
}

const GAME = "Beyond Service: Trial of the Gods";

/** The season tags, newest first, as the admin's list keeps them. */
export const MOCK_SEASONS = {
  christmas: { id: "christmas-2026", name: "Christmas 2026" },
  newYam: { id: "new-yam-2026", name: "New Yam Festival 2026" },
  seasonOne: { id: "season-1", name: "Season 1" },
} as const satisfies Record<string, HederaSeason>;

export const MOCK_SEASON_ORDER: readonly HederaSeason[] = [MOCK_SEASONS.christmas, MOCK_SEASONS.newYam, MOCK_SEASONS.seasonOne];

/**
 * In every linked mock wallet: an exclusive bought during New Yam that the
 * store no longer lists, the way an item from a season that has ended drops
 * off the live store. My Hedera Assets draws it from the wallet's own record.
 */
export const MOCK_PAST_HOLDING: OwnedAsset = {
  assetId: "bs-skin-kaira-yam-queen",
  tokenId: MOCK_COLLECTIONS.skin,
  serial: 37,
  status: "owned",
  via: "purchase",
  acquiredAt: "2026-11-08T14:20:00.000Z",
  snapshot: { name: "Kaira: Yam Queen", image: "/assets/characters/Pose_01_Kaira_3D.png", family: "skin", familyName: "Skins", rarity: "epic", access: "sale", season: MOCK_SEASONS.newYam },
};

export const MOCK_CATALOGUE: readonly HederaAsset[] = [
  {
    id: "bs-skin-soma-ember",
    name: "Soma: Ember Robes",
    description: "Soma's robes, dyed in the colour of the shrine fires. A look for the arena, nothing more: it changes no stat.",
    family: "skin",
    familyName: "Skins",
    rarity: "epic",
    image: "/assets/characters/02_Soma_3D.png",
    imageAlt: "Soma in the Ember Robes skin",
    games: [GAME],
    access: "sale",
    price: { amount: 4500, currency: "NGN" },
    supply: null,
    saleEndsAt: null,
    tokenId: MOCK_COLLECTIONS.skin,
    season: MOCK_SEASONS.christmas,
  },
  {
    id: "bs-skin-kaira-nightveil",
    name: "Kaira: Nightveil",
    description: "Kaira, veiled for the night hunt. A limited edition of 500.",
    family: "skin",
    familyName: "Skins",
    rarity: "legendary",
    image: "/assets/characters/Pose_01_Kaira_3D.png",
    imageAlt: "Kaira in the Nightveil skin",
    games: [GAME],
    access: "sale",
    price: { amount: 9000, currency: "NGN" },
    supply: { total: 500, remaining: 132 },
    saleEndsAt: null,
    tokenId: MOCK_COLLECTIONS.skin,
    season: MOCK_SEASONS.christmas,
  },
  {
    id: "bs-skin-nze-harvest",
    name: "Nze Ugwuoke: Harvest Garb",
    description: "The elder's garb from the new yam festival, on sale for a short time.",
    family: "skin",
    familyName: "Skins",
    rarity: "epic",
    image: "/assets/characters/nze.png",
    imageAlt: "Nze Ugwuoke in the Harvest Garb skin",
    games: [GAME],
    access: "sale",
    price: { amount: 3500, currency: "NGN" },
    supply: null,
    saleEndsAt: "2026-12-05T22:59:00.000Z",
    tokenId: MOCK_COLLECTIONS.skin,
    season: MOCK_SEASONS.newYam,
  },
  {
    id: "bs-weapon-twinfang",
    name: "Twinfang",
    description: "Omalicha's pistol and blade, finished in black iron.",
    family: "weapon",
    familyName: "Weapons",
    rarity: "legendary",
    image: "/assets/characters/Pose_02_Omalicha_Normal_Gun_Knife_3D.jpg",
    imageAlt: "Omalicha holding the Twinfang pistol and blade",
    games: [GAME],
    access: "sale",
    price: { amount: 3000, currency: "NGN" },
    supply: null,
    saleEndsAt: null,
    tokenId: MOCK_COLLECTIONS.weapon,
    season: MOCK_SEASONS.christmas,
  },
  {
    id: "bs-character-the-beast",
    name: "The Beast",
    description: "The Beast, as a character in the arena. Like every exclusive, it gives no advantage in a match.",
    family: "character",
    familyName: "Characters",
    rarity: "epic",
    image: "/assets/characters/The-Beast.png",
    imageAlt: "The Beast",
    games: [GAME],
    access: "sale",
    price: { amount: 7500, currency: "NGN" },
    supply: null,
    saleEndsAt: null,
    tokenId: MOCK_COLLECTIONS.character,
    season: MOCK_SEASONS.seasonOne,
  },
  {
    id: "bs-character-ogbunabali",
    name: "Ogbun'abali",
    description: "The god of the night, as a character in the arena. A limited edition of 250, with no advantage in a match.",
    family: "character",
    familyName: "Characters",
    rarity: "mythic",
    image: "/assets/characters/ogbunabali.png",
    imageAlt: "Ogbun'abali",
    games: [GAME],
    access: "sale",
    price: { amount: 12000, currency: "NGN" },
    supply: { total: 250, remaining: 0 },
    saleEndsAt: null,
    tokenId: MOCK_COLLECTIONS.character,
    season: MOCK_SEASONS.seasonOne,
  },
  {
    id: "bs-skin-soma-first-light",
    name: "Soma: First Light",
    description: "Free to every player who links a Hedera wallet.",
    family: "skin",
    familyName: "Skins",
    rarity: "epic",
    image: "/assets/characters/01_Soma_3D.png",
    imageAlt: "Soma in the First Light skin",
    games: [GAME],
    access: "free",
    price: null,
    supply: null,
    saleEndsAt: null,
    tokenId: MOCK_COLLECTIONS.skin,
    season: MOCK_SEASONS.seasonOne,
  },
  {
    id: "bs-weapon-founders-staff",
    name: "Founder's Staff",
    description: "Nze's staff from the founding of the shrine. Free to every player who links a Hedera wallet.",
    family: "weapon",
    familyName: "Weapons",
    rarity: "epic",
    image: "/assets/characters/01_Nze_3D.png",
    imageAlt: "Nze Ugwuoke holding the Founder's Staff",
    games: [GAME],
    access: "free",
    price: null,
    supply: null,
    saleEndsAt: null,
    tokenId: MOCK_COLLECTIONS.weapon,
    season: null,
  },
];

/** Awarded to the mock player by the game, waiting to be claimed. One came with the reason, one without. */
export const MOCK_TROPHIES: readonly HederaAsset[] = [
  {
    id: "bs-trophy-lagos-champion",
    name: "Lagos Weekly Champion",
    description: "",
    family: "trophy",
    familyName: "Trophies",
    rarity: "legendary",
    image: "/assets/characters/Ogbuagu.png",
    imageAlt: "Lagos Weekly Champion",
    games: [GAME],
    access: "earned",
    grantNote: "Won Lagos Weekly Clash",
    price: null,
    supply: null,
    saleEndsAt: null,
    tokenId: MOCK_COLLECTIONS.trophy,
    season: null,
  },
  {
    id: "bs-trophy-first-trial",
    name: "First Trial",
    description: "",
    family: "trophy",
    familyName: "Trophies",
    rarity: "epic",
    image: "/assets/characters/Lieutenant.png",
    imageAlt: "First Trial",
    games: [GAME],
    access: "earned",
    grantNote: null,
    price: null,
    supply: null,
    saleEndsAt: null,
    tokenId: MOCK_COLLECTIONS.trophy,
    season: MOCK_SEASONS.seasonOne,
  },
];

/**
 * Bundles, made up like the rest: one with no cover of its own (the items'
 * pictures stand in), one with a cover, and one holding a sold-out item, so
 * it can't be bought.
 */
export const MOCK_BUNDLES: readonly HederaBundle[] = [
  {
    id: "bundle-christmas-2026",
    name: "Christmas Pack 2026",
    description: "The three Christmas exclusives together: Soma's Ember Robes, Kaira's Nightveil and the Twinfang.",
    image: null,
    imageAlt: "Soma, Kaira and Omalicha in their Christmas exclusives",
    season: MOCK_SEASONS.christmas,
    assetIds: ["bs-skin-soma-ember", "bs-skin-kaira-nightveil", "bs-weapon-twinfang"],
    price: { amount: 13500, currency: "NGN" },
    saleEndsAt: "2027-01-06T22:59:00.000Z",
  },
  {
    id: "bundle-arena-starter",
    name: "Arena Starter",
    description: "The Beast and the Twinfang, for a first night in the arena.",
    image: "/assets/characters/The-Beast.png",
    imageAlt: "The Beast",
    season: MOCK_SEASONS.seasonOne,
    assetIds: ["bs-character-the-beast", "bs-weapon-twinfang"],
    price: { amount: 9000, currency: "NGN" },
    saleEndsAt: null,
  },
  {
    id: "bundle-gods-of-the-night",
    name: "Gods of the Night",
    description: "Ogbun'abali with Kaira's Nightveil.",
    image: null,
    imageAlt: "Ogbun'abali and Kaira",
    season: MOCK_SEASONS.seasonOne,
    assetIds: ["bs-character-ogbunabali", "bs-skin-kaira-nightveil"],
    price: { amount: 18000, currency: "NGN" },
    saleEndsAt: null,
  },
];

/**
 * Prizes the mock player has won: one waiting for their identity check, one
 * the team sent back, one below the threshold waiting for approval, one paid.
 */
export const MOCK_PRIZES: readonly HederaPrize[] = [
  {
    id: "prz-eastern-cup-2",
    tournament: "Eastern Province Cup",
    tournamentSlug: "eastern-province-cup",
    region: "Enugu",
    startedAt: "2026-11-08T15:00:00.000Z",
    endedAt: "2026-11-16T18:00:00.000Z",
    players: 64,
    place: 2,
    hbar: 1500,
    needsIdentity: true,
    status: "verify",
    txId: null,
    updatedAt: "2026-11-16T18:20:00.000Z",
  },
  {
    id: "prz-rivers-masters-1",
    tournament: "Rivers Masters",
    tournamentSlug: "rivers-masters",
    region: "Rivers",
    startedAt: "2026-11-01T15:00:00.000Z",
    endedAt: "2026-11-09T19:30:00.000Z",
    players: 32,
    place: 1,
    hbar: 4000,
    needsIdentity: true,
    status: "resubmit",
    identityNote: "The name on the ID doesn't match the name on your account. Send it again with the ID in your account's name.",
    txId: null,
    updatedAt: "2026-11-12T10:45:00.000Z",
  },
  {
    id: "prz-lagos-weekly-5",
    tournament: "Lagos Weekly Clash",
    tournamentSlug: "lagos-weekly-clash",
    region: "Lagos",
    startedAt: "2026-11-15T16:00:00.000Z",
    endedAt: "2026-11-17T20:00:00.000Z",
    players: 128,
    place: 5,
    hbar: 200,
    needsIdentity: false,
    status: "pending",
    txId: null,
    updatedAt: "2026-11-17T20:05:00.000Z",
  },
  {
    id: "prz-abuja-open-3",
    tournament: "Abuja Open",
    tournamentSlug: "abuja-open",
    region: "Abuja",
    startedAt: "2026-11-06T15:00:00.000Z",
    endedAt: "2026-11-14T17:00:00.000Z",
    players: 48,
    place: 3,
    hbar: 450,
    needsIdentity: false,
    status: "sent",
    txId: "0.0.5104100@1763140200.118204512",
    updatedAt: "2026-11-14T17:10:00.000Z",
  },
];

/**
 * Percent off a merch order paid in HBAR rather than by card or bank. The
 * admin sets it on Treasury (2.5% to start: ₦20,000 by card, ₦19,500 in HBAR).
 */
export const MOCK_HBAR_DISCOUNT_PCT = 2.5;

/** HBAR per place on a tournament that pays in HBAR. */
export const MOCK_HBAR_PRIZES = [5000, 2500, 1000] as const;

/**
 * How a tournament pays. The API doesn't say yet, so the mock decides from the
 * slug - the same answer every build - and some live tournaments show HBAR.
 */
export function mockPrizeType(slug: string): TournamentPrizeType {
  let hash = 0;
  for (const c of slug) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return (["cash", "hbar", "both"] as const)[hash % 3];
}
