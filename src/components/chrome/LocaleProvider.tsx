"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

const LocaleContext = createContext<{ locale: Locale; messages: Messages } | null>(null);

export function useLocaleMessages() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocaleMessages must be used inside LocaleProvider");
  return ctx;
}

export function LocaleProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: ReactNode }) {
  return <LocaleContext.Provider value={{ locale, messages }}>{children}</LocaleContext.Provider>;
}
