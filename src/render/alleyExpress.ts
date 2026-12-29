import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import type { Signs } from "./alleySigns";
import {
  curve,
  cutLength,
  flight,
  highLanding,
  laneHeight,
  laneTilt,
  routeLength,
  forks,
  type Branch,
  trackId,
  water,
  edges,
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

/** A pose on a branch deck, the first one unless told otherwise. */
export function expressFrame(u: number, grade = false, fork: Branch = forks[0]) {
  const p = fork.point(u);
  const f = fork.point(u + 0.002).sub(fork.point(u - 0.002));
  const m = pose(p.x, p.y, p.z, Math.atan2(-f.x, -f.z));
  return grade ? m.multiply(new T.Matrix4().makeRotationX(Math.atan2(f.y, Math.hypot(f.x, f.z)))) : m;
}
export function mainFrame(d: number, lane = 0, grade = false) {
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
  const label = { tokyo: "SUSHI", roof: "STEREO", metro: "TRANSFER", yuzu: "FIZZ", onsen: "REED", press: "FOLD", ice: "CHISEL", loom: "BOBBIN", tilt: "DRAIN", maki: "WASABI" }[trackId];
  const number = { tokyo: "01", roof: "02", metro: "03", yuzu: "04", onsen: "05", press: "06", ice: "07", loom: "08", tilt: "09", maki: "10" }[trackId];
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
  if (highLanding.raised) {
    const landing = mainFrame(flight.end);
    for (const side of sides) {
      const x = highLanding.lane + side * highLanding.halfWidth;
      signs.add(signs.halo, landing, x, 5.22, 0.36, 3.6, 3.6, 0, gold);
    }
    solid(landing, ink, highLanding.lane, 5.04, -0.18, 8.12, 0.48, 0.55);
    for (let i = 0; i < 9; i++)
      bar(landing, gold, highLanding.lane + (i - 4) * 0.89, 5.02, 0.13, 0.62, 0.27, 0.13);
  }

  // One repeated water symbol across all districts, lined up with the edge of
  // the pool. Its silhouette remains visible when the corner is in shadow.
  const portal = mainFrame(water.start - 3);
  // The gate stands on the edges of the road as wide as it is here.
  const { left, right } = edges((water.start - 3) / length);
  const edge = Math.max(left, right);
  const warning = { tokyo: 0xff7543, roof: 0xff2881, metro: 0xffaf43, yuzu: 0xff7622, onsen: 0xff5434, press: 0xff1e79, ice: 0xff276e, loom: 0xffbf1f, tilt: 0xff7b20, maki: 0xc2f439 }[trackId];
  solid(portal, ink, 0, 8.09, 0, 2 * edge + 2.2, 2.77, 1.88);
  bar(portal, cyan, 0, 6.79, 1, 2 * edge + 0.83, 0.167, 0.19);
  for (const s of sides) {
    const x = s * (edge + 2);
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
