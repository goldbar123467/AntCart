import { describe, expect, it } from "vitest";
import {
  DEFAULT_ARCADE_KART_CONFIG,
  approach,
  createArcadeKartState,
  launchBoost,
  launchWindow,
  wallForce,
  wallBerth,
  wallCrawl,
  wallSlide,
  wallWay,
  stepArcadeKart,
} from "../src/game/arcadeKart";

describe("arcade kart controller", () => {
  it("keeps enough yaw authority for tight arcade turns at racing speed", () => {
    let state = createArcadeKartState({
      speed: 24,
      heading: 0,
    });

    for (let i = 0; i < 60; i += 1) {
      state = stepArcadeKart(
        state,
        {
          controls: { forward: true, backward: false, left: true, right: false },
          speedLimit: 28,
          boostTimer: 0,
          finished: false,
          deltaSeconds: 1 / 60,
        },
        DEFAULT_ARCADE_KART_CONFIG,
      );
    }

    expect(state.heading).toBeGreaterThan(1.1);
    expect(state.speed).toBeLessThanOrEqual(DEFAULT_ARCADE_KART_CONFIG.maxSpeed);
  });

  it("can pivot from low speed instead of waiting for high speed", () => {
    let state = createArcadeKartState({
      speed: 3,
      heading: 0,
    });

    for (let i = 0; i < 60; i += 1) {
      state = stepArcadeKart(
        state,
        {
          controls: { forward: true, backward: false, left: false, right: true },
          speedLimit: 28,
          boostTimer: 0,
          finished: false,
          deltaSeconds: 1 / 60,
        },
        DEFAULT_ARCADE_KART_CONFIG,
      );
    }

    expect(state.heading).toBeLessThan(-0.75);
  });

  it("shoves into a boost and blows off after it without a jump in speed", () => {
    let state = createArcadeKartState({ speed: 28 });
    const run = (seconds: number, boostTimer: number, surge?: number) => {
      const speeds = [state.speed];
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        state = stepArcadeKart(state, {
          controls: { forward: true, backward: false, left: false, right: false },
          speedLimit: 28, boostTimer, surge, finished: false, deltaSeconds: 1 / 60,
        });
        speeds.push(state.speed);
      }
      const jumps = speeds.slice(1).map((v, i) => Math.abs(v - speeds[i]));
      expect(Math.max(...jumps)).toBeLessThan(1.5);
      return speeds;
    };
    expect(run(0.12, 1).at(-1)).toBeGreaterThanOrEqual(35);
    expect(run(0.12, 1, 42).at(-1)).toBeCloseTo(42);
    expect(run(1, 1).at(-1)).toBe(42);
    const after = run(1, 0);
    expect(after[30]).toBeGreaterThan(32);
    expect(after.at(-1)).toBe(28);
  });

  it("still brakes at full strength above the ordinary limit", () => {
    const state = stepArcadeKart(createArcadeKartState({ speed: 40 }), {
      controls: { forward: false, backward: true, left: false, right: false },
      speedLimit: 28, boostTimer: 0, finished: false, deltaSeconds: 1 / 60,
    });
    expect(state.speed).toBeLessThanOrEqual(40 - 22 / 60);
  });

  it("rewards a late throttle at the lights and ignores an early one", () => {
    expect(launchBoost(-1)).toBe(0);
    expect(launchBoost(2.45)).toBe(0);
    expect(launchBoost(launchWindow + 0.05)).toBe(0);
    // Any press on "1" is worth it, and there is a lot to learn above that.
    expect(launchBoost(0.98)).toBeGreaterThan(0.39);
    expect(launchBoost(0.05)).toBeGreaterThan(launchBoost(0.4));
    expect(launchBoost(0.01)).toBeGreaterThan(3 * launchBoost(0.98));
    expect(launchBoost(0.01)).toBeLessThanOrEqual(1.3);
  });

  it("eases runaway rivals and lets nobody change speed at once", () => {
    expect(approach(25, 42, 0.6, 0.3)).toBeCloseTo(25.6);
    expect(approach(42, 25, 0.6, 0.3)).toBeCloseTo(41.7);
    expect(approach(25.1, 25, 0.6, 0.3)).toBe(25);
  });
});

describe("straight against a curved wall", () => {
  it("slides on instead of trembling on the spot", () => {
    // Outside of a bend with 12 m radius, the nose fixed, the throttle down.
    const roam = (keep: boolean) => {
      let at = 0.02, way = 0, least = 0, most = 0;
      for (let i = 0; i < 240; i++) {
        way = wallWay(-Math.sin(at), keep ? way : 0);
        at += (way * wallCrawl) / 60 / 12;
        least = Math.min(least, at);
        most = Math.max(most, at);
      }
      return (most - least) * 12;
    };
    expect(roam(false)).toBeLessThan(0.5);
    expect(roam(true)).toBeGreaterThan(5);
  });
  it("turns round when the nose clearly points the other way", () => {
    expect(wallWay(0.9, -1)).toBe(1);
    expect(wallWay(-0.9, 1)).toBe(-1);
    expect(wallWay(0.2, -1)).toBe(-1);
    expect(wallWay(0, 0)).toBe(1);
  });
});

describe("braking", () => {
  it("slows the kart in the middle of a boost", () => {
    let state = createArcadeKartState({ speed: 35 });
    const controls = { forward: false, backward: true, left: false, right: false };
    for (let i = 0; i < 30; i++)
      state = stepArcadeKart(state, {
        controls, speedLimit: 28, boostTimer: 1, finished: false, deltaSeconds: 1 / 60,
      });
    expect(state.speed).toBeLessThan(26);
  });
});

describe("walls", () => {
  it("cost more the harder they are met, and never stop a kart", () => {
    const degrees = Math.PI / 180, dt = 1 / 60;
    expect(wallForce(12 * degrees, 34)).toBe(0);
    expect(wallForce(35 * degrees, 28)).toBeGreaterThan(wallForce(22 * degrees, 28));
    expect(wallForce(60 * degrees, 28)).toBe(1);
    expect(wallForce(60 * degrees, 5)).toBeLessThan(0.6);
    // Under 20 degrees it scrapes, whatever the speed.
    for (const v of [20, 28, 34, 42]) {
      expect(v - wallSlide(v, 12 * degrees, true, dt)).toBeLessThan(1);
      expect(v - wallSlide(v, 20 * degrees, true, dt)).toBeLessThan(3.2);
    }
    // A brush costs next to nothing, a crash a lot, and nothing stops a kart.
    expect(wallSlide(28, 5 * degrees, true, dt)).toBeGreaterThan(27);
    expect(wallSlide(28, 30 * degrees, true, dt)).toBeLessThan(22);
    expect(wallSlide(28, 50 * degrees, true, dt)).toBeLessThan(14);
    // Leaning on a wall is never a way to be fast.
    let leaning = 28;
    for (let i = 0; i < 180; i++) leaning = Math.min(28, wallSlide(leaning + 13.5 * dt, 14 * degrees, false, dt));
    expect(leaning).toBeLessThan(20);
    let speed = wallSlide(28, 90 * degrees, true, dt);
    for (let i = 0; i < 120; i++) speed = wallSlide(speed, 90 * degrees, false, dt);
    expect(speed).toBe(wallCrawl);
    for (const into of [0, 20, 45, 90]) for (const v of [3, 12, 28, 42])
      for (const fresh of [true, false]) expect(wallSlide(v, into * degrees, fresh, dt)).toBeLessThanOrEqual(v);
    // The nose needs more room than the flank.
    expect(wallBerth(0)).toBeLessThan(wallBerth(40 * degrees));
  });
});

it("gets back to pace after a hit twice as fast as from a standing start", () => {
  const time = (recover: number) => {
    let state = createArcadeKartState({ speed: 5 }),
      ticks = 0;
    for (; state.speed < 25 && ticks < 600; ticks++)
      state = stepArcadeKart(state, {
        controls: { forward: true, backward: false, left: false, right: false },
        speedLimit: 28, boostTimer: 0, finished: false, recover, deltaSeconds: 1 / 60,
      });
    return ticks / 60;
  };
  expect(time(27)).toBeCloseTo(time(0) / 2, 1);
  expect(time(27)).toBeLessThan(0.8);
});
