import { describe, expect, it, vi } from "vitest";
import { createArcadeKartState, stepArcadeKart } from "../src/game/arcadeKart";
import {
  abilities, applyTune, grant, isLoadout, isWorkshop, loadout, newWorkshop, odds,
  ownsLoadout, paintFor, paints, parcelRoll, parts, price, transact, type Workshop,
} from "../src/game/campaign/workshop";
import { Drift } from "../src/game/simulation/grandPrix";
import { chassis, drivers, tune } from "../src/game/simulation/roster";

const buy = (w: Workshop, id: string) => transact(w, { type: "buy", id });
const fit = (w: Workshop, id: string) => transact(w, { type: "fit", id });
const remove = (w: Workshop, id: string) => transact(w, { type: "remove", id });
const open = (w: Workshop, id: string, roll: number) => transact(w, { type: "open", id, roll });
const base = tune({ driver: 0, kart: 0 });

describe("the Tab 13 workshop", () => {
  it("fits the first Tokyo prize motor for Roof without touching the original build", () => {
    const initial = newWorkshop();
    const finish = grant(initial, 30, "tokyo");
    const roof = buy(finish, "motor");
    expect(initial).toEqual(newWorkshop());
    expect(finish.rivets).toBe(30);
    expect(loadout(finish).motor).toBe(0);
    expect(roof.rivets).toBe(0);
    expect(roof.parcels).toEqual(["tokyo"]);
    expect(applyTune(base, loadout(roof)).acceleration).toBeCloseTo(13.905);
    expect(base.acceleration).toBe(13.5);
    expect(isWorkshop(JSON.parse(JSON.stringify(roof)))).toBe(true);
  });

  it.each(parts)("charges exactly 30 then 60 for $name and refits the owned rank for free", ({ id }) => {
    const poor = grant(newWorkshop(), 29);
    expect(price(poor, id)).toBe(30);
    expect(buy(poor, id)).toBe(poor);
    expect(fit(poor, id)).toBe(poor);
    const one = buy(grant(poor, 1), id);
    expect(one.rivets).toBe(0);
    expect(one.fitted[id]).toBe(1);
    expect(price(one, id)).toBe(60);
    const short = grant(one, 59);
    expect(buy(short, id)).toBe(short);
    const two = buy(grant(short, 1), id);
    expect(two.rivets).toBe(0);
    expect(two.fitted[id]).toBe(2);
    expect(price(two, id)).toBeNull();
    expect(buy(two, id)).toBe(two);
    const stock = remove(two, id);
    expect(stock.fitted[id]).toBe(0);
    expect(stock.parts[id]).toBe(2);
    expect(fit(stock, id)).toEqual(two);
  });

  it.each(abilities)("lets $name be the one free ability, only after Metro", ({ id }) => {
    const locked = grant(newWorkshop(), 44);
    expect(price(locked, id)).toBeNull();
    expect(buy(locked, id)).toBe(locked);
    const bench = grant(locked, 0, "metro", true);
    expect(price(bench, id)).toBe(0);
    const one = buy(bench, id);
    expect(one.rivets).toBe(44);
    expect(one.active).toBe(id);
    expect(price(one, id)).toBe(45);
    expect(buy(one, id)).toBe(one);
    const two = buy(grant(one, 1), id);
    expect(loadout(two).rank).toBe(2);
    expect(price(two, id)).toBeNull();
    expect(buy(two, id)).toBe(two);
    const other = abilities.find((a) => a.id !== id)!.id;
    const short = remove(grant(two, 29), id);
    expect(loadout(short).rank).toBe(0);
    expect(price(short, other)).toBe(30);
    expect(buy(short, other)).toBe(short);
    const swapped = buy(grant(short, 1), other);
    expect(swapped.active).toBe(other);
    expect(swapped.rivets).toBe(0);
    expect(remove(swapped, id)).toBe(swapped);
    expect(fit(swapped, id).active).toBe(id);
    expect(isWorkshop(swapped)).toBe(true);
  });

  it("ignores bogus spending and grants, and keeps the expanded bench open", () => {
    const w = grant(newWorkshop(), 270, "metro", true);
    for (const id of ["__proto__", "constructor", "other", ""]) {
      expect(price(w, id)).toBeNull();
      expect(buy(w, id)).toBe(w);
      expect(fit(w, id)).toBe(w);
      expect(remove(w, id)).toBe(w);
    }
    for (const n of [-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER]) expect(grant(w, n)).toBe(w);
    expect(grant(w, 5, " ")).toBe(w);
    expect(grant(w, 5)).toEqual({ ...w, rivets: 275 });
    expect(parts.reduce((v, { id }) => buy(buy(v, id), id), w).rivets).toBe(0);
  });
});

describe("race snapshots", () => {
  it("gives every driver and chassis the same modifiers without lifting the speed caps", () => {
    const full = parts.reduce((w, { id }) => buy(buy(w, id), id), grant(newWorkshop(), 270));
    for (const driver of drivers.keys()) for (const kart of chassis.keys()) {
      const spec = tune({ driver, kart });
      const tuned = applyTune(spec, loadout(full));
      expect(tuned).toEqual({
        ...spec, acceleration: spec.acceleration * 1.06, turnRate: spec.turnRate * 1.04,
        grace: 0, landing: 0.1, trick: 0.1, resurface: 0,
      });
    }
  });

  it("actually accelerates and turns harder through the fixed 60 Hz arcade controller", () => {
    function drive(id?: string) {
      const w = grant(newWorkshop(), 30);
      const spec = applyTune(base, id ? loadout(buy(w, id)) : undefined);
      let state = createArcadeKartState();
      for (let tick = 0; tick < 60; tick++) {
        state = stepArcadeKart(state, {
          controls: { forward: true, backward: false, left: true, right: false },
          speedLimit: spec.maxSpeed, boostTimer: 0, finished: false, deltaSeconds: 1 / 60,
        }, spec);
      }
      return state;
    }
    const stock = drive();
    expect(drive("motor").speed).toBeCloseTo(stock.speed * 1.03);
    expect(drive("patch").heading).toBeCloseTo(stock.heading * 1.02);
  });

  it("extends the steering correction window without granting charge on the straight", () => {
    const bench = grant(newWorkshop(), 45, "metro", true);
    const one = buy(bench, "splice");
    const two = buy(one, "splice");
    function charge(w: Workshop, ticks: number, correction: number) {
      const drift = new Drift(applyTune(base, loadout(w)).grace);
      for (let i = 0; i < 36; i++) drift.tick(1 / 60, true, 0.75, 22);
      for (let i = 0; i < ticks; i++) drift.tick(1 / 60, true, correction, 22);
      return drift.tick(1 / 60, false, 0, 22);
    }
    expect(charge(bench, 16, 0)).toBe(0);
    expect(charge(one, 16, 0)).toBeGreaterThan(0);
    expect(charge(one, 20, 0)).toBe(0);
    expect(charge(two, 20, 0)).toBeGreaterThan(0);
    expect(charge(bench, 11, -0.7)).toBe(0);
    expect(charge(one, 11, -0.7)).toBeGreaterThan(0);
    expect(charge(two, 30, 0)).toBe(0);
  });

  it("caps a combined clean trick and spring at 0.20 s and never stacks inactive abilities", () => {
    const bench = grant(newWorkshop(), 210, "metro", true);
    const spring = buy(bench, "spring");
    const one = buy(spring, "catchlight");
    expect(applyTune(base, loadout(one))).toMatchObject({ landing: 0.05, trick: 0.13 });
    const two = buy(buy(one, "catchlight"), "spring");
    expect(applyTune(base, loadout(two))).toMatchObject({ landing: 0.1, trick: 0.2 });
    const water = buy(two, "bellows");
    expect(applyTune(base, loadout(water)).resurface).toBe(0.08);
    expect(applyTune(base, loadout(buy(water, "bellows")))).toMatchObject({
      landing: 0.1, trick: 0.1, resurface: 0.16, grace: 0,
    });
  });

  it("accepts an earlier rewind kit but rejects unowned or impossible equipment", () => {
    const kit = loadout(newWorkshop());
    const one = buy(buy(grant(newWorkshop(), 90, "metro", true), "splice"), "motor");
    expect(ownsLoadout(buy(one, "motor"), loadout(one))).toBe(true);
    expect(ownsLoadout(one, { ...kit, motor: 2 })).toBe(false);
    expect(ownsLoadout(one, { ...kit, paint: paints[0].id })).toBe(false);
    expect(ownsLoadout(one, { ...kit, ability: "splice", rank: 2 })).toBe(false);
    for (const bad of [null, {}, { ...kit, rank: 1 }, { ...kit, ability: "splice" }, { ...kit, motor: 3 }])
      expect(isLoadout(bad)).toBe(false);
    expect(applyTune(base, { ...kit, rank: 1, motor: 2 })).toEqual(applyTune(base));
  });
});

describe("sealed matchboxes", () => {
  function streak() {
    return [0, 60, 59, 87].reduce((w, roll, i) => open(grant(w, 0, String(i)), String(i), roll), newWorkshop());
  }

  it.each([false, true])("matches every published tier and item rate over all 400 tickets, guarantee %s", (guarantee) => {
    const w = grant(guarantee ? streak() : newWorkshop(), 0, "next");
    const rates = guarantee ? [0, 0, 98, 2] : [60, 28, 10, 2];
    const tiers = ["Common", "Rare", "Epic", "Legendary"];
    expect(odds(w)).toEqual(tiers.map((rarity, i) => ({ rarity, percent: rates[i], each: rates[i] / 4 })));
    const counts = new Map<string, number>();
    for (let roll = 0; roll < 400; roll++) {
      const next = open(w, "next", roll);
      const item = paintFor(next.receipts.at(-1)!.paint)!;
      const n = roll % 100;
      const tier = n >= 98 ? 3 : guarantee || n >= 88 ? 2 : n >= 60 ? 1 : 0;
      expect(item.rarity).toBe(tiers[tier]);
      expect(next.pity).toBe(tier >= 2 ? 0 : 1);
      expect(isWorkshop(next)).toBe(true);
      counts.set(item.id, 1 + (counts.get(item.id) ?? 0));
    }
    for (const { id, rarity } of paints) expect(counts.get(id) ?? 0).toBe(rates[tiers.indexOf(rarity)]);
  });

  it("uses a separate source and rejects the incomplete block of 16-bit tickets", () => {
    const samples = [65_200, 65_535, 65_199, 400, 1];
    const rng = vi.spyOn(Math, "random");
    try {
      vi.stubGlobal("crypto", { getRandomValues: (word: Uint16Array) => { word[0] = samples.shift()!; } });
      const draws = [parcelRoll(), parcelRoll(), parcelRoll()];
      expect(rng).not.toHaveBeenCalled();
      expect(draws).toEqual([399, 0, 1]);
      expect(samples).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
      rng.mockRestore();
    }
  });

  it("seals each award once and cannot reroll or grant another duplicate refund after reload", () => {
    const w = grant(grant(newWorkshop(), 30, "tokyo"), 30, "roof");
    expect(grant(w, 30, "roof")).toBe(w);
    for (const n of [-1, 0.1, 400, NaN]) expect(open(w, "roof", n)).toBe(w);
    expect(open(w, "missing", 1)).toBe(w);
    const first = open(w, "roof", 98);
    expect(first.parcels).toEqual(["tokyo"]);
    expect(first.paint).toBeNull();
    const earned = first.paints[0];
    const duplicate = open(fit(first, earned), "tokyo", 99);
    expect(duplicate.paint).toBe(earned);
    expect(duplicate.rivets).toBe(65);
    expect(duplicate.paints).toEqual([earned]);
    expect(duplicate.receipts[1]).toEqual({ id: "tokyo", paint: earned, duplicate: true, rivets: 5, pity: 0 });
    const reloaded = JSON.parse(JSON.stringify(duplicate));
    expect(isWorkshop(reloaded)).toBe(true);
    expect(open(reloaded, "tokyo", 0)).toBe(reloaded);
    expect(grant(reloaded, 30, "tokyo")).toBe(reloaded);
  });

  it("sells every paint directly, with distinct colours and no stat advantage", () => {
    expect(paints).toHaveLength(16);
    expect(new Set(paints.map((p) => p.id)).size).toBe(16);
    expect(new Set(paints.map((p) => p.inks.join(""))).size).toBe(16);
    for (const { id, rarity, inks } of paints) {
      const cost = { Common: 20, Rare: 35, Epic: 55, Legendary: 80 }[rarity];
      expect(inks.every((ink) => /^#[0-9a-f]{6}$/i.test(ink))).toBe(true);
      const poor = grant(newWorkshop(), cost - 1);
      expect(price(poor, id)).toBe(cost);
      expect(buy(poor, id)).toBe(poor);
      expect(fit(poor, id)).toBe(poor);
      const owned = buy(grant(poor, 1), id);
      expect(owned.rivets).toBe(0);
      expect(owned.paint).toBe(id);
      expect(buy(owned, id)).toBe(owned);
      expect(applyTune(base, loadout(owned))).toEqual(applyTune(base));
      expect(fit(remove(owned, id), id)).toEqual(owned);
    }
    const bought = buy(grant(newWorkshop(), 20, "tokyo"), paints[0].id);
    const duplicate = open(bought, "tokyo", 0);
    expect(duplicate.rivets).toBe(5);
    expect(isWorkshop(duplicate)).toBe(true);
  });

  it("rejects damaged inventories, repeated IDs, mismatched receipts and invented streaks", () => {
    const w = streak();
    expect(isWorkshop(w)).toBe(true);
    expect(isWorkshop(null)).toBe(false);
    expect(isWorkshop({})).toBe(false);
    const bad = [
      { rivets: -5 }, { rivets: 0.1 }, { bench: "false" }, { parts: null },
      { fitted: { ...w.fitted, motor: 1 } }, { abilities: { ...w.abilities, splice: 1 } },
      { active: "splice" }, { paints: ["unknown"] }, { paint: paints.at(-1)!.id },
      { parcels: [w.receipts[0].id] }, { parcels: ["a", "a"] }, { pity: 3 },
      { receipts: [null] }, { receipts: [w.receipts[0], w.receipts[0]] },
      { receipts: [{ ...w.receipts[0], rivets: 5 }, ...w.receipts.slice(1)] },
      { receipts: w.receipts.map((r, i) => i === 2 ? { ...r, duplicate: false, rivets: 0 } : r) },
      { receipts: [...w.receipts, { ...w.receipts[3], id: "fifth", pity: 5 }], pity: 5 },
    ];
    for (const patch of bad) expect(isWorkshop({ ...w, ...patch })).toBe(false);
  });
});
