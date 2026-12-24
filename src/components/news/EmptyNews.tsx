import { EmptyState } from "@/components/ui/EmptyState";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

export function EmptyNews({ messages, locale }: { messages: Messages; locale: Locale }) {
  const t = messages.news.empty;
  return (
    <EmptyState
      glyph="drum"
      title={t.title}
      body={t.body}
      cta={{ href: `/${locale}`, label: messages.comingSoon.cta }}
      className="pt-14 md:pt-29.5"
    />
  );
}
