"use client";

import { useSyncExternalStore } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { useMyProfile } from "@/hooks/useMyProfile";
import { inviteHref } from "@/lib/utils/invite";

export function useInviteLink(locale: string, region?: string | null) {
  const { status } = useAuth();
  const me = useMyProfile();
  const origin = useSyncExternalStore(noSubscription, () => window.location.origin, () => "");

  const code = me.data?.referralCode || null;
  const href = inviteHref(locale, { code, region: region ?? me.data?.regionSlug ?? null });
  return {
    link: `${origin}${href}`,
    needsUsername: status === "signed-in" && me.isSuccess && !code,
  };
}

const noSubscription = () => () => {};
