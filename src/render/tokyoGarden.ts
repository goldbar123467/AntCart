import * as T from "three";
import { mulberry32 } from "../game/random";
import { startClock } from "../game/startClock";
import { cherry, fur, gold, ink, neonLight, pink, rose } from "./catKit";
import { curve, edges, forks, laneHeight, routeLength, verge } from "./course";
import { print } from "./kit/signs";
import { Puppet } from "./puppet";
import { Piece, spot } from "./stage";

// The front garden of the giant cat. Her tongue hangs out over the lawn on to
// the street, and that is the way in. Whoever comes when her mouth is shut
// lands here: soft grass that holds the wheels, flowers that nod, balls of wool
// that roll away when a kart bumps into them, and a sign that says sorry. Paw
// prints lead back to the road. Everything is read from the course, so it
// follows when the road moves. World metres, seen from `origin`.

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { lerp, clamp, smoothstep } = T.MathUtils;

const grass = [0x4c9a58, 0x57a75f],
  leaf = 0x2f7a4b,
  petals = [0xff8fb8, 0xffffff, 0xffd34d, 0xb48cff, 0xff7a5c];

export function catGarden(scene: T.Scene) {
  const way = forks.find((f) => f.gate);
  if (!way?.gap) return () => {};
  const lap = routeLength(),
    first = way.cutIn * lap;
  const random = mulberry32(29);
  /** A place on the rough ground: metres of the lap, metres past the paint. */
  const ground = (d: number, out: number) => {
    const t = d / lap,
      p = curve.getPointAt(t),
      f = curve.getTangentAt(t),
      lane = edges(t).right + out;
    return v(p.x - f.z * lane, laneHeight(t, lane), p.z + f.x * lane);
  };
  const depth = (d: number) => verge(d / lap).right;
  // The lawn runs as far as the rough ground beside this branch does.
  let from = first,
    to = first;
  while (depth(from) < 0.4 && from < first + 60) from++;
  for (to = from; depth(to) > 0.4; ) to++;
  const origin = ground((from + to) / 2, 0);
  const here = (d: number, out: number, up = 0) => ground(d, out).sub(origin).add(v(0, up, 0));
  const along = (m: number) => way.point(clamp(m / way.length, 0, 1)).sub(origin);
  const gap = way.gap.start * way.length;
  /** Whether something of this size would stand on the way in. */
  const onTongue = (q: T.Vector3, room: number) => {
    for (let m = 0; m < (way.gate?.at ?? 40) + 4; m += 1.5) {
      const p = along(m);
      if (Math.hypot(p.x - q.x, p.z - q.z) < room) return true;
    }
    return false;
  };

  const rig = new Puppet(neonLight(0.6), new T.Sphere(along(gap * 0.6), 34), [150, 260]);
  const add = (name: string, build: (p: Piece) => void) => {
    const p = new Piece(name);
    build(p);
    return rig.part(p);
  };
  const flat = new T.Matrix4();
  const sheet = (p: Piece, rows: T.Vector3[][], paint: number, look = { lit: true } as { lit?: boolean; outline?: number }) => {
    const pos: number[] = [],
      idx: number[] = [],
      n = rows[0].length;
    rows.forEach((row, i) => {
      for (const q of row) pos.push(q.x, q.y, q.z);
      if (i) for (let k = 1; k < n; k++) {
        const c = (i - 1) * n + k - 1;
        idx.push(c, c + 1, c + n + 1, c, c + n + 1, c + n);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    p.add(g, flat, paint, look);
  };

  const still = add("lawn", (p) => {
    // Mown in stripes, as in front of a good house.
    for (let d = from, i = 0; d < to; d += 3, i++) {
      const rows = [0, 1, 2, 3].map((k) => Math.min(to, d + k)).map((at) => {
        const deep = depth(at);
        return [-0.45, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 1].map((u) => {
          const q = here(at, u < 0 ? u * Math.min(1, deep) : u * deep, 0.19);
          // The tongue lies on the lawn and presses it down.
          for (let m = 0; m < gap; m += 1.2) {
            const w = along(m),
              far = Math.hypot(w.x - q.x, w.z - q.z);
            if (far < 6.5) q.y = Math.min(q.y, lerp(w.y + 0.135, q.y, smoothstep(far, 4.4, 6.5)));
          }
          return q;
        });
      });
      sheet(p, rows, grass[i % 2]);
    }
    // A hedge in front of the outer rail, with a gap for the tongue.
    for (let d = from + 3; d < to - 2; d += 1.5) {
      const q = here(d, depth(d) - 0.7);
      if (depth(d) < 3 || onTongue(q, 4.6)) continue;
      const tall = 0.95 + 0.25 * random();
      p.ball(flat.clone().setPosition(q.x, q.y + 0.75, q.z), 1.15, tall, 1.05, random() < 0.3 ? 0x3a8a52 : leaf, { outline: 0.12 }, 9);
      if (random() < 0.7) p.ball(flat.clone().setPosition(q.x + random() - 0.5, q.y + 1 + tall * 0.6, q.z + random() - 0.5), 0.24, 0.2, 0.24, petals[Math.floor(random() * 5)], { lit: true }, 6);
    }
    // Tufts, where nobody has mown.
    for (let i = 0; i < 46; i++) {
      const d = lerp(from + 4, to - 4, random()),
        q = here(d, depth(d) * lerp(0.12, 0.92, random()), 0.15);
      if (onTongue(q, 5)) continue;
      for (let k = 0; k < 3; k++) p.add(new T.ConeGeometry(0.11, 0.7 + 0.3 * random(), 3), spot(q.x + 0.22 * (k - 1), q.y + 0.3, q.z + 0.16 * (k % 2), k, 0, 0.3 * (k - 1)), 0x7cc66a, { lit: true });
    }
    // The way back to the road, step by step.
    const [a, b, c] = [here(first + 32, 8), here(first + 42, 7), here(first + 54, 1.5)];
    const steps = new T.QuadraticBezierCurve3(a, b, c);
    for (let i = 0; i < 9; i++) {
      const q = steps.getPointAt(i / 8),
        f = steps.getTangentAt(i / 8),
        m = spot(q.x + (i % 2 ? 0.75 : -0.75) * f.z, q.y + 0.24, q.z - (i % 2 ? 0.75 : -0.75) * f.x, Math.atan2(f.x, f.z));
      p.ball(m, 0.62, 0.05, 0.5, 0xd9f2b4, { lit: true }, 10);
      for (const [x, z] of [[-0.62, 0.55], [-0.22, 0.86], [0.22, 0.86], [0.62, 0.55]]) p.ball(m.clone().multiply(spot(x, 0, z)), 0.2, 0.05, 0.25, 0xd9f2b4, { lit: true }, 7);
    }
    // A bowl of milk, licked nearly empty.
    const milk = here(first + 57, depth(first + 57) * 0.62);
    p.spin(flat.clone().setPosition(milk), [[0.9, 0], [1.25, 0.75], [1.1, 0.78], [0.9, 0.3], [0.05, 0.28]], 0x4db3e6, { outline: 0.1 }, 0, 360, 18);
    p.spin(flat.clone().setPosition(milk.x, milk.y + 0.42, milk.z), [[0.95, 0], [0.05, 0.02]], 0xffffff, { lit: true }, 0, 360, 16);
  });

  // The tongue. Round at both ends, hollow along the middle, and curled up at
  // the edges wherever the walls of the branch stand.
  const tongue = add("tongue on the lawn", (p) => {
    const start = 0.4,
      n = 26;
    const cut = (left: number, right: number): [number, number][] => [
      [-4.75, 0.06 + 0.04 * left], [-4.6, 0.95 * left], [-4.1, 1.12 * left], [-3.65, 0.75 * left], [-3.1, 0.16], [-1.6, 0.17], [-0.3, 0.16], [0, 0.13], [0.3, 0.16], [1.6, 0.17], [3.1, 0.16], [3.65, 0.75 * right], [4.1, 1.12 * right], [4.6, 0.95 * right], [4.75, 0.06 + 0.04 * right],
    ];
    const rows = Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n,
        m = lerp(start, gap, u),
        q = along(m),
        f = along(m + 0.6).sub(along(Math.max(0, m - 0.6))).setY(0).normalize();
      // Two metres of round tip at the street, and one at the edge of the gap.
      const tip = Math.min(1, Math.sqrt(Math.max(0.02, 1 - (1 - clamp((m - start) / 3.4, 0, 1)) ** 2)), Math.sqrt(Math.max(0.25, 1 - (1 - clamp((gap - m) / 1.6, 0, 1)) ** 2)));
      const rim = (side: number) => {
        // No edge as long as karts still cross over from the street.
        const w = q.clone().add(origin);
        let least = Infinity;
        for (let d = first; d < first + 40; d += 1.5) {
          const c = curve.getPointAt(d / lap),
            t = curve.getTangentAt(d / lap);
          const x = w.x - f.z * side * 4.1 - c.x,
            z = w.z + f.x * side * 4.1 - c.z;
          if (Math.abs(x * t.x + z * t.z) < 1) least = Math.min(least, z * t.x - x * t.z - edges(d / lap).right);
        }
        return smoothstep(least === Infinity ? 9 : least, 0.6, 3) * smoothstep(m, 5, 11) * smoothstep(gap - m, -0.5, 2.5);
      };
      const [l, r] = [rim(-1), rim(1)];
      return cut(Math.max(0.12, l), Math.max(0.12, r)).map(([o, up]) => v(q.x - f.z * o * tip, q.y + up + 0.03, q.z + f.x * o * tip));
    });
    sheet(p, rows, rose, { lit: true, outline: 0.12 });
    // A darker fold down the middle, and the same arrows as further in.
    const bold = 0xffd9c4;
    for (let m = 5; m < gap - 2; m += 5.4) {
      const q = along(m),
        f = along(m + 0.6).sub(along(m - 0.6)),
        turn = Math.atan2(f.x, f.z);
      for (const s of [-1, 1]) p.box(spot(q.x, q.y + 0.24, q.z, turn).multiply(spot(s * 1, 0, 0, s * 0.72)), 2.9, 0.05, 0.8, bold, { lit: true });
    }
  });

  // ---- What nods when somebody comes by ------------------------------------
  const beds = Array.from({ length: 9 }, (_, i) => {
    let q = v(0, 0, 0);
    for (let k = 0; k < 12; k++) {
      const d = lerp(from + 6, to - 5, (i + 0.2 + 0.6 * random()) / 9);
      q = here(d, depth(d) * (i % 3 === 2 ? lerp(0.2, 0.45, random()) : lerp(0.66, 0.84, random())), 0.12);
      if (!onTongue(q, 6)) break;
    }
    const part = add("flowers", (p) => {
      for (let k = 0; k < 6; k++) {
        const [x, z, tall] = [2 * random() - 1, 2 * random() - 1, 0.7 + 0.7 * random()];
        const paint = petals[(i + (k % 2) * 2) % 5];
        p.tube([v(x, 0, z), v(x + 0.06, tall * 0.5, z), v(x, tall, z)], 0.05, 0x7cc66a, { lit: true }, 4, 3);
        for (let a = 0; a < 5; a++) p.ball(spot(x, tall, z, (a * Math.PI * 2) / 5, 0.35).multiply(spot(0, 0, 0.27)), 0.17, 0.06, 0.24, paint, { lit: true }, 6);
        p.ball(spot(x, tall + 0.06, z), 0.15, 0.12, 0.15, paint === 0xffd34d ? 0xff7a5c : 0xffd34d, { lit: true }, 7);
      }
    });
    return { at: q, part, nod: 0, turn: random() * 6 };
  });

  // ---- The scratching post, with a mouse on a string -------------------------
  const post = here(first + 48, depth(first + 48) - 3.4);
  const tree = add("scratching post", (p) => {
    p.drum(spot(0, 0, 0), 2.1, 2, 0.4, 0xb86f8f, { outline: 0.1 }, 18);
    p.drum(spot(0, 0.4, 0), 0.62, 0.62, 6.6, 0xe0b98a, { outline: 0.1 }, 12);
    for (let i = 0; i < 9; i++) p.add(new T.TorusGeometry(0.64, 0.09, 5, 14).rotateX(Math.PI / 2 + 0.08), spot(0, 1 + i * 0.62, 0), 0xb98a58, {});
    for (const [y, r, turn] of [[3.6, 1.5, 0.7], [7, 1.9, 0]]) {
      p.drum(spot(turn, y, 0), r, r, 0.36, 0xb86f8f, { outline: 0.1 }, 18);
      p.add(new T.TorusGeometry(r, 0.24, 6, 20).rotateX(Math.PI / 2), spot(turn, y + 0.36, 0), fur, { outline: 0.08 });
    }
    p.box(spot(-1.3, 7.25, 0), 2.6, 0.22, 0.22, 0xe0b98a, { outline: 0.06 });
  });
  const mouse = add("mouse on a string", (p) => {
    p.tube([v(0, 0, 0), v(0, -3.1, 0)], 0.04, ink, { lit: true }, 4);
    p.ball(spot(0, -3.5, 0), 0.42, 0.4, 0.66, 0xb9b3d6, { outline: 0.07 }, 12);
    for (const s of [-1, 1]) {
      p.ball(spot(s * 0.3, -3.16, 0.34), 0.2, 0.2, 0.08, pink, { lit: true, outline: 0.05 }, 8);
      p.ball(spot(s * 0.16, -3.42, 0.6), 0.06, 0.07, 0.05, ink, { lit: true }, 6);
    }
    p.tube([v(0, -3.6, -0.6), v(0.2, -3.8, -1.1), v(-0.1, -3.7, -1.6)], 0.05, pink, { lit: true }, 5);
  });

  // ---- Balls of wool ---------------------------------------------------------
  const wool = [
    { d: first + 36, out: 0.42, r: 1.25, paint: cherry, thread: 0xff6b86 },
    { d: first + 44, out: 0.62, r: 0.95, paint: 0x4db3e6, thread: 0x9adfff },
    { d: first + 52, out: 0.36, r: 0.8, paint: gold, thread: 0xffe08a },
  ].map(({ d, out, r, paint, thread }) => {
    const at = here(d, depth(d) * out);
    const part = add("wool", (p) => {
      p.ball(flat, r, r, r, paint, { outline: 0.1 }, 18);
      for (let i = 0; i < 7; i++) p.add(new T.TorusGeometry(r * (0.99 - 0.02 * (i % 3)), 0.06, 4, 22), spot(0, 0, 0, i * 0.9, i * 0.7), thread, { lit: true });
    });
    return { at, part, r, speed: v(0, 0, 0), spin: new T.Quaternion() };
  });

  // ---- Fireflies ---------------------------------------------------------------
  const flies = Array.from({ length: 6 }, (_, i) => ({ part: add("firefly", (p) => p.ball(flat, 0.13, 0.13, 0.13, 0xeaff8a, { lit: true }, 7)), at: here(lerp(from + 8, to - 6, (i + 0.5) / 6), depth((from + to) / 2) * (0.3 + 0.1 * (i % 5)), 2), turn: i * 1.7 }));

  // ---- The sign ----------------------------------------------------------------
  const signAt = here(first + 41, depth(first + 41) - 1.9);
  const back = along(gap - 6).sub(signAt);
  const face = Math.atan2(back.x, back.z);
  const legs = add("legs of the sign", (p) => {
    for (const s of [-1.5, 1.5]) p.drum(spot(s, 0, -0.1), 0.15, 0.13, 2.4, 0xe0b98a, { outline: 0.07 }, 8);
    p.box(spot(0, 2.9, -0.12), 5.1, 2.7, 0.2, 0x8c4a2c, { outline: 0.1 });
  });
  const words = ["MUM IS ASLEEP", "MUM IS YAWNING", "MUM IS CHEWING"].map((line) =>
    print(512, 270, (c) => {
      c.fillStyle = "#fff3dc";
      c.fillRect(0, 0, 512, 270);
      c.strokeStyle = "#ff8fb8";
      c.lineWidth = 14;
      c.strokeRect(14, 14, 484, 242);
      c.fillStyle = "#c92a44";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "900 118px 'Barlow Condensed', Impact, sans-serif";
      c.fillText("SORRY!", 236, 104);
      c.fillStyle = "#15112b";
      c.font = "800 50px 'Barlow Condensed', Impact, sans-serif";
      c.fillText(line, 256, 202);
      // Signed by the management.
      c.fillStyle = "#ff8fb8";
      for (const [x, y, w, h] of [[432, 112, 26, 21], [402, 84, 10, 13], [421, 70, 10, 13], [443, 70, 10, 13], [462, 84, 10, 13]]) {
        c.beginPath();
        c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
        c.fill();
      }
    }),
  );
  const board = new T.Mesh(new T.PlaneGeometry(4.75, 2.4), new T.MeshBasicMaterial({ map: words[0], toneMapped: false }));
  board.name = "Sorry";
  board.position.copy(signAt).add(origin).add(v(Math.sin(face) * 0.12, 2.9, Math.cos(face) * 0.12));
  board.rotation.y = face;
  scene.add(board);

  const mesh = rig.mesh("Garden of the cat");
  mesh.position.copy(origin);
  mesh.updateMatrixWorld(true);
  // Grass and wool, not walls.
  mesh.userData.passable = board.userData.passable = true;
  scene.add(mesh);

  const N = new T.Matrix4(),
    roll = new T.Quaternion(),
    axis = v(0, 0, 0),
    one = v(1, 1, 1);
  rig.set(still, N.identity());
  rig.set(tongue, N);
  rig.set(tree, N.setPosition(post));
  rig.set(legs, spot(signAt.x, signAt.y, signAt.z, face));
  let t = 0,
    told = 1;

  const tick = (dt: number) => {
    const { karts, kart, lap: now } = startClock;
    if (dt && Math.hypot(kart.x - origin.x, kart.z - origin.z) > 170) return;
    t += dt;
    if (now !== told) (board.material as T.MeshBasicMaterial).map = words[clamp((told = now) - 1, 0, 2)];
    /** Metres from a place to the nearest kart. */
    const near = (q: T.Vector3) => {
      let least = Infinity;
      for (const k of karts) least = Math.min(least, Math.hypot(k.x - origin.x - q.x, k.z - origin.z - q.z));
      return least;
    };
    for (const bed of beds) {
      const wind = near(bed.at) < 4.5 ? 1 : 0;
      bed.nod += (wind - bed.nod) * (1 - Math.exp(-(wind ? 14 : 2.5) * dt));
      const swing = 0.07 * Math.sin(t * 1.7 + bed.turn) + bed.nod * (0.55 + 0.25 * Math.sin(t * 19));
      rig.set(bed.part, spot(bed.at.x, bed.at.y, bed.at.z, bed.turn, swing, 0.05 * Math.sin(t * 1.3 + bed.turn)));
    }
    for (const w of wool) {
      for (const k of karts) {
        const x = w.at.x - (k.x - origin.x),
          z = w.at.z - (k.z - origin.z),
          far = Math.hypot(x, z) || 1,
          deep = w.r + 1.35 - far;
        if (deep <= 0) continue;
        // Off it goes, a bit faster than the one who bumped into it.
        const push = Math.max(3, k.speed * 0.8);
        w.speed.set((x / far) * push, 0, (z / far) * push);
        w.at.x += (x / far) * deep;
        w.at.z += (z / far) * deep;
      }
      w.speed.multiplyScalar(Math.exp(-1.1 * dt));
      const go = w.speed.length();
      if (go > 0.02) {
        w.at.addScaledVector(w.speed, dt);
        // It stays on the lawn.
        let d = from,
          least = Infinity;
        for (let s = from + 3; s < to - 3; s += 1) {
          const q = here(s, depth(s) / 2),
            far = Math.hypot(q.x - w.at.x, q.z - w.at.z);
          if (far < least) [least, d] = [far, s];
        }
        const [a, b] = [here(d, 0), here(d, depth(d))],
          wide = Math.hypot(b.x - a.x, b.z - a.z) || 1,
          u = ((w.at.x - a.x) * (b.x - a.x) + (w.at.z - a.z) * (b.z - a.z)) / wide,
          low = w.r + 0.4,
          high = wide - w.r - 1.6;
        const back = u < low ? low - u : u > high ? high - u : 0;
        if (back) {
          const [nx, nz] = [(b.x - a.x) / wide, (b.z - a.z) / wide];
          w.at.x += nx * back;
          w.at.z += nz * back;
          const into = w.speed.x * nx + w.speed.z * nz;
          if (into * back < 0) w.speed.addScaledVector(v(nx, 0, nz), -1.6 * into);
        }
        w.at.y = lerp(a.y, b.y, clamp(u / wide, 0, 1));
        axis.set(w.speed.z, 0, -w.speed.x).normalize();
        w.spin.premultiply(roll.setFromAxisAngle(axis, (go * dt) / w.r));
      }
      rig.set(w.part, N.compose(axis.set(w.at.x, w.at.y + w.r + 0.15 + 0.35 * Math.abs(Math.sin(t * 7)) * Math.min(1, go / 9), w.at.z), w.spin, one));
    }
    const tug = near(post) < 9 ? 1 : 0.25;
    rig.set(mouse, spot(post.x - 2.5, post.y + 7.2, post.z, 0.6 * Math.sin(t * 0.9), 0.35 * tug * Math.sin(t * 2.1), 0.3 * tug * Math.sin(t * 1.7 + 1)));
    for (const f of flies) rig.set(f.part, N.makeTranslation(f.at.x + 1.6 * Math.sin(t * 0.7 + f.turn), f.at.y + 0.8 * Math.sin(t * 1.1 + f.turn * 2), f.at.z + 1.6 * Math.cos(t * 0.6 + f.turn)));
  };
  tick(0);
  mesh.userData.act = tick;
  return tick;
}
