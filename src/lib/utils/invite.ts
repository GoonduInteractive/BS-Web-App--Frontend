const CODE = /^[a-zA-Z0-9_.-]{2,64}$/;

export function inviteHref(locale: string, { code, region }: { code?: string | null; region?: string | null } = {}): string {
  const params = new URLSearchParams();
  if (code) params.set("ref", code);
  if (region) params.set("region", region);
  const query = params.toString();
  return `/${locale}/sign-up${query ? `?${query}` : ""}`;
}

export function readReferral(raw: string | null): string | null {
  const code = raw?.trim().replace(/^@/, "") ?? "";
  return CODE.test(code) ? code : null;
}
