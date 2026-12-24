"use client";

import { usePathname } from "next/navigation";

import { BracketButton } from "@/components/ui/BracketButton";
import { authHref } from "@/lib/utils/auth-links";
import type { Messages } from "@/lib/utils/messages";

export function RegisterCta({ messages, locale }: { messages: Messages; locale: string }) {
  const pathname = usePathname();

  return (
    <BracketButton
      brackets={false}
      href={authHref(locale, "sign-up", pathname)}
      className="px-2.5 py-2 text-[0.8125rem] tracking-normal whitespace-nowrap md:px-4 md:py-2.5 md:text-[0.875rem]"
    >
      <span className="md:hidden lg:inline xl:hidden">
        {messages.register.ctaShort}
      </span>
      <span className="hidden md:inline lg:hidden xl:inline">
        {messages.register.cta}
      </span>
    </BracketButton>
  );
}
