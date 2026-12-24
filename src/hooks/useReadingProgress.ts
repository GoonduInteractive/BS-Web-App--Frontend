"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, type RefObject } from "react";

import { MY_PROFILE } from "@/hooks/useMyProfile";
import { MY_SEEDS } from "@/hooks/useSeeds";
import { ApiError } from "@/lib/api/client";
import { reportReading, reportReadingOnLeave } from "@/lib/api/library";

const REPORT_EVERY = 30_000;

export function useReadingProgress({
  chapterId,
  container,
  pageCount,
  paused,
}: {
  chapterId: string | undefined;
  container: RefObject<HTMLElement | null>;
  pageCount: number;
  paused: boolean;
}) {
  const queryClient = useQueryClient();
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const root = container.current;
    if (!chapterId || !root || pageCount === 0) return;

    let furthest = 0;
    let reportedPage = 0;
    let seconds = 0;
    let done = false;
    let sending = false;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) furthest = Math.max(furthest, Number((entry.target as HTMLElement).dataset.page) || 0);
        }
      },
      { rootMargin: "0px 0px -50% 0px" },
    );
    root.querySelectorAll<HTMLElement>("[data-page]").forEach((page) => observer.observe(page));

    const clock = window.setInterval(() => {
      if (!pausedRef.current && document.visibilityState === "visible" && document.hasFocus()) seconds += 1;
    }, 1000);

    const report = (leaving = false) => {
      const page = Math.max(furthest, 1);
      if (done || (sending && !leaving) || (seconds === 0 && page <= reportedPage)) return;
      const progress = { page, seconds };
      seconds = 0;
      if (leaving) {
        reportedPage = page;
        reportReadingOnLeave(chapterId, progress);
        return;
      }
      sending = true;
      reportReading(chapterId, progress)
        .then(({ completed, seedsEarned }) => {
          reportedPage = progress.page;
          if (completed) done = true;
          if (seedsEarned > 0) {
            void queryClient.invalidateQueries({ queryKey: MY_SEEDS });
            void queryClient.invalidateQueries({ queryKey: MY_PROFILE });
          }
        })
        .catch((e: unknown) => {
          if (e instanceof ApiError && e.status >= 400 && e.status < 500) done = true;
          else seconds += progress.seconds;
        })
        .finally(() => {
          sending = false;
        });
    };

    const every = window.setInterval(report, REPORT_EVERY);
    const onHide = () => {
      if (document.visibilityState === "hidden") report(true);
    };
    const onLeave = () => report(true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);

    return () => {
      report();
      observer.disconnect();
      window.clearInterval(clock);
      window.clearInterval(every);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [chapterId, container, pageCount, queryClient]);
}
