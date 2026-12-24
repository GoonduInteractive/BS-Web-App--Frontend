import { cache } from "react";

import { categoryName, categoryNames } from "@/lib/api/categories";
import { contentSlugs, readEntries, type Entry } from "@/lib/content";
import { articleFrontmatter, type ArticleFrontmatter } from "@/lib/schemas/news";
import type { Locale } from "@/lib/utils/locales";
import type { Article, ArticleCover } from "@/types/news";

const COLLECTION = "news";

export class ArticleNotFoundError extends Error {
  constructor(slug: string) {
    super(`No article for slug "${slug}"`);
    this.name = "ArticleNotFoundError";
  }
}

function toArticle(locale: Locale, { slug, data: fm, body }: Entry<ArticleFrontmatter>): Article {
  const cover: ArticleCover =
    fm.coverStyle === "torn"
      ? { kind: "torn", src: fm.image, band: fm.band, volume: fm.volume, title: fm.coverTitle ?? fm.title, fit: fm.coverFit }
      : { kind: "image", src: fm.image };

  return {
    slug,
    locale,
    title: fm.title,
    excerpt: fm.excerpt,
    imageAlt: fm.imageAlt,
    author: fm.author,
    cover,
    bodyImage: fm.bodyImage,
    body,
    tags: fm.tags.map((slug) => ({ slug, name: categoryName(categoryNames(locale), slug) })),
    published: fm.published,
  };
}

export function getArticleSlugs(): readonly string[] {
  return contentSlugs(COLLECTION);
}

const readList = cache((locale: Locale): readonly Article[] =>
  readEntries(COLLECTION, locale, articleFrontmatter)
    .map((entry) => toArticle(locale, entry))
    .sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug)),
);

export async function getArticles(locale: Locale): Promise<readonly Article[]> {
  return readList(locale);
}

export async function getArticle(locale: Locale, slug: string): Promise<Article> {
  const article = readList(locale).find((a) => a.slug === slug);
  if (!article) throw new ArticleNotFoundError(slug);
  return article;
}

export async function getFeatured(locale: Locale): Promise<{ lead: Article | null; beside: readonly Article[] }> {
  const articles = readList(locale);
  return { lead: articles[0] ?? null, beside: articles.slice(1, 3) };
}

export async function getMoreNews(locale: Locale): Promise<readonly Article[]> {
  return readList(locale).slice(3);
}

export async function getRelatedArticles(locale: Locale, slug: string): Promise<readonly Article[]> {
  return readList(locale)
    .filter((a) => a.slug !== slug)
    .slice(0, 3);
}
