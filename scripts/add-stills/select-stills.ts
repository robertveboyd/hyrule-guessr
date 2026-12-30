import {
  CATALOG_INDEX_MAX,
  CATALOG_INDEX_MIN,
} from "../../lib/db/schema/stills";
import type { StillInput } from "../add-still/add-still";
import { catalogIndexFromFile } from "../add-still/paths";

export type StillRange = {
  first?: number;
  last?: number;
};

export function catalogIndexBound(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const catalogIndex = Number(value);
  if (
    !Number.isInteger(catalogIndex) ||
    catalogIndex < CATALOG_INDEX_MIN ||
    catalogIndex > CATALOG_INDEX_MAX
  ) {
    throw new Error(
      `Catalog index must be an integer between ${CATALOG_INDEX_MIN} and ${CATALOG_INDEX_MAX}.`,
    );
  }
  return catalogIndex;
}

export function selectStillsInRange(
  entries: StillInput[],
  range: StillRange,
): StillInput[] {
  const first = range.first ?? CATALOG_INDEX_MIN;
  const last = range.last ?? CATALOG_INDEX_MAX;
  if (first > last) {
    throw new Error("--first cannot be greater than --last.");
  }
  if (range.first === undefined && range.last === undefined) {
    return entries;
  }

  const selected = entries.filter((entry) => {
    const catalogIndex = catalogIndexFromFile(entry.file);
    return catalogIndex >= first && catalogIndex <= last;
  });
  if (selected.length === 0) {
    throw new Error(
      `No stills in range ${String(first).padStart(5, "0")}–${String(last).padStart(5, "0")}.`,
    );
  }
  return selected;
}
