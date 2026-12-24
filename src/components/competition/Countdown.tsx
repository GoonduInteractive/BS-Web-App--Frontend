"use client";

import { useSyncExternalStore } from "react";

export function Countdown({ to, pattern }: { to: string; pattern: string }) {
  const now = useSyncExternalStore(subscribe, getSeconds, getServerSeconds);

  if (now === null) return <>{pattern.replace("{time}", "--:--:--")}</>;

  const total = Math.max(0, Math.floor(new Date(to).getTime() / 1000) - now);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  return <>{pattern.replace("{time}", `${pad(h)}:${pad(m)}:${pad(s)}`)}</>;
}

function getSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function getServerSeconds(): null {
  return null;
}

function subscribe(onChange: () => void): () => void {
  const id = window.setInterval(onChange, 1000);
  return () => window.clearInterval(id);
}
