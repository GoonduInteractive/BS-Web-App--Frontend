import type { Achievement } from "@/types/achievement";

const ACHIEVEMENTS: readonly Achievement[] = [
  {
    slug: "arena-conqueror",
    copyKey: "arenaConqueror",
    badge: { src: "/assets/competition/earn-1.png", width: 114, height: 129 },
  },
  {
    slug: "path-of-the-ascendant",
    copyKey: "pathOfTheAscendant",
    badge: { src: "/assets/competition/earn-2.png", width: 114, height: 139 },
  },
  {
    slug: "fall-of-the-mighty",
    copyKey: "fallOfTheMighty",
    badge: { src: "/assets/competition/earn-3.png", width: 114, height: 139 },
  },
  {
    slug: "master-of-chi",
    copyKey: "masterOfChi",
    badge: { src: "/assets/competition/earn-4.png", width: 114, height: 139 },
  },
];

export async function getAchievements(): Promise<readonly Achievement[]> {
  return ACHIEVEMENTS;
}
