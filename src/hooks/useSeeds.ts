"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/components/auth/AuthProvider";
import { getMyRewardCodes, getMySeeds, getRewardTiers } from "@/lib/api/seeds";

export const MY_SEEDS = ["player", "seeds"] as const;

export function useMySeeds() {
  const { status } = useAuth();
  return useQuery({ queryKey: MY_SEEDS, queryFn: getMySeeds, enabled: status === "signed-in" });
}

export function useRewardTiers() {
  const { status } = useAuth();
  return useQuery({
    queryKey: ["rewards", "tiers"],
    queryFn: getRewardTiers,
    enabled: status === "signed-in",
    staleTime: Infinity,
  });
}

export const MY_CODES = ["player", "reward-codes"] as const;

export function useMyRewardCodes() {
  const { status } = useAuth();
  return useQuery({ queryKey: MY_CODES, queryFn: getMyRewardCodes, enabled: status === "signed-in" });
}
