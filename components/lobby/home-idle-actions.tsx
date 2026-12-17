"use client";

import { Loader2 } from "lucide-react";

import { LobbyShell, StatusLine } from "@/components/lobby/lobby-shell";

export function HomeLoading() {
  return (
    <LobbyShell pinned>
      <StatusLine />
      <div
        className="flex h-8 w-56 items-center justify-center"
        role="status"
      >
        <Loader2 className="size-5 animate-spin text-amber" aria-hidden />
        <span className="sr-only">Loading</span>
      </div>
    </LobbyShell>
  );
}
