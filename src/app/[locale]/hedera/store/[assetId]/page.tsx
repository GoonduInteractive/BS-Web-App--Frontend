import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HiddenSection } from "@/components/chrome/HiddenSection";
import { AssetDetail } from "@/components/hedera/AssetDetail";
import { HederaFrame } from "@/components/hedera/HederaFrame";
import { LiveAsset } from "@/components/hedera/LiveAsset";
import { pathsOrNone } from "@/lib/api/build";
import { getAsset, getCatalogue } from "@/lib/api/hedera";
import { HEDERA_LIVE } from "@/lib/hedera/mode";
import { isHidden } from "@/lib/hidden-sections";
import { pageMetadata } from "@/lib/seo";
import { LOCALES, isLocale } from "@/lib/utils/locales";
import { getMessages } from "@/lib/utils/messages";

export async function generateStaticParams() {
  const catalogue = await pathsOrNone("hedera/store/[assetId]", getCatalogue);
  return LOCALES.flatMap((locale) => catalogue.map((a) => ({ locale, assetId: a.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; assetId: string }> }): Promise<Metadata> {
  const { locale, assetId } = await params;
  if (!isLocale(locale)) return {};
  if (HEDERA_LIVE) {
    const t = getMessages(locale).hedera.store.meta;
    return pageMetadata({ locale, path: `/hedera/store/${assetId}`, title: t.title, description: t.description, noIndex: true });
  }
  const asset = await getAsset(assetId);
  if (!asset) return {};
  return pageMetadata({ locale, path: `/hedera/store/${asset.id}`, title: asset.name, description: asset.description, image: asset.image, imageAlt: asset.imageAlt });
}

export default async function Page({ params }: { params: Promise<{ locale: string; assetId: string }> }) {
  const { locale, assetId } = await params;
  if (!isLocale(locale)) notFound();
  const messages = getMessages(locale);
  if (isHidden("hedera")) return <HiddenSection section="hedera" locale={locale} messages={messages} />;
  const title = messages.hedera.store.title;

  if (HEDERA_LIVE) {
    return (
      <HederaFrame messages={messages} locale={locale} title={title}>
        <LiveAsset assetId={assetId} messages={messages} locale={locale} />
      </HederaFrame>
    );
  }

  const asset = await getAsset(assetId);
  if (!asset) notFound();
  return (
    <HederaFrame messages={messages} locale={locale} title={title}>
      <AssetDetail asset={asset} messages={messages} locale={locale} />
    </HederaFrame>
  );
}
