import type { Metadata, Viewport } from "next";
import { Host_Grotesk, Teko } from "next/font/google";
import { notFound } from "next/navigation";
import Script from "next/script";

import { ActivityHeartbeat } from "@/components/auth/ActivityHeartbeat";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { QueryProvider } from "@/components/data/QueryProvider";
import { JsonLd } from "@/components/chrome/JsonLd";
import { LocaleProvider } from "@/components/chrome/LocaleProvider";
import { SiteChrome } from "@/components/chrome/SiteChrome";
import { SoundProvider } from "@/components/chrome/SoundProvider";
import { GateEntryProvider } from "@/components/gates/GateEntry";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { TransitionProvider } from "@/components/transition/TransitionProvider";
import { Toaster } from "@/components/ui/Toaster";
import { OG_IMAGE, SITE_NAME, SITE_URL, STUDIO_NAME } from "@/lib/seo";
import { isLocale, LOCALES } from "@/lib/utils/locales";
import { getMessages } from "@/lib/utils/messages";
import "../globals.css";


const teko = Teko({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700"],
  variable: "--font-teko",
  display: "swap",
});


const hostGrotesk = Host_Grotesk({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-host-grotesk",
  display: "swap",
});


export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const description = getMessages(isLocale(locale) ? locale : "en").site.description;
  return {
    metadataBase: SITE_URL,
    applicationName: SITE_NAME,
    title: { default: SITE_NAME, template: "%s" },
    description,
    authors: [{ name: STUDIO_NAME }],
    creator: STUDIO_NAME,
    publisher: STUDIO_NAME,
    robots: { index: true, follow: true },
    openGraph: { type: "website", siteName: SITE_NAME, title: SITE_NAME, description, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: SITE_NAME, description, images: [OG_IMAGE.url] },
  };
}

// Vercel production deployments only, so previews and local builds don't end up in the recordings
const CLARITY = process.env.VERCEL_ENV === "production";

export const viewport: Viewport = { themeColor: "#000000" };

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const site = getMessages(locale).site;
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL.origin}/#organization`,
        name: STUDIO_NAME,
        url: SITE_URL.origin,
        logo: `${SITE_URL.origin}/assets/brand/goondu-logo.png`,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL.origin}/#website`,
        name: SITE_NAME,
        description: site.description,
        url: `${SITE_URL.origin}/${locale}`,
        inLanguage: locale,
        publisher: { "@id": `${SITE_URL.origin}/#organization` },
      },
    ],
  };

  return (
    <html lang={locale} className={`${teko.variable} ${hostGrotesk.variable}`}>
      <body>
        <JsonLd data={structured} />
        <TransitionProvider>

          <SmoothScroll />

          <QueryProvider>
          <AuthProvider>
          <GateEntryProvider>
            <SoundProvider>
            <LocaleProvider locale={locale} messages={getMessages(locale)}>
              {children}

              <SiteChrome messages={getMessages(locale)} />
              <Toaster />
              <ActivityHeartbeat />
            </LocaleProvider>
            </SoundProvider>
          </GateEntryProvider>
          </AuthProvider>
          </QueryProvider>
        </TransitionProvider>

        {/* Microsoft Clarity, production only, loaded when the browser is idle */}
        {CLARITY ? (
          <Script id="ms-clarity" strategy="lazyOnload">
            {`
              (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "ykej0l8day");
            `}
          </Script>
        ) : null}
      </body>
    </html>
  );
}