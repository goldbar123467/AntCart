import { Vector3, MathUtils } from "three";
import { branchBerth, edgeOf, entryOf, mouthOf, open, type Split } from "./junction";
import { roadPace } from "./raceLine";
import {
  curve,
  laneTilt,
  divisions,
  laneHeight,
  routeLength,
  edges,
  verge,
  islands,
  islandHalf,
  forks,
  forkNear,
  type Branch,
} from "../../render/course";

export const trackSamples = curve.getSpacedPoints(divisions).slice(0, -1);
const branchSamples = new Map(forks.map((f) => [f, Array.from({ length: 97 }, (_, i) => f.point(i / 96))]));
/** The branches in the metres the race rules work with. */
export const splits: Split[] = forks.map((f) => ({
  start: f.cutIn * routeLength(),
  end: f.cutOut * routeLength(),
  length: f.length,
  side: f.side,
  laps: f.laps,
  mouth: f.mouth,
  edge: f.half - branchBerth,
  run: f.run,
  pace: f.mouth === undefined ? undefined : roadPace(branchSamples.get(f)!),
}));
export const heightAt = (t: number, lane = 0) => 0.055 + laneHeight(t, lane);
export const pitchAt = (t: number, lane = 0) =>
  Math.atan2(heightAt(t + 0.002, lane) - heightAt(t - 0.002, lane), 0.004 * routeLength());
const mod = MathUtils.euclideanModulo;
const clamp = MathUtils.clamp;
function tangents(points: Vector3[], closed: boolean) {
  const index = (i: number) => (closed ? mod(i, points.length) : clamp(i, 0, points.length - 1));
  return points.map((_, i) =>
    new Vector3()
      .subVectors(points[index(i + 1)], points[index(i - 1)])
      .setY(0)
      .normalize(),
  );
}
const roadDirections = tangents(trackSamples, true);
const branchDirections = new Map(forks.map((f) => [f, tangents(branchSamples.get(f)!, false)]));
// How sharply the road turns at each sample, in 1/m. Positive bends left.
const bends = roadDirections.map((_, i) => {
  const a = roadDirections[mod(i - 3, roadDirections.length)],
    b = roadDirections[mod(i + 3, roadDirections.length)];
  return Math.atan2(a.z * b.x - a.x * b.z, a.x * b.x + a.z * b.z) / ((6 * routeLength()) / roadDirections.length);
});
/** Whether the road bends towards `side` here: 0 on a straight, 1 in a corner.
 * Looks a little ahead and behind, so turning in early and out late count. */
export function bendAt(distance: number, side: number, speed: number, service = false) {
  if (service) return 1;
  const step = routeLength() / bends.length;
  let most = 0;
  for (let d = -9; d <= Math.max(9, speed * 0.5); d += step)
    most = Math.max(most, side * bends[mod(Math.round((distance + d) / step), bends.length)]);
  return MathUtils.smoothstep(most, 1 / 170, 1 / 95);
}
const serviceStart = new Vector3(),
  serviceEnd = new Vector3();
// Both the racers and the weapons use a branch-local lateral offset measured
// perpendicular to the horizontal tangent, even when the bridge climbs.
export function servicePose(
  distance: number,
  lane: number,
  out: { position: Vector3; heading: number; pitch: number },
) {
  const t = mod(distance / routeLength(), 1);
  const fork = forkNear(t);
  const u = clamp(along(fork, t), 0, 1);
  const slope = fork.point(u + 0.001, serviceEnd).sub(fork.point(u - 0.001, serviceStart));
  const horizontal = Math.hypot(slope.x, slope.z);
  out.heading = Math.atan2(-slope.x, -slope.z);
  out.pitch = Math.atan2(slope.y, horizontal);
  fork.point(u, out.position);
  out.position.x -= (slope.z * lane) / horizontal;
  out.position.z += (slope.x * lane) / horizontal;
  out.position.y += 0.087;
  return out;
}

/** Fraction of the branch covered at lap fraction `t`. Runs past 0 and 1. */
export const along = (f: Branch, t: number) =>
  (MathUtils.euclideanModulo(t - f.cutIn + 0.5, 1) - 0.5) / (f.cutOut - f.cutIn);

/** Room a kart needs between its centre and a rail. */
export const berth = 1.08;
export const paveBerth = 1.45;
/** Lanes a kart can reach on the main road, up to the rails. Laps count from 0. */
export function roadLimits(distance: number, lap: number, out = { min: 0, max: 0 }) {
  const t = distance / routeLength(),
    e = edges(t),
    v = verge(t, lap + 1);
  out.min = berth - e.left - v.left;
  out.max = e.right + v.right - berth;
  return out;
}
export function pavedLimits(distance: number) {
  const { left, right } = edges(distance / routeLength());
  return { min: paveBerth - left, max: right - paveBerth };
}
/** How far the kart is off the paint: 0 on the road, 1 with every wheel in the rough. */
export function rough(distance: number, lane: number) {
  const { left, right } = edges(distance / routeLength());
  return clamp((lane < 0 ? -lane - left : lane - right) / 1.6 + 0.35, 0, 1);
}
/** The median a kart overlaps, with how far sideways it has to go to be clear.
 * The nose reaches a little ahead, so a head-on hit is felt before it is seen. */
export function medianAt(distance: number, lane: number, lap: number) {
  const d = mod(distance, routeLength());
  for (const o of islands) {
    if (o.laps && !o.laps.includes(lap + 1)) continue;
    if (d < o.start - 1.4 || d > o.end + 1) continue;
    const half = Math.max(0.35, islandHalf(o, d + 1.2)) + 1;
    const off = lane - o.lane;
    if (Math.abs(off) < half) return { side: off < 0 ? -1 : 1, depth: half - Math.abs(off), nose: d < o.start + 3 };
  }
  return null;
}

// Follow the local chain of road segments, even when another deck intersects
// in XZ. Store progress in main-route units so either fork scores the same gates.
export function projection() {
  return {
    tangent: new Vector3(),
    normal: new Vector3(),
    lateral: 0,
    pitch: 0,
    raw: 0,
    tilt: 0,
    height: 0,
    progress: 0,
  };
}
const delta = new Vector3();
/** `reach` is how many samples to either side of `distance` are looked at. */
export function locate(position: Vector3, distance: number, service: boolean, out = projection(), reach = 12) {
  const t = mod(distance / routeLength(), 1);
  const fork = service ? forkNear(t) : undefined;
  const points = fork ? branchSamples.get(fork)! : trackSamples;
  const n = service ? points.length - 1 : points.length;
  const start = Math.round(n * (fork ? along(fork, t) : t));
  const index = (i: number) => (service ? clamp(i, 0, n) : mod(i, n));
  let best = Infinity,
    closest = 0;
  for (let i = start - reach; i <= start + reach; i++) {
    const p = points[index(i)];
    const d = (p.x - position.x) ** 2 + (p.z - position.z) ** 2;
    if (d < best) {
      best = d;
      closest = index(i);
    }
  }
  // Interpolate between the two normal planes that bracket the kart.
  // Measuring only from the closest anchor makes progress jump backwards
  // when an outside lane switches anchors on a tight bend.
  const directions = fork ? branchDirections.get(fork)! : roadDirections;
  const tangent = out.tangent.copy(directions[closest]);
  const a = tangent.dot(delta.subVectors(position, points[closest]));
  const side = a >= 0 ? 1 : -1;
  const neighbour = index(closest + side);
  const b = directions[neighbour].dot(delta.subVectors(position, points[neighbour]));
  let raw = closest / n + a / (fork ? fork.length : routeLength());
  if (a * b <= 0 && a !== b) {
    const f = a / (a - b);
    raw = (closest + side * f) / n;
    tangent.lerp(directions[neighbour], f).normalize();
    delta.lerpVectors(points[closest], points[neighbour], f);
  } else delta.copy(points[closest]);
  const normal = out.normal.set(-tangent.z, 0, tangent.x);
  const lateral = normal.dot(delta.sub(position).negate());
  const u = clamp(raw, 0, 1);
  const progress = fork ? fork.cutIn + u * (fork.cutOut - fork.cutIn) : mod(raw, 1);
  const pitch = fork
    ? Math.atan2(fork.height(u + 0.006) - fork.height(u - 0.006), 0.012 * fork.length)
    : pitchAt(progress, lateral);
  out.progress = progress;
  out.lateral = lateral;
  out.pitch = pitch;
  out.raw = raw;
  out.tilt = fork ? 0 : laneTilt(progress, lateral);
  out.height = fork ? fork.height(u) + 0.087 : heightAt(progress, lateral);
  return out;
}
export function chooseDeck(
  previous: number,
  projection: ReturnType<typeof locate>,
  service: boolean,
  reversing = false,
  lap = 0,
) {
  // The exit of the main deck and the mouth of the cut have different
  // tangents. A forward kart crossing off-center can project slightly behind
  // the first service sample. Hold its choice across that overlap.
  const before = mod(previous / routeLength(), 1);
  if (service) {
    const { length } = forkNear(before);
    return projection.raw < 1 && (projection.raw > 0 || (!reversing && projection.raw * length >= -3.1));
  }
  // An alley is not a lane to choose. See `throughMouth`.
  return forks.some(
    (f, i) =>
      f.mouth === undefined &&
      open(splits[i], lap) &&
      projection.lateral * f.side > entryOf(splits[i]) &&
      projection.lateral * f.side < Math.abs(mouthOf(splits[i])) + edgeOf(splits[i]) + 1 &&
      before < f.cutIn &&
      projection.progress >= f.cutIn &&
      projection.progress < f.cutIn + 0.01,
  );
}

/** The rails of the branch near a lap metre, as lanes a kart can hold on it. */
export function branchLimits(distance: number, out = { min: 0, max: 0 }) {
  const s = splits[forks.indexOf(forkNear(mod(distance / routeLength(), 1)))];
  out.max = edgeOf(s);
  out.min = -out.max;
  return out;
}
const beyond = projection();
/** Alleys. The street and its alley overlap at the mouth, and there is no wall
 * between them until they have parted. A kart that would run into a rail is let
 * through if it is on the other road as well. Which way it points, or on which
 * half of the street it was, does not matter: it goes where it is driven.
 * Returns where it is on the other road, or null for a wall. */
export function throughMouth(position: Vector3, distance: number, height: number, service: boolean, lap: number) {
  const t = mod(distance / routeLength(), 1),
    fork = forkNear(t),
    s = splits[forks.indexOf(fork)];
  if (!fork || fork.mouth === undefined || !open(s, lap)) return null;
  const d = t * routeLength();
  if (service) {
    const p = locate(position, distance, false, beyond, 40);
    const rails = roadLimits(p.progress * routeLength(), lap);
    return p.lateral > rails.min && p.lateral < rails.max && Math.abs(p.height - height) < 2.5 ? p : null;
  }
  // Only in at the front. The far mouth is one way.
  if (d < s.start - 4 || d > s.start + 60) return null;
  const p = locate(position, distance, true, beyond, 97);
  return p.raw > 0 && p.raw < 0.6 && Math.abs(p.lateral) < edgeOf(s) && Math.abs(p.height - height) < 2.5 ? p : null;
}
