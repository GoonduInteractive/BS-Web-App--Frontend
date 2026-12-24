"use client";

import { ProfileCard } from "@/components/profile/ProfileCard";
import { useMyProfile } from "@/hooks/useMyProfile";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

export function ProfileView({ messages, locale }: { messages: Messages; locale: Locale }) {
  const profile = useMyProfile();

  if (profile.data) return <ProfileCard profile={profile.data} messages={messages} locale={locale} />;
  if (profile.isError) {
    return (
      <p role="alert" className="text-menu-fg/85 font-body text-body mx-auto max-w-[56.5rem] py-24 text-center">
        {messages.auth.errors.unknown}
      </p>
    );
  }
  return <div aria-busy className="bg-pitch mx-auto min-h-[43.625rem] w-full max-w-[56.5rem] rounded-[1.25rem]" />;
}
