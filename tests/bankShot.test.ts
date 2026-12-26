import { describe, expect, it } from "vitest";
import { Battle, type Event } from "../src/game/simulation/battle";
import { BankShot, ballStops, grazeRadius, prize, strikeRadius } from "../src/game/simulation/bankShot";
import { TrailRun } from "../src/game/simulation/trailRun";
import { flightDesign, TrailArt } from "../src/render/flightTrails";
import { ballMesh } from "../src/render/sharkBall";

function setup(n = 1) {
  const events: Event[] = [];
  const b = new Battle(Array(n).fill(100), 1376, (e) => events.push(e)),
    bank = new BankShot();
  const player = b.riders[0];
  function pass(row: number, lane: number, lap = 0, ai?: number) {
    const awards: number[] = [];
    const d = lap * b.length + ballStops[row];
    // Hold the cam at a known phase so lane edges are reproducible.
    const t = (2 * Math.PI - row * 2.09) / (lap === 2 ? 4.2 : 2.85);
    for (let i = -5; i <= 5; i++) {
      player.distance = d + i;
      player.lane = lane;
      if (ai !== undefined) {
        b.riders[1].distance = player.distance;
        b.riders[1].lane = ai;
      }
      const award = bank.tick(t, lap, 1 / 60, b);
      if (award) awards.push(award);
    }
    return awards;
  }
  return { b, bank, events, pass, player };
}

describe("Riptide Tilt", () => {
  it("packs the reversed ink shell and chrome into one index buffer", () => {
    const mesh = ballMesh(),
      half = mesh.attributes.position.count / 2,
      idx = mesh.index!;
    expect(mesh.groups.length).toBe(0);
    for (let i = 0; i < idx.count / 2; i += 3) {
      if (
        idx.getX(i) + half !== idx.getX(idx.count / 2 + i + 2) ||
        idx.getX(i + 2) + half !== idx.getX(idx.count / 2 + i)
      )
        throw Error("Incorrect outline winding");
    }
    expect(mesh.attributes.color.getX(0)).toBe(1);
    expect(mesh.attributes.color.getX(half)).toBeLessThan(0.01);
    mesh.dispose();
  });
  it("settles a row exactly once, waits for the exit and mirrors the next lap", () => {
    const { bank, pass } = setup();
    for (let lap = 0; lap < 3; lap++) {
      const sign = lap === 1 ? -1 : 1;
      expect(pass(0, 3.6 * sign, lap)).toEqual([1]);
      expect(pass(0, 3.6 * sign, lap)).toEqual([]);
      expect(pass(1, -3.6 * sign, lap)).toEqual([2]);
      expect(pass(2, 3.6 * sign, lap)).toEqual([3]);
      expect(bank.rows.every((r) => r.twin) === (lap === 2)).toBe(true);
      expect(bank.jackpots).toBe(lap + 1);
    }
    expect(bank.total).toBe(9);
    expect(prize(0) + prize(1) + prize(2)).toBe(120);
    bank.reset();
    expect(
      bank.total + bank.grazes + bank.hits + bank.jackpots + bank.paid + bank.aiGrazes + bank.aiStrikes,
    ).toBe(0);
    expect(bank.rows.every((r) => !r.twin && r.flash === 0)).toBe(true);
    expect(pass(0, 3.6)).toEqual([1]);
  });
  it("resolves a late strike instead of paying for entering the outer band", () => {
    const { player, bank, b, events } = setup();
    for (let d = 102; d <= 115; d++) {
      player.distance = d;
      player.lane = d < 109 ? 3.6 : 8.3;
      const e = bank.tick(0, 0, 1 / 60, b);
      expect(e).toBe(d === 109 ? -1 : 0);
    }
    expect(events.map((e) => e.type)).toEqual(["hit"]);
    expect(bank.total).toBe(0);
    expect(player.spin).toBeGreaterThan(0);
    expect(player.push).toBeGreaterThan(0);
  });
  it("spends one shield on a whole ball and gives no credit for blocking", () => {
    const { player, events, bank, pass } = setup();
    player.shield = 9;
    expect(pass(0, 8)).toEqual([]);
    expect(player.shield + player.spin + bank.grazes + bank.hits).toBe(0);
    expect(events.map((e) => e.type)).toEqual(["block"]);
  });
  it("matches both edges of the scoring guide", () => {
    expect(setup().pass(0, 8.3 - grazeRadius - 0.02)).toEqual([]);
    expect(setup().pass(0, 8.3 - grazeRadius + 0.02)).toEqual([1]);
    expect(setup().pass(0, 8.3 - strikeRadius - 0.02)).toEqual([1]);
    expect(setup().pass(0, 8.3 - strikeRadius + 0.02)).toEqual([-1]);
    expect(setup().pass(0, 0)).toEqual([]);
    expect(setup().pass(0, -3.6, 0)).toEqual([]);
    expect(setup().pass(0, -3.6, 2)).toEqual([1]);
  });
  it("gives rivals the same narrow pass and impact on the same clock", () => {
    const { b, pass, bank } = setup(2);
    expect(pass(0, 0, 0, 3.6)).toEqual([]);
    expect(b.riders[1].nitro).toBeCloseTo(0.54);
    expect(pass(1, 0, 0, -8)).toEqual([]);
    expect(b.riders[1].spin).toBeGreaterThan(0);
    expect([bank.aiStrikes, bank.aiGrazes, bank.total]).toEqual([1, 1, 0]);
  });
  it("does not score a spin, air, split or retired kart", () => {
    for (const key of ["service", "airborne", "finished"] as const) {
      const { player, pass } = setup();
      player[key] = true;
      expect(pass(0, 3.6)).toEqual([]);
    }
    const { player, pass } = setup();
    player.spin = 0.5;
    expect(pass(0, 3.6)).toEqual([]);
  });
  it("leaves a safe center even at full stroke and at maximum kart speed", () => {
    const { player, b, bank } = setup();
    for (let lap = 0; lap < 3; lap++) {
      for (let d = 0; d < 330; d += 46 / 60) {
        player.distance = lap * b.length + d;
        expect(bank.tick(d / 46, lap, 1 / 60, b)).toBe(0);
        for (const row of bank.rows) {
          expect(Math.abs(row.lane)).toBeGreaterThan(grazeRadius);
          expect(Math.abs(row.lane) + strikeRadius).toBeLessThan(13);
        }
      }
    }
    expect(bank.total + bank.hits).toBe(0);
  });
  it("only banks the trail on a same-lap pair and fits both modes in one buffer", () => {
    const t = new TrailRun("tilt");
    t.graze(1);
    t.graze(1);
    t.serve();
    t.snag(2);
    expect(t.ready).toBe(false);
    t.graze(2);
    expect(t.ready).toBe(true);
    t.reset();
    expect(t.ready).toBe(false);
    const art = new TrailArt(flightDesign("tilt")!);
    const g = art.mesh.geometry;
    for (const water of [false, true]) {
      art.begin(water, 1, 0.32, 0);
      for (const side of [-1, 1]) art.paint(2, side, side * 1.5, 1, 0);
      art.finish();
      expect(g.drawRange.count).toBeGreaterThan(320);
      expect(g.drawRange.count).toBeLessThanOrEqual(g.index!.count);
      expect(g.getAttribute("position").array.every(Number.isFinite)).toBe(true);
    }
  });
});
