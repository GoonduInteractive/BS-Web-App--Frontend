import type { HederaAsset, HederaHoldings, OwnedAsset } from "@/types/hedera";

export type HeldExclusive = { asset: HederaAsset; held: OwnedAsset; listed: boolean };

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

export function holdingOf(assetId: string, holdings: HederaHoldings | undefined): OwnedAsset | null {
  return holdings?.assets.find((a) => a.assetId === assetId && a.status !== "failed") ?? null;
}
