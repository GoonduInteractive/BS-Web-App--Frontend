import Image from "next/image";

import { HbarIcon } from "@/components/ui/CurrencyIcons";
import { HEDERA_ART, type HederaArtKey } from "@/lib/hedera/art";

export function HederaArt({ art, variant }: { art: HederaArtKey; variant: "header" | "hero" | "panel" | "tile" }) {
  const image = HEDERA_ART[art];
  const hero = variant === "hero";

  return (
    <div aria-hidden className={`relative ${variant === "tile" ? "bg-ash aspect-[4/5] w-full overflow-hidden rounded-lg" : "h-full w-full"}`}>
      <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_55%_70%,color-mix(in_oklab,var(--color-ember)_55%,transparent),transparent_75%),radial-gradient(40%_35%_at_55%_30%,color-mix(in_oklab,var(--color-gild)_22%,transparent),transparent_80%)]" />
      <div
        className={`absolute inset-0 ${
          variant === "tile"
            ? ""
            : variant === "panel"
              ? `[mask-composite:intersect] ${
                  image.delivered
                    ? "[mask-image:linear-gradient(to_right,transparent,black_22%),linear-gradient(to_bottom,black_92%,transparent)]"
                    : "[mask-image:linear-gradient(to_right,transparent,black_22%),linear-gradient(to_bottom,black_70%,transparent)]"
                }`
              : image.delivered
                ? "[mask-image:linear-gradient(to_bottom,black_92%,transparent)]"
                : "[mask-image:linear-gradient(to_bottom,black_62%,transparent)]"
        }`}
      >
        <Image
          src={image.src}
          alt=""
          fill
          sizes={
            hero
              ? "(min-width: 1024px) 40vw, 1px"
              : variant === "header"
                ? "(min-width: 1024px) 360px, 1px"
                : variant === "panel"
                  ? "(min-width: 1280px) 520px, 1px"
                  : "240px"
          }
          className={`select-none ${hero ? (image.heroFit ?? "object-contain object-bottom") : `object-cover ${image.position}`}`}
        />
      </div>
      {image.delivered ? null : (
        <div className={`absolute flex items-center gap-2 ${hero ? "bottom-16 left-4" : variant === "panel" ? "right-8 bottom-8" : "bottom-3 left-3"}`}>
          <HbarIcon className={`${hero ? "size-14" : "size-9"} drop-shadow-[0_6px_14px_rgb(0_0_0/0.6)]`} />
          <span className={`bg-ink/85 inline-flex items-center rounded-full ${hero ? "h-9 px-4" : "h-7 px-3"}`}>
            <Image src="/assets/partners/hedera-logo.webp" alt="" width={214} height={60} className={`${hero ? "h-4.5" : "h-3.5"} w-auto select-none`} />
          </span>
        </div>
      )}
    </div>
  );
}
