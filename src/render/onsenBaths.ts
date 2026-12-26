import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import { bakeStatic } from "./alleyBatches";
export const ink = 0x1b1639,
  wood = 0x681b38,
  vermilion = 0xdf3229,
  saffron = 0xff902a,
  yellow = 0xffcc4c,
  paper = 0xffefb3,
  clay = 0x9f2225,
  indigo = 0x3d3269;
const unit = new T.BoxGeometry();
const pole = new T.CylinderGeometry(1, 1, 1, 10);
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const sides = [-1, 1];
type B = T.BufferGeometry;
export class Kit extends Batch {
  part(
    m: T.Matrix4,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    lit = false,
    g: B = unit,
  ) {
    this.append(
      g,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m),
      new T.Color(c),
      lit,
    );
  }
  beam(m: T.Matrix4, a: number[], b: number[], w: number, c: number, lit = false) {
    this.cable(
      new T.Vector3().fromArray(a).applyMatrix4(m),
      new T.Vector3().fromArray(b).applyMatrix4(m),
      w,
      c,
      lit,
    );
  }
}

function roof(b: Kit, y: number, w: number, d: number, far: boolean, tip: boolean) {
  const h = tip ? 5.76 : 3.84;
  // Tile courses run down the slope. The cornice turns up towards the corners.
  const rise = (u: number, t: number) => y + h * (1 - t) ** 2 + u ** 4 * t * 1.95;
  const span = (t: number) => w * (0.72 + t * 0.28);
  for (const s of sides) {
    const positions: number[] = [],
      indices: number[] = [];
    const cols = far ? 4 : 18,
      rows = far ? 2 : 4;
    for (let z = 0; z <= rows; z++)
      for (let x = 0; x <= cols; x++) {
        const t = z / rows,
          u = (2 * x) / cols - 1,
          n = z * (cols + 1) + x;
        positions.push(span(t) * u, rise(u, t), s * t * d);
        if (x && z) indices.push(n - 1, n, n - 1 - cols, n - 1 - cols, n - 2 - cols, n - 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    b.append(g, new T.Matrix4(), new T.Color(s > 0 ? indigo : ink), true);
    for (let j = 0; j < cols; j++) {
      const u = (2 * j) / cols - 1,
        q = (2 * (j + 1)) / cols - 1;
      if (!far && j % 2 === 0) {
        for (let k = 0; k < 2; k++) {
          const t = k * 0.5,
            t2 = t + 0.5;
          b.cable(
            v(u * span(t), rise(u, t) + 0.33, s * t * d),
            v(u * span(t2), rise(u, t2) + 0.33, s * t2 * d),
            0.23,
            0x716394,
          );
        }
      }
      const a = rise(u, 1),
        b2 = rise(q, 1);
      b.cable(v(w * u, a, s * d), v(w * q, b2, s * d), 1, ink);
      b.cable(v(w * u, a + 0.12, s * (d + 0.53)), v(w * q, b2 + 0.12, s * (d + 0.53)), 0.26, yellow, true);
    }
    b.cable(v(w * 0.72 * s, y + h, 0), v(w * s, rise(1, 1), d), 1, ink);
    b.cable(v(w * 0.72 * s, y + h, 0), v(w * s, rise(1, 1), -d), 1, ink);
    b.cable(v(w * 0.71 * s, y + h, 0), v((w * 0.72 + 1.8) * s, y + h + 1.16, 0), 0.88, yellow);
  }
  b.box(ink, 0, y + h * 0.13, 0, 1.73 * w, h * 0.27, 1.56 * d);
  b.box(ink, 0, y + h * 0.41, 0, w * 1.51, h * 0.54, d * 0.81);
  b.box(ink, 0, y + h, 0, w * 1.51, 1.07, 0.95);
  b.box(yellow, 0, y + h + 0.51, 0, w * 1.52, 0.38, 0.66, true);
}

export function bathhouse(tiers: number, far = false) {
  const b = new Kit(),
    base = new T.Matrix4();
  b.box(ink, 0, 2.5, 0, 23.4, 6.2, 18);
  b.box(0x524269, 0, 4.5, 0, 22.7, 3, 18.44);
  b.box(wood, 0, 6.3, 0, 22.92, 2, 18.5);
  for (let k = 0; k < tiers; k++) {
    const top = k === tiers - 1;
    const y = 7.5 + 9.3 * k,
      w = 11 - k * 1.22,
      d = 7.66 - k * 0.72;
    b.box(clay, 0, y + 3.3, 0, 2 * w, 8, 2 * d);
    b.box(ink, 0, y + 3.1, 0, 2 * w + 0.34, 5.96, 2 * d + 0.34);
    b.box(top ? paper : saffron, 0, y + 3.21, 0, 2 * w + 0.47, 3.74, 2 * d + 0.47, true);
    b.box(top ? saffron : yellow, 0, y + 4.5, 0, 2 * w + 0.49, 1.38, 2 * d + 0.49, true);
    b.box(wood, 0, y + 3.34, 0, 2 * w + 0.54, 0.15, 2 * d + 0.54);
    for (const s of sides) {
      for (let i = 0; i <= (far ? 4 : 8); i++) {
        const x = (i / (far ? 2 : 4) - 1) * w;
        b.box(i % 2 ? clay : vermilion, x, y + 3.34, s * (d + 0.3), i % 2 ? 0.33 : 0.84, 6.5, 0.69);
      }
      for (let i = -2; i <= 2; i++) b.box(vermilion, s * (w + 0.3), y + 3.34, i * d * 0.5, 0.64, 6.5, 0.61);
      b.box(vermilion, 0, y + 0.21, s * (d + 0.96), 2 * w + 1.5, 1.25, 2.47);
      b.box(ink, 0, y - 0.36, s * (d + 1.07), 2 * w + 1.7, 0.38, 2.5);
      b.box(yellow, 0, y + 0.84, s * (d + 1.12), 2 * w + 1.7, 0.19, 2.61, true);
      if (!far) {
        b.box(vermilion, 0, y + 1.86, s * (d + 1.91), 2 * w + 1.6, 0.38, 0.41);
        for (let i = -6; i <= 6; i++) b.box(wood, (i * w) / 6, y + 1.35, s * (d + 1.91), 0.23, 1.11, 0.22);
      }
      b.box(ink, s * (w - 0.33), y + 6.5, 0, 1.43, 1.26, 2 * d + 4.26);
    }
    b.box(vermilion, 0, y + 6.42, 0, 2 * w + 2.64, 1.17, 2 * d + 3.42);
    b.box(yellow, 0, y + 6.45, 0, 2 * w + 2.66, 0.24, 2 * d + 3.5, true);
    roof(b, y + 7.5, w + 3.5, d + 3.5, far, top);
    if (!far)
      for (const x of [-1, 1])
        for (const s of sides) {
          const X = x * (w + 1.52),
            Z = s * (d + 2.5);
          b.box(ink, X, y + 5.36, Z, 0.46, 4.05, 0.36);
          b.part(base, ink, X, y + 4, Z, 0.72, 2.89, 0.72, false, pole);
          b.part(base, vermilion, X, y + 4, Z, 0.94, 2.27, 0.94, true, pole);
          b.part(base, paper, X, y + 4, Z, 0.966, 1.33, 0.966, true, pole);
          b.box(yellow, X, y + 2.13, Z, 0.39, 1.18, 0.28, true);
        }
  }
  return b.finish();
}

function silkSign() {
  const el = document.createElement("canvas");
  el.width = 256;
  el.height = 768;
  const c = el.getContext("2d")!;
  const rect = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  const gold = "#ffbc3d",
    navy = "#1c1743",
    red = "#d62924",
    cream = "#fff4be";
  rect(0, 0, 256, 768, navy);
  rect(10, 10, 236, 748, gold);
  rect(16, 16, 224, 736, red);
  rect(27, 27, 202, 714, navy);
  c.textAlign = "center";
  c.fillStyle = cream;
  c.font = '900 178px "Yu Mincho","Yu Gothic",serif';
  ["こ", "い", "湯"].forEach((ch, i) => c.fillText(ch, 128, 380 + i * 157, 180));
  c.fillStyle = red;
  c.beginPath();
  c.arc(128, 123, 84, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = cream;
  c.lineWidth = 11;
  c.beginPath();
  c.ellipse(128, 154, 58, 23, 0, -0.58, Math.PI + 0.58);
  c.stroke();
  for (let j = -1; j <= 1; j++) {
    const x = 128 + j * 29;
    c.beginPath();
    c.moveTo(x, 136);
    c.bezierCurveTo(x - 22, 106, x + 24, 98, x, 70);
    c.stroke();
  }
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export class Banners {
  private signs: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = [];
  private material = new T.MeshBasicMaterial({ map: silkSign() });
  private geom = new T.PlaneGeometry();
  attach(b: Kit, m: T.Matrix4, side: number) {
    const x = side * 10.91;
    b.part(m, ink, x, 19, 12.6, 6.49, 18.61, 1.18);
    b.part(m, yellow, x, 28.6, 12.4, 7.86, 0.46, 1.64, true);
    for (const y of [11.15, 26.22]) b.part(m, wood, x, y, 10.31, 0.89, 0.92, 5.44);
    const face = new T.Mesh(this.geom, this.material);
    face.applyMatrix4(
      m
        .clone()
        .multiply(pose(x, 19, 13.26))
        .scale(v(6.1, 18.3, 1)),
    );
    face.updateMatrixWorld();
    this.signs.push(face);
  }
  install(scene: T.Scene) {
    bakeStatic(scene, this.signs, "Steaming silk");
  }
}
