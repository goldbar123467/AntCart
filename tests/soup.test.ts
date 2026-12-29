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
    expect(ride(18).caught).toBeGreaterThan(2);
  });
  it("costs about two seconds, carries a kart along and does it once", () => {
    const lost = soakTime * (1 - soakPace / 27);
    expect(lost).toBeGreaterThan(1);
    const { wave, pack } = ride(18);
    expect(pack[0].distance).toBeGreaterThan(2 * L + 600);
    expect(wave.soaked[0]).toBe(0);
  });
  it("waits while the player spins, so that one hit stays one hit", () => {
    const wave = new SoupWave(chase, L, 1),
      pack = [fighter(100)];
    pack[0].distance = 2 * L + 122;
    let hits = 0;
    for (let t = 0; t < 18; t += dt) {
      pack[0].spin = t > 6 && t < 7.3 ? 1 : 0;
      pack[0].distance += (pack[0].spin ? 4 : 27) * dt;
      wave.tick(dt, pack, () => hits++);
    }
    expect(hits).toBe(0);
  });
  it("runs on after it had the player, and takes the leaders along too", () => {
    const wave = new SoupWave(chase, L, 2),
      pack = [fighter(100), fighter(100)];
    pack[0].distance = 2 * L + 122;
    pack[1].distance = 2 * L + 150;
    const met: number[] = [];
    for (let t = 0; t < 20; t += dt) {
      pack[0].distance += (wave.soaked[0] > 0 ? soakPace : 17) * dt;
      pack[1].distance += (wave.soaked[1] > 0 ? soakPace : 25) * dt;
      wave.tick(dt, pack, (i) => met.push(i));
    }
    expect(met).toEqual([0, 1]);
  });
  it("lets a shield, a jump and an alley off", () => {
    expect(ride(18, [], 9).caught).toBe(-1);
    const wave = new SoupWave(chase, L, 2),
      pack = [fighter(100), fighter(100)];
    pack[0].distance = 2 * L + 130;
    pack[1].distance = 2 * L + 160;
    pack[1].service = true;
    let hits = 0;
    for (let i = 0; i < 600; i++) wave.tick(dt, pack, () => hits++);
    expect(hits).toBe(1);
  });
  it("tells rivals to hurry in front of it and to stay out of its back", () => {
    const wave = new SoupWave(chase, L, 1),
      pack = [fighter(100)];
    expect(wave.advice(2 * L + 100)).toEqual({ hurry: 0, limit: Infinity });
    pack[0].distance = 2 * L + 140;
    for (let i = 0; i < 120; i++) wave.tick(dt, pack, () => {});
    expect(wave.advice(wave.front + 4).hurry).toBeGreaterThan(0.7);
    expect(wave.advice(wave.front + 30)).toEqual({ hurry: 0, limit: Infinity });
    // Six metres behind it a kart is slower than the soup, further back it may close up.
    expect(wave.advice(wave.front - 6).limit).toBeLessThan(wave.speed);
    expect(wave.advice(wave.front - 20).limit).toBeGreaterThan(wave.speed);
    expect(wave.advice(wave.front - 60).limit).toBe(Infinity);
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
