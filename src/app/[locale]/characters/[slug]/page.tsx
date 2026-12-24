import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DetailBody } from "@/components/characters/DetailBody";
import { DetailHero } from "@/components/characters/DetailHero";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { getAdjacentCharacters, getCharacter, getCharacterSlugs, getOtherCharacters } from "@/lib/api/characters";
import { LOCALES, isLocale } from "@/lib/utils/locales";
import { getMessages } from "@/lib/utils/messages";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  const slugs = getCharacterSlugs();
  return LOCALES.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const character = await getCharacter(locale, slug).catch(() => null);
  if (!character) return {};

  return pageMetadata({
    locale,
    path: `/characters/${character.slug}`,
    title: `${character.name} | Beyond Service: Trial of the Gods`,
    description: character.intro[0] ?? character.lore[0] ?? character.name,
    image: character.image,
    imageAlt: character.name,
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const character = await getCharacter(locale, slug).catch(() => null);
  if (!character) notFound();

  const messages = getMessages(locale);
  const others = await getOtherCharacters(locale, slug);
  const adjacent = await getAdjacentCharacters(locale, slug);
  const link = (c: { name: string; slug: string }) => ({ name: c.name, href: `/${locale}/characters/${c.slug}` });

  return (
    <main>
      <DetailHero
        character={character}
        messages={messages}
        backHref={`/${locale}/characters`}
        adjacent={adjacent ? { prev: link(adjacent.prev), next: link(adjacent.next) } : null}
      />
      <DetailBody
        character={character}
        others={others}
        messages={messages}
        locale={locale}
      />
      <SiteFooter messages={messages} locale={locale} />
    </main>
  );
}
