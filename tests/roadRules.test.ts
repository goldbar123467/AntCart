import { describe, expect, it } from "vitest";
import { eased, flowing } from "../src/render/courses/ease";
import { Storyline } from "../src/game/simulation/storyline";
import { splitAt } from "../src/game/simulation/junction";
import { moveOnSurface, newTraversal, type SurfacePlan } from "../src/game/simulation/surfaces";

const plan: SurfacePlan = {
  flight: { ramp: 900, start: 920, end: 1000 },
  water: { start: 1100, end: 1200, surface: 0, exitRamp: 1180 },
  rings: [],
  highLanding: { lane: 6.5, halfWidth: 4, end: 1050 },
};
/** Drives over a height profile and reports the flight it causes. */
function drive(height: (d: number) => number, speed: number, voids?: SurfacePlan["voids"]) {
  const s = newTraversal(),
    dt = 1 / 60;
  let lift = 0,
    hang = 0,
    touches = 0;
  for (let d = 0; d < 200; d += speed * dt) {
    s.mode = "road";
    s.d = d;
    moveOnSurface(s, { ...plan, voids }, dt, height(d), speed, 0, 0, false);
    lift = Math.max(lift, s.motion.lift);
    if (s.touch) {
      touches++;
      hang = Math.max(hang, s.touch);
    }
  }
  return { lift, hang, touches, end: s.motion };
}

describe("crests and drops", () => {
  const ledge = flowing([[0, 0], [60, 0], [80, 4], [84, 4], [92, 0], [200, 0]]);
  it("throws a fast kart off a ledge and lands it once", () => {
    const { lift, hang, touches, end } = drive(ledge, 28);
    expect(lift).toBeGreaterThan(1);
    expect(hang).toBeGreaterThan(0.5);
    expect(touches).toBe(1);
    expect(end.jumping).toBe(false);
  });
  it("jumps further at speed and lets a slow kart roll over", () => {
    expect(drive(ledge, 40).hang).toBeGreaterThan(drive(ledge, 24).hang);
    expect(drive(ledge, 9).lift).toBeLessThan(0.2);
  });
  it("stays on the ground over gentle hills and small seams", () => {
    expect(drive((d) => 3 * Math.sin(d / 30), 28).lift).toBeLessThan(0.05);
    expect(drive((d) => (d > 90 ? 0.03 : 0), 28).lift).toBeLessThan(0.12);
  });
  it("counts the sail over a gap in the road as one flight", () => {
    const arc = (d: number) => (d > 90 && d < 115 ? 12 * ((d - 90) / 25) * (1 - (d - 90) / 25) : 0);
    const { touches, hang } = drive(arc, 28, [{ start: 90, end: 115, service: false }]);
    expect(touches).toBe(1);
    expect(hang).toBeGreaterThan(0.8);
  });
});

describe("course keys", () => {
  it("runs a climb straight through its middle keys without overshooting", () => {
    const y = flowing([[0, 0], [20, 5], [40, 10], [60, 10], [80, 0]], 100);
    expect(y(20)).toBeCloseTo(5);
    expect((y(21) - y(19)) / 2).toBeGreaterThan(0.2);
    for (let d = 0; d < 100; d++) {
      expect(y(d)).toBeGreaterThanOrEqual(-1e-9);
      expect(y(d)).toBeLessThanOrEqual(10 + 1e-9);
    }
    expect(y(50)).toBeCloseTo(10);
    expect(y(-10)).toBeCloseTo(y(90));
  });
  it("eases widths around the lap seam", () => {
    const keys = [[10, 8, 6], [60, 12, 7]] as const;
    expect(eased(keys, 10, 100, 1)).toBe(8);
    expect(eased(keys, 60, 100, 2)).toBe(7);
    expect(eased(keys, 85, 100, 1)).toBeCloseTo(10);
    expect(eased(keys, -15, 100, 1)).toBeCloseTo(10);
  });
});

it("finds the branch a racer is on from its distance alone", () => {
  const forks = [
    { start: 100, end: 200, length: 60, side: -1 as const },
    { start: 300, end: 380, length: 70, side: 1 as const },
  ];
  expect(splitAt(forks, 150)).toBe(forks[0]);
  expect(splitAt(forks, 202)).toBe(forks[0]);
  expect(splitAt(forks, 298)).toBe(forks[1]);
  expect(splitAt([], 5)).toBeUndefined();
});

it("tells each beat once on its own lap and drops one that was missed", () => {
  const tale = new Storyline(
    [
      { lap: 1, at: 50, say: "one" },
      { lap: 1, at: 300, say: "far" },
      { lap: 2, at: 50, say: "two" },
    ],
    1000,
  );
  expect(tale.tick(0, 40)).toBeUndefined();
  expect(tale.tick(0, 52)).toBe("one");
  expect(tale.tick(0, 53)).toBeUndefined();
  expect(tale.tick(0, 400)).toBeUndefined();
  expect(tale.tick(1, 1051)).toBe("two");
  tale.reset();
  expect(tale.tick(0, 52)).toBe("one");
});

describe("ramps, movers and belts", () => {
  it("throws a kart that crosses the lip, on its lap and in its lanes only", async () => {
    const { chooseSurface } = await import("../src/game/simulation/surfaces");
    const ramps = { ...plan, kickers: [{ at: 60, lane: -4, half: 2.5, up: 7, laps: [2] }] };
    const run = (lane: number, lap: number) => {
      const s = newTraversal();
      s.lap = lap;
      let lift = 0,
        hang = 0;
      for (let d = 1; d < 140; d += 28 / 60) {
        chooseSurface(s, ramps, d, lane, false, true);
        moveOnSurface(s, ramps, 1 / 60, 0, 28, 0, 0, false);
        lift = Math.max(lift, s.motion.height);
        hang = Math.max(hang, s.touch);
      }
      return { lift, hang };
    };
    expect(run(-4, 1).lift).toBeGreaterThan(2);
    expect(run(-4, 1).hang).toBeGreaterThan(0.9);
    expect(run(-4, 0).lift).toBeLessThan(0.05);
    expect(run(3, 1).lift).toBeLessThan(0.05);
  });

  it("moves trouble by the clock and only hits karts that touch it on the ground", async () => {
    const { moverAt, Movers } = await import("../src/game/simulation/movers");
    const { Battle } = await import("../src/game/simulation/battle");
    const cross = { kind: "cross" as const, at: 100, lane: 1, reach: 5, period: 4, radius: 1.5 };
    expect(moverAt(cross, 0).lane).toBeCloseTo(-4);
    expect(moverAt(cross, 2).lane).toBeCloseTo(6);
    expect(moverAt(cross, 4).lane).toBeCloseTo(-4);
    const press = { kind: "stomp" as const, at: 200, lane: 0, period: 3, radius: 2 };
    expect(moverAt(press, 0.4).up).toBe(9);
    expect(moverAt(press, 1.8).up).toBe(0);
    const battle = new Battle([90, 90, 90, 90], 1000, () => {});
    const wild = new Movers([cross, { ...press, laps: [3] }]);
    Object.assign(battle.riders[0], { distance: 1100, lane: -4 });
    Object.assign(battle.riders[1], { distance: 1100, lane: -4, lift: 3 });
    Object.assign(battle.riders[2], { distance: 200, lane: 0 });
    Object.assign(battle.riders[3], { distance: 2200, lane: 0 });
    wild.tick(4, battle);
    expect(battle.riders.map((r) => r.spin > 0)).toEqual([true, false, false, false]);
    expect(wild.hits).toBe(1);
    wild.tick(1.8, battle);
    expect(battle.riders[3].spin).toBeGreaterThan(0);
    expect(battle.riders[2].spin).toBe(0);
  });
});
