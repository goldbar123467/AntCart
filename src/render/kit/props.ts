import * as T from "three";
import type { Mold } from "./mold";

/** Something standing on the ground. Local +Y is up, +Z faces the road and the
 * racers are ants: a drink can is 2 m tall. `i` counts along the row, for
 * variety. A prop fills a footprint of about 1.8 m unless it says otherwise. */
export type Prop = (mold: Mold, at: T.Matrix4, i: number) => void;

export const INK = 0x16132c;
const m4 = new T.Matrix4(),
  turn = new T.Matrix4();
/** Offset inside a prop: move, then spin about Y, then lean about Z. */
const put = (at: T.Matrix4, x: number, y: number, z: number, spin = 0, lean = 0, tip = 0) =>
  at.clone().multiply(m4.makeTranslation(x, y, z)).multiply(turn.makeRotationFromEuler(new T.Euler(tip, spin, lean, "YXZ")));
const v = (at: T.Matrix4, x: number, y: number, z: number) => new T.Vector3(x, y, z).applyMatrix4(at);
const pick = <X>(list: readonly X[], i: number) => list[((i % list.length) + list.length) % list.length];

/** Drink can: rim, printed body with a band, lid. */
export const can =
  (bodies: readonly number[], band: number, metal = 0xd5dbe6, r = 0.86, h = 2.1): Prop =>
  (m, at, i) =>
    m.lathe(
      at,
      [
        [r * 0.8, 0, INK],
        [r, 0.14, metal],
        [r, 0.26, pick(bodies, i)],
        [r, h * 0.36, band],
        [r, h * 0.66, pick(bodies, i)],
        [r, h * 0.88, INK],
        [r, h * 0.91, metal],
        [r * 0.82, h, INK],
        [r * 0.74, h, metal],
        [r * 0.7, h - 0.09, metal],
        [0, h - 0.09],
      ],
      12,
    );

/** Thread spool: two flanges and a wound barrel, or a bobbin when it is thin. */
export const spool =
  (threads: readonly number[], wood: number, r = 0.88, h = 2): Prop =>
  (m, at, i) => {
    const dye = pick(threads, i),
      dark = new T.Color(dye).multiplyScalar(0.72).getHex();
    m.lathe(
      at,
      [
        [r, 0, wood],
        [r, 0.24, INK],
        [r * 0.72, 0.26, dye],
        [r * 0.8, h * 0.32, dark],
        [r * 0.8, h * 0.4, dye],
        [r * 0.8, h * 0.58, dark],
        [r * 0.8, h * 0.66, dye],
        [r * 0.72, h - 0.27, INK],
        [r, h - 0.24, wood],
        [r, h, wood],
        [r * 0.3, h, INK],
        [0, h - 0.02],
      ],
      11,
    );
  };

/** Paper lantern. `glow` stays bright whatever the light does. */
export const lantern =
  (papers: readonly number[], h = 2.2): Prop =>
  (m, at, i) => {
    const glow = pick(papers, i);
    m.lathe(
      at,
      [
        [0.42, 0, INK],
        [0.42, 0.24, glow],
        [0.84, h * 0.3, INK],
        [0.87, h * 0.33, glow],
        [0.92, h * 0.5, INK],
        [0.91, h * 0.53, glow],
        [0.82, h * 0.72, INK],
        [0.78, h * 0.75, glow],
        [0.44, h * 0.91, INK],
        [0.44, h, INK],
        [0, h],
      ],
      10,
      "sun",
      glow,
    );
  };

/** Wooden bath bucket with two hoops. */
export const bucket =
  (wood: number, hoop: number): Prop =>
  (m, at, i) => {
    const h = 1.7;
    m.lathe(
      at,
      [
        [0.74, 0, INK],
        [0.78, 0.12, wood],
        [0.81, 0.36, hoop],
        [0.83, 0.56, wood],
        [0.88, 1.16, hoop],
        [0.9, 1.36, wood],
        [0.92, h, INK],
        [0.8, h, 0x8f5a37],
        [0.76, h - 0.36, i % 3 ? 0x8fe9ee : 0xfff3cf],
        [0, h - 0.36],
      ],
      11,
    );
    if (i % 3 === 0) for (const x of [-0.46, 0.46]) m.box(at, x, h + 0.16, 0, 0.3, 0.52, 0.18, wood);
  };

/** Sushi roll on end: nori, rice, filling. */
export const maki =
  (fillings: readonly number[]): Prop =>
  (m, at, i) => {
    const h = 1.75;
    m.lathe(
      at,
      [
        [0.9, 0, 0x17302f],
        [0.92, h - 0.05, INK],
        [0.86, h, 0xfff8e6],
        [0.43, h + 0.06, INK],
        [0.38, h + 0.07, pick(fillings, i)],
        [0.17, h + 0.18, pick(fillings, i + 1)],
        [0, h + 0.2],
      ],
      11,
    );
  };

/** A block with soft corners: sugar, ice, caramel, dice. */
export const cube =
  (faces: readonly number[], edge: number, size = 1.55): Prop =>
  (m, at, i) => {
    const p = put(at, 0, 0, 0, Math.PI / 4 + ((i * 37) % 9) * 0.03 - 0.12),
      r = size * 0.7071;
    m.lathe(p, [[r * 0.93, 0, INK], [r, 0.08, pick(faces, i)], [r, size - 0.12, edge], [r * 0.88, size, pick(faces, i)], [0, size]], 4);
  };

/** Pinball bumper: skirt, body, lit cap with a ring. */
export const bumper =
  (caps: readonly number[], ivory: number): Prop =>
  (m, at, i) => {
    const cap = pick(caps, i);
    m.lathe(
      at,
      [
        [0.94, 0, INK],
        [0.94, 0.16, ivory],
        [0.6, 0.34, cap],
        [0.6, 0.78, INK],
        [0.62, 0.88, ivory],
        [0.96, 1.12, cap],
        [0.96, 1.42, ivory],
        [0.7, 1.6, INK],
        [0.62, 1.61, cap],
        [0, 1.68],
      ],
      12,
      "sun",
      ivory,
    );
  };

/** Coins in a pile that never lines up. */
export const coins =
  (metals: readonly number[], rim: number, count = 7): Prop =>
  (m, at, i) => {
    for (let j = 0; j < count; j++) {
      const p = put(at, 0.09 * Math.sin(i * 5 + j * 2.4), j * 0.25, 0.07 * Math.cos(i * 3 + j * 1.7));
      const dye = pick(metals, i + j);
      m.lathe(p, [[0.88, 0, INK], [0.88, 0.05, dye], [0.88, 0.22, rim], [0.72, 0.25, dye], [0, 0.25]], 10);
    }
  };

/** Bottle or pot of ink with a label and stopper. */
export const bottle =
  (glass: readonly number[], label: number, cap: number, h = 2.3): Prop =>
  (m, at, i) =>
    m.lathe(
      at,
      [
        [0.78, 0, INK],
        [0.86, 0.12, pick(glass, i)],
        [0.86, h * 0.2, label],
        [0.86, h * 0.48, pick(glass, i)],
        [0.8, h * 0.58, pick(glass, i)],
        [0.34, h * 0.74, INK],
        [0.42, h * 0.77, cap],
        [0.42, h * 0.95, cap],
        [0.3, h, cap],
        [0, h],
      ],
      11,
    );

/** Cup of noodles with a peeled lid and a pair of sticks. */
export const cup =
  (paper: number, bands: readonly number[], lid: number): Prop =>
  (m, at, i) => {
    m.lathe(at, [[0.62, 0, INK], [0.64, 0.1, paper], [0.71, 0.55, pick(bands, i)], [0.82, 1.2, paper], [0.88, 1.62, INK], [0.95, 1.66, lid], [0.95, 1.76, lid], [0, 1.8]], 12);
    if (i % 2) for (const s of [-1, 1]) m.stick(v(at, 0.1 * s, 1.75, -0.2), v(at, 0.42 * s, 2.7, -0.55), 0.07, 0.05, 5, 0xc98b4e);
  };

/** Bowl with a rolled foot, a pattern band, broth and toppings. */
export const bowl =
  (glaze: number, band: number, broth: number, r = 1.3): Prop =>
  (m, at) => {
    m.lathe(at, [[r * 0.42, 0, INK], [r * 0.44, 0.14, glaze], [r * 0.8, 0.42, band], [r * 0.92, 0.66, glaze], [r, 0.98, INK], [r * 0.92, 1, glaze], [r * 0.86, 0.86, broth], [0, 0.86]], 13);
    m.lathe(put(at, r * 0.3, 0.88, 0.1), [[r * 0.3, 0, 0xfff6de], [r * 0.3, 0.08, 0xfff6de], [r * 0.16, 0.12, 0xffa52b], [0, 0.17]], 8);
    m.box(put(at, -r * 0.35, 0.9, -0.2, 0.5, 0, -0.5), 0, 0.35, 0, r * 0.6, 0.8, 0.06, 0x1d4a38);
  };

/** Parcel wrapped in tape and string. */
export const parcel =
  (cards: readonly number[], tape: number): Prop =>
  (m, at, i) => {
    const p = put(at, 0, 0, 0, ((i * 5) % 7) * 0.05 - 0.15),
      h = 1.2 + 0.3 * (i % 3);
    m.box(p, 0, h / 2, 0, 1.6, h, 1.35, pick(cards, i));
    m.box(p, 0, h / 2, 0, 0.3, h + 0.05, 1.41, tape);
    m.box(p, 0, 0.05, 0, 1.66, 0.1, 1.41, INK);
    if (i % 3 === 0) m.box(put(p, 0.1, h, 0, 0.3), 0, 0.35, 0, 1.05, 0.7, 0.95, pick(cards, i + 1));
  };

/** A roll of tickets, tape or web paper lying on its side in a stand. */
export const reel =
  (papers: readonly number[], core: number, h = 1.5): Prop =>
  (m, at, i) => {
    const dye = pick(papers, i);
    m.lathe(at, [[0.9, 0, INK], [0.9, 0.08, dye], [0.9, h * 0.45, core], [0.9, h * 0.55, dye], [0.9, h - 0.05, INK], [0.86, h, dye], [0.4, h, core], [0.33, h, INK], [0, h - 0.12]], 12);
  };

/** Upright stick with a foot: pencil, straw, chopstick, lolly stick. */
export const stake =
  (bands: readonly number[], tip: number, h = 1.7, r = 0.17): Prop =>
  (m, at) =>
    m.lathe(
      at,
      [
        [r * 2.1, 0, INK],
        [r * 2.1, 0.12, INK],
        ...bands.map((dye, j): [number, number, number] => [r, 0.18 + ((h - 0.18) * j) / bands.length, dye]),
        [r, h, tip],
        [r * 0.2, h + r * 2.4, tip],
        [0, h + r * 2.4],
      ],
      6,
    );

/** Pin with a glass ball for a head. */
export const pin =
  (heads: readonly number[], h = 1.75, r = 0.32): Prop =>
  (m, at, i) => {
    const dye = pick(heads, i),
      steel = 0xdbe3ee;
    m.lathe(at, [[0.36, 0, INK], [0.3, 0.12, steel], [0.075, 0.2, steel], [0.075, h - r, INK], [r * 0.6, h - r * 0.85, dye], [r, h, dye], [r * 0.75, h + r * 0.7, 0xffffff], [r * 0.35, h + r * 0.95, dye], [0, h + r]], 8);
  };

/** Clothes peg clamped on a line. */
export const peg =
  (dyes: readonly number[]): Prop =>
  (m, at, i) => {
    for (const s of [-1, 1]) {
      const p = put(at, 0.1 * s, 0, 0, 0, -0.07 * s);
      m.box(p, 0, 0.9, 0, 0.2, 1.7, 0.42, pick(dyes, i));
      m.box(p, 0, 0.06, 0, 0.3, 0.12, 0.5, INK);
    }
    m.box(at, 0, 1.12, 0, 0.62, 0.14, 0.5, 0xc7cfdd);
  };

/** Lamp or flag on a tall thin mast that leans away from the road. */
export const mast =
  (pole: number, head: number, h = 5.2, shape: "ball" | "flag" | "shade" = "ball"): Prop =>
  (m, at, i) => {
    m.stick(v(at, 0, 0, 0), v(at, 0, h, -0.5), 0.17, 0.09, 6, pole);
    m.lathe(at, [[0.36, 0, INK], [0.36, 0.3, pole], [0.2, 0.42]], 6);
    const p = put(at, 0, h, -0.5);
    if (shape === "ball") m.lathe(p, [[0.1, -0.3, INK], [0.44, -0.1, head], [0.55, 0.26, head], [0.36, 0.6, INK], [0, 0.72]], 8, "sun", head);
    else if (shape === "shade") m.lathe(p, [[0.78, -0.42, head], [0.72, -0.34, INK], [0.8, -0.32, pole], [0.24, 0.28, INK], [0, 0.4]], 8, "sun", head);
    else {
      const tip = v(p, i % 2 ? 1.7 : -1.7, -0.4, 0.12);
      m.quad(v(p, 0, -0.85, 0), tip, v(p, 0, 0.1, 0), v(p, 0, 0.1, 0), head, "lit");
    }
  };

/** Balanced stones, scoops or anything else that comes in blobs. */
export const pile =
  (blobs: readonly (readonly [r: number, h: number, dye: number])[]): Prop =>
  (m, at, i) => {
    let y = 0;
    blobs.forEach(([r, h, dye], j) => {
      const p = put(at, 0.12 * Math.sin(i * 3 + j * 2.1), y, 0.1 * Math.cos(i * 2 + j * 1.7), i + j);
      m.lathe(p, [[r * 0.5, 0, INK], [r * 0.86, h * 0.14, dye], [r, h * 0.45, dye], [r * 0.82, h * 0.8, dye], [0, h]], 9);
      y += h * 0.93;
    });
  };

/** Bath duck. */
export const duck: Prop = (m, at) => {
  const y = 0xffd22e;
  m.lathe(at, [[0.36, 0, INK], [0.62, 0.12, y], [0.72, 0.42, y], [0.5, 0.74, y], [0, 0.82]], 9);
  const head = put(at, 0, 0.62, 0.24);
  m.lathe(head, [[0.24, 0, y], [0.42, 0.26, y], [0.4, 0.52, y], [0, 0.76]], 8);
  m.box(head, 0, 0.3, 0.44, 0.34, 0.12, 0.34, 0xff6a24);
  for (const s of [-1, 1]) m.box(head, 0.2 * s, 0.46, 0.33, 0.1, 0.14, 0.1, INK);
};

/** Half a citrus wheel on its rind. */
export const wedge =
  (rind: number, pith: number, juice: number, r = 1.5): Prop =>
  (m, at) => {
    const n = 12;
    const arc = (rad: number, j: number, z: number) => v(at, rad * Math.cos((Math.PI * j) / n), 0.1 + rad * Math.sin((Math.PI * j) / n), z);
    for (let j = 0; j < n; j++) {
      for (const s of [1, -1]) {
        const z = 0.3 * s,
          [a, b] = s > 0 ? [j, j + 1] : [j + 1, j];
        m.quad(arc(r * 0.86, a, z), arc(r, a, z), arc(r, b, z), arc(r * 0.86, b, z), rind, "lit");
        m.quad(arc(r * 0.76, a, z), arc(r * 0.86, a, z), arc(r * 0.86, b, z), arc(r * 0.76, b, z), pith, "lit");
        m.quad(arc(0.06, a, z), arc(r * 0.76, a, z), arc(r * 0.76, b, z), arc(0.06, b, z), j % 3 === 2 ? pith : juice, "lit");
      }
      m.quad(arc(r, j, 0.3), arc(r, j, -0.3), arc(r, j + 1, -0.3), arc(r, j + 1, 0.3), rind);
    }
  };

/** Shards of ice or boiled sugar fanned out of one spot. */
export const shards =
  (dyes: readonly number[], h = 2.6): Prop =>
  (m, at, i) => {
    for (let j = 0; j < 5; j++) {
      const a = (j - 2) * 0.34,
        tall = h * (1 - Math.abs(j - 2) * 0.2 + 0.08 * ((i + j) % 3));
      m.lathe(put(at, (j - 2) * 0.32, 0, 0.14 * (j % 2), j, -a), [[0.3, 0, INK], [0.36, 0.1, pick(dyes, i + j)], [0.3, tall * 0.7, pick(dyes, i + j + 1)], [0, tall]], 5);
    }
  };

/** Plant in a pot. */
export const plant =
  (pot: number, leaf: number): Prop =>
  (m, at, i) => {
    m.lathe(at, [[0.5, 0, INK], [0.52, 0.08, pot], [0.68, 0.8, INK], [0.8, 0.82, pot], [0.8, 1.05, 0x4a2f38], [0, 1]], 9);
    for (let j = 0; j < 6; j++) {
      const p = put(at, 0, 0.95, 0, (j * Math.PI) / 3 + i);
      m.quad(v(p, 0, 0, 0), v(p, 0.34, 0.8, 0.5), v(p, 0, 1.5 + 0.25 * (j % 2), 0.95), v(p, -0.34, 0.8, 0.5), leaf);
    }
  };

/** Several of one prop at other sizes. */
export const cluster =
  (prop: Prop, spots: readonly (readonly [x: number, y: number, z: number, size: number])[]): Prop =>
  (m, at, i) =>
    spots.forEach(([x, y, z, size], j) => prop(m, put(at, x, y, z, j * 1.3).scale(new T.Vector3(size, size, size)), i + j));

/** Props on top of each other. */
export const stack =
  (...parts: readonly (readonly [prop: Prop, y: number, size?: number])[]): Prop =>
  (m, at, i) =>
    parts.forEach(([prop, y, size = 1], j) => prop(m, put(at, 0, y, 0, j * 0.4).scale(new T.Vector3(size, size, size)), i + j));

/** Television aerial, bent by the wind. */
export const aerial =
  (metal: number, knob: number, h = 5.4): Prop =>
  (m, at) => {
    m.stick(v(at, 0, 0, 0), v(at, 0.1, h, -0.5), 0.13, 0.07, 5, metal);
    for (let j = 0; j < 4; j++) {
      const y = h - 0.3 - j * 0.42,
        w = 0.65 + j * 0.24;
      m.stick(v(at, 0.1 - w, y + 0.1, -0.5), v(at, 0.1 + w, y - 0.06, -0.5), 0.055, 0.055, 4, metal);
    }
    m.lathe(put(at, 0.1, h, -0.5), [[0.05, -0.1, INK], [0.2, 0.06, knob], [0.14, 0.3, knob], [0, 0.36]], 7, "sun", knob);
  };

/** Box with a handle or a knot: suitcase, lunchbox. */
export const luggage =
  (skins: readonly number[], trim: number, knot = false): Prop =>
  (m, at, i) => {
    const p = put(at, 0, 0, 0, ((i * 5) % 7) * 0.04 - 0.12),
      h = knot ? 1.05 : 1.45,
      skin = pick(skins, i);
    m.box(p, 0, 0.06, 0, 1.62, 0.12, 0.98, INK);
    m.box(p, 0, 0.12 + h / 2, 0, 1.66, h, 1, skin);
    if (knot) {
      m.box(p, 0, 0.12 + h * 0.62, 0, 1.7, 0.12, 1.04, INK);
      m.box(p, 0, 0.12 + h, 0, 0.34, 0.3, 0.34, trim);
      for (const s of [-1, 1]) m.box(put(p, 0.36 * s, 0.3 + h, 0, 0, 0.5 * s), 0, 0.05, 0, 0.62, 0.2, 0.24, trim);
    } else {
      for (const s of [-1, 1]) m.box(p, 0.52 * s, 0.12 + h / 2, 0, 0.18, h + 0.05, 1.05, trim);
      m.box(p, 0, 0.3 + h, 0, 0.6, 0.12, 0.16, INK);
    }
  };

/** Clock on a foot or a pole. The hands stand at `hour`. */
export const clock =
  (rim: number, face: number, lift = 0, hour = 11.8): Prop =>
  (m, at) => {
    if (lift) m.lathe(at, [[0.42, 0, INK], [0.36, 0.3, rim], [0.13, 0.4, rim], [0.13, lift]], 7);
    else for (const s of [-1, 1]) m.stick(v(at, 0.5 * s, 0, 0), v(at, 0.36 * s, 0.4, 0), 0.1, 0.1, 5, INK);
    const y = lift + 1,
      ring = (r: number, z: number) => Array.from({ length: 16 }, (_, j) => v(at, r * Math.sin((j * Math.PI) / 8), y + r * Math.cos((j * Math.PI) / 8), z));
    const [a, b] = [ring(0.86, 0.24), ring(0.86, -0.24)];
    for (let j = 0; j < 16; j++) m.quad(b[(j + 1) % 16], b[j], a[j], a[(j + 1) % 16], rim);
    for (const s of [1, -1]) {
      m.plate(ring(0.86, 0.24 * s), INK);
      m.plate(ring(0.72, 0.27 * s), face);
      for (const [turn, long] of [
        [hour / 12, 0.36],
        [hour % 1, 0.58],
      ]) {
        const t = turn * 2 * Math.PI;
        m.stick(v(at, 0, y, 0.31 * s), v(at, long * Math.sin(t) * s, y + long * Math.cos(t), 0.31 * s), 0.06, 0.04, 4, INK, "lit");
      }
    }
  };

/** Loose bundle of sticks. */
export const twigs =
  (dyes: readonly number[], long = 1.1): Prop =>
  (m, at, i) => {
    for (let j = 0; j < 6; j++) {
      const a = i * 1.9 + j * 1.05,
        y = 0.12 + j * 0.13;
      m.stick(v(at, -long * Math.cos(a), y, -long * 0.6 * Math.sin(a)), v(at, long * Math.cos(a), y + 0.28, long * 0.6 * Math.sin(a)), 0.11, 0.06, 5, pick(dyes, i + j));
    }
  };

/** A ball with a highlight, and a stem if it grew on a tree. */
export const ball =
  (dyes: readonly number[], r = 0.62, stem = 0): Prop =>
  (m, at, i) => {
    const dye = pick(dyes, i);
    m.lathe(at, [[r * 0.3, 0, INK], [r * 0.8, r * 0.36, dye], [r, r, dye], [r * 0.86, r * 1.5, 0xffffff], [r * 0.66, r * 1.74, dye], [0, r * 2]], 10);
    if (stem) m.stick(v(at, 0, r * 1.9, 0), v(at, 0.34, r * 3.1, -0.1), 0.05, 0.04, 4, stem);
  };

/** Thimble, bell or paper cup turned upside down. */
export const cap =
  (dye: number, band: number, r = 0.66, h = 1.15): Prop =>
  (m, at) =>
    m.lathe(at, [[r, 0, INK], [r * 1.06, 0.06, band], [r * 1.02, 0.24, dye], [r * 0.86, h * 0.55, INK], [r * 0.85, h * 0.6, dye], [r * 0.72, h * 0.86, dye], [0, h]], 10);

/** Dome stuck full of pins. */
export const cushion =
  (dye: number, heads: readonly number[]): Prop =>
  (m, at) => {
    m.lathe(at, [[0.9, 0, INK], [1.1, 0.2, dye], [1.05, 0.55, INK], [1.02, 0.6, dye], [0.6, 0.98, dye], [0, 1.1]], 11);
    heads.forEach((head, j) => {
      const a = (j * 2 * Math.PI) / heads.length + 0.4;
      const [from, to] = [v(at, 0.4 * Math.cos(a), 0.9, 0.4 * Math.sin(a)), v(at, 0.85 * Math.cos(a), 2, 0.85 * Math.sin(a))];
      m.stick(from, to, 0.04, 0.04, 4, 0xdbe3ee);
      m.lathe(at.clone().setPosition(to), [[0.05, -0.16, head], [0.2, 0, head], [0.12, 0.17, 0xffffff], [0, 0.2]], 7);
    });
  };
