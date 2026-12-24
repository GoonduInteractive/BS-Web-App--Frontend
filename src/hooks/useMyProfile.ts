"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/components/auth/AuthProvider";
import { getMyProfile } from "@/lib/api/player";

export const MY_PROFILE = ["player", "profile"] as const;

export function useMyProfile() {
  const { status } = useAuth();
  return useQuery({ queryKey: MY_PROFILE, queryFn: getMyProfile, enabled: status === "signed-in" });
}
