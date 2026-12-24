"use client";

import { useEffect, useState } from "react";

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

  if (!code || code.uri !== uri) return null;
  return (
    <svg aria-hidden viewBox={`-2 -2 ${code.size + 4} ${code.size + 4}`} shapeRendering="crispEdges" className={className}>
      <path d={code.path} fill="currentColor" />
    </svg>
  );
}
