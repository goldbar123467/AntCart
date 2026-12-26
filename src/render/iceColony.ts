import * as T from "three";
import { pose } from "./alleyGeometry";
import { mulberry32 } from "../game/random";
import { movingFleet, bakeStatic } from "./alleyBatches";
import { curve, routeLength, water, flight, shortcutPoint, laneHeight } from "./course";
import { highNoon, Frost } from "./icePeaks";
import {
  type Frame,
  blue,
  cyan,
  gold,
  cherry,
  coral,
  ice,
  foam,
  inkBlue,
  lime,
  night,
  warm,
  berry,
  vec,
  at,
  roll,
  tau,
  sides,
  Works,
  bowl,
  runner,
  crank,
  spoon,
  glaze,
  carver,
} from "./iceCarvers";

const length = routeLength();
const frame = (d: number, lane: number, offset = 0, yaw = 0) => {
  const t = T.MathUtils.euclideanModulo(d / length, 1);
  const p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  return pose(p.x - lane * f.z, laneHeight(t) + offset, p.z + lane * f.x, Math.atan2(-f.x, -f.z) + yaw);
};
const pt = (m: Frame, x = 0, y = 0, z = 0) => vec(x, y, z).applyMatrix4(m);

function pennantTexture(variant: number) {
  const el = document.createElement("canvas");
  el.width = 464;
  el.height = 580;
  const c = el.getContext("2d")!;
  c.fillStyle = "#1c1353";
  c.fillRect(0, 0, 464, 580);
  c.fillStyle = "#fffbdf";
  c.fillRect(9, 9, 446, 562);
  c.fillStyle = "#ff1e51";
  c.fillRect(9, 9, 446, 32);
  for (let j = -1; j < 4; j++) {
    const x = 23 + j * 158,
      y = 402 + (j % 2) * 15;
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = ["#191c85", "#008afb", "#22d7ff", "#fffedf", "#0b8cfc", "#191b89"][i];
      c.lineWidth = 13;
      c.beginPath();
      c.arc(x, y, 93 - i * 12, -2.81, 0.12);
      c.stroke();
    }
  }
  // Hand-drawn 氷 (ice) on the colony's summer stall pennant.
  const path = (p: string, col: string) => {
    c.fillStyle = col;
    c.fill(new Path2D(p));
  };
  if (variant === 1) {
    path("M77 134 Q120 69 225 117 Q401 69 399 206 Q360 316 250 357 Q145 364 77 220Z", "#2c1357");
    path("M90 142 Q118 86 225 132 Q388 73 383 201 Q344 303 250 342 Q159 351 90 210Z", "#ff1354");
    path("M106 185 Q121 93 292 145 L172 253 L145 236 Z", "#ff5936");
    path(
      "M222 99 L225 46 L270 45 L250 98 L359 57 L309 131 L350 160 L257 148 L234 195 L202 147 L119 171 L167 122 L95 76Z",
      "#1c1353",
    );
    path(
      "M223 118 L239 65 L253 67 L238 116 L321 88 L291 124 L314 143 L245 133 L231 164 L208 132 L151 149 L187 120 L146 92Z",
      "#b8f831",
    );
    for (const [x, y] of [
      [137, 193],
      [197, 201],
      [260, 195],
      [322, 186],
      [169, 249],
      [230, 247],
      [290, 245],
      [237, 299],
    ]) {
      c.fillStyle = "#fff7b9";
      c.beginPath();
      c.ellipse(x, y, 8, 15, 0.1, 0, tau);
      c.fill();
    }
  } else if (variant === 2) {
    c.save();
    c.translate(232, 203);
    for (const [r, color] of [
      [163, "#171058"],
      [151, "#f72844"],
      [139, "#ffce0f"],
      [121, "#fffac1"],
      [110, "#ff7926"],
    ] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.fill();
    }
    for (let i = 0; i < 9; i++) {
      c.rotate(tau / 9);
      c.fillStyle = "#fffac1";
      c.fillRect(-6, 0, 12, 123);
      c.fillRect(17, 38, 8, 17);
    }
    c.restore();
  } else
    for (const [x, y, col] of [
      [4, 8, "#601446"],
      [0, 0, "#f11940"],
    ] as const) {
      c.save();
      c.translate(x, y);
      c.scale(0.98, 0.96);
      for (const line of [
        "M143 78 L191 52 L220 115 L194 137Z",
        "M222 120 L273 106 L261 312 Q264 365 191 354 L157 307 L210 313 Z",
        "M60 178 L192 141 L205 177 Q160 288 44 309 Q114 260 136 204 L77 229Z",
        "M277 183 L362 99 L399 143 L301 204Z",
        "M244 152 Q316 236 437 261 L394 313 Q295 268 244 190Z",
      ])
        path(line, col);
      c.restore();
    }
  c.fillStyle = "#121858";
  c.fillRect(8, 431, 448, 141);
  c.fillStyle = "#ffe369";
  c.textAlign = "center";
  c.font = 'italic 900 83px "Barlow Condensed", Impact, sans-serif';
  c.fillText(["KAKIGORI", "BERRY", "CITRUS"][variant], 232, 513, 402);
  for (const [i, col] of ["#1bcfff", "#ff2768", "#ffdb36"].entries()) {
    c.fillStyle = col;
    c.fillRect(33 + i * 135, 535, 128, 12);
  }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map, toneMapped: false });
}

export function syrupColony(scene: T.Scene, points: T.Vector3[], width: number) {
  highNoon(scene);
  const b = new Works(),
    frost = new Frost(),
    material = glaze(),
    rng = mulberry32(1910);
  const cuts = Array.from({ length: 129 }, (_, i) => shortcutPoint(i / 128));
  const reservations: { p: T.Vector3; r: number }[] = [];
  function free(p: T.Vector3, r: number) {
    const hit = (q: T.Vector3, n: number) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (n + r) ** 2;
    return (
      !points.some((q) => hit(q, width * 0.5 + 5.5)) &&
      !cuts.some((q) => hit(q, 9.7)) &&
      !reservations.some((q) => hit(q.p, q.r + 0.35))
    );
  }
  function lot(d: number, lane: number, r: number, y = 0, yaw = -Math.sign(lane) * 0.47) {
    const m = frame(d, lane, y, yaw),
      p = pt(m);
    if (!free(p, r)) return null;
    reservations.push({ p, r });
    return m;
  }
  const mills: Frame[] = [],
    lifts: Frame[] = [],
    spray: Frame[] = [],
    falls: Frame[] = [];
  const flagPrint = [0, 1, 2].map(pennantTexture),
    flags: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>[] = [];
  function support(m: Frame, r: number) {
    const y = m.elements[13],
      h = y + 28;
    const origin = at(m, 0, -h, 0);
    frost.shard(origin, h, r, false);
    b.drum(m, night, 0, -h * 0.5, 0, 0.49 * r, h);
    b.drum(m, inkBlue, 0, -1.51, 0, 0.96 * r, 1.56);
    b.drum(m, cyan, 0, -0.61, 0, 0.96 * r, 1.08);
    b.drum(m, ice, 0, -0.12, 0, 0.99 * r, 0.31, true);
  }
  function sign(m: Frame, x: number, y: number, z: number, w: number) {
    const panel = new T.Mesh(new T.PlaneGeometry(w, w * 1.25), flagPrint[(flags.length * 2) % 3]);
    panel.applyMatrix4(at(m, x, y, z));
    panel.updateMatrixWorld();
    flags.push(panel);
  }
  function pennant(d: number, s: number, w: number) {
    const m = lot(d, (25 + w * 0.56) * s, w * 0.73, -0.96, -s * 0.78);
    if (!m) return;
    support(m, w * 0.48);
    b.bar(m, inkBlue, -w * 0.48, w * 0.93, 0, 0.62, w * 1.91, 0.76);
    b.bar(m, gold, -w * 0.48, w * 0.94, 0.31, 0.41, w * 1.87, 0.26);
    b.bar(m, inkBlue, 0, w * 1.58, 0, w * 1.24, 0.82, 0.92);
    b.bar(m, coral, 0, w * 1.58, 0.51, w * 1.21, 0.43, 0.31);
    b.oval(m, cherry, -w * 0.48, w * 1.91, 0, 1.22, 1.24, 1.17, false);
    b.bar(m, blue, 0, w * 0.912, 0, w, 1.25 * w, 0.22);
    sign(m, 0, w * 0.912, 0.21, w);
  }
  function scarlet(d: number, s: number, r: number) {
    const m = lot(d, s * (22 + 1.71 * r), 1.51 * r, 3.72);
    if (!m) return;
    support(at(m, 0, -0.78 * r, 0), r * 0.77);
    mountain(m, r, r * 1.37, s);
  }
  function mountain(m: Frame, r: number, h: number, s: number) {
    bowl(b, m, r);
    frost.sundae(m, r, h, cherry);
    const top = at(m, 0, h + r * 0.1, 0);
    b.oval(top, berry, 0, -0.22, 0, 0.278 * r, 0.266 * r, 0.278 * r);
    b.oval(top, cherry, 0.011 * r, 0.19, 0.021 * r, 0.267 * r, 0.267 * r, 0.265 * r, false);
    b.oval(top, foam, -0.094 * r, 0.121 * r, 0.21 * r, 0.064 * r, 0.043 * r, 0.044 * r);
    b.beam(top, inkBlue, [0, 0.16 * r, 0], [0.17 * r, 0.49 * r, 0], r * 0.038);
    b.beam(top, inkBlue, [0.17 * r, 0.49 * r, 0], [0.34 * r, 0.52 * r, 0], r * 0.038);
    b.oval(roll(at(top, 0.37 * r, 0.49 * r, 0), -0.4), lime, 0, 0, 0, r * 0.17, r * 0.07, r * 0.1, false);
    const tube = roll(at(m, s * r * 0.45, 0.36 * h, -0.21 * r), -0.41 * s);
    for (let j = 0; j < 11; j++)
      b.drum(tube, j % 2 ? foam : coral, 0, r * 0.155 * j, 0, r * 0.098, r * 0.157);
    b.drum(tube, berry, 0, 1.63 * r, 0, r * 0.084, 0.026, true);
  }
  function mill(d: number, s: number, c: number) {
    const m = lot(d, s * 44, 22.61, -7.44, -s * 0.42);
    if (!m) return;
    support(m, 16.35);
    for (const side of sides) {
      const leg = roll(at(m, side * 10.79, 14, 0), 0.17 * side);
      b.bar(leg, inkBlue, 0, 0, 0, 5.21, 29.42, 10.27);
      b.bar(leg, c, 0, 0, 0.21, 4.42, 28.94, 10.81, false);
      b.bar(leg, coral, -0.78, 0, 5.84, 0.66, 27.91, 0.25);
      b.bar(leg, warm, 0, 0, 5.81, 0.53, 27.48, 0.17);
      b.bar(leg, inkBlue, 0, -11.51, 0, 6.12, 3.52, 11.64);
      b.bar(leg, gold, 0, -10.94, 0, 6.16, 1.61, 11.91);
      b.disc(leg, inkBlue, 0, 8.72, 5.73, 1.66, 0.81);
      b.dot(leg, warm, 0, 8.72, 6.29, 1.19);
    }
    b.bar(m, inkBlue, 0, 1.11, 0, 31.72, 2.31, 14.21);
    b.bar(m, coral, 0, 1.17, 0, 31.99, 1.09, 14.44);
    b.bar(m, inkBlue, 0, 26.32, 0, 24.42, 5.39, 13.13);
    b.bar(m, c, 0, 26.22, 0.21, 23.55, 4.14, 13.41, false);
    b.bar(m, warm, 0, 27.59, 0.58, 23.41, 0.51, 13.38);
    b.bar(m, gold, 0, 24.94, 0.81, 24.01, 0.71, 13.31);
    b.drum(m, inkBlue, 0, 26, 0, 2.96, 17.1);
    for (let j = 0; j < 6; j++) b.drum(m, j % 2 ? foam : cyan, 0, 29.41 + j * 0.91, 0, 3.18, 0.61, true);
    b.drum(m, inkBlue, 0, 35.09, 0, 4.88, 1.98);
    b.drum(m, c, 0, 35.14, 0, 5.31, 1.13, true);
    b.drum(m, inkBlue, 0, 20.82, 0, 6.16, 2.62);
    b.drum(m, gold, 0, 20.37, 0, 6.27, 1.08, true);
    b.drum(m, cyan, 0, 16.42, 0, 5.62, 6.51);
    b.drum(m, ice, 0, 18.17, 0, 5.71, 2.81);
    b.drum(m, inkBlue, 0, 12.49, 0, 7.42, 2.14);
    b.drum(m, coral, 0, 12.88, 0, 7.59, 1.32, true);
    b.drum(m, gold, 0, 11.39, 0, 4.61, 0.58);
    b.drum(m, inkBlue, 0, 10.85, 0, 3.01, 0.71);
    bowl(b, at(m, 0, 6.14, 0), 6.32);
    frost.sundae(at(m, 0, 6.16, 0), 6.31, 2.83, cherry);
    b.disc(m, inkBlue, 2.21, 23.5, 6.18, 3.86, 5.12);
    b.disc(m, warm, 2.21, 23.5, 8.47, 3.34, 1.76);
    mills.push(at(m, 2.21, 23.5, 9.31));
    spray.push(at(m, 0, 10.68, 2.66));
    sign(m, -9.14, 18.27, 7.62, 7.21);
    b.bar(m, inkBlue, -9.14, 18.21, 7, 7.71, 9.64, 0.76);
  }
  function lift(d: number) {
    const m = frame(d, 0, 25.82),
      p = sides.map((k) => pt(m, k * 55, 0, 0));
    if (!p.every((q) => free(q, 13))) return;
    for (const q of p) reservations.push({ p: q, r: 13 });
    for (const k of sides) {
      const x = 55 * k,
        leg = at(m, x, -20, 0);
      support(leg, 9.31);
      b.bar(m, inkBlue, x, -10, 0, 5.34, 23.53, 6.21);
      b.bar(m, cherry, x, -9.74, 0.32, 4.21, 22.38, 6.43);
      for (const j of sides) b.bar(m, warm, x + 1.32 * j, -10, 3.52, 0.38, 19, 0.38);
      b.disc(m, inkBlue, x, 0, 0, 4.71, 4.14);
      b.disc(m, coral, x, 0, 0.49, 4.27, 4.39);
      b.dot(m, warm, x, 0, 2.79, 3.18);
      b.dot(m, inkBlue, x, 0, 2.88, 1.64);
      b.dot(m, gold, x, 0, 3, 1.07);
      sign(m, x, -10.43, 3.87, 7.11);
    }
    for (let i = -5; i < 5; i++) {
      const a = i * 11,
        q = a + 11;
      for (const off of [0, 0.61]) {
        b.beam(
          m,
          off ? gold : inkBlue,
          [a, a * a * 0.00125 + off, 0],
          [q, q * q * 0.00125 + off, 0],
          off ? 0.24 : 0.52,
        );
      }
    }
    lifts.push(m);
  }
  function fallsAt(d: number, s: number, bright: boolean) {
    const m = lot(d, s * 47, 24, -5, -s * 1.23);
    if (!m) return;
    const q = at(m, 0, -m.elements[13] - 28, 0);
    const top = m.elements[13] + 43;
    frost.shard(at(q, 0, 0, -7), top + 18, 13, true);
    for (const k of sides) {
      frost.shard(at(q, 12.58 * k, 0, 3), top + 16 + 11 * rng(), 7, true);
      frost.shard(at(q, 9 * k, 0, 9), top + 2, 5, true);
    }
    const drop = at(q, 0, 0, 7);
    frost.pour(drop, top + 2, -2.51, 14, bright);
    for (let i = 0; i < 22; i++) {
      const s = (rng() - 0.5) * 14;
      b.oval(drop, i % 2 ? foam : ice, s, 3 + rng(), 17 + rng() * 2, 2.61, 2.88, 2.44);
    }
    falls.push(at(drop, 0, top, 11.24));
  }
  // The slalom remains open above and at the sides of every lane.
  mill(83, 1, cherry);
  mill(205, -1, blue);
  mill(290, 1, cherry);
  mill(503, 1, coral);
  mill(706, -1, cherry);
  mill(968, -1, blue);
  mill(1341, 1, cherry);
  const crossing = frame(flight.start + 48, 0, 0);
  crossing.elements[13] = -11.54;
  mountain(crossing, 27.74, 20.41, -1);
  for (const d of [405, 623, 751, 1017, 1292, 1433]) lift(d);
  for (const [d, s] of [
    [30, -1],
    [141, 1],
    [249, 1],
    [384, -1],
    [546, -1],
    [667, 1],
    [854, 1],
    [998, 1],
    [1138, 1],
    [1231, 1],
    [1411, -1],
  ])
    scarlet(d, s, 10.46);
  for (const [d, s] of [
    [112, -1],
    [182, 1],
    [328, -1],
    [456, -1],
    [581, 1],
    [739, 1],
    [847, -1],
    [912, 1],
    [1066, 1],
    [1190, 1],
    [1396, 1],
  ])
    fallsAt(d, s, d % 3 !== 0 && d !== 112);
  for (let d = 35; d < length; d += 43) {
    if ((d > flight.ramp && d < flight.end + 25) || (d > water.start && d < water.end)) continue;
    for (const k of sides) {
      if (rng() < 0.38) continue;
      pennant(d, k, 7.24 + rng() * 4.07);
    }
  }
  // The divers harvest frozen blood-orange slices just outside the glass.
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1,
      d = water.start + 12 + i * 10.7;
    if (d > water.exitRamp + 1) break;
    const m = roll(frame(d, side * 17.94, 4.21 + 1.7 * Math.sin(i * 3.74), -side * 0.92), side * 0.24);
    if (i % 3 === 1) {
      const diver = at(m, 0, -1.12, 0).scale(vec(0.91, 0.91, 0.91));
      carver(b, diver, coral);
      b.disc(diver, inkBlue, 0, 0, 0, 3.13, 1.52);
      b.disc(diver, gold, 0, 0, 0.26, 2.84, 1.58);
      b.dot(diver, cyan, 0, 0, 1.12, 1.63);
      b.dot(diver, ice, -0.27, 0.36, 1.16, 0.54);
      for (let j = 0; j < 6; j++) {
        const x = 3.1 + Math.sin(i + j) * 0.71;
        b.dot(m, cyan, x, j * 0.78, 0.43, 0.39);
        b.dot(m, foam, x - 0.11, j * 0.78 + 0.16, 0.54, 0.14);
      }
      continue;
    }
    const flesh = i % 3 === 0 ? cherry : coral;
    const r = 3.9 + 0.81 * Math.sin(i);
    b.disc(m, berry, 0, 0, 0, r + 0.53, 0.97);
    b.disc(m, i % 3 === 0 ? coral : lime, 0, 0, 0.18, r + 0.39, 0.98);
    b.disc(m, warm, 0, 0, 0.41, r, 0.74);
    b.dot(m, flesh, 0, 0, 0.84, r - 0.31);
    for (let j = 0; j < 9; j++) {
      const seg = roll(m, (j * tau) / 9);
      b.bar(seg, warm, 0, r * 0.48, 0.88, 0.14, r * 0.96, 0.12);
      b.dot(seg, foam, r * 0.2, r * 0.51, 0.91, 0.094, 0.31);
      b.bar(roll(at(seg, r * 0.29, r * 0.72, 0.9), -0.38), warm, 0, 0, 0, 0.48, 0.12, 0.06);
    }
    b.dot(m, warm, 0, 0, 1, 0.47);
    b.dot(m, foam, 0, 0, 1.05, 0.26);
  }
  // Crystals run from beneath the surface up into a roof above the pump.
  for (let d = water.start - 11; d < water.end + 11; d += 7.37) {
    for (const k of sides) {
      const m = lot(d, k * (24 + rng() * 3), 5.1, -2.51);
      if (!m) continue;
      m.elements[13] = -27;
      frost.shard(m, 34 + rng() * 22, 4.07, false, true);
      frost.shard(at(m, -1.3, 0, 2), 18 + rng() * 17, 2.32, false);
    }
  }
  for (let i = 0; i < 9; i++) {
    const d = water.start + 20 + i * 14;
    if (d > water.exitRamp - 9) break;
    const m = frame(d, 0, 0);
    m.elements[13] = 8.2 + 4 * rng();
    for (const s of sides) {
      const q = roll(at(m, 16.4 * s, 0, 0), s * 0.41);
      b.bar(q, night, 0, 0, 0, 13, 5.3, 13, false);
      b.bar(q, cyan, 0, -1.18, 0, 12.6, 3.25, 12.63, false);
      b.bar(q, ice, 0, -2.38, 0, 12.09, 1.31, 12.51, true);
      for (let j = 0; j < 4; j++) {
        const pillar = roll(at(q, j * 2.51 - 4.5, -2.58, 0), Math.PI);
        frost.shard(pillar, 2 + rng() * 6, 1.22, false);
      }
    }
    b.bar(m, blue, 0, 1.5, 0, 23, 4.11, 14.51, false);
    b.bar(m, i % 2 ? night : blue, 0, -0.24, 0, 22, 2.16, 14.42, false);
    b.bar(m, cyan, 0, -1.42, 0, 22, 0.32, 0.47, true);
  }
  // Broken crests and clear blue fault lines frame the colony.
  for (let d = 0; d < length; d += 12.2) {
    for (const side of sides) {
      const r = 5 + rng() * 12;
      const m = lot(d, side * (22 + 1.34 * r + rng() * 26), 1.31 * r, -28);
      if (!m) continue;
      const h = m.elements[13] + 53 + 22 * rng();
      m.elements[13] = -28;
      frost.shard(m, h, r);
      frost.shard(at(m, 0.44 * r, 0, 0.54 * r), 0.61 * h, r * 0.48, false);
    }
  }
  for (let i = 0; i < 570; i++) {
    const x = rng() * 1086 - 531,
      z = rng() * 964 - 611;
    const r = 14 + rng() * 34;
    const p = vec(x, -27, z);
    if (!free(p, 1.29 * r)) continue;
    const m = pose(x, -27, z, rng() * tau);
    const h = 49 + rng() * 87;
    frost.shard(m, h, r);
    frost.shard(at(m, 0.51 * r, 0, r * 0.53), h * 0.79, r * 0.53);
    reservations.push({ p, r: r * 0.51 });
  }
  // Two rivulets join in a bend beneath the glide. Vary the width of
  // the white crest as the syrup pours away from the high ledge.
  const river = (t: number, w: number) =>
    vec(100 - 335 * t, -25.37, -262 + 43 * Math.sin(6.74 * t) + w * (1.13 + 0.25 * Math.cos(t * 17)));
  const banks = [-19, -16, -12, -9, -7, 4, 12, 16, 19],
    tones = [berry, cherry, coral, warm, coral, cherry, 0xff5588, berry];
  for (let i = 0; i < 48; i++)
    for (let j = 0; j < tones.length; j++) {
      const t = i / 48,
        u = (i + 1) / 48,
        x = banks[j],
        z = banks[j + 1];
      frost.quad(river(t, x), river(t, z), river(u, z), river(u, x), tones[j]);
    }
  frost.install(scene);
  const bulk = new T.Mesh(b.finish(), material);
  bulk.name = "Kakigori foundry";
  scene.add(bulk);
  bakeStatic(scene, flags, "Shaved ice pennants");
  const wheels = movingFleet(scene, material, crank(), "Cranks", mills.length);
  const operators = movingFleet(scene, material, runner(), "Mill runners", mills.length);
  const gondolas = movingFleet(scene, material, spoon(), "Spoon crews", lifts.length);
  const flake = new Works();
  flake.shape(new T.Matrix4(), new T.OctahedronGeometry(1), foam, 0, 0, 0, 0.83, 1, 0.67, false);
  const chips = movingFleet(
    scene,
    material,
    flake.finish(),
    "Fresh shavings",
    spray.length * 18 + falls.length * 24,
  );
  const scale = new T.Vector3();
  let t = 0;
  const tick = (dt: number, _p: T.Vector3, _seconds?: number, _lap?: number) => {
    t += dt;
    for (let i = 0; i < mills.length; i++) {
      const a = i * 2.15 + t * 1.23;
      wheels.poses[i].makeRotationZ(a).premultiply(mills[i]);
      operators.poses[i]
        .makeRotationZ(0.21 * Math.sin(a))
        .setPosition(-5.92 * Math.sin(a), 5.92 * Math.cos(a), 3.45)
        .premultiply(mills[i]);
    }
    for (let i = 0; i < lifts.length; i++) {
      const a = t * 0.29 + i * 1.43,
        x = 33.75 * Math.sin(a);
      gondolas.poses[i]
        .makeRotationZ(0.085 * Math.cos(2.1 * a))
        .setPosition(x, x * x * 0.00125, 0)
        .premultiply(lifts[i]);
    }
    for (let i = 0; i < chips.poses.length; i++) {
      const k = i - spray.length * 18;
      const f = k < 0 ? spray[Math.floor(i / 18)] : falls[Math.floor(k / 24)];
      const u = (t * (k < 0 ? 1.08 : 0.55) + i * 0.618) % 1;
      const x = Math.sin(i * 1.44) * (k < 0 ? 3 : 6.51);
      const y = -u * (k < 0 ? 4.21 : f.elements[13] + 23);
      const radius = (k < 0 ? 0.68 : 1.23) * Math.min(1, 10 * Math.sin(Math.PI * u));
      chips.poses[i]
        .makeRotationZ(i + t * 2.72)
        .scale(scale.setScalar(radius))
        .setPosition(x, y, 1.29 * Math.sin(i * 2.23))
        .premultiply(f);
    }
  };
  tick(0, points[0]);
  return tick;
}
