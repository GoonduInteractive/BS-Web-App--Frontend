import type { WalletProvider } from "@/types/hedera";

/**
 * A wallet, as the website uses one (the doc: wallet signatures happen only in
 * the browser; the player connects once, then signs only to let a new
 * collection in). It never pays: every HBAR payment is made on NOWPayments'
 * page (2026-12-15).
 * Two providers (the PM, 2026-12-01): HashPack, through Hedera Wallet Connect,
 * and Magic, an embedded wallet behind an email or Google sign-in. A player
 * may already have either; a new wallet is made with Magic.
 *
 * Three implementations: `hashpack.ts` and `magic.ts` (the real ones, each
 * loaded only when its wallet step runs) and `mock.ts`. The screens don't know
 * which they have.
 */

/** A HashPack pairing waiting for the player: the code to show, and the other ways to answer it. */
export type Pairing = {
  /** The WalletConnect pairing URI, drawn as the QR code. */
  uri: string;
  /** Whether the HashPack browser extension is in this browser (`connect({ via: "extension" })` uses it). */
  extension: boolean;
  /** On a phone: WalletConnect's own sheet for this pairing, which opens the wallet app. */
  openWallet: () => void;
};

export type ConnectOptions = {
  /** Magic: how the player signs in. */
  method?: "google" | "email";
  email?: string;
  /** HashPack: pair through the browser extension instead of a code. */
  via?: "extension";
  /** HashPack: the pairing, once there is one. */
  onPairing?: (pairing: Pairing) => void;
};

/** `publicKey`: the key the wallet reports (DER), which the backend needs for a fresh Magic account. */
export type ConnectedAccount = { accountId: string; autoAssociation: boolean; publicKey?: string };

export interface WalletConnector {
  provider: WalletProvider;
  /**
   * Load the wallet's code and start it before the player presses anything,
   * so the step after the press opens at once. (A sign-in popup that opens
   * seconds after the press is blocked by the browser.)
   */
  prepare(): Promise<void>;
  /** Pair with HashPack, or sign in to Magic (which makes the wallet the first time); the account it controls. */
  connect(options: ConnectOptions): Promise<ConnectedAccount>;
  /** Sign the backend's one-time link challenge: a message, not a transaction. */
  signChallenge(accountId: string, challenge: string): Promise<string>;
  /**
   * Associate collections, so the wallet can receive their NFTs: one request,
   * one approval. HashPack answers once it has sent it, before the network has
   * settled it; where that matters, ask the backend (`isAssociated`).
   */
  associate(accountId: string, tokenIds: readonly string[]): Promise<void>;
  /** Forget this browser's session with the wallet, so the next connect starts clean. */
  disconnect(): Promise<void>;
}

/**
 * Why a wallet step stopped: the player said no, nothing answered in time, the
 * wallet answered for a different account than the one linked, or it broke.
 * `unreachable`: the wallet's own service couldn't be reached from this network
 * (WalletConnect's relay, for HashPack: some routers' DNS doesn't answer for it).
 */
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
