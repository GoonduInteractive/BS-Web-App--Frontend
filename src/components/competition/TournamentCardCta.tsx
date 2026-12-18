"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/components/auth/AuthProvider";
import { BracketButton } from "@/components/ui/BracketButton";
import { entryKey, getMyEntry } from "@/lib/api/entries";

/**
 * A tournament card's one CTA. It goes to the tournament's page whatever it
 * says; on a card where registration is open it says REGISTER NOW, and VIEW
 * DETAILS once the signed-in player is in (the team, 2026-12-08: a REGISTER
 * still showing after registering confused people). The entry is the same
 * cached answer the registration sheet reads, so registering on the page
 * changes the card too.
 */
export function TournamentCardCta({
  slug,
  href,
  label,
  detailsLabel,
  registration,
}: {
  slug: string;
  href: string;
  label: string;
  detailsLabel: string;
  /** Registration is open, so the player's entry decides the label. */
  registration: boolean;
}) {
  const { status } = useAuth();
  const entry = useQuery({
    queryKey: entryKey(slug),
    queryFn: () => getMyEntry(slug),
    enabled: registration && status === "signed-in",
  });

  return (
    <BracketButton
      size="sm"
      href={href}
      className="px-3.5 py-4 text-[0.875rem] leading-none tracking-normal whitespace-nowrap"
    >
      {registration && entry.data?.registered ? detailsLabel : label}
    </BracketButton>
  );
}
