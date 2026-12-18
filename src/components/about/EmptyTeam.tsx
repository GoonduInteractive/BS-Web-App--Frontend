import { Users } from "lucide-react";

import { EmptyState } from "@/components/ui/EmptyState";
import type { Messages } from "@/lib/utils/messages";
import type { TeamGroup } from "@/types/team";

/**
 * A team tab before its first person is published, in that tab's own words
 * (human, 2026-12-18: the Coming Soon lines said nothing about the section),
 * and a group of people for the glyph. No CTA: this sits inside the About page
 * under THE TEAM heading, between the story and the footer, and a BACK TO HOME
 * button in the middle of a page would point nowhere useful.
 */
export function EmptyTeam({ messages, group }: { messages: Messages; group: TeamGroup }) {
  const t = messages.about.team.empty[group];
  return <EmptyState icon={Users} title={t.title} body={t.body} className="mt-14 xl:mt-23" />;
}
