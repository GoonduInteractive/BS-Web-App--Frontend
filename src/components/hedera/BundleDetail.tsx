import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { BundleActions, BundleItems } from "@/components/hedera/BundleActions";
import { AssetPrice, BundleArt, PublicNote } from "@/components/hedera/bits";
import { PANEL_TITLE, QUIET, TEXT_LINK } from "@/components/hedera/styles";
import { bundleCards, bundleItems, bundleWorth } from "@/lib/hedera/bundles";
import { formatDay, formatFiat } from "@/lib/hedera/format";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { HederaAsset, HederaBundle } from "@/types/hedera";

export function BundleDetail({
  bundle,
  assets,
  messages,
  locale,
}: {
  bundle: HederaBundle;
  assets: readonly HederaAsset[];
  messages: Messages;
  locale: Locale;
}) {
  const t = messages.hedera.bundle;
  const items = bundleItems(bundle, assets);
  const worth = bundleWorth(bundle, items);
  const saving = worth && worth.amount > bundle.price.amount ? { amount: worth.amount - bundle.price.amount, currency: worth.currency } : null;

  return (
    <>
      <Link href={`/${locale}/hedera/store`} className={`${TEXT_LINK} inline-flex items-center gap-2 no-underline`}>
        <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
        {messages.hedera.asset.back}
      </Link>

      <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,26rem)_1fr] md:gap-14 lg:gap-20">
        <BundleArt cards={bundleCards(bundle, items)} alt={bundle.imageAlt} sizes="(max-width: 767px) 80vw, 22rem" priority />

        <div className="min-w-0">
          <p className="text-menu-fg/70 font-body text-body-sm leading-none">
            {t.kind.replace("{n}", String(bundle.assetIds.length))}
            {bundle.season ? ` · ${bundle.season.name}` : ""}
          </p>
          <h2 className="font-display text-menu-fg text-section-heading mt-4 font-semibold tracking-[-0.058em] uppercase">{bundle.name}</h2>
          {bundle.description ? <p className="text-menu-fg/85 font-body text-body mt-4 max-w-[34rem]">{bundle.description}</p> : null}

          <div className="mt-8">
            <AssetPrice asset={bundle} messages={messages} locale={locale} size="lg" />
            {saving ? <p className={`${QUIET} mt-3`}>{t.saving.replace("{amount}", formatFiat(saving, locale, messages))}</p> : null}
            {bundle.saleEndsAt ? (
              <p className={`${QUIET} mt-1.5`}>{messages.hedera.store.until.replace("{date}", formatDay(bundle.saleEndsAt))}</p>
            ) : null}
          </div>

          <div className="mt-9">
            <BundleActions bundle={bundle} assets={assets} messages={messages} locale={locale} />
          </div>

          <PublicNote messages={messages} className="mt-10 max-w-[34rem]" />
        </div>
      </div>

      <section className="border-menu-fg/12 mt-16 border-t pt-10 md:mt-20">
        <h3 className={PANEL_TITLE}>{t.inside}</h3>
        <BundleItems items={items} listed={assets} messages={messages} locale={locale} />
      </section>
    </>
  );
}
