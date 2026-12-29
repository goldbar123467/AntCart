// Says how much a road asks of its driver, for every map the game can load, or
// for layout files. A plan can be correct and still be dull. This shows where.
//
//   node .claude/skills/design-kart-track/scripts/shape.mjs                    all ten maps
//   node .claude/skills/design-kart-track/scripts/shape.mjs my-draft.json ...  drafts
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { mirror } from "./mirror.mjs";
const files = process.argv[1]?.endsWith('shape.mjs') ? process.argv.slice(2) : [];
const maps = files.length
  ? files.map((f) => [basename(f, ".json"), JSON.parse(readFileSync(f, "utf8"))])
  : process.argv[1]?.endsWith('shape.mjs') ? Object.entries((await import("../../../../src/render/courses/index.ts")).layouts) : [];

const step = 1.5, // metres
  bend = 1 / 120, // anything gentler counts as straight
  degrees = 180 / Math.PI;
export function shape(def) {
  const road = mirror(def),
    n = Math.round(road.lap / step),
    at = Array.from({ length: n }, (_, i) => (i * road.lap) / n);
  // Averaged over nine metres, so that a wobble is no corner.
  const curve = at.map((d) => road.curvature(d, 9));
  const flying = (d) => d > def.flight.ramp && d < def.flight.end;
  let longest = 0,
    from = 0;
  for (let i = 0, run = 0; i < 2 * n; i++) {
    run = Math.abs(curve[i % n]) < bend && !flying(at[i % n]) ? run + 1 : 0;
    if (run > longest && run <= n) [longest, from] = [run, at[(i - run + 1 + n) % n]];
  }
  const corners = [],
    first = Math.max(0, curve.findIndex((k) => Math.abs(k) < bend));
  for (let j = 0, sum = 0, side = 0; j <= n; j++) {
    const k = j === n ? 0 : curve[(first + j) % n],
      now = Math.abs(k) < bend ? 0 : Math.sign(k);
    if (now !== side) {
      if (Math.abs(sum) > 25) corners.push(Math.round(sum));
      [sum, side] = [0, now];
    }
    sum += now ? k * step * degrees : 0;
  }
  const width = at.map((d) => road.edges(d).left + road.edges(d).right),
    height = at.map((d) => road.elevation(d)).filter((_, i) => !flying(at[i]));
  return {
    lap: road.lap,
    bending: curve.filter((k) => Math.abs(k) >= bend).length / n,
    longest: longest * step,
    from,
    corners,
    uturns: corners.filter((c) => Math.abs(c) > 140).length,
    turning: corners.filter((c, i) => Math.sign(c) !== Math.sign(corners.at(i - 1))).length / (corners.length || 1),
    width: [Math.min(...width), Math.max(...width)],
    height: [Math.min(...height), Math.max(...height)],
  };
}
if (process.argv[1]?.endsWith('shape.mjs')) for (const [id, def] of maps) {
  const s = shape(def);
  console.log(
    `${id.padEnd(8)} ${s.lap.toFixed(0)} m, ${s.corners.length} corners, ${s.uturns} U-turns, ${(s.turning * 100).toFixed(0)}% change side, ` +
      `${(s.bending * 100).toFixed(0)}% of the lap bends, longest straight ${s.longest.toFixed(0)} m (${(s.longest / 28).toFixed(1)} s) from ${s.from.toFixed(0)}, ` +
      `width ${s.width.map((w) => w.toFixed(0)).join("-")} m (x${(s.width[1] / s.width[0]).toFixed(1)}), height ${s.height.map((h) => h.toFixed(0)).join(" to ")}`,
  );
}
