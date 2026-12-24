import { LegalNav } from "@/components/legal/LegalNav";
import { SiteFooter } from "@/components/chrome/SiteFooter";
import { Reveal } from "@/components/motion/Reveal";
import { Prose, splitBlocks } from "@/components/ui/Prose";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { LegalPage } from "@/types/legal";

export function LegalDocument({
  page,
  messages,
  locale,
}: {
  page: LegalPage;
  messages: Messages;
  locale: Locale;
}) {
  return (
    <main>
      <header className="bg-ash px-6 pt-[8.1875rem] pb-8 text-left md:pt-[11.3125rem] md:pb-[4.25rem] md:text-center">
        <Reveal as="h1" className="font-display text-menu-fg text-[2.625rem] leading-[0.92] font-semibold tracking-[-0.045em] uppercase md:text-[6.125rem]">
          {page.title}
        </Reveal>
        <Reveal delay={80} as="p" className="text-menu-fg font-body text-body-sm mt-5 leading-none md:mt-3">
          {messages.legal.lastUpdated} {page.lastUpdated}
        </Reveal>
      </header>

      <div className="bg-roster">
        <div className="mx-auto w-full max-w-[69.375rem] px-6 pt-14 pb-24 md:pt-20 md:pb-[7.5rem] lg:grid lg:grid-cols-[12.0625rem_1fr] lg:gap-x-[8.3125rem]">
          <LegalNav sections={page.sections} />

          <div className="lg:max-w-[39.5rem]">
            {page.sections.map((section, i) => (
              <Reveal
                key={section.id}
                as="section"
                delay={i === 0 ? 0 : 40}
                className={
                  i === 0
                    ? ""
                    : "border-menu-fg/15 mt-12 border-t pt-12 md:mt-[3.625rem] md:pt-[3.625rem]"
                }
              >
                <h2
                  id={section.id}
                  className="font-display text-menu-fg text-h5 scroll-mt-32 leading-none font-semibold tracking-[-0.02em] uppercase"
                >
                  {section.heading}
                </h2>
                <Prose blocks={splitBlocks(section.body)} className="mt-7" />
              </Reveal>
            ))}
          </div>
        </div>

        <SiteFooter messages={messages} locale={locale} />
      </div>
    </main>
  );
}
