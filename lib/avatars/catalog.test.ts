import { describe, expect, it } from "vitest";

import { resolveAvatarId } from "./catalog";

describe("resolveAvatarId", () => {
  it("keeps a known id and falls back to Link", () => {
    expect(resolveAvatarId("urbosa")).toBe("urbosa");
    expect(resolveAvatarId("default")).toBe("link");
    expect(resolveAvatarId(null)).toBe("link");
  });
});
