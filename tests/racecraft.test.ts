import { describe, expect, it } from "vitest";
import { createArcadeKartState, stepArcadeKart } from "../src/game/arcadeKart";
import { fighter } from "../src/game/simulation/battle";
import { Drift } from "../src/game/simulation/grandPrix";
import { plainRoad, Racecraft, Wake } from "../src/game/simulation/racecraft";
import { tune } from "../src/game/simulation/roster";

const dt = 1 / 60;
const line = Array.from({ length: 100 }, (_, x) => ({ x: x * 10, z: 0 }));
const pair = () => [Object.assign(fighter(95), { distance: 100 }), Object.assign(fighter(90), { distance: 108 })];

describe("slipstream and lateral exit", () => {
  it("requires a deliberate peel after charging, fires once and enforces a cooldown", () => {
    const wake = new Wake(), pack = pair(), speeds = [25, 23];
    for (let i = 0; i < 42; i++) expect(wake.tick(dt, 0, pack, speeds, 0, false)).toBe(0);
    expect(wake.charge).toBe(1);
    pack[0].lane = 1.97;
    expect(wake.tick(dt, 0, pack, speeds, 0, false)).toBe(0);
    expect(wake.tick(dt, 0, pack, speeds, 1, false)).toBe(0);
    expect(wake.tick(dt, 0, pack, speeds, -0.27, false)).toBeCloseTo(0.54);
    expect(wake.tick(dt, 0, pack, speeds, -1, false)).toBe(0);
    pack[0].lane = 0;
    for (let i = 0; i < 120; i++) wake.tick(dt, 0, pack, speeds, 0, false);
    expect(wake.charge).toBe(0);
  });

  it("breaks on contact, impacts, split routes, different laps or a stalled target", () => {
    for (const state of [
      { lane: 3 }, { distance: 102 }, { distance: 1108 }, { service: true },
      { airborne: true }, { lift: 5 }, { finished: true }, { spin: 0.2 },
    ]) {
      const wake = new Wake(), pack = pair();
      wake.tick(0.64, 0, pack, [25, 24], 0, false);
      Object.assign(pack[1], state);
      for (let i = 0; i < 48; i++) expect(wake.tick(dt, 0, pack, [25, 24], 0.5, false)).toBe(0);
      expect(wake.charge).toBe(0);
    }
    const wake = new Wake(), pack = pair();
    wake.tick(0.7, 0, pack, [26, 0], 0, false);
    expect(wake.charge).toBe(0);
    wake.tick(0.7, 0, pack, [26, 23], 0, false);
    pack[0].lane = -2.1;
    expect(wake.tick(dt, 0, pack, [26, 23], 0.6, true)).toBe(0);
    expect(wake.charge).toBe(0);
  });

  it("does not inherit charge between targets or reward another kart moving away", () => {
    const pack = pair(), wake = new Wake(), speeds = [22, 23, 21];
    wake.tick(0.5, 0, pack, speeds, 0, false);
    pack.push(Object.assign(fighter(96), { distance: 105 }));
    wake.tick(0.2, 0, pack, speeds, 0, false);
    expect(wake.charge).toBeLessThan(0.4);
    wake.tick(0.5, 0, pack, speeds, 0, false);
    pack[2].lane = 2.12;
    expect(wake.tick(dt, 0, pack, speeds, 0.5, false)).toBe(0);
  });
});

function trial(driver = 0, hazards: { distance: number; lane: number }[] = []) {
  const build = { driver, kart: 0 };
  const director = new Racecraft([build], 1000, plainRoad(24), line, hazards);
  const bot = { speed: 25, baseSpeed: 25, surface: { mode: "road", boost: 0 } };
  const pack = pair();
  pack[0].distance = 120;
  pack[1].lane = pack[0].lane = -7.5;
  return { director, bot, pack, cmd: director.commands[0], build };
}

describe("rival decisions", () => {
  it("uses a bounded chassis pace independent of player position", () => {
    const { director, bot, pack, cmd, build } = trial(3);
    pack[0].distance = 789;
    director.tick(dt, pack, [bot], 23, 0, false);
    const cruise = cmd.cruise;
    pack[0].distance = -320;
    director.tick(dt, pack, [bot], 23, 0, false);
    expect(cmd.cruise).toBe(cruise);
    bot.baseSpeed = 34;
    pack[1].distance = 2250;
    director.tick(dt, pack, [bot], 24, 0, false);
    expect(cmd.cruise).toBe(tune(build).maxSpeed);
  });

  it("gives Vex a tow while Phantom starts the pass early", () => {
    const actions = [0, 1, 2, 3].map(driver => {
      const { director, bot, pack, cmd } = trial(driver);
      director.tick(dt, pack, [bot], 24, 0, false);
      return cmd.tactic;
    });
    expect(actions[0]).toBe("draft");
    expect(actions[2]).toBe("pass");
  });

  it("sets Rebel wide on entry and across the apex while Bruiser holds a defensive side", () => {
    const corner = line.map(({ x }) => ({ x: Math.min(100, x), z: Math.max(x - 100, 0) }));
    function target(driver: number, distance: number) {
      const { bot, pack, build } = trial(driver);
      const director = new Racecraft([build], 1000, plainRoad(24), corner, []);
      pack[0].finished = true;
      pack[1].distance = distance;
      director.tick(dt, pack, [bot], 0, 0, false);
      return director.commands[0].target;
    }
    expect(target(3, 69)).toBeLessThan(target(1, 69));
    expect(target(3, 93)).toBeGreaterThan(0);
    expect(target(1, 93)).toBeLessThan(-3);
  });

  it("passes a stationary racer across the lap seam on a clear flank", () => {
    const { director, bot, pack, cmd } = trial(0, [{ distance: 996, lane: -4.3 }]);
    pack[0].distance = -1;
    pack[1].distance = 0;
    for (let i = 0; i < 125; i++) director.tick(dt, pack, [bot], 0, 0, false);
    pack[1].distance = 966;
    let clearance = Infinity;
    for (let i = 0; i < 110; i++) {
      const last = cmd.lane;
      director.tick(dt, pack, [bot], 0, 0, false);
      pack[1].distance += bot.speed * dt;
      pack[1].lane = cmd.lane;
      expect(Math.abs(cmd.lane - last)).toBeLessThan(5.11 * dt);
      expect(Math.abs(cmd.lane)).toBeLessThan(11);
      if (Math.abs(pack[1].distance - 999) < 3) clearance = Math.min(clearance, Math.abs(cmd.lane - pack[0].lane));
    }
    expect(clearance).toBeGreaterThan(2.25);
    director.reset();
    expect(cmd.lane).toBe(-7.5);
    expect(cmd.sling).toBe(0);
  });

  it("reserves neighboring space when the apex lies behind a parallel car", () => {
    const { director, bot, pack, cmd } = trial(3);
    pack[0].distance = pack[1].distance;
    pack[0].lane = -4.5;
    for (let i = 0; i < 180; i++) {
      director.tick(dt, pack, [bot], 25, 0, false);
      pack[0].distance += 25 * dt;
      pack[1].distance += 25 * dt;
      pack[1].lane = cmd.lane;
      expect(pack[0].lane - cmd.lane).toBeGreaterThan(2.65);
    }
  });

  it("steers around a hazard on the normal racing line", () => {
    const { director, bot, pack, cmd } = trial(1, [{ distance: 135, lane: -5.5 }]);
    pack[0].finished = true;
    for (let i = 0; i < 65; i++) {
      director.tick(dt, pack, [bot], 27, 0, false);
      pack[1].lane = cmd.lane;
      pack[1].distance += bot.speed * dt;
    }
    expect(Math.abs(cmd.lane + 5.5)).toBeGreaterThan(1.5);
  });
});

describe("touch drift", () => {
  it("aligns the visible tail slide with partial thumb travel and permits feathering", () => {
    const drift = new Drift();
    let state = createArcadeKartState({ speed: 23 });
    for (let i = 0; i < 44; i++) {
      const axis = i < 20 ? 0.38 : 0.24;
      state = stepArcadeKart(state, {
        controls: { steerAxis: axis, left: true, right: false, forward: true, backward: false },
        speedLimit: 28, boostTimer: 0, finished: false, deltaSeconds: dt, drifting: true,
      });
      drift.tick(dt, true, state.steer, state.speed);
    }
    expect(state.drift).toBeGreaterThan(0.35);
    expect(drift.tick(dt, false, 0, state.speed)).toBeGreaterThan(0.4);
    expect(drift.tick(dt, false, 0, state.speed)).toBe(0);
  });
  it("retains a short correction, loses a reversed slide and rejects repeated tiny flicks", () => {
    const d = new Drift();
    d.tick(0.6, true, -0.47, 24);
    const held = d.charge;
    d.tick(0.08, true, 0.7, 24);
    expect(d.charge).toBe(held);
    d.tick(0.1, true, 0.7, 24);
    expect(d.charge).toBeLessThan(0.15);
    for (let i = 0; i < 20; i++) d.tick(0.08, true, i % 2 ? 0.65 : -0.65, 24);
    expect(d.tick(dt, false, 0, 24)).toBe(0);
  });
});
