import { Vector3 } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Battle, kindStart, hopClears } from "../src/game/simulation/battle";
import { mouthLane, type Split } from "../src/game/simulation/junction";

const splits: Split[] = [
  { start: 200, end: 400, length: 100, side: -1 },
  { start: 700, end: 800, length: 60, side: 1 },
];
const forkCenter = -mouthLane;
function duel(a: number, b: number) {
  const game = new Battle([100, 100], 1000, () => {}, splits);
  for (const [i, d] of [a, b].entries()) {
    const service = d % 1000 >= 200 && d % 1000 < 400;
    Object.assign(game.riders[i], { distance: d, lane: service ? 0 : forkCenter, service });
  }
  return game;
}
describe("Item routing at the service lane", () => {
  it.each([0, 1, 2])("locks onto a reachable target across the entrance on lap %i", (lap) => {
    const b = duel(lap * 1000 + 199.5, lap * 1000 + 215);
    b.fire(0, 1);
    expect(b.shots[0]).toMatchObject({ target: 1, service: true, distance: lap * 1000 + 201, lane: 0 });
    for (let i = 0; i < 8; i++) b.tick(1 / 60);
    expect(b.riders[1].spin).toBeGreaterThan(0);
  });
  it("spends the last metre of a shot across the merge only once", () => {
    const b = duel(1380, 1410);
    b.fire(0, 1);
    expect(b.shots[0]).toMatchObject({ distance: 1382, service: true, target: 1 });
    b.tick(10 / 59);
    expect(b.shots[0]).toMatchObject({ distance: 1401, service: false, lane: forkCenter });
    for (let i = 0; i < 10; i++) b.tick(1 / 60);
    expect(b.riders[1].spin).toBeGreaterThan(0);
  });
  it("steers to the actual mouth when a locked rival chooses the cut", () => {
    const b = duel(180, 199);
    b.riders[0].lane = -4;
    b.fire(0, 1);
    Object.assign(b.riders[1], { service: true, distance: 220, lane: 0 });
    for (let i = 0; i < 20; i++) b.tick(1 / 60);
    expect(b.shots[0].service).toBe(true);
    expect(Math.abs(b.shots[0].lane)).toBeLessThan(1);
  });
  it("leaves a missed entrance behind even with a target on the other deck", () => {
    const b = duel(198, 202);
    b.riders[0].lane = 7;
    b.fire(0, 1);
    for (let i = 0; i < 6; i++) b.tick(1 / 60);
    expect(b.shots[0].service).toBe(false);
    expect(b.shots[0].distance).toBeGreaterThan(202);
    expect(b.riders[1].spin).toBe(0);
  });
  it.each([
    [250, 246, true],
    [1202, 1199, false],
  ])("drops a slick two physical metres behind %i", (d, where, service) => {
    const b = duel(Number(d), Number(where));
    b.fire(0, 2);
    expect(b.shots[0]).toMatchObject({ distance: where, service, lane: service ? 0 : forkCenter });
    b.tick(1 / 60);
    expect(b.riders[1].spin).toBeGreaterThan(0);
  });
  it("prevents false locks, pulse, shield and projectile hits through stacked roads", () => {
    const b = duel(255, 256);
    Object.assign(b.riders[0], { service: false, shield: 5 });
    b.fire(0, 1);
    b.fire(0, 3);
    b.fire(1, 1);
    expect(b.shots[0].target).toBe(-1);
    b.tick(0.2);
    expect(b.shots).toHaveLength(3);
    expect(b.riders[1].spin).toBe(0);
    expect(b.riders[0].shield).toBeGreaterThan(0);
  });
});
describe("Seeing a shot coming", () => {
  function chase(gap: number) {
    const events: string[] = [];
    const game = new Battle([100, 100], 1000, (e) => events.push(e.type + e.who), splits);
    // Rivals hold back at the start of a race. This is about the rest of it.
    game.tick(kindStart + 1);
    Object.assign(game.riders[0], { distance: 600, lane: 0 });
    Object.assign(game.riders[1], { distance: 600 - gap, lane: 0 });
    /** Both hold 28 m/s. */
    const step = (then = () => {}) => {
      for (const r of game.riders) r.distance += 28 / 60;
      then();
      game.tick(1 / 60);
    };
    return { game, events, step };
  }
  it("counts down to the hit, starting before the rival fires", () => {
    const { game, events, step } = chase(12);
    Object.assign(game.riders[1], { held: 1, delay: 1.2 });
    expect(game.threat(0, 28)).toBe(Infinity);
    let first = 0;
    const guesses: [number, number][] = [];
    for (let t = 0; t < 180 && !events.includes("hit0"); t++) {
      step();
      const eta = game.threat(0, 28);
      if (eta === Infinity) continue;
      first ||= t;
      guesses.push([t, eta]);
    }
    const end = first + guesses.length;
    expect(events).toContain("hit0");
    // Enough time to read it and react, even from twelve metres.
    expect((end - first) / 60).toBeGreaterThan(0.9);
    for (const [t, eta] of guesses) expect(Math.abs(eta - (end - t) / 60)).toBeLessThan(0.12);
  });
  it("leaves out shots at somebody else, a shield and the moment after a hit", () => {
    const { game } = chase(12);
    game.fire(1, 1);
    expect(game.threat(0, 28)).toBeLessThan(0.5);
    expect(game.threat(1, 28)).toBe(Infinity);
    game.riders[0].shield = 3;
    expect(game.threat(0, 28)).toBe(Infinity);
    Object.assign(game.riders[0], { shield: 0, grace: 2 });
    expect(game.threat(0, 28)).toBe(Infinity);
    game.riders[0].grace = 0.1;
    expect(game.threat(0, 28)).toBeLessThan(0.5);
  });
  it("lets a hop clear a Volt once and sends it on its way", () => {
    const { game, events, step } = chase(12);
    game.fire(1, 1);
    for (let t = 0; t < 120; t++) step(() => (game.riders[0].hopping = t < 45));
    expect(events.filter((e) => e === "dodge0")).toHaveLength(1);
    expect(events).not.toContain("hit0");
  });
  it("lets a hop clear a slick, and still catches whoever drives in", () => {
    const { game, events } = chase(4);
    Object.assign(game.riders[1], { distance: 603 });
    game.fire(1, 2);
    game.riders[0].hopping = true;
    game.tick(1 / 60);
    expect(events).toContain("dodge0");
    expect(game.shots).toHaveLength(1);
    game.riders[0].hopping = false;
    game.shots[0].cleared = 0;
    game.tick(1 / 60);
    expect(events).toContain("hit0");
  });
  it("needs the top of the hop, higher in water", () => {
    expect(hopClears("road", 0.3)).toBe(false);
    expect(hopClears("road", 0.4)).toBe(true);
    expect(hopClears("water", 0.4)).toBe(false);
    expect(hopClears("water", 1.2)).toBe(true);
  });
});
describe("Local lane coordinates", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });
  for (const track of ["tokyo", "roof", "metro"])
    it("round-trips every metre of " + track + " without progress reversal", async () => {
      vi.stubEnv("ANTCARTS_TRACK", track);
      vi.resetModules();
      const { servicePose, locate, projection } = await import("../src/game/simulation/deck");
      const { cutIn, cutOut, cutLength, routeLength, trackId } = await import("../src/render/course");
      expect(trackId).toBe(track);
      const pose = { position: new Vector3(), heading: 0, pitch: 0 },
        sample = projection();
      for (const lane of [-2.8, 0, 2.8]) {
        let last = -1;
        for (let i = 0; i <= Math.floor(cutLength); i++) {
          const d = (1 + cutIn + (i / cutLength) * (cutOut - cutIn)) * routeLength();
          servicePose(d, lane, pose);
          locate(pose.position, d, true, sample);
          expect(Math.abs(lane - sample.lateral)).toBeLessThan(0.3);
          expect(Math.abs(pose.position.y - sample.height)).toBeLessThan(0.12);
          expect(sample.progress).toBeGreaterThan(last);
          last = sample.progress;
        }
      }
    });
});
