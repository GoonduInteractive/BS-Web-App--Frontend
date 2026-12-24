import { ExternalLink, Globe, Loader2, type LucideIcon } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

// plain clsx: tailwind-merge doesn't know our text-body sizes and drops the color next to them
import { clsx as cn } from "clsx";

import { HederaArt } from "@/components/hedera/HederaArt";
import { CTA, PANEL, QUIET, TEXT_LINK, TILE } from "@/components/hedera/styles";
import { BracketButton } from "@/components/ui/BracketButton";
import { estimateHbar, hashscanUrl } from "@/lib/api/hedera";
import type { HederaArtKey } from "@/lib/hedera/art";
import type { BundleCardArt } from "@/lib/hedera/bundles";
import { formatFiat, formatHbar } from "@/lib/hedera/format";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import { isRemoteImage } from "@/lib/utils/remote-image";
import type { AssetRarity, HederaAsset } from "@/types/hedera";

export function Busy({ children, tone = "dark", className }: { children: ReactNode; tone?: "dark" | "light"; className?: string }) {
  return (
    <p role="status" className={cn(tone === "dark" ? "text-menu-fg" : "text-ink", "font-body text-body flex items-center gap-3", className)}>
      <Loader2 aria-hidden className="size-5 shrink-0 animate-spin motion-reduce:animate-none" strokeWidth={1.75} />
      {children}
    </p>
  );
}

export function Stopped({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="alert" className={cn("text-signal font-body text-body-sm leading-snug", className)}>
      {children}
    </p>
  );
}

export function PublicNote({ messages, className }: { messages: Messages; className?: string }) {
  return (
    <p className={cn(QUIET, "flex gap-2.5", className)}>
      <Globe aria-hidden className="mt-px size-4 shrink-0" strokeWidth={1.75} />
      {messages.hedera.publicNote}
    </p>
  );
}

export function HashscanLink({
  kind,
  value,
  label,
  tone = "dark",
  className,
}: {
  kind: "transaction" | "account" | "token";
  value: string;
  label: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <a
      href={hashscanUrl(kind, value)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(tone === "dark" ? TEXT_LINK : TEXT_LINK.replace("text-menu-fg", "text-ink"), "inline-flex items-center gap-1.5", className)}
    >
      {label}
      <ExternalLink aria-hidden className="size-3.5" strokeWidth={1.75} />
    </a>
  );
}

export function ArtPanel({ art, children }: { art: HederaArtKey; children: ReactNode }) {
  return (
    <section
      data-panel-art
      className={cn(PANEL, "xl:grid xl:min-h-[28rem] xl:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] xl:gap-12 xl:overflow-hidden")}
    >
      <div className="min-w-0">{children}</div>
      <div className="relative hidden xl:-my-10 xl:-mr-10 xl:block">
        <HederaArt art={art} variant="panel" />
      </div>
    </section>
  );
}

export function Notice({
  icon: Icon,
  title,
  body,
  cta,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  body: ReactNode;
  cta?: { href: string; label: string };
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(TILE, "flex flex-col gap-5 px-6 py-7 md:flex-row md:items-start md:gap-7 md:px-8", className)}>
      <span className="bg-gild grid size-11 shrink-0 place-items-center rounded-sm">
        <Icon aria-hidden className="text-ink size-5.5" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-menu-fg text-[1.75rem] leading-none font-semibold tracking-[-0.03em] uppercase">{title}</h2>
        <div className="text-menu-fg/85 font-body text-body mt-2.5 max-w-[36rem]">{body}</div>
        {cta || action ? (
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            {cta ? (
              <BracketButton href={cta.href} className={CTA}>
                {cta.label}
              </BracketButton>
            ) : null}
            {action}
          </div>
        ) : null}
      </div>
    </div>
  );
}

const RARITY_FIELD: Record<AssetRarity, string> = {
  common: "bg-ash",
  rare: "bg-slate",
  epic: "bg-clot",
  legendary: "bg-gold-mid",
  mythic: "bg-crimson",
};

export function AssetArt({
  asset,
  sizes,
  priority = false,
  className,
}: {
  asset: Pick<HederaAsset, "image" | "imageAlt" | "rarity">;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative aspect-[4/5] w-full overflow-hidden rounded-lg", RARITY_FIELD[asset.rarity], className)}>
      {asset.image ? (
        <Image
          src={asset.image}
          alt={asset.imageAlt}
          fill
          unoptimized={isRemoteImage(asset.image)}
          priority={priority}
          sizes={sizes}
          className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      ) : null}
    </div>
  );
}

const STACK_CARD = "absolute inset-x-[8%] top-[4%] bottom-[4%] overflow-hidden rounded-lg ring-1";

const BEHIND = [
  "rotate-[5deg] translate-x-[4%] -translate-y-[1%] motion-safe:group-hover:rotate-[8deg] motion-safe:group-hover:translate-x-[7%]",
  "-rotate-[5deg] -translate-x-[4%] -translate-y-[1%] motion-safe:group-hover:-rotate-[8deg] motion-safe:group-hover:-translate-x-[7%]",
];

export function BundleArt({
  cards,
  alt,
  sizes,
  priority = false,
  className,
  children,
}: {
  cards: readonly BundleCardArt[];
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const [top, ...rest] = cards;
  const behind = rest.slice(0, 2).reverse();
  const ground = (card: BundleCardArt | undefined) => (card?.rarity ? RARITY_FIELD[card.rarity] : "bg-ash");
  const picture = (card: BundleCardArt, imageClass: string, first = false) => (
    <Image
      src={card.image}
      alt=""
      fill
      unoptimized={isRemoteImage(card.image)}
      priority={first && priority}
      sizes={sizes}
      className={cn("object-cover object-top", imageClass)}
    />
  );

  return (
    <div role="img" aria-label={alt} className={cn("group relative aspect-[4/5] w-full", className)}>
      {behind.map((card, i) => (
        <div
          key={card.image + i}
          className={cn(
            STACK_CARD,
            ground(card),
            "ring-menu-fg/25 transition-[rotate,translate] duration-500 ease-out motion-reduce:transition-none",
            BEHIND[behind.length === 1 ? 1 : i],
          )}
        >
          {picture(card, "")}
          <span aria-hidden className="bg-ink/30 motion-safe:group-hover:bg-ink/10 absolute inset-0 transition-colors duration-500" />
        </div>
      ))}
      <div className={cn(STACK_CARD, ground(top), "ring-menu-fg/10 shadow-ink/70 shadow-2xl")}>
        {top
          ? picture(
              top,
              "transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100",
              true,
            )
          : null}
        {children}
      </div>
    </div>
  );
}

export function AssetKind({ asset, messages, className }: { asset: HederaAsset; messages: Messages; className?: string }) {
  return (
    <p className={cn("text-menu-fg/70 font-body text-body-sm leading-none", className)}>
      {messages.hedera.rarity[asset.rarity]} · {asset.familyName}
    </p>
  );
}

export function AssetPrice({
  asset,
  messages,
  locale,
  size = "md",
}: {
  asset: Pick<HederaAsset, "price" | "hbarEstimate">;
  messages: Messages;
  locale: Locale;
  size?: "md" | "lg";
}) {
  const t = messages.hedera;
  const big = size === "lg" ? "text-[2.75rem] tracking-[-0.04em]" : "text-[1.625rem] tracking-[-0.03em]";
  if (!asset.price) {
    return (
      <div>
        <p className={cn("font-display text-menu-fg leading-none font-semibold", big)}>{t.store.free}</p>
        <p className={cn(QUIET, "mt-1.5")}>{t.store.freeNote}</p>
      </div>
    );
  }
  const hbar = estimateHbar(asset);
  if (hbar === null) {
    return <p className={cn("font-display text-menu-fg leading-none font-semibold", big)}>{formatFiat(asset.price, locale, messages)}</p>;
  }
  return (
    <div>
      <p className={cn("font-display text-menu-fg leading-none font-semibold", big)}>{formatHbar(hbar, messages)}</p>
      <p className={cn(QUIET, "mt-1.5")}>{t.approx.replace("{amount}", formatFiat(asset.price, locale, messages))}</p>
    </div>
  );
}
