import type { AssetFamily, AssetRarity, FiatPrice, HederaAsset, HederaBundle, HederaFamily, HederaHoldings, HederaSeason, HederaShelf } from "@/types/hedera";

import { holdingOf } from "./exclusives";

/**
 * The store's bundles and season tags, worked out the same way by the shelf,
 * a bundle's page and the checkout. Pure: no data is read here.
 */

/**
 * A bundle's exclusives, in its own order: the shelf's when it lists them,
 * else the bundle's own copy (live). One neither has is left out.
 */
export function bundleItems(bundle: Pick<HederaBundle, "assetIds" | "items">, assets: readonly HederaAsset[]): HederaAsset[] {
  return bundle.assetIds.flatMap((id) => assets.find((a) => a.id === id) ?? bundle.items?.find((a) => a.id === id) ?? []);
}

/** What the items cost one by one, in the bundle's currency. Null when one of them is priced in another, or isn't priced. */
export function bundleWorth(bundle: Pick<HederaBundle, "price">, items: readonly HederaAsset[]): FiatPrice | null {
  let amount = 0;
  for (const item of items) {
    if (!item.price || item.price.currency !== bundle.price.currency) return null;
    amount += item.price.amount;
  }
  return { amount, currency: bundle.price.currency };
}

/** One card in a bundle's stack: a picture, on its item's rarity ground (none for the admin's cover). */
export type BundleCardArt = { image: string; rarity: AssetRarity | null };

/** The stack, top card first: the cover when there is one, then the items, three cards at most. */
export function bundleCards(bundle: Pick<HederaBundle, "image">, items: readonly HederaAsset[]): BundleCardArt[] {
  const cover: BundleCardArt[] = bundle.image ? [{ image: bundle.image, rarity: null }] : [];
  const pictured = items.flatMap((i) => (i.image ? [{ image: i.image, rarity: i.rarity }] : []));
  return [...cover, ...pictured].slice(0, 3);
}

/**
 * Whether the bundle can be bought: not when one of its items is gone (sold
 * out, off the store, or no longer for sale), nor when the wallet already
 * holds any of them, since a bundle is bought whole (the team, 2026-12-08).
 * A sale window that has closed is the checkout's to refuse, as for an item.
 */
export type BundleStanding = { state: "buyable" | "unavailable" | "someOwned" | "allOwned"; owned: HederaAsset[]; rest: HederaAsset[] };

export function bundleStanding(bundle: HederaBundle, assets: readonly HederaAsset[], holdings: HederaHoldings | undefined): BundleStanding {
  const items = bundleItems(bundle, assets);
  const owned = items.filter((i) => holdingOf(i.id, holdings));
  const rest = items.filter((i) => !owned.includes(i));
  if (items.length && owned.length === items.length) return { state: "allOwned", owned, rest };
  if (owned.length) return { state: "someOwned", owned, rest };
  // Live the API says; the mock works it out from the items.
  const gone = bundle.status
    ? bundle.status !== "on_store"
    : items.length < bundle.assetIds.length || items.some((i) => i.access !== "sale" || i.supply?.remaining === 0);
  return { state: gone ? "unavailable" : "buyable", owned, rest };
}

/** Sold out, as the shelf's badge says it: one of its items is. */
export function bundleSoldOut(bundle: HederaBundle, assets: readonly HederaAsset[]): boolean {
  if (bundle.status) return bundle.status === "sold_out";
  const items = bundleItems(bundle, assets);
  return items.length < bundle.assetIds.length || items.some((i) => i.supply?.remaining === 0);
}

export type ShelfFilter = { season: string | null; family: AssetFamily | null; rarity: AssetRarity | null };

export const assetMatches = (a: HederaAsset, f: ShelfFilter) =>
  (!f.season || a.season?.id === f.season) && (!f.family || a.family === f.family) && (!f.rarity || a.rarity === f.rarity);

/** A bundle is in the season it is tagged with, and of a type or rarity when one of its items is. */
export function bundleMatches(bundle: HederaBundle, assets: readonly HederaAsset[], f: ShelfFilter): boolean {
  if (f.season && bundle.season?.id !== f.season) return false;
  if (!f.family && !f.rarity) return true;
  return bundleItems(bundle, assets).some((i) => (!f.family || i.family === f.family) && (!f.rarity || i.rarity === f.rarity));
}

/** The types to filter by: the families on sale that something on the shelf is, alone or in a bundle. A collection with nothing in it yet has no chip. */
export function familiesInUse(shelf: HederaShelf): HederaFamily[] {
  const used = new Set([...shelf.assets, ...shelf.bundles.flatMap((b) => bundleItems(b, shelf.assets))].map((a) => a.family));
  return shelf.families.filter((f) => f.purchasable && used.has(f.id));
}

/** The season tags something on the shelf carries, in the shelf's order (newest first). */
export function seasonsInUse(shelf: HederaShelf): HederaSeason[] {
  const used = new Set([...shelf.assets.map((a) => a.season?.id), ...shelf.bundles.map((b) => b.season?.id)]);
  return shelf.seasons.filter((s) => used.has(s.id));
}
