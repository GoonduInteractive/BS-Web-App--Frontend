"use client";

import { History } from "lucide-react";

import { ActivityList } from "@/components/hedera/ActivityList";
import { OrderList } from "@/components/hedera/OrderList";
import { PANEL, PANEL_TITLE } from "@/components/hedera/styles";
import { EmptyState } from "@/components/ui/EmptyState";
import { useHbarOrders, useHederaActivity } from "@/hooks/useHedera";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

/**
 * Hedera activity (the doc's screen 14): the game store orders, each opening
 * its receipt, then every purchase, claim, prize and refund on Hedera itself.
 * States: empty, list.
 */
export function HederaActivityView({ messages, locale }: { messages: Messages; locale: Locale }) {
  const t = messages.hedera.activity;
  const activity = useHederaActivity();

  const orders = useHbarOrders();

  if (activity.isPending || orders.isPending) return <div aria-busy className="h-64" />;
  if (!activity.data?.length && !orders.data?.length) {
    return <EmptyState icon={History} title={t.empty.title} body={t.empty.body} cta={{ href: `/${locale}/hedera/store`, label: t.empty.cta }} className="pt-10" />;
  }
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {orders.data?.length ? (
        <section className={PANEL}>
          <h2 className={`${PANEL_TITLE} mb-6`}>{t.orders}</h2>
          <OrderList orders={orders.data} messages={messages} locale={locale} />
        </section>
      ) : null}
      {activity.data?.length ? (
        <section className={PANEL}>
          <h2 className={`${PANEL_TITLE} mb-6`}>{t.history}</h2>
          <ActivityList rows={activity.data} messages={messages} locale={locale} />
        </section>
      ) : null}
    </div>
  );
}
