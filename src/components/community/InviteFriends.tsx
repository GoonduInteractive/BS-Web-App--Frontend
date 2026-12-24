"use client";

import Link from "next/link";

import { BracketButton } from "@/components/ui/BracketButton";
import { toast } from "@/components/ui/Toaster";
import { useInviteLink } from "@/hooks/useInviteLink";
import { cn } from "@/lib/utils/cn";
import type { Messages } from "@/lib/utils/messages";

export function InviteFriends({
  region,
  body,
  messages,
  locale,
  className,
}: {
  region: { slug: string; name: string } | null;
  body?: string;
  messages: Messages;
  locale: string;
  className?: string;
}) {
  const t = messages.community.invite;
  const { link, needsUsername } = useInviteLink(locale, region?.slug);

  return (
    <div className={cn("max-w-[19.5rem]", className)}>
      <h2 className="text-menu-fg font-body text-body-sm leading-none">
        {region ? t.titleRegion.replace("{region}", region.name.toUpperCase()) : t.title}
      </h2>
      <p className="text-menu-fg/52 font-body mt-4.5 max-w-[14.5rem] text-[0.75rem] leading-4">{body ?? t.body}</p>
      {needsUsername ? (
        <p className="text-menu-fg/80 font-body mt-3 max-w-[16rem] text-[0.75rem] leading-4">
          {t.setUsername}{" "}
          <Link
            href={`/${locale}/profile/edit`}
            className="text-menu-fg focus-visible:outline-signal underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t.setUsernameCta}
          </Link>
        </p>
      ) : null}

      <label className="sr-only" htmlFor="community-invite-link">
        {t.linkLabel}
      </label>
      <input
        id="community-invite-link"
        type="text"
        readOnly
        value={link}
        onFocus={(event) => event.currentTarget.select()}
        className="border-ash text-disabled-fg font-body focus-visible:outline-signal mt-2.5 h-12.25 w-full rounded border-2 bg-transparent pl-3.75 text-[0.875rem] leading-none focus-visible:outline-2 focus-visible:outline-offset-2"
      />

      <div className="mt-4.75">
        <BracketButton
          size="xs"
          onClick={() => {
            void navigator.clipboard
              ?.writeText(link)
              .then(() => toast(t.copied))
              .catch(() => {});
          }}
          className="font-display px-2.75 py-2.25 text-[0.875rem] leading-none tracking-normal whitespace-nowrap"
        >
          {t.copy}
        </BracketButton>
      </div>
    </div>
  );
}
