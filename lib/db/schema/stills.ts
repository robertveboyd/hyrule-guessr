import { sql } from "drizzle-orm";
import {
  check,
  doublePrecision,
  integer,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const CATALOG_INDEX_MIN = 1;
/** Largest catalog a 16-character A-Z0-9 practice seed can name. */
export const CATALOG_INDEX_MAX = 95538;

export const StillsUnique = {
  contentHash: "stills_content_hash_unique",
  catalogIndex: "stills_catalog_index_unique",
} as const;

export const StillsCheck = {
  catalogIndex: "stills_catalog_index_check",
} as const;

export const stills = pgTable(
  "stills",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    catalogIndex: integer("catalog_index").notNull(),
    imageUrl: text("image_url").notNull(),
    contentHash: text("content_hash").unique(StillsUnique.contentHash),
    x: doublePrecision("x").notNull(),
    z: doublePrecision("z").notNull(),
  },
  (t) => [
    unique(StillsUnique.catalogIndex).on(t.catalogIndex),
    check(
      StillsCheck.catalogIndex,
      sql`${t.catalogIndex} >= 1 AND ${t.catalogIndex} <= 95538`,
    ),
  ],
);
