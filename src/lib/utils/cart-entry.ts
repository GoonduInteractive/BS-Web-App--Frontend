import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import { lineFormat } from "@/lib/utils/comic-sales";
import type { CartLine, ComicIssue, Product, TileField } from "@/types/merch";

const FIELD: Record<TileField, string> = {
  linen: "bg-linen",
  crimson: "bg-crimson",
  white: "bg-menu-fg",
};

export type CartEntry = {
  line: CartLine;
  slug: string;
  name: string;
  image: string;
  price: number;
  tileClass: string;
  href: string;
  variant: boolean;
  formatLabel?: string;
  singleCopy: boolean;
  stock: number | null;
};

export function resolveCartLines({
  lines,
  products,
  comics,
  messages,
  locale,
}: {
  lines: readonly CartLine[];
  products: readonly Product[];
  comics: readonly ComicIssue[];
  messages: Messages;
  locale: Locale;
}): CartEntry[] {
  const t = messages.merch;

  return lines.flatMap((line): CartEntry[] => {
    const product = products.find((p) => p.slug === line.slug);
    if (product) {
      return [
        {
          line,
          slug: product.slug,
          name: product.copy.name,
          image: product.image,
          price: product.variants?.find((v) => v.id === line.variantId)?.price ?? product.price,
          tileClass: FIELD[product.tile],
          href: `/${locale}/merch/${product.slug}`,
          variant: true,
          singleCopy: false,
          stock: product.variants?.find((v) => v.id === line.variantId)?.stock ?? null,
        },
      ];
    }

    const issue = comics.find((c) => c.slug === line.slug);
    if (issue) {
      const format = lineFormat(line, issue);
      const copy = issue.copy;
      return [
        {
          line,
          slug: issue.slug,
          name: copy.title,
          image: issue.cover.image ?? issue.cover.figure,
          price: issue.formats[format] ?? 0,
          tileClass: issue.cover.band,
          href: `/${locale}/merch/comics/${issue.slug}`,
          variant: false,
          formatLabel: t.comics.formatNames[format],
          singleCopy: format === "online",
          stock: issue.stock?.[format] ?? null,
        },
      ];
    }

    return [];
  });
}

export function entryTotal(entry: CartEntry): number {
  return entry.price * (entry.singleCopy ? 1 : entry.line.quantity);
}
