"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { toast } from "@/components/ui/Toaster";
import { PlayGlyph } from "@/components/ui/PlayGlyph";
import { MY_PROFILE } from "@/hooks/useMyProfile";
import { ApiError } from "@/lib/api/client";
import { getPlayConnectUrl, linkPlayAccount, syncGameAccount, unlinkPlayAccount } from "@/lib/api/player";
import { DOWNLOAD_GAME_URL } from "@/lib/links";
import type { Messages } from "@/lib/utils/messages";
import type { Profile } from "@/types/profile";

export function PlayGamesPanel({
  playGamesId,
  gameAccount,
  email,
  messages,
}: Pick<Profile, "playGamesId" | "gameAccount" | "email"> & { messages: Messages }) {
  const t = messages.profile.play;
  const queries = useQueryClient();
  const [problem, setProblem] = useState<string | null>(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).has("error") ? t.cancelled : null,
  );
  const [sawNone, setSawNone] = useState(false);
  const [justNone, setJustNone] = useState(false);
  const handled = useRef(false);

  const failure = (e: unknown) => (e instanceof ApiError && e.status === 0 ? messages.auth.errors.network : t.failed);
  const refresh = () => queries.invalidateQueries({ queryKey: MY_PROFILE });

  const check = useMutation({
    mutationFn: syncGameAccount,
    onSuccess: (r) => {
      if (r.status === "linked") {
        setSawNone(false);
        toast(r.username ? t.linkedAs.replace("{name}", r.username) : t.linked);
        void refresh();
      } else if (r.status === "notFound") {
        setSawNone(true);
        setJustNone(true);
      } else setProblem(t.unavailable);
    },
    onError: (e) => setProblem(failure(e)),
  });
  const connect = useMutation({
    mutationFn: getPlayConnectUrl,
    onSuccess: (url) => window.location.assign(url),
    onError: (e) => setProblem(failure(e)),
  });
  const link = useMutation({
    mutationFn: linkPlayAccount,
    onSuccess: () => {
      toast(t.linked);
      void refresh();
    },
    onError: (e) => setProblem(failure(e)),
  });
  const unlink = useMutation({
    mutationFn: unlinkPlayAccount,
    onSuccess: () => {
      toast(t.unlinked);
      void refresh();
    },
    onError: (e) => setProblem(failure(e)),
  });

  const linkWith = link.mutate;
  useEffect(() => {
    if (handled.current) return;
    const query = new URLSearchParams(window.location.search);
    const code = query.get("code");
    if (!code && !query.has("error")) return;
    handled.current = true;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    if (code) linkWith(code);
  }, [linkWith]);

  const busy = check.isPending || connect.isPending || link.isPending || unlink.isPending;
  const linked = !!playGamesId || gameAccount.status === "linked";
  const notFound = !linked && (sawNone || gameAccount.status === "notFound");
  const start = () => {
    setProblem(null);
    setJustNone(false);
  };

  return (
    <section className="bg-ash mt-5.5 flex flex-col gap-5 rounded-lg px-6.5 py-5.5 md:flex-row md:items-center md:justify-between md:gap-8">
      <div className="min-w-0">
        <h2 className="text-menu-fg font-body text-body leading-snug tracking-[0.01em]">{t.title}</h2>
        {linked ? (
          <p className="text-menu-fg font-body text-body-sm mt-4 flex items-center gap-2.5 leading-none">
            <span className="bg-gild size-1.5 shrink-0 rounded-full" aria-hidden />
            <span className="break-all">{t.connected.replace("{id}", gameAccount.username || playGamesId || "")}</span>
          </p>
        ) : notFound ? (
          <p className="text-menu-fg/85 font-body text-body-sm mt-3.5 max-w-136 leading-snug break-words">
            {t.notFound.replaceAll("{email}", email)}
          </p>
        ) : (
          <p className="text-menu-fg/85 font-body text-body-sm mt-3.5 max-w-136 leading-snug break-words">
            {t.body} {t.emailHint.replace("{email}", email)}
          </p>
        )}
        {justNone && !linked ? (
          <p role="status" className="text-menu-fg font-body text-body-sm mt-3 leading-snug break-words">
            {t.stillNotFound.replace("{email}", email)}
          </p>
        ) : null}
        {problem ? (
          <p role="alert" className="text-flare font-body text-body-sm mt-3 leading-snug">
            {problem}
          </p>
        ) : null}
        {!linked ? (
          <button
            type="button"
            onClick={() => {
              start();
              connect.mutate();
            }}
            disabled={busy}
            aria-busy={connect.isPending || undefined}
            className="text-menu-fg/85 font-body text-body-sm focus-visible:outline-signal hover:text-menu-fg mt-3.5 inline-flex cursor-pointer items-center gap-2 text-left leading-snug underline underline-offset-4 transition-colors duration-150 ease-gate focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-wait disabled:opacity-60"
          >
            <PlayGlyph />
            {t.playInstead}
          </button>
        ) : null}
      </div>

      {linked ? (
        <button
          type="button"
          onClick={() => {
            start();
            unlink.mutate();
          }}
          disabled={busy}
          aria-busy={unlink.isPending || undefined}
          className="text-flare font-body text-body-sm focus-visible:outline-signal shrink-0 cursor-pointer self-start leading-none transition-opacity duration-150 ease-gate hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-wait disabled:opacity-60 md:self-center"
        >
          {t.disconnect}
        </button>
      ) : (
        <div className="flex w-full shrink-0 flex-col gap-3 md:w-auto">
          {notFound ? (
            <a
              href={DOWNLOAD_GAME_URL}
              target="_blank"
              rel="noreferrer"
              className="bg-signal hover:bg-ember text-menu-fg font-body focus-visible:outline-signal inline-flex min-h-11 items-center justify-center rounded-md px-4 py-2.5 text-center text-[0.9375rem] leading-tight md:whitespace-nowrap transition-colors duration-150 ease-gate focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              {t.download}
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => {
              start();
              check.mutate();
            }}
            disabled={busy}
            aria-busy={check.isPending || undefined}
            className="border-menu-fg/90 text-menu-fg font-body focus-visible:outline-signal hover:bg-menu-fg/10 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-4 py-2.5 text-center text-[0.9375rem] leading-tight md:whitespace-nowrap transition-colors duration-150 ease-gate focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-wait disabled:opacity-60"
          >
            {check.isPending ? t.checking : t.check}
          </button>
        </div>
      )}
    </section>
  );
}
