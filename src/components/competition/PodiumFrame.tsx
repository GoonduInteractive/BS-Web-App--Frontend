import Image from "next/image";

import { cn } from "@/lib/utils/cn";
import type { PodiumEntry } from "@/types/leaderboard";
import { isRemoteImage } from "@/lib/utils/remote-image";

const FRAME = {
  gold: { src: "/assets/competition/gold-frame.svg", width: 222, height: 238, cx: 103.808, cy: 128.339, r: 82.927 - 3.949 / 2 },
  silver: { src: "/assets/competition/sliver-frame.svg", width: 181, height: 194, cx: 84.505, cy: 104.475, r: 67.507 - 3.215 / 2 },
  bronze: { src: "/assets/competition/Bronze-frame.svg", width: 181, height: 194, cx: 84.505, cy: 104.475, r: 67.507 - 3.215 / 2 },
} as const;

export function PodiumFrame({
  entry,
  alt,
  sizes,
  className,
}: {
  entry: PodiumEntry;
  alt: string;
  sizes: string;
  className?: string;
}) {
  const f = FRAME[entry.step];
  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

  return (
    <div className={cn("relative", className)} style={{ aspectRatio: `${f.width} / ${f.height}` }}>
      <div
        className="absolute overflow-hidden rounded-full"
        style={{ left: pct(f.cx - f.r, f.width), top: pct(f.cy - f.r, f.height), width: pct(f.r * 2, f.width), height: pct(f.r * 2, f.height) }}
      >
        <Image src={entry.player.avatar} unoptimized={isRemoteImage(entry.player.avatar)} alt={alt} fill sizes={sizes} className="object-cover object-top select-none" />
      </div>
      <Image src={f.src} alt="" aria-hidden width={f.width} height={f.height} className="relative h-auto w-full select-none" />
    </div>
  );
}
