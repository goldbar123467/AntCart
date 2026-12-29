import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { drivers, chassis, circuits } from "../src/game/simulation/roster";
import { tickets, patch, ticketMap, trace } from "../src/ui/screens/stamps";

describe("Tab 13 route tickets", () => {
  it.each(circuits)("traces the exported $id circuit and its branches", ({ id }) => {
    const { length, forks } = JSON.parse(
      readFileSync(resolve(import.meta.dirname, "../public/assets/maps", id + ".json"), "utf8"),
    ) as { length: number; forks: unknown[] };
    const stamp = trace(id);
    expect(Math.abs(stamp.length - length)).toBeLessThan(3);
    expect(stamp.cuts).toHaveLength(forks.length);
    const drawn = ticketMap(id);
    expect(drawn).toContain(stamp.start + stamp.road);
    for (const cut of stamp.cuts) expect(drawn).toContain(cut);
    // Everything has to land inside the 112 by 78 stamp.
    const pairs = [stamp.start, stamp.road, ...stamp.cuts].join(" ").match(/-?[\d.]+ -?[\d.]+/g)!;
    for (const [x, y] of pairs.map((p) => p.split(" ").map(Number))) {
      expect(x).toBeGreaterThan(3);
      expect(x).toBeLessThan(109);
      expect(y).toBeGreaterThan(3);
      expect(y).toBeLessThan(75);
    }
    expect(tickets[id].tip.length).toBeGreaterThan(10);
  });
  it("prints a distinct mask or side profile for every available part", () => {
    const glyphs = [...drivers.map((_, i) => patch("driver", i)), ...chassis.map((_, i) => patch("kart", i))];
    expect(new Set(glyphs).size).toEqual(drivers.length + chassis.length);
    for (const svg of glyphs) expect(svg).not.toContain("undefined");
  });
});
