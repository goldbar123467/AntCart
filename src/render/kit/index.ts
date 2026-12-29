import * as T from "three";
import { cones, currents, islandHalf, islands, kickers } from "../course";
import { ahead, bare, corners, lap, mod, mouthNear, onRoad, paint, snug, spot } from "./ground";
import { Mold } from "./mold";
import { currentEdges, kicker, movingRoad } from "./motion";
import { INK } from "./props";
import { dressRun, stand, type Run } from "./rails";
import { CREAM, cornerSigns, css, forkSigns, print, type Molds, type Pin } from "./signs";
import type { KitStyle } from "./style";
import { roadWear } from "./wear";

export type { KitStyle, Run };
const lapText = (laps?: readonly number[]) => (!laps || laps.length === 3 ? "" : laps.join(","));

/** Medians: a board on the nose that says "either side", hatching on the way
 * in, and the circuit's own things along the top. */
function dressIslands(style: KitStyle, molds: Molds, pin: Pin) {
  const either = print(256, 320, (c) => {
    c.fillStyle = css(INK);
    c.fill(new Path2D("M128 0L256 90V320H0V90Z"));
    [style.accent[0], CREAM, style.accent[1]].forEach((dye, i) => {
      c.fillStyle = css(dye);
      for (const s of [-1, 1]) {
        c.save();
        c.translate(128, 132 + i * 64);
        c.scale(s, 1);
        c.fill(new Path2D("M8-30H62L108 0L62 30H8L52 0Z"));
        c.restore();
      }
    });
  });
  for (const m of islands) {
    const laps = lapText(m.laps),
      mold = molds(laps),
      length = mod(m.end - m.start);
    // Stripes that part to either side in front of the nose. They point at the
    // driver, so nobody takes them for boost arrows.
    for (let i = 0; i < 7; i++) {
      const w = 0.4 + (m.half * (6 - i)) / 7,
        d = m.start - 1 - i * 2.4 - w;
      if (bare(d)) continue;
      for (const s of [-1, 1]) {
        const p = [spot(d + 0.9, m.lane, 0.115), spot(d, m.lane, 0.115), spot(d + w, m.lane + s * w, 0.115), spot(d + w + 0.9, m.lane + s * w, 0.115)];
        if (s < 0) p.reverse();
        mold.quad(p[0], p[1], p[2], p[3], i % 2 ? CREAM : style.accent[0], "lit");
      }
    }
    const nose = m.start + length * 0.1,
      s = onRoad(nose),
      wide = Math.max(1.2, 1.84 * islandHalf(m, nose));
    pin(either, new T.Matrix4().makeRotationY(Math.atan2(-s.ahead.x, -s.ahead.z)).setPosition(s.at(m.lane, 0.5 + wide * 0.72)), wide, wide * 1.25, laps, true);
    const first = nose + 2.4,
      last = m.start + length * 0.9,
      n = Math.max(1, Math.floor((last - first) / 3.2));
    for (let i = 0; i <= n; i++) {
      const d = first + ((last - first) * i) / n;
      const size = Math.min(1.25, islandHalf(m, d) / 1.15);
      style.totems[i % style.totems.length](mold, stand(onRoad(d), m.lane, 0.55, 1).scale(new T.Vector3(size, size, size)), i);
    }
  }
}
/** The circuit's emblem, stencilled where the road has nothing else to say. */
function stencils(style: KitStyle, into: T.Group) {
  const map = print(256, 256, (c) => {
    c.fillStyle = c.strokeStyle = css(style.stencil.dye);
    c.lineJoin = c.lineCap = "round";
    c.translate(128, 128);
    style.stencil.draw(c);
  });
  const paintwork = new T.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, side: T.DoubleSide });
  const quiet = (d: number) =>
    !bare(d) &&
    !bare(d + 12) &&
    !mouthNear(d, 46) &&
    !islands.some((m) => ahead(m.start - 28, d) > 0 && ahead(d, m.end + 8) > 0) &&
    !currents.some((c) => ahead(c.start - 8, d) > 0 && ahead(d, c.end + 8) > 0) &&
    !kickers.some((k) => Math.abs(ahead(k.at, d)) < 24) &&
    !corners.some((c) => c.radius < 40 && ahead(c.start - 24, d) > 0 && ahead(d, c.end) > 0);
  for (let d = 48, last = -200; d < lap - 30; d += 6) {
    if (d - last < 95 || !quiet(d)) continue;
    last = d;
    const g = new T.PlaneGeometry(6.4, 9, 4, 5),
      { position } = g.attributes,
      lane = (paint(d, -1) + paint(d, 1)) / 2;
    for (let i = 0; i < position.count; i++) position.setXYZ(i, ...spot(d + position.getY(i), lane + position.getX(i), 0.1).toArray());
    into.add(new T.Mesh(g, paintwork));
  }
}
/** A big bent arrow on the road where a tight corner begins. */
function turnIn(mold: Mold, dye: number, d: number, way: number) {
  const size = 1 - 0.36 * snug(d);
  for (const [grow, y, tint] of [
    [0.2, 0.112, INK],
    [0, 0.12, dye],
  ])
    for (const outline of [
      [[-4 - grow, -1.6 - grow], [-4 - grow, -0.5 + grow], [1.6, -0.5 + grow], [2.7 + grow, -1.6 - grow]],
      [[1.6 - grow, -1], [1.6 - grow, 1.1], [2.7 + grow, 1.1], [2.7 + grow, -1.6 - grow]],
      [[0.2 - grow * 1.6, 1 - grow], [2.15, 3 + grow * 1.8], [2.15, 3 + grow * 1.8], [4.1 + grow * 1.6, 1 - grow]],
    ]) {
      const p = outline.map(([a, r]) => spot(d + a * size, way * (1.2 + r) * size, y));
      if (way < 0) p.reverse();
      mold.quad(p[0], p[1], p[2], p[3], tint, "lit");
    }
}

/** Dresses the bare road from Blender with one circuit's own things. The runs
 * come from the "Kit" node of its GLB. Everything lands in `into`, flat
 * coloured and ready to be merged. Pieces for some laps sit in a group of their
 * own with `userData.laps`. */
export function dressRoad(style: KitStyle, runs: Run[], into: T.Group) {
  const layers = new Map<string, { group: T.Group; mold: Mold }>();
  const layer = (laps: string) => {
    let l = layers.get(laps);
    if (!l) {
      const group = new T.Group();
      if (laps) group.userData.laps = laps;
      into.add(group);
      layers.set(laps, (l = { group, mold: new Mold() }));
    }
    return l;
  };
  const molds: Molds = (laps) => layer(laps).mold;
  const pin: Pin = (map, at, w, h, laps = "", twoFaced = false) => {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, side: twoFaced ? T.DoubleSide : T.FrontSide }),
    );
    mesh.applyMatrix4(at);
    layer(laps).group.add(mesh);
  };
  // Cups and cans are many and small. They rest while they are far away.
  const props = new Mold();
  for (const run of runs) dressRun(molds(run[4]), style, run, run[4] ? undefined : props);
  forkSigns(style, runs, molds, pin);
  cornerSigns(style, molds(""), pin);
  dressIslands(style, molds, pin);
  cones.forEach((c, i) => style.hazard(molds(lapText(c.laps)), stand(onRoad(c.distance), c.lane, 0.06, 1), i));
  for (const c of corners) if (c.radius < 34 && !bare(c.start - 14)) turnIn(molds(""), style.accent[1], c.start - 9, c.way);
  stencils(style, into);
  kickers.forEach((k) => kicker(molds(lapText(k.laps)), style, k));
  currents.forEach((c) => currentEdges(molds(lapText(c.laps)), c));
  for (const { group, mold } of layers.values()) if (!mold.empty) group.add(mold.finish());
  if (!props.empty) {
    const mesh = props.finish();
    mesh.userData.reach = 115;
    into.add(mesh);
  }
  into.updateMatrixWorld(true);
}
export { movingRoad, roadWear };
