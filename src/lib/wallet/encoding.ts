/** Small helpers both wallets use, kept apart from Hedera's SDK so signing in doesn't load it. */

export const toHex = (bytes: Uint8Array): string => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

/** An error's own words, for telling a "no" from a breakage. */
export function said(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "object" && e !== null && "message" in e) return String(e.message);
  return String(e);
}
