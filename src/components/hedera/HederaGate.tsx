"use client";

import { Gamepad2 } from "lucide-react";
import type { ReactNode } from "react";

import { Notice } from "@/components/hedera/bits";
import { useHederaAccess } from "@/hooks/useHedera";
import type { Messages } from "@/lib/utils/messages";

/**
 * A FALLBACK SINCE 2026-12-05. The API used to answer every Hedera call with
 * "No game profile linked" until the player's game account was connected; the
 * backend dropped that (Hedera works without a game account), so this no
 * longer shows. Kept for an API that still refuses: a signed-in player without
 * a game account would then see the profile's BEYOND SERVICE GAME ACCOUNT copy
 * and CONNECT GAME ACCOUNT, pointing at the profile, instead of a page of
 * errors. Signed out, or with a game account, the page shows as it is. No
 * frame draws it; it's the section's `Notice`.
 */
export function HederaGate({ messages, locale, children }: { messages: Messages; locale: string; children: ReactNode }) {
  const access = useHederaAccess();
  if (access.data?.needsGame) {
    const t = messages.profile.play;
    return <Notice icon={Gamepad2} title={t.title} body={t.body} cta={{ href: `/${locale}/profile`, label: t.connect }} />;
  }
  return <>{children}</>;
}
