import { HederaExtension } from "@magic-ext/hedera";
import { OAuthExtension } from "@magic-ext/oauth2";
import type { Transaction } from "@hiero-ledger/sdk";
import { Magic, MagicRPCError, RPCErrorCode } from "magic-sdk";
import { z } from "zod";

import { HEDERA_NETWORK } from "@/lib/hedera/mode";

import { said, toHex } from "./encoding";
import { WalletError, type WalletConnector } from "./types";

/**
 * MAGIC, the embedded wallet (`magic-sdk` + `@magic-ext/hedera`, Google
 * through `@magic-ext/oauth2`). Loaded only when a Magic step runs
 * (`index.ts`). The wallet is made in the browser, never on Goondu's servers
 * (the backend dev, 2026-12-04): signing in (an emailed code, or Google) is
 * the whole of "create a wallet". Magic derives the Hedera key and answers the
 * account ID and the public key (DER), which verify needs: a fresh Magic
 * account isn't on the Mirror Node yet, so the backend checks the signature
 * against that key.
 *
 * The challenge is signed as its raw UTF-8 bytes, as Magic signs anything;
 * the signature goes up as hex.
 *
 * Magic keeps the player signed in for as long as Goondu's Magic dashboard
 * says (7 days by default). Paying or associating after that fails until the
 * player links again, since the site doesn't know which email the wallet uses.
 */

const KEY = process.env.NEXT_PUBLIC_MAGIC_PUBLISHABLE_KEY ?? "";

function create() {
  return new Magic(KEY, { extensions: { hedera: new HederaExtension({ network: HEDERA_NETWORK }), oauth2: new OAuthExtension() } });
}

let magic: ReturnType<typeof create> | null = null;
const instance = () => (magic ??= create());

/**
 * How long Magic's frame has to load. A refused key or domain, or no
 * connection, leaves it silent, and the sign-in would wait for ever.
 */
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

/** What `hedera_getPublicKey` answers. */
const publicKeyReply = z.object({ accountId: z.string().regex(/^\d+\.\d+\.\d+$/), publicKeyDer: z.string().min(1) });

async function account(): Promise<z.infer<typeof publicKeyReply>> {
  const reply = publicKeyReply.safeParse(await instance().hedera.getPublicKey());
  if (!reply.success) throw new WalletError("failed", { cause: reply.error });
  return reply.data;
}

/** Magic's iframe answers a signature as bytes, an array, an index-keyed object or hex, depending on how it was carried. */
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

/** The player closing Magic's code or Google window is a "no", not a failure. */
const DECLINED: number[] = [RPCErrorCode.UserRejectedAction, RPCErrorCode.RequestCancelled];

function failure(e: unknown): WalletError {
  if (e instanceof WalletError) return e;
  if (e instanceof MagicRPCError && DECLINED.includes(Number(e.code))) return new WalletError("rejected", { cause: e });
  if (/cancel|reject|closed by (the )?user/i.test(said(e))) return new WalletError("rejected", { cause: e });
  return new WalletError("failed", { cause: e });
}

/** Signs in with the email or Google account the player chose, leaving any other Magic session first. */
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

/**
 * Magic signs each node's copy of the transaction with the player's key, and
 * the page sends it and waits for the receipt. Hedera's SDK loads here, the
 * first time a Magic player associates or pays: signing in and linking don't
 * need it.
 */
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

  async associate(accountId, tokenId) {
    await submit(accountId, (chain) => chain.association(accountId, tokenId), { alreadyAssociated: true });
  },

  pay: (accountId, p) => submit(accountId, (chain) => chain.payment(accountId, p)),

  async disconnect() {
    if (magic && (await magic.user.isLoggedIn().catch(() => false))) await magic.user.logout().catch(() => undefined);
  },
};
