import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GameHero } from "@/components/game/GameHero";
import { SoulsSection } from "@/components/game/SoulsSection";
import { StorySection } from "@/components/game/StorySection";
import { SummonsSection } from "@/components/game/SummonsSection";
import { TwoPathsSection } from "@/components/game/TwoPathsSection";
import { GateCurtain } from "@/components/gates/GateCurtain";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { GatePage, gateMetadata } from "@/components/gates/GatePage";
import { CharactersHero } from "@/components/characters/CharactersHero";
import { getCharacters } from "@/lib/api/characters";
import { gateHref, getGate } from "@/lib/gates";
import { isLocale } from "@/lib/utils/locales";
import { getMessages } from "@/lib/utils/messages";

export function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  return gateMetadata("theGame", params);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const messages = getMessages(locale);
  const characters = await getCharacters(locale);
  const next = getGate("characters");
  const nextHref = gateHref(locale, next);
  const nextCopy = messages.gates[next.id];

  return (
    <GatePage id="theGame" params={params}>
      <GameHero messages={messages} />
      <StorySection messages={messages} />
      <TwoPathsSection messages={messages} />
      <SoulsSection characters={characters} messages={messages} locale={locale} />
      <GateCurtain preview={<CharactersHero messages={messages} />} href={nextHref} title={nextCopy.title}>
        <SummonsSection messages={messages} nextHref={nextHref} footer={<SiteFooter messages={messages} locale={locale} />} />
      </GateCurtain>
    </GatePage>
  );
}
