import type { HederaAsset, HederaHoldings, OwnedAsset } from "@/types/hedera";

/** An exclusive in the wallet. `listed`: the store still has it, so it has a page to link to. */
export type HeldExclusive = { asset: HederaAsset; held: OwnedAsset; listed: boolean };

/**
 * One the store no longer lists, drawn from the wallet's own record: its name,
 * picture, rarity, family and season. Its price isn't known and isn't shown.
 */
function fromSnapshot(h: OwnedAsset): HederaAsset | null {
  const s = h.snapshot;
  if (!s) return null;
  return {
    id: h.assetId,
    name: s.name,
    description: "",
    family: s.family,
    familyName: s.familyName,
    rarity: s.rarity,
    image: s.image,
    imageAlt: s.name,
    games: [],
    access: s.access,
    price: null,
    supply: null,
    saleEndsAt: null,
    tokenId: h.tokenId,
    season: s.season,
  };
}

/**
 * The catalogue against the wallet: what's in it (owned, or still minting, or
 * failed to arrive), the trophies the player has earned and not claimed, and
 * the free exclusives not yet claimed. A failed claim can be claimed again, so
 * it counts as claimable too.
 *
 * An exclusive the store no longer lists (its season over, its sale closed)
 * is still the player's: it comes from the wallet's own record, so it doesn't
 * drop off My Hedera Assets (2026-12-10). The season is the catalogue's when
 * it has one, else the record's.
 */
export function splitExclusives(catalogue: readonly HederaAsset[], holdings: HederaHoldings | undefined) {
  const held: HeldExclusive[] = [];
  for (const h of holdings?.assets ?? []) {
    if (h.status === "failed" || held.some((x) => x.asset.id === h.assetId)) continue;
    const listed = catalogue.find((a) => a.id === h.assetId);
    const asset = listed ? { ...listed, season: listed.season ?? h.snapshot?.season ?? null } : fromSnapshot(h);
    if (asset) held.push({ asset, held: h, listed: !!listed });
  }
  const has = new Set(held.map((h) => h.asset.id));
  const earned = (holdings?.earned ?? []).filter((a) => !has.has(a.id));
  const claimable = catalogue.filter((a) => a.access === "free" && !has.has(a.id));
  return { held, earned, claimable };
}

/** Whether the wallet already holds (or is being sent) an exclusive. */
export function holdingOf(assetId: string, holdings: HederaHoldings | undefined): OwnedAsset | null {
  return holdings?.assets.find((a) => a.assetId === assetId && a.status !== "failed") ?? null;
}
