"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import {
  getAsset,
  getBundle,
  getCatalogue,
  getClaim,
  getHbarOrder,
  getHbarOrders,
  getHederaAccess,
  getHederaActivity,
  getHoldings,
  getPrizes,
  getShelf,
  getWalletLink,
} from "@/lib/api/hedera";
import { HEDERA_LIVE } from "@/lib/hedera/mode";

export const HEDERA_KEYS = {
  all: ["hedera"] as const,
  catalogue: ["hedera", "catalogue"] as const,
  asset: (id: string) => ["hedera", "asset", id] as const,
  shelf: ["hedera", "shelf"] as const,
  bundle: (id: string) => ["hedera", "bundle", id] as const,
  access: ["hedera", "access"] as const,
  link: ["hedera", "link"] as const,
  holdings: ["hedera", "holdings"] as const,
  claim: (id: string) => ["hedera", "claim", id] as const,
  order: (id: string) => ["hedera", "order", id] as const,
  orders: ["hedera", "orders"] as const,
  prizes: ["hedera", "prizes"] as const,
  activity: ["hedera", "activity"] as const,
};

const pace = (ms: number) => (HEDERA_LIVE ? Math.max(ms, 4_000) : ms);

function useSignedIn() {
  return useAuth().status === "signed-in";
}

export function useCatalogue() {
  const signedIn = useSignedIn();
  return useQuery({ queryKey: HEDERA_KEYS.catalogue, queryFn: getCatalogue, enabled: !HEDERA_LIVE || signedIn, staleTime: 5 * 60_000 });
}

export function useAsset(assetId: string) {
  const signedIn = useSignedIn();
  return useQuery({ queryKey: HEDERA_KEYS.asset(assetId), queryFn: () => getAsset(assetId), enabled: signedIn, staleTime: 60_000 });
}

export function useShelf() {
  const signedIn = useSignedIn();
  return useQuery({ queryKey: HEDERA_KEYS.shelf, queryFn: getShelf, enabled: !HEDERA_LIVE || signedIn, staleTime: 5 * 60_000 });
}

export function useBundle(bundleId: string | null) {
  const signedIn = useSignedIn();
  return useQuery({
    queryKey: HEDERA_KEYS.bundle(bundleId ?? ""),
    queryFn: () => getBundle(bundleId ?? ""),
    enabled: Boolean(bundleId) && (!HEDERA_LIVE || signedIn),
    staleTime: 60_000,
  });
}

export function useHederaAccess() {
  return useQuery({ queryKey: HEDERA_KEYS.access, queryFn: getHederaAccess, enabled: useSignedIn(), staleTime: 30_000 });
}

export function useWalletLink({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: HEDERA_KEYS.link, queryFn: getWalletLink, enabled: useSignedIn() && enabled });
}

export function useHoldings() {
  const link = useWalletLink();
  return useQuery({
    queryKey: HEDERA_KEYS.holdings,
    queryFn: getHoldings,
    enabled: !!link.data,
    retry: false,
    refetchInterval: (q) => (q.state.data?.assets.some((a) => a.status === "minting") ? pace(1_500) : false),
  });
}

export function useClaim(id: string | null) {
  return useQuery({
    queryKey: HEDERA_KEYS.claim(id ?? ""),
    queryFn: () => getClaim(id ?? ""),
    enabled: !!id,
    refetchInterval: (q) => (q.state.data && (q.state.data.status === "queued" || q.state.data.status === "submitted") ? pace(1_000) : false),
  });
}

export function useHbarOrder(id: string | null) {
  const signedIn = useSignedIn();
  return useQuery({
    queryKey: HEDERA_KEYS.order(id ?? ""),
    queryFn: () => getHbarOrder(id ?? ""),
    enabled: !!id && signedIn,
    retry: false,
    refetchInterval: (q) => {
      const o = q.state.data;
      return o?.status === "awaiting" || (o?.status === "paid" && o.item.kind !== "order") ? pace(1_200) : false;
    },
  });
}

export function useHbarOrders() {
  return useQuery({ queryKey: HEDERA_KEYS.orders, queryFn: getHbarOrders, enabled: useSignedIn() });
}

export function usePrizes() {
  return useQuery({
    queryKey: HEDERA_KEYS.prizes,
    queryFn: getPrizes,
    enabled: useSignedIn(),
    refetchInterval: (q) =>
      q.state.data?.some((p) => p.status === "pending" || p.status === "reviewing") ? (HEDERA_LIVE ? 30_000 : 3_000) : false,
  });
}

export function useHederaActivity() {
  return useQuery({ queryKey: HEDERA_KEYS.activity, queryFn: getHederaActivity, enabled: useSignedIn() });
}

export function useRefreshHedera() {
  const client = useQueryClient();
  return useCallback(() => client.invalidateQueries({ queryKey: HEDERA_KEYS.all }), [client]);
}
