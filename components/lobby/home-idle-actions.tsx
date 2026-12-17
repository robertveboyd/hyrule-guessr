"use client";

import { Loader2 } from "lucide-react";

import { HomeFrame, ModePanel } from "@/components/lobby/home-modes";

export function HomeLoading() {
  return (
    <HomeFrame
      status={
        <>
          <Loader2 className="mx-auto size-5 animate-spin text-amber" aria-hidden />
          <span className="sr-only">Loading</span>
        </>
      }
    >
      <ModePanel
        title="Practice"
        description="Guess on your own"
        focus="field"
        locked
      />
      <ModePanel
        title="Versus"
        description="Challenge a friend"
        focus="ruins"
        locked
      />
    </HomeFrame>
  );
}

export function PracticeStarting() {
  return (
    <HomeFrame>
      <ModePanel
        title="Practice"
        description="Guess on your own"
        focus="field"
        disabled
        pending
      />
      <ModePanel
        title="Versus"
        description="Challenge a friend"
        focus="ruins"
        disabled
      />
    </HomeFrame>
  );
}
