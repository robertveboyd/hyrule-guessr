import { SP_ROUND_COUNT } from "../../lib/game/practice";
import { catalogSizeFromIndexes } from "../../lib/practice/catalog-size";
import { seedFromCatalogIds } from "../../lib/practice/seed";

export { catalogSizeFromIndexes };

export function parseCatalogImages(value: string): number[] {
  const parts = value
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length !== SP_ROUND_COUNT) {
    throw new Error(`Pass --images with exactly ${SP_ROUND_COUNT} catalog ids.`);
  }
  return parts.map((part) => {
    if (!/^\d+$/.test(part)) {
      throw new Error("Catalog ids must be integers.");
    }
    return Number(part);
  });
}

export function seedForCatalogImages(
  images: readonly number[],
  catalogSize: number,
): string {
  return seedFromCatalogIds(images, catalogSize);
}
