import * as T from "three";
import { curve, forks, laneHeight, routeLength } from "./course";
import { Piece, spot, Stage, steam } from "./stage";

// Midnight Tokyo tells one delivery: the last ramen of the night has to reach
// the giant lucky cat. The road runs along the noodle counter, drops over the
// rim into the bowl, leaves off the spoon, spirals down around the cat and
// comes home past the vending machine. See docs/track-design.md.

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const cherry = 0xc92a44,
  deep = 0x7d1734,
  gold = 0xffc53a,
  cream = 0xffefd2,
  porcelain = 0xf6ead9,
  wood = 0xb9713f,
  darkWood = 0x6d3a2c,
  night = 0x15112b;

/** World point beside the main road. */
function beside(d: number, lane: number, up = 0) {
  const t = d / routeLength(),
    p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  return v(p.x - f.z * lane, laneHeight(t, lane) + up, p.z + f.x * lane);
}

const bowlAt = spot(52, 0, 124);
function bowl(stage: Stage) {
  const pot = new Piece("Ramen bowl", bowlAt);
  // The far wall towers over the bend. The near rim sits low between the two
  // roads, and the chopsticks rest on it.
  const wall = (from: number, to: number, top: number) => {
    pot.spin(spot(0, 0, 0), [[34, -16], [46, -8], [53, top - 9], [55.4, top]], cherry, { outline: 0.4 }, from, to, 96);
    pot.spin(spot(0, 0, 0), [[55.4, top], [55.9, top + 0.9], [54.6, top + 1.2], [53.4, top + 0.7]], gold, { lit: true }, from, to, 96);
    pot.spin(spot(0, 0, 0), [[53.4, top + 0.7], [51.9, top - 6], [50.6, -3], [44, -9]], porcelain, {}, from, to, 96);
  };
  wall(-100, 84, 13);
  wall(148, 205, 5.4);
  // The square thunder pattern every ramen bowl wears, inside the rim.
  for (let a = -94; a <= 80; a += 9) {
    const m = spot(0, 0, 0, (a * Math.PI) / 180);
    const at = (x: number, y: number) => m.clone().multiply(spot(x, y, 52.15, 0, -0.2));
    for (const [x, y, w, h] of [
      [0, 11.6, 6.6, 0.75],
      [-2.9, 9.9, 0.8, 4],
      [0.2, 8.1, 6.4, 0.75],
      [2.6, 9.3, 0.8, 2.6],
      [0.9, 10.2, 3, 0.7],
    ])
      pot.box(at(x, y), w, h, 0.18, 0xd9354c, { lit: true });
  }
  stage.put(pot);

  const soup = new Piece("Broth", bowlAt);
  soup.drum(spot(0, -9, 0), 24, 24, 4.3, 0xc76b24, { lit: true }, 40);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      r = 3 + ((i * 7.7) % 14.5);
    soup.drum(spot(Math.sin(a) * r, -4.72, Math.cos(a) * r), 0.5 + (i % 4) * 0.45, 0.5 + (i % 4) * 0.45, 0.06, 0xffb347, { lit: true }, 12);
  }
  for (let k = 0; k < 9; k++) {
    const loop = Array.from({ length: 11 }, (_, i) => {
      const a = i * 0.62 + k * 0.7,
        r = 7 + 4.4 * Math.sin(i * 1.7 + k) + (k % 3) * 2.2;
      return v(Math.sin(a) * r - 1, -4.6 + 1.1 * Math.max(0, Math.sin(i * 2.1 + k * 1.3)), Math.cos(a) * r).applyMatrix4(bowlAt);
    });
    new T.Vector3();
    soup.tube(loop.map((p) => p.applyMatrix4(bowlAt.clone().invert())), 0.42, 0xffe29a, { outline: 0.12 }, 6, 44);
  }
  stage.put(soup);

  const toppings = new Piece("Toppings", bowlAt);
  // Half an egg, yolk up, on the inside of the bend.
  const egg = spot(-9, -4.3, -13, 0.4, -0.5, 0.2);
  toppings.ball(egg, 6.4, 4.2, 5, 0xfffbf0, { outline: 0.22 });
  toppings.ball(egg.clone().multiply(spot(0, 2.7, 1)), 3.3, 2.1, 3, 0xff8f1c, { lit: true });
  const nori = (x: number, z: number, yaw: number, h: number) => {
    toppings.box(spot(x, h / 2 - 5, z, yaw, -0.16), 9.5, h, 0.7, 0x1d4a3e, { outline: 0.25 });
    for (let i = 0; i < 4; i++) toppings.box(spot(x, i * 3 - 1, z, yaw, -0.16).multiply(spot(-3 + i * 2, 0, 0.42)), 1.7, 0.4, 0.1, 0x3f8a68, { lit: true });
  };
  nori(-15, -9, 0.75, 15);
  nori(-7, -17.5, 0.25, 12);
  // Fishcakes with their pink swirl.
  const swirl = Array.from({ length: 26 }, (_, i) => v(Math.sin(i * 0.52) * i * 0.13, 0, Math.cos(i * 0.52) * i * 0.13));
  for (const [x, z, tilt, yaw] of [
    [3, 14, 0.5, 0.4],
    [-13, 7, 0.42, -0.9],
  ]) {
    const m = spot(x, -4.2, z, yaw, tilt);
    toppings.drum(m, 5, 5, 1.3, 0xfff8ee, { outline: 0.2 }, 18);
    toppings.tube(swirl.map((p) => p.clone().setY(1.42)).map((p) => p.applyMatrix4(m)), 0.42, 0xff4f8a, { lit: true }, 5, 60);
  }
  // Roast pork, two slices with a marbled ring.
  for (const [x, z] of [
    [12, -6],
    [15, 2],
  ]) {
    const m = spot(x, -4.4, z, x, 0.18);
    toppings.drum(m, 6, 6, 1, 0xa9503a, { outline: 0.2 }, 18);
    toppings.drum(m.clone().multiply(spot(0, 0.05, 0)), 4.3, 4.3, 1.02, 0xf0b48f, {}, 16);
    toppings.drum(m.clone().multiply(spot(0.4, 0.1, 0.3)), 2.6, 2.6, 1.04, 0xb8604a, {}, 14);
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 1.9,
      r = 4 + ((i * 5.3) % 13);
    const m = spot(Math.sin(a) * r, -4.4, Math.cos(a) * r, a, 0.3);
    toppings.add(new T.TorusGeometry(0.95, 0.34, 5, 10).rotateX(Math.PI / 2), m, i % 2 ? 0x8fdc3c : 0xc9f26d, { lit: i % 2 === 0 });
  }
  stage.put(toppings);

  // Third lap: the pot boils over. Broth climbs past the rough and shuts it.
  const flood = new Piece("Boiling broth", bowlAt);
  flood.drum(spot(0, -9, 0), 28.2, 28.2, 7.5, 0xe8541f, { lit: true }, 48);
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996,
      r = 26 * Math.sqrt((i + 0.5) / 34);
    flood.ball(spot(Math.sin(a) * r, -1.5, Math.cos(a) * r), 1 + (i % 5) * 0.42, 0.9 + (i % 3) * 0.4, 1 + (i % 5) * 0.42, i % 3 ? 0xffa53d : 0xffd977, { lit: true }, 8);
  }
  stage.put(flood, {
    laps: [3],
    move: (mesh, time) => mesh.position.setY(0.35 * Math.sin(time * 3.1)),
  });
}

/** Two lacquered sticks the cook dropped across the bowl. They carry a branch
 * from the second lap on. Until then they stand in a cup by the counter. */
function chopsticks(stage: Stage) {
  const cut = forks.find((f) => f.name === "Chopsticks");
  if (!cut) return;
  const sticks = new Piece("Chopsticks");
  for (const side of [-1, 1]) {
    const rail = (u: number, down: number) => {
      const p = cut.point(u),
        n = cut.point(u + 0.004).sub(cut.point(u - 0.004)).setY(0).normalize();
      return v(p.x - n.z * side * 2.7, p.y - down, p.z + n.x * side * 2.7);
    };
    const a = rail(0.1, 2.3),
      b = rail(0.7, 2.1);
    const along = b.clone().sub(a);
    const m = new T.Matrix4().compose(a.clone().addScaledVector(along, -0.12), new T.Quaternion().setFromUnitVectors(v(0, 1, 0), along.clone().normalize()), v(1, 1, 1));
    const h = along.length() * 1.24;
    sticks.drum(m, 1.75, 0.95, h, side < 0 ? 0xd9304a : 0xc21f3f, { outline: 0.25 }, 10);
    for (const u of [0.05, 0.09, 0.13, 0.9]) sticks.drum(m.clone().multiply(spot(0, h * u, 0)), 1.85 - u * 0.7, 1.85 - u * 0.7, 1.1, gold, { lit: true }, 10);
  }
  stage.put(sticks, { laps: [2, 3] });

  const cup = new Piece("Chopstick cup");
  const foot = spot(66, -1, 34);
  cup.spin(foot, [[5.4, 0], [6.4, 10], [6.7, 10.4], [5.9, 10.2]], 0x2f7f9c, { outline: 0.25 }, 0, 360, 24);
  cup.spin(foot, [[6.5, 6.2], [6.62, 7.6]], cream, { lit: true }, 0, 360, 24);
  cup.drum(foot.clone().multiply(spot(0, 9, 0)), 5.8, 5.8, 0.4, night, { lit: true });
  stage.put(cup);
  const waiting = new Piece("Chopsticks at rest");
  for (const [x, z, lean, turn] of [
    [1.6, 0, 0.16, 0.2],
    [-1.8, 1, -0.2, 1.4],
    [0.2, -2.2, 0.12, 2.6],
  ]) {
    const m = foot.clone().multiply(spot(x, 1, z, turn, 0, lean));
    waiting.drum(m, 0.7, 1.2, 40, cherry, { outline: 0.22 }, 9);
    for (const h of [33, 35, 37]) waiting.drum(m.clone().multiply(spot(0, h, 0)), 1.28, 1.28, 0.9, gold, { lit: true }, 9);
  }
  stage.put(waiting, { laps: [1] });
}

/** The road climbs the spoon's handle and leaves off its tip. */
function spoon(stage: Stage) {
  const ceramic = new Piece("Soup spoon");
  ceramic.under(526, 561.5, -4, porcelain, {}, 3.4, 1.9);
  for (const side of [-1, 1]) {
    const edge = Array.from({ length: 9 }, (_, i) => {
      const u = i / 8,
        d = 519 + u * 43;
      return beside(d, side * (15.4 - 1.2 * u), 0.2 + 1.6 * Math.sin(u * Math.PI) + u * 0.9);
    });
    ceramic.tube(edge, 1.5, 0xfffaf0, { outline: 0.28 }, 10, 40);
    ceramic.tube(edge.map((p) => p.clone().setY(p.y + 1.35)), 0.34, 0x3a6fd8, { lit: true }, 6, 40);
  }
  // Rounded tip under the lip, seen by everyone waiting on the grid below.
  const lip = beside(561.5, 0.6, -2.6);
  ceramic.add(new T.CylinderGeometry(15.4, 14.2, 2, 28, 1, false, Math.PI / 2, Math.PI), spot(lip.x, lip.y + 0.6, lip.z), 0xfffaf0, { outline: 0.3 });
  stage.put(ceramic);
}

function counter(stage: Stage) {
  const bar = new Piece("Noodle counter");
  bar.under(198, 309, -8, wood, {}, 3.2, 1.7);
  bar.under(206, 308, 5.4, darkWood, {}, 3.7, 3);
  for (let d = 192; d < 306; d += 8)
    for (const side of [-1, 1]) {
      const lane = side * (side < 0 ? 14.4 : 14.8);
      const p = beside(d, lane);
      if (p.y > 3) bar.box(spot(p.x, -1.2, p.z), 0.8, 12, 0.8, darkWood);
    }
  stage.put(bar);

  const jars = new Piece("Table sauces");
  // Soy bottle: marks the outside of Lantern Corner from the start straight.
  const soy = spot(139, 2, -31, -0.6);
  jars.box(soy.clone().multiply(spot(0, -2, 0)), 16, 8, 16, darkWood, { outline: 0.3 });
  const glass = soy.clone().multiply(spot(0, 2, 0));
  jars.spin(glass, [[7, 0], [7.4, 3], [7, 17], [3, 23], [2.6, 27]], 0x54202a, { outline: 0.35 }, 0, 360, 24);
  jars.spin(glass, [[7.55, 5], [7.35, 14]], cream, { lit: true }, 0, 360, 24);
  for (const [x, y, w, h] of [
    [0, 12, 5, 0.9],
    [0, 9.6, 6.2, 0.9],
    [0, 7.2, 5, 0.9],
    [0, 9.6, 0.9, 6.4],
  ])
    jars.box(glass.clone().multiply(spot(x, y, 7.4)), w, h, 0.7, cherry, { lit: true });
  jars.drum(glass.clone().multiply(spot(0, 27, 0)), 3.6, 3.2, 4, cherry, { outline: 0.3 });
  jars.tube([v(0, 29, 2), v(0, 31.5, 6), v(0, 30, 8.6)].map((p) => p.applyMatrix4(glass)), 1, cherry, { outline: 0.25 });
  // Chili flakes and a stack of upturned cups by the drop.
  const chili = spot(121, -2, 47);
  jars.drum(chili, 4.6, 4.6, 14, 0xff5a2a, { outline: 0.3 });
  jars.drum(chili.clone().multiply(spot(0, 14, 0)), 5, 4.4, 3, 0x2b7a4b, { outline: 0.3 });
  jars.drum(chili.clone().multiply(spot(0, 5, 0)), 4.72, 4.72, 5, cream, { lit: true });
  for (let i = 0; i < 4; i++)
    jars.spin(spot(124 + (i % 2) * 0.6, -2 + i * 5.2, 70), [[5.4, 0], [4.2, 6], [3.4, 6.4], [0.1, 6.4]], i % 2 ? 0x2f7f9c : porcelain, { outline: 0.24 }, 0, 360, 20);
  stage.put(jars);

  const lanterns = new Piece("Counter lanterns");
  for (const [d, n] of [
    [196, 4],
    [226, 3],
    [262, 4],
    [292, 4],
  ]) {
    const a = beside(d, -16.5, 13.4),
      b = beside(d, 16.5, 13.4);
    for (const p of [a, b]) lanterns.tube([p.clone().setY(-4), p.clone().setY(p.y + 1)], 0.42, darkWood, { outline: 0.12 }, 6);
    lanterns.tube([a, a.clone().lerp(b, 0.5).add(v(0, -1.6, 0)), b], 0.13, night, { lit: true }, 5);
    for (let i = 1; i <= n; i++) {
      const p = a.clone().lerp(b, i / (n + 1)),
        m = spot(p.x, p.y - 3.2, p.z);
      lanterns.ball(m, 1.9, 2.2, 1.9, i % 2 ? 0xff4630 : 0xff7a2e, { lit: true, outline: 0.14 }, 12);
      for (const s of [-1, 1]) lanterns.drum(m.clone().multiply(spot(0, s * 2 - 0.2, 0)), 0.95, 0.95, 0.45, night, { lit: true }, 10);
    }
  }
  stage.put(lanterns);
}

const catAt = spot(48, 0, -143, -0.22);
function luckyCat(stage: Stage) {
  // The cushion she sits on is a drum with a door on each side: the Cat Flap.
  const cushion = new Piece("Cat cushion", spot(48, 0, -143));
  const ring = (from: number, to: number, low: number, high: number) => {
    cushion.spin(spot(0, 0, 0), [[18.8, low], [19.5, (low + high) / 2], [18.6, high]], cherry, { outline: 0.35 }, from, to, 72);
    cushion.spin(spot(0, 0, 0), [[17.4, high], [17.2, low]], deep, {}, from, to, 72);
  };
  ring(124, 216, -6, 19);
  ring(274, 346, -6, 19);
  ring(216, 274, 15.4, 19);
  ring(-14, 124, 9.4, 19);
  cushion.spin(spot(0, 0, 0), [[18.6, 18.6], [20, 19.6], [18.8, 20.8], [0.1, 20.8]], gold, { lit: true, outline: 0.3 }, 0, 360, 72);
  for (let a = 0; a < 360; a += 18) {
    const inDoor = a > 342 || a < 128 || (a > 210 && a < 280);
    const m = spot(0, 0, 0, (a * Math.PI) / 180);
    if (!inDoor) cushion.ball(m.clone().multiply(spot(0, 6, 19.4)), 1.5, 2.6, 0.7, gold, { lit: true }, 10);
    cushion.ball(m.clone().multiply(spot(0, 17, 19)), 0.9, 0.9, 0.7, cream, { lit: true }, 8);
  }
  stage.put(cushion);

  const fur = 0xfff6ea;
  const cat = new Piece("Lucky cat", catAt);
  cat.ball(spot(0, 33, 0), 16, 15, 14.5, fur, { outline: 0.45 }, 28);
  for (const s of [-1, 1]) {
    cat.ball(spot(s * 10, 25, 7), 7.4, 5.4, 9, fur, { outline: 0.4 });
    cat.ball(spot(s * 10, 23.2, 14.4), 3.6, 2.4, 3, 0xffc6b4, {}, 12);
  }
  // Orange and black patches, a tail around the side.
  cat.ball(spot(-9, 40, -6), 9, 7, 8.8, 0xf08a2c);
  cat.ball(spot(10, 31, -8), 7.6, 8, 7.4, 0x2d2440);
  cat.tube([v(10, 24, -10), v(20, 23, -8), v(23, 25, 2), v(20, 28, 8)], 2.6, 0xf08a2c, { outline: 0.4 }, 10, 30);
  const head = spot(0, 55, 2);
  cat.ball(head, 13.6, 11.4, 11.6, fur, { outline: 0.45 }, 28);
  for (const s of [-1, 1]) {
    const ear = head.clone().multiply(spot(s * 8.6, 7.4, -0.6, s * 0.35, 0, -s * 0.36));
    cat.add(new T.ConeGeometry(4.6, 9, 4).rotateY(Math.PI / 4), ear, s < 0 ? 0xf08a2c : 0x2d2440, { outline: 0.4 });
    cat.add(new T.ConeGeometry(2.7, 5.6, 4).rotateY(Math.PI / 4), ear.clone().multiply(spot(0, -0.6, 1.7)), 0xff8fa3, { lit: true });
    for (const k of [-1, 0, 1])
      cat.tube([v(s * 7.4, 53 + k * 1.4, 12.2), v(s * 16.5, 53.6 + k * 2.7, 10.4)], 0.22, night, { lit: true }, 5);
    cat.ball(head.clone().multiply(spot(s * 7.6, -2.6, 9)), 2.3, 1.5, 1, 0xff9d9d, { lit: true }, 10);
  }
  cat.ball(head.clone().multiply(spot(0, -1.2, 11.5)), 1.3, 0.9, 0.8, 0xff5c7a, { lit: true }, 10);
  for (const s of [-1, 1])
    cat.tube([v(0, 52.4, 13.6), v(s * 1.7, 51.2, 13.5), v(s * 3.4, 52, 13)], 0.3, night, { lit: true }, 5);
  // Collar, bell and the gold coin she keeps the change in.
  cat.add(new T.TorusGeometry(11.2, 1.3, 8, 36).rotateX(Math.PI / 2), spot(0, 45.6, 1.2), cherry, { outline: 0.3 });
  cat.ball(spot(0, 43.4, 13), 2.4, 2.4, 2.2, gold, { lit: true, outline: 0.3 }, 14);
  cat.box(spot(0, 42.6, 15.1), 3, 0.4, 0.4, night, { lit: true });
  const coin = spot(3, 32, 14.6, 0.1, -0.08, 0.12);
  cat.add(new T.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2).scale(5.4, 8, 1.4), coin, gold, { lit: true, outline: 0.4 });
  for (const [x, y, w, h] of [
    [0, 4.4, 5, 0.8],
    [0, 2.2, 6.4, 0.8],
    [0, 3, 0.9, 5],
    [0, -2.2, 6, 0.8],
    [0, -4.6, 6, 0.8],
    [-2.4, -3.4, 0.8, 3.2],
    [2.4, -3.4, 0.8, 3.2],
  ])
    cat.box(coin.clone().multiply(spot(x, y, 0.8)), w, h, 0.3, 0x9c4a12, { lit: true });
  // One paw holds the coin.
  cat.tube([v(12.6, 38, 6), v(13, 33, 12), v(8.4, 31, 15.4)], 3, fur, { outline: 0.35 }, 10, 20);
  stage.put(cat);

  // The other one beckons. It hangs asleep on the first lap.
  const paw = new Piece("Beckoning paw");
  paw.tube([v(0, 0, 0), v(-2.4, 7, 2), v(-1.6, 14.4, 3)], 3.3, fur, { outline: 0.4 }, 12, 20);
  paw.ball(spot(-1.4, 16.4, 4), 4.5, 4.2, 4, fur, { outline: 0.4 }, 16);
  paw.ball(spot(-1.4, 16, 7.6), 2, 1.6, 0.8, 0xff8fa3, { lit: true }, 10);
  for (const x of [-4, -1.4, 1.2]) paw.ball(spot(x, 18.8, 6.8), 0.9, 0.9, 0.7, 0xff8fa3, { lit: true }, 8);
  const shoulder = v(-13, 40, 4).applyMatrix4(catAt);
  stage.put(paw, {
    move: (mesh, time, lap) => {
      mesh.position.copy(shoulder);
      const swing = lap === 1 ? 0 : Math.sin(time * (lap === 2 ? 2.4 : 4.6));
      mesh.rotation.set(lap === 1 ? 1.15 : 0.25 + 0.42 * swing, -0.22, 0.1);
    },
  });
  const face = (open: number) => {
    const eyes = new Piece("Cat eyes", catAt.clone().multiply(head));
    for (const s of [-1, 1]) {
      const m = spot(s * 5, 1.4, 10.3, s * 0.42, -0.1);
      if (!open) eyes.tube([v(-2.4, 0.3, 0), v(0, -1, 0.5), v(2.4, 0.3, 0)].map((p) => p.applyMatrix4(m)), 0.42, night, { lit: true }, 6);
      else {
        eyes.ball(m, 2.7, 2.9 * open, 0.9, 0xd6ff3e, { lit: true, outline: 0.35 }, 16);
        eyes.ball(m.clone().multiply(spot(0, 0, 0.6)), 0.75, 2.4 * open, 0.6, night, { lit: true }, 10);
      }
    }
    return eyes;
  };
  stage.put(face(0), { laps: [1] });
  stage.put(face(0.45), { laps: [2] });
  stage.put(face(1), { laps: [3] });

  // A swinging flap to charge through. On the last lap she is sitting on it.
  const cut = forks.find((f) => f.name === "Cat Flap");
  if (!cut) return;
  const flap = new Piece("Cat flap");
  flap.box(spot(0, -3.4, 0), 8.4, 6.8, 0.3, 0xffb03a, { outline: 0.2 });
  for (const [x, y] of [
    [0, -4],
    [-1.8, -1.9],
    [0, -1.3],
    [1.8, -1.9],
  ])
    flap.ball(spot(x, y, 0.2), y === -4 ? 1.5 : 0.75, y === -4 ? 1.2 : 0.75, 0.2, 0x7d1734, { lit: true }, 10);
  // Hang it where the branch meets the drum.
  let u = 0.1;
  while (u < 0.6 && Math.hypot(cut.point(u).x - 48, cut.point(u).z + 143) > 18.6) u += 0.005;
  const door = cut.point(u),
    dir = cut.point(u + 0.01).sub(cut.point(u - 0.01));
  stage.put(flap, {
    laps: [1, 2],
    passable: true,
    move: (mesh, time) => {
      mesh.position.set(door.x, door.y + 7.2, door.z);
      mesh.rotation.set(0.95 + 0.16 * Math.sin(time * 3.3), Math.atan2(-dir.x, -dir.z), 0, "YXZ");
    },
  });
}

/** Stands humming inside the last hairpin. On the third lap it has fallen over
 * and there is a way through the can chute. */
function vendingMachine(stage: Stage) {
  const cans = [0xe8344e, 0x2fb4e8, 0xffc02e, 0x7ddc4a, 0xf07ad0, 0xf4f1e4];
  const machine = new Piece("Vending machine", spot(-199, -1, -28, Math.PI));
  const w = 15,
    h = 30,
    d = 11;
  machine.box(spot(0, h / 2, 0), w, h, d, cherry, { outline: 0.4 });
  machine.box(spot(0, h / 2 + 5, d / 2), w - 1.4, h - 12, 0.6, 0xbff3ff, { lit: true });
  for (let r = 0; r < 4; r++) {
    machine.box(spot(0, 11.6 + r * 4.4, d / 2 + 0.6), w - 1.6, 0.5, 1, night, { lit: true });
    for (let i = 0; i < 6; i++) {
      machine.drum(spot((i - 2.5) * 2.2, 12 + r * 4.4, d / 2 + 0.7), 0.85, 0.85, 3, cans[(i + r * 2) % 6], { outline: 0.1 }, 10);
      machine.box(spot((i - 2.5) * 2.2, 11.6 + r * 4.4, d / 2 + 1.15), 1.2, 0.36, 0.1, 0xfff3a0, { lit: true });
    }
  }
  machine.box(spot(0, 3.4, d / 2), 10, 3.6, 0.8, night, { lit: true });
  machine.box(spot(5.4, 7.6, d / 2 + 0.2), 2.2, 3.2, 0.6, 0x4a4568);
  machine.box(spot(0, h - 1.3, d / 2 + 0.2), w, 2.4, 0.8, 0xfff0d0, { lit: true });
  stage.put(machine, {
    laps: [1, 2],
    // It starts to rock before it goes.
    move: (mesh, time, lap) => mesh.rotation.set(0, 0, lap === 2 ? 0.0024 * Math.sin(time * 21) : 0),
  });

  const fallen = new Piece("Fallen vending machine", spot(-214.3, 0, -27.5));
  const [inside, roof, long] = [6.1, 11.6, 20];
  for (const s of [-1, 1]) {
    fallen.box(spot(s * (inside + 0.7), roof / 2 - 3, 0), 1.4, roof + 6, long, cherry, { outline: 0.3 });
    // The shelves are on their side now, cans rolling in their slots.
    for (let i = 0; i < 6; i++)
      for (const y of [3.4, 6.8, 10])
        fallen.add(new T.CylinderGeometry(0.75, 0.75, 2.6, 10).rotateX(Math.PI / 2), spot(s * (inside - 0.4), y + (y < 4 ? 2 : 0), (i - 2.5) * 3.5), cans[(i + Math.round(y) + (s > 0 ? 2 : 0)) % 6], { lit: i % 2 === 0 });
    fallen.box(spot(s * (inside - 0.1), 8.6, 0), 0.2, 0.4, long - 1, 0xbff3ff, { lit: true });
  }
  fallen.box(spot(0, roof + 0.7, 0), inside * 2 + 2.8, 1.4, long, deep, { outline: 0.3 });
  for (let i = -2; i <= 2; i++) fallen.box(spot(0, roof - 0.2, i * 4.2), inside * 1.7, 0.3, 1.2, 0xe6fbff, { lit: true });
  for (const s of [-1, 1]) {
    fallen.box(spot(0, roof + 0.6, s * (long / 2 + 0.3)), inside * 2 + 3, 2.6, 0.6, gold, { lit: true, outline: 0.2 });
    for (let i = -3; i <= 3; i++) fallen.box(spot(i * 2, roof + 0.6, s * (long / 2 + 0.7), 0, 0, 0.5), 0.9, 2.2, 0.2, night, { lit: true });
  }
  stage.put(fallen, { laps: [3] });
  const spill = new Piece("Spilled cans", spot(-190, 0, -30));
  for (let i = 0; i < 11; i++) {
    const m = spot((i % 4) * 5 - 6, 1.6, ((i * 5) % 13) - 7, i * 1.1);
    spill.add(new T.CylinderGeometry(1.6, 1.6, 5, 12).rotateZ(Math.PI / 2), m, cans[i % 6], { outline: 0.18 });
  }
  stage.put(spill, { laps: [3] });
}

export function lastRamen(scene: T.Scene) {
  const stage = new Stage(scene);
  bowl(stage);
  chopsticks(stage);
  spoon(stage);
  counter(stage);
  luckyCat(stage);
  vendingMachine(stage);
  const puffs = steam(scene, [
    ...[0, 1, 2, 3].map((i) => ({ at: v(52 + Math.sin(i * 1.7) * 11, -3, 124 + Math.cos(i * 1.7) * 11), size: 7, height: 30 })),
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ at: v(52 + Math.sin(i) * 21, 0, 124 + Math.cos(i) * 21), size: 10, height: 44, laps: [3] })),
  ]);
  return (time: number, lap: number) => {
    stage.tick(time, lap);
    puffs(time, lap);
  };
}
