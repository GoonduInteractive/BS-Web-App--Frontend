import { BracketButton } from "@/components/ui/BracketButton";
import { CornerMarks } from "@/components/ui/CornerMarks";
import { NsibidiGlyph } from "@/components/ui/NsibidiGlyph";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";

/** The cream torn chip, as volume 1's cover carries its tag (`ComicCover`). */
const CHIP =
  "font-display text-ink inline-grid place-items-center bg-[url('/assets/ornaments/onu-uzo-chip.svg')] bg-size-[100%_100%] bg-center bg-no-repeat leading-none";

/** The heavy line of an inked panel: 3px on the 410px page. */
const INKED = "border-bone border-[length:0.75cqw]";

/** The faint dashed line of a panel still in pencil. */
const PENCIL = "border-bone/45 border-2 border-dashed";

/**
 * The Comics page with no chapter on sale. The product manager found the
 * shared empty state "very ugly": a 300px Lucide book adrift in the gap the
 * featured comic leaves (human, 2026-12-18).
 *
 * A STORYBOARD IN THE FEATURED COMIC'S SLOT (human, 2026-12-18, the
 * "Storyboard" option of the preview): the featured comic's grid
 * (`One Comics.png`) and its corner marks, and in them a comic page whose
 * panels are not all drawn yet. Inked: the title panel (`menu`, the cream chip,
 * "NO COMICS / YET", which is the heading) and the book glyph on `clot`, volume
 * 1's field. In pencil, dashed `bone`: the cast still to be drawn (the mask and
 * swords glyphs, faint) and the caption STILL BEING INKED. The words sit where
 * the synopsis would.
 *
 * EVERY SIZE IS A SHARE OF THE PAGE'S WIDTH (`cqw`; the wrapper is the
 * container, so the board's own tracks and padding can use it), measured off
 * the 410px preview, so the page scales as one drawing from the phone to 1440.
 *
 * No frame draws this; the copy is ours and FLAGGED.
 */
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

          {/* A comic's caption box: a flat `gild` rectangle, the chip's own
              colour without its torn plate. The chip SVG keeps its 96:30 aspect
              ("meet", not stretched), so its plate is always 3.2x its height:
              the tag above fits it, a longer line ran off both torn ends (seen
              at 1440 and 380). The box holds any length and wraps in Igbo. */}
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
        {/* The margin on a wrapper, as `ReadButton` has it: on the button
            itself it moves the button and leaves its brackets behind. */}
        <div className="mt-12.75 lg:-ml-0.75">
          <BracketButton href={`/${locale}/characters`} className="text-body px-5.75 py-[1.22rem] tracking-normal">
            {t.cta}
          </BracketButton>
        </div>
      </div>
    </div>
  );
}

/** A message with `\n` line breaks, one block per line. */
function Lines({ text }: { text: string }) {
  return text.split("\n").map((line) => (
    <span key={line} className="block">
      {line}
    </span>
  ));
}
