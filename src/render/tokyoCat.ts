import * as T from "three";
import { startClock, type StartClock } from "../game/startClock";
import { forks, mouthAt } from "./course";
import { amber, blot, catEyes, cherry, coal, cream, frame, fur, ginger, gold, gum, ink, neonLight, nothing, oval, patch, pink, rose, type Edge, type Shell, skin, wine } from "./catKit";
import { type Arm, forePose, handPose, horn, Puppet, reach, upperPose } from "./puppet";
import { Piece, spot } from "./stage";
import type { Landmark } from "./street/plan";

// The giant lucky cat, last guest of the night. She sits straight ahead of the
// start line with her face at the height of the roof deck, and everything on
// this lap is on its way to her: the leap passes under her arm, the road comes
// home between her paws, and whoever times it right flies into her mouth.
// Lap 1 she sleeps with her arm in the air and snores. Lap 2 the smell of soup
// has woken her, she yawns and beckons. Lap 3 she is hungry. When the race is
// over, she eats.
//
// All of her is one draw call, see puppet.ts. Metres, seen from herself: +Z is
// where she looks, +X her left, and her feet stand at 0. A road runs through
// her head, so the head keeps still. Eyes, jaw, ears, arm and tail do the acting.

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { lerp, clamp, smoothstep } = T.MathUtils;
const deg = Math.PI / 180;

/** Where she sits and which way she looks. `foot` is the height of the street
 * between her paws, and size 1 is 50 m to the top of her head. Change these and
 * nothing else to move her. */
export const catAt = { x: 128, foot: -40, z: -2, yaw: -Math.PI / 2, size: 1.25 };
/** Where the city has to leave room for her, in lap metres: from the grid to the
 * jump one sees her mouth, on the way to the leap all of her. */
export const catLandmark: Landmark = {
  x: catAt.x,
  z: catAt.z,
  clear: 34,
  half: 20,
  views: [
    { from: 1870, to: 130, low: -6 },
    { from: 600, to: 730, low: -34 },
    { from: 1165, to: 1200, low: -36 },
  ],
};
/** The end of the story, see tokyoSupper.ts, which moves `since` and `bowl`.
 * `at` is where she holds it, in her own metres. Seconds since the player crossed the line: her bowl arrives at `served`, and
 * at `thanks` she has eaten and waves. */
export const supper = { since: -1, bowl: v(0, 0, 0), at: v(0, 30.8, 21.4), served: 2.05, thanks: 3.25 };
/** The way under her seat, in her own metres. */
export const catDoor = { half: 7.6, height: 8.8 };
/** The way through her head: the tongue lies at `floor`, from the lips to the
 * flap at the back of her neck. */
export const catThroat = { floor: 30.5, half: 4.6, from: 12.5, to: -12 };

/** How far it is from a middle at this pitch to the seam between her face and
 * the back of her head. */
const seam = (pitch: number): Edge => (a) => Math.atan2(Math.cos(pitch * deg), Math.sin(pitch * deg) * Math.sin(a)) / deg + 0.6;

export function giantCat(scene: T.Scene) {
  const rig = new Puppet(neonLight(31), new T.Sphere(v(0, 32, 0), 64), [260, 420]);
  const add = (name: string, build: (p: Piece) => void, bind?: T.Matrix4) => {
    const p = new Piece(name);
    build(p);
    return rig.part(p, bind);
  };
  const { x, foot, z, yaw, size } = catAt;
  const place = spot(x, foot, z, yaw).scale(v(size, size, size));
  const home = place.clone().invert();
  /** The way the karts take through her. */
  const slide = forks.find((f) => f.name === "Cat's Mouth");
  const flat = new T.Matrix4();
  const blob = (p: Piece, { at, size }: Shell, paint: number, outline = 0.4, detail = 30) => p.ball(flat.clone().setPosition(at), size.x, size.y, size.z, paint, { outline }, detail);

  // ---- Under her: she crouches over the street, and it runs between her -----
  const under = add("under", (p) => {
    for (const s of [-1, 1]) {
      const flank: Shell = { at: v(s * 14, 7.6, -1), size: v(5.9, 9.8, 15) };
      blob(p, flank, fur, 0.4, 22);
      p.add(patch(flank, s * 100, 18, blot(40, 40, s + 2)), flat, s > 0 ? coal : ginger);
      // Tabby marks run down over her hips.
      for (const yaw of [55, 84, 146]) p.add(patch(flank, s * yaw, yaw === 84 ? -30 : 4, oval(4, 30), 0.14, 3, 20), flat, amber);
    }
    // The inside of her legs and her belly, seen from the street: an arch of
    // fur that hangs down a little in the middle, darker the deeper you are.
    const n = 14,
      m = 22,
      reach = 15.4;
    const wall = (k: number, z: number) => {
      const a = (k / m) * Math.PI,
        deep = 1 - (z / reach) ** 2,
        r = (Math.abs(Math.cos(a) / catDoor.half) ** 3.4 + Math.abs(Math.sin(a) / (catDoor.height + 0.6)) ** 3.4) ** (-1 / 3.4);
      return v(Math.cos(a) * r, Math.sin(a) * r - 1.1 * deep * Math.max(0, Math.sin(a)) ** 6, z);
    };
    const sheet = (from: number, to: number, a: number, b: number, paint: number, lift = 0) => {
      const pos: number[] = [],
        idx: number[] = [];
      const [w, h] = [b - a, Math.max(1, Math.round((to - from) / 2.2))];
      for (let i = 0; i <= h; i++) for (let k = 0; k <= w; k++) {
        const q = wall(a + k, lerp(from, to, i / h));
        q.x *= 1 - lift / 8;
        q.y -= lift * Math.max(0, Math.sin(((a + k) / m) * Math.PI));
        pos.push(q.x, q.y, q.z);
        if (!i || !k) continue;
        const c = (i - 1) * (w + 1) + k - 1;
        idx.push(c, c + w + 2, c + 1, c, c + w + 1, c + w + 2);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      p.add(g, flat, paint, { lit: true });
    };
    const shade = [0xf4dccb, 0xecc6b6, 0xdfae9f, 0xd49a8f, 0xdfae9f, 0xecc6b6, 0xf4dccb];
    shade.forEach((paint, i) => sheet(lerp(-reach, reach, i / shade.length), lerp(-reach, reach, (i + 1) / shade.length), 0, m, paint));
    // Stripes from both sides that do not meet, as on the belly of a tabby.
    for (let i = 0; i < 6; i++) {
      const z = lerp(-12, 12, i / 5);
      sheet(z - 0.8, z + 0.8, 0, i % 2 ? 8 : 6, i % 2 ? 0xe08a34 : 0x4a3558, 0.12);
      sheet(z - 0.8, z + 0.8, i % 2 ? 16 : 14, m, i % 2 ? 0x4a3558 : 0xe08a34, 0.12);
    }
    sheet(-6, 6, 9, 13, 0xf3b7bd, 0.1);
    // A soft edge at both ends, where the light catches the fur.
    for (const z of [-reach, reach]) p.tube(Array.from({ length: m + 1 }, (_, k) => wall(k, z)), 0.75, fur, { outline: 0.3 }, 6, 24);
  });
  // One paw lies at the kerb where you come out. It feels you coming.
  const restAt = v(-13, 0, 16.4);
  const rest = add("resting paw", (p) => {
    p.ball(spot(0, 2.1, 0, 0.3), 3.3, 2.5, 4.4, fur, { outline: 0.35 }, 20);
    for (const [x, z] of [[-2.1, 3.4], [-0.2, 4.4], [1.7, 4.2]]) {
      p.ball(spot(x + 0.6, 1.5, z), 1.25, 1.35, 1.7, fur, { outline: 0.28 }, 12);
    }
  });
  const claws = add("claws", (p) => {
    for (const [x, z] of [[-2.1, 3.4], [-0.2, 4.4], [1.7, 4.2]]) p.add(horn(new T.CatmullRomCurve3([v(x + 0.6, 1.5, z + 0.6), v(x + 0.65, 1.7, z + 2), v(x + 0.7, 0.7, z + 3)]), (u) => 0.42 - 0.34 * u, 6, 8), flat, cream, { lit: true, outline: 0.1 });
  });

  // ---- What sits still: hips, legs, paws -----------------------------------
  const hips: Shell = { at: v(0, 18.4, -1), size: v(16.2, 8.4, 14.4) };
  const base = add("base", (p) => {
    blob(p, hips, fur, 0.4, 22);
    p.add(patch(hips, 205, 12, blot(44, 34, 1)), flat, ginger);
    p.add(patch(hips, 112, 6, blot(26, 32, 4)), flat, coal);
    for (const s of [-1, 1]) {
      // A round thigh on the cushion, and a short leg that hangs over its edge.
      const thigh: Shell = { at: v(s * 11.4, 15.8, 8.4), size: v(6, 4.4, 8) };
      blob(p, thigh, fur, 0.4, 18);
      if (s < 0) p.add(patch(thigh, -62, 34, blot(44, 34, 2)), flat, ginger);
      p.ball(spot(s * 12.4, 14.6, 13.6), 4.2, 4.2, 4.2, fur, { outline: 0.4 }, 10);
      p.add(horn(new T.LineCurve3(v(s * 12.4, 14.6, 13.6), v(s * 13, 5.6, 17.6)), () => 4.1, 3, 16), flat, fur, { outline: 0.4 });
      // The sole of the foot looks at you, with everything a cat has on it.
      const m = spot(s * 13.1, 6.1, 20.4, s * 0.16, -0.1);
      p.ball(m.clone().multiply(spot(0, -0.2, 0)), 5, 5.6, 3, fur, { outline: 0.4 }, 18);
      for (const [x, y] of [[-3.5, 3.4], [-1.2, 5.2], [1.2, 5.2], [3.5, 3.4]]) {
        p.ball(m.clone().multiply(spot(x, y, 0.5)), 1.72, 1.85, 2.5, fur, { outline: 0.3 }, 10);
        p.ball(m.clone().multiply(spot(x * 1.02, y + 0.05, 2.6)), 0.92, 1.08, 0.6, pink, {}, 8);
      }
      p.ball(m.clone().multiply(spot(0, -0.9, 2.5)), 2.5, 2.05, 0.8, pink, {}, 12);
      for (const x of [-1.5, 1.5]) p.ball(m.clone().multiply(spot(x, -1.9, 2.45)), 1.5, 1.3, 0.72, pink, {}, 9);
    }
  });

  // ---- Chest, bib, collar and the coin -------------------------------------
  const waist = v(0, 18, 0);
  // Her shoulders have to stay below the road through her head.
  const ribs: Shell = { at: v(0, 21.2, 1), size: v(13.4, 8.6, 13.4) };
  const chest = add("chest", (p) => {
    blob(p, ribs, fur, 0.4, 24);
    p.add(patch(ribs, 170, 20, blot(40, 32, 5)), flat, ginger);
    // A bib, because she knows what is coming.
    const bib = (grow: number): Edge => (a) => (Math.sin(a) > 0 ? 24 : 38 - 5 * Math.cos(4 * a)) + grow;
    p.add(patch(ribs, 0, 2, bib(2.6), 0.22, 4, 40), flat, gold, { lit: true });
    p.add(patch(ribs, 0, 2, bib(0), 0.4, 5, 40), flat, cherry);
    // A paw print, stitched on her left.
    for (const [x, y, w, h] of [[0, 0, 7.4, 6], [-10, 5, 3.2, 3.9], [-3.6, 9.6, 3.4, 4.1], [4.2, 9.6, 3.4, 4.1], [10.6, 5, 3.2, 3.9]]) p.add(patch(ribs, 21 + x, -15 + y, blot(w, h, 0), 0.55, 2, 14), flat, cream, { lit: true });
    p.add(new T.TorusGeometry(11.1, 1.35, 6, 36).rotateX(Math.PI / 2), spot(0, 27.4, 0.8, 0, 0.05), cherry, { outline: 0.28 });
    p.add(new T.TorusGeometry(12.4, 0.34, 4, 36).rotateX(Math.PI / 2), spot(0, 27.4, 0.8, 0, 0.05), gold, { lit: true });
    // Tied at the back with a bow, for those who come from behind.
    for (const s of [-1, 1]) {
      p.ball(spot(s * 3.3, 26.8, -12.6, s * 0.2, 0, s * 0.3), 3.2, 2, 1, cherry, { outline: 0.25 }, 10);
      p.add(horn(new T.CatmullRomCurve3([v(s * 0.6, 27.2, -13), v(s * 2.2, 23.6, -14), v(s * 3.1, 19.6, -15.2)]), (u) => 0.5 + 0.9 * u, 5, 6), flat, cherry, { outline: 0.2 });
    }
    p.ball(spot(0, 26.6, -13.1), 1.3, 1.4, 1, wine, { outline: 0.2 }, 8);
    // Her right arm holds the coin she keeps the change in.
    p.add(horn(new T.CatmullRomCurve3([v(-11, 25, 2.4), v(-15, 20.8, 7.6), v(-12.4, 17.2, 13.4), v(-7.4, 17.8, 15.8)]), (u) => 3.8 - 0.7 * u, 10, 12), flat, fur, { outline: 0.38 });
    const coin = spot(-4.6, 19.6, 15.4, -0.12, -0.1, 0.16);
    p.add(new T.CylinderGeometry(1, 1, 1, 32).rotateX(Math.PI / 2).scale(4.4, 6.6, 1.3), coin, gold, { lit: true, outline: 0.35 });
    p.add(new T.TorusGeometry(1, 0.055, 4, 28).scale(3.8, 5.9, 3), coin.clone().multiply(spot(0, 0, 0.66)), amber, { lit: true });
    for (let i = 0; i < 4; i++) p.box(coin.clone().multiply(spot(0, 4.6 - i * 0.9, 0.72)), 2.3 + i * 0.9, 0.32, 0.2, amber, { lit: true });
    p.ball(coin.clone().multiply(spot(0, -2.5, 0.6)), 1.9, 1.5, 0.32, amber, { lit: true }, 12);
    for (const [x, y] of [[-2.1, -0.5], [-0.75, 0.4], [0.75, 0.4], [2.1, -0.5]]) p.ball(coin.clone().multiply(spot(x, y, 0.6)), 0.6, 0.78, 0.3, amber, { lit: true }, 8);
    p.ball(spot(-7.1, 17.6, 16.5), 3.5, 3.1, 2.9, fur, { outline: 0.35 }, 12);
    for (const x of [-8.8, -6.9, -5.1]) p.ball(spot(x, 17.4 + (x + 7) * 0.1, 18.7), 1.05, 1.3, 1, fur, { outline: 0.22 }, 8);
  });
  const bellAt = v(0, 26.2, 13.2);
  const bell = add(
    "bell",
    (p) => {
      p.ball(spot(0, -2, 0.6), 2.4, 2.4, 2.4, gold, { lit: true, outline: 0.3 }, 22);
      p.add(new T.TorusGeometry(2.41, 0.24, 6, 28).rotateX(Math.PI / 2), spot(0, -1.8, 0.6), amber, { lit: true });
      p.ball(spot(0, -3.1, 2.4), 0.62, 0.62, 0.4, ink, { lit: true }, 12);
      p.box(spot(0, -3.9, 2.1, 0, 0.5), 0.36, 1.4, 0.4, ink, { lit: true });
    },
    flat.clone().setPosition(bellAt),
  );

  // ---- Head: hollow, with a mouth in front and a flap behind ---------------
  const skull: Shell = { at: v(0, 39.3, 1), size: v(15, 12, 12.5) };
  const lips = { pitch: -36, edge: frame(20.5, 20.5, 20) },
    nape = { pitch: -24, edge: frame(27, 22, 31) };
  const { floor, half } = catThroat;
  /** The room inside her: an arch of so many metres to either side. */
  const vault = (wide: number, high: number, a: number) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    const r = (Math.abs(c / wide) ** 2.6 + Math.abs(s / high) ** 2.6) ** (-1 / 2.6);
    return [c * r, s * r];
  };
  const head = add("head", (p) => {
    p.add(skin(skull, 0, lips.pitch, lips.edge, seam(lips.pitch), 0, 8, 50), flat, fur, { outline: 0.42 });
    p.add(skin(skull, 180, nape.pitch, nape.edge, seam(nape.pitch), 0, 7, 44), flat, fur, { outline: 0.42 });
    // Coal round one ear, ginger round the other, three stripes between them.
    p.add(patch(skull, 62, 38, blot(36, 30, 3), 0.1, 6, 36), flat, coal);
    p.add(patch(skull, -58, 42, blot(35, 29, 1), 0.1, 6, 36), flat, ginger);
    p.add(patch(skull, 180, 40, blot(36, 20, 2), 0.12, 5, 36), flat, ginger);
    for (const [x, l] of [[-10, 9], [0, 13], [10, 9]]) p.add(patch(skull, x, 47, (a) => 1 / Math.hypot(Math.cos(a) / 2.6, Math.sin(a) / l), 0.22, 3, 24), flat, amber);
    for (const s of [-1, 1]) {
      // Cheeks and the two halves of her snout.
      p.ball(spot(s * 10.1, 37.4, 6.8), 4.4, 3.8, 4.6, fur, {}, 18);
      p.ball(spot(s * 2.7, 38.1, 12.7), 3.25, 2.3, 2.4, 0xffffff, { outline: 0.2 }, 20);
      p.ball(spot(s * 10.6, 39.2, 9.9, s * 0.75, 0.1), 2.1, 1.25, 0.5, pink, { lit: true }, 14);
      for (const [x, y] of [[2, 38.7], [3.3, 38.2], [2.4, 37.3]]) p.ball(spot(s * x, y, 14.95 - 0.14 * x), 0.19, 0.19, 0.12, coal, { lit: true }, 6);
    }
    p.ball(spot(0, 40.3, 14.1), 1.7, 1.1, 0.95, rose, { lit: true, outline: 0.18 }, 16);
    p.ball(spot(-0.5, 40.75, 14.85), 0.5, 0.26, 0.2, 0xffd9e0, { lit: true }, 8);
    p.tube([v(0, 39.4, 14.6), v(0, 36.6, 14.4)], 0.18, ink, { lit: true }, 6);
    // The corners of her mouth, up in the cheeks, open or shut.
    for (const s of [-1, 1]) p.tube([v(s * 5.2, 35.9, 13), v(s * 6.6, 36.3, 12.6), v(s * 7.7, 37.4, 12)], 0.24, ink, { lit: true }, 6);
    // Two milk teeth under her lip, and nothing to be afraid of.
    for (const s of [-1, 1]) p.add(new T.LatheGeometry([[0.75, 0], [0.72, -0.8], [0.45, -1.5], [0.05, -1.75]].map(([r, y]) => new T.Vector2(r, y)).reverse(), 12), spot(s * 3.1, 36.4, 11.6), 0xffffff, { lit: true, outline: 0.14 });
  });
  const inside = add("inside", (p) => {
    const from = 9,
      to = -11.4;
    const swell = (z: number) => Math.sin(((z - from) / (to - from)) * Math.PI);
    const arch = (z: number, grow = 0, n = 20) => Array.from({ length: n + 1 }, (_, k) => {
      const [x, y] = vault(half + 0.8 + 1.5 * swell(z) + grow, 6.2 + 1.7 * swell(z) + grow, (k / n) * Math.PI);
      return v(x, floor - 0.1 + y, z);
    });
    /** A strip between two lines of points, seen from the side where `a` runs
     * against the clock and `b` lies further away. */
    const strip = (a: T.Vector3[], b: T.Vector3[], paint: number) => {
      const pos: number[] = [];
      for (let i = 1; i < a.length; i++) for (const q of [a[i - 1], b[i], b[i - 1], a[i - 1], a[i], b[i]]) pos.push(q.x, q.y, q.z);
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      p.add(g, flat, paint, { lit: true });
    };
    // Pink at the lips and golden at the back, so that an open mouth shines.
    const warm = [0xd9476b, 0xe65568, 0xf06a62, 0xfa845a, 0xff9f55, 0xffba5a, 0xffd06a];
    warm.forEach((paint, i) => {
      const [a, b] = [lerp(from, to, i / warm.length), lerp(from, to, (i + 1) / warm.length)];
      strip(arch(a), arch((a + b) / 2), paint);
      strip(arch((a + b) / 2), arch(b), paint);
      if (i) p.tube(arch(a, -0.12, 12), 0.3, i % 2 ? 0xc93a62 : 0xffe0a0, { lit: true }, 5, 14);
    });
    // Gums, from the hole in her face to the first arch, so nothing gapes.
    const n = 56,
      edge = skin(skull, 0, lips.pitch, lips.edge, (a) => lips.edge(a) + 0.01, 0.05, 1, n).getAttribute("position");
    const around = Array.from({ length: n + 1 }, (_, i) => i % n);
    strip(around.map((i) => v(0, 0, 0).fromBufferAttribute(edge, i)), around.map((i) => {
      const a = (i / n) * Math.PI * 2,
        [x, y] = vault(half + 0.8, 6.2, a);
      return v(x, floor - 0.1 + Math.max(0, y), from);
    }), 0xb93058);
    // The back wall, golden all the way out to her neck, with the doorway in it.
    const doorway = Array.from({ length: 21 }, (_, k) => vault(5, 7.2, (k / 20) * Math.PI)).map(([x, y]) => v(x, floor + y, to));
    strip(arch(to, 3), doorway, 0xffd97a);
    // From outside: fur, drawn in to the frame of the door.
    const rear = skin(skull, 180, nape.pitch, nape.edge, (a) => nape.edge(a) + 0.01, 0.05, 1, n).getAttribute("position");
    const hem = around.map((i) => v(0, 0, 0).fromBufferAttribute(rear, i));
    strip(hem, hem.map((q) => {
      const [x, y] = vault(5.3, 7.5, Math.atan2(q.y - floor - 2.4, q.x));
      return v(x, floor - 0.4 + Math.max(0, y), to - 0.2);
    }), 0xe9d3cf);
    p.tube(Array.from({ length: 15 }, (_, k) => vault(5.1, 7.3, (k / 14) * Math.PI)).map(([x, y]) => v(x, floor + y, -11.7)), 0.55, gold, { lit: true, outline: 0.2 }, 6, 18);
    p.box(spot(0, floor - 0.5, -1.2), 2 * half + 3.4, 0.4, 20.4, 0xa82c54, { lit: true });
    // Lamps on the walls, low and to the side. The middle is for driving.
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        const z = 5.4 - i * 4.4,
          x = s * (half + 0.45 + 1.3 * swell(z));
        p.ball(spot(x, floor + 3.2, z), 0.42, 0.66, 0.52, 0xfff0b8, { lit: true, outline: 0.08 }, 10);
      }
    // Everything she had for supper.
    const bowlAt = (x: number, y: number, z: number, r: number, paint: number) => p.spin(spot(x, y, z), [[r * 0.45, 0], [r, r * 0.62], [r * 0.9, r * 0.6], [r * 0.4, r * 0.16], [0.01, r * 0.16]], paint, { lit: true }, 0, 360, 10);
    for (const [x, z, n, r] of [[5.6, 3.2, 5, 1], [-6, 1, 7, 0.95], [6.1, -3.4, 4, 1], [-5.6, -5.6, 3, 0.95]]) for (let i = 0; i < n; i++) bowlAt(x + 0.14 * Math.sin(i * 2.7), floor + i * 0.44, z + 0.12 * Math.cos(i * 3.1), r, [cherry, cream, 0x2f8f86, gold][(i + n) % 4]);
    // And one fish, politely finished.
    const bone = (at: T.Matrix4) => {
      p.box(at, 5.4, 0.22, 0.22, cream, { lit: true });
      for (let i = 0; i < 6; i++) p.box(at.clone().multiply(spot(-1.7 + i * 0.72, 0, 0, 0, 0, 0.22)), 0.2, 2 - Math.abs(i - 2) * 0.28, 0.2, cream, { lit: true });
      p.add(new T.CylinderGeometry(1.05, 1.05, 0.3, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), at.clone().multiply(spot(3.1, 0, 0)), cream, { lit: true, outline: 0.08 });
      p.add(new T.CylinderGeometry(0.95, 0.95, 0.3, 3).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), at.clone().multiply(spot(-3, 0, 0)), cream, { lit: true, outline: 0.08 });
      p.ball(at.clone().multiply(spot(3.2, 0.25, 0.2)), 0.22, 0.22, 0.12, ink, { lit: true }, 8);
    };
    bone(spot(-6.2, floor + 3.9, -2.6, Math.PI / 2, -0.12, 0.1));
  });
  const tongue = add("tongue", (p) => {
    // Runs from the lips to the back, a little hollow in the middle.
    const n = 14,
      m = 10,
      pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        z = lerp(8.6, -11.4, u),
        w = 4.4;
      for (let k = 0; k <= m; k++) {
        const a = (k / m) * 2 - 1;
        pos.push(a * w, floor - 0.06 - (Math.abs(a) > 0.85 ? (Math.abs(a) - 0.85) * 3 : 0) - 0.1 * Math.max(0, 1 - Math.abs(a) * 5), z);
        if (!i || !k) continue;
        const b = (i - 1) * (m + 1) + k - 1;
        idx.push(b, b + m + 2, b + m + 1, b, b + 1, b + m + 2);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    p.add(g, flat, rose, { lit: true });
    // This way, please.
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.box(spot(s * 0.95, floor + 0.03, 5.4 - i * 4.4, s * 0.72), 2.7, 0.05, 0.72, 0xffd9c4, { lit: true });
  });
  // With her mouth open she puts it out, as far as the gap in the road is, and
  // that is the bridge to her. It goes back in with the lips.
  const reachOut = slide?.gap ? slide.point(slide.gap.end).applyMatrix4(home).z : 32,
    tasteAt = v(0, floor, 9);
  const taste = add("tongue out", (p) => {
    const long = reachOut - tasteAt.z,
      // Few steps along the way and many round the tip.
      steps = [0, 0.2, 0.4, 0.6, 0.74, 0.82, 0.87, 0.91, 0.945, 0.97, 0.987, 0.997, 1],
      n = steps.length - 1;
    const cut: [number, number][] = [[0, -0.06], [3.5, -0.06], [4.1, 0.14], [4.6, 0.02], [4.7, -0.5], [3.4, -1.15], [0, -1.35]];
    const round = [...cut, ...cut.slice(1, -1).reverse().map(([o, u]) => [-o, u] as [number, number])];
    const pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = steps[i],
        z = long * u,
        // Round at the end, and only the very tip hangs down.
        w = u > 0.8 ? Math.sqrt(Math.max(0.01, 1 - ((u - 0.8) / 0.2) ** 2)) : 1,
        sag = -0.8 * smoothstep(u, 0.93, 1);
      for (const [o, y] of round) pos.push(o * w, (y < -0.2 ? y * (1 - 0.5 * u) : y) + sag, z);
      if (i) for (let k = 0; k < round.length; k++) {
        const [a, b] = [(i - 1) * round.length + k, (i - 1) * round.length + ((k + 1) % round.length)];
        idx.push(a, b + round.length, b, a, a + round.length, b + round.length);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    p.add(g, flat, rose, { lit: true, outline: 0.2 });
    for (let i = 0; 3 + i * 4.4 < long - 3; i++) for (const s of [-1, 1]) p.box(spot(s * 0.95, 0.03, 3 + i * 4.4, s * 0.72), 2.7, 0.05, 0.72, 0xffd9c4, { lit: true });
  });
  // The jaw turns under her cheeks. Shut, it is only a chin.
  const hingeAt = v(0, 35.4, 1.5);
  const jaw = add("jaw", (p) => {
    // It stands out a little under her lip and sinks into the cheeks at the
    // sides, so that shut it leaves one line and no edge.
    const edge = frame(26, 31, 36),
      upward = (a: number) => smoothstep(Math.sin(a), 0.1, 0.75);
    const chin = (a: number, u: number) => lerp(0.5, lerp(-1.1, 0.42, upward(a)), smoothstep(u, 0.86, 1));
    const lining: Shell = { at: skull.at, size: skull.size.clone().addScalar(-0.9) };
    p.add(skin(skull, 0, -46.5, nothing, edge, chin, 8, 40), flat, fur);
    p.add(skin(lining, 0, -46.5, nothing, edge, (a, u) => -1.4 * u * (1 - upward(a)), 6, 40, true), flat, gum, { lit: true });
    // The lip between the two, and the smile it draws when it is shut.
    const rim = (shell: Shell, lift: number, from: number, to: number) => {
      const g = skin(shell, 0, -46.5, (k) => edge(k) - 0.01, edge, lift, 1, 96).getAttribute("position");
      return Array.from({ length: 25 }, (_, i) => v(0, 0, 0).fromBufferAttribute(g, 96 + Math.round((lerp(from, to, i / 24) / 360) * 96)));
    };
    const [a, b] = [rim(skull, 0.3, 28, 152), rim(lining, 0, 28, 152)];
    p.add(new T.TubeGeometry(new T.CatmullRomCurve3(a.map((q, i) => q.clone().lerp(b[i], 0.55))), 28, 0.6, 8), flat, 0xf7a79f, { lit: true });
    p.tube(rim(skull, 0.42, 54, 126), 0.24, ink, { lit: true }, 6, 20);
    for (const s of [-1, 1]) p.add(new T.LatheGeometry([[0.7, -0.2], [0.68, 0.7], [0.42, 1.35], [0.05, 1.6]].map(([r, y]) => new T.Vector2(r, y)), 10), spot(s * 4.3, 35.4, 11.2), 0xffffff, { lit: true, outline: 0.12 });
    for (const x of [-1.5, 0, 1.5]) p.ball(spot(x, 35.3, 12.3), 0.62, 0.72, 0.4, 0xffffff, { lit: true, outline: 0.1 }, 8);
  });
  // The flap in her neck. From inside it is only light, so that the way in
  // glows and nothing stands in it. The paw print is for those outside.
  const flap = add("cat flap", (p) => {
    const door = Array.from({ length: 17 }, (_, k) => vault(4.7, 6.9, (k / 16) * Math.PI)) as [number, number][];
    const sheet = door.map(([x, y]) => [x, y - 7.1] as [number, number]);
    p.slab(flat, sheet, 0.24, 0xffe59a, { lit: true, outline: 0.16 });
    p.slab(spot(0, -0.35, -0.16), sheet.map(([x, y]) => [x * 0.9, y * 0.92] as [number, number]), 0.1, 0xffb03a, { lit: true });
    p.ball(spot(0, -4.4, -0.24), 1.5, 1.2, 0.12, wine, { lit: true }, 12);
    for (const [x, y] of [[-1.7, -2.7], [-0.6, -2], [0.6, -2], [1.7, -2.7]]) p.ball(spot(x, y, -0.24), 0.55, 0.7, 0.12, wine, { lit: true }, 10);
  });
  const whiskers = [1, -1].map((s) =>
    add("whiskers", (p) => {
      for (const k of [-1, 0, 1]) p.add(horn(new T.CatmullRomCurve3([v(0, k * 0.8, 0), v(s * 6, k * 2.1 + 0.6, 0.6), v(s * 12, k * 3.8 - 0.4, -1.4)]), (u) => 0.31 - 0.23 * u, 10, 6), flat, ink, { lit: true });
    }),
  );
  const ears = [1, -1].map((s) =>
    add("ear", (p) => {
      const ear = [[5.7, -2], [5.3, 1.4], [4.2, 4.8], [2.5, 7.9], [1, 9.8], [0.05, 10.4]] as [number, number][];
      p.add(new T.LatheGeometry(ear.map(([r, y]) => new T.Vector2(r, y)), 24).scale(1, 1, 0.5), flat, s > 0 ? coal : ginger, { outline: 0.35 });
      p.add(new T.LatheGeometry(ear.map(([r, y]) => new T.Vector2(r * 0.7, y * 0.74)), 20).scale(1, 1, 0.42), spot(0, 0.2, 1.2), pink);
    }),
  );

  const look = catEyes(rig, add, v(6.4, 43.3, 10.5), 3.9, [coal, ginger], [0x8d6fae, ink]);

  // ---- The arm that calls the city -----------------------------------------
  const upper = 12,
    fore = 20.5;
  const arm: Arm = {
    shoulder: v(10.6, 25, 1.6),
    upper,
    fore,
    parts: [
      add("upper arm", (p) => {
        p.add(horn(new T.LineCurve3(v(0, -1.5, 0), v(0, upper, 0)), (u) => 4.6 - 0.7 * u, 4, 18), flat, fur, { outline: 0.38 });
        p.ball(flat, 4.7, 4.7, 4.7, fur, { outline: 0.38 }, 14);
        p.ball(spot(0, upper, 0), 3.95, 3.95, 3.95, fur, { outline: 0.38 }, 14);
      }),
      add("forearm", (p) => {
        p.add(horn(new T.LineCurve3(v(0, 0, 0), v(0, fore, 0)), (u) => 3.95 - 0.7 * smoothstep(u, 0, 0.7), 8, 18), flat, fur, { outline: 0.38 });
        // Two rings of coal, like sleeves pushed up.
        for (const y of [11.4, 14.8]) p.add(new T.CylinderGeometry(3.36, 3.5, 1.6, 24, 1, true), spot(0, y, 0), coal);
      }),
      add("paw", (p) => {
        p.ball(spot(0, 2.5, 0), 4.7, 4.6, 4, fur, { outline: 0.4 }, 18);
        for (const [x, y] of [[-3.3, 5.2], [-1.15, 6.5], [1.15, 6.5], [3.3, 5.2]]) {
          p.ball(spot(x, y, 0.4), 1.65, 1.8, 2.15, fur, { outline: 0.3 }, 11);
          p.ball(spot(x, y - 0.1, 2.3), 0.9, 1.05, 0.5, pink, {}, 9);
        }
        p.ball(spot(0, 1.9, 3.6), 2.35, 1.9, 0.8, pink, {}, 13);
        for (const x of [-1.4, 1.4]) p.ball(spot(x, 1, 3.5), 1.4, 1.25, 0.72, pink, {}, 10);
      }),
    ],
    // The elbow stays up beside her ear, because the slide passes below it.
    bend: v(1, 0.5, -0.9),
  };

  // ---- Tail: the slide. It follows the branch the karts drive -------------
  const tail = slide && add("tail", (p) => {
    // World metres along the branch, put into her own frame at the end.
    const { half: lane, length } = slide,
      step = 2.4;
    const at = (m: number) => slide.point(m / length);
    /** Metres in front of her middle, and away from it. */
    const ahead = (m: number) => at(m).applyMatrix4(home).z,
      away = (m: number) => Math.hypot(at(m).x - x, at(m).z - z) / size;
    // It begins at the flap and ends where it leaves her for the road.
    let from = 0;
    while (from < length && ahead(from) > catThroat.to + 2.2) from++;
    let to = from + 60;
    while (to < length - 20 && away(to) < 23.4) to++;
    const n = Math.round((to - from) / step);
    // Half a cross-section: the floor, a soft edge, a round belly.
    const cut: [out: number, up: number][] = [[0, 0.11], [lane - 0.25, 0.11], [lane + 0.2, 0.75], [lane + 0.75, 1.42], [lane + 1.3, 1.5], [lane + 1.75, 0.9], [lane + 1.8, -0.3], [lane + 1.2, -1.6], [lane - 0.5, -2.5], [0, -2.8]];
    const round = [...cut, ...cut.slice(1, -1).reverse().map(([o, u]) => [-o, u] as [number, number])];
    const rings = Array.from({ length: n + 1 }, (_, i) => {
      const m = lerp(from, to, i / n),
        q = at(m),
        f = at(m + 0.8).sub(at(m - 0.8)).setY(0).normalize(),
        // Towards the tip it thins out, but the floor stays as wide.
        thin = (1 - 0.85 * smoothstep(m, to - 26, to)) * lerp(0.3, 1, smoothstep(m, from, from + 7)),
        rim = (1 - smoothstep(m, to - 6, to)) * smoothstep(m, from, from + 5);
      return round.map(([o, u]) => {
        const out = Math.abs(o) > lane ? Math.sign(o) * (lane + (Math.abs(o) - lane) * thin) : o,
          up = u > 0.2 ? 0.11 + (u - 0.11) * rim : u < 0 ? u * thin : u;
        return v(q.x - f.z * out, q.y + up, q.z + f.x * out).applyMatrix4(home);
      });
    });
    const k = round.length;
    const band = (a: number, b: number, paint: number) => {
      const pos: number[] = [],
        idx: number[] = [];
      for (let i = a; i <= b; i++) for (const q of rings[i]) pos.push(q.x, q.y, q.z);
      for (let i = 0; i < b - a; i++) for (let j = 0; j < k; j++) {
        const [c, d] = [i * k + j, i * k + ((j + 1) % k)];
        idx.push(c, d, d + k, c, d + k, c + k);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      p.add(g, flat, paint, { outline: 0.3 });
    };
    // Rings of fur. They run past under the wheels and show how fast you are.
    const wide = 3;
    for (let i = 0, k = 0; i < n; i += wide, k++) band(i, Math.min(n, i + wide), i > n - 5 * wide ? (k % 2 ? 0x55467a : 0x6d5c98) : k % 2 ? fur : ginger);
    // Somebody has walked down here before you.
    for (let m = from + 6, k = 0; m < to - 3; m += 5.2, k++) {
      const f = at(m + 0.8).sub(at(m - 0.8)),
        q = at(m),
        pin = home.clone().multiply(spot(q.x, q.y + 0.15, q.z, Math.atan2(f.x, f.z), -Math.atan2(f.y, Math.hypot(f.x, f.z))));
      const dot = (x: number, z: number, rx: number, rz: number) => p.add(new T.CircleGeometry(1, 9).rotateX(-Math.PI / 2).scale(rx, 1, rz), pin.clone().multiply(spot(x + (k % 2 ? 0.9 : -0.9), 0, z)), m > to - 26 ? 0xc9b8f0 : 0xb85f1c, { lit: true });
      dot(0, 0, 0.62, 0.5);
      for (const [x, z] of [[-0.66, 0.62], [-0.24, 0.95], [0.24, 0.95], [0.66, 0.62]]) dot(x, z, 0.22, 0.28);
    }
    // Where it grows. It leaves her back between the two turns of the slide, so
    // that whoever is on the lower one passes under it.
    const [a, b, c] = [20, 30, 42].map((m, i) => {
      const q = at(from + m);
      return q.setY(q.y - 4.8 + i * 1.3).applyMatrix4(home);
    });
    p.add(horn(new T.CatmullRomCurve3([v(0, 23, -8), v(lerp(0, a.x, 0.4), 24.6, -15.4), a, b, c]), (u) => 2.4 - 0.7 * u * u, 20, 14), flat, ginger, { outline: 0.35 });
  });

  // ---- Who lives in there ---------------------------------------------------
  // Eight ants moved in when the rents went up. They always wave.
  const folk = [0, 1].map((group) =>
    add("lodgers", (p) => {
      for (let i = 0; i < 4; i++) {
        const side = (i + group) % 2 ? 1 : -1,
          m = spot(side * (4.95 + 0.35 * (i % 2)), floor, 6.4 - 3.9 * i - 1.9 * group, -side * 0.95),
          skinTone = [0x4db3e6, 0xff7a5c, 0x7ed08a, 0xb48cff, 0xffc53a, 0xff8fb8, 0x5fd0c8, 0xf0672c][i * 2 + group];
        const at = (x: number, y: number, z: number) => m.clone().multiply(spot(x, y, z));
        p.ball(at(0, 0.55, 0), 0.46, 0.55, 0.42, skinTone, { outline: 0.06 }, 8);
        p.ball(at(0, 1.45, 0.05), 0.62, 0.56, 0.55, skinTone, { outline: 0.06 }, 10);
        for (const s of [-1, 1]) {
          p.ball(at(s * 0.24, 1.52, 0.5), 0.18, 0.22, 0.1, 0xffffff, { lit: true }, 7);
          p.ball(at(s * 0.2, 1.5, 0.59), 0.08, 0.1, 0.05, ink, { lit: true }, 6);
          p.tube([v(s * 0.22, 1.9, 0), v(s * 0.36, 2.3, 0.1), v(s * 0.56, 2.42, 0.16)].map((q) => q.applyMatrix4(m)), 0.05, skinTone, { lit: true }, 3, 3);
        }
        p.tube([v(0.42, 0.75, 0.1), v(0.85, 1.2, 0.2), v(0.95, 1.8, 0.2)].map((q) => q.applyMatrix4(m)), 0.09, skinTone, { outline: 0.04 }, 4, 3);
        // Every other one holds a paper lantern.
        if (i % 2) p.ball(at(0.95, 2.15, 0.2), 0.3, 0.36, 0.3, 0xffe08a, { lit: true, outline: 0.05 }, 7);
      }
    }),
  );

  // ---- What she thinks of -----------------------------------------------------
  const cloudAt = v(-17.5, 57.5, 0);
  const cloud = add("thought", (p) => {
    for (const [x, y, r] of [[0, 0, 5.2], [-4.6, -0.6, 3.6], [4.6, -0.4, 3.7], [-2.6, 2.7, 3.4], [2.5, 2.9, 3.6], [-2.2, -2.7, 3.2], [2.5, -2.6, 3.1]]) p.ball(spot(x, y, 0), r, r * 0.86, 1.3, 0xffffff, { lit: true, outline: 0.4 }, 12);
    for (const [x, y, r] of [[6.6, -6.2, 1.25], [8.4, -8.6, 0.75]]) p.ball(spot(x, y, 0), r, r, 0.8, 0xffffff, { lit: true, outline: 0.3 }, 9);
    // One flat front, so that no ball shows its line through another.
    for (const [x, y, r] of [[0, 0, 5.2], [-4.6, -0.6, 3.6], [4.6, -0.4, 3.7], [-2.6, 2.7, 3.4], [2.5, 2.9, 3.6], [-2.2, -2.7, 3.2], [2.5, -2.6, 3.1]]) p.add(new T.CircleGeometry(r, 18).scale(1, 0.86, 1), spot(x, y, 1.75), 0xffffff, { lit: true });
  });
  const sleepy = [0, 1, 2].map((i) =>
    add("z", (p) => {
      const r = 1.9 - i * 0.45;
      p.tube([v(-r, r, 0), v(r, r, 0)], 0.34, 0x4a5fc4, { lit: true }, 5);
      p.tube([v(r, r, 0), v(-r, -r, 0)], 0.34, 0x4a5fc4, { lit: true }, 5);
      p.tube([v(-r, -r, 0), v(r, -r, 0)], 0.34, 0x4a5fc4, { lit: true }, 5);
      for (const [x, y] of [[-r, r], [r, r], [-r, -r], [r, -r]]) p.ball(spot(x, y, 0), 0.34, 0.34, 0.34, 0x4a5fc4, { lit: true }, 6);
    }),
  );
  const dream = add("dream of soup", (p) => {
    const half = Array.from({ length: 13 }, (_, i) => [-3.4 * Math.cos((i / 12) * Math.PI), -3 * Math.sin((i / 12) * Math.PI)] as [number, number]);
    p.slab(spot(0, -0.3, 0), half, 0.3, cherry, { lit: true, outline: 0.24 });
    p.slab(spot(0, -3.5, 0), [[-1.3, 0], [1.3, 0], [1.1, 0.5], [-1.1, 0.5]], 0.3, cherry, { lit: true, outline: 0.2 });
    p.box(spot(0, -0.55, 0.2), 6.5, 0.4, 0.12, gold, { lit: true });
    for (let i = 0; i < 4; i++) p.add(new T.TorusGeometry(0.75, 0.2, 5, 10, Math.PI), spot(-2.1 + i * 1.4, -0.25, 0.1), 0xffc94a, { lit: true });
    for (const x of [-1.6, 0, 1.6]) p.tube([v(x, 1, 0.1), v(x + 0.5, 1.7, 0.1), v(x - 0.2, 2.5, 0.1), v(x + 0.3, 3.3, 0.1)], 0.2, 0xff9d6b, { lit: true }, 5, 9);
  });
  const urge = add("exclamation", (p) => {
    for (const x of [-5.3, 5.3]) {
      p.slab(spot(x, 1.2, 0.3, 0, 0, -x * 0.02), [[-0.7, 2.6], [0.7, 2.6], [0.36, -1.5], [-0.36, -1.5]], 0.3, 0xe0313a, { lit: true, outline: 0.16 });
      p.ball(spot(x, -1.6, 0.3), 0.6, 0.6, 0.25, 0xe0313a, { lit: true, outline: 0.16 }, 10);
    }
  });
  const love = add("heart", (p) => {
    const heart = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      return [3.5 * Math.sin(a) ** 3, 0.22 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))] as [number, number];
    });
    p.slab(flat, heart, 0.4, 0xff4f78, { lit: true, outline: 0.26 });
  });
  const sticks = add("chopsticks", (p) => {
    for (const s of [-1, 1]) {
      p.add(new T.CylinderGeometry(0.62, 0.34, 23, 10), spot(s * 1.05, 5.2, 4.5, 0, 0, s * 0.055), cherry, { outline: 0.26 });
      p.add(new T.CylinderGeometry(0.66, 0.62, 2.6, 10), spot(s * 0.5, 15.4, 4.5, 0, 0, s * 0.055), gold, { lit: true, outline: 0.26 });
    }
  });

  // ---- Sleep and supper ----------------------------------------------------
  const bubble = add("bubble", (p) => {
    p.ball(spot(1.3, 0.2, 1.4), 1.9, 1.9, 1.9, 0xaee6ff, { lit: true, outline: 0.14 }, 22);
    p.ball(spot(0.7, 1.1, 2.9), 0.54, 0.36, 0.26, 0xffffff, { lit: true }, 10);
  });
  const bowl = add("bowl", (p) => {
    p.spin(flat, [[2.6, -5.4], [2.8, -4.4], [5.4, -2.6], [7, 0.6], [6.7, 0.9], [6.3, 0.2], [0.1, 0.2]], cherry, { outline: 0.35 }, 0, 360, 24);
    p.spin(flat, [[7.05, -0.4], [7.2, 0.5]], gold, { lit: true }, 0, 360, 24);
    p.ball(spot(0, 0.2, 0), 6.2, 0.8, 6.2, 0xffa733, { lit: true }, 24);
    for (let i = 0; i < 6; i++) p.add(new T.TorusGeometry(1.6 + (i % 3) * 0.8, 0.36, 4, 12).rotateX(Math.PI / 2), spot(Math.sin(i * 2.1) * 2.2, 0.9, Math.cos(i * 2.1) * 2.2), 0xffdf7a, { lit: true });
    p.ball(spot(-3, 1, 2.6), 1.8, 0.7, 1.8, 0xffffff, { lit: true, outline: 0.12 }, 14);
    p.ball(spot(-3, 1.5, 2.6), 0.9, 0.5, 0.9, 0xffb02e, { lit: true }, 10);
  });
  const slurp = add("slurp", (p) => {
    for (let i = 0; i < 5; i++) p.tube([0, 0.33, 0.66, 1].map((u) => v((i - 2) * 0.7 + 0.3 * Math.sin(u * 9 + i), -u, 0.3 * Math.cos(u * 7 + i))), 0.29, 0xffdf7a, { lit: true }, 6);
  });

  const mesh = rig.mesh("Giant lucky cat");
  mesh.applyMatrix4(place);
  mesh.updateMatrixWorld(true);
  scene.add(mesh);

  // ---- Acting ----------------------------------------------------------------
  const [B, M, N] = [new T.Matrix4(), new T.Matrix4(), new T.Matrix4()];
  const turn = new T.Euler(0, 0, 0, "YXZ"),
    spin = new T.Quaternion(),
    scale = v(1, 1, 1);
  /** Turns around a point that stays where it is. */
  const hinge = (out: T.Matrix4, at: T.Vector3, y: number, p: number, r: number, sx = 1, sy = sx, sz = sx) => {
    out.compose(at, spin.setFromEuler(turn.set(p, y, r)), scale.set(sx, sy, sz));
    return out.multiply(M.makeTranslation(-at.x, -at.y, -at.z));
  };
  const local = (px: number, py: number, pz: number, y = 0, p = 0, r = 0, sx = 1, sy = sx, sz = sx) => spot(px, py, pz, y, p, r).scale(scale.set(sx, sy, sz));
  const none = 0.0001;
  const kart = v(0, 0, 0);
  // What she drifts towards. One number per habit, eased, so nothing jumps.
  const mood = { awake: 0, hunger: 0, feast: 0, shut: 1, flap: 0, purr: 0, topic: 0, fresh: 9 };
  let t = 0,
    blink = 3;

  /** `beat` is the jaw as the race knows it: `open` 0 shut to 1 wide, `breath`
   * how far the bubble at her nose has grown. The bubble is full in the moment
   * the jaw begins to drop. */
  const tick = (dt: number, clock: StartClock = startClock, time = t, beat = mouthAt(time)) => {
    t += dt;
    const ease = (rate: number) => 1 - Math.exp(-rate * Math.min(dt, 0.1));
    const { lap } = clock;
    kart.copy(clock.kart).applyMatrix4(home);
    // The street wakes up bell by bell, and she shines last and brightest.
    rig.glow.value += ((clock.wake > -Infinity ? [0.2, 0.34, 0.5, 0.7, 1][clock.strikes] : 1) - rig.glow.value) * ease(9);

    // ---- Moods
    // Without the closing scene she simply has it.
    const since = supper.since >= 0 ? supper.since : clock.over >= 0 ? clock.over + supper.served : -1,
      over = since >= 0,
      served = since >= supper.served,
      ready = over ? smoothstep(since, supper.served - 0.8, supper.served - 0.15) : 0,
      thanks = served ? smoothstep(since, supper.thanks, supper.thanks + 0.4) : 0;
    const asleep = lap === 1 && !over;
    mood.awake += ((asleep ? 0 : 1) - mood.awake) * ease(1.6);
    mood.hunger += (((lap >= 3 || over) && !served ? 1 : 0) - mood.hunger) * ease(served ? 9 : 2);
    mood.feast += ((served ? 1 : 0) - mood.feast) * ease(9);
    const { awake, hunger, feast } = mood;
    const munch = feast * (1 - thanks) * Math.abs(Math.sin(t * 7.2));
    // Her mouth waits open for the bowl, chews, and shuts for the smile.
    const open = over ? lerp(0.6 * ready, (0.22 + 0.2 * munch) * (1 - thanks), feast) : beat.open,
      yawn = over ? 0 : (1 - hunger) * beat.open,
      swell = over ? 0 : beat.breath,
      pulse = Math.sin(t * 4.66);

    for (const still of [head, inside, tongue, tail]) if (still !== undefined) rig.set(still, N.identity());
    // Whoever drives between her legs feels her purr.
    let below = 0;
    for (const k of clock.karts) if (Math.abs(k.z - z) < 14 * size && Math.abs(k.x - x) < 30 * size) below = 1;
    if (kart.y > 12) below = 0;
    mood.purr += (below - mood.purr) * ease(4);
    const purr = 0.045 * mood.purr * (0.6 + 0.4 * Math.sin(t * 5)) * Math.sin(t * 157);
    rig.set(under, N.makeTranslation(purr, 0.5 * purr, 0));
    rig.set(base, N);
    const stretch = mood.purr * (0.55 + 0.45 * Math.sin(t * 6.2)) + (1 - mood.purr) * Math.max(0, Math.sin(t * 0.6) - 0.96) * 14 * Math.sin(t * 24);
    rig.set(rest, local(restAt.x, restAt.y, restAt.z + 0.5 * stretch, 0.12, -0.07 * stretch, 0, 1, 1 - 0.06 * stretch, 1 + 0.05 * stretch));
    rig.set(claws, local(restAt.x, restAt.y, restAt.z - 2.4 + 2.9 * clamp(stretch, 0, 1), 0.12));
    // Her chest fills with the bubble and empties with the mouth.
    hinge(B, waist, 0, 0, 0, 1 + 0.02 * swell, 1 + 0.012 * swell, 1 + 0.03 * swell);
    rig.set(chest, B);

    // ---- The mouth
    rig.set(jaw, hinge(N, hingeAt, 0, 0.6 * open, 0));
const out = over ? 0 : smoothstep(open, 0.08, 0.66);
    rig.set(taste, local(tasteAt.x, tasteAt.y, tasteAt.z, 0, 0, 0, out > 0.02 ? 1 : none, out > 0.02 ? 1 : none, Math.max(none, out)));
    let close = 99;
    for (const k of clock.karts) close = Math.min(close, Math.hypot(k.x - x, k.z - z));
    // It swings up long before you are there.
    mood.flap += ((close < 60 ? 1 : 0) - mood.flap) * ease(close < 60 ? 5 : 1.4);
    rig.set(flap, local(0, floor + 7.1, -11.9, 0, 0.03 * Math.sin(t * 2.6) + 2.15 * mood.flap));

    // ---- The face
    ears.forEach((e, i) => {
      const s = i ? -1 : 1;
      const twitch = Math.max(0, Math.sin(t * 0.83 + i * 2.6) - 0.93) * 8 * Math.sin(t * 34);
      rig.set(e, local(s * 10, 48.1, 0.4, s * 0.34, -0.1 + 0.2 * yawn, -s * (0.42 - 0.06 * awake + 0.16 * twitch + 0.24 * yawn)));
    });
    if (t > blink) blink = t + 2 + ((t * 7.3) % 1) * 3.6;
    const shut = Math.max(1 - awake, blink - t < 0.16 && (!over || served) ? 1 : 0, yawn * 0.95);
    mood.shut += (shut - mood.shut) * ease(shut > mood.shut ? 26 : 12);
    if (over && !served) kart.copy(supper.bowl).applyMatrix4(home);
    look({ head: flat, at: kart, shut: mood.shut, wide: 0.44 + 0.56 * hunger, moon: hunger > 0.5, glad: feast > 0.5 });
    whiskers.forEach((w, i) => {
      const s = i ? -1 : 1;
      rig.set(w, local(s * 6, 38.4, 13, -s * 0.22, 0, s * (0.05 * Math.sin(t * 2.1) + 0.26 * open + 0.1 * hunger * pulse - 0.08 * (1 - awake))));
    });
    rig.set(bubble, local(1.3, 40.1, 14.4, 0, 0, 0, Math.max(none, 2.1 * swell)));

    // ---- The arm. It hangs over the road, so the paw never goes below 34 m.
    const speed = lerp(lerp(3.1, 5.4, hunger), 7.5, thanks);
    const call = asleep ? 0 : 0.5 + 0.5 * Math.sin(t * speed);
    // Asleep it sinks, and sinks, and comes back up with a start.
    const nap = (t * 0.17) % 1,
      droop = asleep ? 0.5 + 0.5 * smoothstep(nap, 0.2, 0.86) * (1 - smoothstep(nap, 0.88, 0.93)) : 0;
    // One paw goes out for the bowl, and is free to wave again afterwards.
    const hold = Math.max(ready, feast) * (1 - thanks);
    const hand = v(15.4 + 0.8 * call, 45.8 - 2.8 * droop - 3.2 * call, 23 + 4.6 * call),
      flop = 0.2 + 1.35 * call + 1.75 * droop;
    reach(arm, B, hand.lerp(v(7.6, 28.7 + 0.5 * munch, 21), hold), v(0, Math.cos(flop), Math.sin(flop)).lerp(v(-0.75, 0.62, 0.1), hold).normalize());
    [upperPose, forePose, handPose].forEach((pose, i) => rig.set(arm.parts[i], pose));
    const plump = served ? 1 + 0.24 * Math.exp((supper.served - since) * 6) * Math.cos((since - supper.served) * 20) : none;
    rig.set(bowl, local(-3.6 * thanks, supper.at.y + 0.4 * munch - 4.5 * thanks, supper.at.z, 0, -0.14, 0, plump, served ? 2 - plump : none, plump));
    const strand = feast * (1 - thanks);
    rig.set(slurp, local(0, 34.2, 14.6 + 0.6 * munch, 0, -0.62, 0, Math.max(none, strand), Math.max(none, strand * (3.6 + 0.8 * Math.sin(t * 7.2))), Math.max(none, strand)));

    // ---- The lodgers hop, the cloud floats, and says what she thinks of
    folk.forEach((f, i) => rig.set(f, N.makeTranslation(0, 0.34 * Math.abs(Math.sin(t * 5.2 + i * 1.57)), 0)));
    const now = since >= supper.served + 0.45 ? 3 : lap >= 3 || over ? 2 : lap - 1;
    if (now !== mood.topic) [mood.topic, mood.fresh] = [now, 0];
    mood.fresh += dt;
    // A new thought pops up. The hungry one trembles.
    const pop = smoothstep(mood.fresh, 0, 0.22) * (1 + 0.35 * Math.sin(Math.min(1, mood.fresh / 0.5) * Math.PI)),
      shake = hunger * 0.05 * Math.sin(t * 23);
    // It turns to whoever looks at her, as far as a cloud needs to.
    const float = spot(cloudAt.x, cloudAt.y + 0.7 * Math.sin(t * 1.3), cloudAt.z, clamp(Math.atan2(kart.x - cloudAt.x, kart.z - cloudAt.z), -1.2, 1.2), 0, shake);
    const think = (part: number, show: boolean, x = 0, y = 0, z = 2, k = 1) => rig.set(part, N.multiplyMatrices(float, local(x, y, z, 0, 0, 0, show ? Math.max(none, pop * k) : none)));
    think(cloud, true, 0, 0, 0);
    sleepy.forEach((zz, i) => {
      const u = (t * 0.32 + i / 3) % 1;
      think(zz, now === 0, -3 + 2.6 * i + 0.5 * Math.sin(t * 2 + i), -1.4 + 1.5 * i + 0.8 * u, 2, 0.85 + 0.25 * Math.sin(u * Math.PI));
    });
    think(dream, now === 1 || now === 2, 0, 0.2, 2, now === 2 ? 1 + 0.07 * Math.sin(t * 9) : 0.95);
    think(urge, now === 2, 0, 0, 2, 1 + 0.16 * Math.max(0, Math.sin(t * 9)));
    think(love, now === 3, 0, 0, 2, 1 + 0.12 * Math.max(0, Math.sin(t * 7)));
    // On the last lap she has her chopsticks ready.
    rig.set(sticks, N.copy(handPose).scale(scale.setScalar(Math.max(none, hunger * (1 - ready) * (1 - feast)))));

    // ---- What swings along
    hinge(N, bellAt, 0, 0.05 * Math.sin(t * 1.3) + 0.1 * hunger * pulse, 0.1 * Math.sin(t * 2.2) * awake);
    rig.set(bell, N.multiply(M.makeTranslation(bellAt.x, bellAt.y, bellAt.z)).premultiply(B));
  };
  tick(0);
  // Pictures and checks can put her into any moment, and measure her.
  mesh.userData.act = tick;
  mesh.userData.bones = rig.bones;
  return tick;
}
