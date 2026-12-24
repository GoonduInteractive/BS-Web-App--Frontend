"use client";

import { Gem, LogIn } from "lucide-react";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/auth/AuthProvider";
import { BundleDetail } from "@/components/hedera/BundleDetail";
import { Notice } from "@/components/hedera/bits";
import { useBundle, useShelf } from "@/hooks/useHedera";
import { authHref } from "@/lib/utils/auth-links";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

export function LiveBundle({ bundleId, messages, locale }: { bundleId: string; messages: Messages; locale: Locale }) {
  const t = messages.hedera;
  const pathname = usePathname();
  const { status } = useAuth();
  const shelf = useShelf();
  const found = useBundle(bundleId);

  if (status === "signed-out") {
    return (
      <Notice
        icon={LogIn}
        title={t.store.signInToSee.title}
        body={t.store.signInToSee.body}
        cta={{ href: authHref(locale, "sign-in", pathname), label: messages.auth.signIn.submit }}
      />
    );
  }
  if (shelf.isError || found.isError) return <Notice icon={Gem} title={t.store.title} body={t.error} />;
  if (!shelf.data || found.isPending) return <div aria-busy className="h-96" />;
  const bundle = found.data;
  if (!bundle) return <Notice icon={Gem} title={t.store.title} body={t.bundle.missing} cta={{ href: `/${locale}/hedera/store`, label: t.asset.back }} />;
  return <BundleDetail bundle={bundle} assets={shelf.data.assets} messages={messages} locale={locale} />;
}
