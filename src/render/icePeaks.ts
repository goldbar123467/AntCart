import * as T from "three";
import { mulberry32 } from "../game/random";

import { vec, tau, cyan, cherry, coral, blue, ice, foam, berry } from "./iceCarvers";

const alpine = [0x4047c1, 0x4274e9, 0x439cfc, 0x39cdfc, 0x77effb, 0xb4fdff];
type V = T.Vector3;
type Frame = T.Matrix4;
const pt = (m: Frame, x: number, y: number, z: number) => vec(x, y, z).applyMatrix4(m);

/** Individually cut facets, not a texture repeated on a regular cylinder. */
export class Frost {
  private position: number[] = [];
  private color: number[] = [];
  private colorMap = new Map<number, T.Color>();
  private rand = mulberry32(8647);
  triangle(a: V, b: V, c: V, color: number) {
    const col = this.colorMap.get(color) ?? new T.Color(color);
    this.colorMap.set(color, col);
    for (const p of [a, b, c]) {
      this.position.push(p.x, p.y, p.z);
      this.color.push(col.r, col.g, col.b);
    }
  }
  quad(a: V, b: V, c: V, d: V, color: number, other = color) {
    this.triangle(a, b, c, color);
    this.triangle(c, d, a, other);
  }
  // Each cleaved column has a lean, alternating planes of clear ice and a
  // cracked snow cap. Its largest horizontal radius stays under 1.27*r.
  shard(m: Frame, h: number, r: number, snow = true, deep = false) {
    const rng = this.rand,
      count = 5 + Math.floor(4 * rng()),
      lean = r * (rng() - 0.5) * 0.46;
    const rim = Array.from({ length: count }, (_, k) => {
      const a = ((k + 0.38 * rng()) * tau) / count;
      const radius = r * (0.78 + 0.18 * rng());
      const x = Math.cos(a) * radius,
        z = Math.sin(a) * radius;
      const y = h * (0.88 + 0.12 * rng()) + x * 0.27;
      const crown = r * (0.14 + 0.12 * rng());
      return {
        base: pt(m, x, 0, z),
        heel: pt(m, x * 0.97, h * 0.26 + rng() * h * 0.24, z * 0.97),
        high: pt(m, x * 0.89 + lean, y - crown, z * 0.91),
        snow: pt(m, x * 0.96 + lean, y - crown * 0.65, z * 0.96),
        top: pt(m, x * 0.7 + lean, y, z * 0.7),
      };
    });
    const center = pt(m, lean, h, 0);
    for (let k = 0; k < count; k++) {
      const l = rim[k],
        next = rim[(k + 1) % count];
      const col = k % 2 === 0 ? Math.floor(rng() * 2) : Math.floor(rng() * 2) + 1;
      const tone = (bias: number) => alpine[Math.min(5, Math.max(0, col + bias - (deep ? 1 : 0)))];
      this.quad(l.base, next.base, next.heel, l.heel, tone(0), tone(1));
      this.quad(l.heel, next.heel, next.high, l.high, tone(2), tone(1));
      this.quad(l.high, next.high, next.snow, l.snow, tone(3), tone(4));
      this.quad(l.snow, next.snow, next.top, l.top, snow ? 0xb3edff : tone(4), snow ? ice : tone(3));
      this.triangle(l.top, next.top, center, snow ? foam : ice);
      if (k % 2 === 1) {
        const q = l.heel.clone().lerp(l.high, 0.77);
        const n = next.heel.clone().lerp(next.high, 0.77);
        const step = vec(0.052, 0, 0.042);
        this.triangle(
          q.clone().lerp(n, 0.09).add(step),
          q.clone().lerp(n, 0.4).add(step),
          q.clone().lerp(l.heel, 0.69).add(step),
          ice,
        );
      }
    }
  }
  // Strata wrap around a shallow bowl. Wide angular red lobes slide down
  // ice at distinct lengths, leaving wedges of bright snow exposed.
  sundae(m: Frame, r: number, h: number, color: number) {
    const n = 31,
      rng = this.rand;
    const top = pt(m, 0, h, 0);
    const rim = Array.from({ length: n }, (_, i) => {
      const a = (i * tau) / n,
        k = 0.92 + 0.09 * rng(),
        x = r * Math.sin(a) * k,
        z = r * Math.cos(a) * k;
      const drip = 0.19 + 0.49 * rng() + (i % 4 === 0 ? 0.2 : 0);
      const point = (k: number, y: number) => pt(m, x * k, y * h, z * k);
      return [
        point(1.01, -0.07),
        point(0.93, 0.16 + rng() * 0.17),
        point(0.71, 0.51 + rng() * 0.15),
        point(0.38, 0.83 + rng() * 0.14),
        point(0.11, 1),
        point(0.73 + 0.35 * drip, 0.68 - drip * 0.51),
        point(0.73 + 0.35 * drip, 0.63 - drip * 0.51),
      ];
    });
    for (let i = 0; i < n; i++) {
      const p = rim[i],
        q = rim[(i + 1) % n];
      this.quad(p[0], p[1], q[1], q[0], i % 3 === 0 ? 0x9be4ff : ice, i % 3 === 1 ? 0x6dcdfd : ice);
      this.quad(p[1], p[2], q[2], q[1], foam, i % 2 === 0 ? ice : foam);
      this.quad(p[2], p[3], q[3], q[2], foam);
      this.quad(p[5], q[5], q[6], p[6], berry);
      this.quad(p[3], q[3], q[5], p[5], i % 2 === 1 ? color : cherry, i % 4 === 1 ? berry : color);
      this.quad(p[4], p[3], q[3], q[4], i % 4 ? coral : 0xffc8b7, color);
      this.triangle(top, p[4], q[4], coral);
    }
  }
  // Long shiny ribbons carry raspberry syrup across the snow and down the cliffs.
  pour(m: Frame, y: number, depth: number, w: number, waterfall = false) {
    const pal = waterfall
      ? [blue, cyan, 0xbcf8ff, foam, cyan, ice, 0xf7ffff, blue]
      : [berry, cherry, coral, 0xffd3a3, cherry, 0xfe5085, coral, berry];
    const stops = [-0.55, -0.49, -0.29, -0.21, -0.18, 0.07, 0.34, 0.49, 0.55];
    const path = [
      [y, -1.27 * w],
      [y, 0.11 * w],
      [y - 0.15 * w, 0.47 * w],
      [y - 0.68 * w, 0.7 * w],
      [-depth + 0.21 * w, 0.79 * w],
      [-depth, 0.91 * w],
      [-depth, 3 * w],
      [-depth - 0.01, 7 * w],
    ];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i],
        b = path[i + 1];
      for (let j = 0; j < 8; j++) {
        const p = (k: number, yz: number[]) =>
          pt(m, w * stops[k] * (1.14 + yz[1] * 0.008), yz[0], yz[1] + Math.cos(k * 0.8) * 0.41);
        this.quad(p(j, a), p(j + 1, a), p(j + 1, b), p(j, b), pal[j]);
      }
    }
  }
  install(scene: T.Scene) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute(
      "color",
      new T.BufferAttribute(
        Uint16Array.from(this.color, (v) => Math.round(v * 65535)),
        3,
        true,
      ),
    );
    const indices =
      this.position.length / 3 < 65536
        ? new Uint16Array(this.position.length / 3)
        : new Uint32Array(this.position.length / 3);
    for (let j = 0; j < indices.length; j++) indices[j] = j;
    g.setIndex(new T.BufferAttribute(indices, 1));
    const mesh = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
    );
    mesh.name = "Glacier and syrup";
    scene.add(mesh);
  }
}

function skyTexture() {
  const el = document.createElement("canvas");
  el.width = 2048;
  el.height = 1024;
  const c = el.getContext("2d")!,
    rand = mulberry32(703);
  const gradient = c.createLinearGradient(0, 205, 0, 549);
  gradient.addColorStop(0, "#242bc1");
  gradient.addColorStop(0.47, "#0474dc");
  gradient.addColorStop(0.8, "#47d9ff");
  gradient.addColorStop(0.965, "#fff8d4");
  gradient.addColorStop(1, "#85bfff");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 2048, 1024);
  function oval(x: number, y: number, r: number, h: number, col: string) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, r, h, 0, 0, tau);
    c.fill();
  }
  for (let i = 4; i >= 0; i--) oval(903, 376, 48 + i * 9, 48 + i * 9, i ? "#fffa9a2a" : "#fff8b3");
  for (let i = 0; i < 102; i++) {
    const x = rand() * 2048,
      y = 265 + rand() * 209,
      w = 40 + rand() * 223;
    c.fillStyle = "#cefdfb99";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w, y - 14);
    c.lineTo(x + w * 0.83, y - 3);
    c.fill();
  }
  for (let i = 0; i < 16; i++) {
    const x = i * 128 + rand() * 30,
      y = 380 + rand() * 107,
      r = 16 + rand() * 38;
    const lobes = Array.from({ length: 12 }, (_, j) => ({ k: j / 12 - 0.5, u: rand() }));
    for (const dx of [-2048, 0, 2048]) {
      for (const [dy, col] of [
        [11, "#6f9afb"],
        [5, "#ffb5ad"],
        [0, "#fffdf1"],
      ] as const) {
        for (const a of lobes) {
          const radius = (1 - a.k * a.k * 3.4) * (0.51 + a.u * 0.52) * r;
          oval(x + a.k * r * 4 + dx, y + dy, radius, radius * 0.76, col);
        }
        oval(x + dx + r * 0.37, y + dy + 0.16 * r, 2.78 * r, 0.16 * r, col);
      }
    }
  }
  // Broken ridges with wind-scoured scallops and icy lavender faces.
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 27; i++) {
      const peak = i * 80 + rand() * 24,
        height = 44 + rand() * 92 - j * 27,
        ridge = Array.from({ length: 21 }, (_, k) => ({
          x: (k - 10) * 11,
          y: 541 - height * (1 - 0.083 * Math.abs(k - 10)) + rand() * 14,
        }));
      for (const offset of [-2048, 0, 2048]) {
        for (let k = 0; k < 20; k++) {
          const a = ridge[k],
            b = ridge[k + 1];
          c.beginPath();
          c.moveTo(a.x + peak + offset, a.y);
          c.lineTo(b.x + peak + offset, b.y);
          c.lineTo(peak + offset + b.x * 1.53 + 20, 586);
          c.lineTo(peak + offset + a.x * 1.53 + 20, 586);
          c.closePath();
          c.fillStyle = k > 9 ? (j ? "#699fea" : "#88bcef") : j ? "#a4dcff" : "#e2f3ff";
          c.fill();
          c.fillStyle = k > 9 ? "#c8e7ff" : "#fff9e9";
          c.beginPath();
          c.moveTo(a.x + peak + offset, a.y);
          c.lineTo(b.x + peak + offset, b.y);
          c.lineTo(peak + offset + a.x * 1.14 + 5, a.y + 8 + height * 0.33 * (k % 3) * 0.5);
          c.fill();
        }
      }
    }
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  return tex;
}

export function highNoon(scene: T.Scene) {
  scene.fog = new T.Fog(0xb2dcff, 93, 417);
  scene.background = new T.Color(0xb2dcff);
  const sky = new T.Mesh(
    new T.SphereGeometry(420, 48, 20),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      map: skyTexture(),
      toneMapped: false,
      depthWrite: false,
      fog: false,
    }),
  );
  sky.name = "Bluebird sky";
  sky.renderOrder = -9;
  sky.frustumCulled = false;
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
    rand = mulberry32(81);
  c.fillStyle = "#388ffa";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 89; i++) {
    const x = rand() * 512,
      y = rand() * 512,
      w = rand() * 91 + 11;
    c.fillStyle = ["#61d7ff", "#2271e8", "#238fee", "#b8efff"][i % 4];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w, y - 6);
    c.lineTo(x + 0.54 * w, y + 5);
    c.lineTo(x - 0.38 * w, y + 6);
    c.fill();
  }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(22, 22);
  const floor = new T.Mesh(
    new T.PlaneGeometry(1690, 1690).rotateX(-Math.PI / 2).translate(0, -26, -141),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  floor.name = "Blue raspberry pool";
  scene.add(floor);
}
