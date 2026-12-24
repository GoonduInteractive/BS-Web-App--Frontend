import en from "@/messages/en.json";
import ig from "@/messages/ig.json";

import type { Locale } from "./locales";

const MESSAGES = { en, ig } as const;

export type Messages = typeof en;

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale] as Messages;
}
