DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "stills" WHERE "catalog_index" IS NULL) THEN
    RAISE EXCEPTION 'Backfill stills.catalog_index before requiring it. Local rows can use /catalog/00001.jpg URLs; production rows need pnpm catalog:backfill-index.';
  END IF;
END $$;--> statement-breakpoint
ALTER TABLE "stills" ALTER COLUMN "catalog_index" SET NOT NULL;