"use client";

import { useCallback, useRef, useState } from "react";

import { AuthError } from "@/lib/api/auth";
import type { AuthErrorReason } from "@/types/auth";

type Outcome<T> = { ok: true; value: T } | { ok: false; reason: AuthErrorReason | "busy" };

export function useAuthSubmit() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthErrorReason | null>(null);
  const busy = useRef(false);

  const run = useCallback(async <T>(call: () => Promise<T>): Promise<Outcome<T>> => {
    if (busy.current) return { ok: false, reason: "busy" };
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      return { ok: true, value: await call() };
    } catch (caught) {
      const reason = caught instanceof AuthError ? caught.reason : "unknown";
      setError(reason);
      return { ok: false, reason };
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, []);

  return { pending, error, run };
}
