import { getAsset, getBundle, getShelf } from "@/lib/api/hedera";
import type { HederaAsset, PaymentItem } from "@/types/hedera";

import { bundleItems } from "./bundles";

/** An HTS collection a wallet has to allow before it can receive an NFT from it. */
export type Collection = { tokenId: string; name: string };

/**
 * The collections `items` are minted from, each once. Every family has one
 * (the doc), so an item the API sends without its collection - one sold only in
 * a bundle - takes it from another of its family on the shelf, or from its own
 * page. One that none of them names is left out: there's nothing to approve by.
 */
export async function collectionsOf(items: readonly HederaAsset[], shelf: readonly HederaAsset[] = []): Promise<Collection[]> {
  const found = new Map<string, Collection>();
  for (const item of items) {
    const tokenId =
      item.tokenId ||
      [...items, ...shelf].find((a) => a.family === item.family && a.tokenId)?.tokenId ||
      (await getAsset(item.id).catch(() => null))?.tokenId;
    if (tokenId) found.set(tokenId, { tokenId, name: item.familyName });
  }
  return [...found.values()];
}

/** The same for an order placed earlier, which names its exclusives and nothing more. A merch order has none. */
export async function collectionsOfOrder(item: PaymentItem): Promise<Collection[]> {
  if (item.kind === "order") return [];
  if (item.kind === "asset") {
    const asset = await getAsset(item.assetId);
    return asset ? collectionsOf([asset]) : [];
  }
  const [bundle, shelf] = await Promise.all([getBundle(item.bundleId), getShelf()]);
  return bundle ? collectionsOf(bundleItems(bundle, shelf.assets), shelf.assets) : [];
}
