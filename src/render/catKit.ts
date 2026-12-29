import * as T from "three";
import type { Puppet } from "./puppet";
import { Piece, spot } from "./stage";

// What the cats of Midnight Tokyo have in common, the giant mother and her
// kittens: their colours, the light on their fur, spots that lie on round
// bodies like stickers, and eyes that look for you.

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { lerp, clamp } = T.MathUtils;
const deg = Math.PI / 180;

export const fur = 0xfff3e2,
  ginger = 0xf59331,
  coal = 0x342846,
  pink = 0xff8fa3,
  rose = 0xff6b86,
  gum = 0xd9476b,
  ink = 0x160d26,
  cherry = 0xd22c4a,
  wine = 0x8a1a3c,
  gold = 0xffc53a,
  amber = 0xe0902a,
  cream = 0xffefd2,
  iris = 0xd6ff3e;

/** Cream fur in a neon street: violet shade, pink light from below on one side
 * and cyan on the other. The city is dark further down, so a cat is brightest
 * in the face, which begins at height `face`. */
export const neonLight = (face: number) => `
          if(dot(vSide,vSide)>.01){
            vec3 n=normalize(vSide),paint=diffuseColor.rgb;
            float key=dot(n,vec3(-.62,.66,-.42));
            vec3 lit=key>-.08?paint:key>-.55?paint*vec3(.76,.6,.82):paint*vec3(.52,.38,.68);
            float low=smoothstep(.2,.28,-n.y);
            lit=mix(lit,n.x<.35?paint*vec3(1.,.5,.66):paint*vec3(.42,.84,1.),low*.55);
            float night=1.-smoothstep(${(face * 0.2).toFixed(1)},${face.toFixed(1)},vOwn.y);
            diffuseColor.rgb=lit*mix(vec3(1.),vec3(.78,.64,.82),night);
          }`;

export interface Shell {
  at: T.Vector3;
  size: T.Vector3;
}
export type Edge = (a: number) => number;
/** Part of the skin of an ellipsoid between two edges round a middle, like a
 * sticker with or without a hole. `yaw` and `pitch` say where the middle is, the
 * edges how far away in each direction, all in degrees seen from the centre.
 * `inside` turns it over. */
export function skin({ at, size }: Shell, yaw: number, pitch: number, inner: Edge, outer: Edge, lift: number | ((a: number, u: number) => number) = 0, rings = 5, sides = 36, inside = false) {
  const turn = new T.Matrix4().makeRotationFromEuler(new T.Euler(-pitch * deg, yaw * deg, 0, "YXZ"));
  const pos: number[] = [],
    nor: number[] = [],
    idx: number[] = [];
  const d = v(0, 0, 0),
    n = v(0, 0, 0),
    s = inside ? -1 : 1;
  for (let k = 0; k <= rings; k++)
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2,
        r = lerp(inner(a), outer(a), k / rings) * deg;
      d.set(Math.sin(r) * Math.cos(a), Math.sin(r) * Math.sin(a), Math.cos(r)).applyMatrix4(turn);
      n.set(d.x / size.x, d.y / size.y, d.z / size.z).normalize();
      const up = typeof lift === "number" ? lift : lift(a, k / rings);
      pos.push(at.x + d.x * size.x + n.x * up, at.y + d.y * size.y + n.y * up, at.z + d.z * size.z + n.z * up);
      nor.push(n.x * s, n.y * s, n.z * s);
      if (!k) continue;
      const b = (k - 1) * sides + i,
        c = (k - 1) * sides + ((i + 1) % sides);
      if (inside) idx.push(b, c + sides, b + sides, b, c, c + sides);
      else idx.push(b, b + sides, c + sides, b, c + sides, c);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
export const nothing: Edge = () => 0;
export const patch = (shell: Shell, yaw: number, pitch: number, edge: Edge, lift = 0.12, rings = 5, sides = 36) => skin(shell, yaw, pitch, nothing, edge, lift, rings, sides);
/** An uneven round edge, for spots that grew and were not cut out. */
export const blot = (wide: number, tall: number, seed: number): Edge => (a) => Math.hypot(wide * Math.cos(a), tall * Math.sin(a)) * (1 + 0.09 * Math.sin(3 * a + seed) + 0.05 * Math.sin(5 * a + seed * 2.3));
/** A rectangle with soft corners. */
export const frame = (side: number, up: number, down: number): Edge => (a) => {
  const c = Math.abs(Math.cos(a)) / side,
    s = Math.abs(Math.sin(a)) / (Math.sin(a) > 0 ? up : down);
  return (c ** 5 + s ** 5) ** -0.2;
};
/** An even one: wide and tall in degrees. */
export const oval = (wide: number, tall: number): Edge => (a) => 1 / Math.hypot(Math.cos(a) / wide, Math.sin(a) / tall);

export interface EyeLook {
  /** The head, in the frame everything is drawn in. */
  head: T.Matrix4;
  /** What they look at, in the frame of the head. */
  at: T.Vector3;
  /** 0 open to 1 shut. */
  shut: number;
  /** How far the lids stay open when they are not shut, 0 to 1. */
  wide?: number;
  /** Big round pupils instead of slits. */
  moon?: boolean;
  /** Closed with pleasure. */
  glad?: boolean;
}
type Add = (name: string, build: (p: Piece) => void) => number;

/** A pair of eyes that turn in the head, with lids over them. `at` is where
 * the left one sits, `ball` its radius. Colours are for left and right. */
export function catEyes(rig: Puppet, add: Add, at: T.Vector3, ball: number, lid: [number, number], lash: [number, number], paint: [number, number] = [0xa6dd2a, iris]) {
  // A giant is looked at from very near, a kitten from across the street.
  const fine = ball > 2 ? 1 : 0.62,
    f = (n: number) => Math.max(5, Math.round(n * fine)),
    // Coarse balls have flat sides, so what lies on them has to stand off more.
    off = fine < 1 ? 2.4 : 1;
  const flat = new T.Matrix4(),
    globe: Shell = { at: v(0, 0, 0), size: v(ball, ball, ball) },
    k = ball / 3.9,
    bold = { lit: true };
  const places = [1, -1].map((s) => v(s * at.x, at.y, at.z));
  const each = (name: string, build: (p: Piece, i: number) => void) => places.map((_, i) => add(name, (p) => build(p, i)));
  const eyes = each("eye", (p) => {
    p.ball(flat, ball, ball, ball, paint[0], { lit: true, outline: 0.32 * k }, f(22));
    p.add(patch(globe, 0, 0, () => 62, 0.03 * k * off, fine < 1 ? 4 : 5, f(28)), flat, paint[1], bold);
  });
  const slits = each("slit", (p) => p.add(patch(globe, 0, 0, oval(9, 38), 0.07 * k * off, fine < 1 ? 4 : 5, f(24)), flat, ink, bold));
  const moons = each("moon", (p) => p.add(patch(globe, 0, 0, () => 43, 0.07 * k * off, fine < 1 ? 4 : 5, f(24)), flat, ink, bold));
  const glints = each("glint", (p) => {
    p.add(patch(globe, -14, 18, () => 11, 0.13 * k * off, 2, 14), flat, 0xffffff, bold);
    p.add(patch(globe, 15, -15, () => 5, 0.13 * k * off, 2, 10), flat, 0xffffff, bold);
  });
  const lids = each("lid", (p, i) => {
    const r = ball + 0.22 * k * off;
    p.add(new T.SphereGeometry(r, f(26), f(8), 0, Math.PI * 2, 0, Math.PI / 2), flat, lid[i], { outline: 0.1 * k });
    p.add(new T.TorusGeometry(r + 0.06 * k, 0.32 * k, 5, f(24), Math.PI * 0.94).rotateX(Math.PI / 2).rotateY(Math.PI * -0.03), flat, lash[i], bold);
  });
  // One line serves twice: up for a happy eye, down for a sleeping one.
  const lines = each("line", (p) => p.tube([v(-3.2, -1.1, 0), v(-1.8, 1, 0.5), v(0, 1.8, 0.7), v(1.8, 1, 0.5), v(3.2, -1.1, 0)].map((q) => q.multiplyScalar(k)), 0.48 * k, ink, bold, f(7), f(18)));

  const M = new T.Matrix4(),
    E = new T.Matrix4(),
    scale = v(1, 1, 1),
    gaze = v(0, 0, 0),
    none = 0.0001;
  return ({ head, at: goal, shut, wide = 1, moon = false, glad = false }: EyeLook) =>
    places.forEach((p, i) => {
      const s = i ? -1 : 1;
      const put = (part: number, m: T.Matrix4, show: boolean) => rig.set(part, M.multiplyMatrices(head, m).scale(scale.setScalar(show ? 1 : none)));
      gaze.copy(goal).sub(p).normalize();
      // Whoever is behind is looked for out of the corner of the eye.
      const yaw = clamp(Math.atan2(gaze.x, gaze.z), -0.5, 0.5),
        pitch = clamp(-Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.25, 0.42);
      E.copy(spot(p.x, p.y, p.z, yaw, pitch));
      put(eyes[i], spot(p.x, p.y, p.z), !glad);
      put(slits[i], E, !glad && !moon);
      put(moons[i], E, !glad && moon);
      put(glints[i], E, !glad);
      put(lids[i], spot(p.x, p.y, p.z, 0, lerp(-1.05 + 0.6 * (1 - wide), 0.92, shut), s * -0.1 * (1 - shut)), !glad);
      put(lines[i], spot(p.x + s * 0.2 * k, p.y - (glad ? 0.4 : 1) * k, p.z + (glad ? 0.77 : 1) * ball, s * 0.3, glad ? -0.08 : 0.16, glad ? 0 : Math.PI), glad || shut > 0.7);
    });
}
