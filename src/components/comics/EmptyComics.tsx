import { BracketButton } from "@/components/ui/BracketButton";
import { CornerMarks } from "@/components/ui/CornerMarks";
import { NsibidiGlyph } from "@/components/ui/NsibidiGlyph";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

const CHIP =
  "font-display text-ink inline-grid place-items-center bg-[url('/assets/ornaments/onu-uzo-chip.svg')] bg-size-[100%_100%] bg-center bg-no-repeat leading-none";

const INKED = "border-bone border-[length:0.75cqw]";

const PENCIL = "border-bone/45 border-2 border-dashed";

export function EmptyComics({ messages, locale }: { messages: Messages; locale: Locale }) {
  const t = messages.comics.empty;

  return (
    <div className="grid grid-cols-1 items-start gap-16 lg:grid-cols-[47.5%_37.8%] lg:justify-between lg:gap-0 lg:pr-[15.2%] lg:pl-[17.1%]">
      <div className="@container relative mx-auto w-full max-w-72 sm:max-w-80 lg:max-w-none">
        <CornerMarks />
        <div className="bg-pitch grid aspect-[410/562] w-full grid-cols-2 grid-rows-[51.7cqw_1fr_1fr] gap-[2.9cqw] p-[2.9cqw]">
          <div className={`${INKED} bg-menu col-span-2 flex flex-col items-start justify-end gap-[2cqw] p-[5.4cqw]`}>
            <span
              className={`${CHIP} px-[4.5cqw] py-[1.9cqw] text-[max(2.7cqw,0.5rem)] font-bold tracking-[0.08em]`}
            >
              {t.chip}
            </span>
            <h2 className="font-display text-menu-fg text-[15.1cqw] leading-[0.78] font-semibold tracking-[-0.03em] uppercase">
              <Lines text={t.title} />
            </h2>
          </div>

          <div className={`${INKED} bg-clot row-span-2 grid place-items-center`}>
            <NsibidiGlyph name="book" className="text-bone w-[28.3cqw]" />
          </div>

          <div className={`${PENCIL} flex items-center justify-center gap-[3.4cqw]`}>
            <NsibidiGlyph name="mask" className="text-bone/35 w-[12.2cqw]" />
            <NsibidiGlyph name="swords" className="text-bone/35 w-[11.2cqw]" />
          </div>

          <div className={`${PENCIL} grid place-items-center p-[2.4cqw]`}>
            <p className="font-display bg-gild text-ink px-[3cqw] py-[1.8cqw] text-center text-[3.4cqw] leading-none font-bold tracking-[0.06em]">
              {t.caption}
            </p>
          </div>
        </div>
      </div>

      <div className="max-lg:text-center lg:pt-18.5">
        <p className="text-menu-fg/85 font-body text-body leading-6.25">{t.body}</p>
        <p className="text-menu-fg/85 font-body text-body mt-6 leading-6.25">{t.body2}</p>
        <div className="mt-12.75 lg:-ml-0.75">
          <BracketButton href={`/${locale}/characters`} className="text-body px-5.75 py-[1.22rem] tracking-normal">
            {t.cta}
          </BracketButton>
        </div>
      </div>
    </div>
  );
}

function Lines({ text }: { text: string }) {
  return text.split("\n").map((line) => (
    <span key={line} className="block">
      {line}
    </span>
  ));
}
