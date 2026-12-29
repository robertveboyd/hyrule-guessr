import { describe, expect, it } from "vitest";

import { encodePracticeSeed } from "./seed";
import { stillsForPracticeSeed } from "./seeded-stills";

const catalog = [1, 2, 3, 4, 5, 6].map((catalogIndex) => ({
  id: `still-${catalogIndex}`,
  catalogIndex,
}));

describe("stillsForPracticeSeed", () => {
  it("returns the five stills named by the seed, in order", () => {
    const seed = encodePracticeSeed([4, 6, 2, 1, 5]);
    expect(stillsForPracticeSeed(seed, catalog)).toEqual([
      { id: "still-4" },
      { id: "still-6" },
      { id: "still-2" },
      { id: "still-1" },
      { id: "still-5" },
    ]);
  });

  it("rejects an invalid seed", () => {
    expect(() => stillsForPracticeSeed("not-a-seed", catalog)).toThrow();
  });
});
