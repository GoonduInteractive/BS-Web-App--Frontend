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

export const HEDERA_NETWORK: HederaNetwork = process.env.NEXT_PUBLIC_HEDERA_NETWORK === "mainnet" ? "mainnet" : "testnet";
