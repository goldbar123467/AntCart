import * as T from "three";
import { startClock, type StartClock } from "../game/startClock";
import { amber, blot, catEyes, cherry, coal, cream, fur, ginger, gold, ink, neonLight, patch, pink, rose, type Shell } from "./catKit";
import { type Arm, forePose, handPose, horn, Puppet, reach, upperPose } from "./puppet";
import { Piece, spot } from "./stage";

// The giant cat's children, as big as houses. All of them have the same bones,
// and each has a coat and a habit of its own: one sleeps on a gate across the
// street, one bats at karts, one follows you from a water tank, one is the
// doorman before its mother's mouth. Metres, seen from the kitten: +Z is where
// it looks, +X its left. Sitting it is ten of its own metres tall.

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { lerp, clamp, smoothstep } = T.MathUtils;

export type Habit =
  /** Sits and beckons with one arm, like its mother. */
  | "wave"
  /** Sits on a water tank and never lets you out of its sight. */
  | "watch"
  /** Crouches at a corner, wiggles, and swats when somebody comes by. */
  | "bat"
  /** Lies across a gate over the street with everything hanging down. */
  | "doze"
  /** Sits in a giant cup of noodles. */
  | "cup"
  /** Stands on its hind legs and reaches for those who fly over it. */
  | "leap"
  /** Bars the way with its belly, and hops aside with a bow when it is free. */
  | "guard";

export interface Coat {
  body: number;
  /** Spots, and the ears and lids that go with them. Left and right. */
  spots: [number, number];
  belly?: number;
  /** Stripes on brow, back and tail. */
  stripes?: number;
  socks?: number;
  collar: number;
  iris?: [number, number];
}
export const coats: Record<string, Coat> = {
  mochi: { body: fur, spots: [ginger, fur], collar: cherry },
  ginger: { body: ginger, spots: [ginger, ginger], belly: fur, stripes: 0xd06a1e, socks: fur, collar: 0x2f8f86 },
  soot: { body: 0x3d3052, spots: [0x3d3052, 0x3d3052], socks: fur, belly: 0x564770, collar: gold, iris: [0xe0a52a, 0xffe14a] },
  calico: { body: fur, spots: [ginger, coal], collar: 0x3f6fd9 },
  smoke: { body: 0x9a94b8, spots: [0x7d769e, 0x7d769e], belly: 0xe6e0ee, stripes: 0x6f6891, socks: 0xe6e0ee, collar: 0xff5d8f, iris: [0x3aa6c9, 0x7fe3ff] },
  sesame: { body: 0xf3dcbc, spots: [0x6b4a4a, 0x6b4a4a], socks: 0x6b4a4a, collar: 0x8b5cf0, iris: [0x3aa6c9, 0x7fe3ff] },
  toffee: { body: 0xc98a52, spots: [0xc98a52, 0x7a4a34], belly: cream, stripes: 0x7a4a34, collar: 0x36b06b },
};

export interface Kitten {
  name: string;
  coat: Coat;
  habit: Habit;
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  /** "doze": metres from the middle of the street to the posts of its gate, and
   * from the street up to the beam. */
  gate?: { half: number; high: number };
  /** "watch": how far the legs of its tank reach down. */
  legs?: number;
  /** "guard": how far it hops aside, to its left if positive. */
  aside?: number;
  /** "wave": sits in the cabin of a lift and turns with you all the way round. */
  cabin?: boolean;
}

/** Adds one of them. `free` is 0 while the way behind a "guard" is shut and 1
 * when it is open, or more to send it further out of the picture. */
export function kitten(scene: T.Scene, me: Kitten) {
  const { coat, habit, size } = me;
  const rig = new Puppet(neonLight(3), new T.Sphere(v(0, 4, 0), habit === "doze" ? 16 : 14), [170, 300]);
  const add = (name: string, build: (p: Piece) => void) => {
    const p = new Piece(name);
    build(p);
    return rig.part(p);
  };
  const flat = new T.Matrix4(),
    line = 0.14;
  const blob = (p: Piece, { at, size: r }: Shell, paint: number, detail = 20) => p.ball(flat.clone().setPosition(at), r.x, r.y, r.z, paint, { outline: line }, detail);

  // ---- Body ----------------------------------------------------------------
  const trunk: Shell = { at: v(0, 3.1, -0.2), size: v(2.6, 3.1, 2.4) };
  const body = add("body", (p) => {
    blob(p, trunk, coat.body, 18);
    if (coat.belly !== undefined) p.add(patch(trunk, 0, -6, blot(40, 54, 2), 0.05, 3, 20), flat, coat.belly);
    if (coat.spots[0] !== coat.body) p.add(patch(trunk, 130, 12, blot(44, 34, 1), 0.05, 3, 20), flat, coat.spots[0]);
    if (coat.spots[1] !== coat.body) p.add(patch(trunk, -125, -8, blot(38, 32, 4), 0.05, 3, 20), flat, coat.spots[1]);
    if (coat.stripes !== undefined) for (const [yaw, pitch] of [[180, 34], [180, 8], [180, -18]]) p.add(patch(trunk, yaw, pitch, (a) => 1 / Math.hypot(Math.cos(a) / 44, Math.sin(a) / 6), 0.06, 3, 24), flat, coat.stripes);
    p.add(new T.TorusGeometry(1.8, 0.3, 6, 22).rotateX(Math.PI / 2), spot(0, 5.4, 0.1, 0, 0.12), coat.collar, { outline: 0.08 });
    p.ball(spot(0, 5, 2.05), 0.55, 0.55, 0.55, gold, { lit: true, outline: 0.08 }, 12);
    p.box(spot(0, 4.75, 2.5), 0.1, 0.4, 0.12, ink, { lit: true });
  });

  // ---- Head, from the neck up ------------------------------------------------
  const neck = v(0, 5.5, 0.1);
  const skull: Shell = { at: v(0, 2, 0.5), size: v(3.2, 2.55, 2.7) };
  const head = add("head", (p) => {
    blob(p, skull, coat.body, 22);
    if (coat.spots[0] !== coat.body) p.add(patch(skull, 56, 36, blot(36, 30, 3), 0.04, 3, 20), flat, coat.spots[0]);
    if (coat.spots[1] !== coat.body) p.add(patch(skull, -56, 36, blot(35, 30, 1), 0.04, 3, 20), flat, coat.spots[1]);
    for (const [x, l] of [[-10, 9], [0, 13], [10, 9]]) p.add(patch(skull, x, 48, (a) => 1 / Math.hypot(Math.cos(a) / 2.8, Math.sin(a) / l), 0.06, 2, 16), flat, coat.stripes ?? amber);
    for (const s of [-1, 1]) {
      p.ball(spot(s * 0.62, 1.2, 2.95), 0.74, 0.54, 0.55, 0xffffff, { outline: 0.06 }, 14);
      p.ball(spot(s * 2.25, 1.4, 2.35, s * 0.7), 0.5, 0.3, 0.14, pink, { lit: true }, 10);
      for (const k of [-1, 1]) p.add(horn(new T.LineCurve3(v(s * 1.3, 1.3 + k * 0.14, 2.9), v(s * 4, 1.4 + k * 0.62, 2.1)), (u) => 0.075 - 0.05 * u, 3, 5), flat, ink, { lit: true });
      p.tube([v(s * 0.05, 0.86, 3.4), v(s * 0.55, 0.68, 3.4), v(s * 1.05, 0.95, 3.25)], 0.06, ink, { lit: true }, 5, 8);
    }
    p.ball(spot(0, 1.72, 3.32), 0.4, 0.26, 0.24, rose, { lit: true, outline: 0.05 }, 12);
  });
  const mouth = add("mouth", (p) => {
    p.ball(flat, 0.62, 0.66, 0.34, 0x7d1734, { lit: true, outline: 0.07 }, 14);
    p.ball(spot(0, -0.28, 0.2), 0.4, 0.28, 0.2, rose, { lit: true }, 10);
  });
  const ears = [0, 1].map((i) =>
    add("ear", (p) => {
      const ear = [[1.35, -0.4], [1.2, 0.5], [0.9, 1.4], [0.45, 2.15], [0.05, 2.45]].map(([r, y]) => new T.Vector2(r, y));
      p.add(new T.LatheGeometry(ear, 16).scale(1, 1, 0.5), flat, coat.spots[i], { outline: 0.12 });
      p.add(new T.LatheGeometry(ear.map((q) => new T.Vector2(q.x * 0.68, q.y * 0.72)), 14).scale(1, 1, 0.42), spot(0, 0.05, 0.3), pink);
    }),
  );
  const look = catEyes(rig, add, v(1.38, 2.35, 2.35), 0.98, coat.spots, [ink, ink], coat.iris);

  // ---- Four legs -------------------------------------------------------------
  const sock = coat.socks ?? coat.body;
  const leg = (s: number, front: boolean): Arm => {
    const [upper, fore, thick] = front ? [2.5, 2.6, 0.86] : [2.1, 2.2, 1.1];
    return {
      shoulder: front ? v(s * 1.75, 4.5, 0.7) : v(s * 1.6, 1.5, 0.3),
      upper,
      fore,
      bend: front ? v(s * 0.9, -0.5, -0.4) : v(s * 0.7, 0.9, 0.5),
      parts: [
        add("upper", (p) => {
          p.ball(flat, thick, thick, thick, coat.body, { outline: line }, 9);
          p.add(horn(new T.LineCurve3(v(0, 0, 0), v(0, upper, 0)), (u) => thick * (1 - 0.12 * u), 1, 10), flat, coat.body, { outline: line });
        }),
        add("fore", (p) => {
          p.ball(flat, thick * 0.88, thick * 0.88, thick * 0.88, coat.body, { outline: line }, 9);
          p.add(horn(new T.LineCurve3(v(0, 0, 0), v(0, fore, 0)), (u) => thick * (0.88 - 0.08 * u), 1, 10), flat, coat.body, { outline: line });
        }),
        add("paw", (p) => {
          p.ball(spot(0, 0.4, 0), 1.08, 1.05, 0.95, sock, { outline: line }, 11);
          for (const [x, y] of [[-0.62, 1], [0, 1.24], [0.62, 1]]) {
            p.ball(spot(x, y, 0.12), 0.42, 0.44, 0.5, sock, { outline: 0.1 }, 7);
            p.ball(spot(x, y, 0.58), 0.22, 0.25, 0.12, pink, {}, 6);
          }
          p.ball(spot(0, 0.24, 0.86), 0.5, 0.4, 0.2, pink, {}, 12);
        }),
      ],
    };
  };
  const front = [1, -1].map((s) => leg(s, true)),
    hind = [1, -1].map((s) => leg(s, false));

  // ---- Tail in two pieces ----------------------------------------------------
  const rings = (p: Piece, path: T.Curve<T.Vector3>, thick: (u: number) => number, n: number) => {
    for (let i = 0; i < n; i++) {
      const at = (k: number) => path.getPointAt(Math.min(1, (i + k) / n));
      p.add(horn(new T.CatmullRomCurve3([at(0), at(0.33), at(0.66), at(1)]), (u) => thick((i + u) / n), 3, 10), flat, i % 2 && coat.stripes !== undefined ? coat.stripes : coat.body, { outline: line });
    }
  };
  const root = v(0, 1, -2.1),
    half = v(1.6, 1.1, -2.7);
  const tail = add("tail", (p) => rings(p, new T.CatmullRomCurve3([v(0, 0, 0), v(0.6, -0.1, -1.6), half]), (u) => 0.62 - 0.06 * u, 3));
  const tip = add("tail tip", (p) => {
    rings(p, new T.CatmullRomCurve3([v(0, 0, 0), v(0.7, 1.3, -0.1), v(0.4, 2.6, 0.2), v(-0.5, 3.2, 0.3)]), (u) => 0.56 - 0.05 * u, 4);
    p.ball(spot(-0.5, 3.2, 0.3), 0.51, 0.51, 0.51, coat.stripes ?? coat.spots[0], { outline: line }, 10);
  });

  // ---- What it sits on, in or under ------------------------------------------
  const bubble = habit === "doze" ? add("bubble", (p) => {
    p.ball(spot(0.5, 0.1, 0.5), 0.7, 0.7, 0.7, 0xaee6ff, { lit: true, outline: 0.06 }, 14);
    p.ball(spot(0.3, 0.42, 1.05), 0.2, 0.14, 0.1, 0xffffff, { lit: true }, 8);
  }) : undefined;
  const thing = habit === "doze" || habit === "cup" || habit === "watch" || me.cabin ? add("thing", (p) => {
    if (habit === "doze" && me.gate) {
      // A red gate over the street, just wide enough for a nap.
      const [w, h] = [me.gate.half / size, me.gate.high / size];
      for (const s of [-1, 1]) {
        p.drum(spot(s * w, -h - 0.6, 0), 0.85, 0.7, h, cherry, { outline: line }, 14);
        p.drum(spot(s * w, -h - 0.7, 0), 1.15, 1.05, 1, ink, {}, 14);
      }
      p.box(spot(0, -0.6, 0), 2 * w + 5, 1.1, 1.9, cherry, { outline: line });
      p.box(spot(0, -2.6, 0), 2 * w + 1.6, 0.6, 0.9, cherry, { outline: line });
      p.box(spot(0, -1.6, 0.1), 2.2, 1.9, 1.1, gold, { lit: true, outline: 0.1 });
      p.ball(spot(0, -1.95, 0.7), 0.42, 0.34, 0.1, cherry, { lit: true }, 12);
      for (const [x, y] of [[-0.5, -1.5], [-0.17, -1.28], [0.17, -1.28], [0.5, -1.5]]) p.ball(spot(x, y, 0.7), 0.15, 0.19, 0.1, cherry, { lit: true }, 8);
    }
    if (habit === "cup") {
      p.spin(flat, [[2.7, -1.2], [3.7, 4.2], [4, 4.3], [4, 4.7], [3.7, 4.7], [3.5, 4]], fur, { outline: line }, 0, 360, 36);
      p.spin(flat, [[3.05, 0.6], [3.52, 3.1]], cherry, { lit: true }, 0, 360, 36);
      for (let i = 0; i < 18; i++) p.ball(spot(Math.sin(i * 0.349) * 3.32, 1.9 + (i % 2) * 0.5, Math.cos(i * 0.349) * 3.32, i * 0.349), 0.42, 0.3, 0.06, gold, { lit: true }, 8);
      p.spin(flat, [[3.55, 3.7], [0.1, 3.8]], 0xffa733, { lit: true }, 0, 360, 30);
      for (let i = 0; i < 7; i++) p.add(new T.TorusGeometry(0.7 + (i % 3) * 0.3, 0.17, 5, 16).rotateX(Math.PI / 2), spot(Math.sin(i * 0.9) * 2.4, 3.95, Math.cos(i * 0.9) * 2.4), 0xffdf7a, { lit: true });
    }
    if (me.cabin) {
      // The proud EXPRESS LIFT, hanging by its rope since last Tuesday.
      for (const y of [-0.5, 12.4]) p.box(spot(0, y, 0), 10, 0.9, 10, y < 0 ? 0x5a3350 : cherry, { outline: line });
      p.box(spot(0, 13.1, 0), 7, 0.7, 7, gold, { lit: true, outline: line });
      for (const x of [-4.7, 4.7]) for (const z of [-4.7, 4.7]) p.drum(spot(x, 0, z), 0.3, 0.3, 12, gold, { lit: true, outline: 0.08 }, 8);
      for (const y of [1.6, 2.6]) for (let i = 0; i < 4; i++) p.box(spot(0, 0, 0, (i * Math.PI) / 2).multiply(spot(0, y, 4.7)), 9.4, 0.22, 0.22, gold, { lit: true });
      p.ball(spot(0, 11.6, 0), 1, 0.6, 1, 0xfff0b8, { lit: true }, 12);
      p.tube([v(0.4, 13, 0), v(0.4, 44, 0)], 0.16, 0x4e4b70, { lit: true }, 5);
      p.tube([v(-0.4, 13, 0), v(-0.4, 44, 0)], 0.16, 0x4e4b70, { lit: true }, 5);
    }
    if (habit === "watch") {
      const deep = (me.legs ?? 12) / size;
      p.drum(spot(0, -5.4, 0), 3.7, 3.7, 5, 0x8c4a2c, { outline: line }, 24);
      for (const y of [-4.8, -3, -1.2]) p.spin(flat, [[3.78, y - 0.14], [3.86, y], [3.78, y + 0.14]], 0x4e4b70, {}, 0, 360, 24);
      p.drum(spot(0, -0.4, 0), 4.1, 3.4, 0.4, 0x5a3350, { outline: line }, 24);
      for (const s of [-1, 1]) for (const q of [-1, 1]) p.tube([v(s * 2.4, -5.4, q * 2.4), v(s * 3, -5.4 - deep, q * 3)], 0.26, 0x4e4b70, { outline: 0.08 }, 6);
      p.box(spot(0, -5.6, 0), 6.4, 0.4, 6.4, 0x4e4b70);
    }
  }) : undefined;

  const place = spot(me.x, me.y, me.z, me.yaw).scale(v(size, size, size));
  const mesh = rig.mesh(`Kitten ${me.name}`);
  // It is meant to be in the way, and hops aside in time.
  if (habit === "guard") mesh.userData.passable = true;
  mesh.applyMatrix4(place);
  mesh.updateMatrixWorld(true);
  scene.add(mesh);
  const home = place.clone().invert();

  // ---- Acting ----------------------------------------------------------------
  const [B, H, M, N] = [new T.Matrix4(), new T.Matrix4(), new T.Matrix4(), new T.Matrix4()];
  const scale = v(1, 1, 1),
    kart = v(0, 0, 0),
    aim = v(0, 0, 0);
  const none = 0.0001;
  const local = (x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = sx, sz = sx) => spot(x, y, z, yaw, pitch, roll).scale(scale.set(sx, sy, sz));
  const put = (a: Arm, to: T.Vector3, grip: T.Vector3) => {
    reach(a, B, to, grip.normalize());
    [upperPose, forePose, handPose].forEach((pose, i) => rig.set(a.parts[i], pose));
  };
  const mood = { yaw: 0, pitch: 0, near: 0, awake: habit === "guard" || habit === "leap" ? 1 : 0.4, shut: 0, free: 0, up: 0 };
  let t = me.x * 0.37 + me.z * 0.11,
    blink = t + 2;

  const tick = (dt: number, clock: StartClock = startClock, free = 0) => {
    t += dt;
    const ease = (rate: number) => 1 - Math.exp(-rate * Math.min(dt, 0.1));
    // Whoever is nearest is the most interesting, but first of all the player.
    aim.copy(clock.kart);
    const near = Math.hypot(clock.kart.x - me.x, clock.kart.z - me.z);
    if (near > 60) {
      let least = 45;
      for (const k of clock.karts) {
        const away = Math.hypot(k.x - me.x, k.z - me.z);
        if (away < least) [least] = [away, aim.set(k.x, me.y, k.z)];
      }
    }
    kart.copy(aim).applyMatrix4(home);
    const r = Math.hypot(kart.x, kart.z);
    const asleep = habit === "doze",
      close = r < 34 / size ? 1 : 0;
    mood.near += (close - mood.near) * ease(6);
    // On the first lap the hill is still half asleep.
    const alert = asleep ? 0 : clock.lap > 1 || habit === "guard" || habit === "leap" ? 1 : 0.45;
    mood.awake += (alert - mood.awake) * ease(1.5);
    mood.free += (free - mood.free) * ease(16);
    const beat = Math.sin(t * 4.665),
      breathe = Math.sin(t * (asleep ? 1.3 : 2.4)),
      swish = Math.sin(t * (asleep ? 0.8 : 1.7 + 1.6 * mood.near));

    // ---- Where the body is
    const bat = habit === "bat" ? 1 : 0;
    const wiggle = bat * (1 - mood.near) * Math.sin(t * 9) * 0.12;
    if (asleep) B.copy(spot(-5, 2.1 + 0.04 * breathe, 0, 0, 0, -Math.PI / 2)).scale(scale.set(1 + 0.03 * breathe, 1.45, 1));
    else if (habit === "guard") {
      // In the middle it stands tall. Aside it bows like a doorman.
      const f = Math.min(1, mood.free),
        hop = Math.sin(f * Math.PI) * 1.6;
      B.copy(local((me.aside ?? 7) * mood.free, 2.6 * (1 - f) + hop + 0.25 * Math.abs(beat) * (1 - f), 0, -0.5 * f * Math.sign(me.aside ?? 1), -0.1 + 0.42 * f, 0, 1 + 0.02 * breathe));
    } else if (habit === "leap") {
      mood.up += ((close ? 1 : 0.25) - mood.up) * ease(5);
      B.copy(local(0, 2.4 * mood.up + 1.7 * mood.near * Math.abs(Math.sin(t * 5.2)), 0, 0, -0.12 * mood.up, 0.06 * beat * mood.near));
    } else B.copy(local(wiggle * 2, bat * -0.5, 0, wiggle, bat * 0.34 + 0.04 * mood.near, wiggle * 0.6, 1 + 0.012 * breathe, 1 + 0.02 * breathe, 1 + 0.012 * breathe));
    rig.set(body, B);

    // ---- The head finds you, as far as a neck goes
    const range = habit === "watch" ? 2.1 : 1.35,
      yaw = me.cabin ? 0 : clamp(Math.atan2(kart.x, kart.z), -range, range),
      pitch = clamp(Math.atan2(8 - kart.y, Math.max(4, r)), -0.5, 0.7);
    if (me.cabin) {
      const left = Math.atan2(kart.x, kart.z) - mood.up;
      mood.up += Math.atan2(Math.sin(left), Math.cos(left)) * ease(4);
    }
    mood.yaw += ((asleep ? 0 : yaw) - mood.yaw) * ease(4);
    mood.pitch += ((asleep ? 0.3 : pitch) - mood.pitch) * ease(4);
    if (asleep) H.copy(spot(3.4, 0.3 + 0.08 * breathe, 1, -0.1, 0.16, -0.16));
    else {
      const top = neck.clone().applyMatrix4(B);
      H.copy(spot(top.x, top.y, top.z, mood.yaw, mood.pitch - (habit === "leap" ? 0.5 * mood.up : 0), 0.06 * Math.sin(t * 1.1) + (habit === "cup" ? 0.09 * beat : 0)));
    }
    rig.set(head, H);
    const on = (part: number, m: T.Matrix4) => rig.set(part, N.multiplyMatrices(H, m));
    ears.forEach((e, i) => {
      const s = i ? -1 : 1,
        twitch = Math.max(0, Math.sin(t * 0.9 + i * 2.4) - 0.92) * 7 * Math.sin(t * 36);
      on(e, local(s * 2.1, 4, 0.3, s * 0.32, bat * -0.3 * mood.near, -s * (0.4 + 0.18 * twitch)));
    });
    if (t > blink) blink = t + 1.8 + ((t * 7.3) % 1) * 3.4;
    const shut = asleep || blink - t < 0.15 ? 1 : 0;
    mood.shut += (shut - mood.shut) * ease(shut ? 28 : 12);
    aim.copy(kart).applyMatrix4(M.copy(H).invert());
    const bowing = habit === "guard" && mood.free > 0.5;
    look({ head: H, at: aim, shut: mood.shut, wide: mood.awake, moon: !asleep && mood.near > 0.4 && habit !== "cup", glad: bowing || (habit === "cup" && beat > 0.2) });
    const meow = asleep ? 0 : habit === "guard" ? 0.9 * Math.max(0, 1 - mood.free) : habit === "leap" ? mood.near : mood.near * (0.5 + 0.5 * beat) * 0.8;
    on(mouth, local(0, 0.52 - 0.2 * meow, 3.05, 0, 0.1, 0, meow > 0.08 ? 0.6 + 0.5 * meow : none, meow > 0.08 ? meow : none, 1));

    // ---- Paws
    front.forEach((a, i) => {
      const s = i ? -1 : 1;
      if (asleep) return put(a, v(i ? 5.6 : 0.6, (i ? -0.4 : -2.9) + 0.12 * Math.sin(t * 0.8 + i), i ? 2.6 : 2), i ? v(1, -0.1, 0.4) : v(0.1, -1, 0.15));
      if (habit === "guard") {
        const f = Math.min(1, mood.free),
          out = (me.aside ?? 7) * mood.free;
        // Both palms up means stop. Then one shows the way and one is on its heart.
        const stop = v(s * 4.2, 9.4 + 0.3 * beat, 1.6),
          mine = Math.sign(me.aside ?? 1) !== s;
        return put(a, stop.lerp(mine ? v(out + s * 4.6, 4.6, 2.6) : v(out + s * 0.7, 3.6, 3), f), v(s * 0.2 * (1 - f) + (mine ? s * f : -s * f * 0.6), 1 - 0.7 * f, 0.2));
      }
      if (habit === "leap") {
        const paddle = Math.sin(t * 8 + i * Math.PI);
        return put(a, v(s * 3.3, lerp(3.4, 10.8 + 1.2 * paddle * mood.near, mood.up), lerp(3.4, 1.8, mood.up)), v(0, 1, 0.3 + 0.5 * paddle * mood.near));
      }
      if (habit === "wave" && !i) {
        const call = 0.5 + 0.5 * beat,
          flop = 0.15 + 1.35 * call;
        return put(a, v(4.3, 8.6 - 0.9 * call, 1.4 + 1.2 * call), v(0, Math.cos(flop), Math.sin(flop)));
      }
      if (bat && !i) {
        // Drawn back and ready, then a quick swipe and another.
        const swipe = mood.near * smoothstep(Math.sin(t * 7.5), -0.4, 0.5);
        return put(a, v(4.8, 4.9, 1.8).lerp(v(1.6, 0.9, 5.8), swipe), v(-0.3 - 0.6 * swipe, 0.8 - swipe, 0.5));
      }
      if (habit === "cup") return put(a, v(s * 2.6, 5, 2.75), v(0, 0.5, 1));
      return put(a, v(s * 0.95, 0.7, 2.7), v(0, 0.25, 1));
    });
    hind.forEach((a, i) => {
      const s = i ? -1 : 1;
      if (asleep) return put(a, v(-3.4 - 1.5 * i, -2.3 + 0.14 * Math.sin(t * 0.7 + 2 + i), 2 - i * 0.4), v(-0.1, -1, 0.1));
      if (habit === "guard") return put(a, v(s * 1.7 + (me.aside ?? 7) * mood.free, 0.75 + Math.sin(Math.min(1, mood.free) * Math.PI) * 1.4, 0.8), v(s * 0.2, 0.25, 1));
      if (habit === "leap") return put(a, v(s * 1.7, 0.75 + 1.7 * mood.near * Math.abs(Math.sin(t * 5.2)), 0.8), v(s * 0.2, 0.25, 1));
      return put(a, v(s * 2.35, 0.85, 2.5), v(s * 0.3, 1, 0.3));
    });

    // ---- The rest
    N.copy(asleep ? spot(-5.4, 1.6, 0, Math.PI * 0.5, 0, 0) : spot(...root.toArray()).premultiply(B));
    if (asleep) N.multiply(spot(0, 0, 0, 0.2, 0.4, 0.1 * swish));
    else N.multiply(spot(0, 0, 0, 0.16 * swish));
    rig.set(tail, N);
    rig.set(tip, N.multiply(spot(half.x, half.y, half.z, 0.4 * swish, asleep ? 2.6 : 0.1, 0.4 * Math.sin(t * 1.9 - 0.8))));
    if (bubble !== undefined) on(bubble, local(0.3, 1.7, 3.3, 0, 0, 0, 0.55 + 0.9 * smoothstep(breathe, -1, 1)));
    if (thing !== undefined) rig.set(thing, N.identity());
    // In the lift the whole kitten turns with you, the cabin does not.
    if (me.cabin) {
      N.makeRotationY(mood.up);
      rig.bones.forEach((bone, i) => i !== thing && bone.premultiply(N));
    }
  };
  tick(0);
  mesh.userData.act = tick;
  mesh.userData.bones = rig.bones;
  return tick;
}
