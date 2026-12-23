"use client";

import { HomeFrame, ModePanel } from "@/components/lobby/home-modes";

export function HomeLoading() {
  return (
    <HomeFrame>
      <span className="sr-only" role="status">
        Loading
      </span>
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
