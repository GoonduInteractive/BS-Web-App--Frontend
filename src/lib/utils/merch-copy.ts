import type { Messages } from "@/lib/utils/messages";
import type { ComicIssue, ProductColour } from "@/types/merch";

export function colourLabel(colour: ProductColour, messages: Messages): string {
  return colour.label ?? (colour.labelKey ? messages.merch.colours[colour.labelKey] : colour.id);
}

export function sizeLabel(size: string, messages: Messages): string {
  return (messages.merch.sizes as Record<string, string>)[size] ?? size;
}

export function issueSynopsis(issue: ComicIssue): readonly string[] {
  return issue.copy.description ? [issue.copy.description] : [];
}
