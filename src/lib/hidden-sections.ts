import { HEDERA_ON } from "@/lib/hedera/mode";
import type { Messages } from "@/lib/utils/messages";

export type HiddenSectionName = "merch" | "comics" | "competition" | "hedera";

export const HIDDEN_SECTIONS: readonly HiddenSectionName[] = HEDERA_ON ? [] : ["hedera"];

export function isHidden(section: HiddenSectionName): boolean {
  return HIDDEN_SECTIONS.includes(section);
}

export function hiddenSectionOf(path: string): HiddenSectionName | null {
  const first = path.split("/").filter(Boolean)[0];
  return HIDDEN_SECTIONS.find((section) => section === first) ?? null;
}

export function hiddenSectionLabel(section: HiddenSectionName, messages: Messages): string {
  switch (section) {
    case "merch":
      return messages.nav.merch;
    case "comics":
      return messages.nav.comics;
    case "competition":
      return messages.gates.competition.title;
    case "hedera":
      return messages.nav.hedera;
  }
}
