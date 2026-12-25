import { Vector3, MathUtils } from "three";
import {
  curve,
  laneTilt,
  divisions,
  laneHeight,
  routeLength,
  shortcutPoint,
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

// Follow the local chain of road segments, even when another deck intersects
// in XZ. Store progress in main-route units so either fork scores the same gates.
export function locate(position: Vector3, distance: number, service: boolean) {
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
  const tangent = points[index(closest + 1)]
    .clone()
    .sub(points[index(closest - 1)])
    .setY(0)
    .normalize();
  const normal = new Vector3(-tangent.z, 0, tangent.x);
  const anchor = points[closest];
  const delta = position.clone().sub(anchor);
  const lateral = normal.dot(delta);
  const raw = closest / n + tangent.dot(delta) / (service ? cutLength : routeLength());
  const u = clamp(raw, 0, 1);
  const progress = service ? cutIn + u * (cutOut - cutIn) : mod(raw, 1);
  const pitch = service
    ? Math.atan2(shortcutPoint(u + 0.006).y - shortcutPoint(u - 0.006).y, 0.012 * cutLength)
    : pitchAt(progress, lateral);
  return {
    progress,
    tangent,
    normal,
    lateral,
    pitch,
    raw,
    tilt: service ? 0 : laneTilt(progress, lateral),
    height: service ? shortcutPoint(u).y + 0.087 : heightAt(progress, lateral),
  };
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
    projection.lateral < -4.65 &&
    before < cutIn &&
    projection.progress >= cutIn &&
    projection.progress < cutIn + 0.01
  );
}
