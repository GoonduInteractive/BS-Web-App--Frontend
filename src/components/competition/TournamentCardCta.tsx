"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/components/auth/AuthProvider";
import { BracketButton } from "@/components/ui/BracketButton";
import { entryKey, getMyEntry } from "@/lib/api/entries";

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
