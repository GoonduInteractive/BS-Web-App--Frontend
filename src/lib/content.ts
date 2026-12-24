import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { parse as parseYaml } from "yaml";
import type { z } from "zod";

import { DEFAULT_LOCALE, type Locale } from "@/lib/utils/locales";

const CONTENT_DIR = join(process.cwd(), "src/content");

export class ContentFileError extends Error {
  constructor(file: string, detail: string) {
    super(`${file}: ${detail}. Open the entry in /admin, complete the field and publish again.`);
    this.name = "ContentFileError";
  }
}

export type Entry<T> = { slug: string; data: T; body: string };

type Raw = { data: Record<string, unknown>; body: string };

function splitFrontmatter(text: string): Raw {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: text.trim() };
  const data = parseYaml(match[1]);
  return { data: data && typeof data === "object" ? (data as Record<string, unknown>) : {}, body: match[2].trim() };
}

function readRaw(file: string): Raw | null {
  return existsSync(file) ? splitFrontmatter(readFileSync(file, "utf8")) : null;
}

const isWritten = (v: unknown) => !(v === undefined || v === null || (typeof v === "string" && v.trim() === ""));

function validate<S extends z.ZodType>(schema: S, data: Record<string, unknown>, file: string): z.output<S> {
  const parsed = schema.safeParse(data);
  if (parsed.success) return parsed.data;
  const detail = parsed.error.issues
    .map((i) => `${i.path.join(".") || "frontmatter"}: ${i.message.includes("received undefined") ? "is required" : i.message}`)
    .join("; ");
  throw new ContentFileError(file.slice(process.cwd().length + 1), detail);
}

export function contentSlugs(collection: string): readonly string[] {
  const dir = join(CONTENT_DIR, collection, DEFAULT_LOCALE);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.slice(0, -3))
    .sort();
}

export function readEntry<S extends z.ZodType>(collection: string, locale: Locale, slug: string, schema: S): Entry<z.output<S>> | null {
  const enFile = join(CONTENT_DIR, collection, DEFAULT_LOCALE, `${slug}.md`);
  const en = readRaw(enFile);
  if (!en) return null;

  let data = validate(schema, en.data, enFile);
  let body = en.body;

  if (locale !== DEFAULT_LOCALE) {
    const ownFile = join(CONTENT_DIR, collection, locale, `${slug}.md`);
    const own = readRaw(ownFile);
    if (own) {
      const merged = { ...en.data };
      for (const [key, value] of Object.entries(own.data)) if (isWritten(value)) merged[key] = value;
      data = validate(schema, merged, ownFile);
      if (own.body.trim()) body = own.body;
    }
  }

  return { slug, data, body };
}

export function readEntries<S extends z.ZodType>(collection: string, locale: Locale, schema: S): Entry<z.output<S>>[] {
  return contentSlugs(collection).flatMap((slug) => {
    const entry = readEntry(collection, locale, slug, schema);
    return entry ? [entry] : [];
  });
}
