import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { z } from "zod";

import { stills } from "../../lib/db/schema/stills";
import { parseFlags } from "../lib/parse-flags";
import {
  catalogIndexFromFile,
  isAllowedImageFile,
  PUBLIC_CATALOG_DIR,
} from "../add-still/paths";
import { postgresUrl, refineDestFlags } from "../add-still/add-still";

loadEnv({ path: ".env.local", quiet: true });

const flags = parseFlags(
  {
    dev: { type: "boolean", default: false },
    "database-url": { type: "string" },
  },
  z
    .object({
      dev: z.boolean(),
      "database-url": z.string().optional(),
    })
    .superRefine(refineDestFlags),
);

const CATALOG_URL = /^\/catalog\/([^/]+)$/;

function hashStillBytes(body: Uint8Array): string {
  return createHash("sha256").update(body).digest("hex");
}

function catalogIndexFromImageUrl(imageUrl: string): number | null {
  const match = CATALOG_URL.exec(imageUrl);
  if (!match?.[1]) return null;
  try {
    return catalogIndexFromFile(match[1]);
  } catch {
    return null;
  }
}

async function catalogIndexesByHash(catalogRoot: string) {
  const entries = await readdir(catalogRoot);
  const byHash = new Map<string, number>();
  for (const name of entries) {
    if (!isAllowedImageFile(name)) continue;
    const catalogIndex = catalogIndexFromFile(name);
    const body = await readFile(path.join(catalogRoot, name));
    const hash = hashStillBytes(body);
    const existing = byHash.get(hash);
    if (existing !== undefined && existing !== catalogIndex) {
      throw new Error(
        `Catalog files ${String(existing).padStart(5, "0")} and ${String(catalogIndex).padStart(5, "0")} have the same image bytes.`,
      );
    }
    byHash.set(hash, catalogIndex);
  }
  return byHash;
}

async function main() {
  const databaseUrl = flags.dev
    ? postgresUrl(process.env.DATABASE_URL, "DATABASE_URL is not set in .env.local.")
    : postgresUrl(flags["database-url"], "Pass --database-url for production.");
  const catalogRoot = path.resolve(PUBLIC_CATALOG_DIR);
  const byHash = await catalogIndexesByHash(catalogRoot);
  const sqlClient = postgres(databaseUrl, { max: 1 });
  const db = drizzle(sqlClient);

  try {
    const rows = await db
      .select({
        id: stills.id,
        catalogIndex: stills.catalogIndex,
        imageUrl: stills.imageUrl,
        contentHash: stills.contentHash,
      })
      .from(stills);

    let updated = 0;
    let unchanged = 0;
    for (const row of rows) {
      const fromUrl = catalogIndexFromImageUrl(row.imageUrl);
      const fromHash = row.contentHash ? byHash.get(row.contentHash) : undefined;
      const catalogIndex = fromUrl ?? fromHash;
      if (catalogIndex === undefined || catalogIndex === null) {
        throw new Error(
          `Could not determine catalog index for still ${row.id} (${row.imageUrl}).`,
        );
      }
      if (fromUrl !== null && fromHash !== undefined && fromUrl !== fromHash) {
        throw new Error(
          `Still ${row.id} URL index ${fromUrl} does not match file hash index ${fromHash}.`,
        );
      }
      if (row.catalogIndex === catalogIndex) {
        unchanged += 1;
        continue;
      }
      if (row.catalogIndex !== null) {
        throw new Error(
          `Still ${row.id} already has catalog index ${row.catalogIndex}, not ${catalogIndex}.`,
        );
      }
      await db
        .update(stills)
        .set({ catalogIndex })
        .where(eq(stills.id, row.id));
      updated += 1;
      console.log(
        `Set ${row.id} to ${String(catalogIndex).padStart(5, "0")}.`,
      );
    }

    const filled = await db
      .select({ catalogIndex: stills.catalogIndex })
      .from(stills);
    const indexes = filled
      .map((row) => row.catalogIndex)
      .filter((value): value is number => value !== null)
      .sort((a, b) => a - b);
    if (indexes.length !== filled.length) {
      throw new Error("Some stills still have no catalog index.");
    }
    for (let i = 0; i < indexes.length; i++) {
      if (indexes[i] !== i + 1) {
        throw new Error(
          `Catalog indexes must be contiguous from 1. Found ${indexes.join(", ")}.`,
        );
      }
    }
    console.log(
      `Backfilled ${updated}, already set ${unchanged}, catalog size ${indexes.length}.`,
    );
  } finally {
    await sqlClient.end();
  }
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
