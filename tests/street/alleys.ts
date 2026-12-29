import type { CourseDef } from "../../src/render/courses/types";

// A made-up tight street race, to try the houses on before a real one exists:
// right angles and hairpins one after the other, nine to eleven metres wide.
const corners: [x: number, z: number, radius: number][] = [
  [30, 0, 14], [30, 48, 11], [74, 48, 11], [74, 8, 12], [118, 8, 14], [150, 70, 12], [96, 96, 13], [120, 150, 13],
  [40, 150, 12], [40, 104, 11], [-10, 104, 11], [-10, 150, 12], [-70, 150, 13], [-70, 96, 11], [-122, 96, 12],
  [-150, 140, 13], [-214, 120, 16], [-190, 52, 12], [-236, 30, 13], [-214, 0, 13],
];
/** A closed line through the corners, each rounded off, a point every 5 m. */
function round(path: typeof corners) {
  const start: [number, number] = [-93, 0],
    out: [number, number][] = [start];
  const stops: [number, number][] = [];
  path.forEach(([x, z, r], i) => {
    const a = i ? path[i - 1] : start,
      b = path[i + 1] ?? start;
    const u = [a[0] - x, a[1] - z],
      v = [b[0] - x, b[1] - z],
      [lu, lv] = [Math.hypot(u[0], u[1]), Math.hypot(v[0], v[1])];
    const half = Math.acos((u[0] * v[0] + u[1] * v[1]) / lu / lv) / 2,
      cut = Math.min(r / Math.tan(half), lu * 0.48, lv * 0.48);
    for (let k = 0; k <= 4; k++) {
      const t = k / 4,
        [p, w] = [(1 - t) ** 2, t * t];
      stops.push([x + (u[0] / lu) * cut * p + (v[0] / lv) * cut * w, z + (u[1] / lu) * cut * p + (v[1] / lv) * cut * w]);
    }
  });
  for (const [x, z] of [...stops, start]) {
    const [px, pz] = out[out.length - 1],
      n = Math.max(1, Math.round(Math.hypot(x - px, z - pz) / 8));
    for (let k = 1; k <= n; k++) out.push([px + ((x - px) * k) / n, pz + ((z - pz) * k) / n]);
  }
  out.pop();
  return out;
}
export const alleys: CourseDef = {
  name: "Test alleys",
  points: round(corners),
  road: [[0, 10, 10], [60, 10, 10], [100, 5.5, 5.5], [400, 5, 5], [500, 4.5, 4.5], [700, 5.5, 5.5], [1000, 5, 5]],
  height: [[0, 0], [200, 0], [380, 4], [462, 8], [504, 7], [540, 6], [610, 0.6], [752, 0]],
  bank: [[0, 0]],
  verges: [],
  islands: [],
  // One alley between two houses, short of a corner.
  forks: [{ name: "Alley", side: 1, entry: 616, exit: 752, rise: [[0, 0.6], [1, 0]], via: [[-28, 126], [-40, 126], [-52, 124]] }],
  flight: { ramp: 462, start: 480, end: 504, merge: 540, from: 9, to: 7 },
  water: { start: 880, end: 940, level: 0 },
  pads: [],
  hazards: [],
  items: [],
  story: [],
};
