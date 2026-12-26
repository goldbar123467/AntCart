import * as T from "three";
import { Rig } from "./loomDragon";
import { at, roll, vec, sides, type Frame, tau } from "./iceCarvers";
import { movingFleet, installDistrict } from "./alleyBatches";
import {
  nori,
  sea,
  rice,
  porcelain,
  prawn,
  plum,
  amber,
  sky,
  roe,
  lime,
  wasabi,
  cobalt,
} from "./makiExpress";

function cleaner() {
  const b = new Rig(),
    q = new T.Matrix4();
  for (let j = 0; j < 5; j++) {
    const x = 0.6 - j * 1.44,
      y = 1.1 - 0.138 * (j - 1) ** 2;
    const m = roll(at(q, x, y, 0), j * 0.13);
    b.oval(m, j % 2 ? porcelain : prawn, 0, 0, 0, 1.41, 2.61 - j * 0.29, 1.8 - j * 0.13);
    b.oval(m, j % 2 ? rice : roe, -0.15, 0.59, 0.25, 1.29, 2.09 - j * 0.22, 1.55 - j * 0.13);
    b.beam(m, plum, [-0.21, -0.91, 0], [0.92, -2.81 + j * 0.28, 0], 0.38);
    b.beam(m, prawn, [0.92, -2.81 + j * 0.28, 0], [-0.01, -3.3 + j * 0.28, 0], 0.41);
  }
  b.oval(q, prawn, 2.71, 0.46, 0, 2.7, 3, 2.61);
  b.oval(q, roe, 2.79, 0.87, 0.17, 2.62, 2.45, 2.58);
  for (const s of sides) {
    const m = at(q, 0, 0, 0, s < 0 ? Math.PI : 0);
    b.cut(m, nori, 1.27, [-4.87, 0.22, -7.81, 1.33, -7.36, -1.81, -8.47, -3.5, -4.26, -2.79], s);
    b.cut(m, prawn, 1.38, [-4.84, 0.03, -7.53, 0.81, -7.17, -1.8, -7.94, -3.1, -4.41, -2.39], s);
    b.oval(m, nori, 3.68 * s, 0.75, 2.1, 1.67, 1.82, 0.86);
    b.oval(m, rice, 3.69 * s, 0.76, 2.26, 1.52, 1.59, 0.94);
    b.dot(m, nori, 4.01 * s, 0.71, 3.23, 0.95, 1.09);
    b.dot(m, porcelain, 3.71 * s, 1.17, 3.31, 0.38);
    b.beam(m, plum, [3.11 * s, 1.76, 0.27], [5.57 * s, 3.68, 0.72], 0.31);
    b.beam(m, prawn, [5.57 * s, 3.68, 0.72], [-1.53 * s, 4.81, 0.72], 0.23);
    b.cut(m, rice, 1.91, [5.3, -0.77, 3.31, -1.62, 4.3, -2.26], s);
  }
  return b.finish();
}

function roeSkein() {
  const b = new Rig(),
    q = new T.Matrix4();
  for (let i = 0; i < 9; i++) {
    const phi = (i * tau) / 8,
      m = at(q, Math.sin(phi) * 1.91, i * 1.23 - 4.79, Math.cos(phi) * 0.93);
    const r = 0.38 + 0.34 * (i % 3);
    b.oval(m, i % 2 ? prawn : amber, 0, 0, 0, r, r, r);
    b.dot(m, rice, -r * 0.16, r * 0.23, r, 0.33 * r);
  }
  return b.finish();
}

function rack() {
  const b = new Rig(),
    q = new T.Matrix4();
  b.disc(q, cobalt, 0, -0.12, -2.12, 7.2, 2.24);
  for (const [i, c] of [porcelain, cobalt, sky, cobalt, rice].entries())
    b.dot(q, c, 0, 0, -0.86 + i * 0.044, 7.13 - i * 0.39);
  for (let j = 0; j < 12; j++) {
    const m = roll(q, (j * tau) / 12);
    b.dot(m, cobalt, 0, 4.67, -0.55, 0.48, 0.85);
    b.dot(m, sky, 0, 4.69, -0.49, 0.24, 0.47);
  }
  for (const s of sides)
    for (let j = 0; j < 3; j++) {
      const m = roll(at(q, (6.45 + j * 1.23) * s, -6, 0), j * 0.065 * s);
      b.cut(
        m,
        j % 2 ? wasabi : sea,
        0.32,
        [
          0, -4, 1.13, 2, 0.2, 4, 1.38, 5.72, 0.79, 8.1, 2.36, 13, -0.62, 9.23, -1.71, 7.39, -0.3, 5, -1.37,
          3,
        ],
        s,
      );
      b.cut(
        m,
        j % 2 ? lime : sky,
        0.41,
        [0, -4, 0.5, 2, -0.18, 4, 0.6, 6, 0.53, 8, 1.44, 11, -0.43, 8, -0.72, 7, 0.08, 6.2, -0.67, 3],
        s,
      );
    }
  return b.finish();
}

export function washLine(
  scene: T.Scene,
  material: T.Material,
  frame: (d: number, x: number, y: number, yaw: number) => Frame,
  clear: (m: Frame, r: number) => boolean,
) {
  const plates: Frame[] = [],
    eggs: Frame[] = [],
    shrimps: Frame[] = [];
  for (const side of sides)
    for (let i = 0; i < 6; i++) {
      const d = 868 + i * 27 + (side < 0 ? 13 : 0);
      const q = frame(d, side * 29.5, 5.39, -side * 0.91);
      if (!clear(q, 10.58)) continue;
      plates.push(q);
      const face = frame(d, side * 23.8, 5.14, -side * 0.91);
      shrimps.push(face.scale(vec(0.72, 0.72, 0.72)));
      eggs.push(frame(d + 10, side * 20.71, 5.18, -side * 0.48));
    }
  if (!plates.length) return () => {};
  installDistrict(scene, material, [{ name: "Rinse • wakame", poses: plates, geometry: rack() }]);
  const shoal = movingFleet(scene, material, cleaner(), "Rinse • cleaner shrimps", shrimps.length);
  const eddies = movingFleet(scene, material, roeSkein(), "Rinse • ikura eddies", eggs.length);
  return (time: number) => {
    for (let i = 0; i < eggs.length; i++) {
      const phi = time * 1.9 + i * 1.73;
      eddies.poses[i]
        .makeRotationY(-phi)
        .setPosition(0, 1.22 * Math.cos(phi), 0)
        .premultiply(eggs[i]);
      shoal.poses[i]
        .makeRotationZ(0.24 * Math.sin(phi))
        .setPosition(1.22 * Math.sin(phi * 0.42), 1.37 * Math.cos(phi), 0)
        .premultiply(shrimps[i]);
    }
  };
}
