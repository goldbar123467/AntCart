import { describe, expect, it } from "vitest";
import { KoiCurrent, finReach } from "../src/game/simulation/koiCurrent";

function run() {
  return new KoiCurrent({ start: 100, end: 300 });
}

describe("Koi Current", () => {
  it("pays once for two catches even after missing the first", () => {
    const relay = run();
    for (const [i, gate] of relay.stations.entries()) {
      const x = i ? gate.lane : 8;
      relay.tick(0, gate.distance - 1, x, true);
      expect(relay.tick(0, gate.distance, x, true)).toBe(i);
    }
    expect(relay.streaks).toBe(1);
    for (const gate of relay.stations) {
      relay.tick(0, gate.distance - 3, gate.lane, true);
      expect(relay.tick(0, gate.distance + 1, gate.lane, true)).toBe(0);
    }
    expect(relay.hits).toBe(2);
  });

  it("uses the crossing lane and rejects dry or spun-out crossings", () => {
    const relay = run();
    const [a, b, c] = relay.stations;
    relay.tick(0, a.distance - 1, a.lane + finReach - 0.1, true);
    expect(relay.tick(0, a.distance + 1, a.lane + finReach + 0.08, true)).toBe(1);
    relay.tick(0, b.distance - 1, b.lane, true);
    expect(relay.tick(0, b.distance + 1, b.lane, false)).toBe(0);
    relay.tick(0, c.distance - 1, c.lane + finReach + 0.1, true);
    expect(relay.tick(0, c.distance + 0.8, c.lane + finReach + 0.1, true)).toBe(0);
    expect(relay.next).toBe(3);
  });

  it("mirrors the second lap, zigzags on the last, and clears on retry", () => {
    const relay = run();
    const lines = [];
    for (let lap = 0; lap < 3; lap++) {
      relay.tick(lap, 0, 0, false);
      lines.push(relay.stations.map((g) => g.lane));
      expect(relay.hits).toBe(0);
      for (const [i, g] of relay.stations.entries()) {
        relay.tick(lap, g.distance - 0.2, g.lane, true);
        expect(relay.tick(lap, g.distance + 0.1, g.lane, true)).toBe(i + 1);
      }
    }
    expect(lines).toEqual([
      [-4, 0, 4],
      [4, 0, -4],
      [-4.6, 3.3, -3.6],
    ]);
    expect(relay.streaks).toBe(3);
    relay.reset();
    expect(relay.hits + relay.streaks + relay.next).toBe(0);
  });
});
