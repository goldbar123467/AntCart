import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
export const plum = 0x211039,
  shadow = 0x442367,
  hot = 0xff1263,
  blue = 0x0dc7de,
  red = 0xff5728,
  gold = 0xffd91a,
  cream = 0xfff4ce;
export const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const local = (m: T.Matrix4, x: number, y: number, z: number, yaw = 0) =>
  m.clone().multiply(pose(x, y, z, yaw));
export const tilt = (m: T.Matrix4, turn: number) => m.clone().multiply(new T.Matrix4().makeRotationZ(turn));
export const pt = (m: T.Matrix4, x: number, y: number, z: number) => v(x, y, z).applyMatrix4(m);
export const sides = [-1, 1],
  tau = 2 * Math.PI;
const block = new T.BoxGeometry();
export const drum = new T.CylinderGeometry(1, 1, 1, 24),
  axle = drum.clone().rotateX(Math.PI * 0.5);
const ball = new T.SphereGeometry(1, 12, 8);
export function printingInk() {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  mat.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <color_vertex>",
      `
    #include <color_vertex>
    vec3 face=normal;
    #ifdef USE_INSTANCING
     face=mat3(instanceMatrix)*face;
    #endif
    if(dot(face,face)>.04 && dot(normalize(face),vec3(-.51,.74,-.42))<.12){
       vColor=vColor*vec3(.54,.42,.65)+vec3(.026,.005,.076);
    }`,
    );
  };
  return mat;
}
export class Parts extends Batch {
  add(
    m: T.Matrix4,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = block,
    lit = false,
  ) {
    this.append(
      g,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m),
      new T.Color(c),
      lit,
    );
  }
  flat(m: T.Matrix4, c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.add(m, c, x, y, z, w, h, d, block, true);
  }
  rod(m: T.Matrix4, a: number[], b: number[], width: number, c: number) {
    this.cable(
      new T.Vector3().fromArray(a).applyMatrix4(m),
      new T.Vector3().fromArray(b).applyMatrix4(m),
      width,
      c,
      true,
    );
  }
}

// Press crew wear folded-paper headbands and paint-stained gauntlets.
// Raised inner lenses are deliberately flat cream and black ink.
export function foreman() {
  const b = new Parts(),
    m = new T.Matrix4();
  function dot(c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    b.add(m, c, x, y, z, w, h, d, ball, true);
  }
  dot(plum, 0, -4.5, -0.9, 3.83, 5, 3.76);
  dot(red, 0, -4.53, -0.3, 3.71, 4.73, 3.75);
  dot(plum, 0, 2.51, 0, 6.71, 5.75, 4.99);
  dot(0x37205e, 0.12, 3.36, 0.84, 6.42, 4.73, 4.27);
  dot(plum, 0, 1.82, 1.03, 6.22, 4.62, 4.47);
  for (const a of sides) {
    b.rod(m, [a * 2.25, 6.73, 0.56], [a * 3.42, 10.16, -0.2], 0.68, plum);
    b.rod(m, [a * 3.42, 10.16, -0.2], [a * 5.57, 11.43, 0.36], 0.63, plum);
    dot(plum, a * 5.57, 11.43, 0.36, 0.89, 0.9, 0.89);
    dot(hot, a * 5.66, 11.56, 0.91, 0.56, 0.51, 0.49);
    dot(plum, a * 2.69, 1.63, 4.51, 2.14, 2.61, 1.36);
    dot(cream, a * 2.69, 1.43, 4.94, 1.7, 2.11, 1.32);
    dot(plum, a * 2.31, 0.95, 5.92, 0.96, 1.32, 0.81);
    dot(cream, a * 2.29 - 0.32, 1.54, 6.57, 0.36, 0.36, 0.25);
    const brow = tilt(local(m, a * 2.2, 3.36, 5.8), 0.36 * a);
    b.flat(brow, plum, 0, 0, 0, 4.21, 0.69, 0.53);
    b.rod(m, [a * 2.32, -3.71, 0.18], [a * 6.34, -4.63, 2.81], 1.4, plum);
    b.rod(m, [a * 6.34, -4.63, 2.81], [a * 4.07, -3.17, 6.74], 1.24, plum);
    dot(plum, a * 4.08, -3.08, 6.86, 1.72, 1.52, 1.83);
    dot(gold, a * 4.08, -2.85, 7.09, 1.41, 1.35, 1.74);
    dot(hot, a * 4.32, -3, 8.73, 0.66, 0.61, 0.21);
  }
  b.add(m, gold, 0, 5.61, 0.1, 6.32, 1.87, 4.83, drum, true);
  b.add(m, red, 0, 5.41, 0.1, 6.48, 0.44, 4.98, drum, true);
  b.flat(m, gold, 0, 5.61, 5.02, 5.73, 1.97, 0.42);
  for (let j = -1; j <= 1; j++)
    b.flat(tilt(local(m, j * 1.41, 5.61, 5.31), -0.36), plum, 0, 0, 0, 0.62, 1.56, 0.16);
  const knot = local(m, 6.12, 5.6, 0.29);
  for (const s of sides) b.flat(tilt(knot, s * 0.49), s < 0 ? hot : gold, 2.21, 0, 0, 5, 1.41, 1.18);
  // Squeegee, blade, print bed and registration swatches.
  b.add(m, plum, 0, -3.54, 7.34, 14.22, 1.72, 1.1);
  b.flat(m, blue, 0, -3.31, 7.54, 14.26, 0.89, 1.29);
  b.flat(m, cream, 0, -4.4, 7.35, 13.84, 0.53, 0.24);
  b.add(m, plum, 0, -5.11, 6.25, 17.81, 1.04, 7.42);
  b.flat(m, cream, 0, -4.74, 6.07, 17.24, 0.43, 7.24);
  for (const [i, c] of [blue, hot, gold, plum].entries())
    b.flat(m, c, (i - 1.5) * 3.4, -4.61, 8.92, 3.1, 0.81, 1.16);
  return b.finish();
}

export function flywheel() {
  const b = new Parts(),
    m = new T.Matrix4();
  const ring = (r: number, z: number, h: number, c: number) => b.add(m, c, 0, 0, z, r, r, h, axle, true);
  ring(1, 0, 0.25, plum);
  ring(0.919, 0.147, 0.09, gold);
  ring(0.77, 0.199, 0.064, plum);
  for (let j = 0; j < 16; j++) {
    const n = tilt(m, (j * tau) / 16);
    b.flat(n, plum, 0, 0.981, 0, 0.21, 0.23, 0.28);
    b.flat(n, gold, 0, 0.981, 0.148, 0.13, 0.131, 0.054);
    if (j % 2 === 0) b.flat(n, j % 4 === 2 ? cream : gold, 0, 0.5, 0.22, 0.13, 0.65, 0.056);
  }
  ring(0.38, 0.25, 0.09, cream);
  ring(0.29, 0.324, 0.13, plum);
  b.flat(m, red, 0, 0, 0.429, 0.36, 0.37, 0.09);
  return b.finish();
}

export function carriage() {
  const b = new Parts(),
    m = new T.Matrix4();
  b.add(m, plum, 0, 0, 0, 11.64, 6.72, 4.2);
  b.flat(m, red, 0, 0.32, 0.34, 10.91, 5.46, 4.19);
  b.flat(m, cream, 0, 0.88, 2.47, 9.61, 3.58, 0.17);
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 3.21;
    b.add(m, plum, x, 0.91, 2.69, 1.23, 1.24, 0.31, axle, true);
    b.flat(m, [blue, hot, gold][j], x, 1.33, 2.93, 1.91, 0.6, 0.12);
    for (const a of sides) {
      b.rod(m, [x + a * 0.42, 1.69, 2.72], [x + a * 0.89, 2.43, 2.72], 0.16, plum);
      b.add(m, cream, x + a * 0.39, 0.81, 3, 0.24, 0.36, 0.17, axle, true);
    }
  }
  for (const [j, c] of [blue, hot, gold].entries()) {
    const x = (j - 1) * 3.71;
    b.flat(m, c, x, -2.35, 2.05, 3.27, 1.2, 1.05);
    b.add(m, plum, x, -3.79, 0, 1.41, 1.34, 1.41, drum);
    b.add(m, c, x, -4.28, 0, 1.13, 0.9, 1.13, drum, true);
  }
  return b.finish();
}
