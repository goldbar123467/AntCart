import { washLine } from "./makiWash";
import * as T from "three";
import { curve, routeLength, laneHeight, shortcutPoint } from "./course";
import { Rig } from "./loomDragon";
import { movingFleet, installDistrict } from "./alleyBatches";
import { at, sides, glaze, vec, type Frame } from "./iceCarvers";
import { pose } from "./alleyGeometry";
import {
  engine,
  freightCar,
  guard,
  rollGate,
  nori,
  soy,
  sea,
  cobalt,
  rice,
  sky,
  porcelain,
  prawn,
  plum,
  lime,
  wasabi,
  roe,
  amber,
  salmon,
} from "./makiExpress";
import { hall, sunrise, bowlStack, sticks } from "./makiSunrise";

const origin = new T.Matrix4();
const scale = (m: Frame, k: number) => m.scale(vec(k, k, k));
function frame(d: number, x: number, y: number, yaw = 0) {
  const t = T.MathUtils.euclideanModulo(d / routeLength(), 1);
  const p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  return pose(p.x - f.z * x, laneHeight(t) + y, p.z + f.x * x, Math.atan2(-f.x, -f.z) + yaw);
}

// A bamboo mat and two rails carry each convoy through a pair of freight sheds.
function viaduct(b: Rig, q: Frame) {
  b.bar(q, nori, 0, -1.05, 0, 134, 2.11, 12);
  b.bar(q, prawn, 0, -1.19, 0, 134, 0.97, 12.38);
  for (const s of sides) {
    b.bar(q, rice, 0, -0.11, s * 4.1, 134, 0.32, 0.62);
    b.bar(q, amber, 0, -0.31, s * 6.13, 134, 0.22, 0.21);
    for (const x of [24, 46]) {
      b.bar(q, nori, s * x, -25, 0, 4, 48, 9.4);
      b.bar(q, prawn, s * x, -24, 4.82, 3.01, 46, 0.62);
      b.beam(q, nori, [s * x, -9, 2], [s * (x - 6), -1, 2], 2.46);
      for (let i = 0; i < 3; i++) b.bar(q, rice, s * x, -7 - i * 1.46, 5.19, 4, 0.63, 0.42);
    }
  }
  for (let i = -21; i <= 21; i++) b.bar(q, i % 5 ? roe : rice, i * 3, -1.13, 6.29, 1.43, 0.68, 0.21);
}

// Retain the illustrated toppings and ant silhouette at a distance. Drop
// the individual kernels and cut the tessellation on the crew's rounded forms.
class DistantRig extends Rig {
  private readonly hull = new T.SphereGeometry(1, 6, 4);
  override oval(
    m: Frame,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    lit = true,
  ) {
    this.shape(m, this.hull, c, x, y, z, w, h, d, lit);
  }
}
function nigiriStand(distant = false) {
  const b = distant ? new DistantRig() : new Rig();
  b.oval(origin, rice, 0, 2.59, 0, 9.51, 3.21, 4.57, false);
  if (!distant)
    for (let j = 0; j < 9; j++)
      b.oval(origin, porcelain, j * 1.87 - 7.61, 2.69 + (j % 2) * 0.37, 2.66, 1.54, 1.81, 1.84);
  salmon(b, origin);
  for (let j = 0; j < 5; j++)
    b.oval(origin, j % 2 ? wasabi : lime, 5.86 + j * 0.7, 7.6, 0, 1.41, 2.38 - j * 0.32, 2.54, false);
  guard(b, scale(at(origin, -3.01, 10.06, 0), 1.27), prawn);
  return b.finish();
}

function tuna() {
  const b = new Rig();
  b.oval(origin, nori, 0, 0, 0, 6.2, 2.88, 2.47);
  b.oval(origin, cobalt, 0.16, 0.12, 0, 6.13, 2.71, 2.61);
  b.oval(origin, porcelain, 0.24, -1.02, 0, 5.89, 1.72, 2.4);
  b.oval(origin, amber, -2.07, 0.09, 0.07, 1.71, 3.02, 2.98);
  for (const s of sides) {
    const m = at(origin, 0, 0, 0, s > 0 ? 0 : Math.PI);
    b.cut(m, nori, 0.9, [-4, 0, -9, 4, -7.8, 0.35, -9.7, -3.47], s);
    b.cut(m, sky, 1, [-4.77, 0, -8.53, 3, -7.29, 0.33, -8.79, -2.42], s);
    b.cut(m, sky, 2.81, [1, 0, -1.2, 0.54, -4, -2.14], s);
    b.dot(m, nori, 3.37 * s, 0.31, 2.37, 1.19);
    b.dot(m, porcelain, 3.37 * s, 0.31, 2.44, 0.9);
    b.dot(m, nori, 3.64 * s, 0.31, 2.56, 0.62);
    b.dot(m, sky, 3.47 * s, 0.66, 2.64, 0.24);
    b.cut(m, prawn, 0.81, [-3.2, 2.57, -0.63, 5.28, 0.42, 2.36], s);
  }
  return b.finish();
}

export function makiMarket(scene: T.Scene) {
  sunrise(scene);
  const b = new Rig(),
    material = glaze();
  const red: Frame[] = [],
    blue: Frame[] = [],
    plates: Frame[] = [],
    stalls: Frame[] = [],
    signals: Frame[] = [];
  const main = Array.from({ length: 960 }, (_, i) => curve.getPointAt(i / 960));
  const service = Array.from({ length: 120 }, (_, i) => shortcutPoint(i / 119));
  const clear = (m: Frame, r: number) => {
    const x = m.elements[12],
      z = m.elements[14];
    return (
      !main.some((p) => Math.hypot(x - p.x, z - p.z) < 18.3 + r) &&
      !service.some((p) => Math.hypot(x - p.x, z - p.z) < 9.7 + r)
    );
  };
  const wood = 0xc98151;
  b.box(wood, 0, -21, 0, 1100, 2, 990, true);
  for (let j = -15; j <= 15; j++) {
    b.box(j % 2 ? 0xfdb363 : 0xf8cd78, 0, -19.94, j * 23, 970, 0.11, 22, true);
    for (let i = 0; i < 6; i++)
      b.box(wood, i * 113 - 330 + (j % 3) * 17, -19.87, j * 23 + ((i * 7 + j) % 8), 94, 0.04, 0.31, true);
  }
  // Stagger the loading sheds. Two banks of fish-market roofs frame the race.
  for (const [x, z, yaw, count] of [
    [-263, -197, 0, 8],
    [267, 232, Math.PI, 8],
    [-308, 183, Math.PI / 2, 5],
    [304, -131, -Math.PI / 2, 5],
  ]) {
    for (let i = 0; i < count; i++) {
      const g = at(pose(x, 0, z, yaw), i * 75, ((i * 9) % 22) - 3, (i * 19) % 27);
      (i % 3 ? blue : red).push(scale(g, 1 + (i % 3) * 0.09));
      b.bar(g, soy, 0, -32, 0, 64, 48, 35);
    }
  }
  const market = (x: number, z: number, yaw: number, high: number, k: number, r = false) => {
    const m = pose(x, high, z, yaw);
    if (clear(m, 45 * k)) {
      (r ? red : blue).push(scale(m, k));
      b.bar(m, soy, 0, -30, 0, 63, 42, 35);
    }
  };
  market(22, -55, 0, 6, 0.72, true);
  market(91, -60, 0, 8, 0.73);
  market(26, 78, Math.PI, 10, 0.98);
  market(102, 74, Math.PI, 3, 1.13, true);
  market(169, 82, Math.PI, 13, 0.91);
  market(16, 159, -Math.PI / 2, 18, 0.62, true);
  market(-98, -57, 0, -4, 0.63);
  market(-197, 33, Math.PI / 2, 5, 0.52, true);

  // The platform herald over the express gates and the ice-storage track below the glide.
  const bridges = [frame(104, 0, 15.5), pose(-57, -10.2, -116, -Math.PI / 2)];
  for (const m of bridges) viaduct(b, m);
  rollGate(b, frame(188, 0, 4.24));
  // Lacquered freight counter under the glide. Each slat is bound through three reed straps.
  const mat = pose(-54, -12.39, -117);
  b.bar(mat, plum, 0, -4, 0, 187, 6, 102);
  for (let i = 0; i < 49; i++) b.bar(mat, i % 5 ? amber : roe, -90 + i * 3.74, -0.1, 0, 3.48, 1.86, 96);
  for (let i = -2; i <= 2; i++) b.bar(mat, sea, 0, 0.94, i * 21, 187, 0.36, 1.51);
  for (const s of sides) {
    for (let j = 0; j < 6; j++) {
      const q = at(mat, -69.21 + j * 27.7, 0.98, s * 31, -s * Math.PI * 0.51);
      plates.push(scale(q, 0.92));
      if ((j + s) % 3) stalls.push(q);
    }
  }
  const plate = (d: number, side: number, h: number, k: number) => {
    const m = frame(d, side * (20.7 + k * 13.33), h, -Math.sign(side) * 0.82);
    if (!clear(m, k * 13.33)) return;
    plates.push(scale(m, k));
    stalls.push(m);
    b.drum(m, soy, 0, -27, 0, 8.59, 30, false);
    b.drum(m, cobalt, 0, -13.81, 0, 10.76, 1.1, true);
  };
  for (const [d, s, h, k] of [
    [22, 1, -2, 1.21],
    [21, -1, -4, 1.13],
    [114, 1, 0, 1.06],
    [135, -1, -4, 1.21],
    [227, 1, -3, 1.51],
    [279, 1, 2, 1.12],
    [322, -1, 0, 1.01],
    [355, 1, 3, 1.63],
    [403, 1, 1, 1.24],
    [462, -1, -5, 1.03],
    [495, 1, -2, 1.23],
    [725, 1, -3, 1.1],
    [802, 1, -4, 1.62],
    [1043, 1, 2, 1.21],
    [1101, 1, -4, 1.34],
    [1185, 1, -3, 1.47],
    [1239, 1, 1, 1.26],
    [1315, -1, -1, 0.84],
    [1368, -1, 2, 0.73],
  ])
    plate(d, s, h, k);
  for (const [d, s] of [
    [43, -1],
    [94, 1],
    [158, -1],
    [234, 1],
    [299, 1],
    [390, 1],
    [479, -1],
    [702, 1],
    [763, 1],
    [1046, 1],
    [1166, 1],
    [1255, -1],
    [1338, 1],
    [1414, -1],
  ]) {
    const q = frame(d, s * 27.47, 6.87, -s * 0.33);
    if (!clear(q, 9.04)) continue;
    signals.push(q);
    b.bar(q, nori, 0, -23, 0, 2.19, 46, 2.3);
    b.bar(q, cobalt, 0, -22, 1.23, 1.44, 43, 0.62);
    b.bar(q, prawn, 0.24, -3.79, 0.44, 6.32, 0.66, 1.67);
  }
  const wash: Frame[] = [];
  for (let j = 0; j < 12; j++) {
    const d = 867 + j * 13.79,
      s = j % 2 ? 1 : -1;
    const m = frame(d, 29 * s, 14.23 + (j % 3) * 0.47, -s * 1.17);
    if (clear(m, 6.55)) wash.push(m);
  }
  const structure = new T.Mesh(b.finish(), material);
  structure.name = "Express • market works";
  scene.add(structure);
  installDistrict(scene, material, [
    { name: "Tuna auction", geometry: hall(true), poses: red },
    { name: "Ice vaults", geometry: hall(false), poses: blue },
    { name: "Porcelain towers", geometry: bowlStack(), far: bowlStack(true), poses: plates },
    { name: "Salmon stevedores", geometry: nigiriStand(), far: nigiriStand(true), poses: stalls },
  ]);
  const levers = movingFleet(scene, material, sticks(), "Chopstick semaphore", signals.length);
  const cabs = movingFleet(scene, material, engine(), "Prawn Express", 4);
  const freight = movingFleet(scene, material, freightCar(), "Salmon carriages", 8);
  const fish = movingFleet(scene, material, tuna(), "Tuna inspection", wash.length);
  const rinse = washLine(scene, material, frame, clear);
  const spindle = new T.Matrix4();
  let time = 0;
  const update = (dt: number) => {
    time += dt;
    rinse(time);
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 2; k++) {
        const d = (time * (j ? 27.55 : 20.68) + k * 70 + (j ? 34 : 8)) % 140;
        for (let i = 0; i < 3; i++) {
          const a = d - 21 * i,
            x = ((a + 140) % 140) - 70;
          const matrix = i ? freight.poses[(j * 2 + k) * 2 + i - 1] : cabs.poses[j * 2 + k];
          matrix.makeTranslation(x, 0.06 * Math.sin(2.32 * time + j + k), 0).premultiply(bridges[j]);
        }
      }
    for (let i = 0; i < signals.length; i++) {
      const u = Math.sin(1.91 * time + 1.71 * i);
      spindle.makeRotationZ(0.52 * Math.tanh(u * 3.38));
      levers.poses[i].multiplyMatrices(signals[i], spindle);
    }
    for (let i = 0; i < wash.length; i++) {
      const q = time * 1.46 + i * 2.38;
      spindle.makeRotationY(0.21 * Math.cos(q)).setPosition(1.43 * Math.sin(q * 0.69), 1.31 * Math.sin(q), 0);
      fish.poses[i].multiplyMatrices(wash[i], spindle);
    }
  };
  update(0);
  return update;
}
