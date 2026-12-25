import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import type { Signs } from "./alleySigns";
import {
  curve,
  cutIn,
  cutLength,
  flight,
  highLanding,
  laneHeight,
  laneTilt,
  routeLength,
  shortcutPoint,
  trackId,
  water,
  width,
} from "./course";

/** These are the same local coordinates as the service and main decks.
 * Local +X is the driver's right. Distances, heights and offsets are metres. */
const length = routeLength(),
  cyan = 0x2df2f7,
  gold = 0xffcf36,
  ink = 0x120f28,
  steel = 0x4a4568;
const pt = (m: T.Matrix4, x: number, y: number, z: number) => new T.Vector3(x, y, z).applyMatrix4(m);
const sides = [-1, 1];
const unit = new T.BoxGeometry();
const roadMark = new T.PlaneGeometry().rotateX(-Math.PI / 2);
const punch = new T.PlaneGeometry();
const drum = new T.CylinderGeometry(1, 1, 1, 12);
const taper = new T.CylinderGeometry(0.51, 1, 1, 12);

const roll = (a: number) => new T.Matrix4().makeRotationZ(a);

function expressFrame(u: number, grade = false) {
  const p = shortcutPoint(u);
  const f = shortcutPoint(u + 0.002).sub(shortcutPoint(u - 0.002));
  const m = pose(p.x, p.y, p.z, Math.atan2(-f.x, -f.z));
  return grade ? m.multiply(new T.Matrix4().makeRotationX(Math.atan2(f.y, Math.hypot(f.x, f.z)))) : m;
}
function mainFrame(d: number, lane = 0, grade = false) {
  const t = d / length,
    p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  const m = pose(p.x - lane * f.z, laneHeight(t, lane), p.z + lane * f.x, Math.atan2(-f.x, -f.z));
  if (grade) {
    const delta = laneHeight(t + 0.3 / length, lane) - laneHeight(t - 0.3 / length, lane);
    m.multiply(new T.Matrix4().makeRotationX(Math.atan2(delta, 0.6))).multiply(roll(laneTilt(t, lane)));
  }
  return m;
}
function printTicket() {
  const el = document.createElement("canvas");
  el.width = 608;
  el.height = 148;
  const c = el.getContext("2d")!;
  const metro = trackId === "metro";
  const label = { tokyo: "SUSHI", roof: "STEREO", metro: "TRANSFER" }[trackId];
  const number = { tokyo: "01", roof: "02", metro: "03" }[trackId];
  c.fillStyle = metro ? "#ffcd60" : "#181329";
  c.fillRect(0, 0, 608, 148);
  c.fillStyle = metro ? "#332133" : "#3ffbff";
  c.fillRect(0, 0, 124, 148);
  c.font = 'italic 900 100px "Barlow Condensed", sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = metro ? "#ffcd60" : "#181329";
  c.fillText(number, 60, 68, 109);
  c.fillStyle = metro ? "#221933" : "#fffaeb";
  c.fillText(label, 323, 68, 343);
  for (let i = 0; i < 15; i++) c.fillRect(522 + i * 5, 16, i % 3 === 0 ? 4 : 2, 116);
  for (let i = 0; i < 8; i++) c.clearRect(125, 4 + i * 18, 4, 9);
  if (metro) {
    c.globalCompositeOperation = "destination-out";
    for (const x of [0, 607]) {
      c.beginPath();
      c.arc(x, 74, 14, 0, Math.PI * 2);
      c.fill();
    }
  }
  const texture = new T.CanvasTexture(el);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

/** Built once into the same ink and sign buffers as the surrounding district. */
export function buildExpress(batch: Batch, signs: Signs) {
  const card = printTicket();
  function solid(
    m: T.Matrix4,
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    lit = false,
    g: T.BufferGeometry = unit,
  ) {
    const transform = new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m);
    batch.append(g, transform, new T.Color(col), lit);
  }
  function bar(m: T.Matrix4, col: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    solid(m, col, x, y, z, w, h, d, true);
  }
  function shaft(
    m: T.Matrix4,
    col: number,
    x: number,
    y: number,
    r: number,
    h: number,
    lit = false,
    g = drum,
  ) {
    solid(m, col, x, y, 0, r, h, r, lit, g);
  }
  function bridgeLabel(u: number, level: number) {
    const m = expressFrame(u).multiply(pose(0, 0, 1.38));
    solid(m, ink, 0, level, 0, 10.28, 2.76, 0.65);
    signs.add(card, m, 0, level, 0.34, 9.94, 2.42);
    bar(m, cyan, 0, level - 1.35, 0.33, 10.24, 0.11, 0.21);
  }
  // The two narrow traces appear in the left lane before the commit point.
  // Continue along the cut, switching to asymmetric merge arrows on exit.
  const split = cutIn * length;
  for (let d = split - 48; d < split; d += 2) {
    for (const lane of [-10.43, -4.76]) {
      const m = mainFrame(d, lane, true);
      solid(m, cyan, 0, 0.149, 0, 0.142, 1, 1.48, true, roadMark);
    }
  }
  for (let d = 1; d < cutLength - 2; d += 3.6) {
    const m = expressFrame(d / cutLength, true);
    for (const s of sides) solid(m, cyan, s * 3.37, 0.137, 0, 0.176, 1, 2.5, true, roadMark);
    if (d > cutLength - 31 && d < cutLength - 4) {
      const arrow = m.clone().multiply(new T.Matrix4().makeRotationY(-0.69));
      for (const s of sides) {
        const tip = arrow.clone().multiply(pose(s * 0.84, 0.166, 0, s * 1.04));
        solid(tip, cyan, 0, 0.022, 0, 0.26, 1, 2.02, true, roadMark);
      }
    }
  }
  // A lit fascia separates the raised landing from the normal route below it.
  const landing = mainFrame(flight.end);
  for (const side of sides) {
    const x = highLanding.lane + side * highLanding.halfWidth;
    signs.add(signs.halo, landing, x, 5.22, 0.36, 3.6, 3.6, 0, gold);
  }
  solid(landing, ink, highLanding.lane, 5.04, -0.18, 8.12, 0.48, 0.55);
  for (let i = 0; i < 9; i++)
    bar(landing, gold, highLanding.lane + (i - 4) * 0.89, 5.02, 0.13, 0.62, 0.27, 0.13);

  // One repeated water symbol across all districts, lined up with the edge of
  // the pool. Its silhouette remains visible when the corner is in shadow.
  const portal = mainFrame(water.start - 3);
  const edge = width * 0.5;
  const warning = { tokyo: 0xff7543, roof: 0xff2881, metro: 0xffaf43 }[trackId];
  solid(portal, ink, 0, 8.09, 0, width + 2.2, 2.77, 1.88);
  bar(portal, cyan, 0, 6.79, 1, width + 0.83, 0.167, 0.19);
  for (const s of sides) {
    const x = s * (edge + 0.16);
    solid(portal, steel, x, 3.03, 0, 1.37, 11.26, 2.14);
    bar(portal, cyan, x - s * 0.29, 4.27, 1.22, 0.24, 8.36, 0.25);
    for (let j = 0; j < 7; j++) {
      bar(
        portal,
        j < 2 ? cyan : warning,
        x + s * 0.19,
        2.39 + j * 0.87,
        1.18,
        j % 2 ? 0.36 : 0.64,
        0.26,
        0.19,
      );
    }
    signs.add(signs.halo, portal, x, 3.17, 1.43, 4.5, 7.48, 0, cyan);
    const hx = s * (edge - 3.84);
    for (let i = 0; i < 5; i++) {
      const stripe = portal
        .clone()
        .multiply(pose(hx + s * 1.12 * (i - 2), 8.14, 1))
        .multiply(roll(-s * 0.48));
      bar(stripe, warning, 0, 0, 0, 0.49, 1.74, 0.23);
    }
    // Downward arrow on the inside of each depth gauge.
    for (let layer = 0; layer < 2; layer++)
      for (const side of sides) {
        const fin = portal
          .clone()
          .multiply(pose(x - s * 1.63 + side * 0.45, 4.93 + layer * 1.18, 0.37))
          .multiply(roll(side * 0.57));
        solid(fin, ink, 0, 0, 0, 1.62, 0.81, 1);
        bar(fin, cyan, 0, 0, 0.54, 1.24, 0.35, 0.17);
      }
    const valve = portal
      .clone()
      .multiply(pose(x, 8.53, 1.47))
      .multiply(new T.Matrix4().makeRotationX(Math.PI * 0.5));
    shaft(valve, ink, 0, 0, 1.9, 1.21);
    shaft(valve, warning, 0, 0.62, 1.52, 0.26, true);
    shaft(valve, ink, 0, 0.82, 1.22, 0.21);
    for (let k = 0; k < 3; k++) {
      const hand = portal
        .clone()
        .multiply(pose(x, 8.53, 2.43))
        .multiply(roll((k * Math.PI) / 3));
      solid(hand, steel, 0, 0, 0, 2.42, 0.31, 0.26);
    }
    bar(portal, warning, x, 8.53, 2.61, 0.55, 0.55, 0.21);
  }
  for (let i = 0; i < 2; i++)
    for (let j = -3; j < 3; j++) {
      const wave = portal
        .clone()
        .multiply(pose((j + 0.5) * 1.53, 7.76 + i * 0.82, 1.05))
        .multiply(roll((j % 2 ? 1 : -1) * 0.35));
      bar(wave, cyan, 0, 0, 0, 1.78, 0.36, 0.27);
    }

  if (trackId === "tokyo") {
    // Bamboo takeaway tongs span the market conveyor. Stagger them so
    // the tower and the elevated train remain visible between the pairs.
    for (const u of [0.123, 0.267, 0.54, 0.656]) {
      const m = expressFrame(u);
      for (const s of sides) {
        const chop = m
          .clone()
          .multiply(pose(s * 6.8, -0.5, 0))
          .multiply(roll(s * 0.397));
        solid(chop, 0x742430, 0, 7.24, 0, 0.89, 16, 0.91);
        solid(chop, 0xd94538, 0, 8.42, 0.48, 0.61, 12, 0.11);
        for (const h of [10.4, 13.6, 14.2]) bar(chop, 0xffb640, 0, h, 0.06, 0.94, 0.24, 0.99);
        solid(m, ink, 6.68 * s, -2.14, 0, 2.1, 5.82, 2.1);
        const light = m.clone().multiply(pose(s * 5.02, 5.02, 0.79));
        shaft(light, 0xf63828, 0, 0, 0.83, 2.2, true);
        for (const side of sides) shaft(light, ink, 0, side * 1.16, 0.62, 0.29);
        for (const h of [-0.77, -0.25, 0.25, 0.77]) shaft(light, 0xff9e51, 0, h, 0.846, 0.075, true);
        signs.add(signs.halo, light, 0, 0, 0.94, 6.72, 6.12, 0, 0xff642d);
      }
      solid(m, 0x5f2435, 0, 9.27, 0, 10.75, 0.46, 0.68);
      solid(m, 0x3f364e, 0, -1.32, 0, 15, 0.96, 1.1);
    }
    bridgeLabel(0.123, 9.62);
    bridgeLabel(0.54, 9.62);
    // The charcoal belt and its lit brass guide run through each plate pedestal.
    for (const s of sides) {
      let prev = expressFrame(0.094);
      for (let j = 1; j <= 23; j++) {
        const m = expressFrame(0.094 + j * 0.0249);
        const link = (lane: number, y: number, r: number, c: number, lit = false) =>
          batch.cable(pt(prev, s * lane, y, 0), pt(m, s * lane, y, 0), r, c, lit);
        link(9.24, -0.91, 1.47, 0x221837);
        link(8.51, -0.72, 0.17, 0xff6a37, true);
        link(6.35, -0.94, 0.8, 0x423456);
        if (j % 2 === 0) {
          solid(m, ink, 7.25 * s, -1.41, 0, 8.15, 0.81, 0.86);
          batch.cable(pt(m, 10 * s, -1.48, 0), pt(m, 4.57 * s, -4.03, 0), 0.54, steel);
        }
        prev = m;
      }
    }
    function profile(points: number[][]) {
      const outline = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
      return new T.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
    }
    // Thick black perimeter and two hard value areas on each curved cut face.
    const rice = profile([
      [-3.08, -0.38],
      [-2.91, -0.78],
      [-2.56, -1.02],
      [2.45, -1.02],
      [2.84, -0.87],
      [3.08, -0.53],
      [3.09, 0.37],
      [2.88, 0.84],
      [2.51, 1.03],
      [-2.48, 1.03],
      [-2.9, 0.86],
      [-3.08, 0.52],
    ]);
    const crown = profile([
      [-3.74, -0.16],
      [-3.59, -0.54],
      [-3.31, -0.8],
      [-2.72, -0.81],
      [-2.24, -0.62],
      [2.29, -0.62],
      [2.85, -0.81],
      [3.36, -0.78],
      [3.7, -0.48],
      [3.79, -0.04],
      [3.64, 0.38],
      [3.17, 0.66],
      [1.94, 0.82],
      [-1.99, 0.82],
      [-3.31, 0.56],
      [-3.61, 0.25],
    ]);
    const grain = new T.CircleGeometry(1, 6);
    // Alternating turns of salmon and wrapped tamago on lacquer plates.
    for (const [u, s, egg] of [
      [0.114, -1, 0],
      [0.19, 1, 1],
      [0.246, -1, 1],
      [0.33, 1, 0],
      [0.482, -1, 0],
      [0.59, 1, 0],
      [0.635, -1, 1],
    ]) {
      const m = expressFrame(u);
      const x = s * 9.24;
      solid(m, steel, s * 6.54, -1.5, 0, 7.94, 0.8, 2.74);
      shaft(m, 0x22203e, x, -0.48, 1.93, 1.88);
      shaft(m, 0xa52643, x, 0.48, 4.32, 0.56);
      shaft(m, 0xffb239, x, 0.79, 4.34, 0.11, true);
      shaft(m, 0x22162c, x, 0.97, 4.31, 0.24);
      const rollPlate = m.clone().multiply(pose(x, 1.11, 0, -0.36 * s));
      solid(rollPlate, ink, 0, 1.1, 0, 1.044, 1.13, 3.81, false, rice);
      solid(rollPlate, 0xd99e88, 0, 1.1, 0, 1, 1.02, 3.88, true, rice);
      solid(rollPlate, 0xffefd1, 0, 1.25, 0, 0.98, 0.88, 3.93, true, rice);
      for (const side of sides) {
        for (let j = 0; j < 10; j++) {
          const spot = rollPlate
            .clone()
            .multiply(pose(side * (0.49 + ((j * 1.27) % 2.31)), 0.62 + ((j * 0.47) % 1.01), 2.01))
            .multiply(roll(j * 0.86));
          solid(spot, j % 2 === 0 ? 0xdb9f82 : 0xfffffc, 0, 0, 0, 0.188, 0.084, 1, true, grain);
        }
      }
      solid(rollPlate, ink, 0, 2.69, 0, 1.04, 1.14, 4.16, false, crown);
      solid(rollPlate, egg ? 0xd96a11 : 0xb51936, 0, 2.69, 0, 1, 0.99, 4.2, true, crown);
      solid(rollPlate, egg ? 0xffb719 : 0xff5343, 0, 2.85, 0, 0.975, 0.78, 4.26, true, crown);
      for (const side of sides) {
        const gleam = rollPlate
          .clone()
          .multiply(pose(side * 2.07, 3.27, 2.18))
          .multiply(roll(-side * 0.112));
        solid(gleam, egg ? 0xffed82 : 0xffc78f, 0, 0, 0, 0.99, 0.099, 1, true, grain);
        solid(gleam, 0xfff6cf, 1.19 * side, -0.12, 0, 0.15, 0.086, 1, true, grain);
      }
      if (egg) {
        solid(rollPlate, ink, 0, 1.78, 0, 1.55, 3.69, 4.51);
        for (const edge of [-0.61, 0.61]) bar(rollPlate, 0x45405e, edge, 1.83, 2.27, 0.062, 3.39, 0.06);
        for (let k = 0; k < 3; k++) {
          const stripe = rollPlate
            .clone()
            .multiply(pose(0, 2.13 + k * 0.25, 2.31))
            .multiply(roll(0.32));
          solid(stripe, k === 1 ? 0x5c6075 : 0x393e5c, 0, 0, 0, 0.99, 0.11, 1, true, punch);
        }
        for (const side of sides) {
          const fold = rollPlate
            .clone()
            .multiply(pose(2.02 * side, 2.69, 2.18))
            .multiply(roll(-side * 0.04));
          solid(fold, 0xe97b24, 0, 0, 0, 0.97, 0.097, 1, true, grain);
        }
      } else
        for (let i = -2; i <= 2; i++) {
          const stripe = rollPlate
            .clone()
            .multiply(pose(i * 1.23, 2.79, 2.19))
            .multiply(roll(-0.44));
          solid(stripe, 0xffc8a2, 0, 0, 0, 0.26, 1.23, 1, true, punch);
          solid(stripe, 0xffb08d, 0.24, 0, 0, 0.066, 1.14, 1, true, punch);
          bar(rollPlate, 0xffbc84, i * 1.23 + 0.267, 3.61 - 0.12 * Math.abs(i), 0, 0.22, 0.08, 4.1);
        }
    }
  }
  if (trackId === "roof") {
    // Giant stereo jacks as suspension towers. The sagging leads stay clear
    // of the bridge rim and trace the second bend above the shorter deck.
    const towers = [0.24, 0.487, 0.758];
    for (const u of towers) {
      const m = expressFrame(u);
      solid(m, 0x2c2550, 0, -1.72, 0, 19, 1.63, 3.88);
      for (const s of sides) {
        const x = s * 7.32;
        const paint = s < 0 ? cyan : 0xff2470;
        shaft(m, ink, x, -5, 2.3, 17.8);
        shaft(m, 0x433954, x, 0.82, 2.48, 4.72);
        for (let j = 0; j < 5; j++) shaft(m, ink, x, -1.1 + j * 0.77, 2.58, 0.35);
        shaft(m, paint, x, 3.64, 2.47, 0.84, true);
        shaft(m, ink, x, 4.35, 2.16, 0.86);
        shaft(m, 0xf0a332, x, 11.43, 1.34, 14.11);
        for (const h of [8.44, 13.65, 17.28]) shaft(m, ink, x, h, 1.4, 0.75);
        shaft(m, 0xf9c354, x, 18.91, 1.61, 1.46);
        shaft(m, 0xfaad47, x, 20.54, 1.64, 1.83, false, taper);
        shaft(m, paint, x, 21.62, 0.58, 0.32, true);
        signs.add(signs.halo, m, x, 21.86, 0.62, 6, 6, 0, paint);
        bar(m, paint, x + 1.53 * s, 1.85, 1.93, 0.29, 1.98, 0.24);
      }
      solid(m, 0x211d42, 0, 10.63, 0, 14.36, 0.81, 1.17);
      bar(m, cyan, 0, 10.63, 0.63, 10, 0.21, 0.13);
    }
    bridgeLabel(towers[0], 10.68);
    for (const s of sides) {
      const color = s < 0 ? cyan : 0xff398e;
      for (let span = 1; span < towers.length; span++) {
        const a = towers[span - 1],
          b = towers[span];
        let prev: T.Vector3 | undefined;
        for (let k = 0; k <= 14; k++) {
          const t = k / 14,
            u = T.MathUtils.lerp(a, b, t);
          const m = expressFrame(u);
          const h = 16.3 - 11.82 * 4 * t * (1 - t);
          const p = pt(m, 7.3 * s, h, 0);
          if (prev) {
            batch.cable(prev, p, 0.67, ink);
            prev.y += 0.31;
            batch.cable(prev, p.clone().setY(p.y + 0.31), 0.19, color, true);
          }
          prev = p;
          if (k % 2 === 1) {
            batch.cable(pt(m, 4.31 * s, -0.24, 0), p, 0.16, 0x685e86);
            bar(m, color, s * 4.45, 1.67, 0, 0.18, 2.55, 0.17);
          }
        }
      }
      // Indicator bars are a waveform on the deck edge, independent of audio.
      for (let j = 0; j < 46; j++) {
        const m = expressFrame(0.188 + j * 0.0136, true);
        const h = 0.31 + 1.85 * Math.abs(Math.sin(j * 0.68) * Math.cos(j * 0.34));
        solid(m, ink, s * 4.35, 1.16 + h * 0.5, 0, 0.49, h + 0.33, 0.56);
        bar(m, color, s * 4.08, 1.16 + h * 0.5, 0.29, 0.23, h, 0.18);
      }
    }
  }
  if (trackId === "metro") {
    // A stack of human commuter tickets forms the low express tunnel.
    // Recess the punch cards into the ceiling in three short runs.
    for (const u of [0.213, 0.453, 0.698]) {
      // Scan stubs hang below the tunnel signage, beside the driver's eye line.
      for (const side of sides) {
        const face = expressFrame(u - 0.016)
          .multiply(pose(side * 4.49, 4.15, 0, -side * 0.43))
          .multiply(roll(side * 1.57));
        solid(face, ink, 0, 0, -0.16, 4.37, 1.18, 0.22);
        signs.add(card, face, 0, 0, 0, 4.04, 0.98);
        bar(face, cyan, -2.25, 0, 0, 0.14, 1.22, 0.23);
      }
      for (let k = 0; k < 4; k++) {
        const m = expressFrame(u + k * 0.021, true);
        const offset = 0.72 * Math.sin(k * 1.6);
        solid(m, 0x15142a, offset, 7.62, 0, 11.5, 0.59, 2.86);
        bar(m, 0xe68839, offset, 7.37, 1.46, 10.98, 0.15, 0.18);
        for (const s of sides) {
          solid(m, 0x443246, s * 5.25, 3.11, 0, 0.65, 9.22, 1.32);
          bar(m, k === 0 ? cyan : 0xff9940, s * 4.86, 4.51, 0, 0.21, 4.07, 0.33);
          bar(m, k === 0 ? cyan : 0xffc87a, s * 4.27, 7.28, 0, 1.83, 0.16, 1.29);
        }
        if (k === 0) {
          for (const s of sides) {
            solid(m, ink, s * 4.91, 6.65, 0, 0.56, 2.3, 1.2);
            shaft(m, 0xb16b55, s * 4.91, 6.69, 0.56, 1.68);
          }
          signs.add(card, m, 0, 6.72, 0.95, 9.09, 2.21);
          bar(m, cyan, 0, 5.49, 1, 8.84, 0.12, 0.18);
        }
      }
    }
    // Repeat the punch-hole rhythm on a backlit, perforated fare strip.
    for (let i = 0; i < 42; i++) {
      const m = expressFrame(0.139 + i * 0.0165, true);
      for (const s of sides) {
        const x = s * 4.88;
        solid(m, ink, x, 1.38, 0, 0.21, 0.56, 6.22);
        bar(m, 0xff9840, x - s * 0.13, 1.38, 0, 0.08, 0.39, 5.72);
        const strip = m.clone().multiply(pose(x - s * 0.2, 1.38, 0, -s * Math.PI * 0.5));
        for (let j = -2; j <= 2; j++) solid(strip, ink, j, 0, 0, 0.31, 0.2, 1, true, punch);
      }
    }
  }
}
