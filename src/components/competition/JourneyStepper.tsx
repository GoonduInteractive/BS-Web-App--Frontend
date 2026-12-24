import { Scene } from "@/components/competition/Scene";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { Stage, StageStatus } from "@/types/tournament";

export function JourneyStepper({ stages, messages, locale }: { stages: readonly Stage[]; messages: Messages; locale: Locale }) {
  const t = messages.competition.detail;

  return (
    <section className="mx-auto w-full px-5 pt-25 lg:px-20 lg:pt-[8.375rem]">
      <Reveal
        as="h2"
        className="font-display text-menu-fg text-h1 text-center leading-[0.91] font-semibold tracking-[-0.058em] uppercase md:leading-[4rem]"
      >
        {t.journey.heading}
      </Reveal>
      <Reveal delay={80} className="mx-auto mt-5 max-w-132 md:mt-1.5">
        <p className="text-menu-fg font-body text-body text-center">{t.journey.sub}</p>
      </Reveal>

      <Scene scene="stepper" as="ol" className="mx-3.75 mt-19 flex flex-col xl:mx-0 xl:mt-[4.4375rem] xl:flex-row xl:items-start xl:justify-center">
        {stages.map((stage, index) => {
          const next = stages[index + 1];
          const lit = stage.status !== "upcoming";
          return (
            <li key={stage.key} className="flex flex-col items-center xl:flex-row xl:items-start">
              <div data-stage className="flex w-full flex-col items-center xl:w-auto">
                <Chip status={stage.status}>{stage.label}</Chip>
                <p className="text-menu-fg font-body text-body mt-2.5 flex items-center justify-center gap-1.5 xl:mt-4.5">
                  {stage.status === "completed" ? <Tick /> : null}
                  {t.stageStatus[stage.status]}
                </p>
                {stage.startsAt || stage.endsAt ? (
                  <p className="text-menu-fg/60 font-body text-body-sm mt-1 text-center">{stageDates(stage, t.stageDates, locale)}</p>
                ) : null}
              </div>
              {next ? (
                <span
                  aria-hidden
                  data-link
                  className={cn(
                    "mt-2.75 mb-2.5 h-5 w-1 xl:my-0 xl:mt-[1.8125rem] xl:h-1 xl:w-12",
                    lit ? "bg-menu-fg" : "bg-cinder",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </Scene>
    </section>
  );
}

function stageDates(stage: Stage, copy: Messages["competition"]["detail"]["stageDates"], locale: Locale): string {
  const day = (iso: string) =>
    new Intl.DateTimeFormat(locale === "ig" ? "ig" : "en-US", { month: "short", day: "numeric", timeZone: "Africa/Lagos" }).format(new Date(iso));
  if (stage.startsAt && stage.endsAt) return copy.range.replace("{from}", day(stage.startsAt)).replace("{to}", day(stage.endsAt));
  if (stage.startsAt) return copy.from.replace("{date}", day(stage.startsAt));
  return copy.until.replace("{date}", day(stage.endsAt!));
}

const CHIP: Record<StageStatus, string> = {
  inProgress: "bg-amber text-ink",
  completed: "bg-lava text-menu-fg",
  upcoming: "bg-scar text-menu-fg",
};

function Chip({ status, children }: { status: StageStatus; children: string }) {
  return (
    <span
      className={cn(
        "font-display inline-grid h-15.5 w-full shrink-0 place-items-center px-5.5 text-[1.5625rem] leading-none font-semibold tracking-[-0.07em] uppercase whitespace-nowrap xl:w-auto",
        CHIP[status],
      )}
    >
      {children}
    </span>
  );
}

function Tick() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 12 12"
      className="size-3 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1.5 6.5l3 3L10.5 2" />
    </svg>
  );
}
