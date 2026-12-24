import { PanelTabs } from "@/components/ui/PanelTabs";
import type { Messages } from "@/lib/utils/messages";

export type CompetitionView = "tournaments" | "leaderboard";

export const TOURNAMENTS_ANCHOR = "tournaments";

export function CompetitionTabs({
  messages,
  active,
  onChange,
}: {
  messages: Messages;
  active: CompetitionView;
  onChange: (view: CompetitionView) => void;
}) {
  const t = messages.competition.tabs;

  return (
    <div id={TOURNAMENTS_ANCHOR} className="bg-roster-bottom border-menu scroll-mt-20 border-b pt-[3.8125rem]">
      <PanelTabs
        name="competition"
        label={t.label}
        tabs={[
          { key: "tournaments", label: t.tournaments },
          { key: "leaderboard", label: t.leaderboards },
        ]}
        active={active}
        onChange={onChange}
        className="mx-auto w-full gap-[1.875rem] px-5 lg:px-19"
      />
    </div>
  );
}
