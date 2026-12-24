"use client";

import { useEffect, useState } from "react";

import { ApiError } from "@/lib/api/client";
import { payHbarOrder } from "@/lib/api/hedera";
import type { Locale } from "@/lib/utils/locales";

export function usePayHbarOrder(locale: Locale) {
  const [leaving, setLeaving] = useState(false);
  const [problem, setProblem] = useState<"refused" | "failed" | null>(null);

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
