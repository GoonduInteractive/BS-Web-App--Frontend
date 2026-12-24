import type { Messages } from "@/lib/utils/messages";

export type TileField = "linen" | "crimson" | "white";

export type ProductColour = {
  id: string;
  labelKey?: keyof Messages["merch"]["colours"];
  label?: string;
  swatch: string;
};

export type ProductSize = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export type ProductCopy = { name: string; description: string; imageAlt: string };

export type ProductVariant = {
  id: string;
  colourId: string;
  size: string;
  price: number;
  stock: number | null;
};

export type Product = {
  slug: string;
  copy: ProductCopy;
  price: number;
  image: string;
  tile: TileField;
  exclusive: boolean;
  colours: readonly ProductColour[];
  sizes: readonly string[];
  variants?: readonly ProductVariant[];
};

export type ListingEntry = {
  id: string;
  slug: string;
};

export type ComicFormat = "online" | "physical";

export type IssueCopy = {
  title: string;
  volume: string;
  meta: string;
  format: string;
  description: string;
  coverAlt: string;
  coverTitle: string;
};

export type ComicIssue = {
  slug: string;
  copy: IssueCopy;
  formats: Partial<Record<ComicFormat, number>>;
  variants?: Partial<Record<ComicFormat, string>>;
  stock?: Partial<Record<ComicFormat, number | null>>;
  volume: number;
  chapter: number;
  chapterId?: string;
  cover: {
    image?: string;
    titled?: boolean;
    band: string;
    field: string;
    seam: string;
    figureMode: "figure" | "field";
    align: "left" | "center";
    chip: string;
    figure: string;
    figureClass: string;
    prop?: string;
    propClass?: string;
  };
};

export type CartLine = {
  slug: string;
  colourId: string;
  size: string;
  quantity: number;
  variantId?: string;
};

export type Order = {
  reference: string;
  lines: readonly CartLine[];
  subtotal: number;
  pointsDiscount: number;
  shipping: number;
  total: number;
};
