"use client";

import { useQuery } from "@tanstack/react-query";
import { ShoppingBag, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { ApproveFirst } from "@/components/hedera/ApproveFirst";
import { AssetArt, AssetPrice, BundleArt, Busy, HashscanLink, Notice, PublicNote, Stopped } from "@/components/hedera/bits";
import { HederaArt } from "@/components/hedera/HederaArt";
import { CTA, PANEL, PANEL_TITLE, QUIET, TEXT_LINK } from "@/components/hedera/styles";
import { BracketButton } from "@/components/ui/BracketButton";
import { hbarDiscountOff } from "@/hooks/useHbarDiscount";
import { HEDERA_KEYS, useWalletLink } from "@/hooks/useHedera";
import { usePayHbarOrder } from "@/hooks/usePayHbarOrder";
import { createHbarOrder, getAsset, getBundle, getHbarDiscountPct, getShelf } from "@/lib/api/hedera";
import { getOrderSummary } from "@/lib/api/store";
import { bundleCards, bundleItems, type BundleCardArt } from "@/lib/hedera/bundles";
import { collectionsOf, type Collection } from "@/lib/hedera/collections";
import { formatFiat } from "@/lib/hedera/format";
import { connectHref } from "@/lib/hedera/links";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { FiatPrice, HederaAsset, PaymentItem } from "@/types/hedera";

type Wanted = { kind: "asset" | "bundle" | "order"; id: string };

/** What's being paid for, and how it's drawn. */
type Buying = {
  item: PaymentItem;
  price: FiatPrice;
  hbarEstimate?: number | null;
  asset?: HederaAsset;
  cards?: BundleCardArt[];
  /** The collections its NFTs come from, which the wallet has to allow before it's paid for. */
  collections: Collection[];
  /** A merch order's price before the HBAR discount. */
  before?: { amount: number; pct: number };
};

/** Null when it can't be bought: off the store, sold out, or never for sale. */
async function read({ kind, id }: Wanted): Promise<Buying | null> {
  if (kind === "asset") {
    const asset = await getAsset(id);
    if (!asset?.price || asset.access !== "sale" || asset.supply?.remaining === 0) return null;
    return {
      item: { kind, assetId: asset.id, name: asset.name },
      price: asset.price,
      hbarEstimate: asset.hbarEstimate,
      asset,
      collections: await collectionsOf([asset]),
    };
  }
  if (kind === "bundle") {
    const [bundle, shelf] = await Promise.all([getBundle(id), getShelf()]);
    if (!bundle || (bundle.status && bundle.status !== "on_store")) return null;
    const items = bundleItems(bundle, shelf.assets);
    return {
      item: { kind, bundleId: bundle.id, name: bundle.name, items: items.map((i) => ({ assetId: i.id, name: i.name })) },
      price: bundle.price,
      hbarEstimate: bundle.hbarEstimate,
      cards: bundleCards(bundle, items),
      collections: await collectionsOf(items, shelf.assets),
    };
  }
  // Paid in HBAR, a merch order costs a little less (the admin's Treasury setting; the team, 2026-11-23).
  const [placed, pct] = await Promise.all([getOrderSummary(id), getHbarDiscountPct()]);
  const off = hbarDiscountOff(placed.total, pct);
  return {
    item: { kind, orderId: placed.id, name: placed.number },
    price: { amount: placed.total - off, currency: "NGN" },
    before: off > 0 ? { amount: placed.total, pct } : undefined,
    collections: [],
  };
}

/**
 * HBAR checkout (the doc's screen 11, flow D): what's being bought, what it
 * costs and the wallet it goes to, then on to NOWPayments' page to pay, as
 * merch does (2026-12-15: nothing is paid from here any more, and nothing goes
 * to the Treasury). `?asset=` is an exclusive, `?bundle=` a bundle; `?order=`,
 * a merch or comics order, is the mock's alone, since live that checkout goes
 * to NOWPayments itself.
 *
 * A wallet that hasn't allowed the collection yet is asked to first
 * (`ApproveFirst`; the user, 2026-12-17), since it couldn't be sent what was
 * paid for.
 *
 * THE ORDER IS PLACED ON THE PRESS, not on arrival, so looking at this page
 * leaves no unpaid order behind. If the payment page then won't open, the
 * next press pays the same order. The way back is the receipt, which an
 * unpaid order can be paid from too.
 */
export function HbarCheckout({ messages, locale }: { messages: Messages; locale: Locale }) {
  const t = messages.hedera.checkout;
  const params = useSearchParams();
  const pathname = usePathname();
  const { status } = useAuth();
  const link = useWalletLink();
  const { pay, leaving, problem } = usePayHbarOrder(locale);
  const placed = useRef<string | null>(null);

  const wanted = (["asset", "bundle", "order"] as const).flatMap((kind): Wanted[] => {
    const id = params.get(kind);
    return id ? [{ kind, id }] : [];
  })[0];
  const buying = useQuery({
    queryKey: [...HEDERA_KEYS.all, "buying", wanted?.kind, wanted?.id],
    queryFn: () => (wanted ? read(wanted) : null),
    enabled: !!wanted && status === "signed-in",
  });

  if (!wanted) {
    return <Notice icon={ShoppingBag} title={t.title} body={t.nothing} cta={{ href: `/${locale}/hedera/store`, label: messages.hedera.explainer.store }} />;
  }
  if (link.isPending) return <div aria-busy className="h-64" />;
  if (!link.data) {
    const here = `${pathname}?${params.toString()}`;
    return <Notice icon={Wallet} title={t.noWallet.title} body={t.noWallet.body} cta={{ href: connectHref(locale, here), label: t.noWallet.cta }} />;
  }
  if (buying.isPending) return <div aria-busy className="h-64" />;

  const b = buying.data;
  if (!b || problem === "refused") {
    return (
      <section className={PANEL}>
        <Stopped>{buying.isError ? messages.hedera.error : wanted.kind === "bundle" ? t.bundleUnavailable : t.unavailable}</Stopped>
        <Link href={`/${locale}/hedera/store`} className={`${TEXT_LINK} mt-6 inline-block`}>
          {messages.hedera.order.store}
        </Link>
      </section>
    );
  }

  const place = async () => (placed.current ??= await createHbarOrder(b.item, b.price));

  return (
    <div className="grid grid-cols-1 gap-6 md:gap-8 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <section className={PANEL}>
        <h2 className={PANEL_TITLE}>{t.item}</h2>
        <div className="mt-6 w-full max-w-60">
          {b.asset ? (
            <AssetArt asset={b.asset} sizes="240px" />
          ) : b.cards ? (
            <BundleArt cards={b.cards} alt="" sizes="240px" />
          ) : (
            // A merch order has no picture of its own: the stand-in art fills the slot (`lib/hedera/art.ts`).
            <HederaArt art="orderItem" variant="tile" />
          )}
        </div>
        <p className="font-display text-menu-fg mt-6 text-[1.75rem] leading-none font-semibold tracking-[-0.03em] uppercase">
          {b.item.kind === "order" ? t.order.replace("{id}", b.item.name) : b.item.name}
        </p>
        {b.item.kind === "bundle" ? (
          <>
            <p className={`${QUIET} mt-2`}>{messages.hedera.bundle.kind.replace("{n}", String(b.item.items.length))}</p>
            <ul className="text-menu-fg/85 font-body text-body-sm mt-4 flex flex-col gap-1.5">
              {b.item.items.map((i) => (
                <li key={i.assetId}>{i.name}</li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <section className={PANEL}>
        <h2 className={PANEL_TITLE}>{t.youPay}</h2>
        <div className="mt-5">
          <AssetPrice asset={{ price: b.price, hbarEstimate: b.hbarEstimate }} messages={messages} locale={locale} size="lg" />
        </div>
        {b.before ? (
          <p className={`${QUIET} mt-2`}>
            {messages.hedera.payWith.discountNote
              .replace("{pct}", String(b.before.pct))
              .replace("{amount}", formatFiat({ amount: b.before.amount, currency: "NGN" }, locale, messages))}
          </p>
        ) : null}

        {b.item.kind !== "order" ? (
          <dl className="border-menu-fg/12 mt-7 border-t pt-7">
            <dt className={QUIET}>{t.sentTo}</dt>
            <dd className="mt-1.5">
              <HashscanLink kind="account" value={link.data.accountId} label={link.data.accountId} />
            </dd>
          </dl>
        ) : null}

        <div className="mt-8">
          <ApproveFirst collections={b.collections} name={b.item.name} messages={messages}>
            {leaving ? (
              <Busy>{t.opening}</Busy>
            ) : (
              <BracketButton onClick={() => void pay(place)} className={CTA}>
                {t.continue}
              </BracketButton>
            )}
            {problem ? <Stopped className="mt-4">{t.failed}</Stopped> : null}
            <p className={`${QUIET} mt-5 max-w-[32rem]`}>{t.payNote}</p>
          </ApproveFirst>
        </div>
        <PublicNote messages={messages} className="mt-8 max-w-[34rem]" />
      </section>
    </div>
  );
}
