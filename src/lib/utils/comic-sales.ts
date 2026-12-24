import type { Messages } from "@/lib/utils/messages";
import type { CartLine, ComicFormat, ComicIssue } from "@/types/merch";

export function comicFormats(issue: Pick<ComicIssue, "formats">): ComicFormat[] {
  return (["online", "physical"] as const).filter((f) => issue.formats[f] !== undefined);
}

export function comicLabel(issue: ComicIssue, messages: Messages): string {
  const c = messages.merch.comics;
  return c.label
    .replace("{formats}", comicFormats(issue).map((f) => c.formatNames[f]).join(" · "))
    .replace("{volume}", issue.volume ? String(issue.volume) : "—")
    .replace("{chapter}", String(issue.chapter));
}

export function lineFormat(line: Pick<CartLine, "colourId">, issue: ComicIssue): ComicFormat {
  if (line.colourId === "online" || line.colourId === "physical") return line.colourId;
  return comicFormats(issue)[0] ?? "physical";
}

export function needsShipping(lines: readonly CartLine[], comics: readonly ComicIssue[]): boolean {
  return lines.some((line) => {
    const issue = comics.find((c) => c.slug === line.slug);
    return !issue || lineFormat(line, issue) === "physical";
  });
}
