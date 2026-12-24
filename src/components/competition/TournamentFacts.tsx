import { Scene } from "@/components/competition/Scene";
import { LazyTournamentHbarPrizes } from "@/components/hedera/lazy";
import { TornDivider } from "@/components/ui/TornDivider";
import { getTournamentPrize } from "@/lib/api/hedera";
import { daysUntil } from "@/lib/api/tournaments";
import { HEDERA_ON } from "@/lib/hedera/mode";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { Tournament } from "@/types/tournament";

export function TournamentFacts({
  tournament,
  messages,
  locale,
}: {
  tournament: Tournament;
  messages: Messages;
  locale: Locale;
}) {
  const t = messages.competition;
  const f = t.detail.facts;
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale === "ig" ? "ig" : "en-US", { month: "long", day: "numeric" }).format(
      new Date(iso),
    );

  const facts: { label: string; value: string }[] = [{ label: f.status, value: t.status[tournament.status] }];
  if (tournament.closesAt && (tournament.status === "registrationOpen" || tournament.status === "open")) {
    facts.push({
      label: f.timeRemaining,
      value: t.featured.days.replace("{n}", String(daysUntil(tournament.closesAt))),
    });
  }
  if (tournament.status === "active" && tournament.endsAt) {
    facts.push({ label: f.ends, value: date(tournament.endsAt) });
  }
  facts.push({ label: f.region, value: tournament.region });
  if (tournament.participants !== undefined) {
    facts.push({
      label: f.participants,
      value: t.featured.players.replace(
        "{n}",
        new Intl.NumberFormat("en-NG").format(tournament.participants),
      ),
    });
  }
  if (tournament.format) facts.push({ label: f.format, value: tournament.format });
  const prize = HEDERA_ON ? getTournamentPrize(tournament) : null;
  if (tournament.requiresExclusive) facts.push({ label: t.exclusive.entry, value: t.exclusive.badge });
  if (prize) facts.push({ label: messages.hedera.tournament.label, value: messages.hedera.tournament.fact[prize.type] });

  return (
    <section id="details" className="scroll-mt-20">
      <TornDivider edge="top" seed={6104} className="text-roster-top relative z-20 -mt-14" />
      <Scene
        scene="facts"
        as="dl"
        className="mx-auto flex w-full flex-wrap gap-x-10 gap-y-7 px-5 pt-16 lg:justify-center lg:gap-x-22 lg:gap-y-8 lg:px-20 lg:pt-[7.0625rem]"
      >
        {facts.map((fact) => (
          <div key={fact.label} data-fact>
            <dt className="text-menu-fg/92 font-body text-body-sm">{fact.label}</dt>
            <dd className="font-display text-menu-fg text-h6 mt-0.5 font-semibold tracking-[-0.055em] uppercase">
              {fact.value}
            </dd>
          </div>
        ))}
      </Scene>
      {prize && prize.type !== "cash" && prize.hbar.length > 0 ? <LazyTournamentHbarPrizes hbar={prize.hbar} messages={messages} locale={locale} /> : null}
    </section>
  );
}
