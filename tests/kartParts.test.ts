import { beforeAll, describe, expect, it } from "vitest";
import * as T from "three";
import {
  chassisIds, cleanLoadout, fittedIn, kartParts, kartsOut, loadLoadout, partOf, unfinished, partRarities, rivalLoadout, RIDES_STORAGE_KEY,
  sameLoadout, saveLoadout, slots, slotsOf, stockLoadout, stockOf, traitNames, traitsOf, type Loadout,
} from "../src/game/kartParts";
import { chassis, drivers, loadBuild, traitBars, tune } from "../src/game/simulation/roster";
import { currentCup } from "../src/game/simulation/cups";
import { animateRacer, bounceRacer, createRacer, disposeRacer, hasPart, loadoutOf, refitRacer, slotSpot } from "../src/render/karts";
import { rideName, traitChips } from "../src/ui/screens/partsRack";
import { shippedKit } from "./helpers/kit";

function withStorage(run: (box: Map<string, string>) => void) {
  const box = new Map<string, string>();
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) },
  });
  try {
    run(box);
  } finally {
    if (old) Object.defineProperty(globalThis, "localStorage", old);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
}
/** Seconds in a race of two and a half minutes. A guess from scripted laps on Tokyo and Yuzu. */
const worth = { speed: 5, accel: 0.6, turn: 14, drift: 8, boost: 0.8, mass: 0 };

describe("the list of parts", () => {
  it("names every part once, with something for Tick to say", () => {
    expect(new Set(kartParts.map((p) => p.slot + p.id)).size).toBe(kartParts.length);
    expect(new Set(kartParts.map((p) => p.name)).size).toBe(kartParts.length);
    expect(new Set(kartParts.map((p) => p.line)).size).toBe(kartParts.length);
    for (const part of kartParts) {
      expect(partRarities).toContain(part.rarity);
      expect(part.id).toMatch(/^[a-z]+$/);
      expect(part.line.length, part.id).toBeGreaterThan(20);
      expect(part.line.length, part.id).toBeLessThan(100);
    }
    for (const slot of slots) expect(kartParts.some((p) => p.slot === slot && p.rarity === "base"), slot).toBe(true);
  });

  it("knows every kart in all lists, and has a part for every slot it came with", () => {
    expect(chassis).toHaveLength(chassisIds.length);
    expect(chassisIds.slice(kartsOut()).every((id) => unfinished.includes(id))).toBe(true);
    const worn = new Set<string>();
    chassisIds.forEach((_, kart) => {
      for (const slot of slots) {
        const id = stockOf(kart, slot);
        if (!id) continue;
        expect(partOf(slot, id)?.rarity, slot + id).toBe("base");
        expect(worn.has(slot + id), slot + id).toBe(false);
        worn.add(slot + id);
      }
    });
  });

  it("gives and takes", () => {
    for (const { slot, id, rarity, traits = {} } of kartParts) {
      const values = Object.values(traits);
      if (rarity === "base") {
        expect(values, slot + id).toEqual([]);
        continue;
      }
      expect(values.some((v) => v > 0), slot + id).toBe(true);
      expect(values.some((v) => v < 0), slot + id).toBe(true);
      expect(values).not.toContain(0);
    }
  });

  it("never lets one part decide a race", () => {
    for (const { slot, id, traits = {} } of kartParts) {
      const seconds = traitNames.reduce((sum, key) => sum + (traits[key] ?? 0) * worth[key], 0);
      expect(Math.abs(seconds), slot + id).toBeLessThan(1.3);
    }
  });

  it("keeps any kart in any clothes within sane bounds", () => {
    // Parts add up, so the most and the least of each slot bound every loadout.
    chassis.forEach((_, kart) => {
      for (const key of traitNames) {
        let most = 0,
          least = 0;
        for (const slot of slotsOf(kart)) {
          const all = kartParts.filter((p) => p.slot === slot).map((p) => p.traits?.[key] ?? 0);
          most += Math.max(0, ...all);
          least += Math.min(0, ...all);
        }
        const limit = { speed: 1.2, accel: 2.6, turn: 0.17, drift: 0.17, boost: 3.2, mass: 26 }[key];
        expect(most, key).toBeLessThan(limit);
        expect(-least, key).toBeLessThan(limit);
      }
    });
  });
});

describe("tuning", () => {
  it("leaves a kart without parts exactly as it was", () => {
    drivers.forEach((d, driver) =>
      chassis.forEach((c, kart) => {
        const plain = tune({ driver, kart });
        expect(plain.maxSpeed).toBe(c.speed + d.speed);
        expect(plain.acceleration).toBe(c.accel + d.accel);
        expect(plain.turnRate).toBe(c.turn + d.turn);
        expect(plain.mass).toBe(c.mass + d.mass);
        expect(plain.boostSpeed).toBe(c.speed + d.speed + 14);
        expect(tune({ driver, kart, gear: stockLoadout() })).toEqual(plain);
      }),
    );
  });

  it("adds up what is worn, and ignores what the chassis cannot carry", () => {
    const gear = { ...stockLoadout(), wheels: "cap", engine: "musicbox" };
    const plain = tune({ driver: 0, kart: 0 }),
      dressed = tune({ driver: 0, kart: 0, gear });
    const cap = partOf("wheels", "cap")!.traits!,
      box = partOf("engine", "musicbox")!.traits!;
    expect(dressed.acceleration).toBeCloseTo(plain.acceleration + cap.accel! + box.accel!, 9);
    expect(dressed.maxSpeed).toBeCloseTo(plain.maxSpeed + cap.speed! + box.speed!, 9);
    const older = chassisIds.findIndex((_, kart) => !slotsOf(kart).includes("engine"));
    if (older >= 0) expect(traitsOf(older, gear).accel).toBe(cap.accel);
    for (const row of traitBars(dressed)) expect(row.points).toBeGreaterThan(5);
  });

  it("reads the saved parts for the race without passing them on", () =>
    withStorage(() => {
      saveLoadout(0, { ...stockLoadout(), wheels: "coin" });
      const build = loadBuild(new URLSearchParams("driver=1&kart=0"));
      expect(tune(build).maxSpeed).toBeGreaterThan(tune({ driver: 1, kart: 0 }).maxSpeed);
      expect({ ...build }).toStrictEqual({ driver: 1, kart: 0 });
      expect(JSON.parse(JSON.stringify(build))).toStrictEqual({ driver: 1, kart: 0 });
      const cup = currentCup(new URL("http://a/?cup=pirate&start=1&field=7&round=1"), build, "tokyo", "rookie")!;
      expect(cup.run).not.toHaveProperty("gear");
    }));
});

describe("the save", () => {
  it("loads what is there, and stock for anything it does not know", () =>
    withStorage((box) => {
      expect(loadLoadout(0)).toEqual(stockLoadout());
      box.set(RIDES_STORAGE_KEY, "not json");
      expect(loadLoadout(0)).toEqual(stockLoadout());
      // Written before there was a `design`, with a part from the future.
      box.set(RIDES_STORAGE_KEY, JSON.stringify({ razor: { wheels: "coin", tail: "jetpack", number: 13, finish: "gloss" } }));
      expect(loadLoadout(0)).toEqual({ ...stockLoadout(), wheels: "coin", number: 13 });
    }));

  it("keeps keys of a newer version when it writes", () =>
    withStorage((box) => {
      box.set(RIDES_STORAGE_KEY, JSON.stringify({ razor: { wheels: "coin", sprayed: ["a"] }, hovercraft: { nose: "fish" } }));
      saveLoadout(0, { ...loadLoadout(0), design: "my-first" });
      const all = JSON.parse(box.get(RIDES_STORAGE_KEY)!);
      expect(all.hovercraft).toEqual({ nose: "fish" });
      expect(all.razor.sprayed).toEqual(["a"]);
      expect(all.razor.design).toBe("my-first");
      expect(loadLoadout(0).wheels).toBe("coin");
    }));

  it("cleans rivals, too", () => {
    for (let i = 0; i < 40; i++) {
      const wear = rivalLoadout(i * 977, i % 7);
      expect(sameLoadout(cleanLoadout(wear), wear)).toBe(true);
    }
  });
});

describe("rivals", () => {
  const colors = [0x32d774, 0xffc522, 0x297cff, 0xad4aff, 0x00e5ff, 0xff7821, 0xff54a1];
  it("come back in the same clothes, and in others than their neighbours", () => {
    for (const color of colors) expect(rivalLoadout(color, 2)).toEqual(rivalLoadout(color, 2));
    chassisIds.forEach((_, kart) => {
      const field = colors.map((color) => rivalLoadout(color, kart));
      for (const slot of slots.filter((s) => s !== "topper"))
        expect(new Set(field.map((w) => fittedIn(kart, slot, w))).size, slot).toBeGreaterThanOrEqual(4);
      for (const wear of field) expect(wear.finish).not.toBe("chrome");
    });
  });
});

describe("the rack", () => {
  it("puts gains first and shows strength in arrows", () => {
    for (const { traits } of kartParts) {
      const chips = traitChips(traits);
      expect(chips.map((c) => c.up)).toEqual([...chips.map((c) => c.up)].sort((a, b) => Number(b) - Number(a)));
      for (const c of chips) expect(c.arrows).toBeGreaterThan(0);
    }
  });
  it("finds a name for every kart", () => {
    chassis.forEach((_, kart) => {
      for (let i = 0; i < 60; i++) expect(rideName(kart, rivalLoadout(i * 31))).toMatch(/^\S.{2,24}$/);
      expect(rideName(kart, stockLoadout()).length).toBeGreaterThan(3);
    });
  });
});

describe("the models", () => {
  let kit: T.Group;
  beforeAll(async () => {
    kit = await shippedKit();
  });
  const wearing = (slot: (typeof slots)[number], id: string): Loadout => ({ ...stockLoadout(), [slot]: id });

  it("has one for every part on the list", () => {
    expect(kartParts.filter((p) => !hasPart(kit, p.slot, p.id)).map((p) => p.slot + "_" + p.id)).toEqual([]);
  });

  it("fits every part and every chassis, and changes them in place", { timeout: 20_000 }, () => {
    // All chassis share the same sockets. Dealing the parts out over the karts
    // tries each part once and each kart many times, and stays cheap as both grow.
    chassis.forEach((_, kart) => {
      const racer = createRacer(kit, undefined, kart % 4, kart, undefined, stockLoadout());
      for (const slot of slotsOf(kart)) {
        expect(slotSpot(kart, slot).length(), slot).toBeGreaterThan(0.2);
        const karts = chassis.map((_, k) => k).filter((k) => slotsOf(k).includes(slot));
        kartParts.filter((p) => p.slot === slot).forEach((part, i) => {
          if (karts[i % karts.length] !== kart) return;
          const wear = wearing(slot, part.id);
          refitRacer(racer, wear);
          animateRacer(racer, 1 / 60, 20, 0.5, 0, 0, false);
          expect(loadoutOf(racer)).toEqual(wear);
          expect(fittedIn(kart, slot, wear)).toBe(part.id);
        });
      }
      disposeRacer(racer);
    });
  });

  it("carries the heaviest mix of parts inside the joint and paint budget", () => {
    // The part with the most paints and the one with the most joints in each slot.
    const count = (name: string, of: (o: T.Object3D) => string | undefined) => {
      const all = new Set<string>();
      kit.getObjectByName(name)!.traverse((o) => { const v = of(o); if (v) all.add(v); });
      return all.size;
    };
    for (const of of [
      (o: T.Object3D) => (o instanceof T.Mesh ? (o.material as T.Material).name : undefined),
      (o: T.Object3D) => (o.userData.motion ? o.uuid : undefined),
    ]) {
      const wear = stockLoadout();
      for (const slot of slotsOf(0)) {
        const pool = kartParts.filter((p) => p.slot === slot && hasPart(kit, slot, p.id));
        const size = (id: string) => count(slot[0].toUpperCase() + slot.slice(1) + "_" + id, of);
        const best = pool.reduce((a, b) => (size(b.id) > size(a.id) ? b : a));
        wear[slot] = best.id === stockOf(0, slot) ? null : best.id;
      }
      for (let driver = 0; driver < drivers.length; driver++) {
        const racer = createRacer(kit, undefined, driver, 0, undefined, wear);
        animateRacer(racer, 1 / 60, 0, 0, 0, 0, false);
        disposeRacer(racer);
      }
    }
  });

  it("lights the road only when asked to, with one draw", () => {
    const racer = createRacer(kit, undefined, 0, 0, undefined, stockLoadout());
    const lights = () => racer.children.filter((c) => c.name === "Underglow").length;
    expect(lights()).toBe(0);
    refitRacer(racer, { ...stockLoadout(), glow: "#21e6ff" });
    expect(lights()).toBe(1);
    refitRacer(racer, { ...stockLoadout(), glow: "#ff2e6e" });
    expect(lights()).toBe(1);
    refitRacer(racer, stockLoadout());
    expect(lights()).toBe(0);
    disposeRacer(racer);
  });

  it("settles after a bump, a bend and a brake", () => {
    const racer = createRacer(kit, undefined, 0, 0, undefined, stockLoadout());
    bounceRacer(racer, 2);
    for (let i = 0; i < 400; i++) animateRacer(racer, [1 / 144, 1 / 30, 0.09][i % 3], i < 200 ? 30 : 0, i < 200 ? Math.sin(i) : 0, i % 50 < 20 ? 1 : 0, i === 90 ? 1 : 0, false);
    racer.traverse((o) => expect(Number.isFinite(o.matrix.elements[0] + o.position.y + o.rotation.x)).toBe(true));
    disposeRacer(racer);
  });
});
