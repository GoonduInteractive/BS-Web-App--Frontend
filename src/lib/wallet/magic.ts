import { HederaExtension } from "@magic-ext/hedera";
import { OAuthExtension } from "@magic-ext/oauth2";
import type { Transaction } from "@hiero-ledger/sdk";
import { Magic, MagicRPCError, RPCErrorCode } from "magic-sdk";
import { z } from "zod";

import { HEDERA_NETWORK } from "@/lib/hedera/mode";

import { said, toHex } from "./encoding";
import { WalletError, type WalletConnector } from "./types";

const KEY = process.env.NEXT_PUBLIC_MAGIC_PUBLISHABLE_KEY ?? "";

function create() {
  return new Magic(KEY, { extensions: { hedera: new HederaExtension({ network: HEDERA_NETWORK }), oauth2: new OAuthExtension() } });
}

let magic: ReturnType<typeof create> | null = null;
const instance = () => (magic ??= create());

const LOAD_MS = 20_000;

async function loaded(): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      instance().preload(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Magic didn't load")), LOAD_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

const publicKeyReply = z.object({ accountId: z.string().regex(/^\d+\.\d+\.\d+$/), publicKeyDer: z.string().min(1) });

async function account(): Promise<z.infer<typeof publicKeyReply>> {
  const reply = publicKeyReply.safeParse(await instance().hedera.getPublicKey());
  if (!reply.success) throw new WalletError("failed", { cause: reply.error });
  return reply.data;
}

function bytes(value: unknown): Uint8Array {
  if (value instanceof Uint8Array) return value;
  if (Array.isArray(value)) return Uint8Array.from(value);
  if (typeof value === "string") {
    const hex = value.startsWith("0x") ? value.slice(2) : value;
    if (/^(?:[0-9a-f]{2})+$/i.test(hex)) return Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));
  }
  if (typeof value === "object" && value !== null) {
    const values = "data" in value && Array.isArray(value.data) ? value.data : Object.values(value);
    if (values.length > 0 && values.every((v) => typeof v === "number")) return Uint8Array.from(values);
  }
  throw new WalletError("failed", { cause: new Error("Magic answered a signature in a shape it doesn't use") });
}

const DECLINED: number[] = [RPCErrorCode.UserRejectedAction, RPCErrorCode.RequestCancelled];

function failure(e: unknown): WalletError {
  if (e instanceof WalletError) return e;
  if (e instanceof MagicRPCError && DECLINED.includes(Number(e.code))) return new WalletError("rejected", { cause: e });
  if (/cancel|reject|closed by (the )?user/i.test(said(e))) return new WalletError("rejected", { cause: e });
  return new WalletError("failed", { cause: e });
}

async function signIn(method: "google" | "email", email: string | undefined): Promise<void> {
  const m = instance();
  const current = (await m.user.isLoggedIn()) ? ((await m.user.getInfo()).email ?? "").toLowerCase() : null;
  if (method === "google") {
    if (current !== null) await m.user.logout();
    await m.oauth2.loginWithPopup({ provider: "google" });
    return;
  }
  const wanted = (email ?? "").trim().toLowerCase();
  if (!wanted) throw new WalletError("failed");
  if (current === wanted) return;
  if (current !== null) await m.user.logout();
  await m.auth.loginWithEmailOTP({ email: wanted });
}

type Chain = typeof import("./transactions");

async function submit(accountId: string, build: (chain: Chain) => Transaction, options?: { alreadyAssociated?: boolean }): Promise<string> {
  const m = instance();
  try {
    if (!(await m.user.isLoggedIn())) throw new WalletError("failed");
    const key = await account();
    if (key.accountId !== accountId) throw new WalletError("mismatch");
    const chain = await import("./transactions");
    return await chain.signAndSend(build(chain), accountId, key.publicKeyDer, async (message) => bytes(await m.hedera.sign(message)), options);
  } catch (e) {
    throw failure(e);
  }
}

export const magicWallet: WalletConnector = {
  provider: "magic",

  async prepare() {
    await instance().preload();
  },

  async connect({ method = "email", email }) {
    try {
      await loaded();
      await signIn(method, email);
      const key = await account();
      return { accountId: key.accountId, publicKey: key.publicKeyDer, autoAssociation: true };
    } catch (e) {
      throw failure(e);
    }
  },

  async signChallenge(accountId, challenge) {
    try {
      const key = await account();
      if (key.accountId !== accountId) throw new WalletError("mismatch");
      return toHex(bytes(await instance().hedera.sign(new TextEncoder().encode(challenge))));
    } catch (e) {
      throw failure(e);
    }
  },

  async associate(accountId, tokenIds) {
    await submit(accountId, (chain) => chain.association(accountId, tokenIds), { alreadyAssociated: true });
  },

  async disconnect() {
    if (magic && (await magic.user.isLoggedIn().catch(() => false))) await magic.user.logout().catch(() => undefined);
  },
};
