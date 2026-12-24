import { getAll, getByState } from "nigeria-lga-data";

export type DeliveryMethod = "homeDelivery" | "pickup";

export type Lga = { id: string; name: string };

const STATES = [...new Set(getAll().map((l) => l.state))];

export type FreeShippingPromo = { enabled: boolean; minimumOrder: number; startsAt?: string; endsAt?: string };

export function promoLive(p: FreeShippingPromo, now = Date.now()): boolean {
  return p.enabled && (!p.startsAt || now >= Date.parse(p.startsAt)) && (!p.endsAt || now < Date.parse(p.endsAt));
}

export function shipsFree(p: FreeShippingPromo, itemTotal: number, now = Date.now()): boolean {
  return promoLive(p, now) && itemTotal >= p.minimumOrder;
}

export async function getLgasByState(): Promise<Record<string, readonly Lga[]>> {
  return Object.fromEntries(
    STATES.map((s) => [s, getByState(s).map((l) => ({ id: l.id, name: l.name })).sort((a, b) => a.name.localeCompare(b.name))]),
  );
}
