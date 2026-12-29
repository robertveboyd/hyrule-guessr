import { describe, expect, it } from "vitest";

import { catalogIdsFromSeed } from "../../lib/practice/seed";

import {
  catalogSizeFromIndexes,
  parseCatalogImages,
  seedForCatalogImages,
} from "./practice-seed";

describe("parseCatalogImages", () => {
  it("reads five comma-separated catalog ids", () => {
    expect(parseCatalogImages("4,12,7,3,9")).toEqual([4, 12, 7, 3, 9]);
    expect(parseCatalogImages(" 4, 12, 7, 3, 9 ")).toEqual([4, 12, 7, 3, 9]);
  });

  it("rejects the wrong length or a non-integer", () => {
    expect(() => parseCatalogImages("1,2,3,4")).toThrow(
      "Pass --images with exactly 5 catalog ids.",
    );
    expect(() => parseCatalogImages("1,2,3,4,five")).toThrow(
      "Catalog ids must be integers.",
    );
  });
});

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

describe("seedForCatalogImages", () => {
  it("prints a seed that replays the requested ids", () => {
    const images = [4, 6, 2, 1, 5];
    const seed = seedForCatalogImages(images, 6);
    expect(catalogIdsFromSeed(seed, 6)).toEqual(images);
  });
});
