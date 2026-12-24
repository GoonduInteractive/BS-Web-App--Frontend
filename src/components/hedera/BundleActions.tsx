"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/auth/AuthProvider";
import { AssetCard } from "@/components/hedera/AssetCard";
import { Busy } from "@/components/hedera/bits";
import { CTA, QUIET, TEXT_LINK } from "@/components/hedera/styles";
import { BracketButton } from "@/components/ui/BracketButton";
import { useHoldings, useWalletLink } from "@/hooks/useHedera";
import { bundleStanding } from "@/lib/hedera/bundles";
import { holdingOf } from "@/lib/hedera/exclusives";
import { connectHref } from "@/lib/hedera/links";
import { authHref } from "@/lib/utils/auth-links";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { HederaAsset, HederaBundle } from "@/types/hedera";

type Props = { bundle: HederaBundle; assets: readonly HederaAsset[]; messages: Messages; locale: Locale };

export function BundleActions({ bundle, assets, messages, locale }: Props) {
  const t = messages.hedera.bundle;
  const pathname = usePathname();
  const { status } = useAuth();
  const link = useWalletLink();
  const holdings = useHoldings();

  const checkout = `/${locale}/hedera/checkout?bundle=${encodeURIComponent(bundle.id)}`;
  if (bundleStanding(bundle, assets, undefined).state === "unavailable") return <p className="text-menu-fg/85 font-body text-body">{t.unavailable}</p>;

  if (status === "signed-out") {
    return (
      <BracketButton href={authHref(locale, "sign-in", pathname)} className={CTA}>
        {messages.hedera.asset.signInToBuy}
      </BracketButton>
    );
  }
  if (status === "loading" || link.isPending || (link.data && holdings.isPending)) return <div aria-busy className="h-15" />;

  if (!link.data) {
    return (
      <BracketButton href={connectHref(locale, checkout)} className={CTA}>
        {messages.hedera.asset.linkToBuy}
      </BracketButton>
    );
  }

  const standing = bundleStanding(bundle, assets, holdings.data);
  if (standing.state === "allOwned") {
    const arriving = standing.owned.some((i) => holdingOf(i.id, holdings.data)?.status === "minting");
    return arriving ? <Busy>{messages.hedera.asset.minting}</Busy> : <p className="text-menu-fg font-body text-body">{t.allOwned}</p>;
  }
  if (standing.state === "someOwned") {
    return (
      <div>
        <p className="text-menu-fg/85 font-body text-body max-w-[34rem]">{t.someOwned.replace("{names}", standing.owned.map((i) => i.name).join(", "))}</p>
        <ul className="mt-4 flex flex-col gap-2.5">
          {standing.rest.map((item) => (
            <li key={item.id}>
              {assets.some((a) => a.id === item.id) ? (
                <Link href={`/${locale}/hedera/store/${item.id}`} className={TEXT_LINK}>
                  {item.name}
                </Link>
              ) : (
                <span className="text-menu-fg font-body text-body">{item.name}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div>
      <BracketButton href={checkout} className={CTA}>
        {messages.hedera.asset.buy}
      </BracketButton>
      <p className={`${QUIET} mt-4`}>{messages.hedera.asset.estimate}</p>
    </div>
  );
}

export function BundleItems({
  items,
  listed,
  messages,
  locale,
}: {
  items: readonly HederaAsset[];
  listed: readonly HederaAsset[];
  messages: Messages;
  locale: Locale;
}) {
  const holdings = useHoldings();
  return (
    <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.id}>
          <AssetCard
            asset={item}
            messages={messages}
            locale={locale}
            badge={holdingOf(item.id, holdings.data) ? messages.hedera.store.owned : null}
            linked={listed.some((a) => a.id === item.id)}
          />
        </li>
      ))}
    </ul>
  );
}
