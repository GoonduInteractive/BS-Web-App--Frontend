"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { afterAuthHref } from "@/lib/utils/auth-links";

export function useRedirectIfSignedIn(locale: string, next: string | null) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "signed-in") router.replace(afterAuthHref(locale, next));
  }, [status, router, locale, next]);
}
