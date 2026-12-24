"use client";

import { useEffect, useRef } from "react";

import { useReducedMotion } from "./useReducedMotion";

const DEPTH = { front: 0.03, back: 0.01 } as const;

const DAMPING = 0.08;

const REST_EPSILON = 0.01;

export function usePointerDrift<F extends HTMLElement, B extends HTMLElement>() {
  const frontRef = useRef<F>(null);
  const backRef = useRef<B>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;

    // no drift on touch, the layers would stay wherever the last tap was
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const front = frontRef.current;
    const back = backRef.current;
    if (!front && !back) return;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };

    let raf = 0;
    let running = false;

    const write = () => {
      const spanX = window.innerWidth / 2;
      const spanY = window.innerHeight / 2;

      const fx = -current.x * spanX * DEPTH.front;
      const fy = -current.y * spanY * DEPTH.front;
      const bx = -current.x * spanX * DEPTH.back;
      const by = -current.y * spanY * DEPTH.back;

      if (front) front.style.transform = `translate3d(${fx}px, ${fy}px, 0)`;
      if (back) back.style.transform = `translate3d(${bx}px, ${by}px, 0)`;
    };

    const tick = () => {
      current.x += (target.x - current.x) * DAMPING;
      current.y += (target.y - current.y) * DAMPING;
      write();

      const settled =
        Math.abs(target.x - current.x) < REST_EPSILON &&
        Math.abs(target.y - current.y) < REST_EPSILON;

      if (settled) {
        current.x = target.x;
        current.y = target.y;
        write();
        running = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = (event.clientY / window.innerHeight) * 2 - 1;
      start();
    };

    const onPointerLeave = () => {
      target.x = 0;
      target.y = 0;
      start();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      cancelAnimationFrame(raf);
      if (front) front.style.transform = "";
      if (back) back.style.transform = "";
    };
  }, [reduced]);

  return { frontRef, backRef };
}
