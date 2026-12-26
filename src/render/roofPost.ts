import * as T from "three";
import { Batch, ink, pose } from "./alleyGeometry";
import { movingFleet } from "./alleyBatches";
import { curve, routeLength, water, width } from "./course";

const coal = 0x0b0a28,
  night = 0x30204e,
  plum = 0x88143a,
  red = 0xff253c,
  coral = 0xff5f28,
  orange = 0xff8613,
  amber = 0xffca1b,
  cream = 0xffef88,
  white = 0xfffee0,
  rose = 0xf93476,
  navy = 0x2c298c,
  blue = 0x0865c4,
  sky = 0x18a9f9,
  aqua = 0x4dfbeb;
const pose0 = new T.Matrix4(),
  sides = [-1, 1],
  tau = 2 * Math.PI;
type Frame = T.Matrix4;
const at = (m: Frame, x: number, y: number, z: number, r = 0) => m.clone().multiply(pose(x, y, z, r));
const roll = (m: Frame, a: number) => m.clone().multiply(new T.Matrix4().makeRotationZ(a));
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const box = new T.BoxGeometry(),
  disc = new T.CircleGeometry(1, 20),
  peg = new T.CylinderGeometry(1, 1, 1, 24).rotateX(Math.PI / 2),
  bubble = new T.SphereGeometry(1, 12, 8),
  plate = new T.PlaneGeometry();

// Painted sheets sit just proud of the cast shells. A zero normal in
// Batch distinguishes the luminous enamel from the shaded metal in ink().
class Cast extends Batch {
  put(
    m: Frame,
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    this.append(
      g,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(m),
      new T.Color(c),
      true,
    );
  }
  block(m: Frame, c: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.put(m, box, c, x, y, z, w, h, d);
  }
  strip(m: Frame, c: number, x: number, y: number, z: number, w: number, h: number) {
    this.put(m, plate, c, x, y, z, w, h, 1);
  }
  rim(m: Frame, c: number, x: number, y: number, z: number, r: number, d: number) {
    this.put(m, peg, c, x, y, z, r, r, d);
  }
  dot(m: Frame, c: number, x: number, y: number, z: number, r: number, h = r) {
    this.put(m, disc, c, x, y, z, r, h, 1);
  }
  shell(m: Frame, c: number, x: number, y: number, z: number, w: number, h = w, d = w) {
    this.put(m, bubble, c, x, y, z, w, h, d);
  }
  cut(m: Frame, c: number, z: number, xy: number[], s = 1) {
    const path = new T.Shape();
    path.moveTo(xy[0] * s, xy[1]);
    for (let i = 2; i < xy.length; i += 2) path.lineTo(xy[i] * s, xy[i + 1]);
    path.closePath();
    this.append(new T.ShapeGeometry(path), at(m, 0, 0, z), new T.Color(c), true);
  }
  brace(m: Frame, c: number, z: number, x: number, y: number, u: number, v: number, w: number) {
    const joint = roll(at(m, (x + u) / 2, (y + v) / 2, z), Math.atan2(v - y, u - x));
    this.block(joint, c, 0, 0, 0, Math.hypot(u - x, v - y) + 0.4 * w, w, w);
  }
}

function letter(b: Cast, m: Frame) {
  b.block(m, coal, 0, 0, 0, 2.74, 1.87, 0.34);
  b.strip(m, red, 0, 0, 0.18, 2.54, 1.69);
  b.strip(m, white, 0, 0, 0.19, 2.42, 1.57);
  for (const s of sides) {
    b.cut(m, coral, 0.207, [0.03, -0.034, 0.14, 0.008, 1.19, -0.72], s);
    b.cut(m, plum, 0.218, [0, -0.33, 1.22, 0.54, 1.22, 0.791, 0, 0.05], s);
  }
  b.cut(m, cream, 0.231, [-1.19, 0.79, 1.19, 0.79, 0, -0.12]);
  b.dot(m, red, 0, -0.17, 0.246, 0.25);
}

// A mail carrier pilots a brass bathyscaphe made from an anglerfish lure.
// The lamp and fins are unmistakable even in the glass refraction pass.
function lanternFish() {
  const b = new Cast(),
    m = pose0;
  const stern = at(m, -2.39, 0, -0.11);
  b.shell(stern, coal, 0, 0, 0, 2.11, 1.85, 1.42);
  b.shell(stern, red, 0, 0.09, 0.14, 2.02, 1.64, 1.41);
  b.shell(stern, orange, 0.27, 0.32, 0.34, 1.69, 1.36, 1.24);
  for (const s of sides) {
    const fin = roll(at(m, -1.33, s * 1.53, -0.14), s < 0 ? 0.12 : -0.21);
    b.cut(fin, coal, 0.08, [-1.24, 0, -2.14, s * 1.09, -2.25, s * 1.79, -0.63, s * 1.81, 0.94, s * 0.25]);
    b.cut(fin, red, 0.14, [-1.06, 0, -1.83, s * 1.13, -1.94, s * 1.56, -0.76, s * 1.57, 0.76, s * 0.11]);
    b.cut(fin, amber, 0.16, [-1.17, s * 0.66, -1.83, s * 1.36, -0.91, s * 1.4, 0.27, s * 0.11]);
  }
  // Scoop jaw, scalloped intake grille and a single silver barb.
  const bow = at(m, 0.39, 0.09, 0);
  b.shell(bow, coal, 0, 0, 0.08, 3.3, 2.6, 1.56);
  b.shell(bow, plum, 0.18, -0.04, 0.17, 3.02, 2.35, 1.54);
  b.shell(bow, amber, 0.17, 0.35, 0.28, 2.88, 2.07, 1.5);
  b.cut(bow, coal, 1.52, [1.16, -2.09, 2.84, -1.81, 3.56, -0.92, 3.32, -0.51, 2.24, -0.98]);
  b.cut(bow, red, 1.57, [1.56, -1.85, 2.74, -1.6, 3.34, -0.89, 3.23, -0.72, 2.32, -1.14]);
  b.cut(bow, white, 1.59, [2.63, -1.41, 3.17, -0.84, 2.61, -0.55]);
  b.brace(bow, coal, 0.29, 0.84, 1.8, 1.03, 3.29, 0.32);
  b.brace(bow, coal, 0.29, 1, 3.29, 2.97, 3.58, 0.32);
  b.brace(bow, coal, 0.29, 2.97, 3.58, 3.68, 2.41, 0.32);
  b.brace(bow, amber, 0.5, 1, 3.31, 2.97, 3.6, 0.091);
  b.shell(bow, coal, 3.69, 2.05, 0.32, 0.83, 0.91, 0.69);
  b.dot(bow, red, 3.69, 2.04, 1.03, 0.72);
  b.dot(bow, cream, 3.69, 1.99, 1.06, 0.59);
  b.dot(bow, white, 3.54, 2.13, 1.09, 0.32);
  b.rim(bow, coal, 0, 0.03, 1.37, 2.53, 0.81);
  b.dot(bow, coral, 0, 0.03, 1.82, 2.39);
  b.dot(bow, amber, 0, 0.11, 1.86, 2.29);
  b.dot(bow, coal, 0, 0.03, 1.89, 2.07);
  b.dot(bow, blue, 0, 0.047, 1.93, 1.94);
  b.dot(bow, aqua, -0.041, 0.23, 1.96, 1.78);
  for (let j = 0; j < 12; j++) {
    const p = roll(bow, (j * tau) / 12);
    b.dot(p, j % 3 === 0 ? coal : orange, 0, 2.22, 1.99, 0.11);
  }
  // Dark domino mask, two antennae, pilot cap with a postage stamp badge.
  const head = roll(at(bow, -0.1, -0.18, 2), 0.143);
  for (const s of sides) {
    b.brace(head, coal, 0, 0.36 * s, 0.61, 1.23 * s, 1.29, 0.15);
    b.dot(head, coal, 1.25 * s, 1.29, 0.11, 0.209);
  }
  b.dot(head, coal, 0, -0.14, 0.067, 1.51, 1.32);
  b.dot(head, night, 0.081, -0.07, 0.089, 1.38, 1.19);
  for (const s of sides) {
    b.dot(head, coal, 0.61 * s, -0.17, 0.107, 0.681, 0.78);
    b.dot(head, cream, 0.61 * s, -0.17, 0.129, 0.579, 0.684);
    b.dot(head, coal, 0.61 * s + 0.069, -0.21, 0.147, 0.37, 0.482);
    b.dot(head, white, 0.61 * s - 0.032, -0.043, 0.171, 0.177);
    b.cut(head, coal, 0.175, [0, 0.33, 1.07, 0.784, 1.38, 0.49, 0.09, 0.01], s);
    b.dot(head, rose, 1.07 * s, -0.742, 0.185, 0.164, 0.086);
  }
  b.cut(head, coal, 0.186, [-1.37, 0.73, -1.44, 1.07, -0.44, 1.63, 0.76, 1.46, 1.37, 0.98, 1.25, 0.63]);
  b.cut(head, red, 0.197, [-1.29, 0.76, -1.31, 1.01, -0.36, 1.5, 0.71, 1.32, 1.23, 0.96, 1.21, 0.71]);
  b.strip(head, amber, 0, 0.731, 0.22, 2.82, 0.162);
  b.dot(head, coal, 0.27, 1.02, 0.238, 0.414);
  letter(b, at(head, 0.27, 1.02, 0.266).scale(vec(0.259, 0.259, 0.22)));
  for (const s of sides) {
    b.dot(head, coal, s * 0.93, -1.23, 0.22, 0.395);
    b.dot(head, amber, s * 0.93, -1.23, 0.239, 0.291);
  }
  b.cut(bow, white, 2.41, [-1.77, 0.67, -1.26, 1.34, -0.98, 1.46, -1.68, 0.42]);
  b.cut(bow, white, 2.42, [1.01, -1.48, 1.66, -0.69, 1.61, -1.02]);
  letter(b, roll(at(stern, -0.34, -0.15, 1.53), -0.14).scale(vec(0.78, 0.78, 0.78)));
  return b.finish();
}

function fluke() {
  const b = new Cast();
  for (const s of sides) {
    const m = s > 0 ? pose0 : roll(pose0, -0.26);
    b.cut(m, coal, 0, [0.26, 0, -0.81, s * 1.63, -2.78, s * 2.11, -2.22, s * 0.81, -1.21, -0.16 * s]);
    b.cut(m, coral, 0.07, [0.11, 0.09 * s, -0.9, s * 1.44, -2.51, s * 1.87, -2.04, s * 0.93, -1.19, 0]);
    b.cut(m, amber, 0.1, [-0.24, 0.19 * s, -1.02, s * 1.24, -2.24, s * 1.68, -1.49, s * 0.86]);
  }
  b.rim(pose0, coal, 0, 0, 0, 0.806, 0.799);
  b.dot(pose0, amber, 0, 0, 0.42, 0.661);
  b.dot(pose0, red, 0, 0, 0.44, 0.452);
  b.dot(pose0, white, 0.1, 0.09, 0.46, 0.173);
  return b.finish();
}

function sortingWheel() {
  const b = new Cast(),
    m = pose0;
  b.rim(m, coal, 0, 0, -0.49, 4.9, 0.77);
  b.dot(m, plum, 0, 0, -0.087, 4.62);
  b.dot(m, coal, 0, 0, -0.067, 4.33);
  for (let i = 0; i < 6; i++) {
    const g = roll(m, (i * tau) / 6);
    b.block(g, red, 0, 2.68, 0.01, 0.68, 4.36, 0.12);
    b.strip(g, amber, 0, 2.18, 0.11, 0.16, 2.3);
    b.dot(g, i % 2 ? amber : coral, 0, 4.43, 0.161, 0.235);
    letter(b, at(g, 0, 3.13, 0.17).scale(vec(0.826, 0.826, 0.83)));
  }
  b.rim(m, night, 0, 0, 0.16, 1.85, 0.57);
  b.dot(m, amber, 0, 0, 0.47, 1.61);
  b.dot(m, coal, 0, 0, 0.49, 1.39);
  b.dot(m, red, 0, 0, 0.53, 1.26);
  for (const x of [-0.69, 0.69]) b.dot(m, coal, x, 0.31, 0.58, 0.22);
  // Japanese postal mark.
  b.strip(m, white, 0, 0.51, 0.61, 1.57, 0.246);
  b.strip(m, white, 0, 0.05, 0.61, 1.57, 0.21);
  b.strip(m, white, 0, -0.42, 0.61, 0.26, 0.73);
  return b.finish();
}

function capsule() {
  const b = new Cast(),
    m = pose0;
  b.block(m, coal, 0, 0, 0, 3.71, 2.66, 1.27);
  b.block(m, red, 0, 0, 0.08, 3.47, 2.51, 1.36);
  for (const s of sides) {
    b.block(m, coal, 0, s * 1.09, 0, 3.95, 0.28, 1.59);
    b.strip(m, amber, 0, s * 1.08, 0.836, 3.63, 0.133);
  }
  letter(b, at(m, 0, 0, 0.841).scale(vec(1.04, 0.94, 1)));
  return b.finish();
}

// An oversized mechanical lure on the tank lock advertises the post below.
// The crank, lamps and two winged mail bags bolt to the existing water gate.
function lockKeeper(b: Cast) {
  const base = along(water.start - 3, 0, water.surface + 10, 0);
  b.block(base, coal, 0, 0.31, -0.07, 26.37, 1.54, 2.1);
  b.strip(base, coral, 0, 0.43, 1.04, 26.01, 0.26);
  b.block(base, coal, 0.33, 4.21, -1.59, 3.12, 7.32, 2.17);
  for (const s of sides) {
    const x = s * 12.39;
    b.brace(base, coal, -1.53, x, 0.4, 1.62 * s, 9.13, 1.13);
    b.brace(base, plum, -0.68, x, 0.4, 1.62 * s, 9.13, 0.62);
    b.block(base, coal, x, 2.13, -1.17, 1.27, 4.42, 1.86);
    b.rim(base, coal, x, 4.61, -0.56, 2.19, 1.46);
    b.dot(base, red, x, 4.61, 0.3, 1.87);
    b.dot(base, amber, x, 4.61, 0.38, 1.55);
    b.dot(base, coal, x, 4.61, 0.43, 1.22);
    letter(b, roll(at(base, x, 4.61, 0.54), s * 0.14).scale(vec(0.71, 0.71, 0.73)));
    for (let i = 0; i < 3; i++) {
      const y = 6.1 - i * 1.1;
      const wing = at(base, x, y, -1);
      b.cut(wing, coal, 0.44, [0.22, -0.84, 4.79 - i * 0.74, -0.24, 5.78 - i * 0.71, 1.04, 0.76, 0.64], s);
      b.cut(
        wing,
        i === 0 ? cream : amber,
        0.59,
        [0.61, -0.53, 4.53 - i * 0.71, -0.019, 5.24 - i * 0.71, 0.8, 0.82, 0.38],
        s,
      );
    }
    for (let i = 0; i < 6; i++)
      b.strip(base, i % 2 ? white : amber, s * (1.29 + i * 1.82), -0.16, 1.11, 1.31, 0.24);
  }
  return at(base, 1.21, 9.04, 0.19).scale(vec(1.84, 1.84, 1.84));
}

// The mail lifts occupy the maintenance space between the outer glass and
// the buildings. Offset positive lanes toward the driver's right.
const length = routeLength();
function along(distance: number, side: number, y: number, offset: number, turn = 1.29) {
  const t = distance / length,
    f = curve.getTangentAt(t),
    p = curve.getPointAt(t);
  const lane = side * (width / 2 + offset);
  return pose(p.x - lane * f.z, y, p.z + lane * f.x, Math.atan2(-f.x, -f.z) - side * turn);
}

function liftGuide(b: Cast, m: Frame) {
  b.block(m, coal, 0, 0.44, -1.68, 5.04, 20, 1.14);
  b.block(m, navy, 0, 0, -1.076, 4.35, 17.3, 0.163);
  for (const s of sides) {
    b.block(m, coal, s * 2.28, 0.42, -0.51, 0.799, 19.77, 1.52);
    b.block(m, plum, s * 2.26, 0.36, 0.31, 0.51, 19.57, 0.19);
    b.strip(m, red, s * 2.23, 0, 0.46, 0.17, 16.43);
    for (const h of [-5.17, 5.96]) {
      b.block(m, coal, 0, h, 0, 5.94, 1.17, 1.89);
      b.block(m, amber, 0, h, 0.9, 5.84, 0.767, 0.21);
      for (let i = -3; i <= 3; i++) b.strip(roll(at(m, i * 0.79, h, 1.041), 0.31), coal, 0, 0, 0, 0.38, 0.77);
    }
  }
  for (let i = -3; i <= 3; i++) b.strip(m, i === 0 ? cream : blue, 0, i * 1.27, -0.88, 3.62, 0.197);
}

function stampHousing(b: Cast, m: Frame) {
  b.block(m, coal, 0, -4.44, -1.28, 6.12, 11.97, 2.12);
  b.block(m, plum, 0, -4.14, -0.26, 4.61, 11.81, 0.16);
  b.rim(m, coal, 0, 0, -1.19, 5.91, 0.61);
  b.dot(m, amber, 0, 0, -0.86, 5.57);
  b.dot(m, navy, 0, 0, -0.82, 5.32);
  for (let k = 0; k < 24; k++) {
    const c = roll(m, (k * tau) / 24);
    b.strip(c, k % 2 === 0 ? white : orange, 0, 5.38, -0.76, 0.31, 0.29);
  }
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const y = 2.81 - 1.41 * j,
        bandwidth = 8.47 - j * 0.62;
      b.cut(
        m,
        coal,
        -0.45,
        [3, y - 1.12, bandwidth - 0.66, y - 0.61, bandwidth + 0.26, y + 1.06, 3, y + 0.53],
        s,
      );
      b.cut(
        m,
        j % 2 ? coral : amber,
        -0.39,
        [4, y - 0.8, bandwidth - 0.83, y - 0.37, bandwidth - 0.17, y + 0.81, 4, y + 0.27],
        s,
      );
    }
  }
}

/** Rainwater post exchange. The tugs share a body and hinged fluke.
 * Keep the caustics, the distant city and the turn boards visible between
 * stations. */
export function roofPost(scene: T.Scene) {
  const mat = ink(),
    staticParts = new Cast();
  const fixed = (offset: number, side: number, height: number, gap: number, yaw?: number) =>
    along(water.start + offset, side, water.surface + height, gap, yaw);
  const sorterFrames = [
    fixed(89, 1, -3.57, 6.33, 1.427),
    fixed(45, -1, -3.89, 6.51, 1.318).scale(vec(0.67, 0.67, 0.67)),
  ];
  const towers = [
    fixed(33, 1, -4.76, 6.07),
    fixed(76, 1, -4.42, 6.62),
    fixed(101, 1, -4.63, 6.43),
    fixed(128, -1, -4.72, 6.23),
    fixed(147, 1, -3.24, 6.27),
  ];
  for (const m of sorterFrames) stampHousing(staticParts, m);
  for (const m of towers) liftGuide(staticParts, m);
  // Paired pipes power the wheel, with exposed bands at each coupling.
  for (const side of sides) {
    const start = side === 1 ? 29 : 33,
      end = side === 1 ? 152 : 131;
    for (const h of [-6.23, -0.88]) {
      let previous: T.Vector3 | undefined;
      for (let j = start; j <= end; j += 5) {
        const dock = fixed(j, side, h, 7.04, Math.PI / 2);
        const p = vec(0, 0, 0).applyMatrix4(dock);
        if (previous) {
          staticParts.cable(previous, p, 0.37, plum, true);
          const a = previous.clone().add(vec(0, 0.18, 0)),
            b = p.clone().add(vec(0, 0.18, 0));
          staticParts.cable(a, b, 0.119, h < -2 ? coral : amber, true);
        }
        staticParts.block(dock, coal, 0, 0, 0, 0.41, 0.77, 0.75);
        staticParts.strip(dock, orange, 0, 0, 0.42, 0.258, 0.429);
        previous = p;
      }
    }
  }
  const keeper = lockKeeper(staticParts);
  const exchanger = new T.Mesh(staticParts.finish(), mat);
  exchanger.name = "Rain post • manifold";
  scene.add(exchanger);
  const sorters = movingFleet(scene, mat, sortingWheel(), "Rain post • sorters", sorterFrames.length);
  const tubes = movingFleet(scene, mat, capsule(), "Rain post • capsules", towers.length);
  const docks = [
    fixed(64.79, 1, -3.52, 6.91, 1.088),
    fixed(116, -1, -3.23, 6.96, 1.254).scale(vec(0.75, 0.75, 0.75)),
    fixed(135.8, 1, -3.64, 6.72, 1.2),
    keeper,
  ];
  const body = movingFleet(scene, mat, lanternFish(), "Rain post • tug", docks.length);
  const flukes = movingFleet(scene, mat, fluke(), "Rain post • rudders", docks.length);
  const spindle = new T.Matrix4(),
    hinge = new T.Matrix4();
  let time = 0;
  return (dt: number) => {
    time += dt;
    for (let j = 0; j < sorterFrames.length; j++) {
      spindle.makeRotationZ((j === 0 ? -1 : 1) * time * 1.26);
      sorters.poses[j].multiplyMatrices(sorterFrames[j], spindle);
    }
    for (let j = 0; j < towers.length; j++) {
      const phase = time * 1.52 + j * 2.19;
      spindle.makeTranslation(0, 3.01 * Math.sin(phase), 0);
      tubes.poses[j].multiplyMatrices(towers[j], spindle);
    }
    for (let j = 0; j < docks.length; j++) {
      const phase = time * 1.81 + j * 2.1;
      const amplitude = j === 3 ? 0.48 : 1;
      spindle
        .makeRotationZ(Math.cos(phase) * 0.079)
        .setPosition(amplitude * 0.68 * Math.cos(phase * 0.71), amplitude * 0.49 * Math.sin(phase), 0);
      body.poses[j].multiplyMatrices(docks[j], spindle);
      hinge.makeRotationZ(0.27 * Math.sin(phase * 3.04)).setPosition(-4.13, 0, 0.18);
      flukes.poses[j].multiplyMatrices(body.poses[j], hinge);
    }
  };
}
