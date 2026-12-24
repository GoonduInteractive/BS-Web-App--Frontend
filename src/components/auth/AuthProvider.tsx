"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { getSession, signOut as endSession } from "@/lib/api/auth";
import type { AuthUser } from "@/types/auth";

type AuthState = {
  status: "loading" | "signed-in" | "signed-out";
  user: AuthUser | null;
  setUser: (user: AuthUser) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queries = useQueryClient();
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let live = true;
    getSession()
      .catch(() => null)
      .then((session) => {
        if (!live) return;
        setUserState(session);
        setLoaded(true);
      });
    return () => {
      live = false;
    };
  }, []);

  const setUser = useCallback((next: AuthUser) => setUserState(next), []);
  const signOut = useCallback(async () => {
    await endSession();
    setUserState(null);
    queries.clear();
  }, [queries]);

  const value = useMemo<AuthState>(
    () => ({ status: !loaded ? "loading" : user ? "signed-in" : "signed-out", user, setUser, signOut }),
    [loaded, user, setUser, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
