import { describe, expect, it } from "vitest";
import { fighter } from "../src/game/simulation/battle";
import { Express, branchState } from "../src/game/simulation/express";
import type { Split } from "../src/game/simulation/junction";
import { plainRoad, Racecraft } from "../src/game/simulation/racecraft";

const split: Split = { start: 100, end: 200, length: 50, side: -1 };
const laps = 300, dt = 1 / 60;
const line = Array.from({ length: 100 }, (_, x) => ({ x: x * 3, z: 0 }));
function command() {
  return {
    ...branchState(), lane: -7.6, target: -7.6, lateralSpeed: 0, steer: 0, decision: 0,
    tactic: "line", limit: Infinity, cruise: 26,
  };
}
const entry = { driver: 0, kart: 0 };
const rival = { speed: 25, baseSpeed: 25, surface: { mode: "road", boost: 0 } };
const rider = (distance: number, lane: number, service = false) =>
  Object.assign(fighter(90), { distance, lane, service });

describe("rival express lane", () => {
  it("preserves fractional travel at both seams and counts unwrapped progress once", () => {
    const ex = new Express([split], laps);
    const c = command();
    c.approach = true;
    expect(ex.advance(c, 399.75, 0.5, 0)).toBeCloseTo(400.5);
    expect(c.service).toBe(true);
    expect(c.lane).toBeCloseTo(0);
    expect(c.cuts).toBe(1);
    expect(c.lastCut).toBe(1);
    expect(ex.advance(c, 400.5, 49.5, 0)).toBeCloseTo(499.5);
    expect(ex.advance(c, 499.5, 0.5, 0)).toBeCloseTo(500.25);
    expect(c.service).toBe(false);
    expect(c.lane).toBeCloseTo(-7.6);
    expect(ex.advance(c, 500.25, 0.25, 0)).toBeCloseTo(500.5);
  });

  it("rejects a pushed or blocked entrance and cannot enter halfway down the fork", () => {
    const ex = new Express([split], laps);
    const c = command();
    c.approach = true;
    expect(ex.advance(c, 99.9, 0.4, 1.7)).toBeCloseTo(100.3);
    expect(c.service).toBe(false);
    c.approach = true;
    expect(ex.advance(c, 105, 0.4, 0)).toBeCloseTo(105.4);
    const pack = [rider(101, 0, true), rider(99.9, -7.6)];
    ex.approach(c, pack, 1, 0, 25, 5, [c]);
    expect(c.clear).toBe(false);
    expect(ex.advance(c, 99.9, 0.4, 0)).toBeCloseTo(100.3);
    expect(c.cuts).toBe(0);
  });

  it("slows for traffic at the merge without jumping the branch boundary", () => {
    const ex = new Express([split], laps), c = command();
    c.service = true;
    c.lane = 1;
    const pack = [rider(190, -7.6), rider(180, 1, true)];
    ex.drive(c, pack, [24, 24], 1, dt);
    expect(c.tactic).toBe("merge");
    expect(c.limit).toBeLessThan(24);
    expect(c.target).toBe(0);
    expect(c.lane).toBeGreaterThan(0.9);
    pack[0].lane = 1;
    ex.drive(c, pack, [24, 24], 1, dt);
    expect(c.limit).toBe(24);
    pack[1].phase = 1;
    ex.drive(c, pack, [24, 24], 1, dt);
    expect(c.limit).toBe(Infinity);
  });

  it("tapers a hit offset while both sides of the merge change lateral axes", () => {
    const race = new Racecraft([entry], laps, plainRoad(24, [split]), line, []);
    const pack = [rider(270, 0), rider(199.7, 0, true)];
    const bot = race.commands[0];
    Object.assign(bot, { lane: 0, service: true, lastCut: 0 });
    race.tick(dt, pack, [rival], 25, 0, false);
    const d = race.advance(0, 199.7, 0.4, 3.4);
    expect(bot.service).toBe(false);
    expect(Math.abs(bot.lane + 3.4 + 7.6)).toBeLessThan(0.06);
    Object.assign(pack[1], { service: false, lane: bot.lane + 3.4, distance: d });
    race.tick(dt, pack, [rival], 25, 0, false);
    race.advance(0, d, 0.4, 3.3);
    expect(Math.abs(bot.lane + 3.3 + 7.6)).toBeLessThan(0.2);
  });

  it("reserves opposite space for a slow kart on the same branch", () => {
    const ex = new Express([split], laps), c = command();
    c.service = true;
    c.lane = -1.9;
    const pack = [rider(120, -1.7, true), rider(110, -1.9, true)];
    ex.drive(c, pack, [9, 24], 1, dt);
    expect(c.target).toBeGreaterThan(0);
    expect(c.limit).toBeLessThan(24);
    expect(Math.abs(c.lane + 1.9)).toBeLessThan(0.1);
  });

  it("gives the left racer first choice and rotates priority over the three laps", () => {
    const ex = new Express([split], laps);
    const pack = [rider(240, 0), rider(28, -2), rider(24, -6.8)];
    const plans = [command(), command()];
    ex.approach(plans[0], pack, 1, 0, 25, 5, plans);
    ex.approach(plans[1], pack, 2, 0, 25, 5, plans);
    expect(plans[0].approach).toBe(false);
    expect(plans[1].approach).toBe(true);
    ex.advance(plans[1], 99.9, 0.4, 0);
    ex.advance(plans[1], 199.9, 0.4, 0);
    pack[2].distance += laps;
    ex.approach(plans[1], pack, 2, 1, 25, 5, plans);
    expect(plans[1].approach).toBe(false);
  });

  it("restores main-track targeting and clears reservations when the race resets", () => {
    const race = new Racecraft([entry], laps, plainRoad(24, [split]), line, []);
    const pack = [rider(270, 0), rider(30, -7.5)];
    race.tick(dt, pack, [rival], 25, 0, false);
    const c = race.commands[0];
    expect(c.approach).toBe(true);
    race.advance(0, 99.9, 0.3);
    expect(c.service).toBe(true);
    race.reset();
    expect(c.cuts).toBe(0);
    expect(c.service).toBe(false);
    expect(c.lane).toBe(-7.5);
    race.tick(dt, pack, [rival], 25, 0, false);
    expect(c.approach).toBe(true);
  });

  it("mirrors every rule for a branch on the right", () => {
    const ex = new Express([{ ...split, side: 1 }], laps), c = command();
    Object.assign(c, { lane: 6.8, target: 6.8 });
    expect(ex.approach(c, [rider(240, 0), rider(24, 6.8)], 1, 0, 25, 5, [c])).toBe(7.6);
    expect(c.approach).toBe(true);
    c.lane = 7.6;
    ex.advance(c, 99.9, 0.4, 0);
    expect(c).toMatchObject({ service: true, lane: 0, cuts: 1 });
    ex.advance(c, 199.9, 0.4, 0);
    expect(c).toMatchObject({ service: false, lane: 7.6 });
  });

  it("stays out of a branch that is shut on this lap and never takes two in a row", () => {
    const two: Split[] = [{ ...split, laps: [2] }, { ...split, start: 220, end: 280 }];
    const ex = new Express(two, laps);
    const near = (distance: number) => [rider(distance + 200, 0), rider(distance, -6.8)];
    const c = command();
    ex.approach(c, near(24), 1, 0, 25, 5, [c]);
    expect(c.approach).toBe(false);
    ex.approach(c, near(324), 1, 1, 25, 5, [c]);
    expect(c.approach).toBe(true);
    ex.advance(c, 399.9, 0.4, 0);
    ex.advance(c, 499.9, 0.4, 0);
    expect(c).toMatchObject({ service: false, cuts: 1 });
    ex.approach(c, near(470 - 14), 1, 1, 25, 5, [c]);
    expect(c.approach).toBe(false);
  });
});
