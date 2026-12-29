import * as T from "three";
import { mulberry32 } from "../../game/random";
import { edges, laneHeight, routeLength, water } from "../course";
import { onRoad, spot } from "../kit/ground";

// Who lives in the flooded arcade: koi that swim from shop to shop and over the
// road, ants with snorkels in front of the windows, bubbles, and paper lanterns
// that somebody let float on the water for a wish. Four draws, and none of them
// while nobody is near.

const night = 0x15112b;

class Shape {
  private readonly position: number[] = [];
  private readonly color: number[] = [];
  private readonly part: number[] = [];
  private readonly index: number[] = [];
  /** `kind` is up to the shader. Tones are flat, like everywhere in town. */
  add(g: T.BufferGeometry, hex: number, kind = 0, lit = false) {
    const p = g.getAttribute("position"),
      n = g.getAttribute("normal"),
      at = this.position.length / 3,
      c = new T.Color(hex);
    for (let i = 0; i < p.count; i++) {
      this.position.push(p.getX(i), p.getY(i), p.getZ(i));
      const light = n.getY(i) * 0.8 + n.getZ(i) * 0.3,
        tone = lit ? 1 : light > 0.25 ? 1 : light > -0.3 ? 0.76 : 0.5;
      this.color.push(c.r * tone, c.g * tone, c.b * tone);
      this.part.push(kind);
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++) this.index.push(at + (g.index ? g.index.getX(i) : i));
    return this;
  }
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.color, 3));
    g.setAttribute("part", new T.Float32BufferAttribute(this.part, 1));
    g.setIndex(this.index);
    return g;
  }
}
const ball = (x: number, y: number, z: number, w: number, h: number, d: number, a = 8, b = 6) => new T.SphereGeometry(1, a, b).scale(w, h, d).translate(x, y, z);
/** A flat piece, corners one after the other. */
const leaf = (...corners: [number, number, number][]) => {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(corners.flat(), 3));
  g.setIndex(corners.slice(2).flatMap((_, i) => [0, i + 1, i + 2]));
  g.computeVertexNormals();
  return g;
};

/** Three metres from nose to tail, swimming towards +Z. */
function koi() {
  const s = new Shape(),
    white = 0xffffff;
  s.add(ball(0, 0, 0.25, 0.34, 0.42, 1.1, 9, 7), white, 1);
  // Patches that sit on the back like a saddle.
  s.add(ball(0.05, 0.13, 0.75, 0.31, 0.34, 0.36), white, 2);
  s.add(ball(-0.06, 0.13, -0.15, 0.32, 0.34, 0.42), white, 2);
  for (const x of [-1, 1]) {
    s.add(ball(x * 0.24, 0.1, 1.02, 0.09, 0.1, 0.09, 6, 4), night);
    s.add(leaf([x * 0.28, -0.12, 0.62], [x * 0.86, -0.3, 0.26], [x * 0.66, -0.34, 0], [x * 0.26, -0.16, 0.3]), white, 1);
    // Whiskers.
    s.add(leaf([x * 0.1, -0.1, 1.3], [x * 0.24, -0.26, 1.46], [x * 0.2, -0.28, 1.4]), night);
  }
  s.add(leaf([0, 0.36, 0.66], [0, 0.78, 0.2], [0, 0.6, -0.42], [0, 0.3, -0.4]), white, 2);
  s.add(leaf([0, 0.02, -0.76], [0, 0.6, -1.62], [0, 0.16, -1.36], [0, 0.02, -1.3]), white, 2);
  s.add(leaf([0, 0.02, -0.76], [0, 0.02, -1.3], [0, -0.14, -1.36], [0, -0.54, -1.58]), white, 2);
  return s.finish();
}
/** An ant who came to look, two metres tall with her flippers. */
function snorkel() {
  const s = new Shape(),
    skin = 0x8c3a3a;
  s.add(ball(0, 0.62, 0, 0.27, 0.4, 0.25), 0x35c0d8).add(ball(0, 1.24, 0.02, 0.34, 0.31, 0.32, 10, 7), skin);
  // Mask, glass, and the pipe with its red end.
  s.add(new T.BoxGeometry(0.56, 0.26, 0.12).translate(0, 1.28, 0.3), 0xffd23f);
  s.add(new T.PlaneGeometry(0.46, 0.18).translate(0, 1.28, 0.365), 0xc9f6ff, 0, true);
  for (const x of [-1, 1]) {
    s.add(new T.CircleGeometry(0.045, 7).translate(x * 0.11, 1.28, 0.37), night);
    s.add(new T.CylinderGeometry(0.025, 0.025, 0.36, 4).rotateZ(-x * 0.5).translate(x * 0.2, 1.66, 0.04), skin);
    // Arms paddle, flippers kick.
    s.add(new T.CylinderGeometry(0.05, 0.05, 0.56, 5).rotateZ(x * 1.15).translate(x * 0.44, 0.82, 0.08), skin, 3);
    s.add(new T.CylinderGeometry(0.05, 0.05, 0.42, 5).translate(x * 0.13, 0.16, 0), skin, 3);
    s.add(new T.BoxGeometry(0.22, 0.05, 0.56).rotateX(0.5).translate(x * 0.13, -0.08, 0.2), 0xff4f7a, 3);
  }
  s.add(new T.CylinderGeometry(0.045, 0.045, 0.86, 6).translate(0.36, 1.6, 0.16), 0xf4f0ff).add(new T.CylinderGeometry(0.055, 0.055, 0.16, 6).translate(0.36, 2.06, 0.16), 0xff3d3a);
  return s.finish();
}
/** A square paper lantern on its little raft. */
function wish() {
  const s = new Shape();
  s.add(new T.BoxGeometry(1.15, 0.12, 1.15).translate(0, 0.02, 0), 0x8f5a37);
  s.add(new T.CylinderGeometry(0.5, 0.5, 0.95, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.55, 0), 0xffc36a, 4, true);
  s.add(new T.PlaneGeometry(1.1, 1.1).rotateX(Math.PI / 2).translate(0, -0.06, 0), 0xffa24a, 4, true);
  return s.finish();
}

/** One shape, many times, with its own movement in the shader. */
function shoal(scene: T.Scene, name: string, shape: T.BufferGeometry, count: number, time: { value: number }, move: string, dye = "") {
  const paint = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false });
  paint.onBeforeCompile = (prog) => {
    prog.uniforms.seaTime = time;
    prog.vertexShader =
      "attribute float part;\nuniform float seaTime;\n" +
      prog.vertexShader
        .replace("#include <color_vertex>", `#include <color_vertex>\n  float who = fract(float(gl_InstanceID) * .618 + .13);\n${dye}`)
        .replace("#include <begin_vertex>", `vec3 transformed = position;\n${move}`);
  };
  paint.customProgramCacheKey = () => "sea " + name;
  const mesh = new T.InstancedMesh(shape, paint, count);
  mesh.name = name;
  mesh.frustumCulled = false;
  // Nobody has to steer round a fish.
  mesh.userData.passable = true;
  scene.add(mesh);
  return mesh;
}

/** Returns what to call with the player's place and the race's time. */
export function arcadeLife(scene: T.Scene) {
  const [from, to] = [water.start + 8, water.end - 8],
    long = to - from,
    lap = routeLength(),
    random = mulberry32(808),
    time = { value: 0 },
    m = new T.Matrix4(),
    p = new T.Vector3(),
    size = new T.Vector3(),
    turn = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0);
  const beside = (d: number, side: number, out: number) => {
    const e = edges(d / lap);
    return side < 0 ? -e.left - out : e.right + out;
  };
  if (long < 40) return () => {};

  const fish = Array.from({ length: 16 }, (_, i) => ({
    d: random() * long,
    speed: (i % 3 ? 1 : -1) * (2.2 + random() * 2.6),
    // Most follow the shops, some cross high above the road.
    over: i % 4 === 0,
    side: i % 2 ? 1 : -1,
    y: 1.6 + random() * 2.2,
    size: 0.75 + random() * 0.6,
    swing: random() * 6,
  }));
  const koiMesh = shoal(
    scene,
    "Arcade koi",
    koi(),
    fish.length,
    time,
    "  transformed.x += .22 * sin(seaTime * 5. + position.z * 1.9 + who * 20.) * smoothstep(1.1, -1.5, position.z);",
    `  vec3 coat = who < .4 ? vec3(1., .28, .04) : who < .7 ? vec3(1., .72, .08) : vec3(.1, .07, .2);
  if (part == 1.) vColor.rgb *= who > .85 ? vec3(1., .45, .1) : vec3(1., .95, .88);
  else if (part == 2.) vColor.rgb *= coat;`,
  );
  koiMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);

  const guests = 7,
    ants = shoal(
      scene,
      "Snorkelling ants",
      snorkel(),
      guests,
      time,
      `  if (part == 3.) transformed.z += .24 * sin(seaTime * 4.6 + position.x * 9. + who * 9.);
  transformed.y += .22 * sin(seaTime * 1.4 + who * 12.);`,
    );
  for (let i = 0; i < guests; i++) {
    const d = from + ((i + 0.5) * long) / guests,
      side = i % 2 ? 1 : -1,
      s = onRoad(d),
      at = s.at(beside(d, side, 1.7), 2.3 + random() * 1.3),
      // Some look into the windows, the others look at you.
      look = side * (i % 3 ? -1 : 1);
    m.compose(at, turn.setFromAxisAngle(up, Math.atan2(s.right.x * look, s.right.z * look) + (random() - 0.5) * 0.8), size.setScalar(1.45));
    ants.setMatrixAt(i, m);
  }

  const bubbles = shoal(
    scene,
    "Bubbles",
    new Shape().add(ball(0, 0, 0, 0.16, 0.16, 0.16, 6, 4), 0x9fe8f6).add(ball(-0.05, 0.07, 0.1, 0.05, 0.05, 0.05, 4, 3), 0xffffff, 0, true).finish(),
    130,
    time,
    `  // They rise to the surface, sway, and start again.
  float way = fract(seaTime * (.1 + .08 * who) + who * 7.);
  transformed *= .5 + 1.1 * fract(who * 13.7) * (.4 + way);
  transformed.y += way * 8.;
  transformed.x += .35 * sin(way * 14. + who * 30.);`,
  );
  for (let i = 0; i < 130; i++) {
    const d = from + random() * long;
    spot(d, beside(d, random() < 0.5 ? -1 : 1, random() * 2.2 - 0.3), 0.3, p);
    bubbles.setMatrixAt(i, m.makeTranslation(p));
  }

  const wishes = shoal(
    scene,
    "Floating lanterns",
    wish(),
    34,
    time,
    `  float tilt = .09 * sin(seaTime * 1.3 + who * 20.);
  transformed.y += transformed.x * tilt + .1 * sin(seaTime * 1.7 + who * 12.);`,
    "  if (part == 4.) vColor.rgb *= who < .3 ? vec3(1., .55, .62) : who < .55 ? vec3(.75, 1., .8) : vec3(1.);",
  );
  for (let i = 0; i < 34; i++) {
    let d = 0;
    // Only over deep water. Elsewhere they would float at a driver's nose.
    do d = water.start + random() * (water.end - water.start);
    while (water.surface - laneHeight(d / lap, 0) < 5.2);
    const e = edges(d / lap);
    spot(d, -e.left + random() * (e.left + e.right), 0, p);
    m.compose(p.setY(water.surface + 0.02), turn.setFromAxisAngle(up, random() * 6), size.setScalar(0.8 + random() * 0.5));
    wishes.setMatrixAt(i, m);
  }

  const all = [koiMesh, ants, bubbles, wishes],
    middle = spot((from + to) / 2, 0, 0, new T.Vector3());
  return (player: T.Vector3, now: number) => {
    const near = player.y < water.surface + 14 && Math.hypot(player.x - middle.x, player.z - middle.z) < long * 0.5 + 90;
    for (const mesh of all) mesh.visible = near;
    if (!near) return;
    time.value = now;
    fish.forEach((f, i) => {
      const d = from + ((((f.d + f.speed * now) % long) + long) % long),
        lane = f.over ? 3.2 * Math.sin(now * 0.23 + f.swing) : beside(d, f.side, 1.7) + 0.5 * Math.sin(now * 0.7 + f.swing),
        deep = water.surface - laneHeight(d / lap, 0),
        { ahead } = onRoad(d),
        way = Math.sign(f.speed),
        // Small at the ends of the arcade, where it turns round unseen.
        room = deep > 3 ? Math.min(1, (d - from) / 6, (to - d) / 6) : 0;
      spot(d, lane, Math.min(deep - 1, (f.over ? 5.1 : f.y) + 0.5 * Math.sin(now * 0.5 + f.swing)), p);
      m.compose(p, turn.setFromAxisAngle(up, Math.atan2(ahead.x * way, ahead.z * way) + 0.16 * Math.sin(now * 0.9 + f.swing)), size.setScalar(Math.max(0.001, f.size * room)));
      koiMesh.setMatrixAt(i, m);
    });
    koiMesh.instanceMatrix.needsUpdate = true;
  };
}
