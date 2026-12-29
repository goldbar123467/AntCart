import * as T from "three";
import {
  curvature,
  curve,
  divisions,
  edges,
  flight,
  forks,
  gaps,
  highLanding,
  islandHalf,
  islands,
  laneHeight,
  present,
  routeLength,
  verge,
  water,
  type Branch,
} from "../course";

/** A cross-section of a road: where any lane and height above it is. */
export interface Station {
  /** Metres along the lap, or along the branch. */
  d: number;
  center: T.Vector3;
  /** Horizontal unit vectors. */
  right: T.Vector3;
  ahead: T.Vector3;
  at(lane: number, y?: number, out?: T.Vector3): T.Vector3;
}
export const lap = routeLength();
export const mod = (d: number) => T.MathUtils.euclideanModulo(d, lap);
/** Metres from a to b along the lap, from minus half a lap to plus half. */
export const ahead = (a: number, b: number) => mod(b - a + lap / 2) - lap / 2;

function station(d: number, center: T.Vector3, tangent: T.Vector3, slope: number, curl: number): Station {
  const ahead = new T.Vector3(tangent.x, 0, tangent.z).normalize(),
    right = new T.Vector3(-ahead.z, 0, ahead.x);
  return {
    d,
    center,
    right,
    ahead,
    at: (lane, y = 0, out = new T.Vector3()) =>
      out.set(center.x + right.x * lane, center.y + lane * (slope + curl * lane) + y, center.z + right.z * lane),
  };
}
export function onRoad(d: number) {
  const t = mod(d) / lap;
  // Every lane height on a cross-section is one parabola. See laneHeight.
  const y = laneHeight(t),
    r = laneHeight(t, 10),
    l = laneHeight(t, -10);
  return station(d, curve.getPointAt(t).setY(y), curve.getTangentAt(t), (r - l) / 20, (r + l - 2 * y) / 200);
}
const kept = new Map<number, Station>();
/** The same, kept for each of the road's own samples. */
export function sample(i: number) {
  i = T.MathUtils.euclideanModulo(i, divisions);
  let s = kept.get(i);
  if (!s) kept.set(i, (s = onRoad((i * lap) / divisions)));
  return s;
}
const far = new T.Vector3();
/** A point on the paved road between samples. Cheap enough for thousands. */
export function spot(d: number, lane: number, y = 0, out = new T.Vector3()) {
  const x = (mod(d) / lap) * divisions,
    i = Math.floor(x);
  return sample(i).at(lane, y, out).lerp(sample(i + 1).at(lane, y, far), x - i);
}
export function onBranch(fork: Branch, d: number) {
  const u = T.MathUtils.clamp(d / fork.length, 0, 1);
  const a = fork.point(Math.max(0, u - 0.002)),
    b = fork.point(Math.min(1, u + 0.002));
  return station(d, fork.point(u), b.sub(a), 0, 0);
}
/** Lane of the rail on one side. On lap 0 a verge counts at its widest. */
export function rail(d: number, side: number, lapNumber = 0) {
  const t = mod(d) / lap,
    e = edges(t),
    v = verge(t, lapNumber);
  return side < 0 ? -(e.left + v.left) : e.right + v.right;
}
export const paint = (d: number, side: number) => {
  const e = edges(mod(d) / lap);
  return side < 0 ? -e.left : e.right;
};

/** How narrow the street is: 0 on an open road, 1 between house fronts at
 * eleven metres. Whatever stands beside the road shrinks with it, so that it
 * never comes between a player and the kart. */
export const snug = (d: number) => T.MathUtils.clamp((16 - paint(d, 1) + paint(d, -1)) / 5, 0, 1);

/** What stands along the rail stands in step on both sides. A beat of the song
 * lasts 0.34 s, which is 9.45 m at 28 m/s, so a clean lap passes one a beat. */
export const beatStep = lap / Math.round(lap / 9.45);

/** Stretches without ordinary road surface to paint on. */
export const bare = (d: number) => {
  d = mod(d);
  return (
    (d > flight.ramp - 2 && d < (highLanding.raised ? highLanding.end : flight.end + 6)) ||
    (d > water.start - 2 && d < water.end + 2) ||
    gaps.some((g) => d > g.start - 18 && d < g.end + 2)
  );
};
/** Within the mouth of any branch, give or take `pad` metres. */
export const mouthNear = (d: number, pad: number, side = 0) =>
  forks.some(
    (f) =>
      (!side || f.side === side) &&
      [f.cutIn, f.cutOut].some((t, end) => {
        const past = ahead(t * lap, d);
        return end ? past > -pad - 24 && past < pad : past > -pad && past < pad + 24;
      }),
  );

export interface Corner {
  start: number;
  apex: number;
  end: number;
  /** 1 bends right, -1 bends left. */
  way: 1 | -1;
  /** Tightest radius in metres. */
  radius: number;
}
/** Every bend tighter than about 80 m, in lap order. `end` may pass the line. */
export const corners: Corner[] = (() => {
  const n = divisions,
    step = lap / n;
  const raw = Array.from({ length: n }, (_, i) => curvature(i / n));
  const k = raw.map((_, i) => [-2, -1, 0, 1, 2].reduce((s, j) => s + raw[(i + j + n) % n], 0) / 5);
  const turning = (i: number) => (Math.abs(k[(i + n) % n]) > 1 / 80 ? Math.sign(k[(i + n) % n]) : 0);
  const found: Corner[] = [];
  let first = 0;
  while (first < n && turning(first)) first++;
  for (let i = first; i < first + n; i++) {
    const way = turning(i);
    if (!way) continue;
    let j = i,
      top = i;
    while (turning(j) === way && j < first + n) {
      if (Math.abs(k[j % n]) > Math.abs(k[top % n])) top = j;
      j++;
    }
    if ((j - i) * step > 9)
      found.push({ start: i * step, apex: top * step, end: j * step, way: way > 0 ? -1 : 1, radius: 1 / Math.abs(k[top % n]) });
    i = j - 1;
  }
  return found;
})();

/** The lane a fast kart would take: pull a string tight round the lap, keeping
 * it off the edges and to the open side of any median. */
export const line = (() => {
  const n = 256,
    gap = 1.9;
  const at = Array.from({ length: n }, (_, i) => onRoad((i * lap) / n));
  const bounds = at.map(({ d }) => {
    let lo = paint(d, -1) + gap,
      hi = paint(d, 1) - gap;
    for (const m of islands) {
      if (!present(m, 0)) continue;
      const half = Math.max(islandHalf(m, d), islandHalf(m, d + 14), islandHalf(m, d - 8));
      if (!half) continue;
      if (hi - m.lane > m.lane - lo) lo = Math.max(lo, m.lane + half + gap);
      else hi = Math.min(hi, m.lane - half - gap);
    }
    return [lo, Math.max(lo + 0.1, hi)];
  });
  const lane = bounds.map(([lo, hi]) => (lo + hi) / 2);
  const p = at.map((s, i) => s.at(lane[i]));
  const chord = new T.Vector3();
  for (let pass = 0; pass < 260; pass++)
    for (let j = 0; j < n; j++) {
      const i = pass % 2 ? n - 1 - j : j;
      const s = at[i];
      chord.lerpVectors(p[(i + n - 1) % n], p[(i + 1) % n], 0.5).sub(s.center);
      const want = chord.x * s.right.x + chord.z * s.right.z;
      lane[i] = T.MathUtils.clamp(lane[i] + 1.5 * (want - lane[i]), bounds[i][0], bounds[i][1]);
      s.at(lane[i], 0, p[i]);
    }
  return (d: number) => {
    const x = (mod(d) / lap) * n,
      i = Math.floor(x);
    return T.MathUtils.lerp(lane[i % n], lane[(i + 1) % n], x - i);
  };
})();
