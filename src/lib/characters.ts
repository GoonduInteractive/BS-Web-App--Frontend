const PORTRAIT_FRAMING: Readonly<Record<string, string>> = {
  "/assets/characters/soma-gate-character.png": "w-[119.02%] left-[-10.24%] top-0",
  "/assets/characters/ogbunabali.png": "w-[127.32%] left-[-11.22%] top-[-6.34%]",
};

const isFlat = (image: string) => /\.jpe?g$/i.test(image);
const FLAT_FIGURE = "mask-x-from-70% mask-b-from-70%";

const FLAT_HERO_BOX = "aspect-[768/1376]";

const POSE = "object-cover object-top";
const isPose = (file: string) => /_3D\.[a-z]+$/i.test(file);

const GALLERY_CLASS: Readonly<Record<string, string>> = {
  "/assets/characters/soma-nysc.png": "object-cover object-[55.6%_50%] -translate-y-[8%]",
};

export function portraitFraming(image: string): string | undefined {
  return PORTRAIT_FRAMING[image];
}

export function figureClass(image: string): string | undefined {
  return isFlat(image) ? FLAT_FIGURE : undefined;
}

export function heroBoxClass(image: string): string | undefined {
  return isFlat(image) ? FLAT_HERO_BOX : undefined;
}

export function actionTileClass(image: string): string {
  return isPose(image) ? POSE : "object-cover object-top";
}

export function galleryClass(image: string): string {
  return GALLERY_CLASS[image] ?? (isPose(image) ? POSE : "object-cover");
}

export function characterHref(locale: string, slug: string): string {
  return `/${locale}/characters/${slug}`;
}

export function withName(template: string, name: string): string {
  return template.replace("{name}", name);
}
