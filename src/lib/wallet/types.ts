import type { WalletProvider } from "@/types/hedera";

export type Pairing = {
  uri: string;
  extension: boolean;
  openWallet: () => void;
};

export type ConnectOptions = {
  method?: "google" | "email";
  email?: string;
  via?: "extension";
  onPairing?: (pairing: Pairing) => void;
};

export type ConnectedAccount = { accountId: string; autoAssociation: boolean; publicKey?: string };

export interface WalletConnector {
  provider: WalletProvider;
  // Load the wallet before the click: a sign-in popup opened too long after it gets blocked.
  prepare(): Promise<void>;
  connect(options: ConnectOptions): Promise<ConnectedAccount>;
  signChallenge(accountId: string, challenge: string): Promise<string>;
  // HashPack resolves once the request is sent, not when it settles. Check isAssociated where that matters.
  associate(accountId: string, tokenIds: readonly string[]): Promise<void>;
  disconnect(): Promise<void>;
}

export type WalletFailure = "rejected" | "timeout" | "mismatch" | "failed" | "unreachable";

export class WalletError extends Error {
  constructor(
    public readonly reason: WalletFailure,
    options?: { cause?: unknown },
  ) {
    super(`Wallet step ${reason}`, options);
    this.name = "WalletError";
  }
}
