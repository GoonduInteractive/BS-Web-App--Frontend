import { z } from "zod";

import type { WallFilterList } from "@/lib/community/filter";

import { apiGet } from "./client";

const PATH = "/v1/moderation/rules";
const KEPT = "bs.wallFilter";
const WAIT_MS = 10_000;

const listSchema = z
  .object({
    version: z.string(),
    allowlist: z.array(z.string()),
    url_and_number_patterns: z.array(z.string()),
  })
  .catchall(z.union([z.string(), z.array(z.string())]));

function readKept(): WallFilterList | null {
  try {
    const raw = localStorage.getItem(KEPT);
    return raw ? listSchema.parse(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function keep(list: WallFilterList) {
  try {
    localStorage.setItem(KEPT, JSON.stringify(list));
  } catch {
    // storage unavailable, refetch next time
  }
}

function fetchList(): Promise<WallFilterList> {
  const late = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${PATH}: no list within ${WAIT_MS}ms`)), WAIT_MS));
  return Promise.race([apiGet(PATH, listSchema), late]);
}

export async function getWallFilterList(): Promise<WallFilterList> {
  const kept = readKept();
  const fresh = fetchList().then((list) => {
    if (list.version !== kept?.version) keep(list);
    return list;
  });
  if (!kept) return fresh;
  fresh.catch(() => undefined);
  return kept;
}
