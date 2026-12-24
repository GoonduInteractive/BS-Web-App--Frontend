import { HEDERA_MODE } from "@/lib/hedera/mode";
import type { WalletLink, WalletProvider } from "@/types/hedera";

import { mockWallet } from "./mock";
import { WalletError, type WalletConnector } from "./types";

export { WalletError, type Pairing, type WalletConnector, type WalletFailure } from "./types";

export function walletReady(provider: WalletLink["provider"]): boolean {
  if (HEDERA_MODE === "mock") return true;
  if (HEDERA_MODE !== "live") return false;
  return provider === "magic" ? !!process.env.NEXT_PUBLIC_MAGIC_PUBLISHABLE_KEY : !!process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
}

export const WALLETS_READY = walletReady("hashpack") && walletReady("magic");

export function walletFor(provider: WalletLink["provider"]): WalletConnector {
  const kind: WalletProvider = provider === "magic" ? "magic" : "hashpack";
  if (HEDERA_MODE === "mock") return mockWallet(kind);
  if (!walletReady(kind)) throw new WalletError("failed");
  return kind === "magic"
    ? lazy(kind, () => import("./magic").then((m) => m.magicWallet))
    : lazy(kind, () => import("./hashpack").then((m) => m.hashpackWallet));
}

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
    associate: async (accountId, tokenIds) => (await real()).associate(accountId, tokenIds),
    disconnect: async () => (await real()).disconnect(),
  };
}
