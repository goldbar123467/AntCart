import * as T from "three";
import { Batch, pose } from "./alleyGeometry";
import type { Signs } from "./alleySigns";
import { curve, cutIn, laneHeight, routeLength, trackId, width } from "./course";
import { forkCenter, entryLine } from "../game/simulation/junction";

// The centre of the service lane and the actual branch boundary from chooseDeck.
// Distances here are offsets from the split. Negative values precede the decision.
const length = routeLength(),
  split = cutIn * length;
const cyan = 0x27f3ff,
  navy = 0x110e25,
  ivory = 0xfffae0;
const arrowStart = { tokyo: -82, roof: -76, metro: -54, yuzu: -70, onsen: -78, press: -72, ice: -69, loom: -76, tilt: -70, maki: -76 }[trackId];
export const branchCues = {
  split,
  center: forkCenter,
  threshold: entryLine,
  start: split + arrowStart,
  board: split + { tokyo: -58, roof: -53, metro: -42, yuzu: -44, onsen: -56, press: -48, ice: -52, loom: -55, tilt: -50, maki: -52 }[trackId],
};

/** Project a painted strip onto the actual bank and grade at each edge.
 * A single rotated plane would disappear under the inside of Roof's turn. */
function mark(
  batch: Batch,
  color: number,
  x: number,
  d: number,
  x2: number,
  d2: number,
  w: number,
  h = 0.157,
) {
  const len = Math.hypot(x2 - x, d2 - d);
  const dx = (w * 0.5 * (d2 - d)) / len,
    dd = (-w * 0.5 * (x2 - x)) / len;
  const n = Math.max(1, Math.ceil(len / 1.35)),
    pos: number[] = [],
    idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    for (const s of [-1, 1]) {
      const lane = T.MathUtils.lerp(x, x2, i / n) + dx * s;
      const t = (split + T.MathUtils.lerp(d, d2, i / n) + dd * s) / length;
      const origin = curve.getPointAt(t),
        f = curve.getTangentAt(t);
      pos.push(origin.x - lane * f.z, laneHeight(t, lane) + h, origin.z + lane * f.x);
    }
    const j = i * 2;
    if (i < n) idx.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  batch.append(g, new T.Matrix4(), new T.Color(color), true);
}

function shortcutText() {
  const el = document.createElement("canvas");
  el.width = 432;
  el.height = 104;
  const c = el.getContext("2d")!;
  c.fillStyle = "#31f4fa";
  c.fillRect(0, 0, 432, 104);
  c.font = 'italic 900 93px "Barlow Condensed", sans-serif';
  c.fillStyle = "#090b25";
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.fillText("SHORTCUT", 211, 51, 402);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function paintBranch(batch: Batch, signs: Signs, card: T.Texture) {
  const { center, threshold, board } = branchCues;
  const outside = center * 2 - threshold;
  for (const lane of [outside, threshold]) {
    for (let d = arrowStart; d < -0.5; d += 3) {
      const end = Math.min(0, d + (d < -19 ? 1.95 : 2.55));
      mark(batch, cyan, lane, d, lane, end, lane === threshold ? 0.23 : 0.14);
    }
  }
  // One large bent turn arrow before the existing six chevrons.
  const at = trackId === "roof" ? -54 : trackId === "metro" ? -47 : arrowStart + 10;
  const sweeps = [
    [-6.15, at - 8, -6.15, at - 4.7],
    [-6.15, at - 4.84, -8.88, at - 0.32],
    [-9.07, at - 4.18, -9.07, at],
    [-9.07, at, -6.18, at - 1.11],
  ];
  for (const [color, w, h] of [
    [navy, 1.19, 0.16],
    [cyan, 0.69, 0.177],
  ]) {
    for (const [a, b, c, d] of sweeps) mark(batch, color, a, b, c, d, w, h);
  }
  // A short crossbar marks the sample where the kart commits to the cut.
  mark(batch, cyan, outside, 0, threshold, 0, 0.31);
  for (let k = 0; k < 3; k++)
    mark(batch, ivory, threshold - 0.52 - k * 0.76, -1.03, threshold - 0.91 - k * 0.76, -0.27, 0.27);
  // Keep the district ticket on the left shoulder. A matching ticket is
  // repeated on the branch, visible from the split before the main road bends.
  const t = board / length,
    p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  const lane = -width * 0.5 - 0.12,
    y = laneHeight(t, lane);
  const m = pose(p.x - lane * f.z, y, p.z + lane * f.x, Math.atan2(-f.x, -f.z));
  const unit = new T.BoxGeometry();
  function block(
    frame: T.Matrix4,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    lit = false,
  ) {
    batch.append(
      unit,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(frame),
      new T.Color(c),
      lit,
    );
  }
  // Allow for bank beneath the full overhang as well as the post foot.
  const slopeRise = Math.max(0, laneHeight(t, lane + 6.4) - y);
  const level = (trackId === "metro" ? 8.75 : 7.64) + slopeRise;
  block(m, 0, level * 0.5 - 0.28, 0, 0.57, level + 1.74, 0.64, navy);
  block(m, 0, level * 0.5, 0.34, 0.17, level * 0.74, 0.08, cyan, true);
  const face = m.clone().multiply(pose(2.19, level, 0.57, 0.14));
  block(face, 0, 0, 0, 8.3, 3.12, 0.41, navy);
  block(face, -2.63, 0, 0.21, 2.69, 2.71, 0.14, navy);
  const arrow = face
    .clone()
    .multiply(pose(-2.64, -0.02, 0.36))
    .multiply(new T.Matrix4().makeRotationZ(0.71));
  block(arrow, 0, 0, 0, 0.39, 2.47, 0.11, cyan, true);
  for (const s of [-1, 1]) {
    const head = arrow
      .clone()
      .multiply(pose(s * 0.48, 0.63, 0))
      .multiply(new T.Matrix4().makeRotationZ(0.74 * s));
    block(head, 0, 0, 0, 0.44, 1.63, 0.1, cyan, true);
  }
  signs.add(card, face, 1.33, 0.7, 0.23, 5.18, 1.25);
  signs.add(shortcutText(), face, 1.33, -0.72, 0.23, 5.18, 1.25);
}
