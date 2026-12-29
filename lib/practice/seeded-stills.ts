import { catalogSizeFromIndexes } from "./catalog-size";
import { catalogIdsFromSeed, PracticeSeedError } from "./seed";

export function stillsForPracticeSeed(
  seed: string,
  catalog: readonly { id: string; catalogIndex: number }[],
): { id: string }[] {
  const catalogSize = catalogSizeFromIndexes(
    catalog.map((row) => row.catalogIndex),
  );
  const catalogIds = catalogIdsFromSeed(seed, catalogSize);
  const byIndex = new Map(
    catalog.map((row) => [row.catalogIndex, row.id] as const),
  );
  return catalogIds.map((catalogIndex) => {
    const id = byIndex.get(catalogIndex);
    if (!id) {
      throw new PracticeSeedError(
        `Catalog is missing still ${catalogIndex}.`,
      );
    }
    return { id };
  });
}
