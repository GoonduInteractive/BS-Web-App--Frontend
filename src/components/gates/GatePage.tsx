import { notFound } from "next/navigation";

import { GateSection } from "@/components/gates/GateSection";
import { gateHref, getGate, nextGate, type Gate, type GateId } from "@/lib/gates";
import { isLocale, type Locale } from "@/lib/utils/locales";
import { getMessages, type Messages } from "@/lib/utils/messages";
import { pageMetadata } from "@/lib/seo";

export async function GatePage({
  id,
  params,
  children,
}: {
  id: GateId;
  params: Promise<{ locale: string }>;
  children?: React.ReactNode;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return <main data-gate={getGate(id).slug}>{children}</main>;
}

export function gatePreview(gate: Gate, locale: Locale, messages: Messages) {
  const copy = messages.gates[gate.id];
  const after = nextGate(gate);
  return (
    <GateSection
      gate={gate}
      chip={copy.chip}
      title={copy.title}
      cta={copy.cta}
      href={gateHref(locale, gate)}
      plateAlt={copy.plateAlt}
      characterAlt={messages.gates.characterAlt}
      next={after.id}
      cueLabel={messages.gates.cue[after.id]}
    />
  );
}

export async function gateMetadata(id: GateId, params: Promise<{ locale: string }>) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const messages = getMessages(locale);
  const copy = messages.gates[id];
  const description: Record<GateId, string> = {
    theGame: messages.theGame.hero.body,
    characters: messages.characters.hero.aside,
    community: messages.site.description,
    competition: messages.competition.hero.body.split("\n").slice(0, 2).join(" "),
  };
  return pageMetadata({
    locale,
    path: `/${getGate(id).slug}`,
    title: `${copy.title} | Beyond Service: Trial of the Gods`,
    description: description[id],
  });
}
