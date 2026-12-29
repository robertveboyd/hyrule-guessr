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
  return unrankPermutation(index, CATALOG_INDEX_MAX, SP_ROUND_COUNT);
}

export function encodePracticeSeed(rawIds: readonly number[]): string {
  assertCatalogIds(rawIds, CATALOG_INDEX_MAX);
  return indexToSeed(rankPermutation(rawIds, CATALOG_INDEX_MAX));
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
