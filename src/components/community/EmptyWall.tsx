"use client";

import { BracketButton } from "@/components/ui/BracketButton";
import { NsibidiGlyph } from "@/components/ui/NsibidiGlyph";
import { TornPanel } from "@/components/ui/TornPanel";
import { WALL_SLOTS } from "@/lib/api/community";
import type { Messages } from "@/lib/utils/messages";

export function EmptyWall({ onWrite, messages }: { onWrite: () => void; messages: Messages }) {
  const t = messages.community.wall.empty;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center px-5">
      <TornPanel
        seed={6114}
        depth={15.4}
        frequency={0.0775}
        bleed={7.7}
        className="text-menu pointer-events-auto w-full max-w-[30rem] -rotate-1"
      >
        <div className="flex flex-col items-center px-6 py-8 text-center md:px-12 md:py-11">
          <NsibidiGlyph name="note" className="glyph-draw glyph-float text-bone w-16 md:w-22" />

          <p className="font-display text-gild mt-5 text-[1.125rem] leading-none font-semibold tracking-widest uppercase md:mt-6">
            {t.chip}
          </p>
          <h2 className="font-display text-menu-fg mt-2 text-[2.75rem] leading-[0.9] font-semibold tracking-[-0.03em] uppercase md:text-[3.5rem]">
            {t.title}
          </h2>
          <p className="text-menu-fg/85 font-body text-body mt-3 max-w-[24rem] leading-6.25 text-balance">
            {t.body.replace("{n}", String(WALL_SLOTS.length))}
          </p>

          <div className="mt-7 md:mt-9">
            <BracketButton onClick={onWrite} className="px-5 py-4.75 leading-none tracking-normal">
              {t.cta}
            </BracketButton>
          </div>
        </div>
      </TornPanel>
    </div>
  );
}
