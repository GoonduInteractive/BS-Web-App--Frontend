import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SiteFooter } from "@/components/chrome/SiteFooter";
import { CommunityBoard } from "@/components/community/CommunityBoard";
import { GatePage } from "@/components/gates/GatePage";
import { orOnRequest } from "@/lib/api/build";
import { getWallNotes } from "@/lib/api/community";
import { getActivePlayers } from "@/lib/api/players";
import { handFont } from "@/lib/hand-font";
import { pageMetadata } from "@/lib/seo";
import { isLocale } from "@/lib/utils/locales";
import { getMessages } from "@/lib/utils/messages";

export const revalidate = 300;

export function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return params.then(({ locale }) => {
    if (!isLocale(locale)) return {};
    const t = getMessages(locale).community.meta;
    return pageMetadata({ locale, path: "/community", title: t.title, description: t.description });
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const messages = getMessages(locale);
  const [notes, players] = await orOnRequest("community", () => Promise.all([getWallNotes(), getActivePlayers()]));

  return (
    <GatePage id="community" params={params}>
      <div className={handFont.variable}>
        <CommunityBoard
          notes={notes}
          hotspots={players.hotspots}
          activeTotal={players.active}
          regionCounts={players.regions}
          messages={messages}
          locale={locale}
        />
        <SiteFooter messages={messages} locale={locale} />
      </div>
    </GatePage>
  );
}
