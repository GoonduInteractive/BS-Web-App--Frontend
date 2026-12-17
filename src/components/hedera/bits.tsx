import { ExternalLink, Globe, Loader2, type LucideIcon } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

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

/*
 * `clsx`, NOT `cn`, IN THIS SECTION: `cn` is tailwind-merge with no knowledge
 * of the site's own size tokens, so it reads `text-body` and `text-body-sm` as
 * colours and drops whichever colour class sits beside them (the Chip bug of
 * 2026-09-26). Nothing here relies on merging, so plain joining is safe.
 */

/** Something under way: a wallet step, a mint, a payment being confirmed. `light` on the paper sheets. */
export function Busy({ children, tone = "dark", className }: { children: ReactNode; tone?: "dark" | "light"; className?: string }) {
  return (
    <p role="status" className={cn(tone === "dark" ? "text-menu-fg" : "text-ink", "font-body text-body flex items-center gap-3", className)}>
      <Loader2 aria-hidden className="size-5 shrink-0 animate-spin motion-reduce:animate-none" strokeWidth={1.75} />
      {children}
    </p>
  );
}

/** A step that stopped: the player said no, or something didn't answer. */
export function Stopped({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="alert" className={cn("text-signal font-body text-body-sm leading-snug", className)}>
      {children}
    </p>
  );
}

/** The doc's rule for every wallet screen: say what is public on the chain. */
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
  /** `light` on the paper sheets. */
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

/**
 * A PANEL whose content stops at reading width (a form, a receipt, a wallet
 * step), which left the card's right half empty on a wide screen (the human,
 * 2026-12-01). From `xl` the screen's picture fills that side, out to the
 * card's edges; below `xl` there is no room beside the content, so it is the
 * plain panel.
 *
 * `data-panel-art` tells `HederaFrame` the picture has come down here, so the
 * one beside the title steps aside: one picture per screen.
 */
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

/** A state that interrupts a screen: no wallet, the service down, an order not found. */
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
  /** A second action that isn't a link: TRY AGAIN. */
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

/**
 * The ground behind an exclusive's art, by rarity, from tokens the site
 * already has. No frame says which colour a rarity is. FLAGGED.
 */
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
      {/* No picture (an owned exclusive whose record has none): the rarity's ground alone. */}
      {asset.image ? (
        <Image
          src={asset.image}
          alt={asset.imageAlt}
          fill
          // An admin's upload is a link to the backend's storage, which next.config doesn't list.
          unoptimized={isRemoteImage(asset.image)}
          priority={priority}
          sizes={sizes}
          className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      ) : null}
    </div>
  );
}

/** Every card in a bundle's stack has the same box: inset in the art's 4:5, so the cards behind can turn out without leaving it. */
const STACK_CARD = "absolute inset-x-[8%] top-[4%] bottom-[4%] overflow-hidden rounded-lg ring-1";

/**
 * The cards behind the top one, the farthest first: turned out to either side
 * and fanned a little wider on hover. The angles keep a fanned card inside the
 * shelf's gutter. Under reduced motion they don't fan.
 */
const BEHIND = [
  "rotate-[5deg] translate-x-[4%] -translate-y-[1%] motion-safe:group-hover:rotate-[8deg] motion-safe:group-hover:translate-x-[7%]",
  "-rotate-[5deg] -translate-x-[4%] -translate-y-[1%] motion-safe:group-hover:-rotate-[8deg] motion-safe:group-hover:-translate-x-[7%]",
];

/**
 * A bundle's art: a small stack of cards (the team, 2026-12-08). The top card
 * is the bundle's cover, or its first item; up to two more items lie behind
 * it. The bundle's page shows every item. `children` sit on the top card (a
 * badge). No frame draws a bundle.
 */
export function BundleArt({
  cards,
  alt,
  sizes,
  priority = false,
  className,
  children,
}: {
  /** Top card first. */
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
            // A lighter rim than the top card's: the art is on black, so the edge is what shows the card is there.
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

/** "Epic · Skins": the family in the admin's own words. */
export function AssetKind({ asset, messages, className }: { asset: HederaAsset; messages: Messages; className?: string }) {
  return (
    <p className={cn("text-menu-fg/70 font-body text-body-sm leading-none", className)}>
      {messages.hedera.rarity[asset.rarity]} · {asset.familyName}
    </p>
  );
}

/**
 * A price on the shelf: the HBAR estimate first, the naira it's set in after.
 * The payment page has the exact HBAR. A free exclusive says FREE.
 */
export function AssetPrice({
  asset,
  messages,
  locale,
  size = "md",
}: {
  /** An exclusive, or a bundle. */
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
  // No estimate from the backend: the price it's set in is the figure, and the payment page has the HBAR.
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
