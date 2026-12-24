import { TornBanner } from "@/components/ui/TornBanner";
import type { Messages } from "@/lib/utils/messages";
import type { ComicIssue } from "@/types/merch";

export function ComicBanner({
  issue,
  messages,
  priority = false,
}: {
  issue: ComicIssue;
  messages: Messages;
  priority?: boolean;
}) {
  const t = messages.merch.comics;
  const copy = issue.copy;
  const { cover } = issue;

  return (
    <TornBanner
      figure={cover.figure}
      alt={copy.coverAlt}
      figureClass="scale-[1.28] object-contain object-[76%_center]"
      seamClass={cover.seam}
      fieldClass={cover.field}
      chipClass={cover.chip}
      volume={copy.volume}
      title={copy.coverTitle}
      author={t.partner}
      seed={issue.volume * 913}
      priority={priority}
    />
  );
}
