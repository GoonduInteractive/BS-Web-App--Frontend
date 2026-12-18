import type { ReactNode } from "react";

/**
 * Line glyphs for the site's empty states, drawn in the hand of the delivered
 * nsibidi rows (`brand/nsibidi-row-*.svg`): one even stroke, round ends,
 * mirror symmetry, a ring or a ball where a stem ends and small ticks at the
 * corners. The product manager asked for marks in the site's own language
 * instead of Lucide's generic icons; the set was previewed on a design canvas
 * and approved whole (human, 2026-12-18).
 *
 * THEY ARE DRAWN IN THE STYLE, NOT TAKEN FROM NSIBIDI. None is a real
 * nsibidi sign or carries one's meaning; a book here is a book.
 *
 * CRISP, NOT ROUGHENED. The chips' turbulence filter was tried on the strokes:
 * at any strength that showed, it broke the lines into dashes, and the nsibidi
 * rows themselves are clean lines.
 *
 * One 120 box for all, stroke 3: 2.4px at the empty states' 96px. Drawn much
 * smaller a glyph needs a heavier stroke to keep its weight (the preview used
 * 5 at 30px), hence `strokeWidth`.
 *
 * `currentColor` throughout, so the colour is a token class on the caller.
 * Decorative: the words next to a glyph say what it means.
 */
const GLYPHS = {
  /** Comics: an open book on a stem, a ring at the head, a ball at the foot. */
  book: (
    <>
      <path d="M60 34C46 26 28 23 14 27L14 86C28 82 46 84 60 92" />
      <path d="M60 34C74 26 92 23 106 27L106 86C92 82 74 84 60 92" />
      <path d="M60 27L60 100" />
      <circle cx="60" cy="20" r="5" />
      <circle cx="60" cy="106" r="4.5" fill="currentColor" stroke="none" />
      <path d="M25 43L49 47M25 55L49 59M25 67L49 71M95 43L71 47M95 55L71 59M95 67L71 71" />
      <path d="M14 27L8 21M106 27L112 21M14 86L8 92M106 86L112 92" />
    </>
  ),
  /** News: a talking drum, its lacing, the curved beater and the sound either side. */
  drum: (
    <>
      <ellipse cx="60" cy="32" rx="20" ry="6" />
      <ellipse cx="60" cy="96" rx="20" ry="6" />
      <path d="M40 32C53 54 53 74 40 96M80 32C67 54 67 74 80 96" />
      <path d="M47 37L60 64L47 92M60 38V90M73 37L60 64L73 92" />
      <path d="M90 10Q106 22 92 40" />
      <circle cx="88" cy="8" r="4" fill="currentColor" stroke="none" />
      <path d="M26 50Q19 64 26 78M16 42Q5 64 16 86" />
      <path d="M94 52Q101 64 94 76" />
    </>
  ),
  /** The merch store: a bag with a diamond on its face. */
  bag: (
    <>
      <path d="M30 46H90L98 104H22Z" />
      <path d="M44 46V36A16 16 0 0 1 76 36V46" />
      <circle cx="44" cy="46" r="3.5" fill="currentColor" stroke="none" />
      <circle cx="76" cy="46" r="3.5" fill="currentColor" stroke="none" />
      <path d="M60 62L72 76L60 90L48 76Z" />
      <circle cx="60" cy="76" r="3" fill="currentColor" stroke="none" />
      <path d="M22 104L16 110M98 104L104 110" />
    </>
  ),
  /** The cart: a ring on the handle, a slatted basket, ringed wheels. */
  cart: (
    <>
      <path d="M8 22H22L36 80H92" />
      <circle cx="6" cy="22" r="4" />
      <path d="M26 38H106L96 68H33" />
      <path d="M50 38V68M66 38V68M82 38V68" />
      <circle cx="44" cy="96" r="8" />
      <circle cx="84" cy="96" r="8" />
      <circle cx="44" cy="96" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="84" cy="96" r="2.4" fill="currentColor" stroke="none" />
    </>
  ),
  /** Tournaments: two crossed blades, balls at the pommels, a ring above. */
  swords: (
    <>
      <path d="M37 77L102 18L43 83" />
      <path d="M83 77L18 18L77 83" />
      <path d="M31 71L49 89M89 71L71 89" />
      <path d="M40 80L28 92M80 80L92 92" />
      <circle cx="25" cy="95" r="4.5" fill="currentColor" stroke="none" />
      <circle cx="95" cy="95" r="4.5" fill="currentColor" stroke="none" />
      <circle cx="60" cy="9" r="4" />
      <path d="M60 14V27" />
    </>
  ),
  /** Characters: a mask with ichi cheek marks under a three-ray crest. */
  mask: (
    <>
      <path d="M60 26C80 26 90 42 90 62C90 84 76 100 60 106C44 100 30 84 30 62C30 42 40 26 60 26Z" />
      <path d="M41 58Q48 51 55 58M65 58Q72 51 79 58" />
      <path d="M60 60V78" />
      <circle cx="60" cy="82" r="2.8" fill="currentColor" stroke="none" />
      <path d="M51 92H69" />
      <path d="M36 68L44 70M36 75L44 77M84 68L76 70M84 75L76 77" />
      <path d="M60 26V12M46 29L38 15M74 29L82 15" />
      <circle cx="60" cy="8" r="4" />
      <circle cx="36" cy="12" r="3.5" fill="currentColor" stroke="none" />
      <circle cx="84" cy="12" r="3.5" fill="currentColor" stroke="none" />
    </>
  ),
  /** The Hall of Ascension: a two-handled cup under three rays. */
  cup: (
    <>
      <path d="M38 34H82C82 58 72 70 60 70C48 70 38 58 38 34Z" />
      <path d="M38 40C26 40 26 56 40 58M82 40C94 40 94 56 80 58" />
      <path d="M60 70V88M50 88H70M42 98H78" />
      <path d="M42 98L38 102M78 98L82 102" />
      <path d="M60 24V12M46 27L39 17M74 27L81 17" />
      <circle cx="60" cy="8" r="3.8" fill="currentColor" stroke="none" />
      <circle cx="37" cy="14" r="3.2" fill="currentColor" stroke="none" />
      <circle cx="83" cy="14" r="3.2" fill="currentColor" stroke="none" />
    </>
  ),
  /** The team: three figures, arms linked, on one ground line. */
  people: (
    <>
      <circle cx="60" cy="30" r="7" />
      <circle cx="26" cy="40" r="6.5" />
      <circle cx="94" cy="40" r="6.5" />
      <path d="M60 37V74M26 46.5V80M94 46.5V80" />
      <path d="M26 58L43 50L60 58L77 50L94 58" />
      <path d="M60 74L52 92M60 74L68 92M26 80L19 96M26 80L33 96M94 80L87 96M94 80L101 96" />
      <path d="M10 104H110M10 104L6 108M110 104L114 108" />
    </>
  ),
  /** Hedera activity: a clock whose rim turns back on itself, for history. */
  clock: (
    <>
      <path d="M33 37A36 36 0 1 1 24 58" />
      <path d="M33 37L21 37M33 37L33 25" />
      <path d="M60 26V31M96 62H91M60 98V93M24 62H29" />
      <path d="M60 62V42M60 62L75 71" />
      <circle cx="60" cy="62" r="3.5" fill="currentColor" stroke="none" />
    </>
  ),
  /** Hedera exclusives: a cut gem under three rays. */
  gem: (
    <>
      <path d="M34 48L48 32H72L86 48L60 98Z" />
      <path d="M34 48H86M48 32L55 48L60 98M72 32L65 48L60 98" />
      <path d="M60 22V8M88 30L98 22M32 30L22 22" />
      <circle cx="60" cy="5" r="3.2" fill="currentColor" stroke="none" />
      <circle cx="101" cy="19" r="3" fill="currentColor" stroke="none" />
      <circle cx="19" cy="19" r="3" fill="currentColor" stroke="none" />
      <circle cx="60" cy="108" r="3.5" fill="currentColor" stroke="none" />
      <path d="M60 98V104" />
    </>
  ),
  /** No results: a magnifier over a closed eye. */
  lens: (
    <>
      <circle cx="50" cy="50" r="30" />
      <path d="M72 72L96 96" />
      <circle cx="101" cy="101" r="5" fill="currentColor" stroke="none" />
      <path d="M34 48Q50 60 66 48" />
      <path d="M40 54L36 61M50 57V64M60 54L64 61" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type GlyphName = keyof typeof GLYPHS;

export function NsibidiGlyph({
  name,
  strokeWidth = 3,
  className,
}: {
  name: GlyphName;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {GLYPHS[name]}
    </svg>
  );
}
