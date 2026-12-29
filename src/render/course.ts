import * as THREE from "three";
import type { CourseDef, Laps } from "./courses/types";
import { eased, flowing, mod, smooth } from "./courses/ease.ts";
import { gateBeat } from "../game/simulation/gate.ts";
import { branchHalf, mouthLane } from "../game/simulation/junction.ts";
import { layouts, type TrackId } from "./courses/index.ts";

// Each circuit is data in ./courses. This module turns the selected one into
// the curve, heights and widths that the race rules, the Blender exporter and
// the scenery all read, so collision and picture cannot disagree.

// The offline Blender exporter selects an environment variable. Browser routes
// are immutable through a race, so collision and render data always agree.
const requested =
  typeof window === "undefined"
    ? (globalThis as { process?: { env?: { ANTCARTS_TRACK?: string } } }).process?.env?.ANTCARTS_TRACK
    : new URLSearchParams(window.location.search).get("track");
export const trackId: TrackId = requested && Object.hasOwn(layouts, requested) ? (requested as TrackId) : "tokyo";
const def: CourseDef = layouts[trackId];
export const courseName = def.name;
export const features = def.features ?? {};

// Match Three's finite difference, reusing the endpoints when callers
// supply a target. The stock Curve.getTangent makes two vectors per sample.
class Circuit extends THREE.CatmullRomCurve3 {
  private readonly prev = new THREE.Vector3();
  override getTangent(t: number, out = new THREE.Vector3()) {
    this.getPoint(Math.max(0, t - 0.0001), this.prev);
    return this.getPoint(Math.min(1, t + 0.0001), out)
      .sub(this.prev)
      .normalize();
  }
}
export const curve = new Circuit(
  def.points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true,
  "centripetal",
);
curve.arcLengthDivisions = 4096;
const total = curve.getLength();
export const routeLength = () => total;
/** Samples of the road round a lap, at most 1.75 m apart up to 2000 m. Finer
 * where a lap is long, so that a corner of 9 m stays round. The Blender meshes
 * are built on the same samples. */
export const divisions = total > 1560 ? 1152 : 768;
const step = (t: number, a: number, b: number) => THREE.MathUtils.smootherstep(t, a, b);

// Physical section seams are snapped to Blender ribbon samples. Flight, water
// and trigger distances are local lap metres. All heights are absolute world Y.
const snap = (metres: number) => (Math.round((metres * divisions) / total) * total) / divisions;
export const flight = { ramp: snap(def.flight.ramp), start: snap(def.flight.start), end: snap(def.flight.end) };
export const water = {
  start: snap(def.water.start),
  end: snap(def.water.end),
  surface: def.water.level,
  exitRamp: snap(def.water.end - 1.9 * (def.water.depth ?? 10)),
};
/** Metres of road under the surface, as a share of the full 10 m dive. */
const dive = (def.water.depth ?? 10) / 10;
/** A second deck above the landing, for whoever glides in high. Without `raised`
 * it is only the place where the leap is over and the street goes on. */
export const highLanding = { lane: 6.5, halfWidth: 4, end: snap(def.flight.merge), raised: def.flight.deck !== false };
/** Missing stretches of road that the kart sails across. */
export const gaps = (def.gaps ?? []).map((g) => ({ start: snap(g.start), end: snap(g.end), arc: g.arc }));
export const kickers = def.kickers ?? [];
export const currents = def.currents ?? [];
export const movers = def.movers ?? [];
export const tunnel = def.tunnel ? [def.tunnel.start / total, def.tunnel.end / total] : [0, 0];

/** Whether a piece exists on this lap (1 to 3). Lap 0 asks about any lap. */
export const present = (piece: { laps?: Laps }, lap: number) => !lap || !piece.laps || piece.laps.includes(lap);

// Verges ease in and out over their first and last ten metres, so the rail
// opens like a lay-by.
export const verges = def.verges;
function vergeAt(side: -1 | 1, d: number, lap: number) {
  let width = 0;
  for (const v of def.verges) {
    if (v.side !== side || !present(v, lap)) continue;
    const span = mod(v.end - v.start, total),
      at = mod(d - v.start, total);
    if (at < span) width = Math.max(width, v.width * smooth(at / 10) * smooth((span - at) / 10));
  }
  return width;
}
/** Paved half-widths to either side of the centre line. */
export function edges(t: number) {
  const d = t * total;
  return { left: eased(def.road, d, total, 1), right: eased(def.road, d, total, 2) };
}
/** Depth of rideable rough past the paint, on one lap or at its widest. */
export function verge(t: number, lap = 0) {
  const d = t * total;
  return { left: vergeAt(-1, d, lap), right: vergeAt(1, d, lap) };
}
/** Full paved width of the starting straight. Elsewhere ask `edges`. */
export const width = edges(0).left + edges(0).right;

// Medians, in lap metres. They taper to a nose at both ends.
export const islands = def.islands;
export const islandNose = 0.6;
export function islandHalf(island: (typeof islands)[number], d: number) {
  const u = mod(d - island.start, total) / mod(island.end - island.start, total);
  return u > 0 && u < 1 ? island.half * Math.sin(Math.PI * u) ** islandNose : 0;
}

/** Signed curvature in 1/m. Positive bends left. */
export function curvature(t: number) {
  const reach = 3 / total;
  const a = curve.getTangentAt(mod(t - reach, 1)),
    b = curve.getTangentAt(mod(t + reach, 1));
  return Math.atan2(a.z * b.x - a.x * b.z, a.x * b.x + a.z * b.z) / 6;
}

export const upperOffset = (d: number) =>
  (highLanding.raised ? 5.2 : 0) *
  THREE.MathUtils.smoothstep(d, THREE.MathUtils.lerp(flight.start, flight.end, 0.69), flight.end) *
  (1 - THREE.MathUtils.smoothstep(d, flight.end + 24, highLanding.end));
export function glideY(d: number) {
  const span = flight.end - flight.start;
  const u = THREE.MathUtils.clamp((d - flight.start) / span, 0, 1);
  return THREE.MathUtils.lerp(def.flight.from, def.flight.to, u) + 0.3 * span * u * (1 - u);
}
export const rings = [0.28, 0.63].map((u, i) => {
  const distance = THREE.MathUtils.lerp(flight.start, flight.end, u);
  return { distance, lane: [-1.5, 2.5][i], height: glideY(distance) + 2.1, radius: 4.6 };
});
/** Metres over which the road levels out before and after the water. */
const shore = Math.max(12, 30 * dive);
function dryWeight(d: number) {
  return 1 - step(d, water.start - shore - 3, water.start - 3) + step(d, water.end + 3, water.end + shore + 3);
}
const ground = flowing(def.height, total);
export function elevation(t: number) {
  t = mod(t, 1);
  const d = t * total;
  if (d >= flight.start && d <= flight.end) return glideY(d);
  if (d >= flight.ramp && d < flight.start) {
    const u = (d - flight.ramp) / (flight.start - flight.ramp);
    return THREE.MathUtils.lerp(ground(flight.ramp), def.flight.from, u * (0.2 + 0.8 * u));
  }
  if (d > flight.end && d < highLanding.end)
    return THREE.MathUtils.lerp(def.flight.to, ground(d), step(d, flight.end + (highLanding.raised ? 14 : 1), highLanding.raised ? highLanding.end : flight.end + 14));
  if (d >= water.start && d <= water.end) {
    const { surface, exitRamp, start, end } = water;
    if (d > exitRamp) {
      const u = (d - exitRamp) / (end - exitRamp);
      return surface - dive * 5.36 * (1 - u * u);
    }
    const reach = Math.min(56, 0.42 * (exitRamp - start));
    return surface - dive * (10 * step(d, start, start + reach) - 4.64 * step(d, exitRamp - reach * 0.75, exitRamp));
  }
  // Meet the waterline exactly even if a height key is slightly off.
  if (d < water.start && d > water.start - shore + 1)
    return THREE.MathUtils.lerp(ground(d), water.surface, step(d, water.start - shore + 1, water.start));
  if (d > water.end && d < water.end + shore + 2)
    return THREE.MathUtils.lerp(water.surface, ground(d), step(d, water.end, water.end + shore + 2));
  for (const g of gaps)
    if (d > g.start && d < g.end) {
      const u = (d - g.start) / (g.end - g.start);
      return THREE.MathUtils.lerp(ground(g.start), ground(g.end), u) + jumpAt(t);
    }
  return ground(d);
}
/** Height of the arc over a gap in the road, 0 elsewhere. */
export function jumpAt(t: number) {
  const d = mod(t, 1) * total;
  for (const g of gaps) {
    const u = (d - g.start) / (g.end - g.start);
    if (u >= 0 && u <= 1) return g.arc * 4 * u * (1 - u);
  }
  return 0;
}
export function bank(t: number) {
  const d = mod(t, 1) * total;
  const weight = highLanding.raised
    ? 1 - step(d, flight.ramp - 36, flight.ramp) + step(d, flight.end + 18, flight.end + 64)
    : 1 - step(d, flight.ramp - 14, flight.ramp) + step(d, flight.end + 4, highLanding.end);
  return THREE.MathUtils.degToRad(eased(def.bank, d, total)) * weight * dryWeight(d);
}
// Canal walls steepen outside the centre lanes, capped at 25 degrees.
export function pipeAt(t: number) {
  if (!def.pipe) return 0;
  const d = mod(t, 1) * total;
  return eased(def.pipe, d, total) * (1 - step(d, flight.ramp - 30, flight.ramp)) * dryWeight(d);
}
const steepest = Math.tan((Math.PI * 25) / 180);
export function laneHeight(t: number, lane = 0) {
  const a = Math.tan(bank(t));
  return elevation(t) + lane * a + (pipeAt(t) * (steepest - Math.abs(a)) * lane * lane) / width;
}
export function laneTilt(t: number, lane = 0) {
  const a = Math.tan(bank(t));
  return Math.atan(a + (pipeAt(t) * (steepest - Math.abs(a)) * 2 * lane) / width);
}
export function centerline() {
  return Array.from({ length: divisions }, (_, i) =>
    curve.getPointAt(i / divisions).setY(elevation(i / divisions)),
  );
}
export type Branch = ReturnType<typeof branch>;
function branch(f: CourseDef["forks"][number]) {
  const cutIn = f.entry / total,
    cutOut = f.exit / total;
  // Run a few metres along the main road at both mouths, so the kart never has
  // to snap to a new direction.
  const run = f.run ?? 10;
  const mouth = (t: number, along: number) => {
    const p = curve.getPointAt(t),
      v = curve.getTangentAt(t);
    const lane = f.side * (f.mouth ?? mouthLane);
    return new THREE.Vector3(p.x - v.z * lane + v.x * along, 0, p.z + v.x * lane + v.z * along);
  };
  const path = new THREE.CatmullRomCurve3(
    [mouth(cutIn, 0), mouth(cutIn, run), ...f.via.map(([x, z]) => new THREE.Vector3(x, 0, z)), mouth(cutOut, -run), mouth(cutOut, 0)],
    false,
    "centripetal",
  );
  path.arcLengthDivisions = 1024;
  const base = flowing(f.rise),
    { gap } = f;
  const height = (u: number) => {
    if (!gap || u <= gap.start || u >= gap.end) return base(u);
    const w = (u - gap.start) / (gap.end - gap.start);
    return THREE.MathUtils.lerp(base(gap.start), base(gap.end), w) + gap.arc * 4 * w * (1 - w);
  };
  return {
    name: f.name,
    side: f.side,
    laps: f.laps,
    cutIn,
    cutOut,
    length: path.getLength(),
    /** An alley opens in the wall of a street. Undefined for a lane of a wide road. */
    mouth: f.mouth,
    half: f.half ?? branchHalf,
    run: f.mouth === undefined ? undefined : run,
    gate: f.mouth === undefined ? undefined : f.gate,
    trick: !!f.trick,
    bare: f.bare,
    gap,
    pads: (f.pads ?? []).map(([u, lane]) => ({ u, lane })),
    height,
    point(u: number, out?: THREE.Vector3) {
      u = THREE.MathUtils.clamp(u, 0, 1);
      return path.getPointAt(u, out).setY(height(u));
    },
  };
}
/** Branch roads in lap order. Their intervals never overlap, so a distance
 * along the lap is enough to know which one a kart on a branch is on. */
export const forks = def.forks.map(branch).sort((a, b) => a.cutIn - b.cutIn);
const gated = forks.find((f) => f.gate);
/** How far the mouth in one of the alleys is open at a race second, 0 to 1, and
 * how far whoever it belongs to has breathed in. Shut on courses without one. */
export const mouthAt = (time: number, out = { open: 0, breath: 0 }) => (gated?.gate ? gateBeat(gated.gate, time, out) : out);
export function forkNear(t: number) {
  let best = forks[0],
    least = Infinity;
  for (const f of forks) {
    const past = mod(t - f.cutIn, 1),
      span = f.cutOut - f.cutIn;
    const away = past <= span ? 0 : Math.min(past - span, 1 - past);
    if (away < least) {
      least = away;
      best = f;
    }
  }
  return best;
}
// Scenery that only knows about one branch means the first.
export const cutIn = forks[0].cutIn,
  cutOut = forks[0].cutOut,
  cutLength = forks[0].length,
  shortcutHeight = forks[0].height,
  shortcutPoint = forks[0].point;

export const pads = def.pads.map(([distance, lane]) => ({ distance, lane }));
export const cones = def.hazards.map(([distance, lane, laps]) => ({ distance, lane, laps }));
export const story = def.story;
export const start = def.start;
export const chase = def.chase;
export const coins = def.coins ?? [];
export const itemRows = def.items.map((d) => d / total);
/** Lanes of one row of boxes: seven where the road is wide, four where it is
 * tight, two or three in a street, always spread over the paved width. */
export function itemLanes(t: number) {
  const { left, right } = edges(t);
  if (left + right < 13.5) {
    // Two metres to the wall, and a gap that a kart fits through on purpose.
    const span = left + right - 4,
      n = span > 5.4 ? 3 : span > 2 ? 2 : 1;
    return Array.from({ length: n }, (_, i) => 2 - left + (n > 1 ? (span * i) / (n - 1) : span / 2));
  }
  const low = 2.6 - left,
    high = right - 2.6;
  const n = Math.min(7, Math.floor((high - low) / 2.7) + 1);
  return Array.from({ length: n }, (_, i) => low + ((high - low) * i) / (n - 1));
}

export function trainAt(seconds: number, lap = 1, target = { head: 0, tail: 0, lane: 0 }) {
  if (!def.tunnel) return null;
  const nose = trainNose(seconds);
  const head = Math.max(tunnel[0] * total, nose),
    tail = Math.min(tunnel[1] * total, nose + 73.6);
  if (head >= tail) return null;
  target.head = head;
  target.tail = tail;
  target.lane = lap >= 3 ? 6.5 : 0;
  return target;
}
export const trainNose = (seconds: number) => tunnel[1] * total + 32 - mod(seconds + 2, 10) * 54;

// Metres from a point to the nearest edge a kart can reach, on any deck. The
// scenery uses it to stand close to the road without ever standing on it.
let reach: Float32Array | undefined;
function footprint() {
  const rows: number[] = [];
  for (let i = 0; i < divisions; i++) {
    const t = i / divisions,
      p = curve.getPointAt(t),
      n = curve.getTangentAt(t),
      e = edges(t),
      v = verge(t);
    const l = e.left + v.left,
      r = e.right + v.right,
      shift = (r - l) / 2;
    rows.push(p.x - n.z * shift, p.z + n.x * shift, (l + r) / 2, elevation(t));
  }
  for (const f of forks)
    for (let i = 0; i <= 96; i++) {
      const p = f.point(i / 96);
      rows.push(p.x, p.z, f.half, p.y);
    }
  return Float32Array.from(rows);
}
/** With `low` and `high` only decks passing through that band of heights
 * count, so a tower may stand beside a bridge that crosses far above it. */
export function clearance(x: number, z: number, low = -Infinity, high = Infinity) {
  reach ??= footprint();
  let least = Infinity;
  for (let i = 0; i < reach.length; i += 4) {
    if (reach[i + 3] < low - 1.5 || reach[i + 3] > high + 5) continue;
    least = Math.min(least, Math.hypot(x - reach[i], z - reach[i + 1]) - reach[i + 2]);
  }
  return least;
}
