import * as T from "three";
import { mulberry32 } from "../game/random";
import { pose } from "./alleyGeometry";
import { movingFleet } from "./alleyBatches";
import { curve, routeLength, shortcutPoint, elevation, flight, water, cutIn, cutOut } from "./course";
import {
  Parts,
  plum,
  shadow,
  blue,
  hot,
  red,
  gold,
  cream,
  local,
  tilt,
  pt,
  v,
  sides,
  tau,
  axle,
  drum,
  foreman,
  carriage,
  flywheel,
  printingInk,
} from "./misprintPress";
import { misprintVista } from "./misprintVista";
import { Comics } from "./misprintComics";

type Frame = T.Matrix4;
const wide = drum.clone().rotateZ(Math.PI / 2);
const registration = [blue, hot, gold, plum];
const paint = [red, blue, hot, gold];

export function printWorks(scene: T.Scene, points: T.Vector3[], width: number) {
  misprintVista(scene);
  const b = new Parts(),
    comics = new Comics(),
    mat = printingInk();
  const n = routeLength(),
    rng = mulberry32(2919);
  const branch = Array.from({ length: 129 }, (_, i) => shortcutPoint(i / 128));
  const occupied: { p: T.Vector3; r: number }[] = [];
  function clear(p: T.Vector3, r: number) {
    const overlaps = (q: T.Vector3, d: number) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (r + d) ** 2;
    return (
      !points.some((q) => overlaps(q, width / 2 + 6)) &&
      !branch.some((q) => overlaps(q, 9.25)) &&
      !occupied.some((q) => overlaps(q.p, q.r + 1))
    );
  }
  function station(d: number, lane: number, height: number, yaw = 0) {
    const t = T.MathUtils.euclideanModulo(d / n, 1),
      p = curve.getPointAt(t),
      f = curve.getTangentAt(t);
    const y = elevation(t);
    return pose(p.x - lane * f.z, y + height, p.z + lane * f.x, Math.atan2(-f.x, -f.z) + yaw);
  }
  function lot(d: number, lane: number, r: number, h = 0) {
    const m = station(d, lane, h, -Math.sign(lane) * 0.47),
      p = pt(m, 0, 0, 0);
    if (!clear(p, r)) return null;
    occupied.push({ p, r });
    return m;
  }
  const lines: Frame[] = [];
  const gears: Frame[] = [],
    workers: Frame[] = [],
    heads: Frame[] = [],
    funnels: Frame[] = [];
  function wheel(m: Frame, x: number, y: number, z: number, r: number) {
    gears.push(local(m, x, y, z).scale(v(r, r, r)));
  }
  function foundation(m: Frame, w: number, z: number) {
    const h = Math.max(4, m.elements[13] + 18);
    // Flat offset silhouette on the proof sheet, under the base of each press.
    const floor = -15.94 - m.elements[13];
    b.flat(m, 0xdb9488, 1.18, floor, 2.18, w + 2.74, 0.04, z + 4.68);
    b.flat(m, shadow, 0.58, floor + 0.05, 0.91, w + 1.76, 0.04, z + 2.62);
    if (h > 22) {
      // Graduated CMYK reservoirs in the tall towers around the glide.
      const back = z * 0.5 + 0.56;
      b.flat(m, plum, 0, -h * 0.27, back, w * 0.78, h * 0.345, 0.5);
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * w * 0.178;
        const level = 0.25 + 0.65 * (0.5 + 0.5 * Math.cos(j * 1.4 + w));
        b.flat(m, cream, x, -h * 0.27, back + 0.31, w * 0.15, h * 0.29, 0.18);
        b.flat(
          m,
          registration[j],
          x,
          -h * (0.405 - 0.134 * level),
          back + 0.47,
          w * 0.132,
          h * 0.268 * level,
          0.21,
        );
        for (let k = 0; k < 3; k++) {
          b.flat(m, shadow, x - w * 0.046, -h * (0.19 + k * 0.08), back + 0.63, w * 0.05, 0.33, 0.15);
        }
      }
      comics.add(m, comics.strip, 0, -h * 0.68, back, w * 0.72, w * 0.255);
    }
    b.add(m, plum, 0, -h * 0.5, 0, w, h, z);
    b.add(m, shadow, 0, -h * 0.5 - 0.19, 0, w - 0.42, h - 2, z + 0.48);
    b.flat(m, red, 0, -1.66, 0, w + 0.81, 0.68, z + 0.83);
    b.flat(m, cream, 0, -0.21, 0, w + 0.31, 0.38, z + 0.43);
    for (const s of sides) {
      b.flat(m, gold, s * (w * 0.5 - 0.81), -h * 0.5, 0, 0.58, h - 0.4, z + 0.72);
    }
    for (let i = 0; i < 4; i++)
      b.flat(m, registration[i], (i - 1.5) * w * 0.204, -h * 0.52, z * 0.5 + 0.29, w * 0.18, 0.8, 0.24);
  }
  function accordion(m: Frame, x: number, y: number, z: number, count: number) {
    for (let j = 0; j < count; j++) {
      const a = j % 2 === 0 ? 1 : -1;
      const q = local(m, x, y + j * 4, z);
      q.multiply(new T.Matrix4().makeRotationX(a * Math.atan2(4, 14)));
      b.add(q, plum, 0, 0, 0, 15.62, 0.54, 14.81);
      b.flat(q, j % 2 ? cream : 0xf6a7a6, 0, 0.09, 0, 15.42, 0.37, 14.85);
      b.flat(q, j % 2 ? blue : hot, 0, 0, 7.35, 15.22, 0.43, 0.41);
    }
  }
  function press(d: number, s: number, color: number) {
    const m = lot(d, s * 40, 20, -2.48);
    if (!m) return;
    foundation(m, 26, 19);
    for (const a of sides) {
      b.add(m, plum, 11 * a, 12.72, 0, 4.04, 27, 15.73);
      b.add(m, color, 11 * a, 12.73, 0.17, 3.42, 26.49, 15.88);
      b.flat(m, cream, 11 * a, 23.53, 8.21, 2.51, 0.52, 0.23);
      b.flat(m, gold, 11 * a, 22.51, 8.21, 2.51, 0.52, 0.23);
      b.flat(m, plum, 11 * a, 21.49, 8.21, 2.51, 0.52, 0.23);
      wheel(m, 11 * a, 16.57, 8.26, 3.14);
      wheel(m, 11 * a, 11.08, 8.08, 2.23);
    }
    for (const [i, c] of [blue, hot, gold].entries()) {
      const y = 5.44 + i * 7.38;
      b.add(m, plum, 0, y, 2, 3.86, 21, 3.86, wide);
      b.add(m, c, 0, y, 2.4, 3.61, 18.71, 3.61, wide);
      b.flat(m, cream, 0, y + 1.17, 5.84, 18.48, 0.39, 0.26);
    }
    b.add(m, plum, 0, 25.48, 0, 27.74, 3.51, 15.82);
    b.flat(m, red, 0, 25.29, 0, 27.96, 1.69, 16.15);
    b.flat(m, gold, 0, 25.38, 8.28, 26.7, 0.44, 0.16);
    b.add(m, plum, 0, 9.51, 7.89, 17.96, 7.24, 0.52);
    comics.add(m, comics.strip, 0, 9.51, 8.23, 17.36, 6.19);
    workers.push(local(m, 0, 32.44, 0.1));
  }
  function volume(d: number, s: number, id: number) {
    const m = lot(d, 38 * s, 18, -3.91);
    if (!m) return;
    foundation(m, 24, 19);
    accordion(m, 0, 2, -1.74, 5);
    const q = tilt(local(m, 0, 17.66, 6.21), [-0.14, 0.22, -0.26, 0.05, 0.27][id]);
    b.add(q, plum, 0, 0, 0, 22.89, 29.74, 2.42);
    b.flat(q, cream, 0, 0.11, -0.42, 22.67, 29.15, 1.23);
    b.flat(q, [red, blue, hot, gold, hot][id], -10.94, 0, 0.12, 0.78, 29.43, 2.74);
    comics.add(q, comics.issues[id], 0, 0, 1.31, 21.55, 28.74);
    for (const a of sides) {
      b.add(m, plum, 10.57 * a, 1.15, 7.38, 2.91, 1.84, 2.6);
      b.flat(m, gold, 10.57 * a, 2.05, 7.49, 3.11, 0.57, 2.38);
    }
  }
  function drumTower(d: number, s: number, c: number, r = 9) {
    const m = lot(d, s * (r + 28), r + 5, -9);
    if (!m) return;
    foundation(m, 1.9 * r, 1.43 * r);
    b.add(m, plum, 0, 9, 0, 1.23 * r, 19, 1.04 * r);
    for (let j = 0; j < 2; j++) {
      const y = r + 1 + j * (r * 2 + 0.58);
      b.add(m, j === 0 ? gold : c, 0, y, 0, r, r, 1.72 * r, axle);
      for (const a of sides) {
        b.add(m, plum, 0, y, a * r * 0.79, r * 1.02, r * 1.02, 1, axle);
        b.add(m, cream, 0, y, a * r * 0.82, r * 0.968, r * 0.968, 1.11, axle, true);
      }
      b.add(m, j === 0 ? gold : c, 0, y, r * 0.88, r * 0.87, r * 0.87, 0.41, axle, true);
      wheel(m, 0, y, r * 0.94, r * 0.78);
    }
  }
  function crossing(d: number) {
    const h = 21.5,
      m = station(d, 0, h);
    const legs = sides.map((s) => pt(m, 24 * s, 0, 0));
    if (!legs.every((p) => clear(p, 5.5))) return;
    for (const p of legs) occupied.push({ p, r: 5.5 });
    for (const s of sides) {
      const x = 24 * s,
        len = m.elements[13] + 17;
      b.add(m, plum, x, -len / 2, 0, 6.35, len + 7, 7.47);
      b.flat(m, s > 0 ? hot : blue, x, -len / 2, 0.34, 5.66, len + 6, 7.54);
      for (let j = 0; j < 5; j++) b.flat(m, plum, x, -8 - 3 * j, 4.23, 4.18, 1.52, 0.43);
      wheel(m, x, -0.41, 4.23, 4.46);
    }
    b.add(m, plum, 0, 0, 0, 49.36, 6.67, 4.11);
    b.flat(m, gold, 0, 0, 0.16, 46.1, 5.77, 4.29);
    for (const a of sides) b.flat(m, plum, 0, 1.49 * a, 2.34, 46, 0.57, 0.28);
    heads.push(local(m, 0, 0, 5.17));
  }
  function swirl(d: number, s: number) {
    const m = lot(d, 39 * s, 19.12, -12);
    if (!m) return;
    foundation(m, 22, 22);
    for (const [i, c] of [plum, hot, plum, cream].entries()) {
      b.add(m, c, 0, i * 1.36, 0, 10.6 - i * 0.37, 1.52, 10.6 - i * 0.37, drum, true);
    }
    b.add(m, plum, 0, 4.91, 0, 8.22, 0.22, 8.22, drum);
    funnels.push(local(m, 0, 4.91, 0));
  }
  function inkPot(d: number, s: number, c: number) {
    const m = lot(d, s * 34, 15.76, -2);
    if (!m) return;
    foundation(m, 19, 16);
    b.add(m, plum, 0, 7, 0, 10.91, 14.6, 10.91, drum);
    b.add(m, c, 0, 6.93, 0, 11.11, 12.56, 11.11, drum);
    b.add(m, cream, 0, 7, 0, 11.23, 7.11, 11.23, drum, true);
    for (let i = -4; i <= 4; i++) {
      const k = local(m, 0, 0, 0, (i * tau) / 13);
      b.flat(k, i % 2 ? c : plum, 0, 7, 11.16, 2.15, 5.55, 0.65);
    }
    b.add(m, c, 0, 14.43, 0, 10.01, 0.62, 10.01, drum, true);
    b.add(m, plum, 4.46, 23, -4.88, 2.78, 21.19, 2.78, drum);
    const q = tilt(local(m, 0, 29, 0), s * 0.67);
    b.add(q, plum, 0, 6, 0, 6.2, 17.91, 6.2, drum);
    b.add(q, c, 0, 6.34, 0, 6.36, 13.47, 6.36, drum);
    b.add(q, cream, 0, 7, 0, 6.52, 6.44, 6.52, drum, true);
    b.add(q, plum, 0, 7, 0, 6.54, 2.55, 6.54, drum);
    b.add(q, plum, 0, -2.94, 0, 3.46, 5.69, 3.46, drum);
    b.add(m, c, s * 3.56, 19, 0, 2.27, 12.21, 2.27, drum, true);
    b.add(m, cream, s * 3.56 - 0.64, 19, 2.12, 0.37, 11.54, 0.37, drum, true);
  }
  // Open-sided print shop. Small ant operators screen-print racing panels
  // while runners haul bundles on the sorter in front of the benches.
  function shop(d: number, s: number) {
    const m = lot(d, s * 40, 21, -4.5);
    if (!m) return;
    foundation(m, 30, 20);
    b.add(m, plum, 0, 10.5, -8.56, 32, 22, 4.51);
    b.flat(m, shadow, 0, 10.5, -6.13, 31, 21, 1.74);
    b.add(m, plum, 0, 22, -1, 34, 3, 18);
    for (const side of sides) {
      const x = side * 14.53;
      b.add(m, plum, x, 10, 0, 2.89, 22, 13.45);
      b.flat(m, gold, x, 10, 0.18, 1.77, 21, 13.63);
      b.flat(m, plum, x, 5, 7.02, 2.17, 2.91, 0.45);
      b.add(m, cream, x, 5, 7.28, 0.74, 0.74, 0.23, axle, true);
      for (let j = 0; j < 3; j++) b.flat(m, registration[j], x, 15 + j * 1.14, 7.17, 1.67, 0.64, 0.15);
      workers.push(local(m, side * 6.38, 10.32, -1).scale(v(0.65, 0.65, 0.65)));
    }
    b.flat(m, gold, 0, 21.77, 8.31, 33.56, 2.07, 1.19);
    for (let j = -6; j <= 6; j++) {
      const c = j % 2 === 0 ? hot : cream;
      b.flat(m, c, j * 2.54, 20.35, 8.82, 2.55, 2.91, 2.51);
      b.add(m, c, j * 2.54, 18.93, 8.83, 1.28, 1.28, 2.52, axle, true);
    }
    b.add(m, plum, 0, 3.38, 1.82, 29.2, 6.39, 9.11);
    b.flat(m, red, 0, 3.38, 6.55, 27, 5.5, 0.74);
    b.flat(m, plum, 0, 4.24, 7, 26.34, 4.14, 0.28);
    b.add(m, plum, 0, 1.51, 8.66, 27.76, 2.71, 4);
    for (let j = -5; j <= 5; j++)
      b.add(m, j % 2 === 0 ? gold : cream, j * 2.42, 1.55, 10.82, 0.87, 0.87, 0.41, axle, true);
    lines.push(local(m, 0, 4.56, 8.52));
  }
  // The approach straight is a working press floor with a clear sight line.
  const jump = flight.start,
    split = cutIn * n,
    merge = cutOut * n,
    rinse = water.start;
  for (const d of [split + 57, merge + 87, jump - 80, water.end + 78]) crossing(d);
  for (const [d, s] of [
    [rinse - 8, 1],
    [rinse + 76, 1],
    [rinse + 123, -1],
    [water.end - 38, -1],
    [617, 1],
    [427, -1],
    [946, 1],
  ])
    shop(d, s);
  swirl(jump + 79, -1);
  swirl(172, 1);
  press(83, 1, hot);
  volume(54, -1, 0);
  drumTower(jump + 36, 1, hot, 12);
  drumTower(jump + 117, 1, blue);
  volume(split + 29, -1, 1);
  volume(merge - 54, 1, 3);
  for (const [d, s, c] of [
    [rinse + 42, 1, hot],
    [rinse + 96, -1, blue],
    [water.end - 19, 1, gold],
  ])
    inkPot(d, s, c);
  for (const [d, s] of [
    [194, -1],
    [292, 1],
    [398, 1],
    [549, -1],
    [666, 1],
    [743, -1],
    [987, 1],
    [1294, -1],
    [1415, 1],
  ])
    press(d, s, s > 0 ? red : blue);
  for (const [d, s, id] of [
    [126, -1, 1],
    [230, 1, 4],
    [364, 1, 2],
    [501, -1, 4],
    [632, 1, 2],
    [751, 1, 4],
    [933, -1, 3],
    [1057, 1, 2],
    [1291, 1, 1],
    [1452, -1, 4],
  ])
    volume(d, s, id);
  for (const [d, s] of [
    [31, 1],
    [268, -1],
    [455, 1],
    [575, 1],
    [615, -1],
    [703, 1],
    [995, -1],
    [1111, -1],
    [1252, -1],
    [1371, 1],
  ])
    drumTower(d, s, s > 0 ? hot : blue);
  for (let d = 10; d < n; d += 26) {
    for (const s of sides) {
      if (rng() < 0.3) continue;
      const m = lot(d, s * (31 + rng() * 43), 12.11, -8);
      if (!m) continue;
      foundation(m, 17, 13);
      accordion(m, 0, 1.84, 0, 2 + Math.floor(rng() * 5));
    }
  }
  // Mixed stacks of signatures make a parallax skyline of enormous books.
  for (let i = 0; i < 243; i++) {
    const x = rng() * 1086 - 559,
      z = rng() * 945 - 623,
      p = v(x, -16, z);
    if (!clear(p, 57)) continue;
    const m = pose(x, -16, z, rng() * tau);
    occupied.push({ p, r: 29 });
    const count = 3 + Math.floor(rng() * 7);
    for (let j = 0; j < count; j++) {
      const q = local(m, rng() * 4 - 2, 8.5 * j, 0, rng() * 0.37),
        c = paint[Math.floor(rng() * 4)];
      b.add(q, cream, 0, 4, 0, 43.71, 8, 37.3);
      b.add(q, c, 0, 8.03, 0, 45, 1.1, 38.1);
      b.add(q, c, -20.62, 4.11, 0, 3.41, 8.56, 38.41);
      b.flat(q, plum, 0, 0.35, 0, 44.15, 0.74, 37.8);
      b.flat(q, plum, 0, 3.7, 0, 44, 0.38, 37.68);
      b.flat(q, registration[j % 4], 5.37, 7.76, 0, 3.9, 0.88, 44);
      b.flat(q, cream, -22.42, 4.23, 0, 0.34, 4.9, 19);
      for (const side of sides) b.flat(q, plum, -22.42, 4.23, 14 * side, 0.35, 6.43, 1.36);
    }
    // A giant binder clip ties together selected stacks of proofs.
    if (i % 3 === 0) {
      const q = local(m, 0, count * 8.5, -16.14);
      b.add(q, plum, 0, -3.82, 0, 25, 14, 11);
      for (const side of sides) {
        b.rod(q, [side * 11, 1.32, 0], [side * 4, 16, 0], 2.32, plum);
        b.rod(q, [side * 11, 1.32, 1.13], [side * 4, 16, 1.13], 1.13, cream);
      }
      b.rod(q, [-4.73, 16, 0], [4.73, 16, 0], 2.32, plum);
      b.rod(q, [-4.73, 16, 1.13], [4.73, 16, 1.13], 1.13, cream);
    }
  }
  const bulk = new T.Mesh(b.finish(), mat);
  bulk.name = "CMYK works";
  scene.add(bulk);
  comics.install(scene);
  const crew = movingFleet(scene, mat, foreman(), "Screen printers", workers.length);
  const printers = movingFleet(scene, mat, carriage(), "Moving carriages", heads.length);
  const rotors = movingFleet(scene, mat, flywheel(), "Ink rollers", gears.length);
  const packet = new Parts(),
    origin = new T.Matrix4();
  packet.add(origin, plum, 0, 0, 0, 4.02, 3.65, 2.65);
  for (let j = 0; j < 3; j++) {
    packet.flat(origin, cream, 0, 1.21 * (j - 1), 0.18, 3.86, 0.99, 2.74);
    packet.flat(origin, registration[j], 0, 1.21 * (j - 1) + 0.32, 0.21, 3.81, 0.32, 2.95);
  }
  packet.flat(origin, red, 0, 0, 0.12, 0.95, 3.86, 3.16);
  const bundles = movingFleet(scene, mat, packet.finish(), "Proof bundles", lines.length * 5);
  const page = new T.PlaneGeometry(4.92, 6.11, 3, 2);
  const corners = page.getAttribute("position");
  for (let i = 0; i < corners.count; i++) {
    const x = corners.getX(i),
      y = corners.getY(i);
    corners.setZ(i, 0.13 * x * x + 0.13 * y);
  }
  const pieceMat = new T.MeshBasicMaterial({
    map: comics.scrap,
    side: T.DoubleSide,
    alphaTest: 0.54,
    toneMapped: false,
  });
  const pieces = 34,
    flecks = movingFleet(scene, pieceMat, page, "Paper tornado", funnels.length * pieces);
  const m = new T.Matrix4(),
    size = v(1, 1, 1);
  let t = 0;
  const tick = (dt: number, _p: T.Vector3, _seconds?: number, _lap?: number) => {
    t += dt;
    for (let i = 0; i < bundles.poses.length; i++) {
      const u = (t * 0.14 + i * 0.2) % 1,
        a = Math.min(1, Math.sin(u * Math.PI) * 5);
      bundles.poses[i]
        .makeScale(a, a, a)
        .setPosition(u * 24 - 12, 0, 0)
        .premultiply(lines[Math.floor(i / 5)]);
    }
    for (let i = 0; i < workers.length; i++) {
      const u = i + t * 1.75;
      crew.poses[i]
        .makeRotationX(-0.11 + 0.15 * Math.cos(u))
        .setPosition(0.83 * Math.sin(u), 0.32 * Math.sin(2 * u), 0)
        .premultiply(workers[i]);
    }
    for (let i = 0; i < heads.length; i++)
      printers.poses[i].makeTranslation(13 * Math.sin(t * 1.3 + i), 0, 0).premultiply(heads[i]);
    for (let i = 0; i < gears.length; i++)
      rotors.poses[i].makeRotationZ((i % 2 ? 1 : -1) * t * 0.81).premultiply(gears[i]);
    for (let i = 0; i < flecks.poses.length; i++) {
      const u = (i * 1.618 + t * 0.096) % 1,
        phi = Math.sin(i * 33) * 0.35 + t * 1.73 + u * 12,
        r = 4 + u * 9;
      flecks.poses[i].makeRotationY(phi + 0.36 * Math.cos(i + t)).multiply(m.makeRotationZ(phi * 0.75));
      size.setScalar(1.18 * Math.min(1, Math.sin(u * Math.PI) * 5));
      flecks.poses[i]
        .scale(size)
        .setPosition(r * Math.sin(phi), u * 57 + 1, r * Math.cos(phi))
        .premultiply(funnels[Math.floor(i / pieces)]);
    }
  };
  tick(0, points[0]);
  return tick;
}
