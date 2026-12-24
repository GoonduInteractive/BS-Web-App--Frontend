"use client";

import { useQuery } from "@tanstack/react-query";

import { HEDERA_ON } from "@/lib/hedera/mode";

export function useHbarDiscount(): number {
  const query = useQuery({
    queryKey: ["hedera", "discount"],
    queryFn: async () => (await import("@/lib/api/hedera")).getHbarDiscountPct(),
    enabled: HEDERA_ON,
    staleTime: 5 * 60_000,
  });
  return HEDERA_ON ? (query.data ?? 0) : 0;
}

export const hbarDiscountOff = (total: number, pct: number) => (pct > 0 ? Math.floor((total * pct) / 100) : 0);
