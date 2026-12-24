import { BracketButton } from "@/components/ui/BracketButton";
import { CornerMarks } from "@/components/ui/CornerMarks";
import { NsibidiGlyph, type GlyphName } from "@/components/ui/NsibidiGlyph";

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

export function EmptyMark({ glyph }: { glyph: GlyphName }) {
  return (
    <div className="relative grid size-32 shrink-0 place-items-center md:size-37.5">
      <CornerMarks />
      <NsibidiGlyph name={glyph} className="text-bone w-20 md:w-24" />
    </div>
  );
}
