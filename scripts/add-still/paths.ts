import path from "node:path";

import {
  CATALOG_INDEX_MAX,
  CATALOG_INDEX_MIN,
} from "../../lib/db/schema/stills";

export const PUBLIC_CATALOG_DIR = "public/catalog";
export const BLOB_STILLS_PREFIX = "stills";

const CATALOG_FILE = /^(\d{5})\.(jpg|jpeg|png)$/i;

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png"]);

export function catalogIndexFromFile(file: string): number {
  const base = path.basename(file);
  const match = CATALOG_FILE.exec(base);
  if (!match?.[1]) {
    throw new Error(
      "Still filename must be 00001.jpg, 00002.jpg, and so on.",
    );
  }
  const catalogIndex = Number(match[1]);
  if (catalogIndex < CATALOG_INDEX_MIN || catalogIndex > CATALOG_INDEX_MAX) {
    throw new Error(
      `Catalog index must be between ${CATALOG_INDEX_MIN} and ${CATALOG_INDEX_MAX}.`,
    );
  }
  return catalogIndex;
}

export function catalogImageUrl(file: string, catalogRoot: string): string {
  const resolvedFile = path.resolve(file);
  const resolvedRoot = path.resolve(catalogRoot);
  const relative = path.relative(resolvedRoot, resolvedFile);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("File must be inside public/catalog/.");
  }
  return `/catalog/${relative.split(path.sep).join("/")}`;
}

export function normalizeImageExt(file: string): ".jpg" | ".png" {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return ".jpg";
  if (ext === ".png") return ".png";
  throw new Error("Still must be a .jpg or .png file.");
}

export function isAllowedImageFile(file: string): boolean {
  return IMAGE_EXT.has(path.extname(file).toLowerCase());
}

export function blobStillPathname(hash: string, ext: ".jpg" | ".png"): string {
  return `${BLOB_STILLS_PREFIX}/${hash}${ext}`;
}

export function contentTypeForExt(ext: ".jpg" | ".png"): string {
  return ext === ".png" ? "image/png" : "image/jpeg";
}
