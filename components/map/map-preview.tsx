"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

import { AccountMenu } from "@/components/lobby/account-menu";
import type { GamePoint } from "@/lib/game/crs";

const BotwLeaflet = dynamic(
  () => import("@/components/map/botw-leaflet").then((mod) => mod.BotwLeaflet),
  { ssr: false },
);

function formatCoord(value: number) {
  return value.toFixed(2);
}

export function MapPreview() {
  const [point, setPoint] = useState<GamePoint | null>(null);

  return (
    <div className="relative flex h-svh flex-col bg-black">
      <AccountMenu showHome />
      <header className="relative z-20 flex min-h-14 shrink-0 items-center bg-hud pr-4 pl-14">
        <p className="font-mono text-sm text-foreground">
          {point
            ? `x ${formatCoord(point.x)}, z ${formatCoord(point.z)}`
            : "Click the map for BotW (x, z)"}
        </p>
      </header>
      <div className="relative z-0 min-h-0 flex-1 overflow-hidden">
        <BotwLeaflet
          className="absolute inset-0"
          interactive
          visible
          guess={point}
          onGuess={setPoint}
          guessKind="preview"
          showZoom
        />
      </div>
    </div>
  );
}
