import { describe, expect, it } from "vitest";
import {
  DEFAULT_ARCADE_KART_CONFIG,
  approach,
  createArcadeKartState,
  launchBoost,
  wallForce,
  wallKeep,
  packSpeed,
  shoulder,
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

  it("drags on the painted edge strip only", () => {
    expect(shoulder(0, 12)).toBe(0);
    expect(shoulder(-9.3, 12)).toBe(0);
    expect(shoulder(10.1, 12)).toBeCloseTo(0.5);
    expect(shoulder(-10.9, 12)).toBe(1);
  });

  it("rewards a late throttle at the lights and ignores an early one", () => {
    expect(launchBoost(-1)).toBe(0);
    expect(launchBoost(2.45)).toBe(0);
    expect(launchBoost(0.9)).toBe(0);
    expect(launchBoost(0.8)).toBeGreaterThan(0.14);
    expect(launchBoost(0.05)).toBeGreaterThan(launchBoost(0.4));
    expect(launchBoost(0.01)).toBeLessThanOrEqual(0.5);
  });

  it("eases runaway rivals and lets nobody change speed at once", () => {
    const pack = { ease: 0.15, chase: 32, spread: 24 };
    expect(packSpeed(25, 30, 0, pack, 33)).toBe(25);
    expect(packSpeed(25, 400, 0, pack, 33)).toBeCloseTo(21.25);
    // Close behind, a rival drives its own race. Far behind, it follows the
    // player's pace, the quickest rival first.
    expect(packSpeed(25, -30, 0, pack, 33)).toBe(25);
    expect(packSpeed(25, -70, 0, pack, 33)).toBeCloseTo(33 * 1.07);
    expect(packSpeed(25, -70, 2, pack, 33)).toBe(25);
    // Nobody speeds up for a player who is slow.
    expect(packSpeed(25, -400, 0, pack, 12)).toBe(25);
    expect(approach(25, 42, 0.6, 0.3)).toBeCloseTo(25.6);
    expect(approach(42, 25, 0.6, 0.3)).toBeCloseTo(41.7);
    expect(approach(25.1, 25, 0.6, 0.3)).toBe(25);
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
  it("cost more the harder they are met", () => {
    expect(wallForce(2)).toBe(0);
    expect(wallForce(6)).toBeGreaterThan(wallForce(3));
    expect(wallForce(40)).toBe(1);
    expect(wallKeep(wallForce(2.6), false)).toBeGreaterThan(0.9);
    expect(wallKeep(1, false)).toBeLessThan(0.65);
    // The shortcut is narrow and stays the riskier way round.
    for (const force of [0, 0.5, 1]) expect(wallKeep(force, true)).toBeLessThan(wallKeep(force, false));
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
