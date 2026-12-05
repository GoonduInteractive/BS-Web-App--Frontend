"use client";

import { useEffect, useState } from "react";

/**
 * The HashPack pairing code: WalletConnect's pairing URI as a QR code, one SVG
 * path in the current text colour, with a two-module quiet zone. The encoder
 * (`qrcode`) is fetched when there's a code to draw, not with the page.
 * Decorative here: the box around it carries the label.
 */
export function PairingCode({ uri, className }: { uri: string; className?: string }) {
  const [code, setCode] = useState<{ uri: string; size: number; path: string } | null>(null);

  useEffect(() => {
    let live = true;
    void import("qrcode").then(({ create }) => {
      const { size, data } = create(uri, { errorCorrectionLevel: "M" }).modules;
      let path = "";
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) path += `M${x} ${y}h1v1h-1z`;
      if (live) setCode({ uri, size, path });
    });
    return () => {
      live = false;
    };
  }, [uri]);

  // A code drawn for an earlier pairing is never shown for this one.
  if (!code || code.uri !== uri) return null;
  return (
    <svg aria-hidden viewBox={`-2 -2 ${code.size + 4} ${code.size + 4}`} shapeRendering="crispEdges" className={className}>
      <path d={code.path} fill="currentColor" />
    </svg>
  );
}
