"use client";

import { Gem, SearchX, Wallet } from "lucide-react";
import { useState } from "react";

import { AssetCard } from "@/components/hedera/AssetCard";
import { ClaimDialog } from "@/components/hedera/ClaimDialog";
import { FilterGroup } from "@/components/hedera/FilterGroup";
import { Busy, Notice } from "@/components/hedera/bits";
import { OUTLINE_BUTTON, PANEL_TITLE } from "@/components/hedera/styles";
import { EmptyState } from "@/components/ui/EmptyState";
import { useHoldings, useShelf, useWalletLink } from "@/hooks/useHedera";
import { splitExclusives } from "@/lib/hedera/exclusives";
import { connectHref } from "@/lib/hedera/links";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { HederaAsset, HederaSeason } from "@/types/hedera";

/**
 * My exclusives (the doc's screen 8): what's in the linked wallet - minting
 * ones say so - the trophies earned in the game and the free exclusives, both
 * waiting to be claimed. States: owned, earned, claimable, empty, and no
 * wallet yet.
 *
 * SEASONS (the team, 2026-12-08: "I can go in my assets ... filter ... which
 * assets I had from XYZ season"): the store's season row, over both lists,
 * when anything here has a season. An exclusive from a season that has ended
 * stays here from the wallet's own record (`splitExclusives`).
 *
 * TYPES (2026-12-15): the same row for families, named and ordered as the API
 * has them, once there are two here to tell apart. Trophies are one of them.
 */
export function MyExclusives({ messages, locale }: { messages: Messages; locale: Locale }) {
  const t = messages.hedera.exclusives;
  const link = useWalletLink();
  const holdings = useHoldings();
  const shelf = useShelf();
  const [claiming, setClaiming] = useState<HederaAsset | null>(null);
  const [season, setSeason] = useState<string | null>(null);
  const [family, setFamily] = useState<string | null>(null);

  if (link.isPending || shelf.isPending) return <div aria-busy className="h-64" />;

  if (!link.data) {
    const n = messages.hedera.hub.noWallet;
    return <Notice icon={Wallet} title={n.title} body={n.body} cta={{ href: connectHref(locale, `/${locale}/hedera/exclusives`), label: n.cta }} />;
  }

  const all = splitExclusives(shelf.data?.assets ?? [], holdings.data);
  const everything = [...all.held.map((h) => h.asset), ...all.earned, ...all.claimable];

  if (holdings.isSuccess && !everything.length) {
    return <EmptyState icon={Gem} title={t.empty.title} body={t.empty.body} cta={{ href: `/${locale}/hedera/store`, label: t.empty.cta }} className="pt-10" />;
  }

  // The seasons anything here is from, in the order they first appear; a pick that has gone counts as none.
  const tagged = everything.map((a) => a.season).filter((s): s is HederaSeason => s !== null);
  const seasons = tagged.filter((s, i) => tagged.findIndex((u) => u.id === s.id) === i);
  const picked = seasons.some((s) => s.id === season) ? season : null;
  // The same for types. One the API's list hasn't got still gets its chip, after the rest.
  const here = new Map(everything.map((a) => [a.family, a.familyName]));
  const order = [...new Set([...(shelf.data?.families ?? []).map((f) => f.id), ...here.keys()])];
  const families = order.flatMap((id) => {
    const name = here.get(id);
    return name ? [{ value: id, label: name }] : [];
  });
  const type = families.some((f) => f.value === family) ? family : null;
  const shown = (a: HederaAsset) => (picked === null || a.season?.id === picked) && (type === null || a.family === type);
  const held = all.held.filter((h) => shown(h.asset));
  const earned = all.earned.filter(shown);
  const claimable = all.claimable.filter(shown);
  // Both wait on a claim: the trophies first, being the player's already.
  const toClaim = [
    { title: t.earned, assets: earned },
    { title: t.claimable, assets: claimable },
  ].filter((g) => g.assets.length);
  const s = messages.hedera.store;

  return (
    <div className="flex flex-col gap-16">
      {seasons.length || families.length > 1 ? (
        <div className="flex flex-wrap gap-x-12 gap-y-6">
          {seasons.length ? (
            <FilterGroup label={s.filterSeason} all={s.all} options={seasons.map((x) => ({ value: x.id, label: x.name }))} value={picked} onChange={setSeason} />
          ) : null}
          {families.length > 1 ? <FilterGroup label={s.filterFamily} all={s.all} options={families} value={type} onChange={setFamily} /> : null}
        </div>
      ) : null}

      {!held.length && !toClaim.length ? <EmptyState icon={SearchX} title={s.empty.title} body={s.empty.body} className="-mt-6" /> : null}

      {held.length ? (
        <section>
          <h2 className={PANEL_TITLE}>{t.owned}</h2>
          <ul className="mt-7 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {held.map(({ asset, held: h, listed }) => (
              <li key={asset.id}>
                <AssetCard asset={asset} messages={messages} locale={locale} badge={messages.hedera.store.owned} linked={listed}>
                  {h.status === "minting" ? <Busy>{messages.hedera.asset.minting}</Busy> : null}
                </AssetCard>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {toClaim.map(({ title, assets }) => (
        <section key={title}>
          <h2 className={PANEL_TITLE}>{title}</h2>
          <ul className="mt-7 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {assets.map((asset) => (
              <li key={asset.id}>
                <AssetCard asset={asset} messages={messages} locale={locale}>
                  <button type="button" onClick={() => setClaiming(asset)} className={OUTLINE_BUTTON}>
                    {asset.access === "earned" ? messages.hedera.claim.go : messages.hedera.asset.claim}
                  </button>
                </AssetCard>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {claiming ? <ClaimDialog asset={claiming} open onClose={() => setClaiming(null)} messages={messages} /> : null}
    </div>
  );
}
