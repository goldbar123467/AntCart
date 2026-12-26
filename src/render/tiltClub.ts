import * as T from "three";
import { curve, water, routeLength, laneHeight, shortcutPoint } from "./course";
import { movingFleet } from "./alleyBatches";
import { pose } from "./alleyGeometry";
import { type Frame, at, pitch, roll, vec, sides, tau, glaze } from "./iceCarvers";
import { Rig } from "./loomDragon";
import { island, skyDeck, splash, stadium, waterline } from "./tiltLido";
import { Signs, Mark } from "./tiltPosters";
import {
  ink,
  brass,
  cobalt,
  blue,
  orange,
  chrome,
  cream,
  mint,
  teal,
  red,
  white,
  steel,
  navy,
  backglass,
  counter,
  plunger,
  referee,
  flipperArm,
} from "./tiltMachines";

const frame = (d: number, x: number, y: number, yaw = -Math.sign(x) * 0.66) => {
  const t = T.MathUtils.euclideanModulo(d / routeLength(), 1);
  const p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  return pose(p.x - f.z * x, laneHeight(t) + y, p.z + f.x * x, Math.atan2(-f.x, -f.z) + yaw);
};
const pos = (m: Frame, x = 0, y = 0, z = 0) => vec(x, y, z).applyMatrix4(m);
const colors = [orange, blue, mint, red];
const origin = new T.Matrix4();

function springDiver() {
  const b = new Rig();
  // A small striped swim team shares the springboards with the referee.
  b.oval(origin, ink, 0, 0.21, 0, 2.93, 2.61, 3.22);
  for (const s of sides) {
    b.oval(origin, orange, 1.37 * s, -1.36, 1.21, 1.26, 0.94, 2.59);
    b.beam(origin, ink, [s * 2.32, 0.47, -0.41], [4 * s, 2.92, 1.48], 1.14);
    b.beam(origin, ink, [4 * s, 2.92, 1.48], [2.43 * s, 7.4, 1.93], 1.03);
    b.beam(origin, ink, [s * 1.89, 0.33, 0], [3.18 * s, -0.85, 1.39], 0.96);
    b.oval(origin, cream, 2.55 * s, 7.39, 1.85, 0.77, 1.18, 0.83);
    b.oval(origin, white, 3.31 * s, -0.89, 1.58, 0.79, 0.81, 0.71);
  }
  b.oval(origin, ink, 0, 3.78, 0, 3.37, 2.94, 3.17);
  b.oval(origin, cobalt, 0, 5.48, 0, 3.37, 1.69, 3.09, true);
  b.bar(origin, white, 0, 5.43, 2.83, 5.13, 0.69, 0.56);
  for (const k of sides) {
    b.beam(origin, ink, [k * 1.01, 5, 0], [k * 1.64, 7.89, -0.36], 0.51);
    b.oval(origin, red, k * 1.64, 7.89, -0.36, 0.47, 0.52, 0.61);
    const q = roll(at(origin, k * 1.47, 3.51, 2.76), k * 0.25);
    b.oval(q, orange, 0, 0, 0, 1.74, 1.31, 0.91);
    b.oval(q, white, 0, 0, 0.15, 1.56, 1.12, 0.91);
    b.dot(q, ink, -0.27 * k, 0, 1.07, 0.81);
    b.dot(q, chrome, -0.27 * k - 0.26, 0.3, 1.13, 0.29);
  }
  return b.finish();
}

/** A second race beneath the finish of the glide. Each cap leaves a graphic
 * forked wake and two short fans of foam. Swimmers turn back in the lanes. */
function sprintTeam() {
  const b = new Rig();
  const foam = pitch(origin, -Math.PI / 2);
  for (const s of sides) {
    b.cut(foam, white, 0.32, [0, -2, 4.1, 1.1, 5.81, 9, 3.44, 7, 4.63, 15, 1.2, 10, 1, 19, -0.1, 5], s);
    b.cut(foam, chrome, 0.37, [2, 3, 4, 5, 3.14, 6, 3.94, 12, 1, 7], s);
    b.beam(origin, ink, [s * 1.38, 0, -0.51], [s * 3.03, 1.51, -2.42], 1.07);
    b.beam(origin, ink, [s * 3.03, 1.51, -2.42], [s * 3.51, 0.62, 2.43], 1.09);
    b.oval(origin, cream, s * 3.57, 0.71, 2.43, 1.09, 0.79, 1.53);
  }
  b.oval(origin, ink, 0, 0.24, -2.31, 2.21, 2.27, 3.29);
  b.oval(origin, orange, 0, 0.31, -2.61, 2.11, 2.37, 2.92);
  b.oval(origin, ink, 0, 1.65, 1.37, 3.34, 2.78, 3.27);
  b.oval(origin, red, 0, 2.51, 1.21, 3.29, 2.34, 2.84);
  b.oval(origin, white, 0, 2.72, 1.24, 0.56, 2.21, 2.91);
  for (const s of sides) {
    b.beam(origin, ink, [s * 1.14, 3.39, 1.39], [s * 2.24, 5.97, -0.46], 0.54);
    b.oval(origin, ink, s * 2.24, 5.97, -0.46, 0.53, 0.57, 0.54);
    b.oval(origin, chrome, s * 1.41, 1.71, 3.64, 1.51, 1.31, 0.71);
    b.dot(origin, ink, s * 1.41, 1.7, 4.31, 1.09, 0.72);
    b.dot(origin, white, s * 1.44 - 0.21, 1.89, 4.41, 0.31);
  }
  splash(b, at(origin, 0, -0.31, -4.77), 0.76);
  return b.finish();
}

export function riptideClub(scene: T.Scene, points: T.Vector3[], width: number) {
  const waterTick = skyDeck(scene),
    signs = new Signs(),
    b = new Rig(),
    material = glaze();
  stadium(b, signs);
  const reels: Frame[] = [],
    paddles: Frame[] = [],
    crew: Frame[] = [],
    spinners: Frame[] = [];
  const reservations: { p: T.Vector3; r: number }[] = [];
  const branch = Array.from({ length: 129 }, (_, i) => shortcutPoint(i / 128));
  function blank(p: T.Vector3, r: number) {
    const test = (q: T.Vector3, min: number) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (r + min) ** 2;
    if (points.some((q, i) => test(q, i < 140 ? 27 : width * 0.5 + 6.1))) return false;
    if (branch.some((q) => test(q, 10.6))) return false;
    if (p.z + r > -203 && p.z - r < -138 && p.x - r < -49 && p.x + r > -206) return false;
    return !reservations.some((q) => test(q.p, q.r));
  }
  function site(d: number, s: number, r: number, y: number, yaw = -s * 0.61) {
    for (const add of [0, 9, -11, 19, -23]) {
      for (const lane of [29, 39, 55, 78]) {
        const m = frame(d + add, s * (lane + r), y, yaw),
          p = pos(m);
        if (!blank(p, r)) continue;
        reservations.push({ p, r });
        return m;
      }
    }
    return null;
  }
  function machine(d: number, s: number, mark: number) {
    const m = site(d, s, 23, -3, -s * 0.55);
    if (!m) return;
    island(b, signs, m, 34.67, 21, colors[mark]);
    reels.push(...backglass(b, at(m, 0, 9.31, 0), mark));
    const crown = at(m, 0, 19.48, 0);
    b.bar(crown, ink, 0, 0, 0, 29, 2.81, 12);
    b.bar(crown, cream, 0, 0.34, 0, 28.73, 1.14, 12.39);
    for (const k of sides) {
      b.oval(crown, ink, k * 12.42, 1.35, 0, 2.3, 2.46, 2.3);
      b.oval(crown, red, k * 12.42, 1.74, 0, 2.12, 2.41, 2.13, true);
      b.oval(crown, white, k * 12.42 - 0.48, 2.86, 1.64, 0.84, 0.38, 0.52);
    }
    signs.panel(crown, mark, 0, 3.12, 6.41, 11.74);
    b.bar(crown, ink, 0, 3.12, 5.8, 12.39, 12.39, 0.92);
    for (const k of sides) {
      const q = at(m, 16.31 * k, 9, 0, k * Math.PI * 0.5);
      signs.panel(q, mark, 0, 0, 0.31, 14.51);
    }
  }
  function umpire(d: number, s: number) {
    const m = site(d, s, 22, -1.36, -s * 0.49);
    if (!m) return;
    island(b, signs, m, 32.74, 22, orange);
    b.drum(m, ink, 0, 1.86, 0, 10.49, 3.81);
    b.drum(m, orange, 0, 2.02, 0, 10.61, 3.18, true);
    b.drum(m, brass, 0, 1.62, 0, 10.84, 1.16, true);
    b.drum(m, cream, 0, 3.83, 0, 10.16, 0.62, true);
    referee(b, at(m, 0, 5.11, 1.47).scale(vec(1.14, 1.14, 1.14)));
    signs.panel(m, Mark.Team, 0, 1.11, 11.57, 8.48);
  }
  function dive(d: number, s: number) {
    const m = site(d, s, 23, -8.41, -s * 0.97);
    if (!m) return;
    island(b, signs, m, 25, 29, teal);
    plunger(b, m);
    crew.push(at(m, 0, 34.66, 18.67));
    signs.panel(m, Mark.Spring, 0, 22.67, 9.41, 10.68);
    b.bar(m, ink, 0, 22, 8.56, 11.26, 11.41, 1.21);
  }
  function swat(d: number, s: number) {
    const m = site(d, s, 24, -4, -s * 0.72);
    if (!m) return;
    island(b, signs, m, 32, 18, red);
    const hub = at(m, -8.96, 8, 1.43);
    b.disc(hub, ink, 0, 0, -3.44, 9.1, 11.88);
    b.disc(hub, blue, 0, 0, -2.32, 8.64, 11.67);
    b.disc(hub, mint, 0, 0, -1.87, 7.56, 11.31);
    b.disc(hub, cobalt, 0, 0, 1.71, 6.61, 6.47);
    for (let i = 0; i < 9; i++) b.pin(roll(hub, (tau * i) / 9), 0, 6.65, 4.65, 0.54, cream);
    paddles.push(at(hub, 0, 0, 7.89));
    for (const s of sides) {
      b.bar(m, ink, s * 13.26, 9, -4.13, 2.33, 19, 3.66);
      b.bar(m, brass, s * 13.26, 9, -3.68, 1.74, 18.33, 3.81);
    }
    b.bar(m, ink, 6, 7, -4, 17.34, 13, 2.8);
    signs.panel(m, Mark.Tiles, 6, 7, -2.41, 16.31, 12.11);
    signs.panel(m, Mark.Pins, 6, 15.14, -2.11, 12.31);
  }
  function poster(d: number, s: number, mark: Mark) {
    const m = site(d, s, 11, -2.81, -s * 0.72);
    if (!m) return;
    island(b, signs, m, 13, 12, colors[mark]);
    b.drum(m, ink, 0, 3, -1.21, 2.18, 6);
    b.drum(m, mint, 0, 3, -1.21, 2.26, 5.61, true);
    b.bar(m, ink, 0, 11, 0, 17.35, 17.35, 3.83);
    b.bar(m, brass, 0, 11, 0.41, 17.52, 17.52, 2.13);
    signs.panel(m, mark, 0, 11, 2.11, 16.74);
    for (const s of sides) b.pin(m, s * 7.72, 19.43, 1.86, 0.91);
  }
  // The starter and referees sit outside the straight's entire 54 m corridor.
  // Side banks offer a clear read through all three playable pinball gates.
  umpire(82, -1);
  machine(74, 1, 0);
  swat(139, -1);
  dive(153, 1);
  machine(214, -1, 1);
  swat(238, 1);
  dive(299, -1);
  umpire(329, 1);
  machine(389, 1, 2);
  swat(451, -1);
  machine(666, 1, 3);
  dive(719, 1);
  swat(794, 1);
  umpire(888, -1);
  dive(969, 1);
  swat(1021, -1);
  machine(1118, 1, 0);
  dive(1187, 1);
  machine(1238, -1, 2);
  swat(1286, 1);
  for (const [d, s, k] of [
    [34, -1, 3],
    [213, 1, 3],
    [312, 1, 2],
    [350, -1, 0],
    [417, 1, 1],
    [453, 1, 3],
    [643, -1, 1],
    [764, 1, 0],
    [821, -1, 1],
    [923, 1, 2],
    [992, -1, 3],
    [1042, 1, 1],
    [1153, -1, 2],
    [1211, 1, 3],
    [1322, -1, 0],
  ])
    poster(d, s, k);

  // Dive under the cabinet. Giant slotted coins, rotating ratchets and ceramic
  // channels carry the returns behind a continuous bank of pool tiles.
  for (let i = 0; i < 13; i++) {
    const d = water.start + 4.81 + i * 11.74,
      m = frame(d, 0, 0, 0);
    for (const k of sides) {
      const q = at(m, k * 23.44, 3.81, 0, -k * 1.42);
      b.bar(q, ink, 0, -0.21, 0, 17, 19, 3.81);
      signs.panel(q, Mark.Tiles, 0, -0.31, 2.04, 16.61, 18.18);
      b.bar(q, navy, 0, 4.6, 2.27, 15.91, 3.21, 0.72);
      b.bar(q, mint, 0, 4.61, 2.71, 14.6, 1.86, 0.47);
      for (let j = -2; j <= 2; j++) b.bar(q, white, j * 2.96, 4.61, 3, 2.11, 1.11, 0.29);
      const device = at(q, 0, 0, 4.28, k * 0.26);
      if ((i + k) % 3 === 0) {
        spinners.push(device);
      } else {
        b.disc(device, ink, 0, 0, 0, 3.97, 1.18);
        b.disc(device, brass, 0, 0, 0.22, 3.71, 1.37);
        b.dot(device, orange, 0, 0, 0.97, 3.34);
        b.dot(device, brass, 0, 0, 1.06, 2.99);
        b.cut(device, cream, 1.16, [-2.3, 0.84, -0.19, 2.62, 1.48, 2.31, -1.27, -2.48, -2.11, -1.53]);
        b.bar(roll(device, 0.4), ink, 0, 0, 1.24, 0.79, 4.65, 0.21);
        b.bar(roll(device, 0.4), chrome, -0.37, 0, 1.36, 0.18, 4.71, 0.21);
      }
    }
    const y = water.surface + 13 - m.elements[13];
    b.bar(m, navy, 0, y, 0, 55, 3.78, 13.51);
    for (const k of sides) {
      b.bar(m, steel, k * 23.31, y - 8, 0, 4, 16.14, 4);
      b.bar(m, blue, k * 13.61, y - 1.84, 0, 25.45, 2.65, 2.8);
      b.bar(m, mint, k * 11.16, y - 3.29, 0, 17.26, 0.72, 1.65);
      b.bar(m, white, k * 11.16, y - 3.58, 0, 16.74, 0.32, 0.71);
    }
  }

  // Pool divider floats and numbered starting blocks continue below the glide.
  const float = new T.CylinderGeometry(1, 1, 1, 9, 1, true);
  for (let j = -4; j <= 4; j++) {
    const m = pose(-139, waterline, -168 + j * 15.31, -Math.PI * 0.5);
    for (let k = 0; k < 47; k++) {
      const color = k % 5 === 0 ? orange : j % 2 ? white : cobalt;
      const q = pitch(at(m, 0, 0.24, k * 4.01 - 91), Math.PI * 0.5);
      b.shape(q, float, color, 0, 0, 0, 1.43, 3.84, 1.43, true);
    }
    b.bar(m, ink, 0, 0, 0, 1.14, 0.36, 184);
  }
  for (const x of [-228, -51]) {
    for (let j = -2; j < 2; j++) {
      const m = pose(x, waterline + 1.7, -168 + (j + 0.5) * 15.31);
      b.bar(m, ink, 0, 0, 0, 3.61, 3.74, 14.91);
      b.bar(m, j % 2 ? orange : blue, 0, 0.47, 0, 3.73, 2.71, 14.96);
      b.bar(m, cream, 0, 2, 0, 3.91, 0.82, 14.91);
    }
  }
  const twirl = new Rig();
  twirl.disc(origin, ink, 0, 0, 0, 3.36, 1.46);
  twirl.disc(origin, blue, 0, 0, 0.41, 3.08, 1.32);
  twirl.pin(origin, 0, 0, 1.18, 1.14, orange);
  for (let j = 0; j < 9; j++) {
    const q = roll(origin, (j * tau) / 9);
    twirl.bar(q, ink, 0, 3.41, 0, 1.51, 1.74, 1.64);
    twirl.bar(q, steel, 0, 3.42, 0.21, 1.27, 1.55, 1.83);
    twirl.bar(q, cream, 0, 2.84, 1.16, 0.91, 2.39, 0.27);
  }
  signs.install(scene);
  const body = new T.Mesh(b.finish(), material);
  body.name = "Riptide electro-mechanical pool";
  scene.add(body);
  const team = movingFleet(scene, material, sprintTeam(), "Freestyle relay", 4);
  const wheel = movingFleet(scene, material, counter(), "Score drums", reels.length);
  const flip = movingFleet(scene, material, flipperArm(), "Jackpot paddles", paddles.length);
  const swimmers = movingFleet(scene, material, springDiver(), "Springboard team", crew.length);
  const rotor = movingFleet(scene, material, twirl.finish(), "Coin ratchets", spinners.length);
  // Every cabinet is a passive repeater of the race bank. Keep five
  // absolute roller angles for the whole stadium. A new payout may start
  // while a carry is in progress, so interpolate from the current angle.
  const digits = new Float64Array(5),
    from = digits.slice(),
    target = digits.slice();
  const powers = [10000, 1000, 100, 10, 1];
  let t = 0,
    last = -1,
    paid = 0;
  const tick = (dt: number, _p: T.Vector3, _s?: number, _lap = 1, score = 0) => {
    t += dt;
    waterTick(t);
    if (score !== last) {
      paid = t;
      for (let j = 0; j < 5; j++) {
        const digit = Math.floor(score / powers[j]) % 10;
        const delta = (digit - (target[j] % 10) + 10) % 10;
        from[j] = digits[j];
        target[j] += delta;
      }
      last = score;
    }
    for (let j = 0; j < 5; j++) {
      const u = T.MathUtils.clamp((t - paid - 0.019 * (4 - j)) / 0.286, 0, 1);
      const detent = 1 - (1 - u) ** 2 * Math.cos(u * 3.47);
      digits[j] = from[j] + (target[j] - from[j]) * detent;
    }
    for (let i = 0; i < reels.length; i++)
      wheel.poses[i].makeRotationX((-digits[i % 5] * tau) / 10).premultiply(reels[i]);
    for (let i = 0; i < paddles.length; i++) {
      const u = t * 0.55 + i * 0.41,
        p = u % 1;
      const a = -0.21 + 0.93 * Math.min(1, p * 10) * T.MathUtils.clamp(1 - (p - 0.21) * 3.61, 0, 1);
      flip.poses[i].makeRotationZ(a).premultiply(paddles[i]);
    }
    for (let i = 0; i < crew.length; i++) {
      const u = (t * 0.33 + i * 0.31) % 1;
      const jump = u < 0.26 ? 0 : (u - 0.26) / 0.74;
      swimmers.poses[i]
        .makeRotationX(jump * tau)
        .setPosition(0, 12 * jump * (1 - jump) * 3.6, 2.63 * Math.sin(jump * Math.PI))
        .premultiply(crew[i]);
    }
    for (let i = 0; i < team.poses.length; i++) {
      const u = (t * (0.038 + i * 0.001) + i * 0.093) % 1;
      const direction = u < 0.5 ? 1 : -1;
      const x = -212 + 148 * (1 - Math.abs(2 * u - 1));
      const kick = Math.sin(t * 7.71 + i * 1.72);
      team.poses[i]
        .makeRotationY(direction * Math.PI * 0.5 + 0.13 * kick)
        .setPosition(x, waterline + 0.31 + 0.32 * kick, -168 + (i - 1.5) * 15.31);
    }
    for (let i = 0; i < spinners.length; i++)
      rotor.poses[i].makeRotationZ(0.84 * t * (i % 2 ? 1 : -1)).premultiply(spinners[i]);
  };
  tick(0, points[0]);
  return tick;
}
