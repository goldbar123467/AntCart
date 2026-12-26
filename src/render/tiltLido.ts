import * as T from "three";
import { mulberry32 } from "../game/random";
import { pose } from "./alleyGeometry";
import { Rig } from "./loomDragon";
import { at, vec, pitch, tau, type Frame, sides } from "./iceCarvers";
import { Signs, Mark } from "./tiltPosters";
import { ink, blue, cream, orange, cobalt, white, teal, red, chrome, navy } from "./tiltMachines";
const colours = [orange, blue, teal, red];
export const waterline = -26;

function highSummer() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const c = canvas.getContext("2d")!,
    rng = mulberry32(1977);
  const sky = c.createLinearGradient(0, 141, 0, 539);
  sky.addColorStop(0, "#113fb7");
  sky.addColorStop(0.43, "#097feb");
  sky.addColorStop(0.75, "#10d9ea");
  sky.addColorStop(0.9, "#79f9de");
  sky.addColorStop(1, "#ffefbb");
  c.fillStyle = sky;
  c.fillRect(0, 0, 2048, 1024);
  function oval(x: number, y: number, w: number, h: number, col: string) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fill();
  }
  for (let j = 0; j < 19; j++) {
    c.save();
    c.translate(103, 374);
    c.rotate((j * tau) / 19);
    c.fillStyle = "#fffee52c";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-28, -232);
    c.lineTo(9, -243);
    c.fill();
    c.restore();
  }
  for (let i = 3; i >= 0; i--) oval(103, 374, 53 + i * 8, 53 + i * 8, i ? "#ffd53461" : "#fffac6");
  for (let j = 0; j < 18; j++) {
    const x = j * 115 + 21 * rng(),
      y = 348 + 117 * rng(),
      r = 13 + 24 * rng();
    const lobes = Array.from({ length: 19 }, (_, i) => [
      i / 5 - 1.8,
      (0.41 + 0.83 * rng()) * Math.sin((i / 19) * Math.PI),
    ]);
    for (const offset of [0, -2048, 2048]) {
      for (const [dy, col] of [
        [8, "#367bdf"],
        [3, "#91daf7"],
        [0, "#fff9d9"],
      ] as const) {
        for (const [u, k] of lobes) oval(x + offset + u * r, y + dy - k * r * 0.28, k * r, k * r * 0.83, col);
        oval(x + offset + r * 0.46, y + dy + r * 0.18, r * 3.13, r * 0.13, col);
        oval(x + offset - r * 0.11, y + dy + r * 0.51, r * 1.94, r * 0.096, col);
      }
    }
  }
  // White terns wheel over each bank of floodlights.
  for (let j = 0; j < 62; j++) {
    const x = 2048 * rng(),
      y = 293 + 142 * rng(),
      r = 5 + rng() * 14;
    c.fillStyle = j % 4 ? "#fffefa" : "#3c5dd2";
    c.beginPath();
    c.moveTo(x - r, y - r * 0.2);
    c.lineTo(x - r * 0.5, y - r * 0.23);
    c.lineTo(x, y);
    c.lineTo(x + r, y - r * 0.46);
    c.lineTo(x + r * 0.53, y - r * 0.11);
    c.lineTo(x, y + r * 0.22);
    c.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  return map;
}

function ripples() {
  const el = document.createElement("canvas");
  el.width = el.height = 640;
  const c = el.getContext("2d")!,
    r = mulberry32(1988);
  c.fillStyle = "#0095d2";
  c.fillRect(0, 0, 640, 640);
  const v = Array.from({ length: 9 }, (_, i) =>
    Array.from({ length: 9 }, (_, j) => [i * 80 + 58 * r(), j * 80 + 55 * r()]),
  );
  for (let i = 0; i <= 8; i++) {
    v[8][i] = [v[0][i][0] + 640, v[0][i][1]];
    v[i][8] = [v[i][0][0], v[i][0][1] + 640];
  }
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const [x, y] = v[i][j],
        tone = ["#09cadf", "#02acd8", "#14daca", "#2ddfda"][Math.floor(r() * 4)];
      const shape = [v[i][j + 1], v[i + 1][j + 1], v[i + 1][j]];
      for (const u of [-640, 0])
        for (const w of [-640, 0]) {
          c.beginPath();
          c.moveTo(x + u, y + w);
          for (const [s, t] of shape) c.lineTo(s + u, t + w);
          c.closePath();
          c.fillStyle = tone;
          c.fill();
          c.strokeStyle = "#72ffe7";
          c.lineWidth = 4;
          c.stroke();
          c.beginPath();
          c.moveTo(x + u, y + w);
          c.lineTo(x + u + 12, y + w + 4);
          c.lineTo(x + u + 9, y + w + 35);
          c.fillStyle = "#d4fbed";
          c.fill();
        }
    }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(16, 16);
  return map;
}

export function skyDeck(scene: T.Scene) {
  scene.fog = new T.Fog(0xb4f4ef, 101, 454);
  scene.background = new T.Color(0xabf5f1);
  const sky = new T.Mesh(
    new T.SphereGeometry(360, 52, 24),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      map: highSummer(),
      toneMapped: false,
      depthWrite: false,
      fog: false,
    }),
  );
  sky.name = "Solstice";
  sky.renderOrder = -9;
  sky.frustumCulled = false;
  // This dome follows the camera in its shader. Keep it out of the static
  // world-space sector pass, which otherwise punches wedges out of the view.
  sky.geometry.setDrawRange(0, sky.geometry.index!.count);
  sky.material.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader.replace(
      "#include <project_vertex>",
      "gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;",
    );
  };
  scene.add(sky);
  const map = ripples();
  const pool = new T.Mesh(
    new T.PlaneGeometry(1170, 1170).rotateX(-Math.PI * 0.5).translate(0, waterline, -118),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  pool.name = "Swim lanes";
  scene.add(pool);
  return (t: number) => map.offset.set(t * 0.025, 0.02 * Math.sin(t * 0.61));
}

/** Cantilevered parasol roofs, grandstands and lattice lamp banks frame
 * the pool. Lower tiers use the same tile scale as the diving islands. */
export function stadium(b: Rig, signs: Signs) {
  const size = 32;
  for (let j = 0; j < size; j++) {
    const a = (tau * (j + 0.15)) / size,
      x = Math.sin(a) * 403,
      z = -124 + Math.cos(a) * 311;
    const yaw = Math.atan2(-Math.sin(a) * 311, -Math.cos(a) * 403);
    const m = pose(x, 0, z, yaw);
    const w = (tau / size) * Math.hypot(Math.cos(a) * 403, Math.sin(a) * 311) * 1.024;
    const tint = colours[j % 4],
      h = 32 + 9 * Math.cos(3 * a);
    b.bar(m, navy, 0, -12, -5, w, 36, 44);
    b.bar(m, teal, 0, -7, 6, w, 16, 24);
    b.bar(m, cream, 0, 1, 15, w, 2.12, 9);
    for (const s of sides) signs.panel(m, Mark.Tiles, w * 0.25 * s, -12.3, 18.11, w * 0.5, 24);
    const steps = pitch(at(m, 0, h * 0.48, 1), -0.6);
    b.bar(steps, ink, 0, 0, -1, w, h * 1.23, 3);
    for (const s of sides) signs.panel(steps, Mark.People, w * 0.245 * s, 0.15, 0.58, w * 0.46, h * 1.18);
    b.bar(steps, cream, 0, 0, 1, 3.21, h * 1.23, 1.12);
    if (j % 5 === 3) continue;
    for (const k of sides) {
      b.bar(m, ink, w * 0.39 * k, h * 0.44, -12, 1.82, h * 1.24, 1.92);
      b.beam(m, ink, [w * 0.39 * k, h * 0.71, -12], [w * 0.39 * k, h * 1.08, 13], 1.28);
    }
    const roof = pitch(at(m, 0, h, -2), -0.19);
    b.bar(roof, ink, 0, 0, 0, w * 1.05, 1.91, 39.52);
    b.bar(roof, cream, 0, 0.46, 0, w * 1.07, 1.68, 40.12);
    for (let k = 0; k < 6; k++) {
      b.bar(roof, tint, w * (k - 2.5) * 0.166, 0.91, 0.72, w * 0.082, 1.07, 40.34);
    }
    b.bar(roof, tint, 0, 0, 20.26, w * 1.07, 3.27, 1.71);
    b.bar(roof, white, 0, 0.62, 21.33, w * 1.08, 0.65, 0.53);
    if (j % 3 === 0) {
      const lamp = at(m, 0, h + 28, -8);
      b.bar(lamp, ink, 0, -14, 0, 3.46, 29.11, 3.71);
      b.bar(lamp, chrome, 0, -14, 0.54, 2.73, 29.33, 3.92);
      b.bar(lamp, ink, 0, 2, 0, 33.21, 14.31, 5.44);
      for (let k = 0; k < 8; k++)
        for (let l = 0; l < 3; l++) {
          b.bar(lamp, l === 1 ? white : cream, (k - 3.5) * 4, 2 + (l - 1) * 4, 3, 3.41, 3.41, 0.55);
        }
    }
  }
}

/** Chrome kerbs, lane numbers and broken tiles wrap each diving island. */
export function island(b: Rig, s: Signs, m: Frame, w: number, d: number, tint: number) {
  const h = m.elements[13] - waterline + 3;
  b.bar(m, cobalt, 0, -h * 0.5, 0, w, h, d);
  b.bar(m, teal, 0, -2, 0, w + 0.82, 3, d + 0.91);
  b.bar(m, ink, 0, -1.49, 0.38, w + 1.61, 1.63, d + 1.23);
  b.bar(m, cream, 0, -0.59, 0, w + 1.72, 1.41, d + 2.36);
  b.bar(m, tint, 0, -0.53, 0.84, w + 1.72, 0.51, d + 1.27);
  const tiles = Math.max(1, Math.round(w / 16));
  for (let i = 0; i < tiles; i++)
    s.panel(
      m,
      Mark.Tiles,
      ((i + 0.5 - tiles * 0.5) * w) / tiles,
      -h * 0.5 - 0.88,
      d * 0.5 + 0.18,
      w / tiles,
      h - 2.1,
    );
  for (const side of sides) {
    const face = at(m, w * 0.5 * side, 0, 0, side * Math.PI * 0.5);
    const count = Math.max(1, Math.round(d / 16));
    for (let j = 0; j < count; j++)
      s.panel(
        face,
        Mark.Tiles,
        ((j + 0.5 - count * 0.5) * d) / count,
        -h * 0.5 - 0.88,
        0.19,
        d / count,
        h - 2.1,
      );
  }
}
export function splash(b: Rig, m: Frame, size: number) {
  for (let i = 0; i < 9; i++) {
    const q = at(m, 0, 0, 0, (tau * i) / 9).scale(vec(size, size, size));
    const y = 3.5 + Math.sin(i * 13) * 1.5;
    b.cut(q, blue, 3, [-2, 0, 4.6, y, 3, 1.06, 5.83, 1.91, 4.11, -0.2, -2, -1]);
    b.cut(q, chrome, 3.18, [-2, 0, 4.3, y, 3, 1.06, 5.11, 1.61, 4.11, 0.2]);
    b.dot(q, white, 5, y + 0.91, 3.61, 0.61, 0.82);
  }
}
