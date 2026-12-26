import * as T from "three";
import { Batch, ink, pose } from "./alleyGeometry";
import { buildExpress, expressFrame, mainFrame } from "./alleyExpress";
import { Signs } from "./alleySigns";
import { bubbles } from "./alleyFlights";
import { water, width, flight } from "./course";
import { springFish } from "./springFish";
import type { KoiCurrent } from "../game/simulation/koiCurrent";

const plum = 0x251831,
  red = 0xf33521,
  rust = 0x852238,
  straw = 0xffba45,
  foam = 0xfff4c9;
const box = new T.BoxGeometry();
const pole = new T.CylinderGeometry(1, 1, 1, 10);
const roll = (a: number) => new T.Matrix4().makeRotationZ(a);

export function installSprings(scene: T.Scene, current: KoiCurrent) {
  const batch = new Batch();
  const signs = new Signs(false);
  buildExpress(batch, signs);
  signs.install(scene);
  function stamp(
    m: T.Matrix4,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    lit = false,
    shape: T.BufferGeometry = box,
  ) {
    batch.append(
      shape,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m),
      new T.Color(c),
      lit,
    );
  }
  function bar(m: T.Matrix4, c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    stamp(m, c, x, y, z, w, h, d, true);
  }
  function lantern(m: T.Matrix4, x: number, y: number, z: number, s: number) {
    const body = m
      .clone()
      .multiply(pose(x, y, z))
      .scale(new T.Vector3(s, s, s));
    for (const [level, r, h, col] of [
      [0, 1, 2.31, red],
      [0, 1.025, 1.22, foam],
      [0, 1.04, 0.15, straw],
      [1.27, 0.78, 0.23, plum],
      [-1.27, 0.78, 0.23, plum],
    ]) {
      stamp(body, col, 0, level, 0, r, h, r, true, pole);
    }
    for (let i = 0; i < 3; i++) bar(body, straw, (i - 1) * 0.24, -1.74, 0, 0.09, 0.81 - i * 0.08, 0.12);
    stamp(body, plum, 0, 2, 0, 0.08, 1.52, 0.09);
  }

  // Triple-tier towel racks across the main entrance. The horns curl up
  // on both sides beyond the hanging textile, like a sento eave.
  function entrance(d: number, y: number) {
    const frame = mainFrame(d);
    for (const s of [-1, 1]) {
      const x = s * (width / 2 + 0.78);
      stamp(frame, plum, x, y / 2 - 1, -0.75, 1, y + 4.85, 1);
      stamp(frame, red, x, y / 2, -0.2, 0.82, y + 3.97, 0.58, true);
      for (const level of [0.93, 2.25, y - 1.74, y + 1.89]) {
        bar(frame, straw, x, level, 0.18, 1.12, 0.29, 0.36);
      }
      const eave = frame
        .clone()
        .multiply(pose(x, y + 2.97, -0.54))
        .multiply(roll(0.27 * s));
      stamp(eave, plum, 0, 0, 0, 5, 0.86, 2.68);
      bar(eave, straw, 0, 0.18, 1.36, 5, 0.13, 0.13);
      lantern(frame, x + s * 1.47, y - 0.57, 0.42, 1.05);
    }
    stamp(frame, rust, 0, y, -0.8, width + 3, 5.26, 0.77);
    stamp(frame, plum, 0, y + 2.72, -0.59, width + 1.6, 0.52, 2.16);
    bar(frame, red, 0, y + 2.71, 0.56, width + 1.63, 0.19, 0.12);
    for (let i = -15; i <= 15; i++) stamp(frame, straw, i * 0.79, y + 2.54, 0.43, 0.26, 0.32, 0.66);
  }
  entrance(0, 9.2);
  entrance(flight.ramp - 3, 10.1);

  // A moving water scoop has been sawn in half and converted into a covered
  // service lane. Its joints are bound with rope and exposed lacquered pegs.
  for (let i = 0; i < 6; i++) {
    const u = 0.22 + i * 0.104;
    const m = expressFrame(u);
    const angle = 0.11 * Math.sin(i * 1.7);
    const head = m
      .clone()
      .multiply(pose(0, 7.51, 0))
      .multiply(roll(angle));
    for (const s of [-1, 1]) {
      const x = s * 4.83;
      stamp(m, plum, x, 3.52, 0, 0.54, 8.91, 0.54, false, pole);
      stamp(m, 0x8eb740, x, 3.52, 0.18, 0.43, 8.89, 0.43, true, pole);
      for (let j = 0; j < 4; j++) {
        const y = 0.83 + 2 * j;
        stamp(m, 0xe6e263, x, y, 0.1, 0.61, 0.27, 0.61, true, pole);
        stamp(m, plum, x, y + 0.17, 0.13, 0.61, 0.12, 0.61, true, pole);
      }
      lantern(head, s * 5.72, -2.62, 0, 0.68);
      for (let j = 0; j < 4; j++) {
        const lashing = head
          .clone()
          .multiply(pose(x + (j - 1.5) * 0.24, 0, 0.61))
          .multiply(roll(s * 0.24));
        stamp(lashing, straw, 0, 0, 0, 0.16, 1.59, 0.12, true);
      }
    }
    stamp(head, plum, 0, 0, 0, 13.15, 1.22, 1.22);
    bar(head, 0xa6bb54, 0, 0.12, 0.59, 12.65, 0.75, 0.29);
    bar(head, foam, 0, 0.29, 0.75, 12.68, 0.14, 0.11);
    for (let j = -3; j <= 3; j++) {
      const z = (i + j) % 2 === 0 ? 0.34 : 0.29;
      const h = 1.15 + 0.25 * Math.cos(i * 0.83 + j * 1.25);
      stamp(head, j === 0 ? red : 0x193c69, j * 1.09, -0.58 - h * 0.5, z, 1.04, h, 0.065, true);
      bar(head, foam, j * 1.09, -0.37 - h, z + 0.05, 1.03, 0.092, 0.035);
    }
  }

  // Warm metal collars mark the depth changes. The top of the posts is the
  // actual water level, so their visible length measures the plunge.
  for (let d = water.start + 17; d < water.end - 8; d += 12.5)
    for (const side of [-1, 1]) {
      const m = mainFrame(d, side * (width * 0.5 + 0.27));
      const h = water.surface - m.elements[13];
      if (h < 0.42) continue;
      stamp(m, plum, 0, h * 0.5, 0, 0.54, h + 1.34, 0.54);
      stamp(m, red, 0, h * 0.5, 0.11, 0.46, h + 1.06, 0.48, true);
      for (let j = 1; j < h; j++) bar(m, foam, 0, j, 0.39, j % 2 ? 0.33 : 0.49, 0.12, 0.14);
      bar(m, straw, 0, h, 0, 0.74, 0.35, 0.74);
    }
  const material = ink();
  material.side = T.DoubleSide;
  scene.add(new T.Mesh(batch.finish(), material));
  const bubble = bubbles(scene);
  const fish = springFish(scene, current);
  return (time: number, lap: number, d: number) => {
    bubble(time);
    fish(time, lap, d);
  };
}
