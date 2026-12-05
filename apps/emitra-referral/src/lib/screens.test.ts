import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SCREENS } from "./screens";

describe("screen registry", () => {
  it("lists all 130 screens with unique ids", () => {
    expect(SCREENS).toHaveLength(130);
    expect(new Set(SCREENS.map((s) => s.id)).size).toBe(130);
  });
  it("has a page for every screen", () => {
    const missing = SCREENS.filter((s) => !existsSync(join(__dirname, "../app", s.route === "/" ? "" : s.route, "page.tsx")));
    expect(missing.map((s) => `${s.id} ${s.route}`)).toEqual([]);
  });
});
