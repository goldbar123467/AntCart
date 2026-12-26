import * as T from "three";
import { Rig } from "./loomDragon";
import { type Frame, at, roll, pitch, sides, tau, vec } from "./iceCarvers";
export const ink = 0x0c1545,
  cobalt = 0x1c39be,
  iris = 0x304ede,
  blue = 0x008ef3,
  steel = 0x6895d4,
  chrome = 0xbdedff,
  cream = 0xfff2cd,
  white = 0xfffef7,
  brass = 0xffb61a,
  honey = 0xea6918,
  red = 0xf72c3a,
  rust = 0xa91b4f,
  orange = 0xff5c05,
  mint = 0x50f7c5,
  teal = 0x08b9b9,
  navy = 0x27276f;
const origin = new T.Matrix4();
const colours = [red, blue, orange, mint];
const mask = [0x3f, 6, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 7, 0x7f, 0x6f];
const seven = [
  [0, 1.96, 2.53, 0.54],
  [1.27, 0.97, 0.54, 1.83],
  [1.27, -0.97, 0.54, 1.83],
  [0, -1.96, 2.53, 0.54],
  [-1.27, -0.97, 0.54, 1.83],
  [-1.27, 0.97, 0.54, 1.83],
  [0, 0, 2.52, 0.54],
];

/** Ten numbered faces around one axle. During a step, adjacent faces
 * physically pass through the opening in the cabinet bezel. */
export function counter() {
  const b = new Rig();
  for (let k = 0; k < 10; k++) {
    const m = pitch(origin, (k * tau) / 10);
    b.bar(m, ink, 0, 0, 8.49, 5.07, 5.73, 0.61);
    b.bar(m, cream, 0, 0, 8.88, 4.78, 5.42, 0.24);
    b.bar(m, white, -0.12, 1.18, 9, 4.39, 2.88, 0.12);
    for (let j = 0; j < seven.length; j++) {
      if (!(mask[k] & (1 << j))) continue;
      const [x, y, w, h] = seven[j];
      b.bar(m, k === 7 ? red : ink, x, y, 9.11, w, h, 0.14);
    }
    b.bar(m, steel, 2.15, 0, 9.16, 0.14, 5.29, 0.14);
  }
  return b.finish();
}

export function backglass(b: Rig, m: Frame, style: number) {
  const c = colours[style];
  b.bar(m, ink, 0, 0, 0, 33, 18.61, 17.86);
  b.bar(m, c, 0, 0, 0.47, 32.07, 17.72, 18.12);
  b.bar(m, navy, 0, 0.12, 8.36, 30.21, 16.04, 2.63);
  for (const k of sides) {
    const x = k * 15.56;
    b.bar(m, brass, x, 0, 9, 1.82, 17.81, 1.74);
    b.bar(m, cream, x - 0.32, 0, 9.94, 0.41, 17.71, 0.17);
    b.bar(m, ink, 0, k * 3.75, 10.09, 30.17, 1.64, 1.86);
    b.bar(m, brass, 0, k * 3.85, 10.46, 30.14, 0.91, 1.66);
    b.bar(m, cream, 0, k * 3.84, 11.41, 30.17, 0.37, 0.34);
    b.bar(m, ink, 0, k * 7.73, 9.47, 30.21, 0.67, 0.87);
    b.bar(m, c, 0, k * 7.59, 10.07, 30.21, 0.48, 0.87);
    b.disc(m, ink, k * 13.24, 0, 10.21, 1.64, 1.31);
    b.dot(m, orange, k * 13.24, 0, 11.02, 1.27);
    b.dot(m, white, k * 13.24 - 0.21, 0.47, 11.13, 0.54, 0.24);
    for (let j = -5; j <= 5; j++) b.dot(m, (j + style) % 3 ? cream : c, 2.34 * j, k * 5.88, 9.78, 0.58);
    b.bar(m, ink, k * 9.93, -9.37, -2.11, 2.11, 4.31, 15.17);
    b.bar(m, chrome, k * 9.93, -9.37, -1.54, 1.46, 3.82, 15.17);
  }
  for (let j = -2.5; j <= 2.5; j++) {
    b.bar(m, ink, j * 4.31, 0, 10.31, 0.61, 6.71, 0.86);
    b.bar(m, steel, j * 4.31, 0, 10.81, 0.22, 6.42, 0.33);
  }
  b.bar(m, ink, 0, 0, -9.01, 29.21, 16.21, 0.64);
  b.bar(m, blue, 0, 0, -9.33, 28.12, 15, 0.34);
  for (let j = -4; j <= 4; j++) b.bar(m, ink, j * 2.74, 0, -9.64, 1.28, 8, 0.41);
  return [-2, -1, 0, 1, 2].map((x) => at(m, x * 4.31, 0, 1.45).scale(vec(0.79, 1, 1)));
}

function paddleProfile() {
  const g = new T.Shape();
  g.moveTo(0.41, 4.9);
  g.lineTo(23.1, 2.51);
  g.bezierCurveTo(26.18, 2.31, 26.18, -2.31, 23.1, -2.51);
  g.lineTo(0.41, -4.9);
  g.bezierCurveTo(-6.91, -5.21, -6.91, 5.21, 0.41, 4.9);
  return new T.ExtrudeGeometry(g, { depth: 1, curveSegments: 9, bevelEnabled: false });
}
const flipper = paddleProfile();
export function flipperArm() {
  const b = new Rig();
  b.shape(origin, flipper, ink, 0, 0, -2.83, 1.03, 1.09, 5.61, true);
  b.shape(origin, flipper, rust, 0, 0, -2.31, 1.051, 1.12, 4.51, true);
  b.shape(origin, flipper, red, 0, 0, -1.87, 1.063, 1.131, 2.57, true);
  b.shape(origin, flipper, orange, 0, 0, 2.78, 0.998, 0.94, 0.41, true);
  b.shape(origin, flipper, brass, 0, 0, 3.21, 0.983, 0.78, 0.19, true);
  b.shape(origin, flipper, orange, 0, 0, 3.46, 0.95, 0.69, 0.21, true);
  b.disc(origin, ink, 0, 0, 3.55, 3.22, 1.41);
  b.disc(origin, steel, 0, 0, 3.94, 2.78, 1.07);
  b.dot(origin, chrome, 0, 0.18, 4.61, 2.51);
  b.dot(origin, ink, 0, 0, 4.72, 1.83);
  b.dot(origin, brass, 0, 0, 4.82, 1.28);
  b.bar(roll(origin, 0.71), ink, 0, 0, 4.93, 1.85, 0.37, 0.14);
  b.cut(
    origin,
    cream,
    3.84,
    [3.71, 2.41, 13.61, 1.83, 10.51, 0.97, 20.64, 1.51, 9.51, -2.32, 11.34, -0.58, 4.13, 0.16],
  );
  b.cut(origin, red, 3.92, [6, 0.91, 11.35, 1.42, 8.73, 0.24, 12.81, 0.56, 9.73, -0.52]);
  for (let i = 0; i < 7; i++) {
    const x = 5.41 + i * 2.42,
      y = Math.sin(i * 2.4) * (1.92 - i * 0.17);
    const scrape = roll(at(origin, x, y, 4), -0.47);
    b.bar(scrape, i % 2 ? white : rust, 0, 0, 0, 0.13, 0.87, 0.08);
    b.bar(scrape, cream, 0.27, 0.14, 0, 0.12, 0.46, 0.09);
  }
  b.pin(origin, 21.84, 0, 3.98, 0.82, cream);
  return b.finish();
}

export function referee(b: Rig, m: Frame) {
  // Enamel umpire. Six limbs, striped racing singlet and a mirrored sun visor.
  b.oval(m, ink, 0, 4.19, -2.1, 6.11, 6.24, 5.1);
  b.oval(m, cream, 0, 4.31, -1.43, 5.76, 6.13, 5.12);
  for (let k = -2; k <= 2; k++) {
    b.bar(m, ink, k * 1.91, 4.13, 3.06 - 0.36 * k * k, 0.72, 6.15, 0.92);
  }
  for (const s of sides) {
    b.oval(m, ink, s * 4.43, 0.67, -1, 2.91, 1.71, 4.39);
    b.oval(m, orange, s * 4.47, 0.82, -0.34, 2.63, 1.53, 4.22);
    b.bar(m, cream, s * 4.43, 0.17, 2.67, 4.97, 0.49, 2.16);
    b.beam(m, ink, [s * 3.41, 4.44, -3.64], [s * 8.29, 3.69, -2.86], 1.76);
    b.beam(m, ink, [s * 8.29, 3.69, -2.86], [s * 5.81, 1.89, 0.28], 1.53);
    b.oval(m, ink, s * 5.8, 2.15, 0.36, 1.83, 1.75, 2.06);
    b.oval(m, cream, s * 5.8, 2.32, 0.51, 1.62, 1.53, 1.94);
    const arm = at(m, s * 3.87, 6.64, 0, s * 0.28);
    b.beam(arm, ink, [0, 0, 0], [s * 6.21, 1, 1.44], 1.84);
    b.beam(arm, ink, [s * 6.21, 1, 1.44], [s * 9.54, 6.71, 2.41], 1.84);
    b.oval(arm, ink, s * 9.54, 6.31, 2.41, 2.49, 2.66, 2.64);
    b.oval(arm, white, s * 9.54, 6.61, 2.55, 2.31, 2.36, 2.51);
    b.oval(arm, cream, s * 8, 6.51, 3.78, 1.38, 1.68, 1.51);
    if (s > 0) {
      const pennant = roll(at(arm, 9.81, 6.54, 4.72), -0.29);
      b.bar(pennant, ink, 0, 4, 0, 0.74, 14, 0.81);
      b.bar(pennant, brass, 0, 4, 0.33, 0.46, 14, 0.61);
      b.cut(pennant, ink, 0.11, [0.2, 10, 11, 11, 8.56, 7.37, 11, 4, 0.2, 3.6]);
      b.cut(pennant, orange, 0.37, [0.31, 9.48, 10, 10.39, 7.94, 7.41, 10, 4.46, 0.31, 4.1]);
      b.cut(pennant, cream, 0.52, [1.21, 7.94, 6.61, 9.18, 4.38, 7.6, 7, 7.66, 2.36, 5.04, 3.33, 6.6]);
    }
  }
  const head = roll(at(m, 0, 13.49, 0.11), -0.12);
  b.oval(head, ink, 0, 0, 0, 8.02, 7.02, 7.1);
  b.oval(head, navy, 0.17, 0.28, 0.28, 7.72, 6.75, 7.01, true);
  b.oval(head, ink, 0, -0.35, 0.84, 7.47, 6.06, 6.94);
  for (const k of sides) {
    b.beam(head, ink, [k * 2.97, 4.51, 0], [k * 3.72, 9.55, 0], 0.99);
    b.beam(head, ink, [k * 3.72, 9.55, 0], [k * 7.47, 11.44, 0.61], 0.97);
    b.oval(head, ink, k * 7.47, 11.44, 0.61, 1.27, 1.26, 1.29);
    b.oval(head, orange, k * 7.47, 11.58, 0.91, 1.09, 1.09, 1.18);
    const eye = roll(at(head, k * 3.5, -0.31, 6.48), k * 0.24);
    b.oval(eye, ink, 0, 0, 0, 4.33, 3.13, 2);
    b.oval(eye, white, 0, 0, 0.43, 3.91, 2.89, 1.96);
    b.oval(eye, cobalt, 0, 0, 0.84, 3.53, 2.51, 1.84, true);
    b.cut(eye, mint, 2.82, [-3, 1.66, 3.37, 1.6, 2.58, -0.41, -2.62, -1.42]);
    b.cut(eye, blue, 2.97, [-2.67, -0.43, 3, 0.25, 1, -1.84, -2.48, -1.21]);
    b.cut(eye, white, 3.06, [-2.06, -1.36, -0.19, 1.63, 0.82, 1.62, -0.98, -1.43]);
    b.cut(eye, white, 3.11, [0.17, -1.38, 1.51, 1.51, 1.98, 1.32, 0.76, -1.33]);
    b.bar(eye, ink, 0, 2.15, 3.27, 7.81, 0.65, 0.72);
  }
  b.drum(head, ink, 0, 3.69, 0, 7.44, 2.78, true);
  b.drum(head, red, 0, 3.71, 0, 7.61, 2.16, true);
  b.oval(head, orange, 0, 4.67, 0, 6.97, 2.94, 6.93, true);
  b.oval(head, ink, 0, 2.88, 5.84, 8.98, 0.75, 6.31, true);
  b.oval(head, orange, 0, 3.18, 6.04, 8.82, 0.66, 6.22, true);
  b.bar(head, cream, 0, 4.11, 7.11, 11.76, 0.52, 0.69);
  b.pin(head, 0, 4.44, 7.71, 1.74, mint);
  const whistle = roll(at(head, 0, -3.93, 7.81), -0.28);
  b.bar(whistle, ink, 2.33, 0, 0, 5, 2, 3.34);
  b.bar(whistle, brass, 2.33, 0, 0.39, 4.71, 1.72, 3.21);
  b.disc(whistle, ink, 4.89, 0, 0.16, 2.52, 3.83);
  b.disc(whistle, brass, 4.89, 0, 0.64, 2.29, 3.72);
  b.dot(whistle, honey, 4.89, 0, 2.61, 1.68);
  b.dot(whistle, cream, 4.67, 0.91, 2.72, 0.94, 0.41);
}

export function plunger(b: Rig, m: Frame) {
  // Visible compression spring wound around a chrome post.
  b.drum(m, ink, 0, 13, 0, 3.41, 31);
  b.drum(m, steel, 0, 13, 0, 3.47, 30.41, true);
  b.bar(m, chrome, -0.94, 13, 3.42, 1.17, 30, 0.33);
  b.bar(m, white, 0.36, 13, 3.42, 0.61, 30, 0.31);
  const coil = (u: number) => vec(5.87 * Math.cos(u), 1 + u * 0.61, 5.87 * Math.sin(u)).applyMatrix4(m);
  for (let i = 0; i < 108; i++) {
    const a = coil((i * tau) / 18),
      z = coil(((i + 1) * tau) / 18);
    b.cable(a, z, 1.31, ink, true);
    a.y += 0.41;
    z.y += 0.41;
    b.cable(a, z, 0.74, brass, true);
  }
  for (const y of [1, 25]) {
    b.drum(m, ink, 0, y, 0, 7.74, 2.94);
    b.drum(m, orange, 0, y, 0, 7.91, 1.88, true);
    b.drum(m, cream, 0, y + 0.44, 0, 7.97, 0.46, true);
  }
  b.drum(m, ink, 0, 29, 0, 10.33, 5.17);
  b.drum(m, red, 0, 29.18, 0, 10.41, 4.39, true);
  b.drum(m, brass, 0, 30.32, 0, 10.47, 0.72, true);
  b.drum(m, cream, 0, 31.68, 0, 10.12, 0.41, true);
  for (const s of sides) {
    b.bar(m, ink, s * 2.51, 34.22, 6, 0.58, 5.33, 0.58);
    b.beam(m, ink, [s * 2.51, 36.78, 6], [s * 2.51, 36.78, 14], 0.55);
    b.bar(m, ink, s * 2.51, 34.22, 14, 0.58, 5.32, 0.58);
    b.bar(m, chrome, s * 2.51, 34.24, 14.15, 0.41, 5.41, 0.41);
  }
  b.bar(m, ink, 0, 32, 13, 7, 1.51, 18);
  b.bar(m, mint, 0, 32.31, 13.14, 6.71, 1.01, 18);
  b.bar(m, white, 0, 32.86, 17.17, 6.41, 0.27, 8.82);
}
