"use client";

import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/components/auth/AuthProvider";
import { getMyNotifications } from "@/lib/api/notifications";

export const MY_NOTIFICATIONS = ["player", "notifications"] as const;

export function useMyNotifications() {
  const { status } = useAuth();
  return useQuery({
    queryKey: MY_NOTIFICATIONS,
    queryFn: getMyNotifications,
    enabled: status === "signed-in",
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
}
