import { describe, it, expect } from "vitest";
import { Battle, items, respawnSeconds, type Event } from "../src/game/simulation/battle";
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
  it("has 20 distinct tunes and guarantees every shell and chassis on each starting grid", () => {
    const profiles = new Set<string>();
    for (let driver = 0; driver < drivers.length; driver++)
      for (let kart = 0; kart < chassis.length; kart++) {
        const player = { driver, kart };
        profiles.add(JSON.stringify(tune(player)));
        for (const roll of [0, 0.4, 0.7, 0.999]) {
          const racers = [player, ...grid(player, () => roll)];
          expect(new Set(racers.map((r) => r.driver)).size).toBe(4);
          expect(new Set(racers.map((r) => r.kart)).size).toBe(5);
          expect(new Set(racers.map((r) => JSON.stringify(r))).size).toBe(8);
        }
      }
    expect(profiles.size).toBe(20);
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
