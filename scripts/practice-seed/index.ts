import { config as loadEnv } from "dotenv";
import { asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { z } from "zod";

import { stills } from "../../lib/db/schema/stills";
import { postgresUrl } from "../add-still/add-still";
import { parseFlags } from "../lib/parse-flags";
import {
  catalogSizeFromIndexes,
  parseCatalogImages,
  seedForCatalogImages,
} from "./practice-seed";

loadEnv({ path: ".env.local", quiet: true });

const flags = parseFlags(
  {
    images: { type: "string" },
    count: { type: "string" },
    "database-url": { type: "string" },
  },
  z.object({
    images: z
      .string({ error: "Pass --images 4,12,7,3,9." })
      .min(1, { error: "Pass --images 4,12,7,3,9." }),
    count: z.coerce
      .number({ error: "Catalog size must be an integer." })
      .int({ error: "Catalog size must be an integer." })
      .optional(),
    "database-url": z.string().optional(),
  }),
);

async function catalogSizeFromDatabase(databaseUrl: string): Promise<number> {
  const sqlClient = postgres(databaseUrl, { max: 1 });
  const db = drizzle(sqlClient);
  try {
    const rows = await db
      .select({ catalogIndex: stills.catalogIndex })
      .from(stills)
      .orderBy(asc(stills.catalogIndex));
    return catalogSizeFromIndexes(rows.map((row) => row.catalogIndex));
  } finally {
    await sqlClient.end();
  }
}

async function main() {
  const images = parseCatalogImages(flags.images);
  const catalogSize =
    flags.count ??
    (await catalogSizeFromDatabase(
      postgresUrl(
        flags["database-url"] ?? process.env.DATABASE_URL,
        "DATABASE_URL is not set. Pass --count, --database-url, or set it in .env.local.",
      ),
    ));
  console.log(seedForCatalogImages(images, catalogSize));
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
