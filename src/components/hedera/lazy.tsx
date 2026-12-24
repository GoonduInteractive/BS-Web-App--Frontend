"use client";

import dynamic from "next/dynamic";

export const LazyTournamentHbarPrizes = dynamic(() =>
  import("@/components/hedera/TournamentHbarPrizes").then((m) => m.TournamentHbarPrizes),
);

export const LazyCalabashHbar = dynamic(() => import("@/components/hedera/CalabashHbar").then((m) => m.CalabashHbar));
