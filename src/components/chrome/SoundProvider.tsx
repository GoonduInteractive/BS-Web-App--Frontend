"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useGateEntry } from "@/components/gates/GateEntry";
import { BED, FADE_MS, LAYERS, VOLUME, layerFor } from "@/lib/audio";
import { type GateId } from "@/lib/gates";

const SoundContext = createContext<{ on: boolean; toggle: () => void } | null>(null);

export function useSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) throw new Error("useSound must be used inside SoundProvider");
  return ctx;
}

const refused = (err: unknown) => err instanceof DOMException && err.name === "NotAllowedError";

export function SoundProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { shown } = useGateEntry();
  const [on, setOn] = useState(true);
  const onRef = useRef(true);
  const awaitingGesture = useRef(false);

  const bed = useRef<HTMLAudioElement>(null);
  const bedFade = useRef<number | null>(null);
  const layer = useRef<HTMLAudioElement>(null);
  const layerFade = useRef<number | null>(null);
  const layerLoaded = useRef<GateId | null>(null);
  const layerPlaying = useRef<GateId | null>(null);

  const gate = layerFor(pathname, shown);

  const rampTo = useCallback(
    (el: HTMLAudioElement, timer: { current: number | null }, target: number, done?: () => void) => {
      if (timer.current) window.clearInterval(timer.current);
      const from = el.volume;
      const started = performance.now();
      timer.current = window.setInterval(() => {
        const t = Math.min(1, (performance.now() - started) / FADE_MS);
        el.volume = from + (target - from) * t;
        if (t < 1) return;
        window.clearInterval(timer.current!);
        timer.current = null;
        done?.();
      }, 40);
    },
    [],
  );

  const toggle = useCallback(() => setOn((v) => !v), []);

  const giveUp = useCallback(() => setOn(false), []);
  const dropLayer = useCallback(() => {
    layerLoaded.current = null;
    layerPlaying.current = null;
  }, []);

  const waitForGesture = useCallback(() => {
    if (awaitingGesture.current) return;
    awaitingGesture.current = true;
    const events = ["pointerdown", "keydown", "touchend"] as const;

    const resume = () => {
      events.forEach((e) => window.removeEventListener(e, resume, true));
      awaitingGesture.current = false;
      if (!onRef.current) return;

      const b = bed.current;
      if (b?.paused) {
        b.volume = 0;
        void b.play().then(() => {
          if (onRef.current) rampTo(b, bedFade, VOLUME);
        }, giveUp);
      }
      const l = layer.current;
      const want = layerPlaying.current;
      if (l && want && l.paused) {
        l.volume = 0;
        void l.play().then(() => {
          if (layerPlaying.current === want) rampTo(l, layerFade, VOLUME);
        }, dropLayer);
      }
    };

    events.forEach((e) => window.addEventListener(e, resume, true));
  }, [rampTo, giveUp, dropLayer]);

  useEffect(() => {
    const b = bed.current;
    const l = layer.current;
    if (!b || !l) return;
    b.addEventListener("error", giveUp);
    l.addEventListener("error", dropLayer);
    return () => {
      b.removeEventListener("error", giveUp);
      l.removeEventListener("error", dropLayer);
    };
  }, [giveUp, dropLayer]);

  useEffect(() => {
    onRef.current = on;
    const el = bed.current;
    if (!el) return;

    if (!on) {
      if (!el.getAttribute("src")) return;
      rampTo(el, bedFade, 0, () => el.pause());
      return;
    }

    if (!el.getAttribute("src")) el.src = BED;
    el.volume = 0;
    void el.play().then(() => {
      if (onRef.current) rampTo(el, bedFade, VOLUME);
    }, (err) => (refused(err) ? waitForGesture() : giveUp()));
  }, [on, rampTo, giveUp, waitForGesture]);

  useEffect(() => {
    const el = layer.current;
    if (!el) return;
    const want = on ? gate : null;
    if (want === layerPlaying.current) return;

    const was = layerPlaying.current;
    layerPlaying.current = want;

    const start = () => {
      if (!want) {
        el.pause();
        return;
      }
      if (layerLoaded.current !== want) {
        el.src = LAYERS[want];
        layerLoaded.current = want;
      }
      el.volume = 0;
      void el.play().then(() => {
        if (layerPlaying.current === want) rampTo(el, layerFade, VOLUME);
      }, (err) => (refused(err) ? waitForGesture() : dropLayer()));
    };

    if (was && !el.paused) rampTo(el, layerFade, 0, start);
    else start();
  }, [on, gate, rampTo, dropLayer, waitForGesture]);

  useEffect(
    () => () => {
      if (bedFade.current) window.clearInterval(bedFade.current);
      if (layerFade.current) window.clearInterval(layerFade.current);
    },
    [],
  );

  const value = useMemo(() => ({ on, toggle }), [on, toggle]);

  return (
    <SoundContext.Provider value={value}>
      {children}
      <audio ref={bed} loop preload="none" aria-hidden />
      <audio ref={layer} loop preload="none" aria-hidden />
    </SoundContext.Provider>
  );
}
