"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { useAuth } from "@/components/auth/AuthProvider";
import { NsibidiField } from "@/components/chrome/NsibidiField";
import { CommunityWall, type WallView } from "@/components/community/CommunityWall";
import { EmptyWall } from "@/components/community/EmptyWall";
import { FeedbackDialog } from "@/components/community/FeedbackDialog";
import { MapPanel, MapSearch } from "@/components/community/MapPanel";
import { GateReturn } from "@/components/gates/GateReturn";
import { Reveal } from "@/components/motion/Reveal";
import { BracketButton } from "@/components/ui/BracketButton";
import { PanelTabs } from "@/components/ui/PanelTabs";
import { toast } from "@/components/ui/Toaster";
import { useWallCheck } from "@/hooks/useWallCheck";
import { ApiError } from "@/lib/api/client";
import { WALL } from "@/lib/api/community";
import { postNote, reportBlockedNote } from "@/lib/api/notes";
import type { WallRule } from "@/lib/community/filter";
import { placeNote } from "@/lib/community/place";
import { authHref } from "@/lib/utils/auth-links";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import type { CommunityNote } from "@/types/community";
import type { ActivePlayers, PlayerHotspot } from "@/types/players";

export type CommunityView = "wall" | "map";
const VIEWS: readonly CommunityView[] = ["wall", "map"];

export function CommunityBoard({
  notes: initial,
  hotspots,
  activeTotal,
  regionCounts,
  messages,
  locale,
}: {
  notes: readonly CommunityNote[];
  hotspots: readonly PlayerHotspot[];
  activeTotal: number | null;
  regionCounts: ActivePlayers["regions"];
  messages: Messages;
  locale: Locale;
}) {
  const t = messages.community;
  const [view, setView] = useState<CommunityView>("wall");
  const [spot, setSpot] = useState<PlayerHotspot | null>(hotspots[0] ?? null);
  const [picked, setPicked] = useState(false);
  const pick = (place: PlayerHotspot) => {
    setSpot(place);
    setPicked(true);
  };
  const [notes, setNotes] = useState<readonly CommunityNote[]>(initial);
  const [writing, setWriting] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const wallView = useRef<WallView>({ x: WALL.origin.x, y: WALL.origin.y, w: 1440, h: 872 });

  // The hidden panel is visibility:hidden + absolute, never display:none. Re-laying out 161 torn cards
  // took ~480ms and swallowed the swap animation.
  const [leaving, setLeaving] = useState<CommunityView | null>(null);
  const [entering, setEntering] = useState<CommunityView | null>(null);
  const [forward, setForward] = useState(true);
  const show = (next: CommunityView) => {
    if (next === view) return;
    setForward(VIEWS.indexOf(next) > VIEWS.indexOf(view));
    setLeaving(view);
    setEntering(next);
    setView(next);
  };
  const swap = (id: CommunityView) =>
    cn(
      entering === id && (forward ? "swap-in-right" : "swap-in-left"),
      leaving === id && cn("pointer-events-none absolute inset-x-0 top-0 z-10", forward ? "swap-out-left" : "swap-out-right"),
    );
  const settle = (id: CommunityView) => (e: React.AnimationEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (leaving === id) setLeaving(null);
    if (entering === id) setEntering(null);
  };
  const wallParked = view !== "wall" && leaving !== "wall";

  const { status, user } = useAuth();
  const router = useRouter();
  const signedOut = status === "signed-out";
  const signIn = () => router.push(authHref(locale, "sign-in", window.location.pathname));
  const author = user ? [user.firstName, user.lastName].join(" ").trim() || user.handle : t.wall.you;

  const send = useMutation({ mutationFn: postNote });
  const sendFailed = !send.isError
    ? null
    : send.error instanceof ApiError && send.error.status === 0
      ? messages.auth.errors.network
      : messages.auth.errors.unknown;

  const wall = useWallCheck();
  const [blocked, setBlocked] = useState<WallRule | null>(null);
  const [checking, setChecking] = useState(false);
  const warning = blocked && blocked !== "self_harm" ? t.filter[blocked] : null;
  const [beforeEmail, afterEmail] = t.filter.self_harm.split("{email}");
  const support =
    blocked === "self_harm" ? (
      <>
        {beforeEmail}
        <a
          href={`mailto:${messages.support.email}`}
          className="focus-visible:outline-signal underline underline-offset-2 focus-visible:outline-2"
        >
          {messages.support.email}
        </a>
        {afterEmail}
      </>
    ) : null;

  const write = () => {
    if (signedOut) return signIn();
    wall.prepare();
    setWriting(true);
  };

  const add = (id: string, body: string, postedAt: string) => {
    setNotes((current) =>
      placeNote(current, { id, author, body, likes: 0, postedAt, tint: "cream" }, wallView.current, WALL),
    );
    setFresh(id);
    setWriting(false);
  };
  const post = async (body: string): Promise<boolean> => {
    setBlocked(null);
    send.reset();
    setChecking(true);
    const verdict = await wall.check(body);
    setChecking(false);
    if (verdict?.rule) {
      setBlocked(verdict.rule);
      if (verdict.rule === "self_harm" || verdict.rule === "underage") {
        reportBlockedNote(body, verdict.hits.map((h) => h.category)).catch(() => {});
      }
      return false;
    }
    try {
      const note = await send.mutateAsync(body);
      add(note.id, body, note.postedAt);
      toast(t.wall.posted);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <>
      <section className="bg-entry relative overflow-hidden">
        <NsibidiField />

        <div
          className={cn(
            "relative z-10 mx-auto flex w-full flex-col px-5 pt-34 lg:px-27 lg:pt-56.75",
            view === "wall" ? "pb-22 lg:pb-25.5" : "pb-[4.125rem] lg:pb-[7.125rem]",
          )}
        >
          <Reveal className="self-start lg:-ml-4">
            <GateReturn label={t.backToGate} />
          </Reveal>

          <Reveal delay={40} as="div" className="mt-13.5 lg:-mt-10.5 lg:pointer-events-none">
            <PanelTabs
              name="community"
              label={t.tabs.wall}
              tabs={[
                { key: "wall", label: t.tabs.wall },
                { key: "map", label: t.tabs.map },
              ]}
              active={view}
              onChange={show}
              className="-mx-2.5 justify-between gap-[1.875rem] lg:mx-0 lg:justify-center lg:*:pointer-events-auto"
            />
          </Reveal>

          <Reveal
            key={`title-${view}`}
            as="h1"
            delay={80}
            className="font-display text-menu-fg text-game-hero mt-22 text-center font-semibold tracking-[-0.058em] uppercase lg:mt-[3.125rem]"
          >
            {view === "wall" ? t.hero.title : t.map.title}
          </Reveal>

          <Reveal delay={120} className="mx-auto mt-3.75 max-w-[33.5rem] lg:mt-4.5">
            <p className="text-menu-fg font-body text-body text-center">{t.hero.body}</p>
          </Reveal>

          <Reveal key={`slot-${view}`} delay={160} className="mt-12 flex justify-center lg:mt-12.5">
            {view === "wall" ? (
              <BracketButton
                onClick={write}
                className="px-5 py-4.75 leading-none tracking-normal"
              >
                {t.hero.cta}
              </BracketButton>
            ) : (
              <MapSearch hotspots={hotspots} onSelect={pick} messages={messages} className="my-1" />
            )}
          </Reveal>
        </div>
      </section>

      <div className="relative overflow-hidden">
        <div
          id="community-panel-wall"
          role="tabpanel"
          aria-labelledby="community-tab-wall"
          aria-hidden={wallParked || undefined}
          className={cn("relative", wallParked && "pointer-events-none invisible absolute inset-x-0 top-0", swap("wall"))}
          onAnimationEnd={settle("wall")}
        >
          {/* shorter on touch screens, so there's always page above or below to scroll by */}
          <CommunityWall
            notes={notes}
            fresh={fresh}
            viewRef={wallView}
            messages={messages}
            locale={locale}
            className="h-[54.5rem] pointer-coarse:h-[clamp(28rem,75svh,54.5rem)]"
          />
          {notes.length === 0 ? <EmptyWall onWrite={write} messages={messages} /> : null}
        </div>
        <div
          id="community-panel-map"
          role="tabpanel"
          aria-labelledby="community-tab-map"
          hidden={view !== "map" && leaving !== "map"}
          className={cn("bg-roster", swap("map"))}
          onAnimationEnd={settle("map")}
        >
          {view === "map" || leaving === "map" ? (
            <MapPanel
              hotspots={hotspots}
              selected={spot}
              activeTotal={activeTotal}
              regionCounts={regionCounts}
              onSelect={pick}
              inviteTo={picked ? spot : null}
              messages={messages}
              locale={locale}
            />
          ) : null}
        </div>
      </div>

      <FeedbackDialog
        open={writing}
        onClose={() => {
          setWriting(false);
          setBlocked(null);
          send.reset();
        }}
        onSubmit={post}
        busy={checking || send.isPending}
        error={warning ?? sendFailed}
        support={support}
        messages={messages}
      />
    </>
  );
}
