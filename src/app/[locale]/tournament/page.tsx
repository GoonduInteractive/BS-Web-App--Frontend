import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HiddenSection } from "@/components/chrome/HiddenSection";
import { ActiveTournaments } from "@/components/competition/ActiveTournaments";
import { CompetitionHero } from "@/components/competition/CompetitionHero";
import { CompetitionPanels } from "@/components/competition/CompetitionPanels";
import { TOURNAMENTS_ANCHOR } from "@/components/competition/CompetitionTabs";
import { EarnAchievements } from "@/components/competition/EarnAchievements";
import { FeaturedTournament } from "@/components/competition/FeaturedTournament";
import { GodsWatching } from "@/components/competition/GodsWatching";
import { HallOfAscension } from "@/components/competition/HallOfAscension";
import { Leaderboard } from "@/components/competition/Leaderboard";
import { RegionalLeagues } from "@/components/competition/RegionalLeagues";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { GateCurtain } from "@/components/gates/GateCurtain";
import { GatePage, gateMetadata, gatePreview } from "@/components/gates/GatePage";
import { orOnRequest } from "@/lib/api/build";
import { getLeaderboard } from "@/lib/api/leaderboard";
import { getGate, nextGate } from "@/lib/gates";
import { isHidden } from "@/lib/hidden-sections";
import { isLocale } from "@/lib/utils/locales";
import { getMessages } from "@/lib/utils/messages";

export function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  return gateMetadata("competition", params);
}

export const revalidate = 3600;

const SHOW_ACHIEVEMENTS = false;

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const messages = getMessages(locale);
  if (isHidden("competition")) return <HiddenSection section="competition" locale={locale} messages={messages} />;

  const next = nextGate(getGate("competition"));
  const nextCopy = messages.gates[next.id];
  const board = await orOnRequest("competition (leaderboard)", getLeaderboard);

  return (
    <GatePage id="competition" params={params}>
      <CompetitionHero messages={messages} />
      <div className="bg-roster">
        <CompetitionPanels
          messages={messages}
          tournaments={
            <>
              <FeaturedTournament messages={messages} locale={locale} />
              <ActiveTournaments messages={messages} locale={locale} />
              {SHOW_ACHIEVEMENTS ? <EarnAchievements messages={messages} /> : null}
              <RegionalLeagues messages={messages} />
              <HallOfAscension messages={messages} locale={locale} />
            </>
          }
          leaderboard={
            <Leaderboard podium={board.podium} rows={board.rows} messages={messages} />
          }
        />
        <GateCurtain preview={gatePreview(next, locale, messages)} href={`/${locale}`} gate={next.id} title={nextCopy.title}>
          <GodsWatching
            messages={messages}
            nextGate={next.id}
            tournamentsHref={`#${TOURNAMENTS_ANCHOR}`}
            footer={<SiteFooter messages={messages} locale={locale} />}
          />
        </GateCurtain>
      </div>
    </GatePage>
  );
}
