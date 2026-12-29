// The game's own road formulas, for layouts that are not in the game yet.
//
// This mirrors src/render/course.ts. The game always wins: `node verify.mjs <id>`
// compares the two and tells you when somebody has changed the game and this
// file has to follow.
import * as THREE from "three";
import { eased, flowing, mod, smooth } from "../../../../src/render/courses/ease.ts";
export { THREE, eased, flowing, mod, smooth };
const { lerp, clamp, smootherstep: step } = THREE.MathUtils;

/** Half the width of a branch's deck, in metres. */
export const halfDeck = 3;
/** Street rules (draft): an alley leaves from the kerb of its street. */
export const mouthLane = 3.2;
/** Samples per lap in the exported ribbon. */
export const divisions = 768;

export function makeCurve(points) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    "centripetal",
  );
  curve.arcLengthDivisions = 4096;
  return curve;
}

/** A spot `along` metres past a branch mouth, on the mouth's own lane. */
export function mouthPoint(curve, lap, d, side, along = 0) {
  const p = curve.getPointAt(mod(d / lap, 1)),
    t = curve.getTangentAt(mod(d / lap, 1)),
    lane = side * mouthLane;
  return [p.x - t.z * lane + t.x * along, p.z + t.x * lane + t.z * along];
}

/** The curve of one branch. It runs ten metres along the main road at each end. */
export function branchPath(fork, curve, lap) {
  const at = ([x, z]) => new THREE.Vector3(x, 0, z);
  const mouth = (d, along) => at(mouthPoint(curve, lap, d, fork.side, along));
  const path = new THREE.CatmullRomCurve3(
    [mouth(fork.entry, 0), mouth(fork.entry, 10), ...fork.via.map(at), mouth(fork.exit, -10), mouth(fork.exit, 0)],
    false,
    "centripetal",
  );
  path.arcLengthDivisions = 1024;
  return path;
}

/** Everything the checks ask about a layout. Distances in lap metres, bank in
 * degrees, curvature in 1/m and positive to the right. */
export function mirror(def) {
  const curve = makeCurve(def.points),
    lap = curve.getLength();
  const ground = flowing(def.height, lap);
  const { flight, water, gaps = [] } = def,
    exitRamp = water.end - 19;

  function glide(d) {
    const span = flight.end - flight.start,
      u = clamp((d - flight.start) / span, 0, 1);
    return lerp(flight.from, flight.to, u) + 0.3 * span * u * (1 - u);
  }
  function underWater(d) {
    const { start, end, level } = water;
    if (d > exitRamp) return level - 5.36 * (1 - ((d - exitRamp) / (end - exitRamp)) ** 2);
    const reach = Math.min(56, 0.42 * (exitRamp - start));
    const dip = Math.min(10, Math.max(5.6, 0.09 * (end - start)));
    return level - dip * step(d, start, start + reach) + (dip - 5.36) * step(d, exitRamp - reach * 0.75, exitRamp);
  }
  function elevation(d) {
    d = mod(d, lap);
    if (d >= flight.start && d <= flight.end) return glide(d);
    if (d >= flight.ramp && d < flight.start) {
      const u = (d - flight.ramp) / (flight.start - flight.ramp);
      return lerp(ground(flight.ramp), flight.from, u * (0.2 + 0.8 * u));
    }
    if (d > flight.end && d < flight.merge) return lerp(flight.to, ground(d), step(d, flight.end + 14, flight.merge));
    if (d >= water.start && d <= water.end) return underWater(d);
    if (d < water.start && d > water.start - 29)
      return lerp(ground(d), water.level, step(d, water.start - 29, water.start));
    if (d > water.end && d < water.end + 32) return lerp(water.level, ground(d), step(d, water.end, water.end + 32));
    for (const g of gaps)
      if (d > g.start && d < g.end) {
        const u = (d - g.start) / (g.end - g.start);
        return lerp(ground(g.start), ground(g.end), u) + g.arc * 4 * u * (1 - u);
      }
    return ground(d);
  }
  /** The game fades banking out round the glide and the water. */
  function bank(d) {
    d = mod(d, lap);
    const air = 1 - step(d, flight.ramp - 36, flight.ramp) + step(d, flight.end + 18, flight.end + 64);
    const dry = 1 - step(d, water.start - 33, water.start - 3) + step(d, water.end + 3, water.end + 33);
    return eased(def.bank, d, lap) * air * dry;
  }
  const present = (piece, onLap) => !onLap || !piece.laps || piece.laps.includes(onLap);
  function verge(side, d, onLap = 0) {
    let width = 0;
    for (const v of def.verges) {
      if (v.side !== side || !present(v, onLap)) continue;
      const span = mod(v.end - v.start, lap),
        at = mod(d - v.start, lap);
      if (at < span) width = Math.max(width, v.width * smooth(at / 10) * smooth((span - at) / 10));
    }
    return width;
  }
  const point = (d) => curve.getPointAt(mod(d, lap) / lap),
    tangent = (d) => curve.getTangentAt(mod(d, lap) / lap);
  function curvature(d, reach = 3) {
    const a = tangent(d - reach),
      b = tangent(d + reach);
    return Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / (2 * reach);
  }
  const forks = def.forks.map((f) => {
    const path = branchPath(f, curve, lap),
      base = flowing(f.rise),
      { gap } = f;
    const height = (u) => {
      if (!gap || u <= gap.start || u >= gap.end) return base(u);
      const w = (u - gap.start) / (gap.end - gap.start);
      return lerp(base(gap.start), base(gap.end), w) + gap.arc * 4 * w * (1 - w);
    };
    return { ...f, path, length: path.getLength(), height, at: (u) => path.getPointAt(clamp(u, 0, 1)) };
  });
  return {
    def,
    curve,
    lap,
    ground,
    elevation,
    bank,
    present,
    verge,
    point,
    tangent,
    curvature,
    forks,
    edges: (d) => ({ left: eased(def.road, d, lap, 1), right: eased(def.road, d, lap, 2) }),
    islandHalf(island, d) {
      const u = mod(d - island.start, lap) / mod(island.end - island.start, lap);
      return u > 0 && u < 1 ? island.half * Math.sin(Math.PI * u) ** 0.6 : 0;
    },
    /** Whether d lies between a and b, also across the start line. */
    between: (d, a, b) => mod(d - a, lap) <= mod(b - a, lap),
  };
}
