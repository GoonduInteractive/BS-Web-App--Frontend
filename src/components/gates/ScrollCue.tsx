"use client";

import Image from "next/image";
import Link from "next/link";

import { useGateEntry } from "@/components/gates/GateEntry";
import type { GateId } from "@/lib/gates";

export function ScrollCue({
  href,
  gate,
  label,
  arrowOnly = false,
}: {
  href?: string;
  gate?: GateId;
  label: string;
  arrowOnly?: boolean;
}) {
  const { showGate } = useGateEntry();
  const arrow = (
    <Image
      src="/assets/ornaments/arrow.svg"
      alt=""
      aria-hidden
      width={23}
      height={29}
      className="scroll-cue-bob h-[29px] w-[23px] transition-[translate] duration-200 ease-gate select-none group-hover:translate-y-1"
    />
  );
  const text = <span className="text-menu-fg font-display text-body-sm font-semibold tracking-[0.1em]">{label}</span>;
  const className =
    "focus-visible:outline-signal group flex cursor-pointer flex-col items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-8";

  if (arrowOnly) {
    return (
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          aria-label={label}
          onClick={() => gate && showGate(gate)}
          className="focus-visible:outline-signal group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-8"
        >
          {arrow}
        </button>
        <span className="select-none">{text}</span>
      </div>
    );
  }

  const body = (
    <>
      {arrow}
      {text}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => gate && showGate(gate)} className={className}>
      {body}
    </button>
  );
}
