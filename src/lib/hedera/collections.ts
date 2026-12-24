import { getAsset, getBundle, getShelf } from "@/lib/api/hedera";
import type { HederaAsset, PaymentItem } from "@/types/hedera";

import { bundleItems } from "./bundles";

export type Collection = { tokenId: string; name: string };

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

export async function collectionsOfOrder(item: PaymentItem): Promise<Collection[]> {
  if (item.kind === "order") return [];
  if (item.kind === "asset") {
    const asset = await getAsset(item.assetId);
    return asset ? collectionsOf([asset]) : [];
  }
  const [bundle, shelf] = await Promise.all([getBundle(item.bundleId), getShelf()]);
  return bundle ? collectionsOf(bundleItems(bundle, shelf.assets), shelf.assets) : [];
}
