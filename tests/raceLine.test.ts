import { describe, expect, it } from "vitest";
import { bendPace, raceLine, roadPace } from "../src/game/simulation/raceLine";

/** A square of streets with rounded corners, a point every metre and a half. */
function block(side: number, radius: number) {
  const corners = [[0, 0], [side, 0], [side, side], [0, side]];
  const line: { x: number; z: number }[] = [];
  corners.forEach(([x, z], i) => {
    const next = corners[(i + 1) % 4],
      dx = Math.sign(next[0] - x), dz = Math.sign(next[1] - z);
    for (let d = radius; d < side - radius; d += 1.5) line.push({ x: x + dx * d, z: z + dz * d });
    const cx = next[0] - dx * radius - dz * radius, cz = next[1] - dz * radius + dx * radius;
    const from = Math.atan2(next[1] - dz * radius - cz, next[0] - dx * radius - cx);
    for (let a = 0; a < Math.PI / 2; a += 1.5 / radius) line.push({ x: cx + radius * Math.cos(from + a), z: cz + radius * Math.sin(from + a) });
  });
  return line;
}

describe("the way a tidy driver takes", () => {
  it("knows what the kart can do", () => {
    expect(bendPace(17)).toBeGreaterThan(27);
    expect(bendPace(17)).toBeLessThan(29);
    expect(bendPace(11)).toBeCloseTo(19.6, 0);
  });
  it("runs out, in and out again, and stays on the road", () => {
    const line = block(90, 11);
    const { lane, pace } = raceLine(line, () => ({ min: -3.5, max: 3.5 }));
    for (const l of lane) expect(Math.abs(l)).toBeLessThan(3.501);
    // These corners turn right, so the apex is on the right and the way in on the left.
    expect(Math.max(...lane)).toBeGreaterThan(3.2);
    expect(Math.min(...lane)).toBeLessThan(-2.5);
    // Faster than the middle of the road allows.
    const middle = raceLine(line, () => ({ min: -0.01, max: 0.01 }));
    expect(Math.min(...pace)).toBeGreaterThan(Math.min(...middle.pace) * 1.3);
  });
  it("brakes in time", () => {
    const line = block(90, 9);
    const { pace } = raceLine(line, () => ({ min: -0.5, max: 0.5 }));
    let hardest = 0;
    for (let i = 0; i < pace.length; i++) {
      const j = (i + 1) % pace.length;
      hardest = Math.max(hardest, (pace[i] ** 2 - pace[j] ** 2) / 3);
    }
    expect(hardest).toBeLessThan(26);
    expect(Math.min(...pace)).toBeLessThan(18);
  });
  it("has a pace for an alley with ends", () => {
    const points = block(60, 9).slice(0, 70);
    const pace = roadPace(points);
    expect(Math.min(...pace)).toBeLessThan(20);
    expect(Math.min(...pace)).toBeGreaterThan(12);
    expect(pace[0]).toBeGreaterThan(30);
  });
});
