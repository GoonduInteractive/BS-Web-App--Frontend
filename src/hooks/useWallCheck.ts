"use client";

import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { getWallFilterList } from "@/lib/api/wall-filter";
import type { FilterResult } from "@/lib/community/filter";

type Check = (note: string) => FilterResult;

async function loadCheck(): Promise<Check> {
  const [engine, list] = await Promise.all([import("@/lib/community/filter"), getWallFilterList()]);
  const compiled = engine.compileWallFilter(list);
  return (note) => engine.checkNote(compiled, note);
}

const WALL_CHECK = queryOptions({
  queryKey: ["community", "wall-filter"],
  queryFn: loadCheck,
  staleTime: Infinity,
  gcTime: Infinity,
  retry: false,
});

export function useWallCheck() {
  const client = useQueryClient();
  return useMemo(
    () => ({
      prepare: () => void client.prefetchQuery(WALL_CHECK),
      check: async (note: string): Promise<FilterResult | null> => {
        try {
          return (await client.fetchQuery(WALL_CHECK))(note);
        } catch {
          return null;
        }
      },
    }),
    [client],
  );
}
