import { describe, expect, it } from "vitest";
import { Battle, kindStart, items, mercy, type Event } from "../src/game/simulation/battle";

const dt = 1 / 60;
/** The player at 20 m with a rival right in front and one right behind, all at
 * the same speed. Every rival gets a new item as soon as it has used the last. */
function race(kinds: number[], seconds = 8) {
  const events: (Event & { at_: number })[] = [];
  let time = 0;
  const battle = new Battle([95, 95, 95], 1421, (e) => events.push({ ...e, at_: time }));
  battle.riders.forEach((r, i) => Object.assign(r, { distance: [20, 32, 8][i], lane: [0, 1, -1][i] }));
  let next = 0;
  for (; time < kindStart + seconds; time += dt) {
    battle.riders.forEach((r, i) => {
      r.distance += 28 * dt;
      if (i && r.held < 0) Object.assign(r, { held: kinds[next++ % kinds.length], delay: 0.8 });
    });
    battle.tick(dt);
  }
  return events;
}

describe("the first ten seconds", () => {
  for (const [kind, item] of items.entries())
    it("nobody hurts the player with " + item.name, () => {
      const hits = race([kind]).filter((e) => e.type === "hit" && e.who === 0);
      for (const e of hits) expect(e.at_).toBeGreaterThan(kindStart);
    });
  it("rivals may still speed up from the first second", () => {
    expect(race([0]).find((e) => e.type === "fire")!.at_).toBeLessThan(2);
  });
  it("the race gets rough again afterwards", () => {
    expect(race([1, 3]).some((e) => e.type === "hit" && e.who === 0)).toBe(true);
  });
  it("nobody picks on the player again right after a hit", () => {
    // Two rivals who always have a Volt or a Bass in hand, for two minutes.
    const hits = race([1, 3], 120).filter((e) => e.type === "hit" && e.who === 0);
    expect(hits.length).toBeGreaterThan(4);
    hits.slice(1).forEach((e, i) => expect(e.at_ - hits[i].at_).toBeGreaterThan(mercy));
  });
  it("a restart is kind again", () => {
    const battle = new Battle([95, 95], 1421, () => {});
    for (let i = 0; i < 60 * 12; i++) battle.tick(dt);
    battle.reset();
    let hit = false;
    const again = new Battle([95, 95], 1421, (e) => (hit ||= e.type === "hit"));
    for (const b of [battle, again]) {
      Object.assign(b.riders[0], { distance: 30 });
      Object.assign(b.riders[1], { distance: 10, held: 1, delay: 0.8 });
      for (let i = 0; i < 60 * 9; i++) b.tick(dt);
      expect(b.riders[1].held).toBe(1);
    }
    expect(hit).toBe(false);
  });
});
