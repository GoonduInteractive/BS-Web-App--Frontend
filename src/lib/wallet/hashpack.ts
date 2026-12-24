import { DAppConnector, type DAppSigner } from "@hashgraph/hedera-wallet-connect/dist/lib/dapp";
import {
  HederaJsonRpcMethod,
  HederaSessionEvent,
  base64StringToSignatureMap,
  extractFirstSignature,
} from "@hashgraph/hedera-wallet-connect/dist/lib/shared";
import { LedgerId, type Transaction } from "@hiero-ledger/sdk";

import { HEDERA_NETWORK } from "@/lib/hedera/mode";

import { said, toHex } from "./encoding";
import { association, prepared } from "./transactions";
import { WalletError, type WalletConnector } from "./types";

const PROJECT_ID = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "";

const CHAIN = `hedera:${HEDERA_NETWORK}`;

type Session = Awaited<ReturnType<DAppConnector["connect"]>>;

let starting: Promise<DAppConnector> | null = null;

function connector(): Promise<DAppConnector> {
  starting ??= start();
  return starting;
}

async function start(): Promise<DAppConnector> {
  try {
    const origin = window.location.origin;
    const dapp = new DAppConnector(
      {
        name: "Beyond Service",
        description: "Beyond Service: Trial of the Gods, by Goondu Games",
        url: origin,
        icons: [`${origin}/icon1.png`],
      },
      LedgerId.fromString(HEDERA_NETWORK),
      PROJECT_ID,
      Object.values(HederaJsonRpcMethod),
      [HederaSessionEvent.ChainChanged, HederaSessionEvent.AccountsChanged],
      [CHAIN],
      "error",
    );
    await dapp.init({ logger: "error" });
    if (!dapp.walletConnectClient) throw new Error("WalletConnect didn't start");
    return dapp;
  } catch (e) {
    starting = null;
    throw new WalletError("failed", { cause: e });
  }
}

function extensionOf(dapp: DAppConnector): string | null {
  return dapp.extensions.find((x) => x.available && /hashpack/i.test(x.name ?? ""))?.id ?? null;
}

function accountIn(session: Session): string | null {
  const accounts = session.namespaces.hedera?.accounts ?? [];
  return accounts.find((a) => a.startsWith(`${CHAIN}:`))?.split(":")[2] ?? null;
}

async function forget(dapp: DAppConnector): Promise<void> {
  await dapp.disconnectAll().catch(() => undefined);
}

function failure(e: unknown): WalletError {
  if (e instanceof WalletError) return e;
  const code = typeof e === "object" && e !== null && "code" in e ? Number(e.code) : NaN;
  const text = said(e);
  if (code === 5000 || code === 5001 || /reject|declin|denied|cancel/i.test(text)) return new WalletError("rejected", { cause: e });
  if (/timed? ?out|expired/i.test(text)) return new WalletError("timeout", { cause: e });
  return new WalletError("failed", { cause: e });
}

async function signerFor(accountId: string): Promise<DAppSigner> {
  const dapp = await connector();
  const find = () => dapp.signers.find((s) => s.getAccountId().toString() === accountId);
  const found = find();
  if (found) return found;
  await forget(dapp);
  const extension = extensionOf(dapp);
  try {
    await (extension ? dapp.connectExtension(extension) : dapp.openModal(undefined, true));
  } catch (e) {
    throw failure(e);
  } finally {
    dapp.walletConnectModal.closeModal();
  }
  const paired = find();
  if (!paired) throw new WalletError("mismatch");
  return paired;
}

async function submit(accountId: string, tx: Transaction): Promise<string> {
  const signer = await signerFor(accountId);
  try {
    const response = await prepared(tx, accountId).executeWithSigner(signer);
    return response.transactionId.toString();
  } catch (e) {
    throw failure(e);
  }
}

const PAIRING_MS = 20_000;

class NoCode extends Error {}

function noCodeAfter(ms: number, coded: () => boolean): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => {
      if (!coded()) reject(new NoCode("WalletConnect gave no pairing code"));
    }, ms);
  });
}

function signatureMapIn(reply: unknown): string {
  const read = (v: unknown) => (typeof v === "object" && v !== null && "signatureMap" in v && typeof v.signatureMap === "string" ? v.signatureMap : null);
  const map = read(reply) ?? (typeof reply === "object" && reply !== null && "result" in reply ? read(reply.result) : null);
  if (!map) throw new Error("HashPack's reply carried no signature");
  return map;
}

export const hashpackWallet: WalletConnector = {
  provider: "hashpack",

  async prepare() {
    await connector();
  },

  async connect({ via, onPairing }) {
    const dapp = await connector();
    await forget(dapp);
    const extension = extensionOf(dapp);
    let session: Session;
    try {
      if (via === "extension" && extension) session = await dapp.connectExtension(extension);
      else {
        let coded = false;
        const pairing = dapp.connect((uri) => {
          coded = true;
          onPairing?.({ uri, extension: extension !== null, openWallet: () => void dapp.walletConnectModal.openModal({ uri }) });
        });
        pairing.catch(() => undefined);
        session = await Promise.race([pairing, noCodeAfter(PAIRING_MS, () => coded)]);
      }
    } catch (e) {
      if (e instanceof NoCode) {
        await forget(dapp);
        throw new WalletError("unreachable", { cause: e });
      }
      throw failure(e);
    } finally {
      dapp.walletConnectModal.closeModal();
    }
    const accountId = accountIn(session);
    if (!accountId) throw new WalletError("failed");
    return { accountId, autoAssociation: false };
  },

  async signChallenge(accountId, challenge) {
    const dapp = await connector();
    await signerFor(accountId);
    try {
      const reply: unknown = await dapp.signMessage({ signerAccountId: `${CHAIN}:${accountId}`, message: challenge });
      return toHex(extractFirstSignature(base64StringToSignatureMap(signatureMapIn(reply))));
    } catch (e) {
      throw failure(e);
    }
  },

  async associate(accountId, tokenIds) {
    await submit(accountId, association(accountId, tokenIds));
  },

  async disconnect() {
    const dapp = await starting?.catch(() => null);
    if (dapp) await forget(dapp);
  },
};
