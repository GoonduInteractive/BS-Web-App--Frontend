"use client";

import { useEffect, useState } from "react";

import { ApiError } from "@/lib/api/client";
import { payHbarOrder } from "@/lib/api/hedera";
import type { Locale } from "@/lib/utils/locales";

/**
 * Sends the player to NOWPayments' page for a game store order, and back to
 * its receipt. Used by the checkout, which places the order on the press
 * (`order` as a function), and by the receipt of one still unpaid (its ID).
 * `problem`: `refused` when the API turned the order down (off the store,
 * already paid), `failed` for anything else. Either way nothing was charged.
 */
export function usePayHbarOrder(locale: Locale) {
  // On the way to the payment page: this one is still here until the browser has left it.
  const [leaving, setLeaving] = useState(false);
  const [problem, setProblem] = useState<"refused" | "failed" | null>(null);

  // Back from it, the browser may restore this page as it left it, busy button included.
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) setLeaving(false);
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  const pay = async (order: string | (() => Promise<string>)) => {
    if (leaving) return;
    setLeaving(true);
    setProblem(null);
    try {
      const id = typeof order === "string" ? order : await order();
      const back = `${window.location.origin}/${locale}/hedera/order?id=${encodeURIComponent(id)}`;
      window.location.assign(await payHbarOrder(id, back));
    } catch (e) {
      setLeaving(false);
      setProblem(e instanceof ApiError && [400, 404, 409].includes(e.status) ? "refused" : "failed");
    }
  };

  return { pay, leaving, problem };
}
