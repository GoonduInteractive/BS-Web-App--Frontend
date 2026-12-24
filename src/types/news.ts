import type { Locale } from "@/lib/utils/locales";

export type ArticleTag = { slug: string; name: string };

export const BAND_COLOURS = [
  "dusk",
  "clot",
  "ember",
  "oxblood",
  "blood",
  "carmine",
  "crimson",
  "menu",
  "abyss",
  "ash",
] as const;

export type BandColour = (typeof BAND_COLOURS)[number];

export type ArticleCover =
  | { kind: "image"; src: string }
  | { kind: "torn"; src: string; band: BandColour; volume?: string; title: string; fit: "whole" | "fill" };

export type Article = {
  slug: string;
  locale: Locale;
  title: string;
  excerpt: string;
  imageAlt: string;
  author?: string;
  cover: ArticleCover;
  bodyImage?: string;
  body: string;
  tags: readonly ArticleTag[];
  published: string;
};
