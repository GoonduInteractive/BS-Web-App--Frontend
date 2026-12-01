import { HEDERA_MODE } from "@/lib/hedera/mode";
import type { WalletProvider } from "@/types/hedera";

import { mockWallet } from "./mock";
import type { WalletConnector } from "./types";

export { WalletError, type WalletConnector, type WalletFailure } from "./types";

/**
 * The wallet behind a provider. Mock only, for now: the real HashPack and
 * Magic connectors aren't wired (`types.ts`).
 */
export function walletFor(provider: WalletProvider): WalletConnector {
  if (HEDERA_MODE !== "mock") throw new Error("No wallet connector is wired outside mock mode yet");
  return mockWallet(provider);
}
