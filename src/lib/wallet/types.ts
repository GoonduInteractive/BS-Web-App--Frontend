import type { WalletProvider } from "@/types/hedera";

/**
 * A wallet, as the website uses one (the doc: wallet signatures happen only in
 * the browser; the player connects once, then signs only when HBAR leaves).
 * Two providers (the PM, 2026-12-01): HashPack, through Hedera Wallet Connect,
 * and Magic, an embedded wallet behind an email or Google sign-in. A player
 * may already have either; a new wallet is made with Magic.
 *
 * Only the mock implements it today (`mock.ts`). The real HashPack connector
 * (`@hashgraph/hedera-wallet-connect`, which needs a WalletConnect project ID)
 * and Magic (`magic-sdk` with `@magic-ext/hedera`, which needs Goondu's
 * publishable key) become two more implementations; the screens don't change.
 */
export type ConnectOptions = {
  /** Magic: how the player signs in. */
  method?: "google" | "email";
  email?: string;
  /** HashPack: the pairing URI to draw as a QR code, or open as a deep link. */
  onPairing?: (uri: string) => void;
};

export type ConnectedAccount = { accountId: string; autoAssociation: boolean };

export interface WalletConnector {
  provider: WalletProvider;
  /** Pair with HashPack, or sign in to Magic (which makes the wallet the first time); the account it controls. */
  connect(options: ConnectOptions): Promise<ConnectedAccount>;
  /** Sign the backend's one-time link challenge. */
  signChallenge(accountId: string, challenge: string): Promise<string>;
  /** Associate a collection, so the wallet can receive its NFTs. */
  associate(accountId: string, tokenId: string): Promise<void>;
  /** Send HBAR with the order's memo; the transaction ID. */
  pay(accountId: string, payment: { to: string; hbar: number; memo: string }): Promise<string>;
}

/** Why a wallet step stopped: the player said no, nothing answered in time, or it broke. */
export type WalletFailure = "rejected" | "timeout" | "failed";

export class WalletError extends Error {
  constructor(public readonly reason: WalletFailure) {
    super(`Wallet step ${reason}`);
    this.name = "WalletError";
  }
}
