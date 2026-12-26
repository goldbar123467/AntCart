import * as T from "three";
import type { Signs } from "./alleySigns";
import { ink, pose } from "./alleyGeometry";
import { movingFleet } from "./alleyBatches";
import { curve, routeLength, cutOut, flight, water, laneHeight } from "./course";
import {
  WatchParts,
  stationmaster,
  dispatcher,
  watchHand,
  gear,
  sides,
  turn,
  vec,
  at,
  roll,
  midnight,
  shade,
  indigo,
  bronze,
  gold,
  honey,
  cream,
  mint,
  cool,
  flame,
} from "./metroWatch";

type Frame = T.Matrix4;
const length = routeLength();
const frame = (d: number, lane: number, y: number, yaw = 0) => {
  const t = d / length,
    p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  return pose(p.x - lane * f.z, y, p.z + lane * f.x, Math.atan2(-f.x, -f.z) + yaw);
};

/** A colony built the stationmaster from an abandoned watch. The face is
 * above both platforms, clear of the rail signal and both approach lanes.
 * The sweep hand marks the ten seconds between two express trains. */
export function clockworkStation(scene: T.Scene, signs: Signs) {
  const b = new WatchParts(),
    paint = ink();
  const agents: Frame[] = [],
    wheels: Frame[] = [],
    speeds: number[] = [],
    hands: Frame[] = [];
  const placeWheel = (m: Frame, x: number, y: number, z: number, r: number, speed: number) => {
    wheels.push(at(m, x, y, z).scale(vec(r, r, r)));
    speeds.push(speed);
  };
  function operator(m: Frame, size = 1) {
    agents.push(m.clone().scale(vec(size, size, size)));
    const anchor = at(m, 0, 0, -0.55);
    b.dial(anchor, midnight, 0, 0, 0, 3.37 * size, 0.69);
    b.dial(anchor, bronze, 0, 0, -0.57, 3.14 * size, 0.59);
  }
  const gate = frame(cutOut * length + 18, 0, 17.35, -0.21);
  const officer = at(gate, 0, -1.23, 0)
    .multiply(new T.Matrix4().makeRotationX(0.12))
    .scale(vec(0.89, 0.89, 0.89));
  stationmaster(b, officer);
  hands.push(officer);
  // Deep blue enamel against the tunnel's black ceiling outlines the cap.
  const crest = at(officer, 0, 8.81, -4.21);
  b.dial(crest, midnight, 0, 0, 0, 10.12, 1.21);
  b.dot(crest, bronze, 0, 0, 0.68, 9.83);
  b.dot(crest, gold, 0, 0, 0.73, 9.45);
  b.dot(crest, shade, 0, 0, 0.79, 9.14);
  b.dot(crest, indigo, 0, 0, 0.84, 8.52);
  for (let j = 0; j < 24; j++) {
    const mark = roll(crest, (j * turn) / 24);
    b.bar(mark, j % 3 ? cool : mint, 0, 7.37, 0.89, j % 3 ? 0.31 : 0.54, 2.43, 0.24);
  }
  for (const s of sides)
    for (let i = 0; i < 3; i++) {
      const wing = roll(at(gate, s * 11, 9.66 - i * 1.55, -3.23), s * 0.16);
      const span = 17.29 - 3.06 * i;
      b.bar(wing, midnight, 0, 0, 0, span, 1.76, 0.91);
      b.bar(wing, bronze, 0, 0, 0.53, span - 0.61, 1.33, 0.36);
      b.bar(wing, honey, 0, 0.29, 0.82, span - 0.96, 0.43, 0.29);
    }
  for (const s of sides) {
    const hue = s > 0 ? flame : mint,
      x = s * 21;
    signs.add(signs.halo, officer, s * 7.83, 16.69, 2.42, 8.7, 8.7, 0, hue);
    b.bar(gate, midnight, x, -3.23, 0, 5.2, 36.81, 6.27);
    b.bar(gate, shade, x, -3.23, 3, 4.04, 36.62, 0.81);
    for (const k of sides) b.bar(gate, bronze, x + 1.77 * k, -3.23, 3.57, 0.39, 36, 0.36);
    b.bar(gate, hue, x, -3.51, 3.53, 0.78, 35.92, 0.21);
    b.bar(gate, midnight, x, -5.92, 0.25, 6, 2.22, 7.27);
    b.bar(gate, gold, x, -5.86, 0.57, 5.96, 1.08, 7.41);
    b.rod(gate, midnight, [s * 14.5, -7.22, 0], [x, -12.25, 0], 1.61);
    b.rod(gate, bronze, [s * 14.5, -7.22, 1.08], [x, -12.25, 1.08], 0.62);
    for (let j = 0; j < 4; j++) b.bar(gate, honey, x, -9.48 - 1.52 * j, 3.81, 3.2, 0.36, 0.24);
    placeWheel(gate, 11.31 * s, -3.23, 1.28, 3.81, -s * 0.81);
    placeWheel(gate, 17.51 * s, -1.24, 2.54, 2.52, s * 1.22);
    b.rod(gate, shade, [s * 10.27, -3, 0], [s * 21, 0, 0], 2);
    b.rod(gate, midnight, [s * 11, -3, 0], [s * 14, -8, 0], 1.43);
    b.rod(gate, midnight, [s * 18, -1, 0], [s * 18, -8, 0], 1.12);
  }
  b.bar(gate, midnight, 0, -7.82, 0, 46.77, 2.38, 4.3);
  b.bar(gate, bronze, 0, -7.84, 2.21, 46.81, 1.93, 0.63);
  b.bar(gate, gold, 0, -7.78, 2.71, 46.58, 0.83, 0.43);
  b.bar(gate, cream, 0, -7.65, 2.98, 46.58, 0.21, 0.29);
  // Lost watch cases become a staffed row of deep-sea inspection bells.
  for (let i = 0; i < 5; i++) {
    // Sit halfway between pairs of 14m maintenance columns.
    const d = water.start + 35 + i * 28;
    const s = i % 2 === 0 ? -1 : 1;
    const y = laneHeight(d / length) + 4.61;
    const m = frame(d, s * 16.47, y, -s * 1.2);
    b.bar(m, midnight, 0, 0, -0.93, 5.47, 11.22, 1.11);
    const hue = s === 1 ? gold : mint;
    for (const k of sides) {
      b.bar(m, bronze, k * 2.36, 0, -0.22, 0.55, 10.83, 0.58);
      b.bar(m, hue, k * 2.36, 0, 0.11, 0.31, 10.81, 0.24);
      b.bar(m, cool, 0, 4.52 * k, -0.22, 5.07, 0.44, 0.41);
    }
    operator(m);
    signs.add(signs.halo, m, 0, 3.02, 1.61, 10, 8, 0, hue);
  }
  // Platform staff face the incoming karts from between the numbered signs.
  for (const [i, s] of [
    [10, -1],
    [18, 1],
    [30, -1],
    [38, 1],
    [46, -1],
    [222, 1],
    [250, -1],
    [266, 1],
    [294, -1],
    [498, 1],
  ]) {
    const d = (i * length) / 512,
      y = laneHeight(i / 512, 14 * s) + 4.91;
    const m = frame(d, 16.51 * s, y, -s * 1.08);
    b.bar(m, midnight, 0, 0, -0.81, 4.83, 9.24, 0.84);
    b.bar(m, s < 0 ? cool : flame, 0, 3.07, -0.31, 4.81, 0.41, 0.78);
    b.bar(m, honey, 0, -3.18, -0.31, 4.86, 0.44, 0.85);
    operator(m, 0.87);
  }
  // The film-cut shaft walls expose two different levels of clockwork.
  // Below the deck, the big train wheels lie on their backs. In the middle
  // height band, keep the entire train bed and both sets of rails visible.
  const crossing = T.MathUtils.lerp(flight.start, flight.end, 0.705);
  const rail = frame(crossing, 0, 0);
  for (const s of sides) {
    const hue = s < 0 ? mint : flame;
    for (const offset of [0, 33]) {
      const m = at(rail, 0, offset === 0 ? -1.56 : -7.56, offset + 5.73);
      b.bar(m, midnight, s * 15.5, -0.76, 0, 31, 2.37, 0.78);
      b.bar(m, bronze, s * 15.49, -0.76, 0.53, 30.95, 1.78, 0.37);
      b.bar(m, hue, s * 15.54, -1.45, 0.82, 30.74, 0.21, 0.36);
      for (let j = 0; j < 9; j++) {
        b.bar(
          roll(at(m, s * (j * 3.52 + 1.63), -0.54, 0.88), -0.51 * s),
          midnight,
          0,
          0,
          0,
          1.39,
          1.27,
          0.21,
        );
      }
    }
    for (let i = 0; i < 3; i++) {
      // Center each panel *between* the railway beds. In railway space
      // the trains occupy z = 0 and 33, even as the flight curves away.
      // The far left wall bends away with the landing before the lift bank.
      if (i === 2 && s < 0) continue;
      const m = at(rail, 26 * s, 5.38, [57, 16.5, -20][i], -1.29 * s);
      b.bar(m, midnight, 0, 0, -2.46, 19.22, 40, 4.44);
      for (const j of sides) {
        b.bar(m, bronze, j * 9.24, 0, -0.13, 1.32, 40, 0.74);
        b.bar(m, hue, j * 9.26, 0, 0.29, 0.47, 39.53, 0.11);
        for (let k = 0; k < 5; k++) b.bar(m, gold, j * 9.24, 8 * k - 16, 0.39, 1.44, 1.62, 0.47);
      }
      b.dial(m, shade, 0, 0, 0, 9.19, 1.02);
      b.dial(m, s < 0 ? cool : flame, 0, 0, 0.46, 8.54, 1.11);
      b.dot(m, midnight, 0, 0, 1.07, 7.97);
      placeWheel(m, 0, 0, 1.79, 7.52, s * 0.52);
      placeWheel(m, 4 * s, 11, 1.35, 3.78, -s * 0.99);
      placeWheel(m, -4 * s, -11, 1.35, 3.78, -s * 0.99);
      signs.add(signs.halo, m, 0, 0.82, 3.04, 11, 12, 0, hue);
    }
    const bridge = at(rail, s * 17.53, -21, 15.3);
    const face = bridge.clone().multiply(new T.Matrix4().makeRotationX(-Math.PI * 0.5));
    b.dial(face, midnight, 0, 0, -4.7, 16.16, 8.84);
    b.dot(face, s > 0 ? bronze : cool, 0, 0, 0, 15.62);
    b.dot(face, shade, 0, 0, 0.19, 14.81);
    b.dot(face, midnight, 0, 0, 0.32, 13.64);
    placeWheel(face, 0, 0, 1.47, 13.41, -0.38 * s);
    for (const k of sides) {
      b.bar(face, shade, 18.14 * k, 0, -4.23, 1.51, 96, 5);
      b.bar(face, hue, 18.14 * k, 0, -1.53, 0.51, 96, 0.72);
    }
  }
  // The turn after the raised landing exposes the station's lift bank.
  for (let j = 0; j < 7; j++) {
    const m = frame(flight.end + 2 + j * 12, -19.44, 10.31, 1.41);
    const x = j % 2 === 0 ? -1 : 1;
    b.bar(m, midnight, 0, 2, -1.23, 8.16, 28.21, 1.4);
    for (const k of sides) {
      b.bar(m, bronze, 3.53 * k, 2, -0.42, 0.63, 28.12, 0.41);
      b.bar(m, honey, 3.51 * k, 2, -0.1, 0.19, 28.09, 0.27);
    }
    operator(at(m, 0, x * 2, 0));
    placeWheel(m, 0, -x * 6, 0.51, 3.13, x * 0.69);
  }
  const bulk = new T.Mesh(b.finish(), paint);
  bulk.name = "Kasumi clockworks";
  scene.add(bulk);
  const crew = movingFleet(scene, paint, dispatcher(), "Dispatch bells", agents.length);
  const rotors = movingFleet(scene, paint, gear(), "Brass escapement", wheels.length);
  const dials = movingFleet(scene, paint, watchHand(), "Sweep hands", hands.length);
  let elapsed = 0;
  const tick = (dt: number, seconds?: number) => {
    elapsed += dt;
    const race = seconds ?? elapsed;
    for (let i = 0; i < agents.length; i++) {
      const q = elapsed * 1.77 + i * 3.49;
      crew.poses[i]
        .makeRotationZ(0.083 * Math.sin(q))
        .setPosition(0, 0.11 * Math.sin(q * 0.74), 0)
        .premultiply(agents[i]);
    }
    for (let i = 0; i < wheels.length; i++)
      rotors.poses[i].makeRotationZ(speeds[i] * elapsed + 0.057 * i).premultiply(wheels[i]);
    for (let i = 0; i < hands.length; i++)
      dials.poses[i].makeRotationZ(-(race + 2) * turn * 0.1).premultiply(hands[i]);
  };
  tick(0, 0);
  return tick;
}
