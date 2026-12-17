import Link from "next/link";

import { AssetPrice, BundleArt } from "@/components/hedera/bits";
import { QUIET } from "@/components/hedera/styles";
import { bundleCards, bundleItems, bundleWorth } from "@/lib/hedera/bundles";
import { formatDay, formatFiat } from "@/lib/hedera/format";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { HederaAsset, HederaBundle } from "@/types/hedera";

/**
 * One bundle on the shelf, in `AssetCard`'s anatomy: its stack of cards (one
 * item on top, two behind), the name, how many items, the price, and what the
 * items come to one by one. The card is a link to the bundle, where the rest are.
 */
export function BundleCard({
  bundle,
  assets,
  messages,
  locale,
  badge,
  priority = false,
}: {
  bundle: HederaBundle;
  /** The shelf's exclusives, to find the bundle's own. */
  assets: readonly HederaAsset[];
  messages: Messages;
  locale: Locale;
  /** A word on the art: SOLD OUT, OWNED. */
  badge?: string | null;
  priority?: boolean;
}) {
  const t = messages.hedera.store;
  const items = bundleItems(bundle, assets);
  const worth = bundleWorth(bundle, items);

  return (
    <Link
      href={`/${locale}/hedera/store/bundles/${bundle.id}`}
      className="focus-visible:outline-signal group block focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <BundleArt cards={bundleCards(bundle, items)} alt={bundle.imageAlt} sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 23vw" priority={priority}>
        {badge ? (
          <span className="bg-ink/85 text-menu-fg font-display absolute top-3 left-3 rounded-sm px-2.5 pt-1.5 pb-1 text-[0.9375rem] leading-none font-semibold tracking-[0.06em]">
            {badge}
          </span>
        ) : null}
      </BundleArt>

      <h3 className="font-display text-menu-fg mt-5 text-[1.625rem] leading-none font-semibold tracking-[-0.04em] uppercase">{bundle.name}</h3>
      <p className="text-menu-fg/70 font-body text-body-sm mt-2 leading-none">
        {t.bundleKind.replace("{n}", String(bundle.assetIds.length))}
        {bundle.season ? ` · ${bundle.season.name}` : ""}
      </p>
      {bundle.saleEndsAt ? <p className={`${QUIET} mt-1.5`}>{t.until.replace("{date}", formatDay(bundle.saleEndsAt))}</p> : null}
      <div className="mt-4">
        <AssetPrice asset={bundle} messages={messages} locale={locale} />
        {worth && worth.amount > bundle.price.amount ? (
          <p className={`${QUIET} mt-1`}>{t.worth.replace("{amount}", formatFiat(worth, locale, messages))}</p>
        ) : null}
      </div>
    </Link>
  );
}
