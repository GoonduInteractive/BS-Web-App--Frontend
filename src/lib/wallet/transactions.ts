import {
  AccountId,
  Client,
  PublicKey,
  ReceiptStatusError,
  Status,
  TokenAssociateTransaction,
  TokenId,
  TransactionId,
  type Transaction,
} from "@hiero-ledger/sdk";

import { HEDERA_NETWORK } from "@/lib/hedera/mode";

let client: Client | null = null;

export function network(): Client {
  client ??= Client.forName(HEDERA_NETWORK);
  return client;
}

const NODES = 3;

export function prepared<T extends Transaction>(tx: T, payer: string): T {
  const c = network();
  const nodes = [...new Set(Object.values(c.network).map(String))].sort(() => Math.random() - 0.5).slice(0, NODES);
  return tx
    .setTransactionId(TransactionId.generate(AccountId.fromString(payer)))
    .setNodeAccountIds(nodes.map((id) => AccountId.fromString(id)))
    .freezeWith(c);
}

export function association(account: string, tokenIds: readonly string[]): TokenAssociateTransaction {
  return new TokenAssociateTransaction().setAccountId(AccountId.fromString(account)).setTokenIds(tokenIds.map((id) => TokenId.fromString(id)));
}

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
