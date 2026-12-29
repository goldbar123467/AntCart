import { describe, expect, it } from "vitest";
import { fighter } from "../src/game/simulation/battle";
import { SoupWave, soakPace, soakTime } from "../src/game/simulation/soup";

const L = 1900,
  dt = 1 / 60;
const chase = { lap: 3, from: 98, to: 655, trigger: 122 };
/** Drives down the hill at a steady pace. `stops` are crashes: [second, seconds lost]. */
function ride(pace: number, stops: [number, number][] = [], shield = 0) {
  const wave = new SoupWave(chase, L, 8);
  const pack = Array.from({ length: 8 }, () => fighter(100));
  pack.forEach((r, i) => (r.distance = 2 * L + (i ? 900 + i * 40 : 100)));
  pack[0].shield = shield;
  let caught = -1,
    closest = Infinity,
    time = 0;
  while (pack[0].distance < 2 * L + 655 && time < 90) {
    time += dt;
    const crash = stops.some(([at, long]) => time > at && time < at + long);
    pack[0].distance += (wave.soaked[0] > 0 ? soakPace : crash ? 0 : pace) * dt;
    wave.tick(dt, pack, (i) => i === 0 && (caught = time));
    if (wave.state === "running" && time > 1.5) closest = Math.min(closest, wave.gap);
  }
  return { caught, closest, time, wave, pack };
}
describe("the soup that chases you", () => {
  it("sits at the back of a decent driver without catching them", () => {
    for (const pace of [25.5, 27, 29]) {
      const { caught, closest } = ride(pace);
      expect(caught).toBe(-1);
      expect(closest).toBeLessThan(45);
      expect(closest).toBeGreaterThan(6);
    }
  });
  it("forgives one crash and takes along whoever crashes twice or crawls", () => {
    expect(ride(26.5, [[6, 0.9]]).caught).toBe(-1);
    expect(ride(26.5, [[6, 1], [9, 1.2]]).caught).toBeGreaterThan(8);
    expect(ride(20).caught).toBeGreaterThan(2);
  });
  it("costs about two seconds, carries a kart along and does it once", () => {
    const lost = soakTime * (1 - soakPace / 27);
    expect(lost).toBeGreaterThan(1);
    const { wave, pack } = ride(20);
    expect(pack[0].distance).toBeGreaterThan(2 * L + 600);
    expect(wave.soaked[0]).toBe(0);
  });
  it("lets a shield, a jump and an alley off", () => {
    expect(ride(20, [], 9).caught).toBe(-1);
    const wave = new SoupWave(chase, L, 2),
      pack = [fighter(100), fighter(100)];
    pack[0].distance = 2 * L + 130;
    pack[1].distance = 2 * L + 160;
    pack[1].service = true;
    let hits = 0;
    for (let i = 0; i < 600; i++) wave.tick(dt, pack, () => hits++);
    expect(hits).toBe(1);
  });
  it("comes on lap three only, and again after a restart", () => {
    const wave = new SoupWave(chase, L, 1),
      pack = [fighter(100)];
    pack[0].distance = L + 300;
    wave.tick(dt, pack, () => {});
    expect(wave.state).toBe("waiting");
    pack[0].distance = 2 * L + 125;
    wave.tick(dt, pack, () => {});
    expect(wave.state).toBe("running");
    wave.reset();
    expect([wave.state, wave.gap]).toEqual(["waiting", Infinity]);
  });
});
