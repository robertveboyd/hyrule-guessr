import { CATALOG_INDEX_MIN } from "@/lib/db/schema/stills";
import { SP_ROUND_COUNT } from "@/lib/game/practice";

export function catalogSizeFromIndexes(indexes: readonly number[]): number {
  const sorted = [...indexes].sort((a, b) => a - b);
  if (sorted.length < SP_ROUND_COUNT) {
    throw new Error(
      `Catalog size must be at least ${SP_ROUND_COUNT}. Found ${sorted.length}.`,
    );
  }
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i] !== i + CATALOG_INDEX_MIN) {
      throw new Error(
        `Catalog indexes must be contiguous from ${CATALOG_INDEX_MIN}. Found ${sorted.join(", ")}.`,
      );
    }
  }
  return sorted.length;
}
