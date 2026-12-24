import Image from "next/image";
import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/utils/cn";

const BRACKET_ART = {
  dark: { src: "/assets/ornaments/button-bracket.svg", drawn: "left" },
  light: { src: "/assets/ornaments/red-button-bracket.svg", drawn: "right" },
} as const;

const BRACKET_SIZE = {
  md: { width: 12, height: 36, box: "h-9 w-3", gap: "gap-4" },
  sm: { width: 10, height: 30, box: "h-7.5 w-2.5", gap: "gap-3.75" },
  xs: { width: 7, height: 21, box: "h-5.25 w-1.75", gap: "gap-2.5" },
} as const;

const TONE = {
  signal: "text-menu-fg bg-signal",
  ink: "text-menu-fg bg-ink",
  outline:
    "text-graphite border-graphite border-2 bg-transparent hover:bg-blush group-has-focus-visible:bg-blush",
  ghost:
    "text-menu-fg bg-transparent hover:bg-crimson group-has-focus-visible:bg-crimson",
} as const;

export function BracketButton({
  children,
  hoverLabel,
  field = "dark",
  tone = "signal",
  size = "md",
  brackets = true,
  href,
  className,
  ...props
}: ComponentPropsWithoutRef<"button"> & {
  hoverLabel?: string;
  field?: keyof typeof BRACKET_ART;
  tone?: keyof typeof TONE;
  size?: keyof typeof BRACKET_SIZE;
  brackets?: boolean;
  href?: string;
}) {
  const shared = cn(
    TONE[tone],
    "font-body font-semibold text-[1.125rem] leading-none tracking-wide",
    "relative isolate overflow-hidden px-5 py-5",
    "transition-[transform,translate,scale,rotate,background-color] duration-300 ease-out group-hover:scale-105 group-has-focus-visible:scale-105",
    "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal",
    "disabled:bg-disabled disabled:text-disabled-fg disabled:hover:scale-100 cursor-pointer",
    href ? "inline-flex items-center justify-center" : "",
    className,
  );

  const body = (
    <Body hoverLabel={hoverLabel} wash={tone === "signal" || tone === "ink"}>
      {children}
    </Body>
  );

  return (
    <span className={cn("group inline-flex items-center", brackets && BRACKET_SIZE[size].gap)}>
      {brackets && <Bracket field={field} size={size} />}
      {href && /^https?:\/\//.test(href) ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={shared}>
          {body}
        </a>
      ) : href ? (
        <Link href={href} className={shared}>
          {body}
        </Link>
      ) : (
        <button type="button" className={shared} {...props}>
          {body}
        </button>
      )}
      {brackets && <Bracket field={field} side="right" size={size} />}
    </span>
  );
}

function Body({
  children,
  hoverLabel,
  wash,
}: {
  children: React.ReactNode;
  hoverLabel?: string;
  wash: boolean;
}) {
  return (
    <>
      <span
        aria-hidden
        hidden={!wash}
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 -translate-x-full opacity-50",
          "bg-[url('/assets/ornaments/button-hover.svg')] bg-size-[156%_132%] bg-center bg-no-repeat",
          "transition-transform duration-500 ease-out",
          "group-hover:translate-x-0 group-has-focus-visible:translate-x-0",
          "group-disabled:hidden",
        )}
      />

      {hoverLabel ? (
        <span className="grid">
          <span className="col-start-1 row-start-1 transition-all duration-300 ease-out group-hover:-translate-y-2 group-hover:opacity-0 group-has-focus-visible:-translate-y-2 group-has-focus-visible:opacity-0">
            {children}
          </span>
          <span
            aria-hidden
            className="col-start-1 row-start-1 translate-y-2 opacity-0 transition-all duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-has-focus-visible:translate-y-0 group-has-focus-visible:opacity-100"
          >
            {hoverLabel}
          </span>
        </span>
      ) : (
        children
      )}
    </>
  );
}

function Bracket({
  field,
  side = "left",
  size,
}: {
  field: keyof typeof BRACKET_ART;
  side?: "left" | "right";
  size: keyof typeof BRACKET_SIZE;
}) {
  const art = BRACKET_ART[field];
  const dims = BRACKET_SIZE[size];
  const mirrored = art.drawn !== side;

  return (
    <Image
      src={art.src}
      alt=""
      aria-hidden
      width={dims.width}
      height={dims.height}
      className={cn(
        dims.box,
        "select-none transition-transform duration-300 ease-out",
        mirrored && "-scale-x-100",
        side === "right"
          ? "group-hover:-translate-x-2.5 group-has-focus-visible:-translate-x-2.5"
          : "group-hover:translate-x-2.5 group-has-focus-visible:translate-x-2.5",
      )}
    />
  );
}
