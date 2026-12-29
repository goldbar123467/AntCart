import { describe, it, expect } from "vitest";
import { Battle, items, respawnSeconds, type Event } from "../src/game/simulation/battle";
import { mulberry32 } from "../src/game/random";
import { cupGrid, cupURL, currentCup, enterCup, type CupRun } from "../src/game/simulation/cups";
import { tune, loadBuild, grid, drivers, chassis } from "../src/game/simulation/roster";

function match() {
  const events: Event[] = [];
  const b = new Battle([80, 105, 150], 1000, (e) => events.push(e), [{ start: 200, end: 400, length: 120, side: -1 }]);
  const [me, a, c] = b.riders;
  a.distance = 19;
  c.distance = 82;
  const advance = (frames: number) => {
    for (let i = 0; i < frames; i++) b.tick(1 / 60);
  };
  return { b, events, me, a, c, advance };
}
describe("salvage pit", () => {
  it("has a tune of its own for every pair and as many karts on a grid as it has room for", () => {
    const profiles = new Set<string>();
    for (let driver = 0; driver < drivers.length; driver++)
      for (let kart = 0; kart < chassis.length; kart++) {
        const player = { driver, kart };
        profiles.add(JSON.stringify(tune(player)));
        for (const karts of [5, 6, 7, 8, 9, 12, 20])
          for (const roll of [0, 0.4, 0.7, 0.999]) {
            if (kart >= karts) continue;
            const racers = [player, ...grid(player, () => roll, karts)];
            expect(new Set(racers.map((r) => r.driver)).size).toBe(4);
            expect(new Set(racers.map((r) => r.kart)).size).toBe(Math.min(8, karts));
            expect(new Set(racers.map((r) => JSON.stringify(r))).size).toBe(8);
            for (const r of racers) expect(r.kart < karts && r.kart >= 0).toBe(true);
          }
      }
    expect(profiles.size).toBe(drivers.length * chassis.length);
  });
  it("draws the field of an old seed as it was drawn with five karts", () => {
    // The code of December 2026, word for word.
    const then = (player: { driver: number; kart: number }, rng: () => number) => {
      const stepD = rng() < 0.5 ? 1 : 3, stepK = 1 + Math.floor(rng() * 4);
      const list = Array.from({ length: 7 }, (_, i) => ({ driver: (player.driver + (i + 1) * stepD) % 4, kart: (player.kart + (i + 1) * stepK) % 5 }));
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      return list;
    };
    for (let seed = 1; seed < 300; seed += 7) {
      const player = { driver: seed % 4, kart: seed % 5 };
      const old = { ...player, id: "pirate", mode: "pro", seed, finishes: ["01234567"] } as CupRun;
      expect(cupGrid(old)).toEqual(then(player, mulberry32(seed)));
      expect(cupGrid({ ...old, karts: 5 })).toEqual(cupGrid(old));
      expect(cupGrid({ ...old, karts: 999 })).toEqual(cupGrid(old));
    }
    const today = enterCup("pirate", { driver: 1, kart: 2 }, "pro");
    const link = cupURL("http://a/", today);
    const reloaded = currentCup(link, { driver: 1, kart: 2 }, "tokyo", "pro")!;
    expect(cupGrid(reloaded.run)).toEqual(cupGrid(today));
  });
  it("uses a valid setup when shared links have invalid slots", () => {
    expect(loadBuild(new URLSearchParams("driver=-1&kart=2.3"))).toEqual({ driver: 0, kart: 0 });
    expect(loadBuild(new URLSearchParams("driver=3&kart=4"))).toEqual({ driver: 3, kart: 4 });
  });
});
describe("race items", () => {
  it("maps six independent sounds and four-second boxes", () => {
    expect(new Set(items.map((i) => i.sfx)).size).toBe(6);
    expect(respawnSeconds).toBe(4);
  });
  it("gives a single 2.5 s overclock then restores normal speed", () => {
    const { b, advance, me } = match();
    b.fire(0, 0);
    advance(149);
    expect(me.nitro).toBeGreaterThan(0);
    advance(2);
    expect(me.nitro).toBe(0);
  });
  it("changes lanes to hit the closest kart across the lap stripe", () => {
    const { b, me, a, c, advance } = match();
    me.distance = 995;
    a.distance = 1018;
    a.lane = 7;
    c.distance = 1060;
    b.fire(0, 1);
    advance(30);
    expect(a.spin).toBeGreaterThan(0);
    expect(c.spin).toBe(0);
    expect(b.shots).toHaveLength(0);
  });
  it("releases oil behind the rear axle, with no friendly fire or hits between decks", () => {
    const { b, me, a, c, advance } = match();
    me.distance = 310;
    me.service = true;
    a.distance = 308;
    c.distance = 293;
    c.service = true;
    b.fire(0, 2);
    advance(1);
    expect(a.spin).toBe(0);
    expect(me.spin).toBe(0);
    c.distance = 308;
    advance(1);
    expect(c.spin).toBeGreaterThan(0);
    expect(b.shots).toHaveLength(0);
  });
  it("shatters an approaching watch battery and pushes adjacent racers, leaving distant racers alone", () => {
    const { b, me, a, c, advance, events } = match();
    a.distance = -15;
    a.lane = 1;
    b.fire(1, 1);
    b.fire(0, 3);
    advance(26);
    expect(events.some((e) => e.type === "break")).toBe(true);
    expect(me.spin).toBe(0);
    expect(a.push).toBeGreaterThan(0);
    expect(c.spin).toBe(0);
  });
  it("consumes exactly one shield on impact, then ends hit grace", () => {
    const { b, me, advance } = match();
    b.fire(0, 4);
    expect(b.hit(0, 1, 1)).toBe(false);
    expect(me.shield).toBe(0);
    expect(b.hit(0, 2, 6)).toBe(false);
    advance(53);
    expect(b.hit(0, 2, 6)).toBe(true);
    expect(me.spin).toBeGreaterThan(0);
  });
  it("gives shielded contact priority over a heavier kart", () => {
    const { b, me, c, advance } = match();
    c.distance = 1;
    b.fire(0, 4);
    advance(1);
    expect(me.shield).toBe(0);
    expect(c.spin).toBeGreaterThan(0);
    expect(me.spin).toBe(0);
  });
  it("allows AI use after a delay and clears all effects at restart", () => {
    const { b, a, advance, me } = match();
    a.held = 1;
    a.delay = 0.45;
    b.fire(0, 5);
    advance(20);
    expect(a.fired).toBe(0);
    advance(10);
    expect(a.fired).toBe(1);
    expect(me.phase).toBeCloseTo(7.5);
    expect(a.held).toBe(-1);
    b.reset();
    expect(a.fired).toBe(0);
    expect(me.phase).toBe(0);
    expect(b.shots).toHaveLength(0);
  });
  it("blocks inputs during spin and releases control on recovery", () => {
    const { b, advance } = match();
    b.hit(0, 1, 2);
    expect(b.fire(0, 3)).toBe(false);
    advance(52);
    expect(b.fire(0, 3)).toBe(true);
  });
  it("reports a rub between two karts once per shove", () => {
    const { a, me, advance, events } = match();
    a.distance = 0.5;
    a.lane = 1.4;
    advance(2);
    expect(events.filter((e) => e.type === "rub")).toHaveLength(1);
    expect(events[0]).toMatchObject({ who: 1, by: 0 });
    expect(a.push).toBeGreaterThan(0);
    expect(me.push).toBeLessThan(0);
    expect(a.spin + me.spin).toBe(0);
  });
});
