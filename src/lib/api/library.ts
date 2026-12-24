import { z } from "zod";

import { authedKeepalive, authedRequest } from "./session";

const library = z.object({
  items: z
    .array(z.object({ chapter: z.object({ product: z.object({ slug: z.string() }).nullish() }).nullish() }))
    .default([]),
});

export async function getLibrary(): Promise<ReadonlySet<string>> {
  const { items } = await authedRequest("GET", "/v1/comics?page=1&limit=100", library);
  return new Set(items.flatMap((item) => (item.chapter?.product ? [item.chapter.product.slug] : [])));
}

export async function getComicPages(slug: string): Promise<readonly string[]> {
  const reply = await authedRequest(
    "GET",
    `/v1/comics/${encodeURIComponent(slug)}`,
    z.object({ comic: z.object({ page_urls: z.array(z.string()).default([]) }) }),
  );
  return reply.comic.page_urls;
}

const progressReply = z.object({ completed: z.boolean().default(false), seeds_earned: z.coerce.number().default(0) });

export async function reportReading(
  chapterId: string,
  progress: { page: number; seconds: number },
): Promise<{ completed: boolean; seedsEarned: number }> {
  const reply = await authedRequest("POST", `/v1/comics/${encodeURIComponent(chapterId)}/progress`, progressReply, progress);
  return { completed: reply.completed, seedsEarned: reply.seeds_earned };
}

// keepalive so the request survives the tab closing
export function reportReadingOnLeave(chapterId: string, progress: { page: number; seconds: number }): void {
  authedKeepalive("POST", `/v1/comics/${encodeURIComponent(chapterId)}/progress`, progress);
}

export async function getShareLink(chapterId: string): Promise<string> {
  const { share_url } = await authedRequest(
    "POST",
    `/v1/comics/${encodeURIComponent(chapterId)}/share`,
    z.object({ share_url: z.string().min(1) }),
  );
  return share_url;
}
