import { describe, expect, it } from "vitest";

import { catalogSizeFromIndexes } from "./catalog-size";

describe("catalogSizeFromIndexes", () => {
  it("uses a contiguous catalog starting at 1", () => {
    expect(catalogSizeFromIndexes([3, 1, 2, 6, 5, 4])).toBe(6);
  });

  it("rejects a short or gapped catalog", () => {
    expect(() => catalogSizeFromIndexes([1, 2, 3, 4])).toThrow(
      "Catalog size must be at least 5. Found 4.",
    );
    expect(() => catalogSizeFromIndexes([1, 2, 3, 4, 6])).toThrow(
      "Catalog indexes must be contiguous from 1.",
    );
  });
});
