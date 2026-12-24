import Image from "next/image";

import { Reveal } from "@/components/motion/Reveal";
import { getAchievements } from "@/lib/api/achievements";
import type { Messages } from "@/lib/utils/messages";
import type { Achievement } from "@/types/achievement";

export async function EarnAchievements({ messages }: { messages: Messages }) {
  const achievements = await getAchievements();
  const t = messages.competition.achievements;

  return (
    <section className="mx-auto w-full px-6 pt-24 lg:px-20 lg:pt-43">
      <Reveal
        as="h2"
        className="font-display text-menu-fg text-section-heading text-center font-semibold tracking-[-0.058em] uppercase"
      >
        {t.heading}
      </Reveal>
      <Reveal delay={80} className="mx-auto mt-5.5 max-w-178">
        <p className="text-menu-fg font-body text-body text-center">{t.subtitle}</p>
      </Reveal>

      <Reveal
        delay={160}
        className="mt-[3.8125rem] grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        {achievements.map((achievement) => (
          <AchievementCard key={achievement.slug} achievement={achievement} messages={messages} />
        ))}
      </Reveal>
    </section>
  );
}

function AchievementCard({
  achievement,
  messages,
}: {
  achievement: Achievement;
  messages: Messages;
}) {
  const t = messages.competition.achievements;
  const copy = t.items[achievement.copyKey as keyof typeof t.items];

  return (
    <article className="bg-parchment flex flex-col items-center px-3 pt-9.5 pb-11.5 text-center">
      <div className="flex h-35 items-center justify-center">
        <Image
          src={achievement.badge.src}
          alt=""
          width={achievement.badge.width}
          height={achievement.badge.height}
          className="h-auto w-[7.125rem] select-none"
        />
      </div>

      <h3 className="font-display text-onyx text-h3 mt-2.75 leading-[0.9] font-semibold tracking-[-0.05em] uppercase">
        {copy.title}
      </h3>
      <p className="text-ash/87 font-body text-body">{copy.requirement}</p>

      <p className="text-ash/75 font-body text-caption mt-8.75 uppercase">
        {t.rewardLabel}
      </p>
      <p className="text-ash font-body text-body mt-0.5 max-w-50 leading-[1.3] font-semibold">
        {copy.reward}
      </p>
    </article>
  );
}
