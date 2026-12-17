import Link from "next/link";

import { QUIET } from "@/components/hedera/styles";
import { formatFiat, formatMoment } from "@/lib/hedera/format";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { HederaOrderSummary } from "@/types/hedera";

/**
 * The player's game store orders, each a link to its receipt - which is also
 * where one left unpaid can still be paid. The hub's prize rows, for orders.
 */
export function OrderList({ orders, messages, locale }: { orders: readonly HederaOrderSummary[]; messages: Messages; locale: Locale }) {
  const t = messages.hedera.activity;
  return (
    <ul className="flex flex-col">
      {orders.map((o) => (
        <li key={o.id} className="border-menu-fg/12 border-b py-4 first:pt-0 last:border-b-0 last:pb-0">
          <Link
            href={`/${locale}/hedera/order?id=${encodeURIComponent(o.id)}`}
            className="focus-visible:outline-signal group flex flex-wrap items-center gap-x-4 gap-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span className="min-w-0 flex-1">
              <span className="text-menu-fg font-body text-body block leading-snug group-hover:underline">{o.name ?? o.ref}</span>
              <span className={`${QUIET} mt-1 block`}>
                {o.name ? `${o.ref} · ` : ""}
                {formatMoment(o.createdAt)} ·{" "}
                {/* The player's move: said in red, as a prize waiting on them is. */}
                <span className={o.status === "awaiting" ? "text-signal font-semibold" : undefined}>{t.status[o.status]}</span>
              </span>
            </span>
            <span className="font-display text-menu-fg text-[1.25rem] leading-none font-semibold tracking-[-0.02em]">{formatFiat(o.fiat, locale, messages)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
