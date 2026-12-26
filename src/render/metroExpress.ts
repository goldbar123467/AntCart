import * as T from "three";
import { pose } from "./alleyGeometry";
import {
  WatchParts,
  midnight as ink,
  shade,
  flame,
  berry,
  gold,
  honey,
  bronze,
  mint,
  cool,
  cream,
  at,
  roll,
  sides,
  turn,
} from "./metroWatch";

type Frame = T.Matrix4;
const origin = pose(0, 0, 0),
  red = 0xe12629,
  marine = 0x046087,
  ivory = 0xfffff1;

class Enamel extends WatchParts {
  panel(m: Frame, c: number, z: number, xy: number[], s = 1) {
    const path = new T.Shape();
    path.moveTo(xy[0] * s, xy[1]);
    for (let i = 2; i < xy.length; i += 2) path.lineTo(xy[i] * s, xy[i + 1]);
    path.closePath();
    this.append(new T.ShapeGeometry(path), at(m, 0, 0, z), new T.Color(c), true);
  }
  // Use a single outward facing quad for a window, stripe or inlay.
  strip(m: Frame, c: number, x: number, y: number, z: number, w: number, h: number) {
    this.panel(m, c, z, [
      x - w / 2,
      y - h / 2,
      x + w / 2,
      y - h / 2,
      x + w / 2,
      y + h / 2,
      x - w / 2,
      y + h / 2,
    ]);
  }
}

// The flying pocket watch is the emblem on both sides of each coach.
function wings(b: Enamel, m: Frame) {
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const y = 0.41 - i * 0.32,
        w = 2.66 - i * 0.52;
      b.panel(
        m,
        i === 0 ? cream : gold,
        0.01,
        [0.44, y - 0.1, w - 0.25, y + 0.01, w, y + 0.33, 0.44, y + 0.15],
        s,
      );
    }
  }
  b.dot(m, ink, 0, 0, 0.02, 0.88);
  b.dot(m, gold, 0, 0, 0.03, 0.78);
  b.dot(m, ink, 0, 0, 0.04, 0.63);
  b.panel(m, mint, 0.05, [-0.51, 0.46, 0.49, -0.11, 0.07, -0.1, 0.25, -0.5, -0.47, 0.07, -0.11, 0.07]);
}

function saloon(b: Enamel, m: Frame) {
  b.strip(m, marine, 0, 3.19, 2.19, 23.53, 3.46);
  b.strip(m, red, 0, 2.05, 2.21, 23.53, 1.26);
  b.strip(m, cream, 0, 2.6, 2.219, 23.52, 0.14);
  b.strip(m, honey, 0, 5.13, 2.22, 23.55, 0.17);
  for (const s of sides) {
    b.panel(m, berry, 2.247, [9.05, 5.34, 11.89, 4.29, 11.89, 5.34], s);
    b.panel(m, cream, 2.256, [9.33, 5.33, 11.84, 4.63, 11.84, 4.82], s);
    b.strip(m, bronze, s * 11.62, 3.43, 2.256, 0.17, 1.69);
  }
  b.strip(m, ink, 0, 3.81, 2.23, 23.62, 1.89);
  for (let i = -5; i <= 5; i++) {
    const x = i * 2;
    if (Math.abs(i) === 3) {
      b.strip(m, gold, x, 3.22, 2.25, 1.93, 3.39);
      for (const s of sides) {
        b.strip(m, ink, x + s * 0.455, 3.77, 2.26, 0.81, 1.77);
        b.strip(m, mint, x + s * 0.455, 3.77, 2.27, 0.67, 1.5);
      }
      b.strip(m, bronze, x, 3.23, 2.28, 0.06, 3.32);
      continue;
    }
    const coolDay = (i + 4) % 3 === 0;
    const glass = at(m, x, 3.81, 2.24);
    b.panel(
      glass,
      coolDay ? mint : honey,
      0.01,
      [-0.9, -0.78, 0.91, -0.78, 0.91, 0.61, 0.69, 0.78, -0.9, 0.78],
    );
    b.panel(glass, coolDay ? cool : gold, 0.02, [-0.9, 0.78, -0.9, -0.66, 0.54, 0.78]);
    if ((i + 5) % 3 !== 0) {
      const chair = at(glass, i % 2 ? 0.15 : -0.22, -0.4, 0.03);
      b.dot(chair, shade, 0, 0, 0.01, 0.48, 0.37);
      b.dot(chair, ink, 0.08, 0.06, 0.02, 0.4, 0.31);
      b.dot(chair, honey, 0.29, 0.03, 0.03, 0.083, 0.123);
      if (i === -1 || i === 2) {
        b.strip(chair, flame, 0.079, 0.315, 0.036, 0.75, 0.137);
        b.strip(chair, ink, 0.165, 0.238, 0.043, 0.86, 0.065);
      }
      for (const s of sides) {
        const q = roll(chair, -s * 0.59);
        b.strip(q, ink, 0, 0.42, 0.01, 0.06, 0.45);
        b.dot(q, ink, 0, 0.64, 0.02, 0.09);
      }
    }
    b.strip(glass, ink, 0, 0.48, 0.09, 1.85, 0.08);
  }
  for (const s of sides) {
    b.panel(m, ink, 2.246, [0.7, 1.34, 4.67, 1.34, 5.11, 1.8, 2.34, 1.8], s);
    b.panel(m, cream, 2.25, [7.21, 1.93, 10.72, 1.93, 11.71, 2.31, 7.21, 2.16], s);
    for (const x of [7.5, 9.67]) {
      const hub = at(m, s * x, 0.73, 2.1);
      b.dot(hub, shade, 0, 0, 0.087, 0.688);
      b.dot(hub, ink, 0, 0, 0.096, 0.55);
      b.dot(hub, bronze, 0, 0, 0.11, 0.376);
      b.dot(hub, gold, 0, 0, 0.12, 0.19);
    }
    b.strip(m, bronze, s * 8.57, 0.65, 2.25, 2.56, 0.115);
  }
  wings(b, at(m, 0, 2.23, 2.252));
}

// Match the old Blender Express bogie and buffer dimensions. Both the
// crossing trains and the tunnel share this single indexed buffer.
export function expressCoach() {
  const b = new Enamel();
  b.box(ink, 0, 1.04, 0, 23.4, 1.16, 4.24, true);
  b.box(ink, 0, 3.33, 0, 23.99, 4.21, 4.34, true);
  const top = new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 6.004, 0);
  wings(b, top.scale(new T.Vector3(1.33, 1.76, 1)));
  for (const s of sides) {
    // Inset running boards and a wide pinstripe visible from the glide.
    b.box(red, 0, 5.954, s * 1.66, 21.45, 0.084, 0.23, true);
    b.box(honey, 0, 5.962, s * 1.484, 21.45, 0.089, 0.068, true);
    b.box(gold, s * 9.83, 5.982, 0, 0.2, 0.029, 2.76, true);
    b.box(ink, s * 8.58, 0.83, 0, 4.36, 0.82, 4.33, true);
    b.box(marine, 0, 1.07, s * 2.09, 10.46, 0.41, 0.21, true);
    for (let x = 0; x < 7; x++) b.box(ink, 1.31 * (x - 3), 1.07, s * 2.197, 0.36, 0.36, 0.046, true);
  }
  b.box(red, 0, 5.44, 0, 23.72, 0.34, 4.21, true);
  b.box(ink, 0, 5.77, 0, 23.22, 0.32, 3.8, true);
  b.box(marine, 0, 5.93, 0, 22.6, 0.09, 3.61, true);
  for (const s of sides) {
    saloon(b, pose(0, 0, 0, s === 1 ? 0 : Math.PI));
    b.box(ink, s * 6, 6.05, 0, 5, 0.38, 2.39, true);
    b.box(cool, s * 6, 6.13, 1.2, 4.45, 0.12, 0.045, true);
    for (let i = -4; i <= 4; i++) b.box(shade, 6 * s + i * 0.47, 6.24, 0, 0.23, 0.016, 1.93, true);
    for (const x of [7.5, 9.67]) b.box(ink, s * x, 0.59, 0, 1.09, 1.18, 4, true);
    const end = pose(s * 12, 0, 0, (s * Math.PI) / 2);
    b.bar(end, ink, 0, 1.16, 0, 4.26, 0.67, 0.29);
    b.strip(end, marine, 0, 3.73, 0.02, 4.1, 2.91);
    b.strip(end, ink, 0, 3.77, 0.03, 2.88, 2.5);
    b.strip(end, mint, 0, 4.58, 0.04, 2.68, 0.35);
    for (const j of sides) b.dot(end, flame, j * 1.57, 1.94, 0.05, 0.23);
  }
  return b.finish();
}

function face() {
  const b = new Enamel(),
    m = origin;
  b.bar(m, ink, 0, 3.42, -0.18, 4.31, 4.31, 0.22);
  b.bar(m, red, 0, 3.19, -0.03, 4.04, 3.83, 0.17);
  b.dial(m, ink, 0, 4.01, 0, 2.15, 0.18);
  b.dot(m, bronze, 0, 4.01, 0.101, 2.04);
  b.dot(m, gold, 0, 4.06, 0.109, 1.99);
  b.dot(m, ink, 0, 4.03, 0.116, 1.82);
  b.dot(m, marine, 0, 4.05, 0.127, 1.7);
  b.dot(m, mint, 0, 4.14, 0.134, 1.57);
  for (let i = 0; i < 24; i++) {
    const tick = roll(at(m, 0, 4.04, 0), (i * turn) / 24);
    b.strip(
      tick,
      i % 3 === 0 ? ink : bronze,
      0,
      1.92,
      0.137,
      i % 3 === 0 ? 0.101 : 0.055,
      i % 3 === 0 ? 0.2 : 0.111,
    );
  }
  for (const s of sides) {
    b.panel(m, ink, 0.179, [0, 0.53, 2.18, 1.09, 2.18, 3.22, 0, 2.53], s);
    b.panel(m, red, 0.19, [0, 0.77, 2.09, 1.22, 2.09, 3.1, 0, 2.41], s);
    b.panel(m, gold, 0.2, [0, 1.02, 2.09, 1.55, 2.09, 1.98, 0, 1.37], s);
    b.panel(m, cream, 0.211, [0, 1.37, 2.09, 1.98, 2.09, 2.11, 0, 1.51], s);
    b.dot(m, ink, s * 1.49, 2.35, 0.213, 0.596);
    b.dot(m, gold, s * 1.49, 2.35, 0.222, 0.509);
    b.dot(m, ink, s * 1.49, 2.35, 0.23, 0.438);
    b.dot(m, ivory, s * 1.49, 2.35, 0.238, 0.366);
    b.panel(
      m,
      ink,
      0.22,
      [0.14, 1.84, 0.34, 1.44, 1.11, 1.84, 0.68, 1.73, 0.93, 2.42, 0.91, 2.75, 0.76, 2.18],
      s,
    );
    b.panel(m, cream, 0.23, [0.2, 1.83, 0.37, 1.55, 0.82, 1.88, 0.84, 2.38, 0.68, 2.08], s);
    for (let j = 0; j < 4; j++) b.strip(m, shade, (0.31 + j * 0.39) * s, 0.91 + j * 0.075, 0.226, 0.22, 0.39);
  }
  b.dot(m, ink, 0, 1.39, 0.237, 0.45);
  b.dot(m, gold, 0, 1.39, 0.248, 0.36);
  b.dot(m, red, 0, 1.39, 0.255, 0.26);
  b.strip(m, cream, 0, 1.39, 0.26, 0.36, 0.1);
  return b.finish();
}

function brakeman() {
  const b = new Enamel(),
    m = origin;
  for (const s of sides) {
    b.panel(m, ink, 0.003, [s * 0.59, 0.22, s * 1.19, 1.04, s * 1.39, 0.99, s * 0.84, 0.14]);
    b.dot(m, ink, s * 1.28, 1.02, 0.01, 0.181);
    b.dot(m, honey, s * 1.31, 1.08, 0.013, 0.07);
  }
  b.dot(m, ink, 0, -0.2, 0.012, 1.28, 1.08);
  b.dot(m, shade, 0, -0.13, 0.014, 1.17, 0.94);
  for (const s of sides) {
    b.dot(m, ink, 0.52 * s, -0.25, 0.017, 0.511, 0.622);
    b.dot(m, cream, 0.52 * s, -0.25, 0.019, 0.433, 0.551);
    b.dot(m, ink, 0.472 * s, -0.34, 0.021, 0.266, 0.396);
    b.dot(m, ivory, 0.472 * s - 0.055, -0.171, 0.024, 0.127);
    b.panel(m, ink, 0.026, [0.03, 0.03, 1.02, 0.36, 1.04, 0.51, 0.02, 0.52], s);
    b.dot(m, berry, 0.93 * s, -0.74, 0.027, 0.19, 0.069);
  }
  const cap = roll(at(m, -0.031, 0.43, 0.023), 0.109);
  b.panel(
    cap,
    ink,
    0.004,
    [-1.19, -0.06, -1.26, 0.36, -0.4, 0.78, 0.62, 0.73, 1.21, 0.49, 1.11, -0.096, 0, -0.23],
  );
  b.panel(
    cap,
    flame,
    0.006,
    [-1.07, 0.084, -1.106, 0.29, -0.34, 0.69, 0.62, 0.619, 1.04, 0.433, 1.01, 0.125],
  );
  b.strip(cap, gold, 0, 0.073, 0.007, 2.338, 0.12);
  b.dot(cap, ink, 0, 0.276, 0.008, 0.342);
  b.dot(cap, gold, 0, 0.276, 0.009, 0.26);
  b.panel(cap, cream, 0.011, [0, 0.486, 0.154, 0.28, 0, 0.081, -0.154, 0.28]);
  // The cap, head and braking yoke roll together. Leave the brass rim fixed.
  b.panel(m, ink, 0.026, [-1.19, -0.94, 0, -1.18, 1.19, -0.94, 1.14, -1.21, 0, -1.47, -1.15, -1.21]);
  b.panel(m, flame, 0.027, [-1.19, -0.97, 0, -1.22, 1.18, -0.97, 1.12, -1.08, 0, -1.32, -1.13, -1.08]);
  for (const s of sides) {
    b.dot(m, ink, s * 0.882, -1.126, 0.028, 0.344);
    b.dot(m, gold, s * 0.882, -1.126, 0.029, 0.26);
    b.dot(m, cream, s * 0.91, -1.052, 0.03, 0.154, 0.096);
  }
  return b.finish();
}

/** A visible cab stays on the first remaining coach as the service sinks
 * into its portal. Apply longitudinal clipping to the driver as well. */
export function lastBell(scene: T.Scene, material: T.Material, halo: T.Texture) {
  const cab = new T.Group();
  cab.name = "Last Bell";
  cab.matrixAutoUpdate = false;
  const nose = pose(-12.01, 0, 0, -Math.PI / 2);
  const pilot = new T.Mesh(brakeman(), material);
  pilot.name = "Brakeman";
  const mask = new T.Mesh(face(), material);
  cab.add(mask, pilot);
  const lamps = new T.SpriteMaterial({
    map: halo,
    color: 0xffe3a4,
    blending: T.AdditiveBlending,
    transparent: true,
    opacity: 0.69,
    depthWrite: false,
    toneMapped: false,
  });
  for (const s of sides) {
    const light = new T.Sprite(lamps);
    light.position.set(1.49 * s, 2.35, 0.266);
    light.scale.set(5.73, 5.73, 1);
    cab.add(light);
  }
  scene.add(cab);
  return (coach: T.Matrix4 | undefined, t: number) => {
    cab.visible = !!coach;
    if (!coach) return;
    cab.matrix.multiplyMatrices(coach, nose);
    cab.matrixWorldNeedsUpdate = true;
    pilot.position.set(0.067 * Math.cos(t * 5.3), 4.19 + 0.092 * Math.sin(t * 11), 0.139);
    pilot.rotation.z = 0.116 * Math.sin(t * 6.7);
    lamps.opacity = 0.59 + 0.17 * Math.sin(15 * t);
  };
}
