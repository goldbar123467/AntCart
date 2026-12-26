import { describe, expect, it } from "vitest";
import * as T from "three";
import { Battle, type Event, type Missile } from "../src/game/simulation/battle";
import { ShaveRun, iceStart, iceEnd, surgeLife } from "../src/game/simulation/shaveRun";
import { installShavings } from "../src/render/iceBurst";
import { TrailRun } from "../src/game/simulation/trailRun";
import { routeLength } from "../src/render/course";

const length = routeLength();
function setup(lap = 0, lane = 0) {
  const run = new ShaveRun(),
    events: Event[] = [];
  const battle = new Battle(Array(8).fill(100), length, (e) => events.push(e));
  const start = lap * length + 65;
  run.carve(lap, start, length, lane, true);
  run.carve(lap, start + 40, length, lane, true);
  return { run, battle, events, start: run.wave.distance };
}

describe("Syrup Avalanche", () => {
  it("only accepts two releases on fresh glaze on the same lap", () => {
    const run = new ShaveRun();
    const press = (d: number, lap = 0, earn = true) => run.carve(lap, d + lap * length, length, 0, earn);
    expect(press(iceStart - 1)).toBe(0);
    expect(press(iceStart)).toBe(1);
    expect(press(210, 0, false)).toBe(0);
    expect(press(192)).toBe(0);
    expect(press(210)).toBe(0);
    expect(press(iceEnd + 1)).toBe(0);
    expect(press(60, 1)).toBe(1);
    expect(press(300, 1)).toBe(2);
    expect(press(340, 1)).toBe(0);
    expect(run.launches).toBe(1);
    run.reset();
    expect([run.launches, run.scoops, run.wave.life, run.hits, run.shattered]).toEqual([0, 0, 0, 0, 0]);
  });
  it("sweeps across a whole step, consumes a shield once and respects other decks", () => {
    const { run, battle, events, start } = setup();
    const [, open, guard, air, cut, done, far, behind] = battle.riders;
    for (const r of battle.riders) r.distance = start + 3;
    guard.shield = 2;
    air.airborne = true;
    cut.service = true;
    done.finished = true;
    far.lane = 9;
    behind.distance -= length;
    run.advance(0.1, battle);
    expect(guard.shield).toBe(0);
    guard.grace = 0;
    guard.distance = run.wave.distance;
    run.advance(0.1, battle);
    expect(open.spin).toBeGreaterThan(0);
    expect(run.hits).toBe(1);
    expect(events.map((e) => e.type)).toEqual(["hit", "block"]);
    for (const r of [guard, air, cut, done, far, behind]) expect(r.spin).toBe(0);
  });
  it("cuts hostile shock orbs but leaves the other projectiles intact", () => {
    const { run, battle, events, start } = setup();
    const orb: Missile = {
      kind: 1,
      life: 5,
      distance: start + 1,
      lane: 0,
      owner: 2,
      target: 0,
      service: false,
    };
    battle.shots.push(
      orb,
      { ...orb, owner: 0 },
      { ...orb, service: true },
      { ...orb, kind: 2 },
      { ...orb, lane: 8 },
    );
    run.advance(1 / 60, battle);
    expect(run.shattered).toBe(1);
    expect(events[0]).toMatchObject({ who: 2, by: 0, type: "break" });
    expect(battle.shots).toHaveLength(4);
    expect(battle.shots).not.toContain(orb);
  });
  it("last lap has a broader front and keeps both edges on the main line", () => {
    for (const s of [-1, 1]) {
      const first = setup(0, 12 * s).run,
        last = setup(2, 12 * s).run;
      expect(first.wave.width).toBeLessThan(last.wave.width);
      for (const r of [first, last]) expect(Math.abs(r.wave.lane) + r.wave.width).toBeLessThanOrEqual(12);
    }
  });
  it("stores a single animated buffer and ends at exactly 55 metres per second", () => {
    const { run, battle, start } = setup();
    const scene = new T.Scene(),
      frame = installShavings(scene, run);
    const mesh = scene.children[0] as T.Mesh;
    const positions = mesh.geometry.getAttribute("position");
    frame(0.3);
    const first = positions.array.slice();
    run.advance(0.1, battle);
    frame(0.4);
    expect(mesh.visible).toBe(true);
    expect(mesh.geometry.getAttribute("position")).toBe(positions);
    expect(positions.array.some((v, i) => v !== first[i])).toBe(true);
    expect(mesh.position.toArray().every(Number.isFinite)).toBe(true);
    run.advance(surgeLife, battle);
    frame(2);
    expect(mesh.visible).toBe(false);
    expect(run.wave.distance - start).toBeCloseTo(55 * surgeLife);
  });
  it("cannot substitute the ordinary Tokyo two-boost challenge", () => {
    const trail = new TrailRun("ice");
    trail.release("road");
    trail.release("road");
    expect(trail.ready).toBe(false);
    trail.serve();
    expect(trail.ready).toBe(true);
    trail.reset();
    expect(trail.ready).toBe(false);
  });
});
