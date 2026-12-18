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
        image="practice"
        locked
      />
      <ModePanel
        title="Versus"
        image="versus"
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
        image="practice"
        disabled
        pending
      />
      <ModePanel
        title="Versus"
        image="versus"
        disabled
      />
    </HomeFrame>
  );
}
