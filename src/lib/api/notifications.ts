import { z } from "zod";

import { HEDERA_MODE } from "@/lib/hedera/mode";

const HEDERA_MOCK_NOTICES = HEDERA_MODE === "mock";
import type { PlayerNotification } from "@/types/seeds";

import { authedRequest } from "./session";

const LATEST = 20;

const apiNotification = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string().default(""),
  read: z.boolean().default(false),
  read_at: z.string().nullish(),
  sent_at: z.string(),
  cta_url: z.string().nullish(),
});

export async function getMyNotifications(): Promise<{ items: readonly PlayerNotification[]; unread: number }> {
  const [reply, hedera] = await Promise.all([
    authedRequest(
      "GET",
      `/v1/notifications?page=1&limit=${LATEST}`,
      z.object({ items: z.array(apiNotification).default([]), unread_count: z.coerce.number().default(0) }),
    ),
    hederaNotices(),
  ]);
  const items: PlayerNotification[] = reply.items.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    read: n.read || !!n.read_at,
    sentAt: n.sent_at,
    ...(n.cta_url && { href: n.cta_url }),
  }));
  return {
    items: hedera.length ? [...items, ...hedera].sort((a, b) => b.sentAt.localeCompare(a.sentAt)).slice(0, LATEST) : items,
    unread: reply.unread_count + hedera.filter((n) => !n.read).length,
  };
}

export async function markNotificationRead(id: string): Promise<void> {
  if (HEDERA_MOCK_NOTICES && id.startsWith(HEDERA_PREFIX)) return (await import("./hedera")).readHederaNotices([id]);
  await authedRequest("PATCH", `/v1/notifications/${encodeURIComponent(id)}/read`, z.unknown());
}

export async function markAllNotificationsRead(): Promise<void> {
  if (HEDERA_MOCK_NOTICES) {
    const hedera = await import("./hedera");
    await hedera.readHederaNotices((await hedera.getHederaNotices()).map((n) => n.id));
  }
  await authedRequest("PATCH", "/v1/notifications/read-all", z.unknown());
}

const HEDERA_PREFIX = "hedera-";

async function hederaNotices(): Promise<PlayerNotification[]> {
  if (!HEDERA_MOCK_NOTICES) return [];
  try {
    return await (await import("./hedera")).getHederaNotices();
  } catch {
    return [];
  }
}
