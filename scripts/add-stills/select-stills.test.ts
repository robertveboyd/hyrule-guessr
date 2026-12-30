import { describe, expect, it } from "vitest";

import { catalogIndexBound, selectStillsInRange } from "./select-stills";

const entries = [
  { file: "public/catalog/00001.jpg", x: 1, z: 1 },
  { file: "public/catalog/00002.jpg", x: 2, z: 2 },
  { file: "public/catalog/00003.jpg", x: 3, z: 3 },
  { file: "public/catalog/00004.jpg", x: 4, z: 4 },
];

describe("catalogIndexBound", () => {
  it("leaves an omitted flag unset", () => {
    expect(catalogIndexBound(undefined)).toBeUndefined();
  });

  it("reads a catalog index", () => {
    expect(catalogIndexBound("7")).toBe(7);
  });

  it("rejects a non-catalog index", () => {
    expect(() => catalogIndexBound("0")).toThrow(
      "Catalog index must be an integer between 1 and 95538.",
    );
    expect(() => catalogIndexBound("7.5")).toThrow(
      "Catalog index must be an integer between 1 and 95538.",
    );
  });
});

describe("selectStillsInRange", () => {
  it("returns every entry when no range is given", () => {
    expect(selectStillsInRange(entries, {})).toEqual(entries);
  });

  it("keeps an inclusive catalog range", () => {
    expect(selectStillsInRange(entries, { first: 2, last: 3 })).toEqual([
      entries[1],
      entries[2],
    ]);
  });

  it("runs from --first through the rest of the file", () => {
    expect(selectStillsInRange(entries, { first: 3 })).toEqual([
      entries[2],
      entries[3],
    ]);
  });

  it("runs from the start of the file through --last", () => {
    expect(selectStillsInRange(entries, { last: 2 })).toEqual([
      entries[0],
      entries[1],
    ]);
  });

  it("rejects a reversed range", () => {
    expect(() => selectStillsInRange(entries, { first: 4, last: 2 })).toThrow(
      "--first cannot be greater than --last.",
    );
  });

  it("rejects a range that matches nothing", () => {
    expect(() => selectStillsInRange(entries, { first: 8, last: 9 })).toThrow(
      "No stills in range 00008–00009.",
    );
  });
});
