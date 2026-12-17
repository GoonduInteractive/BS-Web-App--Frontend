import { PanelTabs } from "@/components/ui/PanelTabs";
import type { Messages } from "@/lib/utils/messages";

export type CompetitionView = "tournaments" | "leaderboard";

/** The tab bar's id: links to the tournament list land on it (`#tournaments`). */
export const TOURNAMENTS_ANCHOR = "tournaments";

/**
 * Tournaments / Leaderboards, in the bar under the hero. The row is the shared
 * `PanelTabs`; this file is its placement - the bar's ground and rule, the 61 of
 * air above the tabs, the container. The list runs 4px outside the container
 * because the underline runs past its label on both sides (padding on the tab).
 *
 * THE BAR IS `#tournaments`, where links to the tournament list land (the page
 * foot's REGISTER FOR A TOURNAMENT, a closed tournament's page). It sits above
 * both panels, so the scroll lands whichever is showing, and `CompetitionPanels`
 * switches back to the tournaments. 80px clear of the top: the header covers 104,
 * and the bar's own 61 of air puts the tabs below it.
 */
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
