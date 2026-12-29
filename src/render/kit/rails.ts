import * as T from "three";
import { clearance, divisions, forks } from "../course";
import { beatStep, lap, onBranch, onRoad, rail, sample, snug, type Station } from "./ground";
import { INK, type Prop } from "./props";
import type { Mold } from "./mold";
import type { KitStyle } from "./style";

/** One stretch of one kind of barrier, listed by scripts/road.py. Stations
 * count road samples, or 96ths of a branch when `fork` is not 0. */
export type Run = [kind: "rail" | "guard" | "wall" | "fork" | "fence", side: 1 | -1, from: number, to: number, laps: string, fork: number];

/** Upright frame on the ground whose +Z looks at the road. */
export function stand(s: Station, lane: number, y: number, side: number) {
  const z = s.right.clone().multiplyScalar(-side),
    up = new T.Vector3(0, 1, 0);
  return new T.Matrix4().makeBasis(up.clone().cross(z), up, z).setPosition(s.at(lane, y));
}
export const roomy = (m: T.Matrix4, radius: number, height = 3) => {
  const e = m.elements;
  return clearance(e[12], e[14], e[13] - 1, e[13] + height) > radius;
};

interface Row {
  station: Station;
  lane: number;
  /** Counts steps from the start of the lap, so that patterns never jump. */
  i: number;
  /** Lap metre, on a branch that of its mouth. */
  d: number;
}
function rows([, side, from, to, laps, fork]: Run): Row[] {
  if (!fork)
    return Array.from({ length: to - from + 1 }, (_, j) => {
      const station = sample(from + j);
      return { station, lane: rail(station.d, side, Number(laps[0] ?? 0)), i: from + j, d: station.d };
    });
  const f = forks[fork - 1],
    metres = (f.length * (to - from)) / 96;
  const n = Math.max(1, Math.round(metres / (lap / divisions)));
  return Array.from({ length: n + 1 }, (_, j) => ({
    station: onBranch(f, (f.length * (from + ((to - from) * j) / n)) / 96),
    lane: side * f.half,
    i: j,
    d: f.cutIn * lap,
  }));
}

/** Joins the same corner of neighbouring cross-sections. Corners are given as
 * [out, up, dye of the face after it] and run up the inside and over. */
function loft(mold: Mold, side: number, path: Row[], shape: (row: Row) => [out: number, up: number, dye?: number][], glow = false) {
  let last: T.Vector3[] | undefined;
  for (const row of path) {
    const section = shape(row);
    const points = section.map(([x, y]) => row.station.at(row.lane + side * x, y));
    if (last)
      for (let k = 0; k + 1 < points.length; k++) {
        const dye = section[k][2];
        if (dye === undefined) continue;
        const [a, b] = side > 0 ? [k, k + 1] : [k + 1, k];
        mold.quad(last[a], last[b], points[b], points[a], dye, glow && dye !== INK ? "lit" : "rail");
      }
    last = points;
  }
}
const plinth = (style: KitStyle, top: number, wide = 1): [number, number, number?][] => [
  [0, 0.04, INK],
  [0.08, top, style.curb.top],
  [wide - 0.06, top + 0.05, style.curb.face],
  [wide, -0.73],
];
function bar(style: KitStyle, x: number, y: number, scale = 1, shift = 0) {
  const { radius, sides, paint, size, glow } = style.rail;
  return {
    glow,
    shape: (side: number) => (row: Row) => {
      const r = radius * scale * (size?.(row.i + shift) ?? 1);
      // Counter-clockwise from the inside foot, over the top, down the back.
      return Array.from({ length: sides + 1 }, (_, j): [number, number, number?] => {
        const a = -Math.PI * 0.75 - (2 * Math.PI * j) / sides;
        const hidden = sides > 5 && j === sides - 1;
        return [x + r * Math.cos(a), y + r * Math.sin(a), hidden ? undefined : paint(row.i + shift, j, side, row.d)];
      });
    },
  };
}
/** Stand props along a barrier, every `gap` metres measured where they stand. */
function march(mold: Mold, side: number, path: Row[], out: number, y: number, gap: number, prop: Prop, radius: number, first = gap / 2, size = 1) {
  let left = first,
    count = path[0].i;
  for (let k = 0; k + 1 < path.length; k++) {
    const a = path[k],
      b = path[k + 1];
    const p = a.station.at(a.lane + side * out),
      length = p.distanceTo(b.station.at(b.lane + side * out));
    while (left <= length) {
      const u = left / length;
      const m = stand(u < 0.5 ? a.station : b.station, 0, 0, side);
      const at = a.station.at(a.lane + side * out, y).lerp(b.station.at(b.lane + side * out, y), u);
      m.scale(new T.Vector3(size, size, size)).setPosition(at);
      if (roomy(m, radius)) prop(mold, m, count);
      count++;
      left += gap;
    }
    left -= length;
  }
}

/** Places behind a run of the main road's rail, one a beat, in step with the
 * other side. */
export function inStep([, side, from, to, laps]: Run, out: number): [i: number, at: T.Matrix4][] {
  const [a, b] = [from, to].map((i) => (i * lap) / divisions);
  const spots: [number, T.Matrix4][] = [];
  for (let i = Math.ceil(a / beatStep); i * beatStep < b; i++) {
    const s = onRoad(i * beatStep);
    spots.push([i, stand(s, rail(s.d, side, Number(laps[0] ?? 0)) + side * out, 0, side)]);
  }
  return spots;
}

/** Build a run of barrier and everything that stands on it. */
export function dressRun(mold: Mold, style: KitStyle, run: Run, props = mold) {
  const [kind, side] = run,
    path = rows(run);
  // A branch is always an alley. On the main road the narrowest spot decides.
  const tight = run[5] ? 1 : Math.max(...path.map((row) => snug(row.station.d)));
  const end = (row: Row, out: number, y: number) => {
    const m = stand(row.station, row.lane + side * out, y, side);
    if (roomy(m, 0.3)) style.post(mold, m, row.i);
  };
  if (kind === "rail" || kind === "fork") {
    const double = kind === "fork";
    loft(mold, side, path, () => plinth(style, 0.16));
    const bars = double ? [bar(style, 0.45, 0.5, 0.72), bar(style, 0.6, 1.12, 0.72, 4)] : [bar(style, 0.5, style.rail.height, 1 - 0.3 * tight)];
    for (const { glow, shape } of bars) loft(mold, side, path, shape(side), glow);
    end(path[0], 0.5, 0.16);
    end(path[path.length - 1], 0.5, 0.16);
    if (double) return march(mold, side, path, 0.55, 0.1, 7.4, style.post, 0.3);
    if (style.beat) for (const [i, m] of inStep(run, 1.25)) if (roomy(m, 0.6)) style.beat(mold, m, i);
    // In a street of houses the shops are the lamps.
    if (tight < 0.5) march(mold, side, path, 1.9, -0.4, 36, style.mast, 0.8, 14);
  } else if (kind === "guard") {
    loft(mold, side, path, () => plinth(style, 0.24));
    for (const y of [0.78, 1.36])
      loft(mold, side, path, ({ i }) => {
        const h = y - (i % 2 ? 0.16 : 0),
          c = style.cord;
        return [[0.41, h, c], [0.5, h + 0.09, c], [0.59, h, c], [0.5, h - 0.09, c], [0.41, h]];
      });
    for (const row of path) if (row.i % 2 === 0) end(row, 0.5, 0.2);
    if (tight < 0.5) march(mold, side, path, 1.5, -0.4, 36, style.mast, 0.6, 14);
  } else if (kind === "wall") {
    // Low enough between houses that you look over it into the corner.
    const size = 1 - 0.46 * (style.row.low ? 1 : tight),
      goods = style.town?.row(path[path.length >> 1].d) ?? style.row.props;
    loft(mold, side, path, () => plinth(style, 0.3 * size, 2 * size));
    march(props, side, path, 1.06 * size, 0.3 * size, style.row.spacing * size, (m, at, i) => goods[i % goods.length](m, at, i), 0.9 * size, undefined, size);
  }
}
