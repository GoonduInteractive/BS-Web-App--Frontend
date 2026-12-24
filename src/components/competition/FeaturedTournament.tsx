import { FeaturedCard } from "@/components/competition/FeaturedCard";
import { TrialIntro } from "@/components/competition/TrialIntro";
import { Reveal } from "@/components/motion/Reveal";
import { EmptyState } from "@/components/ui/EmptyState";
import { orOnRequest } from "@/lib/api/build";
import { getFeaturedTournament } from "@/lib/api/tournaments";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

export async function FeaturedTournament({
  messages,
  locale,
}: {
  messages: Messages;
  locale: Locale;
}) {
  const tournament = await orOnRequest("competition (featured)", () => getFeaturedTournament(locale));

  return (
    <section>
      <TrialIntro messages={messages} />

      <div className="mx-auto w-full px-6 pt-16 lg:px-20 lg:pt-25.25">
        <Reveal
          as="h2"
          className="font-display text-menu-fg text-section-heading font-semibold tracking-[-0.058em] uppercase"
        >
          {messages.competition.featured.heading}
        </Reveal>
        {tournament ? (
          <div className="mt-8 lg:mt-11">
            <FeaturedCard tournament={tournament} messages={messages} locale={locale} />
          </div>
        ) : (
          <EmptyState
            glyph="swords"
            title={messages.competition.featured.empty.title}
            body={messages.competition.featured.empty.body}
            className="mt-14 xl:mt-23"
          />
        )}
      </div>
    </section>
  );
}
