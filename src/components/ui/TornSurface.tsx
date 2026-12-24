"use client";

import { useId } from "react";

type TornSurfaceProps = {
  width: number;
  height: number;
  depth?: number;
  frequency?: number;
  seed?: number;
  octaves?: number;
  className?: string;
};

export default function TornSurface({
  width,
  height,
  depth = 47.4,
  frequency = 0.043668,
  seed = 5288,
  octaves = 3,
  className,
}: TornSurfaceProps) {
  const filterId = useId();

  const inset = depth / 2;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <g filter={`url(#${filterId})`}>
        <rect
          x={inset}
          y={inset}
          width={Math.max(0, width - inset * 2)}
          height={Math.max(0, height - inset * 2)}
          fill="currentColor"
        />
      </g>
      <defs>
        <filter
          id={filterId}
          x="0"
          y="0"
          width={width}
          height={height}
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feTurbulence
            type="fractalNoise"
            baseFrequency={`${frequency} ${frequency}`}
            numOctaves={octaves}
            seed={seed}
          />
          <feDisplacementMap
            in="shape"
            scale={depth}
            xChannelSelector="R"
            yChannelSelector="G"
            result="displaced"
            width="100%"
            height="100%"
          />
          <feMerge>
            <feMergeNode in="displaced" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}
