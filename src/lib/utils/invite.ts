/**
 * Invite links (the backend, 2026-11-19): Create Account with the inviting
 * player's referral code and, from the Active Player Map, the region they're
 * bringing friends to. Sign-up reads the code (`readReferral`), shows it
 * fixed and sends it as `referral_code`.
 *
 *   /en/sign-up?ref=ada&region=lagos
 *
 * THE CODE IS THE PLAYER'S `referral_code` (spec of 2026-11-20), the same
 * value as their username, which the API generates at sign-up when none is
 * given. The region is its slug, readable in a shared link.
 *
 * SIGN-UP NO LONGER READS THE REGION (the team, 2026-12-08: a region is the
 * league a player competes in, chosen at a tournament's registration, not at
 * sign-up). Links keep `?region=` so the ones already shared still open.
 */

/**
 * What a code may look like: a username's characters (Edit Profile's rule,
 * without the @), with room for a generated one's length. Anything else in
 * `?ref=` is ignored rather than sent.
 */
const CODE = /^[a-zA-Z0-9_.-]{2,64}$/;

/** The path an invite opens: Create Account in the inviter's language. */
export function inviteHref(locale: string, { code, region }: { code?: string | null; region?: string | null } = {}): string {
  const params = new URLSearchParams();
  if (code) params.set("ref", code);
  if (region) params.set("region", region);
  const query = params.toString();
  return `/${locale}/sign-up${query ? `?${query}` : ""}`;
}

/** The referral code a link carries, or nothing for anything that can't be one. */
export function readReferral(raw: string | null): string | null {
  const code = raw?.trim().replace(/^@/, "") ?? "";
  return CODE.test(code) ? code : null;
}
