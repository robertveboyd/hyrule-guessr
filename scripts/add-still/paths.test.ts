import { describe, expect, it } from "vitest";
import path from "node:path";

import {
  blobStillPathname,
  catalogImageUrl,
  catalogIndexFromFile,
  normalizeImageExt,
} from "./paths";

describe("catalogIndexFromFile", () => {
  it("reads the 5-digit catalog number from the filename", () => {
    expect(catalogIndexFromFile("public/catalog/00001.jpg")).toBe(1);
    expect(catalogIndexFromFile("00006.PNG")).toBe(6);
  });

  it("rejects names that are not sequential catalog files", () => {
    expect(() => catalogIndexFromFile("kakariko.jpg")).toThrow(
      "Still filename must be 00001.jpg, 00002.jpg, and so on.",
    );
    expect(() => catalogIndexFromFile("00000.jpg")).toThrow(
      "Catalog index must be between 1 and 95538.",
    );
  });
});

describe("catalogImageUrl", () => {
  const root = path.join("/repo", "public", "catalog");

  it("maps a file under public/catalog to a site path", () => {
    expect(catalogImageUrl(path.join(root, "kakariko.jpg"), root)).toBe(
      "/catalog/kakariko.jpg",
    );
  });

  it("rejects a file outside public/catalog", () => {
    expect(() =>
      catalogImageUrl(path.join("/repo", "secret.jpg"), root),
    ).toThrow("File must be inside public/catalog/.");
  });
});

describe("normalizeImageExt", () => {
  it("treats jpeg as jpg for Blob pathnames", () => {
    expect(normalizeImageExt("shot.JPEG")).toBe(".jpg");
    expect(normalizeImageExt("shot.png")).toBe(".png");
  });
});

describe("blobStillPathname", () => {
  it("uses stills/<content-hash>.ext with no coordinates", () => {
    const hash = "a".repeat(64);
    expect(blobStillPathname(hash, ".jpg")).toBe(`stills/${hash}.jpg`);
    expect(blobStillPathname(hash, ".jpg")).not.toMatch(/-?\d+\.\d+/);
  });
});
