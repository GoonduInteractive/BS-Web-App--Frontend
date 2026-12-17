"use client";

import { LogIn, SearchX } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { AssetCard } from "@/components/hedera/AssetCard";
import { BundleCard } from "@/components/hedera/BundleCard";
import { FilterGroup } from "@/components/hedera/FilterGroup";
import { Notice } from "@/components/hedera/bits";
import { PANEL_TITLE } from "@/components/hedera/styles";
import { EmptyState } from "@/components/ui/EmptyState";
import { useHoldings, useShelf } from "@/hooks/useHedera";
import { assetMatches, bundleMatches, bundleSoldOut, bundleStanding, familiesInUse, seasonsInUse } from "@/lib/hedera/bundles";
import { holdingOf } from "@/lib/hedera/exclusives";
import { HEDERA_LIVE } from "@/lib/hedera/mode";
import { authHref } from "@/lib/utils/auth-links";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import { EXCLUSIVE_RARITIES, type AssetFamily, type AssetRarity, type HederaShelf } from "@/types/hedera";

/**
 * The game store's shelf (the doc's screen 7): the bundles, then every
 * exclusive, filtered by season tag, type and rarity, HBAR first with the
 * naira it's set in. The types are the families the admin sells, read from
 * the API, so a new collection brings its own chip once something in it is on
 * the shelf. The season row shows only when something on the shelf has a
 * season; the bundles only when there are some. Anyone can browse; buying
 * needs a sign-in and a wallet (the exclusive's own page says which). Signed
 * in with a wallet, what the player already holds says OWNED.
 *
 * LIVE THE SHELF IS ONE PLAYER'S: the API answers the store only to a
 * signed-in player (each item says whether they already claimed it), so the
 * page is built empty and the shelf is read here; signed out, it asks for a
 * sign-in. The mock's shelf comes from the page, built ahead.
 */
export function StoreView({ shelf: built, messages, locale }: { shelf: HederaShelf; messages: Messages; locale: Locale }) {
  const t = messages.hedera;
  const { status } = useAuth();
  const pathname = usePathname();
  const live = useShelf();
  const holdings = useHoldings();
  const [season, setSeason] = useState<string | null>(null);
  const [family, setFamily] = useState<AssetFamily | null>(null);
  const [rarity, setRarity] = useState<AssetRarity | null>(null);

  const shelf = HEDERA_LIVE ? (live.data ?? { assets: [], bundles: [], seasons: [], families: [] }) : built;
  const seasons = seasonsInUse(shelf);
  const families = familiesInUse(shelf);
  const filter = { season, family, rarity };
  const shown = shelf.assets.filter((a) => assetMatches(a, filter));
  const bundles = shelf.bundles.filter((b) => bundleMatches(b, shelf.assets, filter));

  if (HEDERA_LIVE && status === "signed-out") {
    return (
      <Notice
        icon={LogIn}
        title={t.store.signInToSee.title}
        body={t.store.signInToSee.body}
        cta={{ href: authHref(locale, "sign-in", pathname), label: messages.auth.signIn.submit }}
      />
    );
  }
  if (HEDERA_LIVE && !live.data) {
    return live.isError ? <Notice icon={SearchX} title={t.store.title} body={t.error} /> : <div aria-busy className="h-64" />;
  }

  return (
    <div>
      {status === "signed-out" ? <p className="text-menu-fg/85 font-body text-body-sm -mt-4 mb-8">{t.store.signedOut}</p> : null}

      <div className="flex flex-col gap-4">
        {seasons.length ? (
          <FilterGroup
            label={t.store.filterSeason}
            all={t.store.all}
            options={seasons.map((s) => ({ value: s.id, label: s.name }))}
            value={season}
            onChange={setSeason}
          />
        ) : null}
        {families.length ? (
          <FilterGroup
            label={t.store.filterFamily}
            all={t.store.all}
            options={families.map((f) => ({ value: f.id, label: f.name }))}
            value={family}
            onChange={setFamily}
          />
        ) : null}
        <FilterGroup
          label={t.store.filterRarity}
          all={t.store.all}
          options={EXCLUSIVE_RARITIES.map((r) => ({ value: r, label: t.rarity[r] }))}
          value={rarity}
          onChange={setRarity}
        />
      </div>

      {bundles.length ? (
        <section className="mt-12">
          <h2 className={PANEL_TITLE}>{t.store.bundles}</h2>
          <ul className={`mt-7 ${GRID}`}>
            {bundles.map((bundle, i) => (
              <li key={bundle.id}>
                <BundleCard
                  bundle={bundle}
                  assets={shelf.assets}
                  messages={messages}
                  locale={locale}
                  priority={i < 4}
                  badge={
                    bundleStanding(bundle, shelf.assets, holdings.data).state === "allOwned"
                      ? t.store.owned
                      : bundleSoldOut(bundle, shelf.assets)
                        ? t.store.soldOut
                        : null
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {shown.length ? (
        <section className={bundles.length ? "mt-16" : "mt-10"}>
          {/* With no bundles above, the items need no heading: the shelf is what it was. */}
          {bundles.length ? <h2 className={PANEL_TITLE}>{t.store.items}</h2> : null}
          <ul className={bundles.length ? `mt-7 ${GRID}` : GRID}>
            {shown.map((asset, i) => (
              <li key={asset.id}>
                <AssetCard
                  asset={asset}
                  messages={messages}
                  locale={locale}
                  priority={!bundles.length && i < 4}
                  badge={holdingOf(asset.id, holdings.data) ? t.store.owned : null}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : bundles.length ? null : (
        <EmptyState icon={SearchX} title={t.store.empty.title} body={t.store.empty.body} className="pt-16" />
      )}
    </div>
  );
}

const GRID = "grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4";
