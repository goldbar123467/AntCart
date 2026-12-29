import { describe, expect, it } from "vitest";
import { items, respawnSeconds } from "../src/game/simulation/battle";
import {
  brace,
  clack,
  eager,
  farScale,
  gather,
  gatherSeconds,
  hop,
  hopPeriod,
  passing,
  wreckage,
  prize,
  prizeFlips,
  prizeSeconds,
  shaft,
  shatter,
  shatterSeconds,
  winks,
  type Pieces,
} from "../src/render/boxMotion";

const pieces = (): Pieces => ({ size: 1, travel: 0, drop: 0, tumble: 0, piece: 1, flash: 0, star: 0 });
const jump = () => ({ lift: 0, squash: 1, turn: 0 });
const token = () => ({ size: 0, face: 1, flips: 0, done: false, out: 0 });

describe("a row of mystery boxes at rest", () => {
  it("hops without a jump in height, shape or turn at any refresh rate", () => {
    const a = jump(),
      b = jump();
    let lift = 0,
      squash = 0,
      fastest = 0,
      slowest = 0;
    for (let slot = 0; slot < 7; slot++) {
      hop(-2.5, slot, a);
      for (let t = -2.5; t < 9; t += 1 / 240) {
        hop(t, slot, b);
        lift = Math.max(lift, Math.abs(b.lift - a.lift));
        squash = Math.max(squash, Math.abs(b.squash - a.squash));
        fastest = Math.max(fastest, b.turn - a.turn);
        slowest = Math.min(slowest, b.turn - a.turn);
        Object.assign(a, b);
      }
    }
    expect(lift).toBeLessThan(0.03);
    expect(squash).toBeLessThan(0.04);
    expect(fastest).toBeLessThan(0.03);
    expect(slowest).toBeGreaterThan(-1e-9);
  });
  it("ducks before it leaves the pad and stays on the pad the rest of the time", () => {
    const h = jump();
    let lowest = 1,
      highest = 0,
      grounded = 0;
    const n = 1000;
    for (let i = 0; i < n; i++) {
      hop((i / n) * hopPeriod, 0, h);
      if (h.lift === 0) grounded++;
      if (highest === 0) lowest = Math.min(lowest, h.squash);
      highest = Math.max(highest, h.lift);
      expect(h.lift).toBeGreaterThanOrEqual(0);
    }
    expect(lowest).toBeLessThan(0.85);
    expect(highest).toBeCloseTo(0.5, 2);
    expect(grounded / n).toBeGreaterThan(0.6);
  });
  it("ripples: the next box repeats its neighbour a little later", () => {
    const a = jump(),
      b = jump();
    hop(0.3, 0, a);
    hop(0.3 + 3 * 0.115, 3, b);
    expect(b.lift).toBeCloseTo(a.lift, 9);
    hop(0.3, 3, b);
    expect(b.lift).not.toBeCloseTo(a.lift, 2);
  });
});

describe("distance", () => {
  it("never makes a box look smaller while the player drives toward it", () => {
    let last = 0;
    for (let d = 150; d >= 6; d -= 0.5) {
      const apparent = farScale(d) / d;
      expect(apparent).toBeGreaterThan(last);
      last = apparent;
    }
    expect(farScale(10)).toBe(1);
  });
  it("drops the shaft before it could cover the road, and a missed box before the lens", () => {
    expect(shaft(60)).toBe(1);
    expect(shaft(18)).toBe(0);
    expect(passing(2.5)).toBe(0);
    expect(passing(8)).toBe(1);
  });
  it("keeps the pieces of a broken box out of the lens", () => {
    // The player's kart is about five and a half metres ahead of the camera.
    expect(wreckage(5.5)).toBeGreaterThan(0.3);
    expect(wreckage(5.5)).toBeLessThan(0.6);
    expect(wreckage(2)).toBe(0);
    expect(wreckage(12)).toBe(1);
  });
  it("braces only the box in the player's way", () => {
    expect(brace(3, 0)).toBeGreaterThan(0.9);
    expect(brace(3, 3)).toBe(0);
    expect(brace(12, 0)).toBe(0);
    expect(brace(-3, 0)).toBe(0);
    expect(eager(10, 0)).toBeGreaterThan(eager(10, 6));
    expect(eager(40, 0)).toBe(0);
  });
});

describe("a pickup", () => {
  it("prints white first, then flies apart and is gone in time", () => {
    const p = pieces();
    shatter(0.02, false, p);
    expect(p.flash).toBe(1);
    expect(p.travel).toBe(0);
    shatter(0.2, false, p);
    expect(p.flash).toBe(0);
    expect(p.travel).toBeGreaterThan(1.5);
    shatter(shatterSeconds, false, p);
    expect(p.piece).toBeCloseTo(0, 9);
    expect(p.star).toBeCloseTo(0, 9);
  });
  it("shows the item before the flips end and then holds it", () => {
    const t = token();
    let named = Infinity;
    for (let age = 0; age < prizeSeconds - 0.01; age += 1 / 240) {
      prize(age, t);
      expect(t.size).toBeGreaterThan(0);
      if (t.flips === prizeFlips) named = Math.min(named, age);
      else expect(age).toBeLessThan(0.42);
    }
    expect(named).toBeLessThan(0.36);
    expect(prize(prizeSeconds, t).size).toBe(0);
    expect(prize(-0.01, t).size).toBe(0);
  });
});

describe("the return", () => {
  it("fits between the wreck and the respawn", () => {
    expect(shatterSeconds + gatherSeconds).toBeLessThan(respawnSeconds);
  });
  it("is whole exactly when the box can be taken, and not before", () => {
    const p = pieces(),
      q = pieces();
    gather(gatherSeconds, false, p);
    expect(p.piece).toBeCloseTo(0, 9);
    gather(0.12, false, p);
    expect(p.travel).toBeGreaterThan(0.4);
    gather(0, false, p);
    clack(0, false, q);
    for (const key of ["size", "travel", "drop", "tumble", "piece", "flash", "star"] as const)
      expect(p[key]).toBeCloseTo(q[key], 9);
    clack(0.7001, false, q);
    expect(q.size).toBe(1);
  });
});

describe("reduced motion", () => {
  it("comes and goes by size alone: nothing flies, tumbles or flashes", () => {
    const p = pieces();
    for (let t = 0; t < 1; t += 0.01) {
      for (const move of [shatter, gather, clack]) {
        move(t, true, p);
        expect([p.travel, p.drop, p.tumble, p.star, p.flash]).toEqual([0, 0, 0, 0, 0]);
      }
    }
    expect(shatter(0.2, true, p).size).toBeCloseTo(0, 9);
  });
});

describe("the ant on the box", () => {
  it("watches with both eyes, winks now and then, and always when somebody is close", () => {
    let shut = 0;
    for (let i = 0; i < 6000; i++) if (winks(i / 60, 2, 0)) shut++;
    expect(shut / 6000).toBeGreaterThan(0.04);
    expect(shut / 6000).toBeLessThan(0.1);
    const near = eager(12, 0.5),
      far = eager(40, 0);
    for (let i = 0; i < 600; i++) expect(winks(i / 60, 4, near)).toBe(true);
    expect(far).toBe(0);
    // Seven boxes in a row never all wink at the same time by themselves.
    for (let i = 0; i < 6000; i++)
      expect([0, 1, 2, 3, 4, 5, 6].filter((slot) => winks(i / 60, slot, 0)).length).toBeLessThan(3);
  });
  it("keeps a cell of the sheet free for the wink beside the items", () => {
    expect(items.length).toBeLessThanOrEqual(6);
  });
});
