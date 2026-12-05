import {
  AccountId,
  Client,
  Hbar,
  PublicKey,
  ReceiptStatusError,
  Status,
  TokenAssociateTransaction,
  TokenId,
  TransactionId,
  TransferTransaction,
  type Transaction,
} from "@hiero-ledger/sdk";

import { HEDERA_NETWORK } from "@/lib/hedera/mode";

/**
 * The two transactions a player's wallet signs on the website, built the same
 * way for HashPack and Magic. One SDK for both (`@hiero-ledger/sdk`, the copy
 * Hedera Wallet Connect requires). HashPack's library needs it from the start;
 * Magic loads it only to associate or pay, so signing in and linking don't.
 */

let client: Client | null = null;

/** A client for the network with no operator: Goondu pays nothing here, the player's wallet pays each fee. */
export function network(): Client {
  client ??= Client.forName(HEDERA_NETWORK);
  return client;
}

/** How many nodes a transaction is made out for: one signature each, and spares if a node is busy. */
const NODES = 3;

/**
 * Frozen and ready to sign, paid for by `payer`. The transaction ID is set
 * here because the client has no operator to make one from.
 */
export function prepared<T extends Transaction>(tx: T, payer: string): T {
  const c = network();
  const nodes = [...new Set(Object.values(c.network).map(String))].sort(() => Math.random() - 0.5).slice(0, NODES);
  return tx
    .setTransactionId(TransactionId.generate(AccountId.fromString(payer)))
    .setNodeAccountIds(nodes.map((id) => AccountId.fromString(id)))
    .freezeWith(c);
}

/** Lets `account` hold `tokenId`'s NFTs. A one-time step per collection, with a small network fee. */
export function association(account: string, tokenId: string): TokenAssociateTransaction {
  return new TokenAssociateTransaction().setAccountId(AccountId.fromString(account)).setTokenIds([TokenId.fromString(tokenId)]);
}

/** HBAR from the player to the treasury, carrying the order's memo, to the tinybar. */
export function payment(from: string, { to, hbar, memo }: { to: string; hbar: number; memo: string }): TransferTransaction {
  const tinybars = Math.round(hbar * 1e8);
  return new TransferTransaction()
    .addHbarTransfer(AccountId.fromString(from), Hbar.fromTinybars(-tinybars))
    .addHbarTransfer(AccountId.fromString(to), Hbar.fromTinybars(tinybars))
    .setTransactionMemo(memo);
}

/**
 * For a wallet that signs bytes (Magic): signs each node's copy with the
 * player's key, sends it from the page and waits for the receipt; the
 * transaction ID. `alreadyAssociated`: an association the account already
 * had counts as done.
 */
export async function signAndSend(
  tx: Transaction,
  payer: string,
  publicKeyDer: string,
  sign: (message: Uint8Array) => Promise<Uint8Array>,
  { alreadyAssociated = false }: { alreadyAssociated?: boolean } = {},
): Promise<string> {
  const c = network();
  try {
    const signed = await prepared(tx, payer).signWith(PublicKey.fromString(publicKeyDer), sign);
    const response = await signed.execute(c);
    await response.getReceipt(c);
    return response.transactionId.toString();
  } catch (e) {
    if (alreadyAssociated && e instanceof ReceiptStatusError && e.status === Status.TokenAlreadyAssociatedToAccount) return e.transactionId.toString();
    throw e;
  }
}
