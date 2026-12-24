import { ComingSoon } from "@/components/chrome/ComingSoon";
import { hiddenSectionLabel, type HiddenSectionName } from "@/lib/hidden-sections";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

export function HiddenSection({
  section,
  locale,
  messages,
}: {
  section: HiddenSectionName;
  locale: Locale;
  messages: Messages;
}) {
  return <ComingSoon messages={messages} locale={locale} pageTitle={hiddenSectionLabel(section, messages)} />;
}
