import * as T from "three";
import { startClock, type StartClock } from "../game/startClock";
import { present } from "./course";
import { beatStep, onRoad, snug } from "./kit/ground";
import { INK } from "./kit/props";
import { inStep, roomy, type Run } from "./kit/rails";
import { Piece, spot } from "./stage";

// The Night Noodle shop stands across the start line, and the race goes out
// through its front door. Everything here answers to the karts and to the
// start clock: the split curtain, the six lanterns that count along with the
// cook, and the lanterns behind the rails of the whole circuit.

const TIMBER = 0xb35a34,
  DARK = 0x6f3230,
  TILE = 0x2f8191,
  TILE_DARK = 0x1d5266,
  CREAM = 0xfff1d2,
  GOLD = 0xffc13d,
  PAPER = 0xffd08a;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { clamp, smoothstep } = T.MathUtils;

// In here +Z looks at the grid, +X is the driver's right and 0 is the line.
const LINE = -92.6;
const front = spot(LINE, 0, 0, -Math.PI / 2);
const POST = 13.7;

/** Roof corners sweep up, as they should. */
const sweep = (x: number) => 1.5 * Math.max(0, (Math.abs(x) - 9.5) / 7.5) ** 2;

function shopFront() {
  const shop = new Piece("Night Noodle gate", front);
  const wood = { outline: 0.14 };
  for (const s of [-1, 1]) {
    for (const z of [1.5, -2.4]) {
      shop.box(spot(s * POST, 0.35, z), 2.3, 1.9, 2.1, 0x8f86ab, wood);
      shop.box(spot(s * POST, 7.4, z), 1.35, 12.8, 1.35, TIMBER, wood);
      shop.box(spot(s * POST, 2, z), 1.62, 0.5, 1.62, GOLD, { lit: true });
    }
    // Paper walls glow between the posts. The lattice flickers past the ear.
    shop.box(spot(s * (POST + 0.1), 5.4, -0.45), 0.3, 7.6, 2.8, PAPER, { lit: true });
    for (let i = 0; i < 4; i++) shop.box(spot(s * (POST - 0.12), 5.4, -1.35 + i * 0.6), 0.24, 7.6, 0.13, DARK);
    for (const y of [1.7, 3.6, 5.5, 7.4, 9.2]) shop.box(spot(s * (POST - 0.12), y, -0.45), 0.28, 0.2, 2.6, DARK);
    // Brackets make an arch of the opening. The cook's whole face, 187 m away,
    // has to fit under it from the grid, so nothing hangs below 10.4 m within
    // eight metres of the middle.
    const arch: [number, number][] = [[13.1, 10.9], [7.9, 10.9], [8.3, 10.5], [9.8, 10.1], [11.2, 9.2], [12.3, 7.9], [13.1, 6.2]];
    const lip: [number, number][] = [[13.1, 10.9], [8.6, 10.9], [10.2, 10.45], [11.7, 9.5], [12.7, 8.2], [13.1, 7.2]];
    const mirrored = (points: [number, number][]) => points.map(([x, y]): [number, number] => [s * x, y]);
    shop.slab(spot(0, 0, 0.9), mirrored(arch), 0.8, DARK, wood);
    shop.slab(spot(0, 0, 1.34), mirrored(lip), 0.1, TIMBER);
  }
  // The beam, and the frame of the sign.
  shop.box(spot(0, 12, 0.7), 30.6, 2.7, 1.2, DARK, wood);
  for (const y of [10.72, 13.3]) shop.box(spot(0, y, 1.38), 30.8, 0.2, 0.24, GOLD, { lit: true });
  for (const s of [-1, 1]) shop.box(spot(s * 15.3, 12, 0.7), 0.7, 1.5, 1.8, TIMBER, wood);
  shop.box(spot(0, 12, -2.4), 30, 1.6, 0.9, DARK);

  // Tiled roof, front and back. Its round ends run along the eaves like buttons.
  const pitch = 0.74,
    long = 4.75;
  for (const side of [1, -1])
    for (let i = -11; i <= 11; i++) {
      const x = i * 1.5,
        eave = spot(x, 13.75 + sweep(x), side * 3.3, 0, -side * pitch);
      shop.box(eave.clone().multiply(spot(0, long / 2, -side * 0.25)), 1.52, long, 0.4, TILE_DARK);
      shop.drum(eave, 0.5, 0.44, long, TILE, {}, 7);
      if (side < 0) continue;
      const button = spot(x, 13.75 + sweep(x), 3.36, 0, Math.PI / 2 - 0.1);
      shop.drum(button, 0.6, 0.6, 0.2, INK, { lit: true }, 12);
      shop.drum(button, 0.46, 0.46, 0.26, GOLD, { lit: true }, 12);
    }
  for (let i = -8; i <= 8; i++) {
    const x = i * 1.9;
    shop.box(spot(x, 17.3 + sweep(x) * 0.9, 0), 2, 1, 1.1, TILE_DARK, { outline: 0.1 });
    shop.box(spot(x, 17.95 + sweep(x) * 0.9, 0), 2.05, 0.34, 1.35, CREAM);
  }
  // A castle would have golden fish up here. The ants fried two shrimp.
  for (const s of [-1, 1]) {
    const body = [v(s * 13.2, 18.3, 0), v(s * 15.4, 19.1, 0), v(s * 16.5, 21, 0), v(s * 15.9, 23, 0), v(s * 14.7, 24, 0)];
    shop.tube(body, 0.98, 0xffa63d, { outline: 0.2 }, 9, 18);
    const curve = new T.CatmullRomCurve3(body);
    for (const u of [0.18, 0.36, 0.54, 0.72]) shop.ball(new T.Matrix4().setPosition(curve.getPoint(u)), 1.2, 0.42, 1.14, 0xffc861, {}, 10);
    for (const lean of [-0.55, 0.3]) shop.ball(spot(s * 14 + lean, 25, 0, 0, 0, s * (0.5 + lean)), 0.55, 1.35, 0.3, 0xff4a2e, { outline: 0.14 }, 10);
  }
  // Slice of fishcake for a crest.
  const cake = spot(0, 19.9, 0.25, 0, Math.PI / 2);
  shop.drum(cake, 2.1, 2.1, 0.7, CREAM, { outline: 0.18, lit: true }, 14);
  const swirl = Array.from({ length: 22 }, (_, i) => v(Math.sin(i * 0.52) * i * 0.066, 0.76, Math.cos(i * 0.52) * i * 0.066).applyMatrix4(cake));
  shop.tube(swirl, 0.2, 0xff5c93, { lit: true }, 5, 44);
  return shop.mesh();
}

// --- The sign and the curtain share one picture and one draw. ---------------------
const SHEET = [1536, 800],
  SIGN = 218;
// From the grid a wide screen cuts off the beam, so the cloth says the word.
const LETTERS = "NOODLE";
const WIDE = 2.7,
  ROD = 10.62;
/** Six strips, three on either side of a gap that shows the cook. Stepped, so
 * that together they hang like an arch. */
const strips = [-1, 1].flatMap((s) => {
  const row = [
    { x: s * 5.5, drop: 2.5 },
    { x: s * 8.35, drop: 3.7 },
    { x: s * 11.2, drop: 5.2 },
  ];
  return s < 0 ? row.reverse() : row;
});

function picture() {
  const el = document.createElement("canvas");
  [el.width, el.height] = SHEET;
  const c = el.getContext("2d")!;
  // The full name in neon, for phones and for the home straight.
  c.fillStyle = "#2c0f2b";
  c.fillRect(0, 0, 1536, SIGN);
  c.fillStyle = "#471638";
  for (let x = 0; x < 1536; x += 128) c.fillRect(x + 3, 6, 122, SIGN - 12);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.font = 'italic 900 232px "Barlow Condensed",sans-serif';
  const word = (wide: number, line: string) => {
    c.lineWidth = wide;
    c.strokeStyle = line;
    c.strokeText("NIGHT NOODLE", 868, 120, 1190);
  };
  c.shadowColor = "#ff2b45";
  c.shadowBlur = 40;
  word(24, "#ff2b45");
  c.shadowBlur = 0;
  word(11, "#8d1130");
  c.fillStyle = "#fff4c4";
  c.fillText("NIGHT NOODLE", 868, 120, 1190);
  // Crescent: the outer edge of one circle, the inner edge of another.
  c.beginPath();
  c.arc(142, 109, 80, 0.5, 5.1);
  c.arc(180, 92, 63, 4.9, 0.8, true);
  c.closePath();
  c.shadowColor = "#ffb52e";
  c.shadowBlur = 40;
  c.fillStyle = "#ffd354";
  c.fill();
  c.shadowBlur = 0;
  c.lineWidth = 7;
  c.strokeStyle = "#fff4c4";
  c.stroke();

  strips.forEach(({ drop }, i) => {
    const h = (drop / WIDE) * 256;
    c.save();
    c.translate(i * 256, SIGN);
    c.fillStyle = "#a3152c";
    c.fillRect(0, 0, 256, h);
    c.fillStyle = "#e22b3f";
    c.fillRect(9, 0, 238, h - 10);
    // Folds, and a cream band above and below.
    c.fillStyle = "#c21f35";
    for (const x of [58, 146, 214]) c.fillRect(x, 0, 13, h - 10);
    c.fillStyle = "#fff1d2";
    c.fillRect(9, 0, 238, 15);
    c.fillRect(9, h - 32, 238, 9);
    // Each letter sits low on its strip, clear of the brackets, so that the
    // word bends along with the arch.
    const y = h - 146;
    c.font = '900 236px "Barlow Condensed",sans-serif';
    c.fillStyle = "#7d0f24";
    c.fillText(LETTERS[i], 136, y + 9);
    c.fillStyle = "#fff6e0";
    c.fillText(LETTERS[i], 127, y);
    c.restore();
  });
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** How a strip swings: its own weight pulls it down, a kart blows it up. One
 * swing lasts 0.72 s, and after two of them it hangs still again. */
class Cloth {
  angle = 0;
  private speed = 0;
  step(wind: number, dt: number) {
    this.speed += (76 * (wind - this.angle) - 3 * this.speed) * dt;
    this.angle += this.speed * dt;
  }
}

function signAndCurtain() {
  const position: number[] = [],
    uv: number[] = [],
    hang: number[] = [],
    index: number[] = [];
  const point = (x: number, y: number, z: number, px: number, py: number, strip = -1, down = 0) => {
    const p = v(x, y, z).applyMatrix4(front);
    position.push(p.x, p.y, p.z);
    uv.push(px / SHEET[0], 1 - py / SHEET[1]);
    hang.push(strip, down);
    return position.length / 3 - 1;
  };
  const sign = [point(-8.7, 10.82, 1.46, 0, SIGN), point(8.7, 10.82, 1.46, 1536, SIGN), point(8.7, 13.2, 1.46, 1536, 0), point(-8.7, 13.2, 1.46, 0, 0)];
  index.push(sign[0], sign[1], sign[2], sign[0], sign[2], sign[3]);
  const rows = 7;
  strips.forEach(({ x, drop }, i) => {
    const h = (drop / WIDE) * 256;
    for (let r = 0; r <= rows; r++) {
      const y = (r / rows) * drop,
        py = SIGN + (h * r) / rows;
      const l = point(x - WIDE / 2, ROD - y, 0.4, i * 256 + 1, py, i, y);
      point(x + WIDE / 2, ROD - y, 0.4, i * 256 + 255, py, i, y);
      if (r) index.push(l - 2, l, l + 1, l - 2, l + 1, l - 1);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("hang", new T.Float32BufferAttribute(hang, 2));
  g.setIndex(index);
  const swing = { value: new Float32Array(strips.length) },
    flutter = { value: 0 };
  const mat = new T.MeshBasicMaterial({ map: picture(), side: T.DoubleSide, toneMapped: false });
  mat.onBeforeCompile = (prog) => {
    prog.uniforms.swing = swing;
    prog.uniforms.flutter = flutter;
    prog.vertexShader =
      `attribute vec2 hang;uniform float swing[${strips.length}];uniform float flutter;\n` +
      // The free end runs ahead of the top, so the cloth curls as it flies.
      prog.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        if (hang.x > -.5) {
          float turn = swing[int(hang.x + .5)] * (.78 + .09 * hang.y);
          float wave = sin(hang.y * 2.1 - flutter * 9. + hang.x) * (.03 + .16 * min(1., abs(turn)));
          transformed.y += hang.y * (1. - cos(turn));
          transformed.x += hang.y * sin(turn) + wave * min(1., hang.y);
        }`,
      );
  };
  mat.customProgramCacheKey = () => "noren";
  const mesh = new T.Mesh(g, mat);
  mesh.name = "Night Noodle curtain";
  // It reaches further when it flies than when the box was measured.
  g.computeBoundingSphere();
  g.boundingSphere!.radius += 5;
  const cloths = strips.map(() => new Cloth());
  const update = (s: StartClock, now: number, dt: number) => {
    flutter.value = now % 700;
    strips.forEach(({ x }, i) => {
      // A breath of night air, a shiver with every bell, and then the karts.
      let wind = 0.045 * Math.sin(now * 1.4 + i * 0.8) + (s.count > 0 && s.since < 0.25 ? 0.16 : 0);
      for (const k of s.karts) {
        // The rush is strongest just behind a kart, and in its own lane.
        const near = smoothstep(9 - Math.abs(k.x - 2.5 - LINE), 0, 7),
          beside = 1 - 0.55 * smoothstep(Math.abs(k.z - x), 3, 13);
        wind = Math.max(wind, 1.2 * near * beside * Math.min(1, k.speed / 20));
      }
      for (let left = dt; left > 0; left -= 1 / 120) cloths[i].step(wind, Math.min(left, 1 / 120));
      swing.value[i] = cloths[i].angle;
    });
  };
  return { mesh, update };
}

// --- Lanterns ------------------------------------------------------------------------
const WARM = [0xff7a35, 0xffb347, 0xff5638].map((c) => new T.Color(c)),
  GREEN = new T.Color(0x4dff7c),
  YELLOW = new T.Color(0xffd52e),
  BELL = new T.Color(0xffc24a),
  WHITE = new T.Color(0xffffff),
  // Unlit paper at night.
  ASLEEP = new T.Color(0x3a2440);

/** Paper lantern on a springy pole, or hanging on its own. The paper is white
 * and takes its light from the instance. */
function lanternShape(pole: boolean) {
  const position: number[] = [],
    color: number[] = [];
  const add = (source: T.BufferGeometry, hex: number, round = false) => {
    const g = source.toNonIndexed(),
      { position: p, normal: n } = g.attributes,
      paint = new T.Color(hex);
    for (let i = 0; i < p.count; i++) {
      const k = round ? 0.72 + 0.28 * smoothstep(n.getY(i), -0.6, 0.5) : 1;
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      color.push(paint.r * k, paint.g * k, paint.b * k);
    }
  };
  const y = pole ? 2.25 : 0,
    r = pole ? 0.62 : 0.98;
  const belly = (up: number, down: number, hex: number, wide = 1) => {
    const at = (k: number) => r * wide * Math.sqrt(1 - (k * 0.82) ** 2);
    add(new T.CylinderGeometry(at(up), at(down), (up - down) * r * 1.12, 9, 1, true).translate(0, y + ((up + down) / 2) * r * 1.12, 0), hex, true);
  };
  const ribs = [-0.92, -0.46, 0, 0.46, 0.92];
  for (let i = 0; i < 4; i++) belly(ribs[i + 1], ribs[i], 0xffffff);
  for (const k of ribs.slice(1, 4)) belly(k + 0.04, k - 0.04, 0x8f3320, 1.02);
  for (const s of [-1, 1]) add(new T.CylinderGeometry(r * 0.6, r * 0.6, 0.2 * r, 9).translate(0, y + s * r * 1.1, 0), INK);
  add(new T.CylinderGeometry(0.05, 0.05, 0.6 * r, 4).translate(0, y - r * 1.5, 0), 0xff4a36);
  if (pole) {
    add(new T.CylinderGeometry(0.09, 0.13, 1.55, 6).translate(0, 0.72, 0), 0x8c2f34);
    add(new T.CylinderGeometry(0.24, 0.3, 0.2, 6).translate(0, 0.05, 0), INK);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  return g;
}

function lanternMesh(name: string, pole: boolean, count: number) {
  const paint = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  // These wake by themselves, bell by bell.
  paint.userData.awake = true;
  const mesh = new T.InstancedMesh(lanternShape(pole), paint, Math.max(1, count));
  mesh.name = name;
  mesh.count = count;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < count; i++) mesh.setColorAt(i, ASLEEP);
  mesh.instanceColor?.setUsage(T.DynamicDrawUsage);
  return mesh;
}

interface Lamp {
  /** Metres round the lap, for the waves of light that run along the road. */
  d: number;
  at: T.Vector3;
  /** Points away from the road. */
  out: T.Vector3;
  warm: T.Color;
  laps?: number[];
  /** Tilt away from the road and along it, and how fast it changes. */
  lean: [number, number];
  speed: [number, number];
}

/** How warm, green or golden a lantern glows at this moment. Light runs round
 * the lap at 120 m/s. */
function glow(s: StartClock, lamp: Lamp, out: T.Color) {
  if (lamp.at.x < s.wake) return out.copy(ASLEEP);
  if (s.lap >= 3 && s.lapSince * 120 > lamp.d) return out.copy(YELLOW);
  const go = -s.count;
  out.copy(lamp.warm);
  if (go > 0 && go < 6 && go * 120 > lamp.d) out.lerp(GREEN, 1 - smoothstep(go, 4.4, 5.6));
  return out;
}

function railLanterns(runs: Run[]) {
  const lamps: Lamp[] = [];
  for (const run of runs) {
    if (run[0] !== "rail") continue;
    for (const [i, m] of inStep(run, 1.3)) {
      const at = v(0, 0, 0).setFromMatrixPosition(m);
      // Not in the mouth of a branch, and the gate has lanterns of its own.
      if (!roomy(m, 0.85) || (Math.abs(at.x - LINE) < 5 && Math.abs(at.z) < 17)) continue;
      const s = onRoad(i * beatStep);
      // In a narrow street they would hang between the player and the kart.
      if (snug(s.d) > 0.5) continue;
      lamps.push({
        d: s.d,
        at,
        out: s.right.clone().multiplyScalar(run[1]),
        warm: WARM[((i % 3) + 3) % 3],
        laps: run[4] ? run[4].split(",").map(Number) : undefined,
        lean: [0, 0],
        speed: [0, 0],
      });
    }
  }
  const mesh = lanternMesh("Rail lanterns", true, lamps.length);
  mesh.frustumCulled = false;
  const m = new T.Matrix4(),
    turn = new T.Matrix4(),
    axis = v(0, 0, 0),
    tint = new T.Color(),
    old = new T.Color();
  let lap = 0;
  const update = (s: StartClock, dt: number) => {
    const changed = lap !== s.lap;
    lap = s.lap;
    lamps.forEach((lamp, i) => {
      const { lean, speed } = lamp;
      let gust = 0;
      for (const k of s.karts) {
        const dx = k.x - lamp.at.x,
          dz = k.z - lamp.at.z;
        if (Math.abs(dx) < 9 && Math.abs(dz) < 14) gust = Math.max(gust, smoothstep(9.5 - Math.hypot(dx, dz * 0.62), 0, 6) * Math.min(1, k.speed / 26));
      }
      if (gust || changed || Math.abs(lean[0]) + Math.abs(lean[1]) + Math.abs(speed[0]) + Math.abs(speed[1]) > 0.004) {
        for (let left = dt; left > 0; left -= 1 / 120)
          for (const k of [0, 1]) {
            const h = Math.min(left, 1 / 120);
            speed[k] += (58 * (gust * (k ? 0.4 : 0.62) - lean[k]) - 2.7 * speed[k]) * h;
            lean[k] += speed[k] * h;
          }
        // Tip away from the road, and a little the way the kart went.
        axis.set(lamp.out.z * lean[0] + lamp.out.x * lean[1], 0, lamp.out.z * lean[1] - lamp.out.x * lean[0]);
        const angle = axis.length();
        m.makeTranslation(lamp.at);
        if (angle > 1e-4) m.multiply(turn.makeRotationAxis(axis.divideScalar(angle), angle));
        if (!present(lamp, clamp(s.lap, 1, 3))) m.scale(axis.setScalar(0));
        mesh.setMatrixAt(i, m);
        mesh.instanceMatrix.needsUpdate = true;
      }
      glow(s, lamp, tint);
      mesh.getColorAt(i, old);
      if (Math.abs(old.r - tint.r) + Math.abs(old.g - tint.g) + Math.abs(old.b - tint.b) > 0.004) {
        mesh.setColorAt(i, tint);
        mesh.instanceColor!.needsUpdate = true;
      }
    });
  };
  return { mesh, update };
}

/** Three big lanterns on either post, one for each bell, all green on GO. */
function bellLanterns() {
  const mesh = lanternMesh("Bell lanterns", false, 6);
  const tint = new T.Color(),
    m = new T.Matrix4(),
    size = v(1, 1, 1);
  const update = (s: StartClock, now: number) => {
    for (let i = 0; i < 6; i++) {
      const step = i % 3,
        side = i < 3 ? -1 : 1;
      // The one that was just rung jumps on its string.
      const ring = s.count > 0 && s.strikes === step + 1 ? Math.exp(-4 * s.since) : 0;
      m.copy(front)
        .multiply(spot(side * POST, 4.1 + step * 2.85, 3.05, 0, 0, 0.3 * ring * Math.sin(s.since * 19) + 0.03 * Math.sin(now * 1.7 + i)))
        .scale(size.setScalar(1 + 0.24 * ring));
      mesh.setMatrixAt(i, m);
      if (s.count > 0) tint.copy(s.strikes > step ? BELL : ASLEEP).lerp(WHITE, 0.6 * ring);
      else tint.copy(s.lap >= 3 ? YELLOW : -s.count < 5 ? GREEN : WARM[step]);
      mesh.setColorAt(i, tint);
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
  };
  update(startClock, 0);
  mesh.computeBoundingSphere();
  return { mesh, update };
}

/** Puts up the shop and returns what has to run on every picture. */
export function nightNoodleGate(scene: T.Scene, runs: Run[]) {
  const curtain = signAndCurtain(),
    rails = railLanterns(runs),
    bells = bellLanterns();
  scene.add(shopFront(), curtain.mesh, rails.mesh, bells.mesh);
  let last = -startClock.count;
  return () => {
    // One clock for the count and the race. It jumps back when a race restarts.
    const now = -startClock.count,
      dt = clamp(now - last, 0, 0.1);
    last = now;
    curtain.update(startClock, now, dt);
    rails.update(startClock, dt);
    bells.update(startClock, now);
  };
}
