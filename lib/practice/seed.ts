import { SP_ROUND_COUNT } from "@/lib/game/practice";
import {
  CATALOG_INDEX_MAX,
  CATALOG_INDEX_MIN,
} from "@/lib/db/schema/stills";

export const PRACTICE_SEED_LENGTH = 16;
export const PRACTICE_SEED_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const SEED_RADIX = BigInt(PRACTICE_SEED_ALPHABET.length);
const SEED_SPACE = SEED_RADIX ** BigInt(PRACTICE_SEED_LENGTH);
const VALID_SEED_COUNT = permutationCount(CATALOG_INDEX_MAX, SP_ROUND_COUNT);

export class PracticeSeedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PracticeSeedError";
  }
}

export function normalizePracticeSeed(input: string): string {
  const seed = input.replace(/\s+/g, "").toUpperCase();
  if (seed.length !== PRACTICE_SEED_LENGTH) {
    throw new PracticeSeedError(
      `Practice seed must be ${PRACTICE_SEED_LENGTH} characters.`,
    );
  }
  for (const char of seed) {
    if (!PRACTICE_SEED_ALPHABET.includes(char)) {
      throw new PracticeSeedError(
        "Practice seed must use only A-Z and 0-9.",
      );
    }
  }
  return seed;
}

export function decodePracticeSeed(input: string): number[] {
  const seed = normalizePracticeSeed(input);
  const index = seedToIndex(seed);
  if (index >= VALID_SEED_COUNT) {
    throw new PracticeSeedError("Practice seed is not valid.");
  }
  return unrankPermutation(
    unscrambleRank(index),
    CATALOG_INDEX_MAX,
    SP_ROUND_COUNT,
  );
}

export function encodePracticeSeed(rawIds: readonly number[]): string {
  assertCatalogIds(rawIds, CATALOG_INDEX_MAX);
  return indexToSeed(scrambleRank(rankPermutation(rawIds, CATALOG_INDEX_MAX)));
}

export function catalogIdsFromSeed(
  input: string,
  catalogSize: number,
): number[] {
  assertCatalogSize(catalogSize);
  const rawIds = decodePracticeSeed(input);
  return uniquifyCatalogIds(
    rawIds.map((rawId) => wrapCatalogId(rawId, catalogSize)),
    catalogSize,
  );
}

export function seedFromCatalogIds(
  catalogIds: readonly number[],
  catalogSize: number,
): string {
  assertCatalogSize(catalogSize);
  assertCatalogIds(catalogIds, catalogSize);
  return encodePracticeSeed(catalogIds);
}

function wrapCatalogId(rawId: number, catalogSize: number): number {
  return ((rawId - 1) % catalogSize) + 1;
}

function uniquifyCatalogIds(ids: number[], catalogSize: number): number[] {
  const used = new Set<number>();
  return ids.map((id) => {
    let next = id;
    while (used.has(next)) {
      next = next === catalogSize ? CATALOG_INDEX_MIN : next + 1;
    }
    used.add(next);
    return next;
  });
}

function assertCatalogSize(catalogSize: number): void {
  if (
    !Number.isInteger(catalogSize) ||
    catalogSize < SP_ROUND_COUNT ||
    catalogSize > CATALOG_INDEX_MAX
  ) {
    throw new PracticeSeedError(
      `Catalog size must be between ${SP_ROUND_COUNT} and ${CATALOG_INDEX_MAX}.`,
    );
  }
}

function assertCatalogIds(
  ids: readonly number[],
  catalogSize: number,
): void {
  if (ids.length !== SP_ROUND_COUNT) {
    throw new PracticeSeedError(
      `Need exactly ${SP_ROUND_COUNT} catalog ids.`,
    );
  }
  const seen = new Set<number>();
  for (const id of ids) {
    if (
      !Number.isInteger(id) ||
      id < CATALOG_INDEX_MIN ||
      id > catalogSize
    ) {
      throw new PracticeSeedError(
        `Catalog ids must be integers from ${CATALOG_INDEX_MIN} to ${catalogSize}.`,
      );
    }
    if (seen.has(id)) {
      throw new PracticeSeedError("Catalog ids must be unique.");
    }
    seen.add(id);
  }
}

function permutationCount(n: number, k: number): bigint {
  let count = BigInt(1);
  for (let i = 0; i < k; i++) {
    count *= BigInt(n - i);
  }
  return count;
}

function unrankPermutation(
  index: bigint,
  universe: number,
  k: number,
): number[] {
  const remaining = Array.from({ length: universe }, (_, i) => i + 1);
  const ids: number[] = [];
  let rest = index;
  for (let picked = 0; picked < k; picked++) {
    const block = permutationCount(remaining.length - 1, k - picked - 1);
    const choice = Number(rest / block);
    rest %= block;
    const id = remaining[choice];
    if (id === undefined) {
      throw new PracticeSeedError("Practice seed is not valid.");
    }
    ids.push(id);
    remaining.splice(choice, 1);
  }
  return ids;
}

function rankPermutation(ids: readonly number[], universe: number): bigint {
  const remaining = Array.from({ length: universe }, (_, i) => i + 1);
  let index = BigInt(0);
  for (let picked = 0; picked < ids.length; picked++) {
    const id = ids[picked];
    if (id === undefined) {
      throw new PracticeSeedError("Need exactly 5 catalog ids.");
    }
    const choice = remaining.indexOf(id);
    if (choice < 0) {
      throw new PracticeSeedError("Catalog ids must be unique.");
    }
    const block = permutationCount(
      remaining.length - 1,
      ids.length - picked - 1,
    );
    index += BigInt(choice) * block;
    remaining.splice(choice, 1);
  }
  return index;
}

const RANK_HALF_BITS = BigInt(42);
const RANK_HALF_MASK = (BigInt(1) << RANK_HALF_BITS) - BigInt(1);
const RANK_ROUNDS = 8;
const RANK_ROUND_KEYS = [
  BigInt(0x2f1e4a7c91b),
  BigInt(0x19c6d0e583a),
  BigInt(0x3a70b14f2c6),
  BigInt(0x0d84e9a17f3),
  BigInt(0x36b5c208e4d),
  BigInt(0x14f93a6d0b8),
  BigInt(0x2c18e7b4590),
  BigInt(0x07e4d1a93c5),
] as const;
const RANK_CYCLE_LIMIT = 10_000;

function scrambleRank(rank: bigint): bigint {
  return cycleWalk(rank, feistelEncrypt);
}

function unscrambleRank(rank: bigint): bigint {
  return cycleWalk(rank, feistelDecrypt);
}

function cycleWalk(
  value: bigint,
  step: (input: bigint) => bigint,
): bigint {
  let next = value;
  for (let i = 0; i < RANK_CYCLE_LIMIT; i++) {
    next = step(next);
    if (next < VALID_SEED_COUNT) return next;
  }
  throw new PracticeSeedError("Practice seed is not valid.");
}

function feistelEncrypt(value: bigint): bigint {
  let left = value >> RANK_HALF_BITS;
  let right = value & RANK_HALF_MASK;
  for (let round = 0; round < RANK_ROUNDS; round++) {
    const nextLeft = right;
    const nextRight = left ^ roundFn(right, round);
    left = nextLeft;
    right = nextRight;
  }
  return (left << RANK_HALF_BITS) | right;
}

function feistelDecrypt(value: bigint): bigint {
  let left = value >> RANK_HALF_BITS;
  let right = value & RANK_HALF_MASK;
  for (let round = RANK_ROUNDS - 1; round >= 0; round--) {
    const prevRight = left;
    const prevLeft = right ^ roundFn(left, round);
    left = prevLeft;
    right = prevRight;
  }
  return (left << RANK_HALF_BITS) | right;
}

function roundFn(value: bigint, round: number): bigint {
  const key = RANK_ROUND_KEYS[round];
  if (key === undefined) {
    throw new PracticeSeedError("Practice seed is not valid.");
  }
  let mixed = (value ^ key) & RANK_HALF_MASK;
  mixed = (mixed * BigInt(0x1d872b41) + BigInt(0x3c6ef35f)) & RANK_HALF_MASK;
  mixed ^= mixed >> BigInt(21);
  mixed = (mixed * BigInt(0x27d4eb2d)) & RANK_HALF_MASK;
  mixed ^= mixed >> BigInt(15);
  return mixed & RANK_HALF_MASK;
}

function seedToIndex(seed: string): bigint {
  let index = BigInt(0);
  for (const char of seed) {
    index = index * SEED_RADIX + BigInt(PRACTICE_SEED_ALPHABET.indexOf(char));
  }
  return index;
}

function indexToSeed(index: bigint): string {
  if (index < BigInt(0) || index >= SEED_SPACE) {
    throw new PracticeSeedError("Practice seed is not valid.");
  }
  let rest = index;
  let seed = "";
  for (let i = 0; i < PRACTICE_SEED_LENGTH; i++) {
    const digit = Number(rest % SEED_RADIX);
    seed = PRACTICE_SEED_ALPHABET[digit] + seed;
    rest /= SEED_RADIX;
  }
  return seed;
}
