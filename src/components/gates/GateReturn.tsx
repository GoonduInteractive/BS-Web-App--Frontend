"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useGateEntry } from "@/components/gates/GateEntry";
import { TornPlate } from "@/components/ui/TornPlate";
import { gateFromPathname } from "@/lib/gates";

export function GateReturn({ label, href }: { label: string; href?: string }) {
  const { showGate } = useGateEntry();
  const gate = gateFromPathname(usePathname());

  const body = (
    <>
      <TornPlate className="text-gild" />
      <svg
        aria-hidden
        viewBox="0 0 14 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        className="h-3 w-3.5 shrink-0"
      >
        <path d="M13.2 6H1M1 6 6 1M1 6 6 11" />
      </svg>
      {label}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={CHIP}>
        {body}
      </Link>
    );
  }

  return (
    <button type="button" onClick={() => gate && showGate(gate.id)} className={CHIP}>
      {body}
    </button>
  );
}

const CHIP =
  "text-ink font-body focus-visible:outline-signal relative isolate inline-flex h-7.5 cursor-pointer items-center gap-2.5 px-4 text-caption leading-none font-semibold transition-opacity duration-150 ease-gate hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4";
