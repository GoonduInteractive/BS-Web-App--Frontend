import { z } from "zod";

import { ApiError, apiGet, fromMinor } from "./client";
import { startPayment, type PaymentProvider } from "./payments";
import { authedRequest } from "./session";
import type { DeliveryMethod } from "./shipping";

const toMinor = (naira: number) => Math.round(naira * 100);

export const placeSlug = (name: string) =>
  name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const API_METHOD: Record<DeliveryMethod, "delivery" | "pickup"> = { homeDelivery: "delivery", pickup: "pickup" };
const fromApiMethod = (m: string): DeliveryMethod => (m === "pickup" ? "pickup" : "homeDelivery");

export type ShippingDetails = {
  method: DeliveryMethod;
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  state: string;
  lga: string;
};

function fullPhone(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.startsWith("+")) return `+${trimmed.replace(/\D/g, "")}`;
  return `+234${trimmed.replace(/\D/g, "").replace(/^0/, "")}`;
}

function toApiShipping(d: ShippingDetails) {
  const home = d.method === "homeDelivery";
  return {
    first_name: d.firstName.trim(),
    last_name: d.lastName.trim(),
    phone: fullPhone(d.phone),
    state: d.state,
    lga: d.lga,
    delivery_method: API_METHOD[d.method],
    ...(home && d.address.trim() && { address: d.address.trim() }),
    ...(home && d.city.trim() && { city: d.city.trim() }),
    ...(home && d.zip.trim() && { zipcode: d.zip.trim() }),
    country: "Nigeria",
  };
}

const apiShippingInfo = z.object({
  first_name: z.string().nullish(),
  last_name: z.string().nullish(),
  phone: z.string().nullish(),
  state: z.string().nullish(),
  lga: z.string().nullish(),
  address: z.string().nullish(),
  city: z.string().nullish(),
  zipcode: z.string().nullish(),
  delivery_method: z.string().nullish(),
});

export async function getShippingInfo(): Promise<ShippingDetails | null> {
  let info: z.output<typeof apiShippingInfo> | null;
  try {
    info = await authedRequest("GET", "/v1/shipping/info", apiShippingInfo.nullable());
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
  if (!info) return null;
  return {
    method: fromApiMethod(info.delivery_method ?? ""),
    firstName: info.first_name ?? "",
    lastName: info.last_name ?? "",
    phone: (info.phone ?? "").replace(/^\+234/, ""),
    address: info.address ?? "",
    city: info.city ?? "",
    zip: info.zipcode ?? "",
    state: info.state ?? "",
    lga: info.lga ?? "",
  };
}

export type ShippingQuote = {
  fee: number;
  free: boolean;
  freeFrom: number | null;
};

export async function getShippingQuote(place: { state: string; lga?: string; method: DeliveryMethod; itemTotal: number }): Promise<ShippingQuote> {
  const query = new URLSearchParams({
    state_slug: placeSlug(place.state),
    delivery_method: API_METHOD[place.method],
    order_total_minor: String(toMinor(place.itemTotal)),
    ...(place.lga && { lga_slug: placeSlug(place.lga) }),
  });
  const q = await apiGet(
    `/v1/shipping/quote?${query}`,
    z.object({ fee_minor: z.coerce.number(), free_shipping: z.boolean().default(false), free_shipping_threshold_minor: z.coerce.number().nullish() }),
  );
  return {
    fee: q.free_shipping ? 0 : fromMinor(q.fee_minor),
    free: q.free_shipping,
    freeFrom: q.free_shipping_threshold_minor != null ? fromMinor(q.free_shipping_threshold_minor) : null,
  };
}

const cartItem = z.object({ variant_id: z.string(), quantity: z.number() });
const cart = z.object({ items: z.array(cartItem).default([]) });

export type ServerCartItem = z.output<typeof cartItem>;

export function isStockRefusal(e: unknown): boolean {
  return e instanceof ApiError && e.status >= 400 && e.status < 500 && /stock/i.test(e.message);
}

export async function getCart(): Promise<readonly ServerCartItem[]> {
  return (await authedRequest("GET", "/v1/cart", cart.nullable()))?.items ?? [];
}

export async function addToCart(variantId: string, quantity: number): Promise<void> {
  await authedRequest("POST", "/v1/cart/items", z.unknown(), { variant_id: variantId, quantity });
}

export async function changeCartItem(variantId: string, delta: number): Promise<void> {
  await authedRequest("PATCH", "/v1/cart/items", z.unknown(), { variant_id: variantId, delta });
}

export async function removeCartItem(variantId: string): Promise<void> {
  await authedRequest("DELETE", "/v1/cart/items", z.unknown(), { variant_id: variantId });
}

const order = z.object({
  id: z.string(),
  order_number: z.string().nullish(),
  total_minor: z.coerce.number(),
  status: z.string(),
  items: z
    .array(z.object({ variant_id: z.string(), sku: z.string().nullish(), price_minor: z.coerce.number().nullish(), quantity: z.coerce.number().nullish() }))
    .default([]),
});

export type PlacedOrderLine = { variantId: string; sku: string; quantity: number; unitPrice: number };
export type PlacedOrder = { id: string; number: string; total: number; status: string; lines: readonly PlacedOrderLine[] };

const toOrder = (o: z.output<typeof order>): PlacedOrder => ({
  id: o.id,
  number: o.order_number ?? o.id,
  total: fromMinor(o.total_minor),
  status: o.status,
  lines: o.items.map((i) => ({ variantId: i.variant_id, sku: i.sku ?? "", quantity: i.quantity ?? 1, unitPrice: fromMinor(i.price_minor ?? 0) })),
});

export const isPaid = (o: PlacedOrder) => !["pending_payment", "cancelled"].includes(o.status);

export async function placeOrder({
  shipping,
  discountCode,
  paymentMethod = "paystack",
}: {
  shipping?: ShippingDetails;
  discountCode?: string;
  paymentMethod?: "paystack" | "hbar";
}): Promise<PlacedOrder> {
  return toOrder(
    await authedRequest("POST", "/v1/orders/checkout", order, {
      payment_method: paymentMethod,
      ...(shipping && { shipping: toApiShipping(shipping) }),
      ...(discountCode && { discount_code: discountCode }),
    }),
  );
}

export const isCodeRefusal = (e: unknown) =>
  e instanceof ApiError && e.status >= 400 && e.status < 500 && /code|discount|reward/i.test(e.message);

export async function getOrderSummary(id: string): Promise<PlacedOrder> {
  return toOrder(await authedRequest("GET", `/v1/orders/${encodeURIComponent(id)}/summary`, order));
}

export function payForOrder(orderId: string, callbackUrl: string, provider?: PaymentProvider): Promise<string> {
  return startPayment("order", orderId, callbackUrl, provider);
}
