"use client";

import { useEffect, useState } from "react";

export function useCaptureShield(): boolean {
  const [away, setAway] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const cover = () => {
      setFlash(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setFlash(false), 1500);
    };
    const emptyClipboard = () => {
      navigator.clipboard?.writeText("").catch(() => {});
    };

    const onBlur = () => setAway(true);
    const onFocus = () => setAway(false);
    const onVisibility = () => setAway(document.visibilityState === "hidden");
    const onKey = (event: KeyboardEvent) => {
      const macCapture = event.metaKey && event.shiftKey && ["3", "4", "5"].includes(event.key);
      if (event.key === "PrintScreen" || macCapture) {
        cover();
        emptyClipboard();
      }
      if ((event.ctrlKey || event.metaKey) && ["s", "p"].includes(event.key.toLowerCase())) {
        event.preventDefault();
        cover();
      }
    };

    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, []);

  return away || flash;
}
