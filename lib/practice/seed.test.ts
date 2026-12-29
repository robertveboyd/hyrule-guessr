import { describe, expect, it } from "vitest";

import { CATALOG_INDEX_MAX } from "@/lib/db/schema/stills";

import {
  catalogIdsFromSeed,
  decodePracticeSeed,
  encodePracticeSeed,
  normalizePracticeSeed,
  PRACTICE_SEED_ALPHABET,
  PRACTICE_SEED_LENGTH,
  PracticeSeedError,
  seedFromCatalogIds,
} from "./seed";

function permutationCount(n: number, k: number): bigint {
  let count = BigInt(1);
  for (let i = 0; i < k; i++) {
    count *= BigInt(n - i);
  }
  return count;
}

function seedIndex(seed: string): bigint {
  let index = BigInt(0);
  for (const char of seed) {
    index =
      index * BigInt(PRACTICE_SEED_ALPHABET.length) +
      BigInt(PRACTICE_SEED_ALPHABET.indexOf(char));
  }
  return index;
}

function indexToSeed(index: bigint): string {
  let rest = index;
  let seed = "";
  for (let i = 0; i < PRACTICE_SEED_LENGTH; i++) {
    const digit = Number(rest % BigInt(PRACTICE_SEED_ALPHABET.length));
    seed = PRACTICE_SEED_ALPHABET[digit] + seed;
    rest /= BigInt(PRACTICE_SEED_ALPHABET.length);
  }
  return seed;
}

describe("normalizePracticeSeed", () => {
  it("strips spaces and uppercases", () => {
    expect(normalizePracticeSeed(" abcd efgh 1234 5678 ")).toBe(
      "ABCDEFGH12345678",
    );
  });

  it("rejects the wrong length or alphabet", () => {
    expect(() => normalizePracticeSeed("ABC")).toThrow(PracticeSeedError);
    expect(() => normalizePracticeSeed("ABCDEFGH1234567!")).toThrow(
      PracticeSeedError,
    );
  });
});

describe("encodePracticeSeed and decodePracticeSeed", () => {
  it("round-trips the first ordered catalog ids", () => {
    const seed = encodePracticeSeed([1, 2, 3, 4, 5]);
    expect(seed).toHaveLength(PRACTICE_SEED_LENGTH);
    expect(decodePracticeSeed(seed)).toEqual([1, 2, 3, 4, 5]);
    expect(seed).not.toBe("0000000000000000");
  });

  it("does not give neighboring image lists neighboring seeds", () => {
    const first = encodePracticeSeed([1, 2, 3, 4, 5]);
    const second = encodePracticeSeed([1, 2, 3, 4, 6]);
    expect(second).not.toBe(first);
    expect(seedIndex(second) - seedIndex(first)).not.toBe(BigInt(1));
    expect(seedIndex(second) - seedIndex(first)).not.toBe(BigInt(-1));
  });

  it("round-trips a later ordered list", () => {
    const ids = [20, 7, 95538, 1, 42];
    expect(decodePracticeSeed(encodePracticeSeed(ids))).toEqual(ids);
  });

  it("rejects leftover seeds past the last valid permutation", () => {
    const firstInvalid = permutationCount(CATALOG_INDEX_MAX, 5);
    expect(() => decodePracticeSeed(indexToSeed(firstInvalid))).toThrow(
      "Practice seed is not valid.",
    );
  });
});

describe("catalogIdsFromSeed", () => {
  it("wraps raw ids into the live catalog and keeps the same seed stable", () => {
    const seed = encodePracticeSeed([1, 7, 2, 8, 3]);
    expect(catalogIdsFromSeed(seed, 6)).toEqual([1, 2, 3, 4, 5]);
    expect(catalogIdsFromSeed(seed, 6)).toEqual(catalogIdsFromSeed(seed, 6));
  });

  it("wraps a raw id with modulo catalog size", () => {
    const seed = encodePracticeSeed([20, 1, 2, 3, 4]);
    expect(catalogIdsFromSeed(seed, 7)[0]).toBe(6);
  });

  it("rejects a catalog smaller than five stills", () => {
    expect(() => catalogIdsFromSeed("0000000000000000", 4)).toThrow(
      PracticeSeedError,
    );
  });
});

describe("seedFromCatalogIds", () => {
  it("recovers a seed that replays the same five live ids", () => {
    const ids = [4, 12, 7, 3, 9];
    const seed = seedFromCatalogIds(ids, 12);
    expect(catalogIdsFromSeed(seed, 12)).toEqual(ids);
  });

  it("rejects duplicates, the wrong length, and ids outside the catalog", () => {
    expect(() => seedFromCatalogIds([1, 2, 3, 4], 6)).toThrow(PracticeSeedError);
    expect(() => seedFromCatalogIds([1, 2, 3, 4, 4], 6)).toThrow(
      PracticeSeedError,
    );
    expect(() => seedFromCatalogIds([1, 2, 3, 4, 7], 6)).toThrow(
      PracticeSeedError,
    );
  });
});
