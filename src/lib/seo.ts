import type { Metadata } from "next";

import { hiddenSectionLabel, hiddenSectionOf, type HiddenSectionName } from "@/lib/hidden-sections";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/utils/locales";
import { getMessages } from "@/lib/utils/messages";

export const SITE_NAME = "Beyond Service: Trial of the Gods";
export const STUDIO_NAME = "Goondu Games";
export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
);

export const OG_IMAGE = { url: "/assets/og/beyond-service.jpg", width: 1200, height: 630 } as const;

const OG_LOCALE: Record<Locale, string> = { en: "en_NG", ig: "ig_NG" };

export function localePath(locale: Locale, path: string): string {
  const clean = path === "/" ? "" : path.replace(/\/$/, "");
  return `/${locale}${clean}`;
}

type PageMetadataInput = {
  locale: Locale;
  path: string;
  title: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  published?: string;
  noIndex?: boolean;
};

export function pageMetadata(input: PageMetadataInput): Metadata {
  const hidden = hiddenSectionOf(input.path);
  return buildMetadata(
    hidden ? { locale: input.locale, path: input.path, ...comingSoonHead(input.locale, hidden), noIndex: true } : input,
  );
}

function comingSoonHead(locale: Locale, section: HiddenSectionName): { title: string; description: string } {
  const messages = getMessages(locale);
  return { title: `${hiddenSectionLabel(section, messages)} | ${SITE_NAME}`, description: messages.site.description };
}

function buildMetadata({
  locale,
  path,
  title,
  description,
  image,
  imageAlt,
  type = "website",
  published,
  noIndex = false,
}: PageMetadataInput): Metadata {
  const url = localePath(locale, path);
  const languages = Object.fromEntries(LOCALES.map((l) => [l, localePath(l, path)]));
  const card = image
    ? { url: image, alt: imageAlt ?? title }
    : { url: OG_IMAGE.url, width: OG_IMAGE.width, height: OG_IMAGE.height, alt: imageAlt ?? SITE_NAME };

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: { ...languages, "x-default": localePath(DEFAULT_LOCALE, path) },
    },
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      url,
      title,
      description,
      images: [card],
      ...(type === "article" && published ? { publishedTime: published } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [card.url],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

export function jsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
