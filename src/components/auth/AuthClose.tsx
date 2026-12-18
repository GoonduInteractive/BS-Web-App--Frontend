"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { afterAuthHref, closeAuthHref } from "@/lib/utils/auth-links";

/** The history behind this page doesn't change while it is open. */
const subscribe = () => () => {};

/**
 * The X on Sign In and Create Account (the team's frame, 2026-12-15): out of
 * the form, to the page the visitor came from. A link, so it works before the
 * page's scripts do, to The Game. Level with the logo, in a 44px target.
 */
export function AuthClose({ locale, label }: { locale: string; label: string }) {
  const href = useSyncExternalStore(
    subscribe,
    () => closeAuthHref(locale),
    () => afterAuthHref(locale, null),
  );
  return (
    <Link
      href={href}
      aria-label={label}
      className="focus-visible:outline-signal absolute top-9 right-2 flex size-11 items-center justify-center text-white/50 transition-colors duration-150 ease-gate hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 sm:right-7"
    >
      <X aria-hidden className="size-11" strokeWidth={1.25} />
    </Link>
  );
}
