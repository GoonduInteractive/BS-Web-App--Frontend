"use client";

import { useId } from "react";

import { cn } from "@/lib/utils/cn";

export function TornPlate({ className }: { className?: string }) {
  const filterId = `torn-plate${useId()}`;

  return (
    <svg
      aria-hidden
      preserveAspectRatio="none"
      viewBox="0 0 96 30"
      className={cn("absolute inset-0 -z-10 h-full w-full", className)}
    >
      <defs>
        <filter id={filterId} x="-4" y="-4" width="104" height="38" filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency="0.25 0.25" numOctaves="3" seed="7868" />
          <feDisplacementMap
            in="SourceGraphic"
            scale="8"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
      <rect width="96" height="30" fill="currentColor" filter={`url(#${filterId})`} />
    </svg>
  );
}
