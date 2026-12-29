import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import type { Signs } from "./alleySigns";
import { movingFleet } from "./alleyBatches";

type Frame = T.Matrix4;
const navy = 0x100d27,
  shadow = 0x2d1b49,
  violet = 0x6637af,
  blue = 0x1c55b8,
  teal = 0x006d8f,
  mint = 0x20f8dc,
  cyan = 0x04bffe,
  yellow = 0xffca23,
  butter = 0xffffb6,
  ivory = 0xffffef,
  red = 0xff302a,
  pink = 0xff1c72,
  plum = 0xa02d62,
  orange = 0xff7921;
const at = (m: Frame, x: number, y: number, z: number, yaw = 0) => m.clone().multiply(pose(x, y, z, yaw));
const tilt = (m: Frame, r: number) => m.clone().multiply(new T.Matrix4().makeRotationZ(r));
const root = new T.Matrix4(),
  sides = [-1, 1],
  tau = 2 * Math.PI;
const cube = new T.BoxGeometry(),
  globe = new T.SphereGeometry(1, 8, 5),
  dial = new T.CylinderGeometry(1, 1, 1, 24).rotateX(Math.PI / 2),
  disc = new T.CircleGeometry(1, 24),
  sheet = new T.PlaneGeometry();

// Chunky machined parts carry the silhouette. Thin faceplates and hand-cut
// enamel insets are always drawn with one outward-facing layer.
class Parts {
  constructor(readonly b: Batch) {}
  put(
    m: Frame,
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    this.b.append(
      g,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m),
      new T.Color(c),
      true,
    );
  }
  box(m: Frame, c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.put(m, cube, c, x, y, z, w, h, d);
  }
  plate(m: Frame, c: number, x: number, y: number, z: number, w: number, h: number) {
    this.put(m, sheet, c, x, y, z, w, h, 1);
  }
  ball(m: Frame, c: number, x: number, y: number, z: number, r: number, h = r, d = r) {
    this.put(m, globe, c, x, y, z, r, h, d);
  }
  dial(m: Frame, c: number, x: number, y: number, z: number, r: number, d: number) {
    this.put(m, dial, c, x, y, z, r, r, d);
  }
  dot(m: Frame, c: number, x: number, y: number, z: number, r: number, h = r) {
    this.put(m, disc, c, x, y, z, r, h, 1);
  }
  cut(m: Frame, c: number, z: number, xy: number[], side = 1) {
    const path = new T.Shape();
    path.moveTo(xy[0] * side, xy[1]);
    for (let i = 2; i < xy.length; i += 2) path.lineTo(xy[i] * side, xy[i + 1]);
    path.closePath();
    this.b.append(new T.ShapeGeometry(path), at(m, 0, 0, z), new T.Color(c), true);
  }
  rod(m: Frame, c: number, x: number, y: number, u: number, v: number, z: number, d: number) {
    const f = tilt(at(m, (x + u) / 2, (y + v) / 2, z), Math.atan2(v - y, u - x));
    this.box(f, c, 0, 0, 0, Math.hypot(u - x, v - y) + d * 0.4, d, d);
  }
  star(m: Frame, c: number, x: number, y: number, z: number, r: number) {
    const pts: number[] = [];
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5,
        v = j % 2 ? 0.49 * r : r;
      pts.push(x + v * Math.sin(a), y + v * Math.cos(a));
    }
    this.cut(m, c, z, pts);
  }
}

// Vinyl visor, stinger-shaped headband and one missing tooth. The inner
// record is the back of the pirate transmitter, with the DJ perched on it.
function jockey() {
  const q = new Parts(new Batch()),
    m = root;
  q.ball(m, navy, 0, -0.33, -0.13, 3.32, 2.66, 1.47);
  q.dot(m, violet, 0, -0.21, 1.36, 3.14, 2.59);
  q.dot(m, shadow, 0.08, -0.39, 1.38, 3.04, 2.34);
  q.dot(m, navy, 0.04, -0.42, 1.4, 2.94, 2.14);
  for (const s of sides) {
    const shell = tilt(at(m, 3.07 * s, 0.1, 0), -0.28 * s);
    q.box(shell, navy, 0, -0.29, 0.17, 1.28, 2.68, 1.55);
    q.box(shell, red, 0, -0.27, 0.16, 1.03, 2.25, 1.77);
    q.box(shell, yellow, 0, -0.19, 0.33, 0.97, 2, 1.46);
    for (let j = -1; j < 2; j++) q.plate(shell, orange, 0, j * 0.4 - 0.15, 1.1, 0.88, 0.17);
    q.rod(m, navy, 3.28 * s, 0.32, 2.03 * s, 2.22, -0.62, 0.88);
    q.rod(m, cyan, 3.28 * s, 0.32, 2.03 * s, 2.22, -0.12, 0.45);
    q.rod(m, navy, 1.37 * s, 1.47, 2.17 * s, 3.06, 0.31, 0.31);
    q.rod(m, navy, 2.17 * s, 3.06, 3.1 * s, 3.54, 0.31, 0.32);
    q.ball(m, navy, 3.1 * s, 3.54, 0.33, 0.52);
    q.dot(m, red, 3.1 * s, 3.54, 0.85, 0.374);
    q.dot(m, butter, 3.01 * s, 3.64, 0.88, 0.142);
  }
  q.cut(
    m,
    navy,
    0.41,
    [
      -2.3, 1.53, -2.17, 2.89, -1.1, 2.53, -1.17, 3.78, -0.12, 3.09, 0.27, 4.42, 1.31, 3.22, 2.47, 3.63, 1.65,
      1.74,
    ],
  );
  q.cut(
    m,
    red,
    0.44,
    [
      -2.13, 1.48, -1.99, 2.66, -0.82, 2.13, -0.95, 3.31, 0.04, 2.69, 0.34, 3.93, 1.28, 2.91, 2.08, 3.32, 1.4,
      1.55,
    ],
  );
  q.cut(
    m,
    yellow,
    0.47,
    [-1.53, 1.88, -1.02, 2.33, -0.27, 2.03, 0.37, 3.24, 0.93, 2.21, 1.8, 2.58, 1.12, 1.85],
  );
  q.plate(m, navy, 0, 0.47, 1.44, 5.87, 1.02);
  for (const s of sides) {
    q.cut(m, pink, 1.49, [0.03, 0.97, 3.12, 1.49, 2.66, -0.48, 1.29, -1.13, 0.35, -0.49], s);
    q.cut(m, mint, 1.53, [0.03, 1.16, 3.14, 1.67, 2.65, -0.24, 1.26, -0.94, 0.32, -0.26], s);
    q.cut(m, blue, 1.56, [0.29, 0.89, 2.75, 1.29, 2.41, -0.04, 1.31, -0.64, 0.52, -0.09], s);
    q.cut(m, navy, 1.59, [0.46, 0.72, 2.65, 1.15, 2.41, -0.04, 1.31, -0.64, 0.52, -0.09], s);
    q.plate(m, red, s * 2.29, -0.98, 1.62, 0.58, 0.13);
  }
  q.star(m, butter, -1.57, 0.39, 1.63, 0.81);
  q.cut(m, ivory, 1.63, [0.68, 0.04, 1.29, 0.76, 2.17, 0.22, 1.41, 0.33]);
  q.cut(m, mint, 1.63, [1.98, 1.06, 2.5, 1.13, 2.23, 0.57]);
  q.cut(
    m,
    ivory,
    1.65,
    [
      -1.47, -1.12, -0.85, -1.48, 0.38, -1.29, 0.41, -1.48, 0.86, -1.44, 0.8, -1.21, 1.55, -0.94, 1.08, -1.72,
      -0.69, -2.03,
    ],
  );
  return q.b.finish();
}

// Two different supporters share a single crowd instance. The pair can leap,
// wave a lightning placard and lean without moving the surrounding balconies.
function supporters() {
  const q = new Parts(new Batch());
  for (const s of sides) {
    const m = tilt(at(root, 1.05 * s, 0.73, 0.13 * s), s * 0.18);
    q.ball(m, navy, 0, -0.8, 0, 0.5, 0.72, 0.43);
    q.ball(m, navy, 0, 0, 0, 0.942, 0.81, 0.67);
    for (const k of sides) {
      q.rod(m, navy, k * 0.2, 0.48, k * 0.54, 1.09, 0, 0.118);
      q.dot(m, navy, k * 0.54, 1.09, 0.08, 0.146);
      q.dot(m, butter, k * 0.31, -0.041, 0.666, 0.192, 0.315);
      q.rod(m, navy, k * 0.25, -0.49, k * 0.88, -0.67, 0, 0.19);
      q.rod(m, navy, k * 0.88, -0.67, k * 1.05, 0.021, 0, 0.16);
      q.dot(m, s === k ? yellow : mint, k * 1.03, 0.026, 0.137, 0.196);
    }
    q.plate(m, s < 0 ? pink : cyan, 0, 0.391, 0.69, 1.66, 0.19);
    q.dot(m, s < 0 ? pink : cyan, 0, -0.49, 0.682, 0.238, 0.106);
    if (s < 0) {
      const banner = tilt(at(m, -0.17, 1.96, 0.12), 0.17);
      q.box(banner, navy, -0.93, -0.87, 0, 0.14, 2.08, 0.15);
      q.box(banner, navy, 0, 0, 0.01, 2.36, 1.51, 0.26);
      q.plate(banner, yellow, 0, 0, 0.155, 2.18, 1.35);
      q.plate(banner, pink, 0, 0, 0.18, 1.97, 1.15);
      q.cut(
        banner,
        ivory,
        0.211,
        [0.31, 0.76, -0.76, -0.03, -0.11, -0.05, -0.33, -0.75, 0.77, 0.19, 0.12, 0.2],
      );
    } else {
      const stick = tilt(at(m, 1.02, 0.08, 0.05), -0.3);
      q.box(stick, navy, 0, 0.74, 0, 0.33, 1.5, 0.23);
      q.box(stick, mint, 0, 0.98, 0.086, 0.24, 1.08, 0.21);
    }
  }
  return q.b.finish();
}
function speaker(q: Parts, m: Frame, c: number) {
  q.dial(m, navy, 0, 0, 0, 4.21, 0.81);
  q.dial(m, c, 0, 0, 0.46, 3.92, 0.24);
  q.dot(m, navy, 0, 0, 0.592, 3.65);
  q.dot(m, violet, 0, 0, 0.631, 3.1);
  q.dot(m, shadow, 0, 0.16, 0.644, 2.89);
  q.dot(m, navy, 0, 0.25, 0.663, 2.32);
  q.dial(m, navy, 0, 0, 0.852, 1.54, 0.47);
  q.dot(m, c, 0, 0, 1.1, 1.37);
  q.dot(m, navy, 0, 0, 1.17, 1.06);
  q.cut(m, butter, 1.21, [0.42, 0.94, -0.94, -0.19, -0.25, -0.17, -0.48, -0.97, 0.91, 0.28, 0.24, 0.21]);
  for (let i = 0; i < 12; i++) {
    const ring = tilt(m, (tau * i) / 12);
    q.plate(ring, butter, 0, 3.77, 0.62, 0.39, 0.115);
  }
}

function dialArt() {
  const el = document.createElement("canvas");
  el.width = 576;
  el.height = 116;
  const c = el.getContext("2d")!;
  c.fillStyle = "#100d27";
  c.fillRect(0, 0, 576, 116);
  c.fillStyle = "#ff2759";
  c.fillRect(6, 7, 562, 102);
  c.fillStyle = "#100d27";
  c.fillRect(12, 13, 552, 90);
  c.fillStyle = "#ff2549";
  c.beginPath();
  c.arc(62, 58, 28, 0, tau);
  c.fill();
  c.fillStyle = "#fff7ae";
  c.font = 'italic 900 79px "Barlow Condensed",sans-serif';
  c.textAlign = "center";
  c.fillText("FM 88.8", 317, 84, 402);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function peaks() {
  const q = new Parts(new Batch());
  for (let i = 0; i < 9; i++)
    q.plate(root, i < 3 ? teal : i < 5 ? mint : i < 7 ? yellow : pink, 0, 0.26 + 0.54 * i, 0, 0.64, 0.427);
  return q.b.finish();
}

// A tiny reporter has commandeered an old broadcast mic at the cassette.
// Its staggered slots and satin-chrome inlays read against the red scarf.
function fieldReport(q: Parts, bases: Frame[], meters: Frame[], signs: Signs) {
  const wall = pose(-24, 0, -18.92);
  q.box(wall, navy, 0, 2.31, -0.68, 24.83, 8.9, 2.1);
  q.box(wall, teal, 0, 3.5, 0.49, 24.39, 5.79, 0.31);
  q.box(wall, navy, 0, 3.42, 0.69, 23.81, 5.08, 0.16);
  q.box(wall, mint, 0, 6.49, 0.43, 24.67, 0.14, 0.47);
  for (const x of [-9, -4, 0.6]) {
    const stage = at(wall, x, 0, 1.34, -0.15);
    q.box(stage, navy, 0, 1.83, 0, 4.85, 3.91, 1.68);
    q.plate(stage, teal, 0, 2.29, 0.86, 4.62, 2.38);
    q.plate(stage, navy, 0, 2.29, 0.87, 4.4, 2.11);
    q.box(stage, pink, 0, 3.62, 0.83, 4.81, 0.16, 0.25);
    for (let j = -2; j <= 2; j++) meters.push(at(stage, j * 0.83, 1.29, 0.91));
    bases.push(at(stage, 0, 3.97, 0.33));
  }
  const booth = pose(-14.84, 3.88, -18.03, -0.52);
  q.box(booth, navy, 0, -2.85, 0.1, 8.35, 4.17, 2.56);
  q.box(booth, pink, 0, -1.16, 1.39, 8.53, 0.43, 0.31);
  q.plate(booth, plum, 0, -2.21, 1.39, 8.1, 1.51);
  for (let i = -4; i <= 4; i++) {
    const k = tilt(at(booth, i * 0.83, -2.21, 1.47), -0.28);
    q.plate(k, navy, 0, 0, 0, 0.55, 1.08);
    q.plate(k, i % 2 ? red : yellow, 0, 0, 0.04, 0.37, 0.93);
  }
  q.dial(booth, navy, -0.29, 0.86, 0.13, 3.77, 0.83);
  q.dot(booth, pink, -0.29, 0.86, 0.57, 3.57);
  q.dot(booth, yellow, -0.29, 0.86, 0.59, 3.16);
  const h = tilt(at(booth, -0.64, 0.86, 0.91), 0.091);
  q.ball(h, navy, 0, 0, 0, 2.17, 1.86, 0.73);
  q.dot(h, shadow, 0, 0.06, 0.74, 1.99, 1.68);
  q.dot(h, navy, 0.12, -0.09, 0.77, 1.84, 1.5);
  for (const s of sides) {
    q.rod(h, navy, 0.91 * s, 0.92, 1.35 * s, 2.21, 0.32, 0.22);
    q.rod(h, navy, 1.35 * s, 2.21, 2.09 * s, 2.4, 0.32, 0.22);
    q.ball(h, navy, 2.09 * s, 2.4, 0.39, 0.29);
    q.dot(h, ivory, 2.09 * s, 2.4, 0.69, 0.17);
    q.dot(h, butter, s * 0.756, -0.01, 0.82, 0.661, 0.782);
    q.dot(h, navy, s * 0.769 + 0.155, -0.023, 0.84, 0.395, 0.597);
    q.dot(h, ivory, s * 0.769 + 0.037, 0.233, 0.87, 0.17);
    q.rod(h, navy, s * 0.11, 0.36, s * 1.33, 0.86, 0.92, 0.19);
    q.dot(h, red, s * 1.32, -0.61, 0.89, 0.287, 0.114);
  }
  q.cut(h, butter, 0.9, [-0.76, -0.84, -0.42, -1.29, 0.39, -1.33, 0.83, -0.72, 0.03, -0.92]);
  q.cut(h, red, 0.9, [-1.97, 1.05, -2.16, 1.36, -0.62, 1.69, 1.98, 1.53, 2.1, 0.96, 0.22, 1.24]);
  q.cut(h, red, 0.89, [-1.43, 1.37, -2.82, 2.12, -2.51, 1.38, -3.34, 1.27, -2.09, 0.49]);
  q.star(h, ivory, -0.66, 1.45, 0.94, 0.382);
  q.dial(h, navy, -1.84, -0.19, 0.68, 0.709, 0.37);
  q.dot(h, mint, -1.84, -0.19, 0.94, 0.532);
  q.dot(h, teal, -1.84, -0.19, 0.991, 0.392);
  const mic = tilt(at(booth, 1.63, 0.46, 2.05), 0.13);
  q.box(mic, navy, 0, -1.31, 0.11, 0.44, 1.38, 0.34);
  for (const [r, c, z] of [
    [1.19, navy, 0],
    [1.05, teal, 0.21],
    [0.93, mint, 0.26],
  ]) {
    q.box(mic, c, 0, 0, z, 2 * r, 1.06, 0.16);
    for (const s of sides) q.dial(mic, c, 0, s * 0.53, z, r, 0.16);
  }
  for (let j = -3; j <= 3; j++) {
    const w = 1.66 - 0.057 * j * j;
    q.plate(mic, navy, 0, 0.338 * j, 0.38, w, 0.192);
    q.plate(mic, ivory, 0, 0.338 * j + 0.129, 0.38, w, 0.062);
  }
  q.plate(mic, ivory, -0.23, 0, 0.417, 0.18, 2.06);
  q.dot(mic, navy, 0, -0.14, 0.438, 0.548);
  q.star(mic, pink, 0, -0.14, 0.45, 0.467);
  signs.add(signs.halo, booth, 0, 0.55, 2.64, 11.94, 8.81, 0, 0xf33c4c);
}

/** The two halves of the receiver sit under the rail viaduct, upstream
 * of the noodle market. Keep the entire launch corridor free of scenery. */
export function pirateRadio(scene: T.Scene, ground: Batch, signs: Signs, material: T.Material) {
  const q = new Parts(ground),
    cabs = dialArt();
  const bases: Frame[] = [],
    meters: Frame[] = [];
  const dj = new T.Mesh(jockey(), material);
  dj.name = "88.8 • needle operator";
  dj.rotation.order = "YXZ";
  dj.rotation.y = -0.58;
  scene.add(dj);
  for (const side of sides) {
    const left = side < 0,
      m = pose(-54, 0, side * 22.8, left ? 0 : Math.PI);
    const edge = left ? cyan : pink,
      shade = left ? teal : plum;
    // Depth behind the barrier is a full radio chassis with a carry handle,
    // exposed screws, the stepped tuning slots and a striped shoulder.
    q.box(m, navy, 0, 0.04, 0, 34.8, 17.1, 4.4);
    q.box(m, shade, 0, 4.34, 2.22, 34.45, 7.81, 0.22);
    q.plate(m, navy, 0, 4.26, 2.35, 33.78, 7.17);
    q.box(m, navy, -0.7, 10.58, -0.44, 21.6, 1.1, 1.61);
    q.box(m, shade, -0.7, 10.81, 0.29, 20.87, 0.34, 0.36);
    for (const s of sides) {
      q.box(m, navy, s * 10.26 - 0.7, 9.17, -0.44, 1.53, 3.44, 1.42);
      q.box(m, edge, s * 10.26 - 0.7, 9.16, 0.44, 0.17, 2.61, 0.22);
      q.box(m, navy, s * 16.89, 4.26, 2.84, 1.76, 7.21, 1.16);
      for (const y of [1.41, 7.23]) {
        q.dot(m, shade, s * 16.86, y, 3.44, 0.49);
        q.dot(m, navy, s * 16.86, y, 3.48, 0.333);
        q.plate(tilt(at(m, s * 16.86, y, 3.51), 0.69 * s), edge, 0, 0, 0, 0.53, 0.105);
      }
      for (let i = -3; i <= 3; i++) q.plate(m, shade, s * 16.88, 4.27 + 0.56 * i, 3.464, 1.12, 0.221);
    }
    q.box(m, navy, 0, 0.34, 3.86, 35.41, 1.12, 4.54);
    q.box(m, edge, 0, 0.59, 6.17, 35.12, 0.18, 0.13);
    q.box(m, edge, 0, 8.2, 2.46, 33.97, 0.21, 0.14);
    for (let j = -14; j <= 14; j++) {
      q.plate(m, edge, j * 1.056, 7.64, 2.53, 0.15, j % 3 === 0 ? 0.642 : 0.353);
    }
    // Mount the vu strips on a raked baffle facing incoming players. A notch
    // on the left keeps the operator's visor clear even at the outer curb.
    const grille = pose(-68.14, 4.13, side * 19.58, left ? -0.47 : -Math.PI + 0.43);
    q.box(grille, navy, 0, 0, -0.85, 5.37, 7.87, 2.31);
    q.plate(grille, shade, 0, 0, 0.33, 4.93, 7.2);
    q.plate(grille, navy, 0, 0, 0.36, 4.64, 6.84);
    for (let i = -2; i <= 2; i++)
      meters.push(at(grille, i * 0.796, -2.49, 0.43).scale(new T.Vector3(1, 2.28, 1)));
    for (let i = 0; i < 4; i++) {
      q.plate(grille, shade, 0, 2.88 - i * 0.279, 0.42, 4.08, 0.077);
      q.plate(grille, i === 0 ? yellow : edge, i * 0.84 - 1.16, 2.88 - i * 0.279, 0.45, 0.56, 0.135);
    }
    q.plate(grille, edge, 0, -2.74, 0.48, 4.13, 0.125);
    // The spectator balconies double as level meters.
    const seats = left ? [-50.24, -45.65, -41.06] : [-48.97, -44.1, -39.29];
    for (const [i, x] of seats.entries()) {
      const bay = pose(x, 0, side * 18.52, left ? -0.248 : -Math.PI + 0.237);
      q.box(bay, navy, 0, 1.83, -0.83, 4.98, 4.12, 3.94);
      q.plate(bay, shade, 0, 2.4, 1.171, 4.68, 2.41);
      q.box(bay, navy, 0, 4.87, -1.61, 4.54, 3.21, 0.42);
      q.plate(bay, i % 2 ? shade : violet, 0, 4.88, -1.37, 4.29, 2.91);
      q.box(bay, edge, 0, 3.68, 1.21, 4.78, 0.21, 0.19);
      q.box(bay, navy, 0, 1.38, 1.31, 4.61, 0.226, 0.26);
      for (let j = -2; j <= 2; j++) meters.push(at(bay, j * 0.818, 1.46, 1.29));
      bases.push(at(bay, 0, 4.05, 0.35));
    }
    const main = pose(left ? -58.96 : -58.4, 5.92, side * 20.53, left ? -0.58 : -Math.PI + 0.48);
    if (left) {
      q.dial(main, navy, 0, 0, -0.56, 5.71, 1.44);
      q.dot(main, mint, 0, 0, 0.23, 5.47);
      q.dot(main, teal, 0, 0, 0.33, 5.06);
      q.dot(main, cyan, 0, 0, 0.372, 4.82);
      for (let i = 0; i < 21; i++) {
        const n = tilt(main, (i * tau) / 21);
        q.plate(n, i % 2 === 0 ? navy : ivory, 0, 5.35, 0.367, i % 2 === 0 ? 0.62 : 0.29, 0.19);
      }
      q.box(main, navy, 0, -4.51, 1.4, 10.6, 2.94, 2.05);
      q.box(main, mint, 0, -3.32, 2.54, 10.31, 0.23, 0.32);
      q.plate(main, teal, 0, -4.63, 2.43, 9.86, 1.98);
      for (const s of sides) {
        const arm = tilt(at(main, s * 2.51, -2.78, 1.24), -0.21 * s);
        q.ball(arm, navy, 0, 0, 0.11, 0.93, 0.65, 0.85);
        q.dot(arm, yellow, 0, 0, 0.93, 0.77, 0.56);
        q.dot(arm, butter, -0.26, 0.18, 0.966, 0.31, 0.18);
        for (let i = 0; i < 5; i++)
          q.box(main, i % 2 ? red : yellow, (0.34 + i * 0.39) * s, -3.07, 2.01, 0.32, 0.32, 0.41);
      }
      signs.add(cabs, main, 0, -4.51, 2.51, 9.62, 1.97);
      signs.add(signs.halo, main, 0, 1, 2.12, 14.68, 13.17, 0, 0x2777ca);
    } else {
      speaker(q, at(main, 0, -1.76, 1.93), red);
      speaker(q, at(main, -5.77, -1.76, 0.25).scale(new T.Vector3(0.487, 0.487, 0.487)), yellow);
      q.box(main, navy, 0, 3.57, 0.18, 11.66, 3.01, 1.6);
      q.box(main, pink, 0, 4.91, 0.99, 11.23, 0.12, 0.1);
      signs.add(cabs, main, 0, 3.57, 1.03, 10.99, 2.36);
      signs.add(signs.halo, main, 0, 3.57, 1.19, 16.41, 7.48, 0, 0xd11c51);
    }
    signs.add(signs.halo, m, 0, 0.04, 7, 30, 5.15, 0, edge, true);
  }
  fieldReport(q, bases, meters, signs);
  const fans = movingFleet(scene, material, supporters(), "88.8 • balcony", bases.length);
  const bars = movingFleet(scene, material, peaks(), "88.8 • levels", meters.length);
  const sway = new T.Matrix4(),
    stretch = new T.Matrix4();
  return (time: number) => {
    const beat = time * 11.1;
    dj.position.set(-59.57 + 0.077 * Math.sin(beat * 0.5), 5.98 + 0.27 * Math.sin(beat), -19.55);
    dj.rotation.z = 0.143 * Math.cos(beat * 0.5);
    for (let j = 0; j < bases.length; j++) {
      const a = beat + 0.84 * j;
      sway.makeRotationZ(0.2 * Math.sin(a * 0.5)).setPosition(0, 0.15 + 0.37 * Math.sin(a), 0);
      fans.poses[j].multiplyMatrices(bases[j], sway);
    }
    for (let j = 0; j < meters.length; j++) {
      const gain = 0.288 + 0.086 * Math.sin(beat * 0.57 + j * 1.95) + 0.067 * Math.sin(beat + j * 0.52);
      bars.poses[j].multiplyMatrices(meters[j], stretch.makeScale(1, gain, 1));
    }
  };
}
