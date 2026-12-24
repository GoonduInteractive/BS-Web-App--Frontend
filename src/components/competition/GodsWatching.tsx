import type { ReactNode } from "react";

import { ScrollCue } from "@/components/gates/ScrollCue";
import type { GateId } from "@/lib/gates";
import { Reveal } from "@/components/motion/Reveal";
import { BracketButton } from "@/components/ui/BracketButton";
import type { Messages } from "@/lib/utils/messages";

export function GodsWatching({
  messages,
  nextGate,
  action,
  tournamentsHref,
  footer,
}: {
  messages: Messages;
  nextGate?: GateId;
  action?: ReactNode;
  tournamentsHref: string;
  footer?: ReactNode;
}) {
  const t = messages.competition.gods;

  return (
    <section className="relative mx-auto w-full px-6 pt-62 pb-14 lg:px-20 lg:pt-78">
      <div className="relative lg:flex lg:items-start lg:justify-between">
        <div className="relative lg:pt-5.5 lg:pl-30">
          <div
            aria-hidden
            className="bg-ember absolute -top-10 right-6 h-[14.1875rem] w-7 lg:top-4 lg:right-auto lg:left-[1.0625rem] [mask-image:url(/assets/ornaments/nsibidi-glyphs-2.svg)] [mask-repeat:no-repeat] [mask-size:100%_100%]"
          />
          <Reveal
            as="h2"
            className="font-display text-menu-fg/89 max-w-96 text-[3.9375rem] leading-[0.87] font-semibold tracking-[-0.056em] uppercase lg:text-story-title"
          >
            {t.title}
          </Reveal>
        </div>

        <Reveal delay={80} className="mt-9 lg:mt-0 lg:mr-14.75 lg:w-88 lg:shrink-0">
          <p className="text-menu-fg/92 font-body text-body max-w-82 whitespace-pre-line">{t.body}</p>
          <div className="mt-7">
            {action ?? (
              <BracketButton
                href={tournamentsHref}
                className="px-4 py-4.75 text-center leading-tight tracking-normal lg:leading-none lg:whitespace-nowrap"
              >
                {t.cta}
              </BracketButton>
            )}
          </div>
        </Reveal>
      </div>

      {footer ? <div className="relative z-10 mt-24 lg:mt-[13.6875rem]">{footer}</div> : null}

      {nextGate ? (
        <Reveal delay={160} className={footer ? "flex justify-center pt-10" : "flex justify-center pt-24 lg:pt-[13.6875rem]"}>
          <ScrollCue gate={nextGate} label={t.cue} />
        </Reveal>
      ) : null}
    </section>
  );
}
