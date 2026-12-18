"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, Clock, ReceiptText, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { ApproveFirst } from "@/components/hedera/ApproveFirst";
import { ArtPanel, Busy, HashscanLink, Notice, Stopped } from "@/components/hedera/bits";
import { CTA, PANEL_TITLE, QUIET, TEXT_LINK, TILE } from "@/components/hedera/styles";
import { BracketButton } from "@/components/ui/BracketButton";
import { HEDERA_KEYS, useHbarOrder } from "@/hooks/useHedera";
import { usePayHbarOrder } from "@/hooks/usePayHbarOrder";
import { collectionsOfOrder } from "@/lib/hedera/collections";
import { formatCrypto, formatFiat, formatMoment } from "@/lib/hedera/format";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { HederaOrder, OrderRefund } from "@/types/hedera";

/**
 * The order result (the doc's screen 12), and where NOWPayments sends the
 * player back to. Its word reaches the backend a little after the player
 * does, so an unpaid order is watched: it may be paid and not confirmed yet,
 * or never paid, and the page can't tell which, so it says both and offers the
 * payment again. Then the receipt: each NFT with its serial and HashScan link
 * as it mints, or, paid but never minted, that the team has it in hand. A
 * refunded order is over: what was sent back, when, why, and the transfer.
 */
export function OrderResult({ messages, locale }: { messages: Messages; locale: Locale }) {
  const t = messages.hedera.order;
  const id = useSearchParams().get("id");
  const order = useHbarOrder(id);

  if (!id || order.isError) {
    return <Notice icon={ReceiptText} title={t.receipt} body={t.missing} cta={{ href: `/${locale}/hedera/store`, label: messages.hedera.explainer.store }} />;
  }
  if (!order.data) return <div aria-busy className="h-64" />;

  const o = order.data;
  const receipt = { order: o, messages, locale };
  const name = nameOf(o, messages);

  // Failed with a payment that went through is a mint that failed, dated or not: never offered to be paid again.
  const paid = !!o.paidAt || (o.payment !== null && !o.payment.failed);
  if (o.status === "awaiting" || (o.status === "failed" && !paid)) return <Unpaid {...receipt} />;
  if (o.status === "failed") {
    return (
      <Receipt {...receipt} icon={CircleAlert} title={t.failedTitle}>
        {t.failedBody.replace("{name}", name)}
      </Receipt>
    );
  }
  if (o.status === "refunded") {
    return (
      <Receipt {...receipt} icon={RotateCcw} title={t.refundedTitle}>
        {t.refundedBody}
      </Receipt>
    );
  }
  return (
    <Receipt {...receipt} icon={CheckCircle2} title={t.confirmedTitle}>
      {o.item.kind === "order" ? t.orderPaid : o.status === "minted" ? t.unlocked.replace("{name}", name) : <Busy>{t.minting.replace("{name}", name)}</Busy>}
    </Receipt>
  );
}

const nameOf = (o: HederaOrder, messages: Messages) =>
  o.item.kind === "order" ? messages.hedera.checkout.order.replace("{id}", o.item.name) : o.item.name;

/**
 * Not paid, or not confirmed yet. As at the checkout, the wallet allows the
 * collection before the payment is offered. A merch order is paid from its own
 * checkout, so only the mock ever shows one here.
 */
function Unpaid({ order: o, messages, locale }: { order: HederaOrder; messages: Messages; locale: Locale }) {
  const t = messages.hedera.order;
  const { pay, leaving, problem } = usePayHbarOrder(locale);
  const collections = useQuery({ queryKey: [...HEDERA_KEYS.all, "collections", o.id], queryFn: () => collectionsOfOrder(o.item) });
  const p = o.payment;
  const failed = p?.failed || o.status === "failed";
  const short = p && p.received !== null && p.asked !== null && p.received > 0 && p.received < p.asked;

  return (
    <Notice
      icon={failed ? CircleAlert : Clock}
      title={failed ? t.payFailedTitle : p ? t.confirmingTitle : t.awaitingTitle}
      body={
        <>
          <p>{failed ? t.payFailedBody : p ? t.confirmingBody : t.awaitingBody}</p>
          {short ? (
            <p className="mt-3">
              {t.partial
                .replace("{received}", formatCrypto(p.received ?? 0, p.currency, messages))
                .replace("{asked}", formatCrypto(p.asked ?? 0, p.currency, messages))}
            </p>
          ) : null}
          <p className={`${QUIET} mt-3`}>
            {nameOf(o, messages)} · {formatFiat(o.fiat, locale, messages)} · {o.ref}
          </p>
          {problem ? <Stopped className="mt-3">{messages.hedera.checkout.failed}</Stopped> : null}
        </>
      }
      action={
        collections.isPending ? (
          <div aria-busy className="h-14" />
        ) : collections.isError ? (
          <div>
            <BracketButton onClick={() => void collections.refetch()} className={CTA}>
              {messages.hedera.retry}
            </BracketButton>
            <Stopped className="mt-4">{messages.hedera.error}</Stopped>
          </div>
        ) : (
          <div>
            <ApproveFirst collections={collections.data} name={nameOf(o, messages)} messages={messages}>
              {leaving ? (
                <Busy>{messages.hedera.checkout.opening}</Busy>
              ) : (
                <BracketButton onClick={() => void pay(o.id)} className={CTA}>
                  {t.continue}
                </BracketButton>
              )}
            </ApproveFirst>
          </div>
        )
      }
    />
  );
}

function Receipt({
  order: o,
  messages,
  locale,
  icon: Icon,
  title,
  children,
}: {
  order: HederaOrder;
  messages: Messages;
  locale: Locale;
  icon: typeof CheckCircle2;
  title: string;
  children: ReactNode;
}) {
  const t = messages.hedera.order;
  const p = o.payment;
  const sent = p ? (p.received ?? p.asked) : null;
  const rows: { label: string; value: string }[] = [
    { label: messages.hedera.checkout.item, value: nameOf(o, messages) },
    { label: t.number, value: o.ref },
    { label: t.price, value: formatFiat(o.fiat, locale, messages) },
    ...(p && sent !== null ? [{ label: t.paid, value: formatCrypto(sent, p.currency, messages) }] : []),
    { label: t.date, value: formatMoment(o.paidAt ?? o.createdAt) },
  ];
  // Every NFT the order is for, named, whether or not its mint has been reported yet.
  const nfts = o.item.kind === "asset" ? [{ assetId: o.item.assetId, name: o.item.name }] : o.item.kind === "bundle" ? o.item.items : [];

  return (
    <ArtPanel art="order">
      <Icon aria-hidden className={`size-12 ${Icon === CheckCircle2 ? "text-gild" : "text-signal"}`} strokeWidth={1.5} />
      <h2 className="font-display text-menu-fg mt-6 text-[2rem] leading-none font-semibold tracking-[-0.03em] uppercase">{title}</h2>
      <div className="text-menu-fg/85 font-body text-body mt-3 max-w-[38rem]">{children}</div>

      <div className={`${TILE} mt-8 max-w-[38rem] px-6 py-6`}>
        <h3 className={PANEL_TITLE}>{t.receipt}</h3>
        <dl className="mt-5 flex flex-col">
          {rows.map((r) => (
            <div key={r.label} className={ROW}>
              <dt className={QUIET}>{r.label}</dt>
              <dd className="text-menu-fg font-body text-body-sm text-right">{r.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {o.refund ? <Refund refund={o.refund} messages={messages} /> : null}

      {nfts.length ? (
        <div className={`${TILE} mt-4 max-w-[38rem] px-6 py-6`}>
          <h3 className={PANEL_TITLE}>{t.nfts}</h3>
          <ul className="mt-5 flex flex-col">
            {nfts.map((nft) => {
              const mint = o.mints.find((m) => m.assetId === nft.assetId);
              return (
                <li key={nft.assetId} className={ROW}>
                  <div>
                    <p className="text-menu-fg font-body text-body-sm">{nft.name}</p>
                    {mint?.serial ? <p className={`${QUIET} mt-1`}>{t.serial.replace("{n}", mint.serial)}</p> : null}
                  </div>
                  {mint?.txId ? (
                    <HashscanLink kind="transaction" value={mint.txId} label={messages.hedera.viewOnHashscan} />
                  ) : mint?.serial ? null : (
                    <p className={QUIET}>{o.status === "paid" ? t.onItsWay : t.notSent}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-5">
        <BracketButton href={`/${locale}/hedera/hub`} className={CTA}>
          {t.hub}
        </BracketButton>
        <Link href={`/${locale}/hedera/store`} className={TEXT_LINK}>
          {t.store}
        </Link>
      </div>
    </ArtPanel>
  );
}

/** HashScan only knows Hedera transactions: a refund sent in another currency shows its ID, unlinked. */
const HEDERA_TX = /^0\.0\.\d+[@-]\d+[.-]\d+$/;

function Refund({ refund: r, messages }: { refund: OrderRefund; messages: Messages }) {
  const t = messages.hedera.order.refund;
  const rows: { label: string; value: string }[] = [
    ...(r.amount !== null ? [{ label: t.amount, value: formatCrypto(r.amount, r.currency, messages) }] : []),
    ...(r.at ? [{ label: t.date, value: formatMoment(r.at) }] : []),
    ...(r.note ? [{ label: t.reason, value: r.note }] : []),
  ];
  const onHashscan = r.txId !== null && HEDERA_TX.test(r.txId);
  return (
    <div className={`${TILE} mt-4 max-w-[38rem] px-6 py-6`}>
      <h3 className={PANEL_TITLE}>{t.title}</h3>
      <dl className="mt-5 flex flex-col">
        {rows.map((row) => (
          <div key={row.label} className={ROW}>
            <dt className={QUIET}>{row.label}</dt>
            <dd className="text-menu-fg font-body text-body-sm max-w-full wrap-anywhere sm:text-right">{row.value}</dd>
          </div>
        ))}
        {r.txId ? (
          <div className={ROW}>
            <dt className={QUIET}>{t.transaction}</dt>
            <dd className="text-menu-fg font-body text-body-sm max-w-full wrap-anywhere sm:text-right">
              {onHashscan ? <HashscanLink kind="transaction" value={r.txId} label={messages.hedera.viewOnHashscan} /> : r.txId}
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

const ROW = "border-menu-fg/12 flex flex-wrap justify-between gap-x-6 gap-y-1 border-b py-3 last:border-b-0";
