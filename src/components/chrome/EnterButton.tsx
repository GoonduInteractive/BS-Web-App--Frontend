"use client";

import { useGateEntry } from "@/components/gates/GateEntry";
import { BracketButton } from "@/components/ui/BracketButton";

export function EnterButton({ label, hoverLabel }: { label: string; hoverLabel: string }) {
  const { showGate } = useGateEntry();

  return (
    <BracketButton hoverLabel={hoverLabel} onClick={() => showGate("theGame")}>
      {label}
    </BracketButton>
  );
}
