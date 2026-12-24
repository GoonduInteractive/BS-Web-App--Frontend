import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { BracketButton } from "@/components/ui/BracketButton";
import { TornPlate } from "@/components/ui/TornPlate";
import { formatPrice } from "@/lib/utils/price";
import { isRemoteImage } from "@/lib/utils/remote-image";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { Product, TileField } from "@/types/merch";

const FIELD: Record<TileField, string> = {
  linen: "bg-linen",
  crimson: "bg-crimson",
  white: "bg-menu-fg",
};

export function StoreHero({
  product,
  messages,
  locale,
  aside,
}: {
  product: Product;
  messages: Messages;
  locale: Locale;
  aside?: ReactNode;
}) {
  const t = messages.merch;
  const copy = product.copy;

  return (
    <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[59.375%_35.4%] lg:justify-between lg:gap-0">
      <Link
        href={`/${locale}/merch/${product.slug}`}
        className="focus-visible:outline-signal group block focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <div className={`relative aspect-[760/571] w-full overflow-hidden ${FIELD[product.tile]}`}>
          {product.exclusive ? (
            <span className="text-menu-fg font-body absolute top-5 left-5 z-10 inline-grid h-8.25 w-23 place-items-center text-[0.8125rem] font-semibold tracking-[0.02em] select-none">
              <TornPlate className="text-ink" />
              {t.featured.exclusive}
            </span>
          ) : null}

          <Image
            src={product.image}
            unoptimized={isRemoteImage(product.image)}
            alt={copy.imageAlt}
            fill
            priority
            sizes="(max-width: 1023px) 92vw, 60vw"
            className="object-contain transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        </div>

        {aside ? (
          <div className="mt-5.25 flex items-baseline justify-between gap-4 px-3">
            <h2 className="font-display text-menu-fg text-[2rem] leading-none font-semibold tracking-[-0.065em] uppercase">
              {copy.name}
            </h2>
            <p className="font-display text-menu-fg text-[2rem] leading-none font-semibold tracking-[-0.065em]">
              {formatPrice(product.price, locale, t.price)}
            </p>
          </div>
        ) : null}
      </Link>

      {aside ? (
        <aside>{aside}</aside>
      ) : (
        <div className="lg:self-center">
          <p className="text-menu-fg/70 font-body text-body-sm leading-none tracking-wider uppercase">{t.featured.label}</p>
          <h2 className="font-display text-menu-fg mt-4 text-[2.75rem] leading-[0.9] font-semibold tracking-[-0.065em] uppercase lg:text-[3.5rem]">
            {copy.name}
          </h2>
          <p className="font-display text-menu-fg mt-5 text-[2rem] leading-none font-semibold tracking-[-0.065em]">
            {formatPrice(product.price, locale, t.price)}
          </p>
          {copy.description ? (
            <p className="text-menu-fg/85 font-body text-body mt-6 line-clamp-5 max-w-[30rem]">{copy.description}</p>
          ) : null}
          <BracketButton href={`/${locale}/merch/${product.slug}`} className="mt-9 px-3.75 py-[1.15rem] tracking-normal">
            {t.featured.cta}
          </BracketButton>
        </div>
      )}
    </div>
  );
}
