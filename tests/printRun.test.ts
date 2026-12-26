import { describe, it, expect } from "vitest";
import { PrintRun, stripStarts, inkRequired, inkHalfWidth, pressLane } from "../src/game/simulation/printRun";
import { TrailRun } from "../src/game/simulation/trailRun";

describe("Three colour press", () => {
  it("awards all three once with identical distances at different speeds", () => {
    for (const step of [0.2, 0.6, 2.5]) {
      const run = new PrintRun();
      for (let lap = 0; lap < 3; lap++) {
        let mask = 0;
        for (let d = 0; d < 305; d += step) {
          const x = pressLane(lap, d < 96 ? 0 : d < 164 ? 1 : 2);
          const gain = run.tick(lap, d, x, true);
          expect(mask & gain).toBe(0);
          mask |= gain;
        }
        expect(mask).toBe(7);
        expect(run.prints).toBe(lap + 1);
        expect(run.coverage).toEqual([inkRequired, inkRequired, inkRequired]);
      }
      run.reset();
      expect([run.prints, run.mask, run.next]).toEqual([0, 0, 0]);
    }
  });

  it("clips diagonal crossings at both edges and discards travel before the ink", () => {
    const r = new PrintRun(),
      middle = pressLane(0, 0);
    r.tick(0, stripStarts[0] - 5, middle - 2 * inkHalfWidth, true);
    r.tick(0, stripStarts[0] + 7, middle + 2 * inkHalfWidth, true);
    expect(r.coverage[0]).toBeCloseTo(4);
    expect(r.mask).toBe(0);
  });

  it("never pays for reversing, spinning, idling or skimming the same patch twice", () => {
    const r = new PrintRun(),
      x = pressLane(0, 0);
    r.tick(0, 41, x, true);
    for (const d of [47, 45, 45, 47, 42, 47]) r.tick(0, d, x, true);
    expect(r.coverage[0]).toBe(5);
    r.tick(0, 63, x, false);
    r.tick(0, 45, x, true);
    r.tick(0, 66, x, true);
    expect(r.mask).toBe(0);
    expect(r.tick(0, 67, x, true)).toBe(1);
    expect(r.tick(0, 80, x, true)).toBe(0);
  });

  it("does not combine partial impressions between laps", () => {
    const r = new PrintRun();
    r.tick(0, 40, -4, true);
    r.tick(0, 60, -4, true);
    r.tick(0, 108, 4, true);
    r.tick(0, 140, 4, true);
    r.tick(0, 230, 0, true);
    expect(r.mask).toBe(3);
    r.tick(1, 0, 0, true);
    expect(r.coverage).toEqual([0, 0, 0]);
    for (let d = 1; d < 245; d++) r.tick(1, d, d > 160 ? 4 : 0, true);
    expect(r.mask).toBe(4);
    expect(r.prints).toBe(0);
    const goal = new TrailRun("press");
    goal.overprint(3);
    goal.overprint(4);
    expect(goal.ready).toBe(false);
    goal.overprint(7);
    expect(goal.ready).toBe(true);
    const roof = new TrailRun("roof");
    roof.overprint(7);
    expect(roof.ready).toBe(false);
  });
});
