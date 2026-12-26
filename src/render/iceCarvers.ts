import * as T from "three";
import { Batch, pose } from "./alleyGeometry";

export type Frame = T.Matrix4;
export type P = [number, number, number];
export const inkBlue = 0x1d1557,
  night = 0x3137ad,
  blue = 0x0878ef,
  cyan = 0x1be2ff,
  ice = 0xb7fbff,
  foam = 0xfffff0,
  warm = 0xffeea4,
  gold = 0xffbc16,
  caramel = 0xf07912,
  coral = 0xff7245,
  cherry = 0xff1456,
  berry = 0xa90750,
  lime = 0xc9f53b;
export const tau = 2 * Math.PI,
  sides = [-1, 1];
export const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const at = (m: Frame, x: number, y: number, z: number, yaw = 0) =>
  m.clone().multiply(pose(x, y, z, yaw));
export const roll = (m: Frame, a: number) => m.clone().multiply(new T.Matrix4().makeRotationZ(a));
export const pitch = (m: Frame, a: number) => m.clone().multiply(new T.Matrix4().makeRotationX(a));
const origin = new T.Matrix4();
const box = new T.BoxGeometry();
const drum = new T.CylinderGeometry(1, 1, 1, 20),
  disk = drum.clone().rotateX(Math.PI / 2);
const globe = new T.SphereGeometry(1, 9, 6),
  dot = new T.CircleGeometry(1, 16);
const mask = globe.clone();
// Crease the temple and slope the jaw, keeping an ink silhouette.
const pts = mask.getAttribute("position");
for (let i = 0; i < pts.count; i++) pts.setX(i, pts.getX(i) * (1 + 0.22 * pts.getY(i)));
mask.computeVertexNormals();

export function glaze() {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  mat.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <color_vertex>",
      `
      #include <color_vertex>
      vec3 n=normal;
      #ifdef USE_INSTANCING
        n=mat3(instanceMatrix)*n;
      #endif
      if(dot(n,n)>.01&&dot(normalize(n),vec3(-.48,.82,-.45))<.16){
        vColor*=vec3(.54,.43,.72);vColor.b+=.084*max(vColor.r,vColor.g);
      }`,
    );
  };
  return mat;
}

export class Works extends Batch {
  shape(
    m: Frame,
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    lit = false,
  ) {
    this.append(
      g,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m),
      new T.Color(c),
      lit,
    );
  }
  bar(m: Frame, c: number, x: number, y: number, z: number, w: number, h: number, d: number, lit = true) {
    this.shape(m, box, c, x, y, z, w, h, d, lit);
  }
  oval(m: Frame, c: number, x: number, y: number, z: number, w: number, h: number, d: number, lit = true) {
    this.shape(m, globe, c, x, y, z, w, h, d, lit);
  }
  disc(m: Frame, c: number, x: number, y: number, z: number, r: number, d: number, lit = true) {
    this.shape(m, disk, c, x, y, z, r, r, d, lit);
  }
  dot(m: Frame, c: number, x: number, y: number, z: number, r: number, h = r) {
    this.shape(m, dot, c, x, y, z, r, h, 1, true);
  }
  drum(m: Frame, c: number, x: number, y: number, z: number, r: number, h: number, lit = false) {
    this.shape(m, drum, c, x, y, z, r, h, r, lit);
  }
  beam(m: Frame, c: number, a: P, b: P, w: number) {
    this.cable(vec(...a).applyMatrix4(m), vec(...b).applyMatrix4(m), w, c, true);
  }
}

const glass = new T.LatheGeometry(
  [
    [0.02, -0.69],
    [0.41, -0.69],
    [0.49, -0.6],
    [0.79, -0.39],
    [0.95, -0.18],
    [1, 0],
    [0.97, 0.01],
    [0.02, 0],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
);
export function bowl(b: Works, m: Frame, r: number) {
  b.shape(m, glass, inkBlue, 0, -0.026 * r, 0, r, r, r);
  b.shape(m, glass, blue, 0, 0.014 * r, 0, 0.979 * r, r, 0.979 * r);
  b.drum(m, ice, 0, -0.18 * r, 0, 0.97 * r, 0.17 * r, true);
  b.drum(m, gold, 0, -0.057 * r, 0, 1.01 * r, 0.123 * r, true);
  b.drum(m, warm, 0, 0.009 * r, 0, 1.014 * r, 0.039 * r, true);
  b.drum(m, inkBlue, 0, -0.74 * r, 0, 0.47 * r, 0.14 * r);
  for (let i = 0; i < 12; i++) {
    const t = at(m, 0, 0, 0, (tau * i) / 12);
    b.bar(
      pitch(at(t, 0, -0.38 * r, 0.8 * r), 0.71),
      i % 2 ? foam : cyan,
      0,
      0,
      0,
      0.089 * r,
      0.29 * r,
      0.07 * r,
    );
  }
}

// Goggles, forked antennae, ivory headwrap and two silk scarf tails.
// The pivot is at the gripping hands on the mill handle or spoon railing.
export function carver(b: Works, m: Frame, tint: number) {
  const h = at(m, 0, 2.83, -1.02);
  b.oval(m, inkBlue, 0, 0.47, -2.54, 1.91, 1.53, 2.44);
  b.oval(m, tint, 0, 0.61, -2.54, 1.73, 1.29, 2.32);
  for (const s of sides) {
    const boot = at(m, s * 1.38, -0.19, -2.38);
    b.oval(boot, inkBlue, 0, 0, 0, 0.89, 0.78, 1.52);
    b.oval(boot, gold, 0, 0.11, 0, 0.81, 0.69, 1.45);
    b.beam(m, inkBlue, [s * 1.61, 1.39, -1.68], [s * 2.61, 0.17, 0.29], 0.89);
    b.oval(m, inkBlue, s * 2.43, 0.1, 0.64, 0.91, 0.89, 0.86);
    b.oval(m, warm, s * 2.43, 0.18, 0.88, 0.76, 0.71, 0.78);
  }
  b.shape(h, mask, inkBlue, 0, 0, 0, 3.36, 2.91, 2.49, true);
  b.shape(h, mask, night, 0.19, 0.08, 0.2, 3.17, 2.72, 2.37, true);
  b.shape(h, mask, inkBlue, 0.03, -0.17, 0.47, 3.06, 2.43, 2.22, true);
  for (const s of sides) {
    const brow = roll(at(h, s * 1.36, -0.13, 2.14), s * 0.265);
    b.oval(brow, inkBlue, 0, 0, 0, 1.59, 1.51, 0.78);
    b.oval(brow, tint, 0, 0, 0.11, 1.45, 1.37, 0.77);
    b.oval(brow, inkBlue, 0, 0, 0.31, 1.28, 1.19, 0.67);
    b.dot(brow, ice, 0, -0.1, 1, 0.94, 0.79);
    b.dot(brow, inkBlue, -s * 0.16, -0.19, 1.06, 0.57, 0.71);
    b.dot(brow, foam, -s * 0.15 - 0.16, 0.05, 1.1, 0.23);
    b.bar(brow, inkBlue, 0, 0.84, 0.87, 2.44, 0.34, 0.42);
    b.beam(h, inkBlue, [s * 0.88, 1.98, 0], [s * 1.31, 3.91, -0.16], 0.39);
    b.beam(h, inkBlue, [s * 1.31, 3.91, -0.16], [s * 2.87, 4.93, 0.19], 0.36);
    b.oval(h, inkBlue, s * 2.87, 4.93, 0.19, 0.61, 0.58, 0.63);
    b.oval(h, cherry, s * 2.93, 5.04, 0.39, 0.43, 0.41, 0.52);
  }
  b.drum(h, inkBlue, 0, 1.51, 0, 3.21, 1.2, true);
  b.drum(h, foam, 0, 1.55, 0, 3.25, 0.91, true);
  b.dot(h, cherry, 0, 1.56, 3.31, 0.47);
  b.oval(m, tint, 0, 1.07, -0.45, 2.47, 0.87, 2.31);
  for (const s of sides) {
    const scarf = roll(at(m, -2, 1.22, -1), 0.26 * s - 0.12);
    b.bar(scarf, inkBlue, -1.26, 0, 0, 4.73, 0.96, 0.59);
    b.bar(scarf, tint, -1.23, 0, 0.19, 4.53, 0.78, 0.57);
    b.bar(scarf, foam, -3.18, 0, 0.47, 0.34, 0.75, 0.27);
  }
}

export function runner() {
  const b = new Works();
  b.disc(origin, inkBlue, 0, 0, -1.17, 0.97, 3.59);
  b.disc(origin, gold, 0, 0, -0.52, 0.72, 3.59);
  carver(b, at(origin, 0, 0.33, 1.21), cherry);
  b.bar(origin, inkBlue, 0, 0, 2.32, 7.71, 0.89, 0.94);
  b.bar(origin, gold, 0, 0, 2.76, 7.56, 0.54, 0.29);
  return b.finish();
}

export function crank() {
  const b = new Works();
  // Three heavy enamel lobes on an offset hand crank.
  const ring = (c: number, r: number, w: number, z: number) => {
    b.append(new T.RingGeometry(r, w, 32), pose(0, 0, z), new T.Color(c), true);
  };
  ring(inkBlue, 5.39, 6.81, 0);
  ring(warm, 5.61, 6.61, 0.12);
  ring(cherry, 5.83, 6.47, 0.24);
  for (let i = 0; i < 3; i++) {
    const q = roll(origin, (tau * i) / 3);
    b.bar(q, inkBlue, 0, 3.21, 0, 1.97, 6.61, 1.34);
    b.bar(q, coral, 0, 3.21, 0.59, 1.51, 6.56, 0.64);
    b.bar(q, warm, 0, 3.21, 0.92, 0.31, 6.56, 0.21);
    b.disc(q, inkBlue, 0, 5.92, 1, 1.09, 0.91);
    b.dot(q, gold, 0, 5.92, 1.51, 0.75);
  }
  b.disc(origin, inkBlue, 0, 0, 0.19, 1.71, 3.26);
  b.disc(origin, gold, 0, 0, 0.68, 1.44, 2.81);
  b.dot(origin, inkBlue, 0, 0, 2.18, 1.05);
  b.dot(origin, foam, 0, 0, 2.19, 0.71);
  return b.finish();
}

export function spoon() {
  const b = new Works(),
    m = at(origin, 0, -10.7, 0);
  const bowl = new T.LatheGeometry(
    [
      [0.02, -0.62],
      [0.48, -0.57],
      [0.83, -0.37],
      [1, 0],
      [0.97, 0.13],
      [0.87, 0.03],
      [0.71, -0.18],
      [0.02, -0.43],
    ].map(([x, y]) => new T.Vector2(x, y)),
    18,
  );
  b.shape(m, bowl, inkBlue, 0, -0.24, 0, 7.37, 4.08, 4.12);
  b.shape(m, bowl, caramel, 0, -0.08, 0, 7.29, 4.17, 3.98);
  b.shape(m, bowl, gold, 0, 0.22, 0, 7.22, 4.06, 3.95);
  b.oval(m, caramel, 0, -1.1, 0, 6.8, 1.61, 4.08);
  b.oval(m, gold, 0, -0.88, 0.22, 6.99, 1.34, 4.21);
  b.oval(m, warm, 0, -0.51, 0.44, 7.01, 0.57, 4.15);
  b.oval(m, warm, 0, -0.03, 0.11, 7.13, 0.46, 3.97);
  for (const i of sides) {
    b.beam(origin, inkBlue, [i * 0.64, 0, 0], [i * 4.89, -10.72, 0], 0.47);
    b.beam(origin, warm, [i * 0.64, 0, 0.23], [i * 4.89, -10.72, 0.23], 0.21);
    b.disc(origin, inkBlue, i * 0.74, 0, 0, 0.84, 1.55);
    b.disc(origin, gold, i * 0.74, 0, 0.64, 0.58, 0.62);
    carver(b, at(m, i * 2.64, 0.23, 0.43).scale(vec(0.71, 0.71, 0.71)), i > 0 ? blue : cherry);
  }
  const stem = roll(at(m, 6.43, 0.05, 0), 0.23);
  b.bar(stem, inkBlue, 4.81, 0, 0, 10.93, 1.36, 1.78);
  b.bar(stem, gold, 4.91, 0.16, 0.19, 10.83, 1.04, 1.84);
  b.bar(stem, warm, 4.91, 0.41, 1.07, 10.78, 0.27, 0.19);
  b.oval(stem, inkBlue, 10.24, 0, 0, 2.01, 1.29, 1.64);
  b.oval(stem, gold, 10.29, 0.03, 0.24, 1.83, 1.11, 1.63);
  b.dot(stem, coral, 10.39, 0.04, 1.91, 0.76);
  return b.finish();
}
