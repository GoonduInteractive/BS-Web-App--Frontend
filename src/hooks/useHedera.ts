"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import {
  getAsset,
  getCatalogue,
  getClaim,
  getHbarOrder,
  getHederaAccess,
  getHederaActivity,
  getHoldings,
  getPrizes,
  getWalletLink,
} from "@/lib/api/hedera";
import { HEDERA_LIVE } from "@/lib/hedera/mode";

/**
 * The Hedera section's reads, in the browser, as the signed-in player. Idle
 * while nobody is signed in. Anything still moving - a mint, a payment, a
 * payout waiting for an admin - is polled until it settles.
 */
export const HEDERA_KEYS = {
  all: ["hedera"] as const,
  catalogue: ["hedera", "catalogue"] as const,
  asset: (id: string) => ["hedera", "asset", id] as const,
  access: ["hedera", "access"] as const,
  link: ["hedera", "link"] as const,
  holdings: ["hedera", "holdings"] as const,
  claim: (id: string) => ["hedera", "claim", id] as const,
  order: (id: string) => ["hedera", "order", id] as const,
  prizes: ["hedera", "prizes"] as const,
  activity: ["hedera", "activity"] as const,
};

/**
 * How often something moving is read again. The mock moves in seconds and is
 * free to ask; live, every read is a call to the API (and some to the Mirror
 * Node behind it), so no faster than every 4 seconds.
 */
const pace = (ms: number) => (HEDERA_LIVE ? Math.max(ms, 4_000) : ms);

function useSignedIn() {
  return useAuth().status === "signed-in";
}

/**
 * The game store's exclusives, for screens that are read in the browser.
 * Live, the store is one player's (the API refuses anyone signed out), so it
 * waits for a sign-in; the mock's is public.
 */
export function useCatalogue() {
  const signedIn = useSignedIn();
  return useQuery({ queryKey: HEDERA_KEYS.catalogue, queryFn: getCatalogue, enabled: !HEDERA_LIVE || signedIn, staleTime: 5 * 60_000 });
}

/** One exclusive, read in the browser (live: its page can't be built ahead, the store being one player's). */
export function useAsset(assetId: string) {
  const signedIn = useSignedIn();
  return useQuery({ queryKey: HEDERA_KEYS.asset(assetId), queryFn: () => getAsset(assetId), enabled: signedIn, staleTime: 60_000 });
}

/** Whether the section can be used now: the service up, and (live) a game account linked. */
export function useHederaAccess() {
  return useQuery({ queryKey: HEDERA_KEYS.access, queryFn: getHederaAccess, enabled: useSignedIn(), staleTime: 30_000 });
}

/** `enabled: false` when the answer is known another way (the profile's badge, live). */
export function useWalletLink({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: HEDERA_KEYS.link, queryFn: getWalletLink, enabled: useSignedIn() && enabled });
}

/** What the linked wallet holds. Idle without a linked wallet. */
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
      if (!o) return false;
      const moving =
        (o.status === "awaiting" && o.paidHbar !== null) ||
        o.mint === "queued" ||
        o.mint === "submitted" ||
        o.refund?.status === "pending";
      // Awaiting payment, nothing sent yet: the mock asks once a second, so the expiry turns over on
      // time; live the countdown runs in the page and the API is asked whether the payment arrived.
      return moving ? pace(1_200) : o.status === "awaiting" ? pace(1_000) : false;
    },
  });
}

export function usePrizes() {
  return useQuery({
    queryKey: HEDERA_KEYS.prizes,
    queryFn: getPrizes,
    enabled: useSignedIn(),
    // Watched while something moves on its own: an identity check being reviewed, a payout being approved.
    refetchInterval: (q) =>
      q.state.data?.some((p) => p.status === "pending" || p.status === "reviewing") ? (HEDERA_LIVE ? 30_000 : 3_000) : false,
  });
}

export function useHederaActivity() {
  return useQuery({ queryKey: HEDERA_KEYS.activity, queryFn: getHederaActivity, enabled: useSignedIn() });
}

/** After a link, a claim or a payment: every Hedera read again. */
export function useRefreshHedera() {
  const client = useQueryClient();
  return useCallback(() => client.invalidateQueries({ queryKey: HEDERA_KEYS.all }), [client]);
}
