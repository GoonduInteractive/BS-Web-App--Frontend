import type { Messages } from "@/lib/utils/messages";

export type GateId = "theGame" | "characters" | "community" | "competition";

export type Gate = {
  id: GateId;
  index: number;
  slug: string;
  plate: string;
  kenBurnsOrigin: string;
};

export const GATES: readonly Gate[] = [
  {
    id: "theGame",
    index: 1,
    slug: "the-game",
    plate: "/assets/gates/onu-uzo-1.png",
    kenBurnsOrigin: "50% 40%",
  },
  {
    id: "characters",
    index: 2,
    slug: "characters",
    plate: "/assets/gates/onu-uzo-2.png",
    kenBurnsOrigin: "35% 60%",
  },
  {
    id: "community",
    index: 3,
    slug: "community",
    plate: "/assets/gates/onu-uzo-3.png",
    kenBurnsOrigin: "65% 45%",
  },
  {
    id: "competition",
    index: 4,
    slug: "tournament",
    plate: "/assets/gates/onu-uzo-4.png",
    kenBurnsOrigin: "50% 65%",
  },
] as const;

export const GATE_CHARACTER = "/assets/characters/soma-gate-character.png";

export function getGate(id: GateId): Gate {
  const gate = GATES.find((g) => g.id === id);
  if (!gate) throw new Error(`Unknown gate: ${id}`);
  return gate;
}

export function nextGate(gate: Gate): Gate {
  return GATES[(gate.index % GATES.length)];
}

export function prevGate(gate: Gate): Gate {
  return GATES[(gate.index - 2 + GATES.length) % GATES.length];
}

export function gateHref(locale: string, gate: Gate): string {
  return `/${locale}/${gate.slug}`;
}

export function gateFromPathname(pathname: string): Gate | null {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length !== 2) return null;
  return GATES.find((g) => g.slug === segments[1]) ?? null;
}

export function gateMessages(messages: Messages, id: GateId) {
  return messages.gates[id];
}
