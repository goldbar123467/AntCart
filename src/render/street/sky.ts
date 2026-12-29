import * as T from "three";
import { mulberry32 } from "../../game/random";
import { clearance } from "../course";
import type { Railway, StreetPlan } from "./plan";
import type { Tile } from "./sheet";
import { INK, rgb, Skin, times, WHITE, type P3, type RGB } from "./skin";

// What moves far away behind the roofs: the last train on its bridge, cranes
// with a red eye, and the airship of TAB 13 FM, which has all night.

const steel: RGB = [0.07, 0.055, 0.14];
/** A box from corner to corner, in flat tones. */
function block(skin: Skin, [x0, y0, z0]: P3, [x1, y1, z1]: P3, paint: RGB, tile = "plain") {
  const side = (a: P3, b: P3, c: P3, d: P3, k: number) => skin.quad([a, b, c, d], tile, times(paint, k));
  side([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0.85);
  side([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0.75);
  side([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 0.62);
  side([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], 0.62);
  side([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 1);
  side([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0.4);
}
/** A beam between two points, seen from every side. */
function beam(skin: Skin, a: P3, b: P3, wide: number, paint: RGB) {
  for (const [dx, dy, dz] of [[0, wide, 0], [wide, 0, wide]])
    skin.quad([[a[0] - dx, a[1] - dy, a[2] - dz], [b[0] - dx, b[1] - dy, b[2] - dz], [b[0] + dx, b[1] + dy, b[2] + dz], [a[0] + dx, a[1] + dy, a[2] + dz]], "plain", paint);
}

/** A tower crane on the roof of a tall house. */
function crane(skin: Skin, x: number, y: number, z: number, turn: number) {
  const red = rgb(0xff6a3a),
    [c, s] = [Math.cos(turn), Math.sin(turn)],
    at = (a: number, up: number, o = 0): P3 => [x + c * a - s * o, y + up, z + s * a + c * o];
  for (const [a, o] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) beam(skin, at(a, -1, o), at(a, 17, o), 0.34, times(red, 0.80));
  for (let h = 0; h < 16; h += 4) beam(skin, at(-0.8, h, 0.8), at(0.8, h + 4, 0.8), 0.21, times(red, 0.64));
  for (const o of [-0.7, 0.7]) beam(skin, at(-9, 17, o), at(24, 17, o), 0.38, times(red, 0.95));
  beam(skin, at(-9, 18.6), at(23, 18.4), 0.34, times(red, 0.80));
  for (let a = -8; a < 23; a += 3) beam(skin, at(a, 17), at(a + 1.5, 18.5), 0.21, times(red, 0.67));
  beam(skin, at(0, 22), at(22, 18.4), 0.13, steel);
  beam(skin, at(0, 22), at(-8, 18.4), 0.13, steel);
  beam(skin, at(0, 17), at(0, 22), 0.3, times(red, 0.55));
  beam(skin, at(16, 17), at(16, 8), 0.12, steel);
  block(skin, [at(-8.4, 0)[0] - 1, y + 14.6, at(-8.4, 0)[2] - 1], [at(-8.4, 0)[0] + 1, y + 17, at(-8.4, 0)[2] + 1], [0.2, 0.17, 0.3]);
  // The red eyes that every pilot knows, one at the top and one at the tip.
  for (const [a, up, phase] of [[0, 22.4, 0], [24, 17.6, 0.5]])
    for (const [da, o] of [[1.1, 0], [0, 1.1]]) skin.quad([at(a - da, up - 1, -o), at(a + da, up - 1, o), at(a + da, up + 1.2, o), at(a - da, up + 1.2, -o)], "plain", [1, 0.1, 0.16], { dim: 0.85, phase });
}

/** The bridge: a deck, a red lattice on both sides, and legs wherever there is
 * room for them between the streets. */
function bridge(skin: Skin, { z, y }: Railway, from: number, to: number, foot: (x: number, z: number) => number) {
  const red = rgb(0xc9402f);
  for (let x = from; x < to; x += 13) {
    block(skin, [x, y - 1.7, z - 3], [x + 13, y - 0.3, z + 3], [0.13, 0.11, 0.22]);
    for (const o of [-3, 3]) {
      const k = times(red, 0.42);
      block(skin, [x, y - 0.4, z + o - 0.14], [x + 13, y + 0.7, z + o + 0.14], k);
      for (const [a, b, c, d] of [[0, 0.7, 6.5, 4.4], [6.5, 4.4, 13, 0.7]]) beam(skin, [x + a, y + b, z + o], [x + c, y + d, z + o], 0.2, k);
      beam(skin, [x, y + 4.4, z + o], [x + 13, y + 4.4, z + o], 0.17, k);
      // A lamp on every second node.
      skin.quad([[x + 6.1, y + 4.6, z + o], [x + 6.9, y + 4.6, z + o], [x + 6.9, y + 5.2, z + o], [x + 6.1, y + 5.2, z + o]], "plain", rgb(0xffd98a));
    }
    if (Math.round((x - from) / 13) % 2 || clearance(x, z) < 3.4) continue;
    const low = foot(x, z);
    for (const o of [-2.2, 2.2]) block(skin, [x - 0.7, low, z + o - 0.6], [x + 0.7, y - 1.6, z + o + 0.6], [0.16, 0.13, 0.26], "concrete");
  }
}

/** The Cat Express: six carriages, and a face with ears at the front. */
function train(tiles: Map<string, Tile>) {
  const skin = new Skin(tiles),
    yellow = rgb(0xffc23a),
    dark = rgb(0x2b2350),
    car = 13;
  for (let k = 0; k < 6; k++) {
    const [b, a] = [-k * (car + 0.5), -k * (car + 0.5) - car];
    for (const s of [-1, 1]) {
      const p: P3[] = [[a, 0.7, s * 1.5], [b, 0.7, s * 1.5], [b, 3.9, s * 1.5], [a, 3.9, s * 1.5]];
      skin.quad(s > 0 ? p : [p[1], p[0], p[3], p[2]], "train", WHITE, undefined, [0.01, 0.99, 0.01, 0.99]);
    }
    const flat = (q: P3[], c: RGB) => skin.quad(q, "train", c, undefined, [0.4, 0.41, 0.93, 0.95]);
    flat([[a, 3.9, 1.5], [b, 3.9, 1.5], [b, 4.3, 0], [a, 4.3, 0]], [0.8, 0.8, 0.9]);
    flat([[a, 4.3, 0], [b, 4.3, 0], [b, 3.9, -1.5], [a, 3.9, -1.5]], [0.7, 0.7, 0.85]);
    for (const x of [a, b]) flat([[x, 0.7, 1.5], [x, 0.7, -1.5], [x, 3.9, -1.5], [x, 3.9, 1.5]], times(yellow, 0.8));
    flat([[a, 0.1, 1.3], [b, 0.1, 1.3], [b, 0.7, 1.3], [a, 0.7, 1.3]], dark);
    flat([[a, 0.1, -1.3], [b, 0.1, -1.3], [b, 0.7, -1.3], [a, 0.7, -1.3]], dark);
  }
  // Ears, and the light it throws ahead.
  for (const s of [-1, 1]) {
    skin.quad([[0.05, 3.8, s * 1.4], [0.05, 3.8, s * 0.4], [0.05, 5.1, s * 1.15], [0.05, 5.1, s * 1.15]], "train", yellow, undefined, [0.4, 0.41, 0.93, 0.95]);
    skin.quad([[0.12, 1.3, s * 1.2 - 0.3], [0.12, 1.3, s * 1.2 + 0.3], [0.12, 1.8, s * 1.2 + 0.3], [0.12, 1.8, s * 1.2 - 0.3]], "train", WHITE, undefined, [0.4, 0.41, 0.93, 0.95]);
  }
  skin.quad([[0.1, 1.5, 1.1], [0.1, 1.5, -1.1], [0.1, 3.6, -1.1], [0.1, 3.6, 1.1]], "cat", WHITE, undefined, [0.38, 0.62, 0.1, 0.92]);
  return skin.houses.finish();
}
/** Thirty metres of airship with a gondola under it. */
function airship(tiles: Map<string, Tile>) {
  const skin = new Skin(tiles),
    rings = 12,
    sides = 14,
    at = (i: number, j: number): P3 => {
      const u = i / rings,
        r = 5.2 * Math.sin(Math.PI * u ** 0.86) ** 0.62,
        a = (j / sides) * Math.PI * 2;
      return [(u - 0.5) * 30, Math.cos(a) * r, Math.sin(a) * r];
    };
  const flat = (q: P3[], c: RGB) => skin.quad(q, "train", c, undefined, [0.4, 0.41, 0.93, 0.95]);
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < sides; j++) {
      const a = ((j + 0.5) / sides) * Math.PI * 2,
        light = Math.cos(a) > 0.3 ? 0.62 : Math.cos(a) > -0.4 ? 0.46 : 0.3,
        paint = i < 2 || i > rings - 3 ? rgb(0xff4f7a) : rgb(0xf4ecff);
      flat([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], times(paint, light));
    }
  // Its name on both flanks, standing off a hand's breadth.
  for (const s of [-1, 1]) {
    const w = 9.5,
      q: P3[] = [[-w, -1.6, s * 5.32], [w, -1.6, s * 5.32], [w, 2.6, s * 5.05], [-w, 2.6, s * 5.05]];
    skin.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], "radio", WHITE);
  }
  for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) flat([[-9.5, dy * 2.2, dz * 2.2], [-15.5, dy * 1.2, dz * 1.2], [-16.5, dy * 6.4, dz * 6.4], [-12.8, dy * 6.4, dz * 6.4]], rgb(0xc92a5a));
  flat([[-3.4, -6.6, 1], [3.4, -6.6, 1], [4.2, -5, 1.1], [-4.2, -5, 1.1]], rgb(0xffe9b0));
  flat([[3.4, -6.6, -1], [-3.4, -6.6, -1], [-4.2, -5, -1.1], [4.2, -5, -1.1]], rgb(0xffe9b0));
  flat([[-3.4, -6.6, -1], [3.4, -6.6, -1], [3.4, -6.6, 1], [-3.4, -6.6, 1]], INK);
  return skin.houses.finish();
}

/** Cranes and the bridge go into `skin`. The train and the airship move, they
 * wear the sheet of the screens. Returns what to call with the race's time. */
export function farAway(scene: T.Scene, plan: StreetPlan, skin: Skin, tiles: Map<string, Tile>, screen: T.Material, railway?: Railway) {
  const random = mulberry32(99);
  // Cranes on the houses that reach highest round the start, where the haze
  // still lets them through, and well apart from each other.
  const sites: StreetPlan["towers"] = [];
  for (const t of [...plan.towers].filter((t) => Math.hypot(t.x - 20, t.z) < 150).sort((a, b) => b.top - a.top)) if (sites.length < 5 && sites.every((o) => Math.hypot(o.x - t.x, o.z - t.z) > 60)) sites.push(t);
  for (const t of sites) crane(skin, t.x, t.top, t.z, random() * 6);
  if (!railway) return () => {};

  const [from, to] = [-290, 290],
    { x: gx, z: gz, cell, cols, y } = plan.ground;
  bridge(skin, railway, from, to, (x, z) => {
    const h = y[Math.max(0, Math.round((z - gz) / cell)) * cols + Math.max(0, Math.min(cols - 1, Math.round((x - gx) / cell)))];
    return h === h ? h - 1 : -46;
  });
  const express = new T.Mesh(train(tiles), screen),
    ship = new T.Mesh(airship(tiles), screen);
  express.name = "Cat Express";
  ship.name = "TAB 13 airship";
  for (const mesh of [express, ship]) mesh.geometry.computeBoundingSphere();
  scene.add(express, ship);
  return (time: number) => {
    // It passes the grid with the start of the race, and comes back every
    // twenty-one seconds.
    const way = (((time * 33 + 175) % 690) + 690) % 690;
    express.position.set(from + way, railway.y - 0.3, railway.z);
    // One round in three minutes.
    const a = time * 0.035 + 0.9;
    ship.position.set(-10 + Math.cos(a) * 105, 47 + 2.5 * Math.sin(time * 0.21), 18 + Math.sin(a) * 92);
    ship.rotation.y = -a - Math.PI / 2;
  };
}
