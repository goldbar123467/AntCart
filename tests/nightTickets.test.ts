import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { drivers, chassis, circuits } from "../src/game/simulation/roster";
import { tickets, patch, ticketMap } from "../src/ui/screens/stamps";

describe("Tab 13 route tickets", () => {
  it.each(circuits)("keeps $id lap distance and start marker aligned to the exported circuit", ({ id }) => {
    const { main, length } = JSON.parse(
      readFileSync(resolve(import.meta.dirname, "../public/assets/maps", id + ".json"), "utf8"),
    ) as {
      length: number;
      main: { x: number; z: number }[];
    };
    const xs = main.map((p) => p.x),
      zs = main.map((p) => p.z);
    const l = Math.min(...xs),
      t = Math.min(...zs);
    const w = Math.max(...xs) - l,
      h = Math.max(...zs) - t;
    const scale = Math.min(100 / w, 66 / h);
    const x = Math.round(56 + (main[0].x - l - w / 2) * scale),
      z = Math.round(39 + (main[0].z - t - h / 2) * scale);
    const stamp = tickets[id];
    expect(stamp.length).toBe(Math.round(length));
    expect(stamp.start).toBe("M" + x + " " + z);
    expect(ticketMap(id)).toContain(stamp.start + stamp.road);
    expect(ticketMap(id)).toContain(stamp.lane);
  });
  it("prints a distinct mask or side profile for every available part", () => {
    const glyphs = [...drivers.map((_, i) => patch("driver", i)), ...chassis.map((_, i) => patch("kart", i))];
    expect(new Set(glyphs).size).toEqual(drivers.length + chassis.length);
    for (const svg of glyphs) expect(svg).not.toContain("undefined");
  });
});
