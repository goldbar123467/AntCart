import * as THREE from "three";
export const width = 24,
  divisions = 512;
export const curve = new THREE.CatmullRomCurve3(
  [
    [-93, 0],
    [-42, 0],
    [0, 0],
    [59, 0],
    [126, 0],
    [167, 16],
    [184, 59],
    [163, 102],
    [119, 118],
    [52, 117],
    [13, 92],
    [0, 52],
    [0, 0],
    [0, -43],
    [29, -102],
    [14, -157],
    [-33, -182],
    [-81, -166],
    [-133, -115],
    [-189, -112],
    [-232, -90],
    [-236, -41],
    [-200, -5],
    [-150, 0],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true,
  "centripetal",
);
curve.arcLengthDivisions = 4096;
const total = curve.getLength();
export const routeLength = () => total;
const at = (i: number) => curve.getLengths(4096)[Math.round((i * 4096) / curve.points.length)] / total;
const bridge = at(12);
export const cutIn = at(13),
  cutOut = at(18.72);
const step = (t: number, a: number, b: number) => THREE.MathUtils.smootherstep(t, a, b);

export function elevation(t: number) {
  t = THREE.MathUtils.euclideanModulo(t, 1);
  return (
    15 * (step(t, at(7), bridge - 0.035) - step(t, cutIn + 0.02, at(15))) +
    3.8 * (step(t, at(16), at(17)) - step(t, at(17), at(18)))
  );
}
function sweep(t: number, a: number, b: number, c: number, d: number) {
  return step(t, at(a), at(b)) - step(t, at(c), at(d));
}
export function bank(t: number) {
  t = THREE.MathUtils.euclideanModulo(t, 1);
  return THREE.MathUtils.degToRad(
    -22 * sweep(t, 3, 5, 7, 9) -
      17 * sweep(t, 9, 10, 10.4, 11.6) +
      19 * sweep(t, 13.7, 15, 16.6, 17.7) -
      16 * sweep(t, 17.22, 17.62, 17.7, 18.03) +
      21 * sweep(t, 19, 20.1, 21.1, 22.7),
  );
}
export function centerline() {
  return Array.from({ length: divisions }, (_, i) =>
    curve.getPointAt(i / divisions).setY(elevation(i / divisions)),
  );
}
function junction(t: number) {
  const p = curve.getPointAt(t),
    v = curve.getTangentAt(t);
  return p.addScaledVector(new THREE.Vector3(-v.z, 0, v.x), -7.6);
}
// The high service lane peels left and rejoins on the inside of the chicane.
const service = new THREE.CubicBezierCurve3(
  junction(cutIn),
  new THREE.Vector3(-15, 0, -114),
  new THREE.Vector3(-99, 0, -74),
  junction(cutOut),
);
export const cutLength = service.getLength();
export function shortcutPoint(u: number) {
  u = THREE.MathUtils.clamp(u, 0, 1);
  return service
    .getPointAt(u)
    .setY(
      15 +
        5 * step(u, 0.09, 0.34) -
        (20 - elevation(cutOut)) * step(u, 0.34, 0.813) -
        7.6 * Math.tan(bank(cutOut)) * step(u, 0.7, 1),
    );
}
export function padDistances(length: number) {
  return [0.113, 0.339, 0.477, 0.816].map((t) => t * length);
}
export const padLanes = [-4, 4, 0, -3];
export function hazards(length: number) {
  return [
    [0.164, 3.6],
    [0.166, 5.5],
    [0.377, -3.8],
    [0.379, -5.6],
    [0.663, 2.2],
    [0.665, 4],
    [0.878, -2.8],
  ].map(([t, lane]) => ({ distance: length * t, lane }));
}
