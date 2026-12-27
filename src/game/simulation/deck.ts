import { Vector3, MathUtils } from "three";
import { entryLine } from "./junction";
import {
  curve,
  laneTilt,
  divisions,
  laneHeight,
  routeLength,
  shortcutPoint,
  shortcutHeight,
  cutIn,
  cutOut,
  cutLength,
} from "../../render/course";

export const trackSamples = curve.getSpacedPoints(divisions).slice(0, -1);
export const serviceSamples = Array.from({ length: 97 }, (_, i) => shortcutPoint(i / 96));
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
const branchDirections = tangents(serviceSamples, false);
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
  const u = clamp((t - cutIn) / (cutOut - cutIn), 0, 1);
  const slope = shortcutPoint(u + 0.001, serviceEnd).sub(shortcutPoint(u - 0.001, serviceStart));
  const horizontal = Math.hypot(slope.x, slope.z);
  out.heading = Math.atan2(-slope.x, -slope.z);
  out.pitch = Math.atan2(slope.y, horizontal);
  shortcutPoint(u, out.position);
  out.position.x -= (slope.z * lane) / horizontal;
  out.position.z += (slope.x * lane) / horizontal;
  out.position.y += 0.087;
  return out;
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
export function locate(position: Vector3, distance: number, service: boolean, out = projection()) {
  const t = mod(distance / routeLength(), 1);
  const points = service ? serviceSamples : trackSamples;
  const n = service ? points.length - 1 : points.length;
  const start = Math.round(n * (service ? (t - cutIn) / (cutOut - cutIn) : t));
  const index = (i: number) => (service ? clamp(i, 0, n) : mod(i, n));
  let best = Infinity,
    closest = 0;
  for (let i = start - 8; i <= start + 8; i++) {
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
  const directions = service ? branchDirections : roadDirections;
  const tangent = out.tangent.copy(directions[closest]);
  const a = tangent.dot(delta.subVectors(position, points[closest]));
  const side = a >= 0 ? 1 : -1;
  const neighbour = index(closest + side);
  const b = directions[neighbour].dot(delta.subVectors(position, points[neighbour]));
  let raw = closest / n + a / (service ? cutLength : routeLength());
  if (a * b <= 0 && a !== b) {
    const f = a / (a - b);
    raw = (closest + side * f) / n;
    tangent.lerp(directions[neighbour], f).normalize();
    delta.lerpVectors(points[closest], points[neighbour], f);
  } else delta.copy(points[closest]);
  const normal = out.normal.set(-tangent.z, 0, tangent.x);
  const lateral = normal.dot(delta.sub(position).negate());
  const u = clamp(raw, 0, 1);
  const progress = service ? cutIn + u * (cutOut - cutIn) : mod(raw, 1);
  const pitch = service
    ? Math.atan2(shortcutHeight(u + 0.006) - shortcutHeight(u - 0.006), 0.012 * cutLength)
    : pitchAt(progress, lateral);
  out.progress = progress;
  out.lateral = lateral;
  out.pitch = pitch;
  out.raw = raw;
  out.tilt = service ? 0 : laneTilt(progress, lateral);
  out.height = service ? shortcutHeight(u) + 0.087 : heightAt(progress, lateral);
  return out;
}
export function chooseDeck(
  previous: number,
  projection: ReturnType<typeof locate>,
  service: boolean,
  reversing = false,
) {
  // The exit of the main deck and the mouth of the cut have different
  // tangents. A forward kart crossing off-center can project slightly behind
  // the first service sample. Hold its choice across that overlap.
  if (service)
    return projection.raw < 1 && (projection.raw > 0 || (!reversing && projection.raw * cutLength >= -3.1));
  const before = mod(previous / routeLength(), 1);
  return (
    projection.lateral < entryLine &&
    before < cutIn &&
    projection.progress >= cutIn &&
    projection.progress < cutIn + 0.01
  );
}
