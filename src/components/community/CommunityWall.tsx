"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { useRouter } from "next/navigation";

import { useAuth } from "@/components/auth/AuthProvider";
import { NoteCard } from "@/components/community/NoteCard";
import { useGsapScene } from "@/hooks/useGsapScene";
import { getLenis } from "@/lib/animation/lenis";
import { WALL, WALL_SLOTS } from "@/lib/api/community";
import { toggleNoteLike } from "@/lib/api/notes";
import { COMMUNITY_SCENES } from "@/lib/animation/community-scenes";
import { authHref } from "@/lib/utils/auth-links";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { CommunityNote } from "@/types/community";

export type WallView = { x: number; y: number; w: number; h: number };

function scrollPageBy(delta: number) {
  const top = window.scrollY + delta;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(top, { immediate: true });
  else window.scrollTo({ top });
}

// Memoised: the board re-renders on every tab switch, and re-rendering 161 cards took ~850ms.
export const CommunityWall = memo(function CommunityWall({
  notes,
  fresh,
  viewRef,
  messages,
  locale,
  className,
}: {
  notes: readonly CommunityNote[];
  locale: Locale;
  fresh?: string | null;
  viewRef?: MutableRefObject<WallView>;
  messages: Messages;
  className?: string;
}) {
  const t = messages.community.wall;
  const empty = notes.length === 0;
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [liked, setLiked] = useState<Set<string>>(() => new Set());
  useGsapScene(viewport, COMMUNITY_SCENES.wallDeal);

  const pos = useRef({ x: -WALL.origin.x, y: -WALL.origin.y });
  const scale = useRef(1);
  const placed = useRef(false);
  const drag = useRef<{ id: number; x: number; y: number; travel: number; vx: number; vy: number; t: number; touch: boolean; dragging: boolean } | null>(null);
  const coast = useRef(0);
  const swallowClick = useRef(false);

  const clamp = useCallback(() => {
    const el = viewport.current;
    if (!el) return;
    const s = scale.current;
    const minX = Math.min(0, el.clientWidth - WALL.width * s);
    const minY = Math.min(0, el.clientHeight - WALL.height * s);
    pos.current.x = Math.max(minX, Math.min(0, pos.current.x));
    pos.current.y = Math.max(minY, Math.min(0, pos.current.y));
  }, []);

  const paint = useCallback(() => {
    clamp();
    if (canvas.current) {
      canvas.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0) scale(${scale.current})`;
    }
    const el = viewport.current;
    if (el && viewRef) {
      const s = scale.current;
      viewRef.current = { x: -pos.current.x / s, y: -pos.current.y / s, w: el.clientWidth / s, h: el.clientHeight / s };
    }
  }, [clamp, viewRef]);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const place = () => {
      if (el.clientWidth === 0) return;
      const narrow = el.clientWidth < 768;
      scale.current = narrow ? WALL.narrowScale : 1;
      if (!placed.current) {
        const origin = narrow ? WALL.narrowOrigin : WALL.origin;
        pos.current = { x: -origin.x, y: -origin.y };
        placed.current = true;
      }
      paint();
      if (canvas.current) canvas.current.dataset.ready = "";
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(coast.current);
    };
  }, [paint]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (empty || event.button !== 0) return;
    window.cancelAnimationFrame(coast.current);
    swallowClick.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, travel: 0, vx: 0, vy: 0, t: performance.now(), touch: event.pointerType === "touch", dragging: false };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    const now = performance.now();
    const dt = Math.max(1, now - d.t);
    d.vx = dx / dt;
    d.vy = dy / dt;
    d.t = now;
    d.x = event.clientX;
    d.y = event.clientY;
    d.travel += Math.abs(dx) + Math.abs(dy);
    if (!d.dragging) {
      if (d.travel <= 6) return;
      d.dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const top = pos.current.y;
    pos.current.x += dx;
    pos.current.y += dy;
    paint();
    // on touch, vertical movement the wall can't use scrolls the page instead
    if (d.touch) {
      const spare = dy - (pos.current.y - top);
      if (spare) scrollPageBy(-spare);
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    swallowClick.current = d.dragging;
    if (!d.dragging) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let vx = d.vx * 16;
    let vy = d.vy * 16;
    const step = () => {
      vx *= 0.9;
      vy *= 0.9;
      if (Math.abs(vx) < 0.3 && Math.abs(vy) < 0.3) return;
      pos.current.x += vx;
      pos.current.y += vy;
      paint();
      coast.current = window.requestAnimationFrame(step);
    };
    coast.current = window.requestAnimationFrame(step);
  };

  const onClickCapture = (event: React.MouseEvent) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (empty || event.target !== event.currentTarget) return;
    const stepBy = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[event.key];
    if (!stepBy) return;
    event.preventDefault();
    pos.current.x += stepBy[0];
    pos.current.y += stepBy[1];
    paint();
  };

  const { status } = useAuth();
  const router = useRouter();
  const toggleLike = useCallback(
    (id: string) => {
      if (status === "signed-out") {
        router.push(authHref(locale, "sign-in", window.location.pathname));
        return;
      }
      const flip = () =>
        setLiked((current) => {
          const next = new Set(current);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        });
      flip();
      toggleNoteLike(id).catch(flip);
    },
    [status, router, locale],
  );

  return (
    <div
      ref={viewport}
      role="region"
      aria-label={t.label}
      tabIndex={empty ? undefined : 0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={onClickCapture}
      onKeyDown={onKeyDown}
      className={`bg-paper-dots focus-visible:outline-signal relative overflow-hidden select-none focus-visible:outline-2 focus-visible:-outline-offset-2 ${empty ? "[touch-action:pan-y]" : "touch-none active:cursor-grabbing lg:cursor-grab"} ${className ?? ""}`}
    >
      <p className="sr-only">{t.hint}</p>
      <div
        ref={canvas}
        className="absolute top-0 left-0 origin-top-left opacity-0 transition-opacity duration-200 will-change-transform data-ready:opacity-100"
        style={{ width: WALL.width, height: WALL.height } as CSSProperties}
      >
        {empty
          ? WALL_SLOTS.map((slot) => (
              <div
                key={`${slot.x}-${slot.y}`}
                aria-hidden
                className="border-graphite/20 absolute w-104 border-2 border-dashed"
                style={{ left: slot.x, top: slot.y, height: slot.height } as CSSProperties}
              />
            ))
          : null}
        {notes.map((note) => (
          <div
            key={note.id}
            data-note
            className={`ease-gate absolute transition-[left,top] duration-500 motion-reduce:transition-none ${note.id === fresh ? "note-in" : ""}`}
            style={{ left: note.x, top: note.y } as CSSProperties}
          >
            <NoteCard
              note={note}
              liked={liked.has(note.id)}
              onLike={toggleLike}
              messages={messages}
              className="ease-gate transition-[translate,filter] duration-300 hover:-translate-y-1 hover:drop-shadow-[0_10px_18px_rgba(0,0,0,0.12)] motion-reduce:transition-none"
            />
          </div>
        ))}
      </div>
    </div>
  );
});
