import { BracketButton } from "@/components/ui/BracketButton";
import { CornerMarks } from "@/components/ui/CornerMarks";
import { NsibidiGlyph, type GlyphName } from "@/components/ui/NsibidiGlyph";

/**
 * An empty state: the section's mark, a heading, a line under it, and - when
 * the state owns a page - a bracket CTA. Heading, line and CTA keep the empty
 * cart's anatomy (`CartView` → `EmptyCart`, from the frame `Merch Store- Cart
 * (1).png`). No frame exists for the states that use this (the News page before
 * its first article, the team before its first person), so they borrow the
 * cart's shape. Each speaks its own section's lines, "NO NEWS YET" and what
 * will appear there (human, 2026-12-18), never the hidden-section Coming Soon
 * lines, which say nothing about where the visitor is.
 *
 * THE MARK IS THE SECTION'S OWN GLYPH IN THE VIEWFINDER (`EmptyMark`, human,
 * 2026-12-18, the "Viewfinder" option of the preview). It was a 300px Lucide
 * icon in `mist`: the product manager found it generic and the space it left
 * "very ugly". Now the glyph drawn for the section (`NsibidiGlyph`) in `bone`,
 * inside the featured comic's corner marks, about half the old height.
 */
export function EmptyState({
  glyph,
  title,
  body,
  cta,
  className = "",
}: {
  glyph: GlyphName;
  title: string;
  body: string;
  /** The page-level states have one; a section inside a page does not. */
  cta?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <EmptyMark glyph={glyph} />

      <h2 className="font-display text-menu-fg mt-12 text-[2.25rem] leading-none font-semibold tracking-tighter uppercase">
        {title}
      </h2>
      <p className="text-menu-fg font-body text-body mt-0.75 max-w-[32rem] leading-tight text-balance">{body}</p>

      {cta ? (
        <div className="mt-11.75">
          <BracketButton href={cta.href} className="px-3.75 py-[1.15rem] tracking-normal">
            {cta.label}
          </BracketButton>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The glyph, 80 / 96px, in a 128 / 150 box carrying the corner marks. The
 * marks hang 28px past the box, so whatever follows sits `mt-12` below it: 20px
 * clear of them. Shared with `EmptyCart`, which keeps its own `h1`.
 */
export function EmptyMark({ glyph }: { glyph: GlyphName }) {
  return (
    <div className="relative grid size-32 shrink-0 place-items-center md:size-37.5">
      <CornerMarks />
      <NsibidiGlyph name={glyph} className="text-bone w-20 md:w-24" />
    </div>
  );
}
