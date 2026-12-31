import { describe, expect, it } from "vitest";

import {
  formatRevealDistance,
  mapEnlargeHint,
  PRACTICE_SEED_OPEN,
  PRACTICE_SEED_SUMMARY,
  PRACTICE_SEED_TITLE,
  practiceRevealContinueLabel,
  timedMissHint,
} from "./copy";

describe("timedMissHint", () => {
  it("names a timed miss and stays quiet otherwise", () => {
    expect(timedMissHint({ mode: "timed", distanceMeters: null })).toBe(
      "Time's up. Missed rounds score 0.",
    );
    expect(timedMissHint({ mode: "timed", distanceMeters: 12 })).toBeNull();
    expect(timedMissHint({ mode: "casual", distanceMeters: null })).toBeNull();
  });
});

describe("mapEnlargeHint", () => {
  it("labels keyboard vs touch enlarge", () => {
    expect(mapEnlargeHint(true)).toBe("M to enlarge");
    expect(mapEnlargeHint(false)).toBe("Tap to enlarge");
  });
});

describe("practiceRevealContinueLabel", () => {
  it("asks for the next round until the last reveal", () => {
    expect(practiceRevealContinueLabel(1, 5)).toBe("Next round");
    expect(practiceRevealContinueLabel(4, 5)).toBe("Next round");
    expect(practiceRevealContinueLabel(5, 5)).toBe("See results");
  });
});

describe("practice seed copy", () => {
  it("names the hidden seed control and modal", () => {
    expect(PRACTICE_SEED_OPEN).toBe("Enter practice seed");
    expect(PRACTICE_SEED_TITLE).toBe("Seed");
    expect(PRACTICE_SEED_SUMMARY).toBe("Practice seed");
  });
});

describe("formatRevealDistance", () => {
  it("names the miss distance, and stays blank when there was no pin", () => {
    expect(formatRevealDistance(412)).toBe("412 m away");
    expect(formatRevealDistance(1200)).toBe("1,200 m away");
    expect(formatRevealDistance(null)).toBe("—");
  });
});
