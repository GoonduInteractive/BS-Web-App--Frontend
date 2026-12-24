import Image from "next/image";

import { seedFor } from "@/components/news/bands";
import { TornDivider } from "@/components/ui/TornDivider";
import type { Messages } from "@/lib/utils/messages";
import { isRemoteImage } from "@/lib/utils/remote-image";
import type { ComicIssue } from "@/types/merch";

const TITLE: Record<CoverSize, { cap: number; leading: string }> = {
  cover: { cap: 18.2, leading: "leading-[0.72]" },
  card: { cap: 14.5, leading: "leading-[0.82]" },
  mini: { cap: 11.8, leading: "leading-[0.9]" },
};

export type CoverSize = "cover" | "card" | "mini";

const TITLE_STEPS = [
  [18.2, "text-[18.2cqw]"],
  [16.3, "text-[16.3cqw]"],
  [14.5, "text-[14.5cqw]"],
  [13.1, "text-[13.1cqw]"],
  [11.8, "text-[11.8cqw]"],
  [10.6, "text-[10.6cqw]"],
  [9.5, "text-[9.5cqw]"],
  [8.5, "text-[8.5cqw]"],
  [7.6, "text-[7.6cqw]"],
  [6.8, "text-[6.8cqw]"],
] as const;

function titleClass(title: string, cap: number, room: number): string {
  const fits = (size: number) => {
    const perLine = (80.2 * 0.95) / (0.47 * size);
    let lines = 0;
    for (const text of title.split("\n")) {
      let used = 0;
      lines++;
      for (const word of text.split(/\s+/).filter(Boolean)) {
        if (word.length > perLine) return false;
        if (used && used + 1 + word.length > perLine) {
          lines++;
          used = word.length;
        } else used += (used ? 1 : 0) + word.length;
      }
    }
    return lines * 0.78 * size <= room;
  };
  const steps = TITLE_STEPS.filter(([size]) => size <= cap);
  return (steps.find(([size]) => fits(size)) ?? steps.at(-1)!)[1];
}

export function ComicCover({
  issue,
  messages,
  priority = false,
  size = "mini",
}: {
  issue: ComicIssue;
  messages: Messages;
  priority?: boolean;
  size?: CoverSize;
}) {
  const t = messages.merch.comics;
  const copy = issue.copy;
  const { cover } = issue;
  const centred = cover.align === "center";

  if (cover.image && !cover.titled) {
    return (
      <div className={`relative aspect-[410/562] w-full overflow-hidden ${cover.band}`}>
        <Image
          src={cover.image}
          unoptimized={isRemoteImage(cover.image)}
          alt={copy.coverAlt}
          fill
          priority={priority}
          sizes="(max-width: 767px) 90vw, 30vw"
          className="object-cover select-none"
        />
      </div>
    );
  }

  return (
    <div className={`@container relative aspect-[410/562] w-full overflow-hidden ${cover.band}`}>
      <div className={`absolute inset-x-0 bottom-0 h-[57.3%] ${cover.field}`} />

      {cover.figureMode === "field" ? (
        <div className="absolute inset-x-0 bottom-0 h-[57.3%] overflow-hidden">
          <Image
            src={cover.figure}
            unoptimized={isRemoteImage(cover.figure)}
            alt={copy.coverAlt}
            fill
            priority={priority}
            sizes="(max-width: 767px) 90vw, 30vw"
            className={`${cover.figureClass} select-none`}
          />
        </div>
      ) : null}

      <TornDivider
        edge="bottom"
        seed={issue.volume ? issue.volume * 1471 : seedFor(issue.slug)}
        className={`${cover.seam} absolute inset-x-0 top-[42.7%] z-1 -translate-y-[55%]`}
      />

      {cover.figureMode === "figure" ? (
        <>
          <Image
            src="/assets/ornaments/nsibidi-glyphs-1.svg"
            alt=""
            aria-hidden
            width={77}
            height={359}
            className="absolute top-[49%] left-[10.9%] z-2 w-[10.9%] opacity-55 select-none"
          />

          {cover.prop ? (
            <Image
              src={cover.prop}
              alt=""
              aria-hidden
              width={1156}
              height={1688}
              sizes="(max-width: 767px) 90vw, 30vw"
              className={`absolute z-2 max-w-none select-none ${cover.propClass}`}
            />
          ) : null}

          <Image
            src={cover.figure}
            alt={copy.coverAlt}
            width={1200}
            height={1200}
            priority={priority}
            sizes="(max-width: 767px) 90vw, 30vw"
            className={`absolute z-3 max-w-none select-none ${cover.figureClass}`}
          />
        </>
      ) : null}

      <div
        className={`relative z-4 px-[9.9%] pt-[10.7%] ${centred ? "text-center" : ""}`}
      >
        {copy.volume ? (
          <span
            className={`font-display inline-grid place-items-center bg-size-[100%_100%] bg-center bg-no-repeat px-[4.5cqw] py-[1.9cqw] text-[2.7cqw] leading-none font-bold tracking-[0.08em] ${cover.chip}`}
          >
            {copy.volume}
          </span>
        ) : null}

        <h3
          className={`font-display text-menu-fg mt-[2.4cqw] font-semibold tracking-[-0.03em] break-words uppercase ${titleClass(copy.coverTitle, TITLE[size].cap, copy.volume ? 36 : 42)} ${TITLE[size].leading}`}
        >
          {copy.coverTitle.split("\n").map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h3>
      </div>

      <p
        className={`text-menu-fg/80 font-body absolute bottom-[4%] z-4 text-[2.7cqw] leading-none ${
          centred ? "inset-x-0 text-center" : "left-[9.9%]"
        }`}
      >
        {t.partner}
      </p>
    </div>
  );
}
