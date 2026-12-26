import * as T from "three";
import { Works, type Frame, at, roll, sides, vec, tau } from "./iceCarvers";

export const ink = 0x1c1038,
  lapis = 0x2542d9,
  iris = 0x6837af,
  violet = 0x412469,
  red = 0xf4312f,
  rose = 0xc60950,
  poppy = 0xff6017,
  gold = 0xffb511,
  white = 0xfffbdf,
  butter = 0xffed89,
  sea = 0x00d7c2,
  blue = 0x057fe7;
const origin = new T.Matrix4();

/** Screened colour panels cut to a graphic outline. Reuse the triangulation of
 * repeated patterns, with a small depth step per layer of print. */
const cuts = new Map<string, T.ShapeGeometry>();
export class Rig extends Works {
  cut(m: Frame, color: number, z: number, points: number[], mirror = 1) {
    const key = mirror + " " + points.join(",");
    let g = cuts.get(key);
    if (!g) {
      const shape = new T.Shape();
      for (let j = 0; j < points.length; j += 2)
        if (j === 0) shape.moveTo(points[j] * mirror, points[j + 1]);
        else shape.lineTo(points[j] * mirror, points[j + 1]);
      shape.closePath();
      g = new T.ShapeGeometry(shape);
      cuts.set(key, g);
    }
    this.append(g, at(m, 0, 0, z), new T.Color(color), true);
  }
  pin(m: Frame, x: number, y: number, z: number, r: number, c = gold) {
    this.disc(m, ink, x, y, z, r, 0.54);
    this.dot(m, c, x, y, z + 0.32, r * 0.81);
    this.dot(m, butter, x - 0.14 * r, y + 0.42 * r, z + 0.39, r * 0.4, r * 0.15);
  }
}
export function privateer(b: Rig, m: Frame, scarf: number) {
  // Six limbs, two elbows on the rigging, red headscarf and a crooked brass buckle.
  b.oval(m, ink, 0, 0.38, -2.1, 1.49, 1.44, 2.31);
  for (const side of sides) {
    b.oval(m, ink, 1.17 * side, -0.41, -1.42, 0.83, 0.68, 1.17);
    b.oval(m, gold, 1.23 * side, -0.34, -1.26, 0.7, 0.57, 1.14);
    b.beam(m, ink, [1.14 * side, 0.37, -2.35], [2.15 * side, 1, -1.36], 0.56);
    b.beam(m, ink, [2.15 * side, 1, -1.36], [2.35 * side, 0.16, 0], 0.49);
    b.beam(m, ink, [1.17 * side, 0.81, -0.71], [2.62 * side, 0.23, 0.7], 0.73);
    b.oval(m, ink, 2.62 * side, 0, 0.69, 0.89, 0.86, 0.85);
    b.oval(m, butter, 2.62 * side, 0.11, 0.87, 0.75, 0.71, 0.79);
  }
  b.oval(m, scarf, 0, 0.89, -0.86, 2.16, 0.82, 1.98);
  const h = roll(at(m, 0, 3.31, -1.06), 0.12);
  b.oval(h, ink, 0, 0, 0, 3.32, 2.71, 2.64);
  b.oval(h, violet, 0.09, 0.27, 0.11, 3.11, 2.54, 2.56);
  b.oval(h, ink, 0.06, -0.12, 0.37, 3.03, 2.33, 2.48);
  for (const k of sides) {
    const j = roll(at(h, 1.24 * k, -0.16, 2.48), 0.25 * k);
    b.dot(j, ink, 0, 0, 0.39, 1.36, 1.54);
    b.dot(j, white, 0, 0, 0.46, 1.23, 1.42);
    b.dot(j, ink, -0.31 * k, -0.19, 0.54, 0.77, 1.14);
    b.dot(j, white, -0.31 * k - 0.24, 0.26, 0.62, 0.28);
    b.bar(j, ink, 0.05, 0.93, 0.72, 2.61, 0.48, 0.43);
    b.beam(h, ink, [k * 0.98, 1.69, -0.6], [k * 1.34, 3.73, 0], 0.37);
    b.beam(h, ink, [k * 1.34, 3.73, 0], [k * 3.1, 4.45, 0.27], 0.37);
    b.oval(h, ink, k * 3.1, 4.45, 0.27, 0.63, 0.55, 0.61);
    b.oval(h, gold, k * 3.04, 4.54, 0.48, 0.47, 0.41, 0.52);
  }
  b.drum(h, ink, 0, 1.55, 0, 3.38, 1.38, true);
  b.drum(h, scarf, 0, 1.64, 0, 3.41, 0.99, true);
  b.oval(h, scarf, 0, 2.01, 0, 2.96, 1.13, 2.49);
  b.cut(h, white, 3.49, [-0.81, 1.64, 0, 2.34, 0.81, 1.64, 0, 0.98]);
  b.dot(h, ink, 0, 1.62, 3.54, 0.32);
  b.cut(h, ink, 0.11, [-2, 2, -4.3, 3.4, -7.65, 3.7, -6.47, 2.06, -7.57, 1.51, -4.81, 1.43, -2.31, 1.31]);
  b.cut(h, scarf, 0.23, [-2, 1.88, -4.3, 3.19, -7.2, 3.51, -6.21, 2, -6.8, 1.79, -3.96, 1.59]);
  b.cut(h, gold, 0.27, [-5.6, 3.34, -5.21, 1.63, -4.71, 1.67, -5.09, 3.28]);
  b.oval(h, scarf, -2.81, 1.54, 0.56, 1.37, 0.98, 0.91);
}

export function dragon() {
  const b = new Rig(),
    m = origin;
  // A cracked horn, one eye and a bootleg crescent mark make the prow legible
  // in silhouette even with the tail foreshortened behind it.
  for (const k of sides) {
    const horn = roll(at(m, k * 7.7, 6.01, -1.86), -0.31 * k);
    b.cut(
      horn,
      ink,
      0,
      [
        -2.7, -1, 2.61, -1, 2.11, 4.32, 5.4, 6.91, 2.16, 6.32, 1.71, 11.54, -1.31, 5.72, -4.12, 7.71, -2,
        3.82,
      ],
      k,
    );
    b.cut(
      horn,
      gold,
      0.13,
      [-2, 0, 2, 0, 1.42, 4.62, 3.81, 6.18, 1.49, 5.61, 1.26, 9.61, -1.21, 4.94, -2.76, 6.02, -1.16, 3.81],
      k,
    );
    if (k < 0) b.bar(horn, ink, 0, 4.17, 0.27, 4.22, 0.85, 0.51);
    else b.beam(horn, butter, [0, 2, 0.39], [1.11, 8.1, 0.39], 0.58);
    const fan = at(m, k * 6.71, 0, -1.06, 0.52 * k);
    b.cut(fan, ink, 0, [0, 5, 15, 13, 12, 6, 17, 7, 13, 0.5, 16, 0.5, 9, -7, 2, -11, 1, -5], k);
    b.cut(fan, red, 0.17, [1, 4, 14, 12, 11, 5, 15, 6, 12, -0.3, 14, -0.3, 8, -7, 2, -10], k);
    b.cut(fan, poppy, 0.32, [2, 3, 13, 11, 10.5, 5, 2, -0.5, 13.77, 4.51, 10.77, -0.11, 3, -4], k);
    b.cut(fan, gold, 0.4, [2, 2, 12, 10, 10, 5.81, 2, -1, 13.77, 4.31, 12.16, 2.38, 3, -3], k);
    b.cut(fan, butter, 0.46, [6, 6, 8.92, 8, 8, 4.46], k);
    const whisker = at(m, k * 5, -3, 5);
    b.cut(whisker, ink, 0, [0, 1, 5, -1, 9, -4, 16, -2, 17, 2, 18, -3, 9, -7, 4, -4, 0, -4], k);
    b.cut(
      whisker,
      sea,
      0.12,
      [0, 0, 5, -1.6, 9, -4.7, 16.52, -2.5, 17, 0.91, 17.4, -2.57, 9, -6.21, 4, -3, 0.1, -3],
      k,
    );
  }
  b.oval(m, ink, 0, 1.16, 0, 11.73, 9.73, 6.65);
  b.oval(m, red, 0, 1.76, 0.47, 11.16, 8.63, 6.52);
  b.cut(
    m,
    ink,
    5.77,
    [-11, 2, -9, 8, -3, 9, 0, 11, 4, 9, 10, 8, 11, 3, 9, -4, 7, -10, 2, -13, -4, -12, -9, -9, -11, -5],
  );
  b.cut(
    m,
    red,
    5.88,
    [
      -10, 3, -8.55, 7.65, -3, 8.37, 0, 10, 4, 8.81, 9.31, 7.35, 10.3, 3, 8.51, -3, 6.63, -9.39, 2, -12.41,
      -4, -11.27, -8.51, -8.69, -9.98, -4.5,
    ],
  );
  b.cut(m, ink, 6.89, [-9, -2, -1, -3, 9, -2, 6, -9, 3, -11, -2, -11, -6, -9]);
  b.cut(m, rose, 7.04, [-4, -9, -2, -7, 2, -6, 5, -8, 3, -10, -2, -10]);
  for (const k of sides) {
    if (k < 0) b.cut(m, white, 7.19, [2.95, -3.64, 7.96, -2.69, 6.65, -6.58, 2.1, -9.15, 3.31, -6.01], k);
    else {
      b.cut(
        m,
        gold,
        7.19,
        [2.8, -3.39, 7.84, -2.59, 6.2, -6.73, 5.42, -5.97, 4.38, -7.27, 3.92, -5.93, 2.42, -6.16],
        k,
      );
      b.cut(m, white, 7.28, [3.11, -3.95, 5.77, -4.13, 4.78, -5.19, 3.15, -5.19], k);
    }
    b.cut(m, white, 7.21, [2, -10, 3.61, -7.23, 4.84, -9.18], k);
    b.cut(m, gold, 6.71, [6, 3.62, 14, 9.36, 11, 3.74, 10, -2, 7, -4], k);
  }
  b.oval(m, ink, -4.34, 2.04, 6.89, 5.22, 4.44, 1.77);
  b.dot(m, white, -4.31, 2.08, 8.72, 4.42, 3.86);
  b.dot(m, gold, -3.42, 1.84, 8.79, 3.08, 3.28);
  b.dot(m, ink, -3, 1.73, 8.89, 1.41, 2.89);
  b.dot(m, white, -3.98, 3, 8.97, 0.84);
  b.dot(m, white, -2.26, 0.68, 8.98, 0.42);
  b.cut(m, ink, 9.1, [-1, 1, -11, 4, -14, 9, -11, 8, -12, 12, -3, 7, 1, 2]);
  b.cut(m, gold, 9.2, [-1, 2, -10, 4.62, -12.71, 8, -9.91, 7, -10.82, 10.37, -4, 6.64]);
  b.cut(m, butter, 9.3, [-2.69, 3.29, -10, 7, -10.12, 9.14, -4.76, 5.6]);
  const patch = roll(at(m, 4.66, 2.74, 7.14), 0.53);
  b.bar(patch, ink, 0.25, 0, 0, 15.02, 2.28, 0.83);
  b.bar(patch, rose, 0.25, 0, 0.5, 15.02, 0.85, 0.62);
  b.disc(patch, ink, 0, 0, 0.7, 4.64, 1.38);
  b.dot(patch, violet, 0, 0, 1.47, 4.12);
  b.dot(patch, ink, 0, 0, 1.57, 3.68);
  b.dot(patch, butter, 0, 0, 1.67, 2.69);
  b.dot(patch, ink, 1.13, 0.83, 1.76, 2.32);
  for (let j = 0; j < 16; j++) {
    const q = roll(patch, (j * tau) / 16);
    b.bar(q, gold, 0, 3.95, 1.63, 0.75, 0.18, 0.13);
  }
  b.oval(m, ink, 0, -1.61, 8.36, 6.89, 3.34, 3.38);
  b.oval(m, poppy, 0, -1.34, 8.97, 6.41, 2.98, 3.08);
  for (const k of sides) {
    const lip = roll(at(m, 2.96 * k, -1.46, 11.86), -0.45 * k);
    b.dot(lip, ink, 0, 0, 0.15, 1.27, 0.91);
    b.dot(lip, gold, -0.2, 0.81, 0.27, 0.96, 0.31);
  }
  b.cut(m, butter, 11.96, [-1, 0, 0.05, 1, 1, 0, 0, -0.9]);
  b.bar(m, ink, 0, 9.21, -0.3, 12.31, 1.61, 9.14);
  b.bar(m, gold, 0, 9.52, 0, 12.75, 0.49, 9.32);
  privateer(b, at(m, 0, 11.33, 4.13).scale(vec(1.32, 1.32, 1.32)), lapis);
  b.bar(m, ink, 0, 11.31, 5.31, 11.41, 0.88, 0.88);
  b.bar(m, gold, 0, 11.44, 5.61, 11.39, 0.47, 0.67);
  return b.finish();
}

// Like a chain of stitched kites rather than a rigid spine. Each hooked
// segment overlaps its neighbour so the wind cannot open a visual gap.
export function scale() {
  const b = new Rig();
  const m = origin;
  b.oval(m, ink, 0, 0, 0, 5.46, 5.21, 8.64);
  b.oval(m, lapis, 0, 0.31, 0, 5.55, 5.14, 8.08);
  for (const k of sides) {
    const fin = roll(at(m, 4.38 * k, 0.41, 0), 0.42 * k);
    b.beam(fin, ink, [0, 0, -5], [0, 0, 5], 0.66);
    const panel = at(fin, 0, 0, 0, -k * 0.73);
    b.cut(panel, ink, 0, [-1, 4, 4, 8, 10, 7, 7, 3, 9, 2, 1, -5, -2, -3], k);
    b.cut(panel, red, 0.23, [-1, 3, 4, 7.31, 9.22, 6.61, 6.22, 2.61, 7.71, 2, 1, -4, -2, -3], k);
    b.cut(panel, gold, 0.34, [0, 2, 6, 6, 8, 6, 4, 2, 5.54, 2, 2, -1], k);
    b.cut(panel, white, 0.48, [0.31, 1, 3.31, 4, 6.35, 5], k);
  }
  b.disc(m, ink, 0, 0, 1.61, 5.82, 3.1);
  b.disc(m, red, 0, 0, 2, 5.93, 1.53);
  b.disc(m, gold, 0, 0, 2.89, 5.94, 0.61);
  b.cut(m, ink, 0.41, [-2, 4, 1, 11, 3, 8, 4, 4]);
  b.cut(m, sea, 0.61, [-1, 4.7, 1, 10.1, 3.31, 4.5]);
  b.disc(m, gold, 0, 0, -1.81, 5.94, 0.46);
  b.disc(m, poppy, 0, 0, -2.51, 5.86, 1.11);
  b.oval(m, red, 0, 0, 0, 5.74, 5.39, 7.78, true);
  for (const k of sides) {
    const patch = at(m, 5.66 * k, 0.31, 0, k * 1.57);
    b.dot(patch, ink, 0, 0, 0.11, 3.88);
    b.dot(patch, sea, 0, 0, 0.23, 3.29);
    b.dot(patch, lapis, 0, 0, 0.34, 2.35);
    b.dot(patch, white, -0.82, 0.91, 0.44, 0.92);
  }
  return b.finish();
}
