import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import { movingFleet } from "./alleyBatches";
import { curve, laneHeight, routeLength, shortcutPoint, flight } from "./course";
import { PortPrints } from "./yuzuPrint";
import { bay } from "./yuzuBay";
import { mulberry32 } from "../game/random";

const ink = 0x10294a,
  mango = 0xff8d12,
  red = 0xfb4722,
  gold = 0xffcd23,
  foam = 0xfffbdc,
  teal = 0x00b8c5,
  blue = 0x14679a;
const unit = new T.BoxGeometry(),
  drum = new T.CylinderGeometry(1, 1, 1, 32),
  wheel = drum.clone().rotateX(Math.PI / 2);
const two = Math.PI * 2;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const point = (m: T.Matrix4, x: number, y: number, z: number) => v(x, y, z).applyMatrix4(m);
const local = (m: T.Matrix4, x: number, y: number, z: number, turn = 0) =>
  m.clone().multiply(pose(x, y, z, turn));
const spin = (m: T.Matrix4, a: number) => m.clone().multiply(new T.Matrix4().makeRotationZ(a));

function paint() {
  const m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  m.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <color_vertex>",
      `
 #include <color_vertex>
 vec3 n=normal;
 #ifdef USE_INSTANCING
 n=mat3(instanceMatrix)*n;
 #endif
 if(dot(n,n)>.05){
  if(dot(normalize(n),vec3(-.54,.74,-.41))<.08){
    vColor=vColor*vec3(.57,.51,.69)+vec3(.02,.012,.058);
  }
 }`,
    );
  };
  return m;
}

function crown() {
  const b = new Batch();
  const rim = new T.CylinderGeometry(0.95, 1, 0.39, 96, 1, true);
  const pos = rim.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getX(i), pos.getZ(i));
    const f = 1 + (pos.getY(i) < 0 ? 0.063 : 0.02) * Math.cos(24 * a);
    pos.setX(i, pos.getX(i) * f);
    pos.setZ(i, pos.getZ(i) * f);
  }
  rim.computeVertexNormals();
  rim.rotateX(Math.PI / 2);
  b.append(rim, new T.Matrix4(), new T.Color(red));
  function face(radius: number, z: number, d: number, c: number) {
    b.append(wheel, new T.Matrix4().makeScale(radius, radius, d).setPosition(0, 0, z), new T.Color(c), true);
  }
  face(0.97, 0.17, 0.11, ink);
  face(0.938, 0.22, 0.06, gold);
  face(0.902, 0.25, 0.035, red);
  face(0.63, 0.27, 0.04, foam);
  face(0.53, 0.294, 0.034, ink);
  for (let j = 0; j < 24; j++) {
    const a = (j * two) / 24;
    const m = spin(pose(0, 0, 0.278), a);
    const notch = local(m, 0, 0.794, 0).scale(v(0.059, 0.158, 0.035));
    b.append(unit, notch, new T.Color(foam), true);
  }
  for (let i = -1; i <= 1; i++) {
    const m = spin(pose(i * 0.265, 0.012, 0.33), -0.37).scale(v(0.146, 0.462, 0.034));
    b.append(unit, m, new T.Color(gold), true);
  }
  return b.finish();
}

// Drop-deck tugs crossing below the launch channel. The mast must
// stay under -3 m so the entire air column around each ring stays clear.
function tug() {
  const b = new Batch();
  const slab = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, lit = false) =>
    b.box(c, x, y, z, w, h, d, lit);
  const hull = new T.CylinderGeometry(1, 0.85, 1, 14);
  function deck(c: number, y: number, w: number, h: number, d: number) {
    b.append(hull, new T.Matrix4().makeScale(w, h, d).setPosition(0, y, 0), new T.Color(c));
  }
  deck(ink, 0.11, 5.41, 3.32, 11.12);
  deck(red, 1.34, 5.55, 1.22, 11.42);
  deck(ink, 2, 5.7, 0.39, 11.5);
  deck(foam, 2.32, 5.1, 0.25, 11.1);
  slab(foam, 0, 4.42, -0.81, 6.41, 4.21, 9.21);
  slab(ink, 0, 6.23, -2.44, 7.16, 2.74, 5.21);
  slab(gold, 0, 7.87, -2.44, 8.01, 0.68, 6.22, true);
  slab(ink, 0, 9.72, 0.64, 0.29, 4, 0.31);
  slab(red, 1.31, 11.04, 0.64, 2.62, 1.24, 0.46, true);
  slab(ink, 0, 7.35, 2.7, 2.81, 3.22, 2.23);
  slab(red, 0, 8.3, 2.7, 2.94, 0.76, 2.55, true);
  for (const a of [-1, 0, 1]) {
    slab(teal, a * 2.06, 6.31, -5.22, 1.62, 1.51, 0.39, true);
    for (const s of [-1, 1]) {
      slab(teal, 3.61 * s, 6.31, -2.41 + a * 1.52, 0.16, 1.44, 1.21, true);
      slab(ink, 4.93 * s, 2.35, a * 3.79, 1.65, 1.38, 2.09);
      slab(blue, 3.22 * s, 4.26, a * 1.65 + 0.84, 0.23, 0.77, 0.77);
    }
  }
  for (const a of [-1, 1]) {
    b.cable(v(a * 5, 0.14, -5.17), v(a * 7, 0.21, 4.11), 0.59, foam, true);
    b.cable(v(a * 5.93, 0.17, 6.43), v(a * 8.69, 0.22, 14.08), 0.73, foam, true);
    b.cable(v(a * 5.63, 0.16, 8.65), v(a * 6.23, 0.15, 14.71), 0.49, foam, true);
  }
  return b.finish();
}

export function yuzuHarbor(scene: T.Scene, points: T.Vector3[], width: number) {
  const sea = bay(scene),
    batch = new Batch(),
    decals = new PortPrints(),
    mat = paint();
  const rng = mulberry32(287);
  const length = routeLength(),
    sides = [-1, 1];
  const service = Array.from({ length: 97 }, (_, i) => shortcutPoint(i / 96));
  const lots: { p: T.Vector3; r: number }[] = [];
  function available(p: T.Vector3, r: number) {
    const near = (q: T.Vector3, g: number) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (r + g) ** 2;
    return (
      !points.some((q) => near(q, width / 2 + 4.4)) &&
      !service.some((q) => near(q, 9.5)) &&
      !lots.some((q) => near(q.p, q.r))
    );
  }
  function anchor(d: number, offset: number, y: number) {
    const t = T.MathUtils.euclideanModulo(d / length, 1);
    const f = curve.getTangentAt(t),
      p = curve.getPointAt(t);
    return pose(p.x - f.z * offset, y, p.z + f.x * offset, Math.atan2(-f.x, -f.z));
  }
  function berth(d: number, offset: number, y: number, r: number) {
    const m = anchor(d, offset, y),
      p = point(m, 0, 0, 0);
    if (!available(p, r)) return null;
    lots.push({ p, r });
    return m;
  }
  function block(
    m: T.Matrix4,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    lit = false,
    g: T.BufferGeometry = unit,
  ) {
    batch.append(
      g,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m),
      new T.Color(c),
      lit,
    );
  }
  function beam(
    m: T.Matrix4,
    x: number,
    y: number,
    z: number,
    x2: number,
    y2: number,
    z2: number,
    w: number,
    c: number,
  ) {
    batch.cable(point(m, x, y, z), point(m, x2, y2, z2), w, c);
  }
  function pier(m: T.Matrix4, span: number) {
    block(m, ink, 0, -2.05, 0, span, 3.82, span);
    block(m, 0x7197aa, 0, -0.22, 0, span + 0.28, 0.5, span + 0.28);
    block(m, gold, 0, -0.95, 0, span + 0.44, 0.43, span + 0.44, true);
    for (const a of sides)
      for (const z of sides) {
        block(m, blue, a * span * 0.37, -11, z * span * 0.37, 2.62, 21, 2.62);
        block(m, foam, a * span * 0.39, 1.57, z * span * 0.39, 0.68, 3.14, 0.68);
        block(m, red, a * span * 0.39, 2.15, z * span * 0.39, 0.74, 0.68, 0.74, true);
      }
    for (let j = -3; j <= 3; j++) {
      block(m, 0x244562, j * span * 0.126, -2.55, span * 0.5, 0.85, 1.68, 1.15);
    }
  }
  const capPoses: T.Matrix4[] = [];
  function crane(d: number, s: number) {
    const m = berth(d, s * 49, -7, 26.1);
    if (!m) return;
    pier(m, 32);
    for (const z of [-7, 7]) {
      for (const a of sides) {
        const x = s * 5.5;
        beam(m, x + a * 6, 1, z, x + a * 1.9, 41, z, 3.08, red);
        beam(m, x + a * 6, 1, z + 0.87, x + a * 1.9, 41, z + 0.87, 1.81, mango);
        block(m, ink, x + a * 6, 1.25, z, 4.36, 2.5, 4.21);
        block(m, gold, x + a * 6, 2.7, z, 4.7, 0.62, 4.6, true);
      }
      for (let k = 0; k < 4; k++) {
        const dir = k % 2 ? 1 : -1;
        beam(
          m,
          s * 5.5 + dir * (5.8 - k * 0.81),
          4 + k * 7.1,
          z,
          s * 5.5 - dir * (4.95 - k * 0.81),
          11.1 + k * 7.1,
          z,
          1,
          mango,
        );
      }
      beam(m, s * 5.5, 40, z, s * 5.5, 56, 0, 1.31, ink);
      beam(m, s * 5.5, 56, 0, -s * 22.1, 40, z, 0.4, ink);
    }
    block(m, red, s * 5.5, 55.2, 0, 3.21, 1.68, 5.4);
    block(m, foam, s * 5.5, 56.33, 0, 1.52, 1.03, 1.52, true);
    for (const z of [-5.4, 5.4]) {
      block(m, ink, -s * 3, 35.86, z, 43.82, 1.48, 2.18);
      block(m, mango, -s * 3, 36.63, z, 44.1, 0.87, 2.3, true);
      block(m, red, -s * 3, 40.46, z, 44.1, 1.02, 1.76);
      for (let i = 0; i < 10; i++) {
        const x = -s * 3 - 21.4 + i * 4.28;
        beam(m, x, i % 2 ? 40.38 : 36.73, z, x + 4.28, i % 2 ? 36.73 : 40.38, z, 0.94, mango);
      }
    }
    block(m, ink, -s * 4, 34, 0, 9.11, 7.31, 11.38);
    block(m, gold, -s * 4, 30.26, 0, 9.85, 1.12, 11.8);
    for (let i = 0; i < 3; i++) block(m, teal, -s * 4 + (i - 1) * 2.69, 34.18, 5.74, 2.4, 3.48, 0.23, true);
    block(m, red, s * 12.8, 38, 0, 11.32, 8.5, 12.4);
    for (let i = -2; i <= 2; i++) block(m, foam, s * 12.8 + i * 2.2, 38, 6.29, 0.91, 8.3, 0.26);
    block(m, blue, s * 5, 22.12, 7.2, 12.1, 12, 1.7);
    decals.add(m, s * 5, 22.12, 8.17, 11.18);
    const x = -s * 19.3;
    block(m, blue, x, 35.31, 0, 6.7, 2.56, 12.29);
    for (const a of sides) {
      beam(m, x + 2 * a, 35, 1, x, 28, 1, 0.31, ink);
      beam(m, x, 28, 1, x + a * 5, 23, 1, 0.33, ink);
    }
    capPoses.push(local(m, x, 17.8, 1, -0.21 * s));
  }
  function orange(m: T.Matrix4, r: number) {
    block(m, ink, 0, 0, 0, r * 1.035, r * 1.035, r * 0.39, true, wheel);
    block(m, mango, 0, 0, 0, r, r, r * 0.42, false, wheel);
    for (let j = 0; j < 3; j++)
      block(m, j === 1 ? red : gold, 0, 0, r * (j - 1) * 0.136, r * 1.02, r * 1.02, r * 0.072, true, wheel);
    // The road passes some slices from behind. Print both faces.
    for (const turn of [0, Math.PI]) decals.add(local(m, 0, 0, 0, turn), 0, 0, r * 0.212, r * 2, decals.fruit);
  }
  function stack(d: number, s: number, high = false) {
    const y = laneHeight(T.MathUtils.euclideanModulo(d / length, 1));
    const m = berth(d, s * (high ? 42 : 34), -8, high ? 22.24 : 16.35);
    if (!m) return;
    pier(m, high ? 30 : 22);
    const h = Math.max(15, y + 13);
    for (const a of sides) {
      block(m, ink, a * 6, h / 2, 0, 1.78, h, 2);
      block(m, red, a * 6, h / 2, 1, 1.4, h, 0.39);
      beam(m, a * 6, 3, 0, -a * 6, h - 1, 0, 0.81, mango);
    }
    block(m, ink, 0, h - 3, 0, 17, 1.84, 3.54);
    const at = local(m, 0, h + (high ? 12 : 7), 4, -s * 0.42);
    orange(at, high ? 15 : 10.43);
    for (const a of sides) {
      const leaf = spin(local(at, a * 3, high ? 15.7 : 11.2, 0), a * -0.51);
      block(leaf, ink, a * 2.6, 0, 0.41, 5.22, 1.99, 1.11, false, wheel);
      block(leaf, a === 1 ? 0x57bf22 : 0xb3ed36, a * 2.6, 0, 1.01, 5.11, 1.69, 0.44, true, wheel);
      block(leaf, 0x14746b, a * 2.3, 0, 1.29, 6.36, 0.22, 0.22);
    }
  }
  function cans(d: number, s: number) {
    const m = berth(d, s * 36, -6, 17.45);
    if (!m) return;
    pier(m, 24);
    for (const a of [-1, 1]) {
      const can = local(m, 6 * a, 0, -a * 3, -s * 0.44);
      const h = a === s ? 32 : 23;
      block(can, ink, 0, h * 0.5, 0, 5.9, h, 5.9, false, drum);
      block(can, a === s ? red : teal, 0, h * 0.5, 0, 6, h - 1.45, 6, false, drum);
      for (const side of sides) {
        block(can, foam, 0, h * 0.5 + side * (h * 0.5 - 0.74), 0, 6.12, 0.76, 6.12, true, drum);
        block(can, gold, 0, h * 0.5 + side * (h * 0.5 - 3.1), 0, 6.08, 0.62, 6.08, true, drum);
      }
      for (let j = 0; j < 4; j++) block(can, foam, (j - 1.5) * 1.78, 4.3, 6, 0.67, 0.71, 0.32, true);
      const shine = local(can, 0, 0, 0, -1.11);
      block(shine, foam, 0, h * 0.68, 6.09, 0.46, h * 0.28, 0.13, true);
      block(shine, foam, 0, h * 0.48, 6.09, 0.46, h * 0.04, 0.13, true);
      block(shine, foam, 0, h * 0.41, 6.09, 0.46, h * 0.019, 0.13, true);
      decals.add(can, 0, h * 0.54, 6.09, 10.5);
    }
  }
  for (const [d, s] of [
    [74, -1],
    [168, 1],
    [363, -1],
    [508, 1],
    [631, -1],
    [779, 1],
    [954, 1],
    [1268, -1],
    [1394, 1],
  ])
    crane(d, s);
  for (const [d, s] of [
    [49, 1],
    [128, -1],
    [246, -1],
    [314, 1],
    [454, -1],
    [525, -1],
    [595, 1],
    [722, -1],
    [854, 1],
    [1032, -1],
    [1259, 1],
    [1415, -1],
  ])
    stack(d, s, d > 400 && d < 600);
  for (const [d, s] of [
    [18, -1],
    [123, 1],
    [221, 1],
    [302, -1],
    [406, 1],
    [566, 1],
    [682, 1],
    [819, -1],
    [950, -1],
    [1300, 1],
    [1350, -1],
  ])
    cans(d, s);

  // A returnable soda bottle doubles as the channel's Fresnel lighthouse.
  function bottleLight(d: number, side: number) {
    const at = berth(d, side * 43, -11, 16.1) ?? berth(d + 8, side * 59, -11, 16.1);
    if (!at) return;
    const m = local(at, 0, 0, 0, -side * 0.47);
    pier(m, 22);
    const profile = [
      [8, 0],
      [10.12, 1.76],
      [10.35, 4.26],
      [9.95, 5.74],
      [9.95, 26.25],
      [9.5, 27.6],
      [5.07, 34.1],
      [4.11, 37.48],
      [3.94, 46.9],
    ];
    const body = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      32,
    );
    block(m, 0x018c9a, 0, 0, 0, 1, 1, 1, false, body);
    function tier(y: number, r: number, h: number, c: number, lit = false) {
      block(m, c, 0, y, 0, r, h, r, lit, drum);
    }
    tier(5, 10.6, 0.8, ink);
    tier(25.9, 10.6, 0.82, ink);
    tier(15.5, 10.11, 19.96, red);
    tier(6.57, 10.27, 1.24, foam, true);
    tier(24.54, 10.27, 1.24, foam, true);
    tier(38, 4.72, 3.23, mango);
    tier(43.37, 4.63, 2.37, foam);
    tier(47.2, 7.76, 1.76, ink);
    tier(48.61, 8.16, 1.08, red);
    tier(52.82, 4.15, 7.71, gold, true);
    tier(52.82, 4.21, 3.44, foam, true);
    tier(57.13, 6.35, 1.36, ink);
    const lid = new T.CylinderGeometry(1.82, 6.69, 4.2, 12);
    block(m, red, 0, 59.9, 0, 1, 1, 1, false, lid);
    block(m, ink, 0, 64.1, 0, 0.33, 5, 0.33);
    block(m, gold, 1.75, 65.7, 0, 3.64, 1.48, 0.32, true);
    for (let i = 0; i < 12; i++) {
      const n = local(m, 0, 0, 0, (i * two) / 12);
      block(n, ink, 0, 52.6, 4.47, 0.48, 7.52, 0.43);
      block(n, ink, 0, 50.88, 7.76, 0.24, 3.55, 0.26);
      block(n, foam, 0, 52.58, 7.76, 4.21, 0.24, 0.21);
    }
    for (const x of [-1, 1]) {
      const shine = local(m, 0, 0, 0, x * 1.08);
      block(shine, 0xa0fbf0, 0, 32, 6.66, 1.37, 1.33, 1.28, true);
      block(shine, gold, 0, 15.12, 10.2, 0.78, 10.5, 0.18, true);
    }
    decals.add(m, 0, 15.45, 10.37, 16.22);
  }
  bottleLight(1140, 1);
  bottleLight(1195, -1);

  // Seawall factories and warehouses along both channels.
  for (let d = 0; d < length; d += 29) {
    for (const side of sides) {
      if (rng() < 0.46) continue;
      const m = berth(d, side * (39 + rng() * 39), -12, 17);
      if (!m) continue;
      pier(m, 23);
      const n = 1 + Math.floor(rng() * 3);
      for (let j = 0; j < n; j++) {
        const color = [blue, red, mango, teal, foam][Math.floor(rng() * 5)];
        const offset = j % 2 ? 1 : 0;
        const crate = local(m, offset, j * 7.21 + 3.69, 0);
        block(crate, ink, 0, 0, 0, 20.13, 7.22, 11.4);
        block(crate, color, 0, 0, 0, 19.71, 6.72, 11.7);
        for (let x = -9; x <= 9; x += 1.5) block(crate, ink, x, 0, 5.92, 0.22, 6.18, 0.19);
        block(crate, foam, -4, 0, 6.02, 8.33, 1.25, 0.18, true);
        decals.add(crate, 5.12, 0, 6.14, 5.32);
      }
    }
  }
  // Chunky headlands with pale chalk striations behind the working channel.
  const cone = new T.CylinderGeometry(0.64, 1, 1, 8);
  for (let i = 0; i < 112; i++) {
    const x = rng() * 1130 - 586,
      z = rng() * 913 - 554;
    const p = v(x, -16, z),
      r = 31 + rng() * 54;
    if (!available(p, r + 64)) continue;
    const height = 11 + rng() * 59;
    const m = pose(x, -16, z, rng() * two);
    block(m, 0x3994be, 0, height * 0.5 - 5, 0, r, height + 10, r * 0.71, false, cone);
    block(m, 0xffebbb, 0, height - 0.9, 0, r * 0.683, 3.5, r * 0.51, false, drum);
    block(m, 0x37bc97, 0, height + 2.6, 0, r * 0.74, 6.32, r * 0.56, false, cone);
    const bluff = local(m, r * 0.33, 0, -r * 0.18, 0.93);
    block(bluff, 0x286797, 0, height * 0.21, 0, r * 0.62, height * 0.64, r * 0.55, false, cone);
    block(bluff, 0x66c254, 0, height * 0.53, 0, r * 0.41, 3.6, r * 0.36, false, cone);
    if (i % 3 !== 0) continue;
    for (let j = -1; j <= 1; j++) {
      const h = 4 + (((j + 8) * i) % 14);
      const house = local(m, j * 10, height + 5.45, 0);
      block(house, foam, 0, h * 0.5, 0, 8.49, h, 8.5);
      block(house, j === 0 ? red : gold, 0, h, 0, 8.82, 2, 9);
      block(house, ink, 0, h - 2.3, 0, 8.61, 1.13, 8.65);
    }
  }
  const mesh = new T.Mesh(batch.finish(), mat);
  mesh.name = "Citrus freight";
  scene.add(mesh);
  decals.install(scene);
  const caps = movingFleet(scene, mat, crown(), "Crown cargo", capPoses.length);
  const boat = new T.Mesh(tug(), mat);
  boat.name = "Yuzu lighter";
  boat.matrixAutoUpdate = false;
  scene.add(boat);
  const pointOnCircle = new T.Vector3();
  const ferry = anchor(flight.end - 34, 0, -16),
    heave = new T.Matrix4();
  const scale = v(7.9, 7.9, 7.9);
  let elapsed = 0;
  return (dt: number, _p: T.Vector3, _seconds?: number, _lap?: number) => {
    elapsed += dt;
    sea(elapsed);
    const phase = 0.48 * elapsed;
    boat.matrix.multiplyMatrices(ferry, heave.makeRotationY(Math.PI - phase));
    boat.matrix.setPosition(
      pointOnCircle
        .set(10 * Math.cos(phase), 0.24 * Math.sin(3 * phase), 10 * Math.sin(phase))
        .applyMatrix4(ferry),
    );
    boat.matrixWorldNeedsUpdate = true;
    for (let i = 0; i < capPoses.length; i++) {
      const a = 0.11 * Math.sin(elapsed * 1.66 + i * 1.71);
      caps.poses[i].makeRotationZ(a).scale(scale).premultiply(capPoses[i]);
    }
  };
}
