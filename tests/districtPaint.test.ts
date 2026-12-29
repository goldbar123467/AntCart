import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { awardFinishPaint, districtPaint, restoreFinishPaint } from "../src/game/economy/districtPaint";
import {
  buyItem,
  equipCosmetic,
  loadInventory,
  ownCosmetic,
  addPowerup,
} from "../src/game/economy/inventory";
import { longestRace, recordFor } from "../src/game/simulation/grandPrix";
import { circuits } from "../src/game/simulation/roster";
import { addCoins, getWallet } from "../src/game/economy/currency";
const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  vi.stubGlobal("localStorage", {
    getItem: (id: string) => storage.get(id) ?? null,
    setItem: (id: string, v: string) => storage.set(id, v),
    removeItem: (id: string) => storage.delete(id),
  });
});
afterEach(() => vi.unstubAllGlobals());
describe("District paints", () => {
  it("assigns one unique livery with three distinct colors to each course", () => {
    expect(districtPaint.map((p) => p.track).sort()).toEqual(circuits.map((c) => c.id).sort());
    for (const key of ["id", "name"] as const)
      expect(new Set(districtPaint.map((p) => p[key])).size).toBe(circuits.length);
    for (const { inks } of districtPaint) {
      expect(new Set(inks).size).toBe(3);
      for (const color of inks) expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
  it("protects locked designs from purchases, time trials and corrupt records", () => {
    addCoins(10000);
    storage.set("antcarts:mixtape:v1:tokyo:rookie", "{}");
    recordFor("rookie-tokyo-1", { place: 8, time: longestRace + 1 });
    for (const p of districtPaint) {
      expect(buyItem(p.id).ok).toBe(false);
      expect(equipCosmetic(p.id).equippedCosmetic).toBeNull();
      expect(awardFinishPaint(p.track)).toBeUndefined();
    }
    expect(getWallet().coins).toBe(10000);
    expect(loadInventory().ownedCosmetics).toEqual([]);
  });
  it.each(districtPaint)("awards $name exactly once for a classified finish", (p) => {
    expect(circuits.some((c) => c.id === p.track)).toBe(true);
    recordFor("pro-" + p.track + "-1", { time: 195, place: 8 });
    expect(awardFinishPaint(p.track)).toBe(p.name);
    expect(awardFinishPaint(p.track)).toBeUndefined();
    expect(loadInventory().ownedCosmetics).toEqual([p.id]);
    expect(equipCosmetic(p.id).equippedCosmetic).toBe(p.id);
    expect(equipCosmetic(null).equippedCosmetic).toBeNull();
  });
  it("honors previous races without replacing equipped gear or inventory", () => {
    ownCosmetic("wrap-crimson-mandible");
    equipCosmetic("wrap-crimson-mandible");
    addPowerup("powerup-sugar-cube-boost", 3);
    recordFor("elite-metro-1", { time: 156, place: 2 });
    restoreFinishPaint();
    restoreFinishPaint();
    expect(loadInventory()).toEqual({
      ownedCosmetics: ["wrap-crimson-mandible", "trophy-transfer"],
      equippedCosmetic: "wrap-crimson-mandible",
      powerupStock: { "powerup-sugar-cube-boost": 3 },
    });
  });
  it("does not celebrate a failed save", () => {
    recordFor("rookie-roof-1", { time: 201, place: 4 });
    localStorage.setItem = () => {
      throw Error("quota");
    };
    expect(awardFinishPaint("roof")).toBeUndefined();
  });
});
