import { Newspaper } from "lucide-react";

import { EmptyState } from "@/components/ui/EmptyState";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

/**
 * The News page before the first article is published: its own lines (human,
 * 2026-12-18: the Coming Soon lines said nothing about the page) and a
 * newspaper for the glyph, with the way back home. See `EmptyState`.
 */
export function EmptyNews({ messages, locale }: { messages: Messages; locale: Locale }) {
  const t = messages.news.empty;
  return (
    <EmptyState
      icon={Newspaper}
      title={t.title}
      body={t.body}
      cta={{ href: `/${locale}`, label: messages.comingSoon.cta }}
      className="pt-14 md:pt-29.5"
    />
  );
}
