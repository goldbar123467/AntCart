import { describe, expect, it } from "vitest";
import { LapTape, HZ, STRIDE, splitTime, readTape, saveTape, tapeKey, withParts } from "../src/game/lapTape";
import { stockLoadout } from "../src/game/kartParts";
const key = tapeKey("roof", "rookie");
const build = { driver: 2, kart: 1 };
function storage() {
  const data = new Map<string, string>();
  return {
    getItem: (id: string) => data.get(id) ?? null,
    setItem: (id: string, value: string) => data.set(id, value),
  };
}
const store = storage();
const sample = (lap: LapTape, x: number, finish = false) =>
  lap.step(x, { x, y: -26.27, z: 511.173 }, { x: 0, y: 1, z: 0, w: 0 }, 32, -0.29, 0.5, 0, finish);
function travel(lap: LapTape, n: number) {
  if (lap.ticks < 0) sample(lap, 0);
  for (let i = 1; i <= n; i++) sample(lap, (100 * i) / n, i === n);
}
describe("FM 88.8 lap tapes", () => {
  it("ignores the standing grid and stores a short terminal frame for a non-divisible crossing", () => {
    const lap = new LapTape(key, 100, build, store);
    sample(lap, -16);
    expect(lap.ticks).toBe(-1);
    travel(lap, 201);
    expect(lap.best?.frames.length).toBe(52 * STRIDE);
    expect(lap.best?.ticks).toBe(201);
    expect(lap.times).toEqual([201 / HZ]);
    expect(lap.elapsed).toBe(0);
    const stored = readTape(key, 100, store)!;
    expect(stored).toEqual(lap.best);
    expect(stored.frames[2] / 50).toBeCloseTo(-26.27, 1);
    expect(stored.frames[3] / 50).toBeCloseTo(511.173, 1);
    expect(splitTime(stored, 99.75)).toBeCloseTo(200.5 / HZ, 4);
    expect(splitTime(stored, 110)).toBe(201 / HZ);
  });
  it("retains the best lap across a slower lap, a retry and a new controller", () => {
    const disk = storage();
    const lap = new LapTape(key, 100, build, disk);
    travel(lap, 222);
    travel(lap, 240);
    travel(lap, 200);
    expect(lap.best?.ticks).toBe(200);
    expect(lap.times).toHaveLength(3);
    lap.reset();
    expect(lap.times).toEqual([]);
    expect(lap.best?.ticks).toBe(200);
    expect(lap.ticks).toBe(-1);
    expect(lap.improved).toBe(false);
    const copy = new LapTape(key, 100, { driver: 0, kart: 3 }, disk);
    travel(copy, 231);
    expect(copy.best?.driver).toBe(build.driver);
    expect(copy.best?.kart).toBe(build.kart);
    expect(copy.improved).toBe(false);
    expect(readTape(tapeKey("metro", "rookie"), 100, disk)).toBeNull();
    expect(readTape(tapeKey("roof", "pro"), 100, disk)).toBeNull();
    expect(readTape(key, 112, disk)).toBeNull();
  });
  it("keeps split times monotonic on a reverse and retains actual poses", () => {
    const lap = new LapTape(key, 100, build, storage());
    for (let i = 0; i <= 200; i++) sample(lap, i > 20 && i < 40 ? 4 : i * 0.5, i === 200);
    const tape = lap.best!;
    expect(tape.frames[6 * STRIDE]).toBe(100);
    expect(tape.frames[6 * STRIDE + 1]).toBe(200);
    expect(splitTime(tape, 10)).toBeCloseTo(20 / HZ);
    expect(splitTime(tape, 10.2)).toBeGreaterThan(36 / HZ);
  });
  it("remembers the parts a time was made with, and knows an old tape was driven as built", () => {
    const disk = storage();
    const plain = new LapTape(key, 100, build, disk);
    travel(plain, 240);
    expect(readTape(key, 100, disk)).not.toHaveProperty("gear");
    expect(withParts(plain.best!)).toBe(false);
    expect(plain.tuned).toBe(false);
    const gear = { ...stockLoadout(), wheels: "coin", number: 13, finish: "pearl" as const };
    const dressed = new LapTape(key, 100, { ...build, gear }, disk);
    expect(dressed.tuned).toBe(true);
    travel(dressed, 200);
    const back = readTape(key, 100, disk)!;
    expect(back.gear).toEqual(gear);
    expect(withParts(back)).toBe(true);
    // Paint and numbers win no time.
    expect(withParts({ kart: 1, gear: { ...stockLoadout(), number: 99, finish: "chrome" } })).toBe(false);
    disk.setItem(key, disk.getItem(key)!.replace('"coin"', '"jetpack"'));
    expect(readTape(key, 100, disk)!.gear!.wheels).toBeNull();
  });
  it("tolerates blocked storage and malformed saved data", () => {
    const blocked = () => {
      throw Error("blocked");
    };
    const lap = new LapTape(key, 100, build, { getItem: blocked, setItem: blocked });
    travel(lap, 231);
    expect(lap.persisted).toBe(false);
    expect(lap.best?.ticks).toBe(231);
    const disk = storage();
    for (const bad of ["{", "null", "{}", '{"ticks":110,"driver":1,"kart":3,"data":"a!"}']) {
      disk.setItem(key, bad);
      expect(readTape(key, 100, disk)).toBeNull();
    }
    saveTape(key, { ...lap.best!, kart: 19 }, disk);
    expect(readTape(key, 100, disk)).toBeNull();
    lap.best!.frames[5] = 0;
    saveTape(key, lap.best!, disk);
    expect(readTape(key, 100, disk)).toBeNull();
  });
});
