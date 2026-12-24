"use client";

import { Gamepad2 } from "lucide-react";
import type { ReactNode } from "react";

import { Notice } from "@/components/hedera/bits";
import { useHederaAccess } from "@/hooks/useHedera";
import type { Messages } from "@/lib/utils/messages";

export function HederaGate({ messages, locale, children }: { messages: Messages; locale: string; children: ReactNode }) {
  const access = useHederaAccess();
  if (access.data?.needsGame) {
    const t = messages.profile.play;
    return <Notice icon={Gamepad2} title={t.title} body={t.body} cta={{ href: `/${locale}/profile`, label: t.connect }} />;
  }
  return <>{children}</>;
}
