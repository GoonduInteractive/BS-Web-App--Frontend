import type { CartLine } from "@/types/merch";

export function roomLeft(stock: number | null | undefined, variantId: string | undefined, lines: readonly CartLine[]): number | null {
  if (stock == null) return null;
  const held = variantId ? (lines.find((line) => line.variantId === variantId)?.quantity ?? 0) : 0;
  return Math.max(0, stock - held);
}
