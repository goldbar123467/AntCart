import * as T from "three";
import { mulberry32 } from "../game/random";
import { vec, tau, type Frame } from "./iceCarvers";
import { lapis, blue, sea, white, violet, iris } from "./loomDragon";

type V = T.Vector3;
const point = (m: Frame, x: number, y: number, z: number) => vec(x, y, z).applyMatrix4(m);
const ochre = [0x543486, 0x7f3b8c, 0xb54872, 0xdc4944, 0xff7943, 0xffb24f, 0xffd67b];

/** Cleave strata around the same cliff perimeter so the silhouettes of
 * differing sediment layers follow one canyon wall all the way down. */
export class Strata {
  private pos: number[] = [];
  private rgb: number[] = [];
  private index: number[] = [];
  private colors = new Map<number, T.Color>();
  private rng = mulberry32(29015);
  quad(a: V, b: V, c: V, d: V, tint: number) {
    const col = this.colors.get(tint) ?? new T.Color(tint);
    this.colors.set(tint, col);
    const n = this.pos.length / 3;
    for (const v of [a, b, c, d]) {
      this.pos.push(v.x, v.y, v.z);
      this.rgb.push(col.r, col.g, col.b);
    }
    this.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  mesa(x: number, z: number, y: number, r: number, tall = false) {
    const n = tall ? 9 : 7;
    const tilt = this.rng() * 0.49 - 0.21;
    const height = y + 42;
    const rim = Array.from({ length: n }, (_, j) => {
      const a = (tau * (j + this.rng() * 0.35)) / n,
        dist = r * (0.88 + this.rng() * 0.15);
      const u = dist * Math.cos(a),
        v = dist * Math.sin(a),
        h = y + u * tilt + this.rng() * r * 0.09;
      const drop = 0.14 * r + 4,
        cut = (0.55 + 0.15 * this.rng()) * height;
      const p = (d: number, k: number) => vec(x + k * u + 0.35 * tilt * d, h - d, z + k * v);
      return [
        p(height + 4, 1.24),
        p(cut + 0.09 * height, 1.11),
        p(cut, 0.96),
        p(cut - 0.02 * height, 0.91),
        p(drop * 1.64, 0.97),
        p(drop * 1.54, 1.03),
        p(drop * 0.7, 1.03),
        p(drop * 0.62, 0.91),
        p(drop * 0.15, 0.94),
        p(0, 0.81),
      ];
    });
    const top = vec(x, y, z);
    for (let j = 0; j < n; j++) {
      const a = rim[j],
        b = rim[(j + 1) % n];
      const light = (a[0].x - x) * -0.51 + (a[0].z - z) * 0.67;
      const bias = (light > 0 ? 2 : 0) + (this.rng() > 0.6 ? 1 : 0);
      const base = [0, 2, 3, 1, 3, 2, 1, 2, 4];
      for (let k = 0; k < 9; k++)
        this.quad(a[k], b[k], b[k + 1], a[k + 1], ochre[Math.min(base[k] + bias, 6)]);
      this.quad(a[9], b[9], top, top, 0xffc469);
      if (!tall) continue;
      // Deep vertical seams and the occasional glint of a narrow shelf.
      const seam = vec((a[4].x - x) * 0.0077, 0, (a[4].z - z) * 0.0077);
      const l = a[3].clone().lerp(b[3], 0.38).add(seam);
      const q = a[4].clone().lerp(b[4], 0.41).add(seam);
      const v = q.clone().lerp(l, 0.68);
      this.quad(q, q.clone().lerp(b[4], 0.16), v, v, ochre[bias]);
    }
  }
  // An indigo spill rolls down each dye cliff from a high vat into the rapids.
  spill(m: Frame, w: number, h: number) {
    const points = [
      [0, -5],
      [0, 1],
      [-1.5, 4],
      [-6, 6],
      [-h + 7, 8],
      [-h + 1, 12],
      [-h, 19],
      [-h, 62],
    ];
    const tones = [violet, lapis, blue, sea, white, blue, lapis, iris, blue, sea, lapis];
    const widths = [-0.64, -0.53, -0.46, -0.29, -0.21, -0.18, -0.12, 0.16, 0.22, 0.41, 0.49, 0.55];
    const p = (i: number, j: number) =>
      point(
        m,
        widths[i] * w * (1 - (points[j][0] / h) * 0.34),
        points[j][0],
        points[j][1] + Math.sin(i) * 0.44,
      );
    for (let i = 0; i < tones.length; i++)
      for (let j = 1; j < points.length; j++)
        this.quad(p(i, j - 1), p(i + 1, j - 1), p(i + 1, j), p(i, j), tones[i]);
  }
  install(scene: T.Scene) {
    const geometry = new T.BufferGeometry();
    geometry.setIndex(this.index);
    geometry.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    geometry.setAttribute(
      "color",
      new T.BufferAttribute(
        Uint16Array.from(this.rgb, (x) => Math.round(65535 * x)),
        3,
        true,
      ),
    );
    const cliff = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, toneMapped: false }),
    );
    cliff.name = "Ochre terraces";
    scene.add(cliff);
  }
}
function printedSky() {
  const el = document.createElement("canvas"),
    rand = mulberry32(883);
  el.width = 2048;
  el.height = 1024;
  const c = el.getContext("2d")!;
  const gradient = c.createLinearGradient(0, 182, 0, 562);
  gradient.addColorStop(0, "#1626ab");
  gradient.addColorStop(0.38, "#0479cd");
  gradient.addColorStop(0.65, "#15cfc6");
  gradient.addColorStop(0.85, "#ffdc5f");
  gradient.addColorStop(0.97, "#ff8856");
  gradient.addColorStop(1, "#ae3373");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 2048, 1024);
  const oval = (x: number, y: number, w: number, h: number, col: string) => {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fillStyle = col;
    c.fill();
  };
  // A woodblock sun and curling silk-scroll clouds, wrapped across the seam.
  for (let i = 5; i >= 0; i--) oval(1361, 411, 60 + i * 12, 60 + i * 12, i ? "#ffd45f37" : "#fffbd2");
  for (let i = 0; i < 46; i++) {
    const x = rand() * 2048,
      y = 218 + rand() * 275,
      w = 36 + 90 * rand();
    c.fillStyle = "#ffffd866";
    c.beginPath();
    c.moveTo(x - w, y);
    c.lineTo(x + w, y - 7);
    c.lineTo(x + w * 0.45, y - 2);
    c.fill();
  }
  for (let i = 0; i < 22; i++) {
    const x = rand() * 66 + 93 * i,
      y = 300 + rand() * 183,
      r = 14 + rand() * 25;
    for (const dx of [-2048, 0, 2048]) {
      c.save();
      c.translate(x + dx, y);
      c.scale(r, r);
      for (const [dy, col] of [
        [0.29, "#a63a74"],
        [0.17, "#ff8259"],
        [0, "#ffefab"],
      ] as const) {
        oval(0, dy, 0.99, 0.91, col);
        oval(-0.91, dy + 0.18, 0.64, 0.61, col);
        oval(0.92, dy + 0.22, 0.71, 0.48, col);
        oval(0.71, dy + 0.58, 3.55, 0.13, col);
        oval(-0.54, dy + 0.83, 2.1, 0.08, col);
        oval(-0.21, dy - 0.51, 2.81, 0.07, col);
      }
      c.strokeStyle = "#ffb355";
      c.lineWidth = 0.115;
      c.beginPath();
      for (let k = 0; k < 34; k++)
        c.lineTo((0.065 + k * 0.022) * Math.cos(k * 0.25), (0.055 + k * 0.019) * Math.sin(k * 0.25));
      c.stroke();
      c.restore();
    }
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 40; i++) {
      const x = i * 52,
        y = 492 + rand() * 70 - 38 + 19 * j,
        w = 16 + rand() * 28;
      for (const d of [-2048, 0, 2048]) {
        c.fillStyle = j ? "#763785" : "#f66067";
        const h = new Path2D();
        h.moveTo(x - w * 1.34 + d, 570);
        h.lineTo(x - w + d, y + 9);
        h.lineTo(x - w * 0.93 + d, y);
        h.lineTo(x + w * 0.78 + d, y - 4);
        h.lineTo(x + w + d, y + 3);
        h.lineTo(x + w * 1.42 + d, 570);
        h.closePath();
        c.fill(h);
      }
    }
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  return tex;
}
export function sunset(scene: T.Scene) {
  scene.fog = new T.Fog(0xe8989b, 101, 551);
  scene.background = new T.Color(0xff9e79);
  const sky = new T.Mesh(
    new T.SphereGeometry(380, 56, 24),
    new T.MeshBasicMaterial({
      map: printedSky(),
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  sky.name = "Silk sunset";
  sky.renderOrder = -9;
  sky.frustumCulled = false;
  // This shader follows the camera, so static sector culling is invalid.
  sky.geometry.setDrawRange(0, sky.geometry.index!.count);
  sky.material.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <project_vertex>",
      "gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;",
    );
  };
  scene.add(sky);
  const el = document.createElement("canvas");
  el.width = el.height = 512;
  const c = el.getContext("2d")!,
    r = mulberry32(726);
  c.fillStyle = "#2532b3";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 54; i++) {
    const x = r() * 512,
      y = r() * 512;
    c.fillStyle = ["#007adc", "#683bc3", "#0d6ac5", "#09c7b5"][i % 4];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 10, y - 46);
    c.lineTo(x + 14, y + 31);
    c.lineTo(x + 4, y + 81);
    c.fill();
  }
  for (let i = 0; i < 6; i++) {
    const x = r() * 404 + 54,
      y = r() * 404 + 54;
    c.strokeStyle = "#52cab9";
    c.lineWidth = 2.3;
    c.beginPath();
    for (let j = 0; j < 46; j++) c.lineTo(x + Math.cos(j * 0.32) * j, y + Math.sin(j * 0.32) * j);
    c.stroke();
  }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(18, 18);
  const floor = new T.Mesh(
    new T.PlaneGeometry(1700, 1700).rotateX(-Math.PI / 2).translate(0, -38, 88),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  floor.name = "Indigo rapids";
  scene.add(floor);
}
