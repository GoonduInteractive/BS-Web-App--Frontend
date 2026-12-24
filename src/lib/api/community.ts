import { z } from "zod";

import { WALL_EXTENT, WALL_LAYOUT, WALL_MARGIN } from "@/lib/api/community-layout";
import { CARD_WIDTH, noteHeight } from "@/lib/community/place";
import type { CommunityNote, NoteTint, WallBounds } from "@/types/community";

import { apiGet, publicHandle } from "./client";

export const WALL: WallBounds = {
  width: WALL_EXTENT.width,
  height: WALL_EXTENT.height,
  origin: { x: 1120 + WALL_MARGIN, y: WALL_MARGIN },
  narrowScale: 0.62,
  narrowOrigin: { x: Math.round((1120 + WALL_MARGIN) * 0.62), y: Math.round(WALL_MARGIN * 0.62) },
};

const OFF_THE_WALL = new Set(["rejected", "flagged"]);
const apiNote = z.object({
  id: z.string(),
  content: z.string(),
  color: z.string().nullish(),
  moderation_status: z.string().nullish(),
  created_at: z.string(),
  author: z
    .object({
      username: z.string().nullish(),
      game_player_id: z.string().nullish(),
      first_name: z.string().nullish(),
      last_name: z.string().nullish(),
    })
    .nullish(),
  likes: z.coerce.number().nullish(),
  likes_count: z.coerce.number().nullish(),
});

const TINTS: readonly NoteTint[] = ["cream", "mint", "sky", "rose"];

const SLOTS = (() => {
  const cx = WALL.origin.x + 720;
  const cy = WALL.origin.y + 436;
  return WALL_LAYOUT.map(([tint, x, y, long]) => ({ tint, x, y, height: long ? 384 : 232 }))
    .map((slot) => ({ ...slot, d: Math.hypot(slot.x + CARD_WIDTH / 2 - cx, slot.y + slot.height / 2 - cy) }))
    .sort((a, b) => a.d - b.d);
})();

export const WALL_SLOTS: readonly { x: number; y: number; height: number }[] = SLOTS;

export async function getWallNotes(): Promise<readonly CommunityNote[]> {
  const notes = (await apiGet("/v1/notes", z.array(apiNote)))
    .filter((n) => !OFF_THE_WALL.has(n.moderation_status ?? ""))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const free = [...SLOTS];
  return notes.flatMap((n) => {
    const at = free.findIndex((slot) => slot.height >= noteHeight(n.content));
    if (at < 0) return [];
    const [slot] = free.splice(at, 1);
    const name = [n.author?.first_name, n.author?.last_name].filter(Boolean).join(" ");
    return [
      {
        id: n.id,
        author: name || publicHandle(n.author?.username, n.author?.game_player_id) || "—",
        body: n.content,
        likes: n.likes_count ?? n.likes ?? 0,
        postedAt: n.created_at,
        tint: TINTS.find((t) => t === n.color) ?? slot.tint,
        x: slot.x,
        y: slot.y,
      },
    ];
  });
}

export function relativeTime(
  iso: string,
  patterns: { minutes: string; hours: string; days: string },
  now: number = Date.now(),
): string {
  const at = new Date(iso).getTime();
  if (Number.isNaN(at)) return "";
  const diff = Math.max(0, now - at);
  const minutes = Math.max(1, Math.round(diff / 60_000));
  if (minutes < 60) return patterns.minutes.replace("{n}", String(minutes));
  const hours = Math.round(minutes / 60);
  if (hours < 24) return patterns.hours.replace("{n}", String(hours));
  return patterns.days.replace("{n}", String(Math.round(hours / 24)));
}
