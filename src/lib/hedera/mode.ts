/**
 * Whether the Hedera section runs, and on what.
 *
 * - `live`: the real endpoints (`/v1/hedera/*`, in the API spec since
 *   2026-12-04), through `lib/api/hedera-live.ts`. `NEXT_PUBLIC_HEDERA_MODE=live`.
 * - `mock`: the in-browser mock (`lib/api/hedera-mock.ts`), every state
 *   forceable with `?mock=`. `NEXT_PUBLIC_HEDERA_MODE=mock`, or the older
 *   `NEXT_PUBLIC_HEDERA_MOCK=1`.
 * - `off`: neither set - production, and any branch this merges into. Every
 *   Hedera route is the Coming Soon page (`lib/hidden-sections.ts`) and the
 *   profile, checkout and tournament pages show none of their Hedera parts.
 *
 * Inlined at build (`NEXT_PUBLIC_`), so the branch a mode doesn't take is
 * dropped from the bundle.
 */
export type HederaMode = "live" | "mock" | "off";

function mode(): HederaMode {
  const asked = process.env.NEXT_PUBLIC_HEDERA_MODE;
  if (asked === "live" || asked === "mock") return asked;
  return process.env.NEXT_PUBLIC_HEDERA_MOCK === "1" ? "mock" : "off";
}

export const HEDERA_MODE: HederaMode = mode();

export const HEDERA_ON = HEDERA_MODE !== "off";

export const HEDERA_LIVE = HEDERA_MODE === "live";

export type HederaNetwork = "mainnet" | "testnet";

/**
 * The network the wallets pair, sign and pay on, and the HashScan links point
 * at. `NEXT_PUBLIC_HEDERA_NETWORK=mainnet` for the live site (human,
 * 2026-12-05); anything else is testnet, which the development backend uses.
 * It has to match the network of the backend the site talks to: a wallet
 * linked on one network is unknown to a backend on the other. Inlined at
 * build, like the mode.
 */
export const HEDERA_NETWORK: HederaNetwork = process.env.NEXT_PUBLIC_HEDERA_NETWORK === "mainnet" ? "mainnet" : "testnet";
