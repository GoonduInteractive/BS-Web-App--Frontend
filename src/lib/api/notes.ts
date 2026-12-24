import { z } from "zod";

import { authedRequest } from "./session";

export const NOTE_MIN = 3;
export const NOTE_MAX = 140;

export async function postNote(content: string): Promise<{ id: string; postedAt: string }> {
  const note = await authedRequest("POST", "/v1/notes", z.object({ id: z.string(), created_at: z.string().nullish() }), {
    content,
  });
  return { id: note.id, postedAt: note.created_at ?? new Date().toISOString() };
}

export async function reportBlockedNote(content: string, categories: readonly string[]): Promise<void> {
  await authedRequest("POST", "/v1/notes/moderation-reports", z.unknown(), {
    content,
    categories: [...new Set(categories)].slice(0, 20),
  });
}

export async function toggleNoteLike(id: string): Promise<void> {
  await authedRequest("POST", `/v1/notes/${encodeURIComponent(id)}/toggle-like`, z.unknown());
}
