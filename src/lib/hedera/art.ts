export type HederaArtKey = "explainer" | "hub" | "store" | "exclusives" | "activity" | "connect" | "checkout" | "order" | "prize" | "orderItem";

export type HederaArtImage = { src: string; position: string; delivered?: boolean; heroFit?: string };

export const HEDERA_ART: Record<HederaArtKey, HederaArtImage> = {
  explainer: {
    src: "/assets/hedera/hedera-hero.png",
    position: "object-[50%_0%]",
    delivered: true,
    heroFit: "object-cover object-bottom",
  },
  hub: { src: "/assets/characters/Nze-Ugwuoke.png", position: "object-[50%_8%]" },
  store: { src: "/assets/characters/The-Beast.png", position: "object-[50%_6%]" },
  exclusives: { src: "/assets/characters/kaira-full-3d.png", position: "object-[50%_4%]" },
  activity: { src: "/assets/characters/Ogbuagu.png", position: "object-[50%_8%]" },
  connect: { src: "/assets/characters/Lieutenant.png", position: "object-[50%_6%]" },
  checkout: { src: "/assets/characters/ogbunabali.png", position: "object-[50%_10%]" },
  order: { src: "/assets/characters/Nze-Ugwuoke.png", position: "object-[50%_8%]" },
  prize: { src: "/assets/characters/The-Beast.png", position: "object-[50%_6%]" },
  orderItem: { src: "/assets/characters/kaira-crop.png", position: "object-[50%_0%]" },
};
