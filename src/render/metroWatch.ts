import * as T from "three";
import { Batch, pose } from "./alleyGeometry";

type Frame = T.Matrix4;
type Point = [number, number, number];
export const midnight = 0x0b0923,
  shade = 0x302155,
  indigo = 0x533bbb,
  flame = 0xff4731,
  berry = 0xda1056,
  gold = 0xffae12,
  honey = 0xffdf71,
  bronze = 0xc05121,
  mint = 0x25ffdc,
  cool = 0x12a6e1,
  cream = 0xfff4bd;
export const sides = [-1, 1],
  turn = Math.PI * 2;
export const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const at = (m: Frame, x: number, y: number, z: number, yaw = 0) =>
  m.clone().multiply(pose(x, y, z, yaw));
export const roll = (m: Frame, a: number) => m.clone().multiply(new T.Matrix4().makeRotationZ(a));
const cube = new T.BoxGeometry();
const disk = new T.CylinderGeometry(1, 1, 1, 24).rotateX(Math.PI / 2);
const plate = new T.CircleGeometry(1, 20);
const shell = new T.SphereGeometry(1, 14, 8);
const center = new T.Matrix4();

export class WatchParts extends Batch {
  private part(
    m: Frame,
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    unlit = true,
  ) {
    this.append(
      g,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m),
      new T.Color(c),
      unlit,
    );
  }
  bar(m: Frame, c: number, x: number, y: number, z: number, w: number, h: number, d: number, unlit = true) {
    this.part(m, cube, c, x, y, z, w, h, d, unlit);
  }
  dome(m: Frame, c: number, x: number, y: number, z: number, w: number, h: number, d: number, unlit = true) {
    this.part(m, shell, c, x, y, z, w, h, d, unlit);
  }
  dial(m: Frame, c: number, x: number, y: number, z: number, r: number, d: number, unlit = true) {
    this.part(m, disk, c, x, y, z, r, r, d, unlit);
  }
  dot(m: Frame, c: number, x: number, y: number, z: number, r: number, h = r) {
    this.part(m, plate, c, x, y, z, r, h, 1);
  }
  rod(m: Frame, c: number, a: Point, b: Point, w: number) {
    this.cable(new T.Vector3(...a).applyMatrix4(m), new T.Vector3(...b).applyMatrix4(m), w, c, true);
  }
}

// Openwork brass wheels under the night trains. The teeth and spokes are
// actual holes in the silhouette, so other moving layers show between them.
export function gear() {
  const p = new WatchParts();
  const rim = (c: number, r: number, h: number, z: number) => {
    p.append(new T.RingGeometry(r, h, 36), pose(0, 0, z), new T.Color(c), true);
  };
  rim(midnight, 0.73, 1, 0);
  rim(bronze, 0.76, 0.99, 0.016);
  rim(gold, 0.79, 0.945, 0.03);
  rim(honey, 0.9, 0.936, 0.05);
  for (let j = 0; j < 18; j++) {
    const a = roll(center, (j * turn) / 18);
    p.bar(a, midnight, 0, 1, 0.004, 0.183, 0.23, 0.15);
    p.bar(a, gold, 0, 1, 0.08, 0.127, 0.175, 0.049);
    p.bar(a, honey, 0, 1.067, 0.1, 0.114, 0.035, 0.018);
    if (j % 3 === 0) {
      p.bar(a, midnight, 0, 0.51, 0, 0.18, 0.68, 0.093);
      p.bar(a, bronze, 0, 0.54, 0.056, 0.123, 0.62, 0.024);
      p.bar(a, gold, 0, 0.55, 0.071, 0.078, 0.6, 0.013);
    }
  }
  p.dial(center, midnight, 0, 0, 0.016, 0.326, 0.24);
  p.dot(center, gold, 0, 0, 0.145, 0.277);
  p.dot(center, bronze, 0, 0, 0.161, 0.227);
  p.dot(center, midnight, 0, 0, 0.179, 0.184);
  p.dot(center, mint, 0, 0, 0.19, 0.099);
  return p.finish();
}

// Ant in a peaked railway cap, with brass piping around the uniform and
// white cutout eyes. The antennae twist around a pair of signal lights.
function conductor(p: WatchParts, m: Frame) {
  const cap = at(m, 0, 3.73, 0.2);
  for (const s of sides) {
    const a: Point = [s * 3.45, 3.19, 0.48],
      b: Point = [s * 5.4, 6.44, -0.3],
      c: Point = [s * 7.93, 7.58, 0.81];
    p.rod(m, midnight, a, b, 0.69);
    p.rod(m, midnight, b, c, 0.63);
    p.rod(m, gold, [s * 3.44, 3.26, 0.95], [s * 5.39, 6.42, 0.23], 0.18);
    p.rod(m, honey, [s * 5.39, 6.42, 0.23], [s * 7.92, 7.57, 1.37], 0.19);
    p.dome(m, midnight, ...c, 1.11, 1.12, 1.13);
    p.dome(m, s < 0 ? mint : flame, c[0], c[1], c[2] + 0.28, 0.89, 0.88, 1);
    p.dot(m, cream, c[0] - 0.16, c[1] + 0.36, c[2] + 1.25, 0.31);
  }
  p.dome(m, midnight, 0, 0, 0, 6.18, 5.02, 4.13);
  p.dome(m, indigo, 0.01, 0.13, 0.52, 6.03, 4.69, 3.82);
  p.dome(m, shade, 0.18, 0.36, 0.87, 5.89, 4.38, 3.84);
  p.dome(m, midnight, 0, 0.04, 1.11, 5.64, 4.05, 3.74);
  for (const s of sides) {
    const eye = roll(at(m, s * 2.45, -0.43, 4.54), s * 0.28);
    p.dome(eye, midnight, 0, 0, -0.64, 1.99, 2.41, 1.36);
    p.dome(eye, cream, 0, 0, 0, 1.59, 1.95, 0.91);
    p.dome(eye, midnight, -s * 0.37, -0.43, 0.58, 0.95, 1.38, 0.76);
    p.dot(eye, mint, -s * 0.37, -1.13, 1.27, 0.49, 0.28);
    p.dot(eye, 0xffffff, -s * 0.37 - 0.26, 0.22, 1.29, 0.34);
    p.bar(eye, midnight, -0.13 * s, 1.76, 0.64, 4.53, 0.74, 0.85);
    p.bar(eye, gold, -0.13 * s, 2.13, 0.85, 4.41, 0.17, 0.91);
  }
  p.dome(m, midnight, 0, -2.82, 4.05, 1.33, 0.75, 0.88);
  p.dot(m, cream, 0, -2.53, 5, 0.96, 0.25);
  p.dome(cap, midnight, 0, 1.42, 0, 6.52, 2.41, 4.44);
  p.dome(cap, indigo, 0, 1.72, 0.22, 6.32, 2.03, 4.38);
  p.dome(cap, midnight, 0, 1.22, 0.42, 6.39, 2.04, 4.56);
  p.bar(cap, midnight, 0, 0, 2.21, 10.22, 2.27, 4);
  p.bar(cap, flame, 0, -0.02, 2.44, 10.08, 1.36, 4.44);
  p.bar(cap, honey, 0, 0.56, 2.59, 10.12, 0.3, 4.55);
  p.dome(cap, midnight, 0, -1.05, 3.51, 5.66, 0.79, 3.29);
  p.dome(cap, gold, 0, -1.29, 3.61, 5.57, 0.69, 3.41);
  p.dome(cap, midnight, 0, -1.43, 3.57, 5.54, 0.53, 3.36);
  for (const s of sides)
    for (let k = 0; k < 3; k++) {
      p.bar(cap, honey, s * (1.71 - k * 0.14), 0.85 - 0.29 * k, 5.23, 2.56 - k * 0.47, 0.16, 0.23);
    }
  p.dial(cap, midnight, 0, 0.42, 5.25, 1.29, 0.61);
  p.dot(cap, gold, 0, 0.42, 5.68, 1.09);
  p.dot(cap, midnight, 0, 0.42, 5.75, 0.74);
  p.dot(cap, mint, 0, 0.42, 5.81, 0.52);
}

export function stationmaster(p: WatchParts, m: Frame) {
  const head = at(m, 0, 9.12, 0);
  conductor(p, head);
  // Navy lapels and epaulettes at the watch crown.
  for (const s of sides) {
    const side = at(m, 8.78 * s, 4.87, 0);
    p.rod(side, midnight, [0, 0, 0], [4.68 * s, -3.34, 0], 3.32);
    p.rod(side, indigo, [0, 0, 1.1], [4.68 * s, -3.34, 1.1], 2.17);
    p.dome(side, midnight, 0, 0, 0, 3.63, 2.32, 3.21);
    p.dome(side, flame, 0, 0.29, 0.32, 3.34, 1.86, 3);
    p.dome(side, gold, 0, 0.81, 0.57, 3.07, 1.55, 3);
    for (let i = -2; i <= 2; i++) p.bar(side, honey, i, 0, 3.42, 0.43, 1.79, 0.36);
    const elbow = at(m, 13.54 * s, 1.55, 0.43);
    p.dial(elbow, midnight, 0, 0, 0, 1.99, 3.36);
    p.dot(elbow, bronze, 0, 0, 1.71, 1.69);
    p.dot(elbow, honey, 0, 0, 1.74, 1.27);
    p.dot(elbow, midnight, 0, 0, 1.79, 0.89);
    p.dot(elbow, s === 1 ? flame : mint, 0, 0, 1.84, 0.53);
    p.rod(elbow, midnight, [0, 0, 0], [s * 0.82, 5.31, 0], 2.22);
    p.rod(elbow, gold, [0, 0, 1.36], [s * 0.82, 5.31, 1.36], 0.84);
    p.dome(elbow, midnight, s * 0.92, 5.31, 1.02, 2, 2.22, 2);
    p.dome(elbow, cream, s * 0.93, 5.22, 1.62, 1.79, 1.97, 1.82);
    const baton = roll(at(elbow, s * 0.92, 5.41, 0.47), s * 0.52);
    p.bar(baton, midnight, 0, 2.47, 0, 1.67, 9.46, 1.77);
    p.bar(baton, s === 1 ? flame : mint, 0, 4.51, 0.65, 1.37, 4.95, 0.85);
    p.bar(baton, cream, 0, 4.51, 1.12, 0.24, 4.94, 0.18);
  }
  // Large engraved enamel watch face and a fixed short hand pointing to 3.
  p.dial(m, midnight, 0, 0, 0.17, 7.38, 4.86);
  p.dial(m, bronze, 0, 0, 0.72, 7.15, 4.69);
  p.dial(m, gold, 0, 0, 1.31, 6.94, 4.21);
  p.dot(m, honey, 0, 0, 3.49, 6.56);
  p.dot(m, midnight, 0, 0, 3.52, 6.37);
  p.dot(m, cream, 0, 0, 3.58, 5.83);
  p.dot(m, 0xffcb63, 0, 0, 3.64, 3.89);
  p.dot(m, cream, 0, 0, 3.72, 3.69);
  for (let j = 0; j < 48; j++) {
    const rim = roll(m, (j * turn) / 48);
    if (j % 4 === 0) {
      p.bar(rim, midnight, 0, 4.82, 3.85, 0.68, 1.49, 0.24);
      p.bar(rim, j % 12 === 0 ? flame : gold, 0, 4.87, 4, 0.34, 0.94, 0.12);
    } else p.bar(rim, bronze, 0, 5.28, 3.77, 0.19, 0.54, 0.21);
  }
  p.bar(m, midnight, 1.68, 0, 4.08, 3.92, 0.69, 0.31);
  p.bar(m, flame, 1.68, 0, 4.27, 3.68, 0.26, 0.17);
  p.dial(m, midnight, 0, 0, 4.51, 0.94, 1.21);
  p.dot(m, flame, 0, 0, 5.19, 0.61);
  p.dot(m, cream, 0, 0, 5.22, 0.28);
}

export function watchHand() {
  const p = new WatchParts();
  p.bar(center, midnight, 0, 1.39, 4.52, 0.58, 7.21, 0.37);
  p.bar(center, berry, 0, 1.37, 4.73, 0.27, 7.07, 0.18);
  p.dial(center, midnight, 0, -2, 4.51, 0.65, 0.34);
  p.dot(center, flame, 0, -2, 4.87, 0.4);
  return p.finish();
}
// A train dispatcher leans out of a rewound watch case. This cheaper
// silhouette is instanced along the route, including the flooded station.
export function dispatcher() {
  const b = new WatchParts(),
    m = center;
  b.dial(m, midnight, 0, 0, 0, 3.23, 0.52);
  b.dial(m, gold, 0, 0, 0.24, 3.13, 0.49);
  b.dot(m, bronze, 0, 0, 0.56, 2.97);
  b.dot(m, honey, 0, 0, 0.59, 2.82);
  b.dot(m, midnight, 0, 0, 0.63, 2.57);
  b.dot(m, cool, 0, 0, 0.67, 2.35);
  b.dot(m, mint, 0, 0.21, 0.69, 2.09);
  for (let j = 0; j < 12; j++) {
    const a = roll(m, (j * turn) / 12);
    b.bar(a, midnight, 0, 2.87, 0.69, 0.22, 0.32, 0.13);
  }
  b.dome(m, midnight, 0, -0.48, 0.74, 1.79, 1.59, 0.87);
  b.dot(m, shade, 0, -0.48, 1.59, 1.67, 1.43);
  b.dot(m, midnight, 0, -0.68, 1.62, 1.58, 1.23);
  for (const s of sides) {
    b.rod(m, midnight, [s * 0.89, 0.48, 1.34], [s * 1.29, 1.58, 1.52], 0.16);
    b.rod(m, midnight, [s * 1.29, 1.58, 1.52], [s * 1.87, 1.94, 1.66], 0.16);
    b.dot(m, midnight, s * 1.85, 1.99, 1.83, 0.36);
    b.dot(m, flame, s * 1.85, 2.01, 1.85, 0.21);
    b.dot(m, cream, s * 0.77, -0.69, 1.71, 0.54, 0.67);
    b.dot(m, midnight, s * 0.65, -0.78, 1.73, 0.29, 0.46);
    b.dot(m, 0xffffff, s * 0.65 - 0.1, -0.6, 1.75, 0.13);
    b.dial(m, midnight, s * 1.11, -1.58, 1.53, 0.48, 0.44);
    b.dot(m, gold, s * 1.11, -1.63, 1.79, 0.37);
  }
  b.bar(m, midnight, 0, -1.97, 1.45, 3.35, 0.6, 0.49);
  b.bar(m, flame, 0, -1.96, 1.73, 3.21, 0.33, 0.12);
  b.dome(m, midnight, 0, 0.86, 1.03, 1.65, 0.74, 0.92);
  b.bar(m, flame, 0, 0.65, 1.93, 2.89, 0.44, 0.15);
  b.bar(m, midnight, 0, 0.25, 1.88, 3.36, 0.48, 0.42);
  b.bar(m, honey, 0, 0.39, 2.1, 3.24, 0.1, 0.11);
  b.dot(m, gold, 0, 0.77, 2.18, 0.43);
  b.dot(m, midnight, 0, 0.77, 2.21, 0.25);
  b.dot(m, cream, 0, 0.77, 2.24, 0.15);
  return b.finish();
}
