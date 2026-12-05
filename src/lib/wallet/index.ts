import { HEDERA_MODE } from "@/lib/hedera/mode";
import type { WalletLink, WalletProvider } from "@/types/hedera";

import { mockWallet } from "./mock";
import { WalletError, type WalletConnector } from "./types";

export { WalletError, type Pairing, type WalletConnector, type WalletFailure } from "./types";

/**
 * Whether `provider` can be connected, signed with and paid from in this
 * build. Mock mode: always (the mock wallets). Live: when its key is set -
 * `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` (a WalletConnect / Reown project, for
 * HashPack) and `NEXT_PUBLIC_MAGIC_PUBLISHABLE_KEY` (Goondu's Magic app). A
 * live wallet without its key says so where it's needed: linking says it
 * isn't on yet, and HBAR checkout shows the pay-by-hand details.
 */
export function walletReady(provider: WalletLink["provider"]): boolean {
  if (HEDERA_MODE === "mock") return true;
  if (HEDERA_MODE !== "live") return false;
  return provider === "magic" ? !!process.env.NEXT_PUBLIC_MAGIC_PUBLISHABLE_KEY : !!process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
}

/** Linking offers both wallets (a new one is always made with Magic), so it needs both. */
export const WALLETS_READY = walletReady("hashpack") && walletReady("magic");

/**
 * The wallet behind a linked account. `other` signs through WalletConnect, as
 * HashPack does. Each real wallet's code (and Hedera's SDK, which both use)
 * loads on first use, not with the page.
 */
export function walletFor(provider: WalletLink["provider"]): WalletConnector {
  const kind: WalletProvider = provider === "magic" ? "magic" : "hashpack";
  if (HEDERA_MODE === "mock") return mockWallet(kind);
  if (!walletReady(kind)) throw new WalletError("failed");
  return kind === "magic"
    ? lazy(kind, () => import("./magic").then((m) => m.magicWallet))
    : lazy(kind, () => import("./hashpack").then((m) => m.hashpackWallet));
}

/** A connector whose code is fetched when a method is first called. A chunk that won't load is a failed step. */
function lazy(provider: WalletProvider, load: () => Promise<WalletConnector>): WalletConnector {
  const real = () =>
    load().catch((e: unknown) => {
      throw new WalletError("failed", { cause: e });
    });
  return {
    provider,
    prepare: async () => (await real()).prepare(),
    connect: async (options) => (await real()).connect(options),
    signChallenge: async (accountId, challenge) => (await real()).signChallenge(accountId, challenge),
    associate: async (accountId, tokenId) => (await real()).associate(accountId, tokenId),
    pay: async (accountId, payment) => (await real()).pay(accountId, payment),
    disconnect: async () => (await real()).disconnect(),
  };
}
