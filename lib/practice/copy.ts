import type { SpRunMode } from "@/lib/game/practice";

export function timedMissHint(input: {
  mode: SpRunMode;
  distanceMeters: number | null;
}): string | null {
  if (input.mode !== "timed" || input.distanceMeters !== null) return null;
  return "Time's up. Missed rounds score 0.";
}

export function mapEnlargeHint(finePointer: boolean): string {
  return finePointer ? "M to enlarge" : "Tap to enlarge";
}

export function practiceRevealContinueLabel(
  roundIndex: number,
  roundCount: number,
): string {
  return roundIndex >= roundCount ? "See results" : "Next round";
}

export const PRACTICE_SEED_TITLE = "Seed";
export const PRACTICE_SEED_SUMMARY = "Practice seed";
export const PRACTICE_SEED_START = "Start";
export const PRACTICE_SEED_CANCEL = "Cancel";
export const PRACTICE_SEED_OPEN = "Enter practice seed";

export function formatRevealDistance(meters: number | null): string {
  if (meters === null) return "—";
  return `${meters.toLocaleString("en-US")} m away`;
}
