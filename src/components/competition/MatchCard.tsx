import { Countdown } from "@/components/competition/Countdown";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { Match } from "@/types/tournament";

export function MatchCard({
  match,
  messages,
  locale,
  className,
}: {
  match: Match;
  messages: Messages;
  locale: Locale;
  className?: string;
}) {
  const t = messages.competition.detail.matchups;
  const [a, b] = match.sides;
  const lead = a && b && a.points !== undefined && b.points !== undefined ? (a.points >= b.points ? 0 : 1) : 0;

  const dated = match.scheduledAt ?? match.playedAt;
  const when = match.endsAt ? (
    <Countdown to={match.endsAt} pattern={t.ends} />
  ) : dated ? (
    matchDate(dated, locale)
  ) : null;

  return (
    <div
      className={cn(
        "ease-gate w-[16.9375rem] shrink-0 transition-transform duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <p className="bg-menu-fg font-display text-ink flex h-8 items-center pl-5.25 text-[1rem] leading-none font-semibold tracking-[-0.02em] uppercase">
        {when}
      </p>
      <div className="mt-3 space-y-3">
        {match.sides.map((side, index) => (
          <div key={index} className="flex h-18">
            <p className="bg-linen font-display text-ink flex w-[10.375rem] items-center pl-5.5 text-[2rem] leading-none font-semibold tracking-[-0.06em] uppercase">
              {side ? side.handle : t.nil}
            </p>
            <p
              className={cn(
                "font-display text-menu-fg flex flex-1 items-center justify-center gap-1 text-[1.5rem] leading-none font-semibold tracking-[-0.03em] uppercase",
                index === lead ? "bg-signal" : "bg-ember",
              )}
            >
              {side?.points !== undefined ? (
                <Points value={side.points} pattern={t.pts} />
              ) : (
                t.noPts
              )}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function matchDate(iso: string, locale: Locale): string {
  const parts = new Intl.DateTimeFormat(locale === "ig" ? "ig" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    // pinned so a build server on UTC doesn't shift match times
    timeZone: "Africa/Lagos",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("weekday")}, ${get("day")} ${get("month")} ${get("hour")}:${get("minute")} ${get("dayPeriod")}`;
}

function Points({ value, pattern }: { value: number; pattern: string }) {
  const [before, after] = pattern.split("{n}");
  return (
    <>
      {before}
      {new Intl.NumberFormat("en-NG", { useGrouping: false }).format(value)}
      <span className="text-[1.125rem]">{after}</span>
    </>
  );
}
