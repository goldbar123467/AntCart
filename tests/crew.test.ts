import { describe, expect, it } from "vitest";
import { Crew, earned, packSlots } from "../src/game/simulation/crew";

const far = 5000;
describe("company on the road", () => {
  it("gives every rival a place, and another one in the next race", () => {
    const speeds = [25, 24.4, 23.8, 23.2, 22.6, 22, 21.4];
    const line = (seed: number) => {
      const crew = new Crew(7, "pro", 0.09, speeds, seed);
      return speeds.map((_, i) => crew.slot(i));
    };
    const all = Array.from({ length: 40 }, (_, seed) => line(seed));
    for (const l of all) expect([...l].sort((a, b) => b - a)).toEqual(packSlots.map((s) => s - 2));
    const first = all.map((l) => l.indexOf(Math.max(...l)));
    expect(new Set(first).size).toBeGreaterThan(2);
    // The quicker half is in front more often.
    expect(first.filter((i) => i < 3).length).toBeGreaterThan(24);
  });
  it("waits a little, hurries more, and gives nothing away at the end", () => {
    const crew = new Crew(7, "rookie", 0.15);
    const slot = crew.slot(0);
    expect(crew.pull(0, slot, far)).toBe(1);
    expect(crew.pull(0, slot + 400, far)).toBeCloseTo(0.85);
    expect(crew.pull(0, slot - 40, far)).toBeCloseTo(1.14);
    expect(crew.pull(0, slot - 400, far)).toBeCloseTo(1.26);
    expect(crew.pull(0, slot - 400, earned - 1)).toBeLessThan(1.1);
  });
  it("boosts at the exit of a bend, after a rest, and only when it wants to get somewhere", () => {
    const crew = new Crew(7, "pro", 0.09);
    const slot = crew.slot(2);
    const drive = (gap: number, chance: boolean, seconds: number, from = 10) => {
      let boosts = 0;
      for (let t = 0; t < seconds; t += 1 / 60) boosts += Number(crew.tick(1 / 60, 2, gap, far, from + t, chance, true));
      return boosts;
    };
    expect(drive(slot - 30, true, 3, 0)).toBe(0);
    expect(drive(slot - 30, false, 6)).toBe(0);
    expect(drive(slot + 5, true, 6)).toBe(0);
    const often = drive(slot - 30, true, 10);
    expect(often).toBeGreaterThan(2);
    expect(often).toBeLessThan(6);
  });
  it("takes a pad unless it is far ahead of its place", () => {
    const crew = new Crew(7, "pro", 0.09);
    expect(crew.pad(3, crew.slot(3) + 30)).toBe(false);
    expect(crew.pad(3, crew.slot(3))).toBe(true);
    expect(crew.turbo[3]).toBeGreaterThan(1);
  });
});
