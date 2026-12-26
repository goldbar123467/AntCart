import { describe, expect, it } from "vitest";
import { Battle } from "../src/game/simulation/battle";
import { Express, offset, plates, radius, target } from "../src/game/simulation/sushiRun";
import { TrailRun } from "../src/game/simulation/trailRun";
import { flightDesign, TrailArt } from "../src/render/flightTrails";

function setup() {
  const battle = new Battle([100, 100], 1455, () => {});
  const run = new Express();
  const player = battle.riders[0];
  function cross(index: number, lane: number, lap = 0) {
    for (const r of battle.riders) {
      r.lane = lane;
      r.distance = lap * battle.length + plates[index] - 0.6;
    }
    run.tick(1 / 60, battle);
    for (const r of battle.riders) r.distance += 1;
    return run.tick(1 / 60, battle);
  }
  return { run, player, battle, cross };
}

describe("Maki Switch", () => {
  it("alternates lanes, reverses, then opens both rails", () => {
    expect(plates.map((_, i) => [0,1,2].map(lap => target(i, lap)))).toEqual([
      [-offset, offset, 0], [offset, -offset, 0], [-offset, offset, 0],
    ]);
    const { cross, run, battle } = setup();
    expect(cross(0, -offset)).toBe(1);
    expect(cross(1, offset)).toBe(2);
    expect(cross(2, -offset)).toBe(1);
    expect(cross(0, offset, 1)).toBe(1);
    expect(run.local.mask).toBe(2);
    expect(cross(1, offset, 1)).toBe(0);
    expect(cross(0, offset, 2)).toBe(1);
    expect(cross(1, offset, 2)).toBe(1);
    expect(cross(2, -offset, 2)).toBe(2);
    expect(run.doubles).toBe(2);
    expect(battle.riders[1].nitro).toBe(2.45);
    expect(run.aiHits).toBe(7);
  });
  it("cannot farm a station or claim for the wrong lap, lane or deck", () => {
    const { run, cross, player, battle } = setup();
    expect(cross(0, -offset + radius - 0.001)).toBe(1);
    expect(cross(0, -offset)).toBe(0);
    expect(cross(1, offset + radius + 0.001)).toBe(0);
    player.service = true;
    expect(cross(2, -offset)).toBe(0);
    player.service = false;
    player.airborne = true;
    expect(cross(0, offset, 1)).toBe(0);
    player.airborne = false;
    player.spin = 1;
    expect(cross(1, -offset, 1)).toBe(0);
    expect(run.local.mask).toBe(0);
    player.spin = 0;
    player.lane = offset;
    player.distance = 1455 + 222;
    expect(run.tick(1 / 60, battle)).toBe(0);
    run.reset();
    expect(run.doubles + run.local.hits + run.aiHits).toBe(0);
    expect(cross(0, -offset)).toBe(1);
  });
  it("banks both rail colors for the player only and draws two bounded animated tails", () => {
    const goal = new TrailRun("maki");
    goal.express(1);
    goal.express(2);
    expect(goal.ready).toBe(false);
    goal.express(3);
    expect(goal.ready).toBe(true);
    const art = new TrailArt(flightDesign("maki")!);
    for (const wet of [false, true]) {
      art.begin(wet, 1, 0.1, 0.03);
      for (const side of [-1, 1]) art.paint(2, side, side, 0, 0);
      art.finish();
      expect(art.mesh.geometry.drawRange.count).toBeGreaterThan(360);
      expect(art.mesh.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
    }
  });
});
