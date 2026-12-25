import { describe, expect, it } from "vitest";

import { createFlightState, updateFlight, type FlightInput } from "../src/game/simulation/flight";

const coast: FlightInput = {
  mode: "air", progress: 0, speed: 32, length: 120, floor: 11, pitch: 0, steer: 0,
};
const tick = 1 / 60;

function run(input: FlightInput, count: number) {
  const s = createFlightState();
  for (let i = 0; i < count; ++i) updateFlight(s, tick, input);
  return s;
}

describe("route-relative flight", () => {
  it("extends and folds over fifteen 60 Hz ticks, reversing without popping", () => {
    const s = run(coast, 7);
    expect(s.wing).toBeCloseTo(7 / 15);
    updateFlight(s, tick, { ...coast, mode: "road" });
    expect(s.wing).toBeCloseTo(6 / 15);
    for (let i = 0; i < 9; i++) updateFlight(s, tick, coast);
    expect(s.wing).toBe(1);
    for (let i = 0; i < 14; i++) updateFlight(s, tick, { ...coast, mode: "road" });
    expect(s.wing).toBeCloseTo(1 / 15);
    updateFlight(s, tick, { ...coast, mode: "road" });
    expect(s.wing).toBe(0);
  });

  it("trades climb for speed and loses projected lift when banked", () => {
    const level = run(coast, 90);
    const climb = run({ ...coast, pitch: -1 }, 90);
    const dive = run({ ...coast, pitch: 1 }, 90);
    const turn = run({ ...coast, steer: -1 }, 90);
    expect(climb.lift).toBeGreaterThan(level.lift + 2);
    expect(dive.lift).toBeLessThan(level.lift);
    expect(dive.speedCapDelta).toBeGreaterThan(2);
    expect(climb.speedCapDelta).toBeLessThan(-2);
    expect(turn.bank).toBeLessThan(-0.5);
    expect(turn.lift).toBeLessThan(level.lift);
    expect(turn.turnScale).toBeGreaterThan(1);
    expect(run({ ...coast, speed: 38 }, 90).lift).toBeGreaterThan(level.lift);
  });

  it("a single updraft supplies sustained clearance without stacking while held", () => {
    const single = run(coast, 50);
    const held = run(coast, 50);
    const normal = run(coast, 110);
    for (let i = 0; i < 60; ++i) {
      updateFlight(single, tick, { ...coast, updraft: i === 0 });
      updateFlight(held, tick, { ...coast, updraft: true });
    }
    expect(single.lift - normal.lift).toBeGreaterThan(2.9);
    expect(single.lift - normal.lift).toBeLessThan(3.7);
    expect(single.lift).toBeCloseTo(held.lift);
  });

  it.each([[105, 42], [116, 27], [126, 35], [160, 27]])(
    "flares onto the alternate deck over %d m at %d m/s and rewards only once", (length, speed) => {
      const s = createFlightState();
      const ticks = Math.ceil(length / speed / tick);
      for (let i = 0; i <= ticks; i++) {
        const p = i / ticks;
        const floor = 11 + 8 * p + 12 * Math.sin(p * Math.PI);
        updateFlight(s, tick, { ...coast, floor, length, speed, progress: p, landingHeight: 19, updraft: i === 35 });
        expect(s.height).toBeGreaterThanOrEqual(floor);
        if (i === ticks - 1) expect(s.lift).toBeLessThan(0.03);
      }
      expect(s.height).toBeCloseTo(19);
      expect(s.landed).toBe(true);
      expect(s.landing).toBe("clean");
      expect(s.boost).toBeGreaterThan(0);
      updateFlight(s, tick, { ...coast, mode: "road", floor: 19 });
      expect(s.landed).toBe(false);
      expect(s.boost).toBe(0);
    },
  );

  it("a hard nose-first landing loses speed even without an exact last sample", () => {
    const s = run({ ...coast, pitch: 1 }, 90);
    updateFlight(s, tick, { ...coast, mode: "road" });
    expect(s.landing).toBe("hard");
    expect(s.boost).toBe(0);
    expect(s.speedDelta).toBeLessThan(-2);
    expect(s.height).toBe(coast.floor);
  });

  it("keeps a smooth altitude and speed exchange at 30, 60 and 120 Hz", () => {
    const sample = (fps: number) => {
      const s = createFlightState();
      let speed = 34;
      for (let i = 0; i < fps * 2; ++i) {
        updateFlight(s, 1 / fps, { ...coast, speed, pitch: -0.65 });
        speed += s.speedDelta;
      }
      return [s.lift, speed];
    };
    const baseline = sample(120);
    for (const fps of [30, 60]) {
      const result = sample(fps);
      expect(Math.abs(baseline[0] - result[0])).toBeLessThan(0.01);
      expect(result[1]).toBeCloseTo(baseline[1], 5);
    }
  });
});

describe("water suspension", () => {
  it("snaps out the propeller, carries heavier drift and settles after leaving", () => {
    const s = run({ ...coast, mode: "water", drift: true, steer: 1 }, 6);
    expect(s.prop).toBe(1);
    expect(s.gripScale).toBeLessThan(0.7);
    expect(s.driftScale).toBeGreaterThan(1.3);
    expect(s.lift).toBeGreaterThan(0);
    for (let i = 0; i < 90; ++i) updateFlight(s, tick, { ...coast, mode: "road" });
    expect(s.lift).toBe(0);
    expect(s.prop).toBe(0);
    expect(s.driftScale).toBe(1);
    expect(s.gripScale).toBe(1);
  });

  it("a held input produces a single jump, higher and longer underwater", () => {
    function jump(mode: "water" | "road") {
      const s = run({ ...coast, mode }, 80);
      let apex = 0;
      let duration = 0;
      for (let i = 0; i < 180; ++i) {
        updateFlight(s, tick, { ...coast, mode, jump: true });
        apex = Math.max(apex, s.lift);
        if (s.jumping) duration += tick;
      }
      expect(s.jumping).toBe(false);
      return { apex, duration };
    }
    const land = jump("road");
    const water = jump("water");
    expect(water.apex).toBeGreaterThan(land.apex * 2);
    expect(water.duration).toBeGreaterThan(land.duration * 1.6);
  });
});
