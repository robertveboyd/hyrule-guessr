import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const source = readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), "home-modes.tsx"),
  "utf8",
);

describe("HomeFrame", () => {
  it("always reserves the status line so mode panels keep their size", () => {
    const frame = source.slice(
      source.indexOf("export function HomeFrame"),
      source.indexOf("export function ModePanel"),
    );
    expect(frame).toContain("<StatusLine tone={statusTone}>{status}</StatusLine>");
    expect(frame).not.toContain("{status ? (");
    expect(frame).toContain("mx-auto mt-2 flex w-full max-w-5xl");
    expect(frame).not.toContain('status ? "mt-2"');
  });

  it("gives mode panels a zero flex basis so extra copy cannot resize them", () => {
    const panel = source.slice(source.indexOf("export function ModePanel"));
    expect(panel).toContain("flex-[1_1_0px]");
    expect(panel).not.toContain("min-h-52 flex-1 flex-col");
  });
});
