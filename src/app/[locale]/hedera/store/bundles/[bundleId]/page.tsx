import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HiddenSection } from "@/components/chrome/HiddenSection";
import { BundleDetail } from "@/components/hedera/BundleDetail";
import { HederaFrame } from "@/components/hedera/HederaFrame";
import { LiveBundle } from "@/components/hedera/LiveBundle";
import { getShelf } from "@/lib/api/hedera";
import { HEDERA_LIVE } from "@/lib/hedera/mode";
import { isHidden } from "@/lib/hidden-sections";
import { pageMetadata } from "@/lib/seo";
import { LOCALES, isLocale } from "@/lib/utils/locales";
import { getMessages } from "@/lib/utils/messages";

/**
 * One bundle in the game store. As an exclusive's page: the mock's bundles
 * are built ahead; live nothing is (the store is one player's), and
 * `LiveBundle` reads it in the browser.
 */
export async function generateStaticParams() {
  const { bundles } = await getShelf();
  return LOCALES.flatMap((locale) => bundles.map((b) => ({ locale, bundleId: b.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; bundleId: string }> }): Promise<Metadata> {
  const { locale, bundleId } = await params;
  if (!isLocale(locale)) return {};
  const path = `/hedera/store/bundles/${bundleId}`;
  const t = getMessages(locale).hedera.bundle.meta;
  if (HEDERA_LIVE) return pageMetadata({ locale, path, title: t.title, description: t.description, noIndex: true });
  const bundle = (await getShelf()).bundles.find((b) => b.id === bundleId);
  if (!bundle) return {};
  return pageMetadata({ locale, path, title: bundle.name, description: bundle.description || t.description, ...(bundle.image ? { image: bundle.image, imageAlt: bundle.imageAlt } : {}) });
}

export default async function Page({ params }: { params: Promise<{ locale: string; bundleId: string }> }) {
  const { locale, bundleId } = await params;
  if (!isLocale(locale)) notFound();
  const messages = getMessages(locale);
  if (isHidden("hedera")) return <HiddenSection section="hedera" locale={locale} messages={messages} />;
  const title = messages.hedera.store.title;

  if (HEDERA_LIVE) {
    return (
      <HederaFrame messages={messages} locale={locale} title={title}>
        <LiveBundle bundleId={bundleId} messages={messages} locale={locale} />
      </HederaFrame>
    );
  }

  const shelf = await getShelf();
  const bundle = shelf.bundles.find((b) => b.id === bundleId);
  if (!bundle) notFound();
  return (
    <HederaFrame messages={messages} locale={locale} title={title}>
      <BundleDetail bundle={bundle} assets={shelf.assets} messages={messages} locale={locale} />
    </HederaFrame>
  );
}
