import { mockSignature, recordAssociation, scenario } from "@/lib/api/hedera-mock";
import type { WalletProvider } from "@/types/hedera";

import { WalletError, type WalletConnector } from "./types";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const account = (prefix: string) => `${prefix}${Math.floor(100 + Math.random() * 900)}`;

export function mockWallet(provider: WalletProvider): WalletConnector {
  const hashpack = provider === "hashpack";
  return {
    provider,

    async prepare() {},

    async connect({ via, onPairing }) {
      if (hashpack) {
        if (via !== "extension") onPairing?.({ uri: `wc:mock${Date.now().toString(16)}@2?relay-protocol=irn&symKey=mock`, extension: false, openWallet: () => {} });
        await wait(3_000);
        if (scenario() === "timeout") throw new WalletError("timeout");
        return { accountId: account("0.0.4817"), autoAssociation: false };
      }
      await wait(2_200);
      if (scenario() === "createfail") throw new WalletError("failed");
      return { accountId: account("0.0.6129"), autoAssociation: true };
    },

    async signChallenge(_accountId, challenge) {
      await wait(hashpack ? 2_000 : 600);
      if (hashpack && scenario() === "rejected") throw new WalletError("rejected");
      return mockSignature(challenge);
    },

    async associate(accountId, tokenIds) {
      await wait(1_800);
      if (scenario() === "rejected") throw new WalletError("rejected");
      recordAssociation(accountId, tokenIds);
    },

    async disconnect() {},
  };
}
