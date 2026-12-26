import * as T from "three";
import { curve, routeLength, shortcutPoint, laneHeight, water } from "./course";
import { pose } from "./alleyGeometry";
import { movingFleet } from "./alleyBatches";
import { mulberry32 } from "../game/random";
import { type Frame, vec, at, roll, sides, glaze } from "./iceCarvers";
import {
  Rig,
  ink,
  blue,
  lapis,
  iris,
  violet,
  red,
  rose,
  gold,
  sea,
  butter,
  white,
  poppy,
  dragon,
  scale,
} from "./loomDragon";
import { spool, loom, Prints, shuttle } from "./loomBrocade";
import { Strata, sunset } from "./loomGorge";

const frame = (d: number, x: number, y: number, yaw = -Math.sign(x) * 0.63) => {
  const t = T.MathUtils.euclideanModulo(d / routeLength(), 1);
  const p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  return pose(p.x - f.z * x, laneHeight(t) + y, p.z + f.x * x, Math.atan2(-f.x, -f.z) + yaw);
};
const pos = (m: Frame, x = 0, y = 0, z = 0) => vec(x, y, z).applyMatrix4(m);
const tones = [red, lapis, gold, sea];

export function canyonFestival(scene: T.Scene, points: T.Vector3[], width: number) {
  sunset(scene);
  const b = new Rig(),
    rock = new Strata(),
    prints = new Prints(),
    thread = glaze(),
    rand = mulberry32(6238);
  const waterline = -38;
  const jobs: Frame[] = [];
  const reservations: { p: T.Vector3; r: number }[] = [];
  const branch = Array.from({ length: 145 }, (_, i) => shortcutPoint(i / 144));
  function clear(p: T.Vector3, r: number) {
    const test = (q: T.Vector3, radius: number) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (radius + r) ** 2;
    if (points.some((q) => test(q, width * 0.5 + 5.5)) || branch.some((q) => test(q, 9.8))) return false;
    if (p.x - r < 48 && p.x + r > 2 && p.z + r > 68 && p.z - r < 265) return false;
    return !reservations.some((q) => test(q.p, q.r));
  }
  function site(d: number, s: number, r: number, y: number, yaw = -s * 0.62) {
    for (const dd of [0, 7, -9, 15, -18])
      for (const width of [23, 32, 49, 64]) {
        const m = frame(d + dd, s * (width + r), y, yaw),
          p = pos(m);
        if (!clear(p, r)) continue;
        reservations.push({ p, r });
        return m;
      }
    return null;
  }
  // Split platforms are built onto the rim of a terraced bluff. Use the
  // negative space under them for hanging fringe and loaded bobbins.
  function platform(m: Frame, w: number) {
    const p = pos(m, 0, -3, -2.71);
    rock.mesa(p.x, p.z, p.y, w * 0.67, true);
    b.bar(m, ink, 0, -1.61, 0, w * 2.08, 3.55, w * 1.08);
    b.bar(m, rose, 0, -1.53, 0.41, w * 2.11, 1.53, w * 1.09);
    b.bar(m, butter, 0, -0.42, 0.61, w * 2.16, 0.51, w * 1.1);
    for (const s of sides) {
      b.beam(m, ink, [w * 0.91 * s, -2, w * 0.41], [w * 0.21 * s, -w * 0.91, 0], w * 0.11);
      b.beam(m, red, [w * 0.91 * s, -2, w * 0.48], [w * 0.21 * s, -w * 0.91, 0.17 * w], w * 0.053);
      b.bar(m, ink, s * 0.74 * w, -w * 0.35, 0, w * 0.17, w * 0.82, w * 0.21);
    }
  }
  function workshop(d: number, s: number, style: number) {
    const m = site(d, s, 25, -7, -s * 0.44);
    if (!m) return;
    platform(m, 21.42);
    jobs.push(loom(b, prints, m, style));
  }
  function hut(m: Frame, style: number) {
    const dye = tones[style];
    b.bar(m, ink, 0, 4, 0, 17.5, 8, 13);
    b.bar(m, dye, 0, 4, -6.55, 16.91, 7.41, 0.23);
    b.bar(m, ink, 0, 4.41, -6.79, 14.88, 5.3, 0.32);
    for (let j = 0; j < 7; j++)
      b.bar(m, j === style ? red : butter, 2.06 * (j - 3), 4.51, -7, 1.73, 4.37, 0.27);
    b.bar(m, ink, 0, 4.08, -7.24, 15.6, 0.48, 0.44);
    b.bar(m, gold, 0, 7.67, -8.39, 23.16, 0.49, 0.45);
    b.bar(m, dye, 0, 4, 0.48, 16.71, 7.4, 13.17);
    b.bar(m, ink, 0, 4.5, 7.06, 15.71, 4.52, 0.32);
    for (let j = 0; j < 6; j++)
      b.bar(m, j === style ? red : butter, 2.62 * (j - 2.5), 4.56, 7.31, 2.19, 4.1, 0.32);
    b.bar(m, ink, 0, 4.92, 7.56, 16, 0.39, 0.37);
    b.bar(m, ink, 0, 1.74, 7.47, 18, 0.79, 2.51);
    b.bar(m, lapis, 0, 7.96, 0, 23.34, 1.87, 16.84);
    b.bar(m, ink, 0, 7.32, 0, 23.51, 0.71, 17.32);
    b.bar(m, gold, 0, 7.61, 0.21, 23.84, 0.42, 17.42);
    for (const s of sides) {
      const roof = roll(at(m, 5.73 * s, 10.32, 0), -0.31 * s);
      b.bar(roof, ink, 0, 0, 0, 12.73, 1.71, 16.81);
      b.bar(roof, violet, 0, 0.42, 0.41, 12.86, 1.32, 16.81);
      for (let j = 0; j < 7; j++) b.bar(roof, iris, 0, 1.11, j * 2.49 - 7.11, 12.81, 0.62, 0.59);
      b.bar(roof, red, 0, 0.18, 9, 13.1, 0.94, 0.5);
      b.beam(m, gold, [s * 8, 7.72, 8.81], [s * 12.41, 10.56, 8.81], 0.84);
      b.bar(m, ink, s * 7.81, 3.43, 7.93, 0.64, 8.21, 0.74);
      b.oval(m, red, s * 9.88, 4.83, 8.71, 1.62, 2.41, 1.52);
      b.oval(m, butter, s * 9.88 - 0.52, 5.26, 10.11, 0.32, 1.14, 0.15);
    }
    b.bar(m, ink, 0, 12.41, 0, 2.67, 1.4, 19.47);
    b.pin(m, 0, 12.36, 9.71, 1.24);
    prints.add(at(m, 4.24, 2.61, 9.73), 5.63, 8.56, style);
  }
  function village(d: number, s: number, style: number) {
    const m = site(d, s, 28, -2);
    if (!m) return;
    platform(m, 23.41);
    hut(at(m, -8.54, -0.14, 1, 0.15), style);
    hut(at(m, 9.54, 0, -2, -0.18).scale(vec(0.82, 0.82, 0.82)), (style + 1) % 4);
    hut(at(m, 2.84, 12.21, -2.41), (style + 3) % 4);
    b.bar(m, ink, 3.11, 12.08, -1.84, 24.12, 1.42, 15.82);
    b.bar(m, red, 3.14, 12.12, -1.74, 24.43, 0.48, 15.98);
    b.bar(m, ink, 8, 27, -3, 0.73, 13, 0.73);
    b.pin(m, 8, 33, -3, 0.92);
    b.cut(m, tones[style], -2.74, [8, 32, 21, 32, 17, 29.5, 22, 26.11, 8, 27]);
    b.cut(m, butter, -2.58, [9, 29.63, 13, 31.66, 16, 29.61, 13, 27.6]);
  }
  function spoolPost(d: number, s: number, style: number) {
    const m = site(d, s, 10, -3, -s * 0.83);
    if (!m) return;
    platform(m, 8.21);
    const dye = tones[style];
    spool(b, roll(at(m, 0, 8, -1.27), 0.14 * s), dye, 5.34, 15.61);
    b.bar(m, ink, -5, 12, 5.62, 0.79, 26, 0.74);
    b.bar(m, red, -5, 12, 5.99, 0.52, 25.94, 0.33);
    b.bar(m, ink, 0, 19, 6.21, 13.62, 0.76, 0.84);
    b.bar(m, gold, 0, 19.12, 6.51, 13.72, 0.45, 0.41);
    b.pin(m, -5, 24.89, 6.1, 1.27);
    prints.add(at(m, 0.78, 10.63, 7.04), 10.4, 16.42, style);
  }
  function dam(x: number, z: number, y: number, yaw: number) {
    const m = pose(x, y, z, yaw),
      rear = pos(m, 0, -1.3, -8);
    rock.mesa(rear.x, rear.z, rear.y, 12, true);
    for (const s of sides) {
      const p = pos(m, 11.96 * s, 0, -3);
      rock.mesa(p.x, p.z, p.y + 6 + 6 * rand(), 7, true);
      b.bar(m, ink, 11 * s, 4.31, 2, 1.7, 9, 1.7);
      b.oval(m, gold, 11 * s, 9, 2, 1.36, 1.4, 1.36);
    }
    b.bar(m, ink, 0, 7, 2, 27, 1.31, 1.58);
    b.bar(m, red, 0, 7.1, 2.46, 27.22, 0.77, 1.11);
    rock.spill(m, 16, y - waterline - 0.46);
    reservations.push({ p: pos(m), r: 22 });
  }
  // The dragon hauls a storm across the gorge. Its smaller sibling watches
  // the gate from across the lane. Their flying lines stay outside the route.
  const captains = [pose(-14, 15, -33, -1.14), pose(-26, 24, 216, 2.64)];
  const sizes = [0.71, 1.09];
  const spine = (j: number, i: number) => (j === 0 ? i * 2.61 + 2 * Math.sin(i * 0.78) : i * 6.24);
  const downwind = (j: number, i: number) => -i * (j === 0 ? 8.61 : 6.22) * sizes[j];
  for (const [j, m] of captains.entries()) {
    for (let i = 0; i < 11; i++) {
      const t = pos(m, spine(j, i), i * 1.36, downwind(j, i));
      reservations.push({ p: t, r: i === 0 ? 24 : 11 });
    }
  }
  dam(81, 153, 27, -1.16);
  dam(-23, 282, 42, 2.28);
  dam(80, 245, 11, -0.86);
  workshop(81, 1, 0);
  workshop(333, -1, 1);
  workshop(729, -1, 2);
  workshop(1125, 1, 3);
  village(143, -1, 2);
  village(396, 1, 0);
  village(914, 1, 1);
  village(1251, 1, 3);
  workshop(870, 1, 0);
  workshop(1327, -1, 1);
  for (const [d, s, style] of [
    [24, 1, 2],
    [54, -1, 3],
    [131, 1, 1],
    [202, -1, 0],
    [351, 1, 3],
    [467, -1, 2],
    [485, 1, 1],
    [692, 1, 2],
    [792, 1, 1],
    [963, 1, 3],
    [1012, -1, 0],
    [1178, -1, 1],
    [1310, 1, 2],
    [1368, 1, 3],
  ])
    spoolPost(d, s, style);
  // The gate of the deep dye house. Dipped silk dries from a series of
  // high frames, leaving a continuous view into the curve beneath it.
  for (let j = 0; j < 5; j++) {
    const d = water.start + 14 + j * 29.41,
      m = frame(d, 0, 0, 0);
    m.elements[13] = water.surface + 11.64;
    const tint = j % 2 ? lapis : iris;
    for (const s of sides) {
      const x = s * 25.42,
        post = at(m, x, -6, 0);
      b.bar(post, ink, 0, -14, 0, 4, 56, 6.42);
      b.bar(post, tint, 0, -14, 0.46, 3.64, 55.61, 6.62);
      b.bar(post, sea, 0, -15, 3.77, 0.57, 55, 0.31);
      b.bar(post, gold, 0, 4, 0, 4.74, 1.49, 8.71);
      b.pin(post, 0, 8, 4.41, 2.8);
      b.beam(m, ink, [x, -7, 2], [s * 14, 2, 2], 1.73);
      b.beam(m, sea, [x, -7, 3.18], [s * 14, 2, 3.18], 0.52);
    }
    b.bar(m, ink, 0, 1, 0, 59.82, 4.21, 8.66);
    b.bar(m, tint, 0, 1, 0.61, 59.01, 3.28, 8.79);
    b.bar(m, sea, 0, 1.62, 5.12, 59.16, 0.57, 0.43);
    for (let k = -4; k <= 4; k++) {
      const len = 3.6 + Math.cos(k * 1.73 + j) * 1.6;
      b.bar(m, ink, k * 4.61, -len * 0.5, 0, 4.49, len, 0.61);
      b.bar(m, k % 2 === 0 ? lapis : violet, k * 4.61, -len * 0.5, 0.43, 4.01, len - 0.34, 0.37);
      b.bar(m, k % 2 === 0 ? sea : butter, k * 4.61, -len + 0.91, 0.68, 4.11, 0.37, 0.31);
      b.cut(
        at(m, k * 4.61, -1.46, 0),
        k % 2 === 0 ? white : gold,
        0.88,
        [-1.26, 0, 0, 0.89, 1.26, 0, 0, -0.97],
      );
    }
  }
  // Gigantic thread reels and drowned kites pass behind the vat glass.
  for (let i = 0; i < 13; i++) {
    const d = water.start + i * 12.41,
      side = i % 2 ? 1 : -1;
    const m = frame(d, side * 19.51, 3, -side * 0.97);
    const tint = tones[(i + 1) % 4];
    if (i % 3 === 0) {
      spool(b, roll(m, 0.41 * side), tint, 3.52, 12);
      b.bar(m, ink, 0, 2, 0, 0.97, 24, 0.97);
    } else {
      const kite = roll(m, 0.28 * side);
      b.cut(kite, ink, 0, [-4.9, 3, 0, 7.54, 4.9, 3, 1, -6.7, -1, -6.7]);
      b.cut(kite, tint, 0.11, [-4.31, 2.94, 0, 6.88, 4.31, 2.94, 0, -6.1]);
      b.cut(kite, butter, 0.21, [-4.11, 3, 0, 5, 4.11, 3, 0, -2.8]);
      b.cut(kite, ink, 0.37, [-2.34, 2.55, 0, 4.32, 2.34, 2.55, 0, -1.27]);
      b.dot(kite, tint, 0, 2.21, 0.46, 1.39);
      b.dot(kite, white, -0.41, 2.69, 0.52, 0.53);
      b.beam(kite, rose, [0, -4, 0.1], [3, -9, 0.1], 0.64);
      b.beam(kite, gold, [3, -9, 0.1], [1, -11.5, 0.2], 0.55);
    }
    for (let j = 0; j < 9; j++) {
      const x = Math.sin((j + i) * 0.82) * 1.48 + 3.8,
        y = j * 1.31 - 3.26,
        r = 0.27 + rand() * 0.51;
      b.dot(m, sea, x, y, 0.71, r);
      b.dot(m, blue, x, y, 0.77, r * 0.81);
      b.dot(m, white, x - 0.21 * r, y + 0.27 * r, 0.85, r * 0.38);
    }
    const wall = pos(m, 0, 0, -14);
    if (clear(wall, 10)) rock.mesa(wall.x, wall.z, water.surface + rand() * 21, 8.54);
  }
  // Worn yarn bridges behind the village. Saffron and lacquer streamers
  // alternate along the curve of the rope under load.
  function bridge(from: Frame, to: Frame) {
    const p = pos(from),
      q = pos(to);
    const atT = (u: number) => {
      const v = p.clone().lerp(q, u);
      v.y -= u * (1 - u) * 18;
      return v;
    };
    for (let i = 0; i < 16; i++) {
      const u = atT(i / 16),
        v = atT((i + 1) / 16);
      b.cable(u, v, 0.47, ink, true);
      const h = 3 + (i % 3) * 0.96;
      rock.quad(
        u,
        v,
        v.clone().add(vec(0, -h, 0)),
        u.clone().add(vec(0, -1, 0)),
        [red, lapis, butter, sea][i % 4],
      );
    }
  }
  for (const [d, h] of [
    [436, 19],
    [1084, 21],
    [1171, 25],
    [1284, 17],
  ]) {
    const a = frame(d, -31, h, 0),
      c = frame(d, 31, h, 0);
    for (const m of [a, c]) {
      const len = m.elements[13] - waterline;
      b.bar(m, ink, 0, -len * 0.5, 0, 1.43, len + 4, 1.41);
      b.bar(m, gold, 0, -len * 0.5, 0.76, 0.41, len + 4, 0.42);
      b.bar(m, red, 0, 0, 0, 2.61, 2.11, 2.63);
      b.pin(m, 0, 3, 0.46, 1.47);
    }
    bridge(a, c);
  }
  // Keep the viewing cone from launch to the captain's seat clear.
  const obscuresCaptain = (p: T.Vector3, r: number) =>
    p.x - r < 62 && p.x + r > -88 && p.z + r > 76 && p.z - r < 238;
  // Arranged terraces follow the boundary of the canyon. Reserve space
  // around the driveable routes and the dragon before filling the horizon.
  for (let d = 0; d < routeLength(); d += 28.54) {
    for (const s of sides) {
      const r = 7.11 + rand() * 14.48;
      const m = frame(d, (24.61 + 1.31 * r + rand() * 12) * s, 0);
      const p = pos(m);
      if (obscuresCaptain(p, 1.28 * r) || !clear(p, 1.28 * r)) continue;
      rock.mesa(p.x, p.z, p.y + 2 + rand() * 28, r, true);
      reservations.push({ p, r: r * 0.83 });
    }
  }
  for (let j = 0; j < 13; j++)
    for (let i = 0; i < 14; i++) {
      const x = -451 + i * 71 + 16 * rand(),
        z = -314 + j * 74 + rand() * 18,
        r = 21 + rand() * 23;
      const p = vec(x, -42, z);
      if (obscuresCaptain(p, 1.3 * r) || !clear(p, 1.3 * r)) continue;
      const h = 23 + Math.sin(x * 0.053 + z * 0.043) * 24 + 38 * rand();
      rock.mesa(x, z, h, r, true);
      rock.mesa(x + 0.63 * r, z + 0.59 * r, h * 0.61, r * 0.59);
    }
  prints.install(scene);
  rock.install(scene);
  const batch = new T.Mesh(b.finish(), thread);
  batch.name = "Weavers terrace";
  scene.add(batch);
  thread.side = T.DoubleSide;
  const helms = movingFleet(scene, thread, dragon(), "Cloud thieves", captains.length);
  const tails = movingFleet(scene, thread, scale(), "Painted silk train", captains.length * 10);
  const crews = movingFleet(scene, thread, shuttle(), "Weaving crew", jobs.length);
  const unit = new T.Vector3();
  let clock = 0;
  const tick = (dt: number, _p: T.Vector3, _seconds?: number, _lap?: number) => {
    clock += dt;
    for (let i = 0; i < jobs.length; i++) {
      const a = clock * 1.93 + i * 1.37;
      crews.poses[i]
        .makeRotationZ(Math.sin(2 * a) * 0.071)
        .setPosition(Math.sin(a) * 6.22, 0.38 * Math.cos(a * 2), 0)
        .premultiply(jobs[i]);
    }
    for (let j = 0; j < captains.length; j++) {
      const size = sizes[j];
      for (let i = 0; i <= 10; i++) {
        const a = clock * 1.72 + j * 1.92 - i * 0.49;
        const m = i === 0 ? helms.poses[j] : tails.poses[10 * j + i - 1];
        const r = size * (1 - i * 0.038);
        const x = spine(j, i) + Math.sin(a) * (1.6 + 0.52 * i);
        const y = (j === 0 ? i * 2.05 : 5 * Math.sin(i * 0.55)) + Math.cos(a) * (2 + 0.44 * i);
        m.makeRotationZ(-0.104 + 0.12 * Math.sin(a) + 0.045 * i * Math.cos(a))
          .scale(unit.setScalar(r))
          .setPosition(x, y, downwind(j, i))
          .premultiply(captains[j]);
      }
    }
  };
  tick(0, points[0]);
  return tick;
}
