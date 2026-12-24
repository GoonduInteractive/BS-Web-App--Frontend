const SOLVED = "h-auto max-w-none";

export const PORTRAIT_FRAMING: Readonly<Record<string, string>> = {
  "/assets/about/leslie.png": `${SOLVED} left-[-32%] top-[-3.4%] w-[165%]`,
  "/assets/about/SOPHIA-2.jpeg": `${SOLVED} left-[-10%] top-[-26%] w-[120%]`,
  "/assets/about/MICHEAL.jpeg": `${SOLVED} left-[-41%] top-0 w-[175%]`,
  "/assets/characters/Ogbuagu.png": `${SOLVED} left-[-3.5%] top-0 w-[107%]`,
};

export const DEFAULT_FRAMING = "inset-0 h-full w-full object-cover object-top";

export function portraitFraming(image: string): string {
  return PORTRAIT_FRAMING[image] ?? DEFAULT_FRAMING;
}

export const TEAM_CARD = "w-full sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]";

