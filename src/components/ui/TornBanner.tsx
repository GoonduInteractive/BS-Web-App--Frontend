"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import TornSurface from "@/components/ui/TornSurface";
import { isRemoteImage } from "@/lib/utils/remote-image";

const DEPTH = 47.4;

const BITE = 10;

const BAND_WIDTH = "w-[clamp(41%,215px,55%)]";

const TITLE_SIZE = [
  "text-[11.8cqw]",
  "text-[10.9cqw]",
  "text-[9.3cqw]",
  "text-[8.1cqw]",
  "text-[7.2cqw]",
  "text-[6.5cqw]",
  "text-[5.9cqw]",
  "text-[5.4cqw]",
  "text-[5.0cqw]",
  "text-[4.6cqw]",
  "text-[4.3cqw]",
  "text-[4.0cqw]",
  "text-[3.7cqw]",
  "text-[3.4cqw]",
  "text-[3.1cqw]",
  "text-[2.8cqw]",
  "text-[2.6cqw]",
] as const;

const WIDTH_FLOOR = 10;
function widthStep(title: string): number {
  const longest = title.split(/\s+/).reduce((n, word) => Math.max(n, word.length), 0);
  return longest <= 5 ? 0 : Math.min(longest - 5, WIDTH_FLOOR);
}

export function TornBanner({
  figure,
  alt,
  figureClass = "object-cover object-[76%_center]",
  seamClass,
  fieldClass,
  chipClass,
  volume,
  title,
  author,
  seed,
  priority = false,
}: {
  figure: string;
  alt: string;
  figureClass?: string;
  seamClass: string;
  fieldClass: string;
  chipClass: string;
  volume?: string;
  title: string;
  author?: string;
  seed: number;
  priority?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const byline = useRef<HTMLParagraphElement>(null);
  const [box, setBox] = useState({ width: 300, height: 235 });
  const [fontsReady, setFontsReady] = useState(false);

  const fitKey = `${title}|${volume ?? ""}|${author ?? ""}|${box.width}x${box.height}|${fontsReady}`;
  const [fit, setFit] = useState({ key: "", step: widthStep(title) });
  const step = fit.key === fitKey ? fit.step : widthStep(title);

  useEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => live && setFontsReady(true));
    return () => {
      live = false;
    };
  }, []);

  useLayoutEffect(() => {
    const h = heading.current;
    const r = root.current?.getBoundingClientRect();
    if (!h || !r || r.height === 0) return;
    const limit = (byline.current?.getBoundingClientRect().top ?? r.bottom - r.height * 0.05) - r.height * 0.03;
    const over = h.getBoundingClientRect().bottom > limit && step < TITLE_SIZE.length - 1;
    if (fit.key !== fitKey) setFit({ key: fitKey, step: over ? step + 1 : step });
    else if (over) setFit({ key: fitKey, step: step + 1 });
  }, [fitKey, fit.key, step]);

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setBox({ width: Math.ceil(r.width), height: Math.ceil(r.height) });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={root} className={`@container relative h-full w-full overflow-hidden ${fieldClass}`}>
      <Image
        src={figure}
        unoptimized={isRemoteImage(figure)}
        alt={alt}
        fill
        priority={priority}
        sizes="(max-width: 767px) 92vw, 46vw"
        className={`select-none ${figureClass}`}
      />

      <div ref={panel} className={`absolute inset-y-0 left-0 overflow-hidden ${BAND_WIDTH}`}>
        <TornSurface
          width={box.width + DEPTH * 1.5 - BITE}
          height={box.height + DEPTH * 3}
          depth={DEPTH}
          seed={seed}
          className={`absolute -top-[47.4px] -left-[47.4px] ${seamClass}`}
        />
      </div>

      <div className={`absolute top-[13%] left-0 flex flex-col px-[4.4cqw] ${BAND_WIDTH}`}>
        {volume ? (
          <span
            className={`font-display inline-grid w-fit place-items-center bg-size-[100%_100%] bg-center bg-no-repeat px-[clamp(0.5rem,2.4cqw,1.1rem)] py-[clamp(0.25rem,1.3cqw,0.6rem)] text-[clamp(0.5rem,1.9cqw,0.875rem)] leading-none font-bold tracking-[0.08em] ${chipClass}`}
          >
            {volume}
          </span>
        ) : null}

        <h3
          ref={heading}
          className={`font-display text-menu-fg leading-[0.8] font-semibold tracking-[-0.03em] break-words uppercase ${TITLE_SIZE[step]} ${volume ? "mt-[12%]" : ""}`}
        >
          {title.split("\n").map((line, i) => (
            <span key={`${i}-${line}`} className="block">
              {line}
            </span>
          ))}
        </h3>
      </div>

      {author ? (
        <p ref={byline} className="text-menu-fg/80 font-body absolute bottom-[5%] left-[4.4cqw] z-1 text-[max(1.9cqw,0.5rem)] leading-none">
          {author}
        </p>
      ) : null}
    </div>
  );
}
