"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { HEDERA_KEYS, useWalletLink } from "@/hooks/useHedera";
import { isAssociated } from "@/lib/api/hedera";
import type { Collection } from "@/lib/hedera/collections";
import { WalletError, walletFor, walletReady } from "@/lib/wallet";

/** `unconfirmed`: the wallet said yes, and Hedera still hadn't recorded it when we stopped asking. */
export type ApprovalStep = "ask" | "approving" | "confirming" | "rejected" | "mismatch" | "failed" | "unconfirmed" | "done";

/** The backend reads approvals from the Mirror Node, which runs a few seconds behind the network. */
const CHECKS = 8;
const CHECK_EVERY_MS = 3_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Whether each collection is allowed, in order. Null where the backend can't say. */
const answers = (ids: readonly string[]) => Promise.all(ids.map((id) => isAssociated(id).catch(() => null)));

/** True once none of them reads as refused. One that can't be read, after the wallet said yes, is taken at its word. */
async function recorded(ids: readonly string[], checks: number): Promise<boolean> {
  for (let left = checks; ; left--) {
    const said = await answers(ids);
    if (said.every((a) => a === true)) return true;
    if (left <= 1) return !said.includes(false);
    await wait(CHECK_EVERY_MS);
  }
}

/**
 * The collections the linked wallet hasn't allowed yet, and the way to allow
 * them, all in one request. Asked before a payment, since an NFT can't be sent
 * to a wallet that hasn't allowed its collection. A Magic wallet allows them by
 * itself, so it is never asked: a new one has no HBAR for the network fee.
 */
export function useCollectionApproval(collections: readonly Collection[]) {
  const client = useQueryClient();
  const link = useWalletLink();
  const wallet = link.data;
  const [step, setStep] = useState<ApprovalStep>("ask");

  const ids = collections.map((c) => c.tokenId);
  const applies = !!wallet && !wallet.autoAssociation && ids.length > 0;
  const queryKey = [...HEDERA_KEYS.all, "unapproved", wallet?.accountId, ...ids];
  const unapproved = useQuery({
    queryKey,
    queryFn: async () => {
      const said = await answers(ids);
      return ids.filter((_, i) => said[i] !== true);
    },
    enabled: applies,
    staleTime: 0,
  });
  const missing = applies ? (unapproved.data ?? []) : [];
  const provider = missing.length ? wallet?.provider : undefined;

  // The wallet's code is fetched now, so it opens at once when the player presses.
  useEffect(() => {
    if (provider && walletReady(provider)) void walletFor(provider).prepare().catch(() => undefined);
  }, [provider]);

  const confirm = async (checks: number) => {
    setStep("confirming");
    if (await recorded(missing, checks)) {
      client.setQueryData(queryKey, []);
      setStep("done");
      return true;
    }
    return false;
  };

  const approve = async () => {
    if (!wallet) return;
    // Last time the wallet did say yes: it may have been recorded since, and then there's nothing to ask.
    if (step === "unconfirmed" && (await confirm(1))) return;
    setStep("approving");
    try {
      await walletFor(wallet.provider).associate(wallet.accountId, missing);
    } catch (e) {
      const reason = e instanceof WalletError ? e.reason : "failed";
      setStep(reason === "rejected" || reason === "mismatch" ? reason : "failed");
      return;
    }
    if (!(await confirm(CHECKS))) setStep("unconfirmed");
  };

  return {
    wallet,
    checking: link.isPending || (applies && unapproved.isPending),
    missing: collections.filter((c) => missing.includes(c.tokenId)),
    step,
    approve,
  };
}
