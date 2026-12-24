import { EmptyState } from "@/components/ui/EmptyState";
import type { Messages } from "@/lib/utils/messages";
import type { TeamGroup } from "@/types/team";

export function EmptyTeam({ messages, group }: { messages: Messages; group: TeamGroup }) {
  const t = messages.about.team.empty[group];
  return <EmptyState glyph="people" title={t.title} body={t.body} className="mt-14 xl:mt-23" />;
}
