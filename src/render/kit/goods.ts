import * as T from "three";
import { INK, type Prop } from "./props";

// What the shops of a town have delivered to the kerb. Same measures as in
// props.ts: a footprint of about 1.8 m, +Z looks at the road.

const at2 = (at: T.Matrix4, x: number, y: number, z: number, spin = 0) => at.clone().multiply(new T.Matrix4().makeRotationY(spin).setPosition(x, y, z));
const pick = <X>(list: readonly X[], i: number) => list[((i % list.length) + list.length) % list.length];

/** Sake in a straw coat, with the brewer's seal. Every third one is stacked. */
export const sakeBarrel: Prop = (m, at, i) => {
  const straw = 0xe6cf9c,
    band = pick([0xc92a3a, 0x2c4a94, 0x2f7a5a], i);
  for (const y of i % 3 ? [0] : [0, 1.5]) {
    const p = at2(at, 0, y, 0, i);
    m.lathe(p, [[0.78, 0, INK], [0.84, 0.08, straw], [0.88, 0.42, band], [0.88, 0.56, 0xfff6e2], [0.88, 1.02, band], [0.86, 1.16, straw], [0.8, 1.44, INK], [0.74, 1.48, straw], [0, 1.5]], 10);
    m.box(at2(at, 0, y, 0), 0, 0.79, 0.86, 0.62, 0.62, 0.08, band, "lit");
    m.box(at2(at, 0, y, 0), 0, 0.79, 0.91, 0.3, 0.3, 0.04, 0xfff6e2, "lit");
  }
};
/** Beer crates with the necks looking out. */
export const beerCrate: Prop = (m, at, i) => {
  const dye = pick([0xf2b21e, 0x1f9a62, 0xf2b21e, 0xd9402f], i);
  for (let k = 0; k <= i % 2; k++) {
    const p = at2(at, (k * 0.12) % 0.2, k * 1.02, 0, k ? 0.12 : -0.05);
    m.box(p, 0, 0.5, 0, 1.7, 1, 1.3, dye);
    m.box(p, 0, 0.5, 0.66, 1.3, 0.3, 0.04, INK);
    m.box(p, 0, 0.94, 0, 1.76, 0.12, 1.36, INK);
    if (k === i % 2) for (const x of [-0.55, -0.18, 0.18, 0.55]) for (const z of [-0.3, 0.3]) m.lathe(at2(p, x, 0.98, z), [[0.14, 0, 0x6b3a22], [0.08, 0.3, 0xffe9b0], [0.09, 0.42, 0xffe9b0], [0, 0.44]], 5);
  }
};
/** Rice in sacks, leaning on each other, with a paw for a stamp. */
export const riceSack: Prop = (m, at, i) => {
  const cloth = pick([0xf0e2c2, 0xe6d2a8, 0xf4ead2], i),
    p = at2(at, 0, 0, 0, ((i * 5) % 7) * 0.1 - 0.3);
  m.lathe(p, [[0.6, 0, INK], [0.86, 0.16, cloth], [0.92, 0.6, cloth], [0.84, 1.05, cloth], [0.36, 1.4, 0xc9402f], [0.34, 1.5, cloth], [0.5, 1.8, cloth], [0, 1.72]], 9);
  const s = at2(at, 0, 0.62, 0.86);
  m.box(s, 0, -0.06, 0.05, 0.42, 0.34, 0.06, 0xc98a2a, "lit");
  for (const [x, y] of [[-0.26, 0.2], [0, 0.3], [0.26, 0.2]]) m.box(s, x, y, 0.04, 0.17, 0.2, 0.06, 0xc98a2a, "lit");
};
/** A basket of washing, and shirts with six sleeves on top. */
export const laundryBasket: Prop = (m, at, i) => {
  const dye = pick([0x3f8fe0, 0xf4f0ff, 0x35c0b0], i);
  m.lathe(at, [[0.62, 0, INK], [0.7, 0.1, dye], [0.8, 0.5, INK], [0.81, 0.56, dye], [0.9, 1.02, INK], [0.96, 1.06, dye], [0.96, 1.2, dye], [0.82, 1.2, pick([0xff7f9f, 0xffd23f, 0xfff3d6], i)], [0.62, 1.62, pick([0xfff3d6, 0x5fd0e8, 0xff7f9f], i)], [0.2, 1.86, 0xfff3d6], [0, 1.86]], 10);
};
/** Capsules out of a machine: one half coloured, one half clear. */
export const capsuleBall: Prop = (m, at, i) => {
  const [low, high] = [pick([0xff4f7a, 0x3f8fff, 0xffc22e, 0x34c38f], i), pick([0xdff4ff, 0xfff0f6], i)];
  m.lathe(at, [[0.3, 0, INK], [0.72, 0.24, low], [0.92, 0.8, INK], [0.94, 0.84, 0xffffff], [0.94, 0.94, INK], [0.92, 0.98, high], [0.74, 1.5, high], [0.34, 1.8, 0xffffff], [0, 1.86]], 10);
};
/** A loudspeaker with a glowing cone or two. */
export const speaker: Prop = (m, at, i) => {
  const [a, b] = i % 2 ? [0xff3f9f, 0x38efff] : [0x38efff, 0xff3f9f],
    tall = i % 3 ? 1.9 : 1.3;
  m.box(at, 0, tall / 2, 0, 1.5, tall, 1.2, 0x2b1a52);
  m.box(at, 0, 0.05, 0, 1.6, 0.1, 1.3, INK);
  for (const [y, r, dye] of i % 3 ? [[0.62, 0.52, a], [1.44, 0.3, b]] : [[0.66, 0.52, a]]) {
    const disc = (radius: number, z: number, color: number) => m.plate(Array.from({ length: 8 }, (_, k) => new T.Vector3(Math.cos((k * Math.PI) / 4) * radius, y + Math.sin((k * Math.PI) / 4) * radius, z).applyMatrix4(at)), color);
    disc(r, 0.62, dye);
    disc(r * 0.72, 0.64, 0x1a0f36);
    disc(r * 0.34, 0.66, dye);
  }
};
/** A bucket full of steel balls. The lucky ones are gold. */
export const ballBucket: Prop = (m, at, i) => {
  const dye = pick([0x7a35e0, 0xe0b02c, 0xd8307a], i);
  m.lathe(at, [[0.66, 0, INK], [0.7, 0.1, dye], [0.8, 0.72, 0xfff3d6], [0.82, 0.9, dye], [0.9, 1.3, INK], [0.95, 1.34, dye], [0.84, 1.42, 0xc9cfe6], [0.5, 1.66, i % 3 ? 0xe6eaf8 : 0xffd23f], [0, 1.8]], 10);
};
/** White pickets, for the one garden in the middle of town. */
export const picket: Prop = (m, at) => {
  const white = 0xf6f0e2;
  for (const y of [0.55, 1.2]) m.box(at, 0, y, 0, 1.92, 0.2, 0.14, white);
  for (const x of [-0.72, -0.24, 0.24, 0.72]) {
    m.box(at, x, 0.85, 0.1, 0.32, 1.7, 0.14, white);
    m.lathe(at2(at, x, 1.7, 0.1, Math.PI / 4), [[0.23, 0, white], [0, 0.3]], 4);
  }
};
/** Tyres, three high, painted like in every car park. */
export const tyres: Prop = (m, at, i) => {
  for (let k = 0; k < 3; k++) {
    const dye = (i + k) % 2 ? 0xf2f0ff : pick([0xffc23a, 0xd8344a], i);
    m.lathe(at2(at, 0, k * 0.58, 0), [[0.6, 0, INK], [0.9, 0.1, dye], [0.94, 0.29, dye], [0.9, 0.48, INK], [0.6, 0.58, INK], [0.42, 0.5]], 10);
  }
};
