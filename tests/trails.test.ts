import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { trails, settleTrail, loadTrails, equipTrail } from "../src/game/economy/trails";
import { loadInventory, ownCosmetic, equipCosmetic } from "../src/game/economy/inventory";
import { TrailRun } from "../src/game/simulation/trailRun";
import { circuits } from "../src/game/simulation/roster";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("Course challenges", () => {
  it("requires two releases in one run in Tokyo", () => {
    const run = new TrailRun("tokyo");
    run.release("road");
    run.reset();
    run.release("air");
    run.release("road");
    expect(run.ready).toBe(false);
    run.release("water");
    expect(run.ready).toBe(true);
    run.reset();
    expect([run.boosts, run.ready]).toEqual([0, false]);
  });

  it("requires a clean landing on the same flight as the trick or high deck", () => {
    const roof = new TrailRun("roof"),
      yuzu = new TrailRun("yuzu");
    for (const run of [roof, yuzu]) {
      run.land(false, true, true);
      run.land(true, false, false);
      expect(run.ready).toBe(false);
      run.land(true, true, false);
    }
    expect([roof.ready, yuzu.ready]).toEqual([true, false]);
    yuzu.land(true, false, true);
    yuzu.land(false, false, false);
    expect(yuzu.ready).toBe(true);
  });

  it("distinguishes Metro drifts and one full three-gate dive", () => {
    const metro = new TrailRun("metro"),
      koi = new TrailRun("onsen");
    for (const run of [metro, koi]) {
      run.release("road");
      run.release("road");
      run.land(true, true, true);
      for (const n of [1, 2, 1, 2]) run.goldGate(n);
      expect(run.ready).toBe(false);
      run.release("water");
    }
    expect([metro.ready, koi.ready]).toEqual([true, false]);
    koi.goldGate(3);
    expect(koi.ready).toBe(true);
  });
});

describe("Trail locker", () => {
  it("covers all circuits with unique names", () => {
    expect(trails.map((t) => t.track)).toEqual(circuits.map((c) => c.id));
    expect(new Set(trails.map((t) => t.name)).size).toBe(trails.length);
  });

  it.each(trails)("requires both a full finish and the $name objective", (item) => {
    expect(equipTrail(item.track)).toBe(false);
    expect(settleTrail(item.track, 2, true)).not.toHaveProperty("trailPrize");
    expect(settleTrail(item.track, 3, false)).toEqual({ trailGoal: item.goal });
    expect(loadTrails().owned).toEqual([]);
    expect(settleTrail(item.track, 3, true)).toEqual({ trailPrize: item.name });
    expect(settleTrail(item.track, 3, true)).toEqual({});
    expect(loadTrails().owned).toEqual([item.track]);
  });

  it("keeps paints independent when switching and removing trails", () => {
    ownCosmetic("trophy-koi");
    equipCosmetic("trophy-koi");
    settleTrail("metro", 3, true);
    expect(equipTrail("metro")).toBe(true);
    settleTrail("roof", 3, true);
    expect(equipTrail("onsen")).toBe(false);
    expect(loadTrails().equipped).toBe("metro");
    expect(equipTrail("roof")).toBe(true);
    expect(loadTrails().equipped).toBe("roof");
    expect(equipTrail(null)).toBe(true);
    expect(loadTrails().equipped).toBeNull();
    expect(loadInventory().equippedCosmetic).toBe("trophy-koi");
  });

  it("sanitizes unknown, duplicated, broken and unearned entries", () => {
    store.set("antcarts:trails", "oops");
    expect(loadTrails().owned).toEqual([]);
    store.set("antcarts:trails", '{"owned":["bad","yuzu","yuzu",42],"equipped":"roof"}');
    expect(loadTrails()).toEqual({ owned: ["yuzu"], equipped: null });
    expect(settleTrail("bad", 3, true)).toEqual({});
  });

  it("never celebrates failed storage writes", () => {
    localStorage.setItem = () => {
      throw Error("quota");
    };
    expect(settleTrail("roof", 3, true)).not.toHaveProperty("trailPrize");
    expect(loadTrails().owned).toEqual([]);
    expect(equipTrail("roof")).toBe(false);
  });
});
