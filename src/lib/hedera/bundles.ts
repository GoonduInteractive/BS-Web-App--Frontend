import type { AssetFamily, AssetRarity, FiatPrice, HederaAsset, HederaBundle, HederaFamily, HederaHoldings, HederaSeason, HederaShelf } from "@/types/hedera";

import { holdingOf } from "./exclusives";

export function bundleItems(bundle: Pick<HederaBundle, "assetIds" | "items">, assets: readonly HederaAsset[]): HederaAsset[] {
  return bundle.assetIds.flatMap((id) => assets.find((a) => a.id === id) ?? bundle.items?.find((a) => a.id === id) ?? []);
}

export function bundleWorth(bundle: Pick<HederaBundle, "price">, items: readonly HederaAsset[]): FiatPrice | null {
  let amount = 0;
  for (const item of items) {
    if (!item.price || item.price.currency !== bundle.price.currency) return null;
    amount += item.price.amount;
  }
  return { amount, currency: bundle.price.currency };
}

export type BundleCardArt = { image: string; rarity: AssetRarity | null };

export function bundleCards(bundle: Pick<HederaBundle, "image">, items: readonly HederaAsset[]): BundleCardArt[] {
  const cover: BundleCardArt[] = bundle.image ? [{ image: bundle.image, rarity: null }] : [];
  const pictured = items.flatMap((i) => (i.image ? [{ image: i.image, rarity: i.rarity }] : []));
  return [...cover, ...pictured].slice(0, 3);
}

export type BundleStanding = { state: "buyable" | "unavailable" | "someOwned" | "allOwned"; owned: HederaAsset[]; rest: HederaAsset[] };

export function bundleStanding(bundle: HederaBundle, assets: readonly HederaAsset[], holdings: HederaHoldings | undefined): BundleStanding {
  const items = bundleItems(bundle, assets);
  const owned = items.filter((i) => holdingOf(i.id, holdings));
  const rest = items.filter((i) => !owned.includes(i));
  if (items.length && owned.length === items.length) return { state: "allOwned", owned, rest };
  if (owned.length) return { state: "someOwned", owned, rest };
  const gone = bundle.status
    ? bundle.status !== "on_store"
    : items.length < bundle.assetIds.length || items.some((i) => i.access !== "sale" || i.supply?.remaining === 0);
  return { state: gone ? "unavailable" : "buyable", owned, rest };
}

export function bundleSoldOut(bundle: HederaBundle, assets: readonly HederaAsset[]): boolean {
  if (bundle.status) return bundle.status === "sold_out";
  const items = bundleItems(bundle, assets);
  return items.length < bundle.assetIds.length || items.some((i) => i.supply?.remaining === 0);
}

export type ShelfFilter = { season: string | null; family: AssetFamily | null; rarity: AssetRarity | null };

export const assetMatches = (a: HederaAsset, f: ShelfFilter) =>
  (!f.season || a.season?.id === f.season) && (!f.family || a.family === f.family) && (!f.rarity || a.rarity === f.rarity);

export function bundleMatches(bundle: HederaBundle, assets: readonly HederaAsset[], f: ShelfFilter): boolean {
  if (f.season && bundle.season?.id !== f.season) return false;
  if (!f.family && !f.rarity) return true;
  return bundleItems(bundle, assets).some((i) => (!f.family || i.family === f.family) && (!f.rarity || i.rarity === f.rarity));
}

export function familiesInUse(shelf: HederaShelf): HederaFamily[] {
  const used = new Set([...shelf.assets, ...shelf.bundles.flatMap((b) => bundleItems(b, shelf.assets))].map((a) => a.family));
  return shelf.families.filter((f) => f.purchasable && used.has(f.id));
}

export function seasonsInUse(shelf: HederaShelf): HederaSeason[] {
  const used = new Set([...shelf.assets.map((a) => a.season?.id), ...shelf.bundles.map((b) => b.season?.id)]);
  return shelf.seasons.filter((s) => used.has(s.id));
}
