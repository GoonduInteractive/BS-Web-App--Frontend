import { TournamentAccordion } from "@/components/competition/TournamentAccordion";
import { Reveal } from "@/components/motion/Reveal";
import type { Messages } from "@/lib/utils/messages";

export function TournamentRules({
  name,
  running,
  messages,
}: {
  name: string;
  running: boolean;
  messages: Messages;
}) {
  const t = messages.competition.detail;

  return (
    <section className="mx-auto w-full px-5 pt-24 lg:px-20 lg:pt-45">
      <Reveal>
        <TournamentAccordion
          title={t.rules.title}
          defaultOpen={!running}
          expandLabel={t.toggle.expand}
          collapseLabel={t.toggle.collapse}
        >
          <div className="space-y-6 pb-2">
            {t.rules.groups.map((group) => (
              <div key={group.heading}>
                <h3 className="text-menu-fg/92 font-body text-body-sm font-semibold lg:text-body">{group.heading}</h3>
                <ul className="mt-1.25">
                  {group.items.map((item) => (
                    <li key={item} className="text-menu-fg/80 font-body text-body-sm flex gap-2 pl-2.5 leading-[1.5625rem] lg:text-body lg:gap-3 lg:leading-[1.61875rem]">
                      <span aria-hidden className="shrink-0 select-none">
                        •
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </TournamentAccordion>
      </Reveal>

      <Reveal delay={80} className="mt-10">
        <TournamentAccordion
          title={t.rewards.title}
          defaultOpen={!running}
          expandLabel={t.toggle.expand}
          collapseLabel={t.toggle.collapse}
        >
          <p className="text-menu-fg/80 font-body text-body-sm mt-1.25 leading-[1.5625rem] lg:text-body lg:leading-[1.61875rem]">
            {t.rewards.intro.replace("{name}", name)}
          </p>
          <div className="mt-6 flex flex-wrap gap-x-16 gap-y-8 pb-2">
            {t.rewards.groups.map((group) => (
              <div key={group.heading}>
                <h3 className="font-display text-menu-fg text-[1.0625rem] leading-6 font-semibold tracking-[-0.055em] uppercase lg:text-h6 lg:leading-7">
                  {group.heading}
                </h3>
                <ul className="mt-1">
                  {group.items.map((item) => (
                    <li key={item} className="text-menu-fg/80 font-body text-body-sm flex gap-2.5 pl-2.5">
                      <span aria-hidden className="shrink-0 select-none">
                        •
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </TournamentAccordion>
      </Reveal>
    </section>
  );
}
