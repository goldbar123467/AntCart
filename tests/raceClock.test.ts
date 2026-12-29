import { beforeEach, describe, expect, it, vi } from "vitest";
import { longestRace, raceLimitFor, recordFor } from "../src/game/simulation/grandPrix";

const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
  });
});

describe("the race clock", () => {
  it("stays at 215 seconds on ordinary laps", () => {
    for (const lap of [1150, 1376, 1502, 1550]) expect(raceLimitFor(lap)).toBe(215);
  });
  it("lets a beginner finish the long lap, and never cuts anybody off on Rookie", () => {
    // Measured on Midnight Tokyo: a first try takes 103 to 134 s a lap.
    expect(raceLimitFor(1922)).toBeGreaterThan(3 * 130);
    for (const lap of [1150, 1421, 1922]) expect(raceLimitFor(lap, "rookie")).toBe(longestRace);
    expect(raceLimitFor(1922, "elite")).toBe(raceLimitFor(1922, "pro"));
    expect(raceLimitFor(1926)).toBeGreaterThan(raceLimitFor(1600));
    expect(raceLimitFor(9999)).toBe(longestRace);
  });
});

describe("records on a road that changed", () => {
  const save = (id: string, best: object) => storage.set("antcarts:gp1:" + id, JSON.stringify(best));
  it("forgets a time from another road, but not that the circuit was finished", () => {
    recordFor("rookie-tokyo-1", { time: 150, place: 1 }, 1421.2);
    expect(recordFor("rookie-tokyo-1", undefined, 1421.4)?.time).toBe(150);
    expect(recordFor("rookie-tokyo-1", undefined, 1926)).toBeNull();
    expect(recordFor("rookie-tokyo-1")).not.toBeNull();
    // The first finish on the new road is a record, however slow.
    expect(recordFor("rookie-tokyo-1", { time: 240, place: 5 }, 1926)).toMatchObject({ time: 240, place: 5 });
    expect(recordFor("rookie-tokyo-1", { time: 230, place: 6 }, 1926)).toMatchObject({ time: 230, place: 5 });
  });
  it("keeps times from before records knew their lap where the road is the same", () => {
    save("pro-yuzu-1", { time: 149, place: 2 });
    save("pro-tokyo-1", { time: 149, place: 2 });
    expect(recordFor("pro-yuzu-1", undefined, 1448)?.time).toBe(149);
    expect(recordFor("pro-tokyo-1", undefined, 1926)).toBeNull();
    expect(recordFor("pro-tokyo-1")).not.toBeNull();
  });
});
