"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { LIBRARY } from "@/components/comics/ReadButton";
import { CART, useCart } from "@/components/merch/CartProvider";
import { EmptyCart } from "@/components/merch/CartView";
import { CheckoutForm, type CheckoutDetails } from "@/components/merch/CheckoutForm";
import { CheckoutSummary, type PayWith } from "@/components/merch/CheckoutSummary";
import { OrderConfirmed, type ConfirmState, type OrderSummary } from "@/components/merch/OrderConfirmed";
import { MY_CODES, MY_SEEDS, useMyRewardCodes, useMySeeds, useRewardTiers } from "@/hooks/useSeeds";
import { ApiError } from "@/lib/api/client";
import type { Place } from "@/lib/api/geo";
import type { FreeShippingPromo, Lga } from "@/lib/api/shipping";
import {
  getOrderSummary,
  getShippingInfo,
  getShippingQuote,
  isCodeRefusal,
  isPaid,
  isStockRefusal,
  payForOrder,
  placeOrder,
  placeSlug,
  type PlacedOrder,
  type ShippingDetails,
} from "@/lib/api/store";
import { HEDERA_LIVE, HEDERA_ON } from "@/lib/hedera/mode";
import { useHbarDiscount } from "@/hooks/useHbarDiscount";
import { RedeemDialog } from "@/components/merch/RedeemDialog";
import type { RewardTier } from "@/types/seeds";
import { authHref } from "@/lib/utils/auth-links";
import { entryTotal, resolveCartLines } from "@/lib/utils/cart-entry";
import { needsShipping } from "@/lib/utils/comic-sales";
import type { Locale } from "@/lib/utils/locales";
import { colourLabel } from "@/lib/utils/merch-copy";
import type { Messages } from "@/lib/utils/messages";
import type { ComicFormat, ComicIssue, Product } from "@/types/merch";
import type { SavedAddress } from "@/types/profile";

const SHIPPING_INFO = ["store", "shipping-info"] as const;

// after the Paystack redirect, poll the order a few times before calling it pending
const RECHECK_EVERY = 3000;
const RECHECKS = 20;

const UNPAID_ORDER = "bs.checkout.unpaid";

function readUnpaid(): string | null {
  try {
    return sessionStorage.getItem(UNPAID_ORDER);
  } catch {
    return null;
  }
}

function writeUnpaid(id: string | null): void {
  try {
    if (id) sessionStorage.setItem(UNPAID_ORDER, id);
    else sessionStorage.removeItem(UNPAID_ORDER);
  } catch {
    // sessionStorage unavailable
  }
}

function toSummary(order: PlacedOrder, products: readonly Product[], comics: readonly ComicIssue[], messages: Messages): OrderSummary {
  const describe = (variantId: string, sku: string): { name: string; read?: string } => {
    for (const p of products) {
      const v = p.variants?.find((x) => x.id === variantId);
      if (!v) continue;
      const colour = p.colours.find((c) => c.id === v.colourId);
      return { name: [p.copy.name, colour && colourLabel(colour, messages), v.size].filter(Boolean).join(" · ") };
    }
    for (const c of comics) {
      const format = (Object.keys(c.variants ?? {}) as ComicFormat[]).find((f) => c.variants?.[f] === variantId);
      if (format) {
        return { name: `${c.copy.title} · ${messages.merch.comics.formatNames[format]}`, ...(format === "online" && { read: c.slug }) };
      }
    }
    return { name: sku || "—" };
  };
  return {
    number: order.number,
    total: order.total,
    lines: order.lines.map((l) => ({ ...describe(l.variantId, l.sku), quantity: l.quantity, total: l.unitPrice * l.quantity })),
  };
}

function toSaved(info: ShippingDetails | null, lgasByState: Record<string, readonly Lga[]>): SavedAddress | null {
  if (!info) return null;
  const state = Object.keys(lgasByState).find((s) => placeSlug(s) === placeSlug(info.state)) ?? "";
  const lgaId = lgasByState[state]?.find((l) => placeSlug(l.name) === placeSlug(info.lga))?.id ?? "";
  return {
    firstName: info.firstName,
    lastName: info.lastName,
    phone: info.phone,
    line1: info.address,
    city: info.city,
    zip: info.zip,
    state,
    lgaId,
    method: info.method,
  };
}

export function CheckoutView({
  products,
  comics,
  countries,
  states,
  lgasByState,
  messages,
  locale,
}: {
  products: readonly Product[];
  comics: readonly ComicIssue[];
  countries: readonly Place[];
  states: readonly Place[];
  lgasByState: Record<string, readonly Lga[]>;
  messages: Messages;
  locale: Locale;
}) {
  const t = messages.merch.checkout;
  const { status } = useAuth();
  const router = useRouter();
  const queries = useQueryClient();
  const [details, setDetails] = useState<CheckoutDetails | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [result, setResult] = useState<{ state: ConfirmState; order: OrderSummary | null; id?: string } | null>(null);
  const [cartRead, setCartRead] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [payWith, setPayWith] = useState<PayWith>("paystack");
  const hbarGateway = HEDERA_LIVE && payWith === "hbar";
  const hbarDiscountPct = useHbarDiscount();

  const { lines, clear } = useCart();
  const ships = needsShipping(lines, comics);
  const itemTotal = resolveCartLines({ lines, products, comics, messages, locale }).reduce((sum, e) => sum + entryTotal(e), 0);

  const codes = useMyRewardCodes();
  const tiers = useRewardTiers();
  const seeds = useMySeeds();
  const usableCodes = (codes.data ?? []).filter((c) => c.usable);
  const [codeId, setCodeId] = useState<string | null>(null);
  const code = usableCodes.find((c) => c.id === codeId) ?? null;
  const discount = code
    ? { pct: code.discountPct, cap: tiers.data?.find((tier) => tier.discountPct === code.discountPct)?.capNaira ?? null }
    : null;
  const cheapest = tiers.data?.[0]?.cost;
  const codeHint = !HEDERA_ON && !usableCodes.length && cheapest !== undefined && (seeds.data?.calabash ?? 0) >= cheapest;
  const [redeeming, setRedeeming] = useState<{ tier: RewardTier; attempt: number } | null>(null);

  const savedInfo = useQuery({ queryKey: SHIPPING_INFO, queryFn: getShippingInfo, enabled: status === "signed-in" });
  const prefill = toSaved(savedInfo.data ?? null, lgasByState);

  const method = details?.method ?? prefill?.method ?? "homeDelivery";
  const state = details?.state ?? "";
  const lgaName = lgasByState[state]?.find((l) => l.id === details?.lgaId)?.name;

  const quote = useQuery({
    queryKey: ["store", "shipping-quote", state, lgaName, method, itemTotal],
    queryFn: () => getShippingQuote({ state, lga: lgaName, method, itemTotal }),
    enabled: ships && !!state && !!lgaName,
    retry: false,
  });
  const quoteError = !quote.isError
    ? null
    : quote.error instanceof ApiError && quote.error.status === 404
      ? t.noRate
      : quote.error instanceof ApiError && quote.error.status === 0
        ? messages.auth.errors.network
        : messages.auth.errors.unknown;

  const rate = quote.data?.fee ?? null;
  const promo: FreeShippingPromo =
    quote.data?.freeFrom != null ? { enabled: true, minimumOrder: quote.data.freeFrom } : { enabled: false, minimumOrder: 0 };

  const failure = (e: unknown) =>
    isStockRefusal(e)
      ? messages.auth.errors.stock
      : e instanceof ApiError && e.status === 0
        ? messages.auth.errors.network
        : messages.auth.errors.unknown;

  const pay = useMutation({
    mutationFn: (orderId: string) => {
      const back = `${window.location.origin}/${locale}/merch/checkout?order=${encodeURIComponent(orderId)}`;
      return payForOrder(orderId, back, hbarGateway ? "nowpayments" : undefined);
    },
    onSuccess: (url) => {
      setLeaving(true);
      window.location.assign(url);
    },
    onError: (e) => setPayError(failure(e)),
  });

  const place = useMutation({
    mutationFn: (input: Parameters<typeof placeOrder>[0]) => placeOrder({ ...input, paymentMethod: hbarGateway ? "hbar" : "paystack" }),
    onSuccess: (order, { discountCode }) => {
      writeUnpaid(order.id);
      if (discountCode) {
        void queries.invalidateQueries({ queryKey: MY_CODES });
        void queries.invalidateQueries({ queryKey: MY_SEEDS });
      }
      if (HEDERA_ON && !HEDERA_LIVE && payWith === "hbar") {
        clear();
        setLeaving(true);
        router.push(`/${locale}/hedera/checkout?order=${encodeURIComponent(order.id)}`);
        return;
      }
      pay.mutate(order.id, {
        onError: () => {
          setResult({ state: "unpaid", order: toSummary(order, products, comics, messages), id: order.id });
          clear();
        },
      });
    },
    onError: (e, { discountCode }) => {
      if (discountCode && isCodeRefusal(e)) {
        setCodeId(null);
        void queries.invalidateQueries({ queryKey: MY_CODES });
        return setPlaceError(t.codeRefused);
      }
      if (!(e instanceof ApiError && e.status === 400 && /cart is empty/i.test(e.message))) return setPlaceError(failure(e));
      setPlaceError(t.cartGone);
      clear();
    },
  });

  const busy = place.isPending || pay.isPending || leaving;

  useEffect(() => {
    if (status !== "signed-in") return;
    const read = () => queries.invalidateQueries({ queryKey: CART }).then(() => setCartRead(true));
    void read();
    const restored = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setLeaving(false);
      setCartRead(false);
      void read();
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, [status, queries]);

  const cartEmpty = cartRead && lines.length === 0;
  useEffect(() => {
    if (!cartEmpty || busy || new URLSearchParams(window.location.search).has("order")) return;
    const id = readUnpaid();
    if (!id) return;
    let gone = false;
    getOrderSummary(id)
      .then((order) => {
        if (gone) return;
        if (isPaid(order) || order.status === "cancelled") return writeUnpaid(null);
        setResult({ state: "unpaid", order: toSummary(order, products, comics, messages), id });
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [cartEmpty, busy, products, comics, messages]);

  useEffect(() => {
    if (status !== "signed-in") return;
    const id = new URLSearchParams(window.location.search).get("order");
    if (!id) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let checks = 0;
    const check = () =>
      getOrderSummary(id)
        .then((order) => {
          if (gone) return;
          if (order.status === "cancelled") return setResult(null);
          const summary = toSummary(order, products, comics, messages);
          if (isPaid(order)) {
            writeUnpaid(null);
            setResult({ state: "confirmed", order: summary });
            clear();
            void queries.invalidateQueries({ queryKey: LIBRARY });
          } else if (++checks < RECHECKS) {
            setResult({ state: "confirming", order: summary });
            timer = setTimeout(check, RECHECK_EVERY);
          } else setResult({ state: "pending", order: summary });
        })
        .catch(() => {
          if (!gone) setResult({ state: "pending", order: null });
        });
    timer = setTimeout(() => {
      setResult((r) => r ?? { state: "confirming", order: null });
      void check();
    }, 0);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [status, clear, products, comics, messages, queries]);

  const submit = () => {
    if (status !== "signed-in") return router.push(authHref(locale, "sign-in", window.location.pathname));
    if (busy) return;
    const discountCode = code?.code;
    if (!ships) return place.mutate({ discountCode });
    if (!details || !state || !lgaName) return setPlaceError(t.chooseLocation);
    if (!quote.data) return;
    const missing =
      !details.firstName.trim() ||
      !details.lastName.trim() ||
      !details.phone.trim() ||
      (method === "homeDelivery" && !details.line1.trim());
    if (missing) return setPlaceError(t.needDetails);
    place.mutate({
      shipping: {
        method,
        firstName: details.firstName,
        lastName: details.lastName,
        phone: details.phone,
        address: details.line1,
        city: details.city,
        zip: details.zip,
        state,
        lga: lgaName,
      },
      discountCode,
    });
  };

  if (cartEmpty && !result && !busy) return <EmptyCart messages={messages} locale={locale} />;

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[62.2%_35.3%] lg:justify-between lg:gap-0">
      <CheckoutForm
        key={savedInfo.data ? "saved" : "blank"}
        messages={messages}
        countries={countries}
        states={states}
        lgasByState={lgasByState}
        saved={prefill}
        shipping={ships}
        onDeliveryChange={() => setPlaceError(null)}
        onDetailsChange={setDetails}
      />
      <CheckoutSummary
        products={products}
        comics={comics}
        messages={messages}
        locale={locale}
        rate={rate}
        promo={promo}
        freeShipping={quote.data?.free}
        shipping={ships}
        placeError={placeError ?? quoteError}
        codes={usableCodes}
        codeId={code?.id ?? null}
        onCodeChange={(id) => {
          setCodeId(id);
          setPlaceError(null);
        }}
        discount={discount}
        seeds={HEDERA_ON && status === "signed-in" ? (seeds.data ?? null) : null}
        codeHint={codeHint}
        tiers={tiers.data ?? []}
        onRedeem={(tier) => setRedeeming((r) => ({ tier, attempt: (r?.attempt ?? 0) + 1 }))}
        busy={busy}
        payWith={HEDERA_ON ? payWith : undefined}
        onPayWithChange={HEDERA_ON ? setPayWith : undefined}
        hbarDiscountPct={hbarDiscountPct}
        onPlaceOrder={() => {
          setPlaceError(null);
          submit();
        }}
      />
      {redeeming ? (
        <RedeemDialog key={redeeming.attempt} tier={redeeming.tier} messages={messages} locale={locale} onClose={() => setRedeeming(null)} />
      ) : null}

      <OrderConfirmed
        messages={messages}
        locale={locale}
        open={!!result}
        state={result?.state ?? "confirmed"}
        order={result?.order ?? null}
        onClose={() => router.replace(`/${locale}/merch`)}
        onPay={() => {
          setPayError(null);
          if (result?.id && !busy) pay.mutate(result.id);
        }}
        paying={busy}
        payError={payError}
      />
    </div>
  );
}
