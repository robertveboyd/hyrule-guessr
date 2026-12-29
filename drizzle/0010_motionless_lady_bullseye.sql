ALTER TABLE "stills" ADD COLUMN "catalog_index" integer;--> statement-breakpoint
UPDATE "stills"
SET "catalog_index" = CAST(substring("image_url" from '/catalog/([0-9]{5})\.(jpg|jpeg|png)$') AS integer)
WHERE "catalog_index" IS NULL
  AND "image_url" ~ '^/catalog/[0-9]{5}\.(jpg|jpeg|png)$';--> statement-breakpoint
ALTER TABLE "stills" ADD CONSTRAINT "stills_catalog_index_unique" UNIQUE("catalog_index");--> statement-breakpoint
ALTER TABLE "stills" ADD CONSTRAINT "stills_catalog_index_check" CHECK ("stills"."catalog_index" >= 1 AND "stills"."catalog_index" <= 95538);