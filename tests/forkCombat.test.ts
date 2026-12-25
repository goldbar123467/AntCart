import { Vector3 } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Battle } from "../src/game/simulation/battle";
import { forkCenter } from "../src/game/simulation/junction";

const split = { start: 200, end: 400, length: 100 };
function duel(a: number, b: number) {
  const game = new Battle([100, 100], 1000, () => {}, split);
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
          expect(Math.abs(lane - sample.lateral)).toBeLessThan(0.12);
          expect(Math.abs(pose.position.y - sample.height)).toBeLessThan(0.12);
          expect(sample.progress).toBeGreaterThan(last);
          last = sample.progress;
        }
      }
    });
});
