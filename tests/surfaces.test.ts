import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { Battle } from "../src/game/simulation/battle";
import {
  readSurfaces,
  newTraversal,
  chooseSurface,
  highApproach,
  moveOnSurface,
  landingBounds,
  mergeRivalLane,
  upperHeight,
} from "../src/game/simulation/surfaces";

describe.each(["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt", "maki"])("%s surface data", (name) => {
  const data = JSON.parse(readFileSync("public/assets/maps/" + name + "/track_data.json", "utf8"));
  const plan = readSurfaces(data, name, data.length, data.width);
  const { flight: f, water: w, highLanding: h } = plan;
  it("publishes finite engine-space transforms, bounds and matching intervals", () => {
    // The widest pair of the grid stands 7.5 m out.
    expect(data.width).toBeGreaterThanOrEqual(20);
    expect(data.width).toBeLessThanOrEqual(28);
    for (const t of [...data.GLIDER_RAMP, ...data.UPDRAFT_RING, ...data.WATER_VOLUME]) {
      const { position, rotation, size } = t.transform;
      for (const v of [position, rotation, size, t.bounds.min, t.bounds.max]) {
        expect(v).toHaveLength(3);
        expect(v.every(Number.isFinite)).toBe(true);
      }
      for (let i = 0; i < 3; i++) {
        expect(size[i]).toBeGreaterThan(0);
        expect(position[i]).toBeGreaterThanOrEqual(t.bounds.min[i]);
        expect(position[i]).toBeLessThanOrEqual(t.bounds.max[i]);
      }
    }
    expect(() => readSurfaces(data, name, data.length + 1, data.width)).toThrow();
  });
  // A short leap between houses lands in a street and has no second deck.
  const decked = h.raised !== false;
  it.runIf(decked)("directs the stick using the same edges and lift as the high deck", () => {
    const right = h.lane + h.halfWidth;
    const left = h.lane - h.halfWidth;
    expect(highApproach(left - 0.01, 5, 1, h)).toBe("right");
    expect(highApproach(right + 0.01, 5, 1, h)).toBe("left");
    expect(highApproach(left, 1.1, 1, h)).toBe("climb");
    expect(highApproach(left, 1.11, 1, h)).toBe("aligned");
    expect(highApproach(right, 2.54, 0, h)).toBe("climb");
    expect(highApproach(right, 2.55, 0, h)).toBe("aligned");
  });
  it("has one launch, clean touchdown, splash, exit impulse and emergence per lap", () => {
    const s = newTraversal();
    let boosts = 0;
    for (let d = 0; d < data.length; d += 0.5) {
      chooseSurface(s, plan, d, 0, false, true);
      moveOnSurface(s, plan, 1 / 60, 0, 30, 0, 0, false);
      if (s.clearance < 0 || !Number.isFinite(s.clearance)) throw Error("Invalid deck clearance at " + d);
      if (s.exit) {
        boosts++;
        expect(s.motion.jumping).toBe(true);
      }
      if (s.motion.landed) expect(s.boost).toBeCloseTo(0.62);
    }
    expect([s.flights, s.clean, s.landings, s.dips, s.exits, boosts]).toEqual([1, 1, 1, 1, 1, 1]);
    expect(s.mode).toBe("road");
  });
  it.runIf(decked)("lets an overtaking rival rejoin without snapping sideways off either deck", () => {
    for (const upper of [true, false]) {
      const s = newTraversal();
      const dt = 1 / 60;
      let lane = upper ? h.lane : 0;
      const target = upper ? -5 : 7;
      for (let d = h.end - 12; d < h.end + 52; d += 44.2 * dt) {
        s.d = d;
        s.upper = upper && d < h.end;
        const { min, max } = landingBounds(s, plan, 1.08 - data.width / 2, data.width / 2 - 1.08);
        const next = Math.max(min, Math.min(max, mergeRivalLane(lane, target, dt)));
        expect(Math.abs(next - lane)).toBeLessThanOrEqual(10 * dt + 1e-8);
        lane = next;
      }
      expect(lane).toBeCloseTo(target);
    }
  });
  it("rejects triggers on another branch, and low approaches clear the overhang", () => {
    const s = newTraversal();
    for (const d of [f.start, w.start]) {
      chooseSurface(s, plan, d, 0, true, true);
      expect(s.mode).toBe("road");
    }
    for (let d = f.start; d < f.end; d += 0.5) {
      chooseSurface(s, plan, d, h.lane, false, true);
      moveOnSurface(s, plan, 1 / 60, 0, 21, 0, 1, false);
    }
    expect(s.upper).toBe(false);
    if (decked) expect(landingBounds(s, plan, -11, 11).max).toBeLessThan(h.lane - h.halfWidth);
    else expect(landingBounds(s, plan, -11, 11)).toEqual({ min: -11, max: 11 });
  });
  if (decked) it.each([true, false])("reserves the right-hand roof, merging back smoothly. Clean landing %s", (clean) => {
    const s = newTraversal();
    for (let d = f.start; d < f.end; d += 0.5) {
      chooseSurface(s, plan, d, h.lane, false, true);
      moveOnSurface(s, plan, 1 / 60, 0, 34, 0, clean && d > f.end - 22 ? 0 : -1, false);
    }
    expect(s.upperCount).toBe(1);
    expect(upperHeight(s, plan, f.end)).toBeCloseTo(5.2);
    expect(upperHeight(s, plan, h.end - 0.01)).toBeCloseTo(0);
    expect(landingBounds(s, plan, -11, 11).min).toBeGreaterThan(h.lane - h.halfWidth);
    chooseSurface(s, plan, f.end, h.lane, false, true);
    moveOnSurface(s, plan, 1 / 60, 0, 34, 0, 0, false);
    expect(s.boost).toBeCloseTo(clean ? 1.65 : 0);
  });
});
it("separates racers and slicks on different decks and preserves airborne inventory", () => {
  const b = new Battle([100, 100], 1200, () => {});
  const [a, r] = b.riders;
  a.airborne = true;
  expect(b.fire(0, 2)).toBe(false);
  a.airborne = false;
  a.deck = a.lift = 5.2;
  r.distance = -2;
  b.fire(0, 2);
  b.tick(0.01);
  expect(r.spin).toBe(0);
  expect(r.push).toBe(0);
  r.lift = 5.2;
  b.tick(0.01);
  expect(r.spin).toBeGreaterThan(0);
});

it("pops over the lip out of the water instead of stopping dead against it", () => {
  const data = JSON.parse(readFileSync("public/assets/maps/tokyo/track_data.json", "utf8"));
  const plan = readSurfaces(data, "tokyo", data.length, data.width),
    { water } = plan;
  const s = newTraversal();
  const speed = 34,
    dt = 1 / 60;
  // A road that climbs at 20 m/s for the last 20 m and is flat from there.
  const road = (d: number) => Math.min(0, ((d - water.end) * 20) / speed);
  let before = 0,
    slowest = Infinity;
  for (let d = water.end - 20; d < water.end + 6; d += speed * dt) {
    chooseSurface(s, plan, d, 0, false, true);
    moveOnSurface(s, plan, dt, road(d), speed, 0, 0, false);
    const rise = (s.motion.height - before) / dt;
    before = s.motion.height;
    if (d > water.end) slowest = Math.min(slowest, rise);
  }
  expect(slowest).toBeGreaterThan(1);
});
