import * as T from "three";
import { currents, kickers } from "../course";
import { inkPaint } from "../toon";
import { mod, paint, spot } from "./ground";
import type { Mold } from "./mold";
import { INK } from "./props";
import { CREAM, css, print } from "./signs";
import type { KitStyle } from "./style";

// One arrow is this many metres of road, both ways.
const TILE = 5;
// The same three signals on every circuit: green helps, red fights you, yellow
// shoves you aside.
const HELPS = 0x7dff8a,
  FIGHTS = 0xff4a3d,
  SHOVES = 0xffd21c;

/** Conveyors, rivers and wind: road that slides under the kart. The print runs
 * the way the road pushes, at the speed it pushes. */
export function movingRoad(style: KitStyle, road: T.Group) {
  const belts = currents.map((c) => {
    const across = c.across ?? 0,
      speed = Math.hypot(c.along, across),
      [fx, fz] = [c.along / speed, across / speed];
    const signal = Math.abs(across) > Math.abs(c.along) ? SHOVES : c.along > 0 ? HELPS : FIGHTS;
    const map = print(256, 256, (g) => {
      style.flow(g);
      const arrow = new Path2D("M128 34L226 132V202L128 104L30 202V132Z");
      g.lineJoin = "round";
      g.lineWidth = 22;
      g.strokeStyle = css(INK);
      g.stroke(arrow);
      g.fillStyle = css(signal);
      g.fill(arrow);
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    const length = mod(c.end - c.start),
      n = Math.max(2, Math.ceil(length / 1.8)),
      cols = 5;
    const position: number[] = [],
      uv: number[] = [],
      index: number[] = [];
    // Shift the print so that whole arrows fit between the edges of a belt.
    const wide = (d: number) => [Math.max(c.from ?? -99, paint(d, -1) + 0.4), Math.min(c.to ?? 99, paint(d, 1) - 0.4)];
    const [l, r] = wide(c.start + length / 2),
      lanes = Math.max(1, Math.round((r - l) / TILE)),
      scale = lanes / (r - l),
      middle = (l + r) / 2;
    for (let i = 0; i <= n; i++) {
      const s = (length * i) / n,
        d = c.start + s,
        [a, b] = wide(d);
      for (let j = 0; j <= cols; j++) {
        const lane = a + ((b - a) * j) / cols,
          side = lane - middle;
        position.push(...spot(d, lane, 0.09).toArray());
        uv.push((side * fx - s * fz) * scale + lanes / 2, (s * fx + side * fz) / TILE);
        if (i && j) {
          const q = i * (cols + 1) + j;
          index.push(q - cols - 2, q - cols - 1, q, q - cols - 2, q, q - 1);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    const face = inkPaint(0xffffff);
    face.map = map;
    face.side = T.DoubleSide;
    const mesh = new T.Mesh(g, face);
    mesh.name = "Current";
    mesh.receiveShadow = true;
    if (c.laps && c.laps.length < 3) mesh.userData.laps = c.laps.join(",");
    road.add(mesh);
    return { map, rate: speed / TILE };
  });
  return (time: number) => {
    for (const { map, rate } of belts) map.offset.y = -(time * rate) % 1;
  };
}
/** Raised sides and rollers at both ends of a moving stretch. */
export function currentEdges(mold: Mold, c: (typeof currents)[number]) {
  const length = mod(c.end - c.start),
    n = Math.max(2, Math.ceil(length / 1.8));
  const signal = Math.abs(c.across ?? 0) > Math.abs(c.along) ? SHOVES : c.along > 0 ? HELPS : FIGHTS;
  const lane = (d: number, side: number) => (side < 0 ? Math.max(c.from ?? -99, paint(d, -1) + 0.4) : Math.min(c.to ?? 99, paint(d, 1) - 0.4));
  for (const side of [-1, 1])
    for (let i = 0; i < n; i++) {
      const [a, b] = [c.start + (length * i) / n, c.start + (length * (i + 1)) / n];
      const [p, q] = [lane(a, side), lane(b, side)];
      const strip = (x0: number, y0: number, x1: number, y1: number, dye: number) => {
        const k = [spot(a, p + x0, y0), spot(a, p + x1, y1), spot(b, q + x1, y1), spot(b, q + x0, y0)];
        mold.quad(k[0], k[1], k[2], k[3], dye, "lit");
      };
      strip(-0.24, 0.1, -0.12, 0.17, INK);
      strip(-0.12, 0.17, 0.12, 0.17, i % 2 ? signal : CREAM);
      strip(0.12, 0.17, 0.24, 0.1, INK);
    }
  for (const d of [c.start, c.end])
    for (const [from, to, y, dye] of [
      [-0.55, 0.55, 0.12, INK],
      [-0.2, 0.2, 0.135, signal],
    ])
      mold.quad(spot(d + from, lane(d, -1), y), spot(d + from, lane(d, 1), y), spot(d + to, lane(d, 1), y), spot(d + to, lane(d, -1), y), dye, "lit");
}

/** A trick ramp: a wedge on the road that rises over five metres. Its slope is
 * one bright field with dark arrows, and a run of the same arrows leads up to
 * it, so that it reads from far away and never looks like a wall. */
export function kicker(mold: Mold, style: KitStyle, k: (typeof kickers)[number]) {
  const LONG = 5,
    top = 0.16 * k.up,
    [bright, second] = style.accent,
    { face, rim, side: cheek, arrow: mark } = style.kicker ?? { face: bright, rim: CREAM, side: second, arrow: INK };
  const at = (u: number, x: number, lift = 0.07) => spot(k.at - LONG * (1 - u), k.lane + x, top * u * u + lift);
  const steps = 6,
    { half } = k;
  for (let i = 0; i < steps; i++) {
    const [u, w] = [i / steps, (i + 1) / steps];
    mold.quad(at(u, -half), at(u, half), at(w, half), at(w, -half), face, "lit");
    for (const s of [-1, 1]) {
      // Striped cheeks, and a cream line along both edges of the slope.
      const foot = (v: number) => spot(k.at - LONG * (1 - v), k.lane + s * half, 0);
      const side = [foot(u), foot(w), at(w, s * half), at(u, s * half)];
      if (s < 0) side.reverse();
      mold.quad(side[0], side[1], side[2], side[3], i % 2 ? cheek : INK, "rail");
      // The rim stands up a little, as on a tray.
      const [l, r] = s < 0 ? [-half, 0.34 - half] : [half - 0.34, half];
      mold.quad(at(u, l, 0.17), at(u, r, 0.17), at(w, r, 0.17), at(w, l, 0.17), rim, "lit");
      const lip = s < 0 ? r : l;
      const wall = [at(u, lip, 0.07), at(u, lip, 0.17), at(w, lip, 0.17), at(w, lip, 0.07)];
      if (s < 0) wall.reverse();
      mold.quad(wall[0], wall[1], wall[2], wall[3], INK, "lit");
    }
  }
  const back = (x: number, y: number) => spot(k.at + 0.02, k.lane + x, y);
  const n = Math.max(2, Math.round(half * 1.6));
  for (let j = 0; j < n; j++) {
    const [a, b] = [half * ((2 * j) / n - 1), half * ((2 * (j + 1)) / n - 1)];
    mold.quad(back(b, 0), back(a, 0), back(a, top + 0.07), back(b, top + 0.07), j % 2 ? cheek : INK, "lit");
  }
  // The lip glows over the edge of the slope.
  mold.quad(at(0.92, -half, 0.12), at(0.92, half, 0.12), at(1, half, 0.18), at(1, -half, 0.18), rim, "lit");
  mold.quad(at(0, -half, 0.1), at(0, half, 0.1), at(0.06, half, 0.12), at(0.06, -half, 0.12), rim, "lit");
  const arrow = (point: (u: number, x: number) => T.Vector3, u: number, long: number, w: number, dye: number) => {
    for (const s of [-1, 1]) {
      const p = [point(u + long, 0), point(u + long * 0.42, 0), point(u, s * w), point(u + long * 0.58, s * w)];
      if (s < 0) p.reverse();
      mold.quad(p[0], p[1], p[2], p[3], dye, "lit");
    }
  };
  const w = Math.min(half - 0.7, 2.4);
  for (const u of [0.1, 0.38, 0.66]) arrow((v, x) => at(Math.min(1, v), x, 0.1), u, 0.24, w, mark);
  for (let i = 0; i < 4; i++) {
    const d = k.at - LONG - 3.4 - i * 3.4;
    for (const [grow, y, dye] of [
      [0.16, 0.112, INK],
      [0, 0.12, bright],
    ])
      arrow((v, x) => spot(d + v, k.lane + x, y), -grow, 1.9 + 2 * grow, w * 0.72 + grow, dye);
  }
}
