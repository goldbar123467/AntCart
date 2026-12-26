import * as T from "three";
import { Rig } from "./loomDragon";
import { at, roll, sides, type Frame, vec, tau } from "./iceCarvers";

export const nori = 0x121430,
  soy = 0x30254b,
  sea = 0x08776a,
  cobalt = 0x1a42b5,
  sky = 0x00c8de,
  rice = 0xfffacd,
  porcelain = 0xfffff2,
  amber = 0xffbd21,
  prawn = 0xff391d,
  roe = 0xfb6819,
  blush = 0xff9981,
  plum = 0xae0a32,
  lime = 0xcaf03d,
  wasabi = 0x5bb21a;
const zero = new T.Matrix4();

export function guard(b: Rig, m: Frame, cap: number) {
  b.oval(m, nori, 0, -1.06, 0, 1.87, 1.72, 1.13, false);
  b.oval(m, cap, 0.16, -1.18, 0.11, 1.79, 1.62, 1.19);
  b.oval(m, nori, 0.05, 1.08, 0.07, 2.31, 2.01, 1.93);
  for (const s of sides) {
    b.beam(m, nori, [s * 1.3, -0.87, 0], [s * 2.8, s * 0.45 - 1.24, 0.33], 0.56);
    b.beam(m, nori, [s * 2.8, s * 0.45 - 1.24, 0.33], [s * 3.3, s * 1.7 - 0.25, 1.37], 0.48);
    b.oval(m, rice, s * 3.25, s * 1.7 - 0.2, 1.48, 0.66, 0.72, 0.71);
    const eye = roll(at(m, s * 0.93, 0.86, 1.68), s * 0.29);
    b.oval(eye, rice, 0, 0, 0, 0.91, 1.05, 0.39);
    b.dot(eye, nori, 0.2, -0.1, 0.41, 0.51, 0.72);
    b.dot(eye, porcelain, 0.03, 0.2, 0.46, 0.21);
    b.beam(m, nori, [s * 0.74, 2.29, 0.39], [s * 2.01, 4.21, -0.83], 0.34);
    b.oval(m, nori, s * 2.04, 4.2, -0.83, 0.38, 0.58, 0.44);
  }
  const hat = roll(at(m, 0, 2.4, 0.77), -0.1);
  b.oval(hat, cap, 0, 0.27, 0, 2.03, 0.86, 1.53);
  b.bar(hat, nori, 0.23, -0.21, 0.68, 4.31, 0.52, 1.86);
  b.bar(hat, amber, 0.36, -0.33, 1.66, 4.08, 0.14, 0.23);
  b.pin(hat, 0, 0.26, 1.61, 0.47);
  b.bar(m, nori, 0, -2, 1.49, 3.69, 0.71, 0.35);
  b.bar(m, amber, 0.1, -1.92, 1.8, 1.53, 0.49, 0.27);
}

function carriage(b: Rig, m: Frame) {
  b.bar(m, nori, 0, 1, 0, 19.4, 1.31, 5.86);
  b.bar(m, cobalt, 0, 1.53, 0, 18.12, 1.49, 6.3);
  for (const s of sides) {
    b.disc(m, nori, s * 6.4, 1, 0, 1.13, 6.86);
    b.pin(m, s * 6.4, 1, 3.43, 0.7);
  }
  b.oval(m, rice, 0, 3.42, 0, 9.45, 2.36, 3.83, false);
  b.bar(m, rice, 0, 3.2, 0, 15.33, 3.19, 6.93, true);
  for (let k = 0; k < 8; k++) {
    const u = roll(at(m, -6.84 + 1.94 * k, 2.97 + (k % 2) * 0.29, 3.59), 0.31 * (k % 2 ? 1 : -1));
    b.oval(u, k % 3 ? porcelain : 0xffdd99, 0, 0, 0, 0.69, 0.46, 0.42);
  }
  b.bar(m, amber, 0, 1.8, 3.29, 18.88, 0.25, 0.3);
}

// The striped head car is a split prawn stretching over its own rice chassis.
// Wrap the tail around the cab and pull the whiskers along the direction of travel.
export function engine() {
  const b = new Rig();
  carriage(b, zero);
  b.oval(zero, nori, 0.34, 5.48, 0, 10.27, 2.91, 4.06);
  b.oval(zero, prawn, 0.31, 5.63, 0.1, 10.05, 2.76, 4.17);
  for (const s of sides) {
    const m = at(zero, 0, 0, 0, s === 1 ? 0 : Math.PI);
    for (let i = 0; i < 5; i++) {
      const band = roll(at(m, s * (5.02 - i * 2.55), 5.83, 3.66), s * (0.31 - i * 0.056));
      b.oval(band, i % 2 ? porcelain : rice, 0, 0, 0, 1.7, 2.07, 1.08);
      b.oval(band, prawn, -s * 0.45, 0.27, 0.24, 1.53, 1.96, 1.12);
      b.cut(band, roe, 1.42, [-1.53, 0.24, -0.96, 1.42, 0.32, 1.45, -0.33, 0.87], s);
    }
    b.cut(
      m,
      nori,
      4.4,
      [-6, 4.66, -10, 4.19, -14.33, 5.15, -11.34, 6.35, -14.91, 11.55, -10.6, 11.23, -6.74, 7.92],
      s,
    );
    b.cut(
      m,
      prawn,
      4.46,
      [-6.06, 5.08, -9.7, 4.6, -13.22, 5.11, -10.51, 6.18, -13.94, 10.97, -10.91, 10.72, -7.13, 7.76],
      s,
    );
    b.cut(m, amber, 4.5, [-9.87, 6.6, -12.66, 10.27, -11.92, 10.07, -9.46, 7.41], s);
    b.cut(m, nori, 4.62, [4.63, 7.8, 7.09, 7.54, 10.95, 5.08, 10.79, 4.21, 6.42, 4.02, 3.98, 5.13], s);
    b.cut(m, sky, 4.69, [4.88, 7.33, 6.79, 7.06, 9.87, 5.16, 6.37, 4.78, 4.84, 5.75], s);
    b.cut(m, porcelain, 4.8, [5.1, 6.94, 5.87, 6.91, 7.8, 5.16, 6.67, 5.21], s);
    b.pin(m, s * 8.82, 3.98, 3.9, 0.76);
    b.beam(m, plum, [8.77 * s, 6.46, 1.3], [12.83 * s, 9.36, 1.76], 0.31);
    b.beam(m, prawn, [12.83 * s, 9.36, 1.76], [8.36 * s, 11.91, 1.76], 0.29);
  }
  b.bar(zero, nori, -1.31, 7.82, 0, 6.59, 1.31, 6.51);
  b.bar(zero, amber, -1.31, 7.97, 3.24, 5.84, 0.47, 0.42);
  guard(b, at(zero, -1.41, 10.29, 0.23), cobalt);
  return b.finish();
}

export function salmon(b: Rig, m: Frame) {
  const slab = at(m, 0, 5.53, 0);
  b.bar(slab, plum, 0, 0, 0, 18.07, 2.84, 8.36, false);
  b.bar(slab, prawn, 0, 0.29, 0, 18.2, 2.72, 8.43);
  for (const s of sides) {
    const face = at(slab, 0, 0, 4.26 * s, s < 0 ? Math.PI : 0);
    for (let i = 0; i < 7; i++) {
      const q = at(face, i * 2.41 - 7.47, 0, 0);
      b.cut(q, rice, 0.03, [-1.29, 1.68, -0.6, 1.68, 0.57, 0.23, 1.53, -1.02, 1.1, -1.02, -0.05, -0.17]);
      b.cut(q, blush, 0.04, [-0.32, 1.65, 0.58, 1.65, 1.77, -0.64, 0.81, 0.11]);
    }
  }
  const board = at(slab, 0, 1.68, 0);
  for (let i = 0; i < 7; i++) {
    const q = at(board, -7.52 + i * 2.31, 0, 0, -0.19);
    b.bar(q, rice, 0, 0, 0, 0.52, 0.07, 8.5);
  }
}

export function freightCar() {
  const b = new Rig();
  carriage(b, zero);
  salmon(b, zero);
  b.bar(zero, nori, -1.21, 4.71, 0, 3.12, 5.47, 9.08);
  for (let j = 0; j < 4; j++) b.bar(zero, sea, -2.37 + 0.66 * j, 4.3, 4.58, 0.21, 4, 0.13);
  for (let j = 0; j < 4; j++)
    b.oval(zero, j % 2 ? wasabi : lime, 1.5 + j, 7.29, 1.17, 1.66, 1.41 - j * 0.17, 1.63, false);
  return b.finish();
}

// Wide nori ring built as an open hollow, with no triangles across the race line.
export function rollGate(b: Rig, m: Frame) {
  const outer = new T.CylinderGeometry(28, 28, 16, 48, 1, true).rotateX(Math.PI / 2);
  const inner = new T.CylinderGeometry(19, 19, 16, 48, 1, true).rotateX(Math.PI / 2).scale(-1, 1, 1);
  b.append(outer, m, new T.Color(nori));
  b.append(inner, m, new T.Color(soy));
  for (const s of sides) {
    const face = at(m, 0, 0, s * 8, s === 1 ? 0 : Math.PI);
    for (const [r, w, z, c] of [
      [28, 19, 0, nori],
      [26.66, 19.8, 0.08, rice],
      [21.39, 19.21, 0.17, prawn],
    ]) {
      b.shape(face, new T.RingGeometry(w, r, 48), c, 0, 0, z, 1, 1, 1, true);
    }
    for (let j = 0; j < 38; j++) {
      const q = roll(face, (tau * j) / 38);
      b.bar(q, [prawn, amber, lime, cobalt][Math.floor(j / 4) % 4], 0, 20.65, 0.27, 3.24, 2.38, 0.18);
      b.bar(q, sea, 0, 27.58, 0.2, 1.41, 0.39, 0.26);
      const a = roll(at(q, 0.28, 23.45 + (j % 3) * 0.69, 0.25), (j * 0.81) % Math.PI);
      b.dot(a, j % 3 ? porcelain : 0xffd494, 0, 0, 0.16, 1.72, 0.74);
    }
  }
  for (let j = 0; j < 23; j++) {
    const q = roll(m, (j * tau) / 23);
    b.bar(q, j % 3 ? cobalt : prawn, 0, 18.97, 0, 1.12, 0.36, 15.75);
    b.bar(q, rice, 0, 18.74, 0, 0.48, 0.22, 12.35);
  }
}
