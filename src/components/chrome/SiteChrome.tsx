"use client";

import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";

import { MenuOverlay } from "@/components/chrome/MenuOverlay";
import { SiteHeader } from "@/components/chrome/SiteHeader";
import { SoundToggle } from "@/components/chrome/SoundToggle";
import { useGateEntry } from "@/components/gates/GateEntry";
import { GateRail } from "@/components/gates/GateRail";
import { GATES, type GateId } from "@/lib/gates";
import { isHidden } from "@/lib/hidden-sections";
import type { Messages } from "@/lib/utils/messages";

const AUTH_ROUTES = new Set([
  "sign-up",
  "sign-in",
  "forgot-password",
  "reset-password",
  "confirm-email",
  "verify-email",
]);

export function SiteChrome({ messages }: { messages: Messages }) {
  const pathname = usePathname();
  const { shown } = useGateEntry();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const openMenu = useCallback(() => setMenuOpen(true), []);

  const segments = pathname.split("/").filter(Boolean);
  const locale = segments[0] ?? "en";
  const isEntry = segments.length <= 1 && !shown;

  // the comic reader has its own top bar
  const isReader = segments.length === 3 && segments[1] === "comics" && !isHidden("comics");

  const isAuth = AUTH_ROUTES.has(segments[1] ?? "");

  if (isEntry || isReader || isAuth) return null;

  const railLabels = Object.fromEntries(
    GATES.map((gate) => [gate.id, messages.gates[gate.id].rail]),
  ) as Record<GateId, string>;

  return (
    <>
      <SiteHeader messages={messages} locale={locale} onOpenMenu={openMenu} />
      <MenuOverlay messages={messages} locale={locale} open={menuOpen} onClose={closeMenu} />
      <GateRail railLabel={messages.gates.railLabel} labels={railLabels} />

      <div className="fixed bottom-4 left-4 z-30 md:bottom-10 md:left-24">
        <SoundToggle onLabel={messages.entry.soundOn} offLabel={messages.entry.soundOff} />
      </div>
    </>
  );
}
