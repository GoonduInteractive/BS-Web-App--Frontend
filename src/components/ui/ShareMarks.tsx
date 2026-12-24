"use client";

import Image from "next/image";

import { toast } from "@/components/ui/Toaster";
import { cn } from "@/lib/utils/cn";
import { openShare, type ShareNetwork } from "@/lib/utils/share";

export type ShareLabels = {
  facebook: string;
  whatsapp: string;
  x: string;
  instagram: string;
  copy: string;
  copied: string;
};

type Mark = { key: string; label: string; src: string; ratio?: number; action: () => void };

export function ShareMarks({
  title,
  labels,
  url,
  className,
  markClassName = "size-10",
}: {
  title: string;
  labels: ShareLabels;
  url?: string;
  className?: string;
  markClassName?: string;
}) {
  const copy = () => {
    void navigator.clipboard
      ?.writeText(url ?? window.location.href)
      .then(() => toast(labels.copied))
      .catch(() => {});
  };
  const share = (network: ShareNetwork) => () => openShare(network, title, url);

  const marks: Mark[] = [
    { key: "facebook", label: labels.facebook, src: "/assets/social/facebook.svg", action: share("facebook") },
    { key: "whatsapp", label: labels.whatsapp, src: "/assets/social/whatsapp.svg", action: share("whatsapp") },
    { key: "x", label: labels.x, src: "/assets/social/twitter.svg", ratio: 0.75, action: share("x") },
    { key: "instagram", label: labels.instagram, src: "/assets/social/instagram.svg", action: copy },
    { key: "link", label: labels.copy, src: "/assets/social/link-icon.svg", action: copy },
  ];

  return (
    <div className={cn("relative flex items-center", className)}>
      {marks.map((mark) => (
        <button
          key={mark.key}
          type="button"
          onClick={mark.action}
          aria-label={mark.label}
          title={mark.label}
          className={cn(
            "focus-visible:outline-signal ease-gate grid shrink-0 cursor-pointer place-items-center transition-[opacity,translate] duration-150 hover:-translate-y-0.5 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 motion-reduce:transition-none",
            markClassName,
          )}
        >
          <Image
            src={mark.src}
            alt=""
            aria-hidden
            width={40}
            height={40}
            className={cn("select-none", mark.ratio ? "size-[75%]" : "size-full")}
          />
        </button>
      ))}
    </div>
  );
}
