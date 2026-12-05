"use client";

import { Gem, LogIn } from "lucide-react";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/auth/AuthProvider";
import { AssetDetail } from "@/components/hedera/AssetDetail";
import { Notice } from "@/components/hedera/bits";
import { useAsset } from "@/hooks/useHedera";
import { authHref } from "@/lib/utils/auth-links";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

/**
 * An exclusive's page, live: the store is one player's (the API refuses it to
 * anyone signed out), so the page can't be built ahead and is read here.
 */
export function LiveAsset({ assetId, messages, locale }: { assetId: string; messages: Messages; locale: Locale }) {
  const t = messages.hedera;
  const pathname = usePathname();
  const { status } = useAuth();
  const asset = useAsset(assetId);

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
  if (asset.isError) return <Notice icon={Gem} title={t.store.title} body={t.error} />;
  if (asset.data === null) {
    return <Notice icon={Gem} title={t.store.title} body={t.asset.missing} cta={{ href: `/${locale}/hedera/store`, label: t.asset.back }} />;
  }
  if (!asset.data) return <div aria-busy className="h-96" />;
  return <AssetDetail asset={asset.data} messages={messages} locale={locale} />;
}
