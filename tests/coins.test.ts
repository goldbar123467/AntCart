import { beforeAll, describe, expect, it, vi } from "vitest";
import * as T from "three";

vi.mock("../src/render/courses/index.ts", async () => {
  const { streetLab } = await import("./helpers/streetLab");
  const line = [20, 26, 32, 38].map((d) => [d, 1] as const);
  return { layouts: { tokyo: { ...streetLab, coins: [...line, [44, 1, 2.5], [60, -2, 0, [2]], [90, 0]] } } };
});
let coins: import("../src/render/coins").Coins;
let spot: (d: number, lane: number, up?: number) => T.Vector3;
beforeAll(async () => {
  const course = await import("../src/render/course");
  const { standingCoins } = await import("../src/render/coins");
  coins = standingCoins(new T.Scene())!;
  spot = (d, lane, up = 0) => {
    const t = d / course.routeLength(),
      n = course.curve.getTangentAt(t);
    return course.curve.getPointAt(t).addScaledVector(new T.Vector3(-n.z, 0, n.x), lane).setY(course.laneHeight(t, lane) + 0.055 + up);
  };
});

describe("coins in lines", () => {
  it("ring a note higher along a line and start over after a pause", () => {
    coins.reset();
    const notes = [20, 26, 32, 38].map((d, i) => {
      const { count, note } = coins.take(spot(d, 1.4), 1.85, 0, 1 + i * 0.22);
      expect(count).toBe(1);
      return note;
    });
    expect(notes).toEqual([0, 1, 2, 3]);
    expect(coins.take(spot(90, 0), 1.85, 0, 9).note).toBe(0);
  });
  it("are taken once a lap and stand there again on the next", () => {
    coins.reset();
    expect(coins.take(spot(26, 1), 1.85, 0, 1).count).toBe(1);
    expect(coins.take(spot(26, 1), 1.85, 0, 1.1).count).toBe(0);
    expect(coins.take(spot(26, 1), 1.85, 1, 60).count).toBe(1);
  });
  it("can hang in the way of a jump, and only on some laps", () => {
    coins.reset();
    expect(coins.take(spot(44, 1), 1.85, 0, 1).count).toBe(0);
    expect(coins.take(spot(44, 1, 2.2), 1.85, 0, 1).count).toBe(1);
    expect(coins.take(spot(60, -2), 1.85, 0, 2).count).toBe(0);
    expect(coins.take(spot(60, -2), 1.85, 1, 60).count).toBe(1);
  });
  it("leave a kart alone that passes two metres away", () => {
    coins.reset();
    expect(coins.take(spot(20, 3.2), 1.85, 0, 1).count).toBe(0);
  });
});
