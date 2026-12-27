import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// A call-out missing from the list still works, but it is painted and uploaded
// in the middle of the race. That is easy to add and hard to notice.
it("prints every call-out behind the loading screen", () => {
  const main = readFileSync("src/main.ts", "utf8");
  const panels = readFileSync("src/render/comicPanels.ts", "utf8");
  const called = main
    .split("\n")
    .filter((line) => line.includes("panels.punch("))
    .flatMap((line) => [...line.matchAll(/"([A-Z][A-Z ]*!+)"/g)].map((m) => m[1]));
  expect(called.length).toBeGreaterThan(20);
  for (const label of called) expect(panels, label).toContain(`["${label}", 0x`);
});
