import * as T from "three";
import { mulberry32 } from "../game/random";

const facade = new T.PlaneGeometry(),
  cube = new T.BoxGeometry(),
  unitY = new T.Vector3(0, 1, 0);

export function pose(x: number, y: number, z: number, yaw = 0) {
  return new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
}

/** Collapse the Blender primitives per prop. The zero normal denotes a self-lit surface. */
export class Batch {
  constructor(private readonly distant = false) {}
  private positions: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private readonly vector = new T.Vector3();
  private readonly normalMatrix = new T.Matrix3();

  append(g: T.BufferGeometry, transform: T.Matrix4, color: T.Color, lit = false) {
    const pos = g.getAttribute("position"),
      normals = g.getAttribute("normal"),
      offset = this.positions.length / 3;
    // A whole primitive shares its linear paint. Quantize it once, and keep
    // the zero-normal sentinel exact on unlit signs and lamps.
    const r = Math.round(Math.min(color.r, 1) * 65535),
      green = Math.round(Math.min(color.g, 1) * 65535),
      b = Math.round(Math.min(color.b, 1) * 65535);
    const { normalMatrix, vector: tmp } = this;
    if (!lit) normalMatrix.getNormalMatrix(transform);
    for (let i = 0; i < pos.count; i++) {
      tmp.fromBufferAttribute(pos, i).applyMatrix4(transform);
      this.positions.push(tmp.x, tmp.y, tmp.z);
      if (lit) this.normals.push(0, 0, 0);
      else {
        tmp.fromBufferAttribute(normals, i).applyNormalMatrix(normalMatrix);
        this.normals.push(Math.round(tmp.x * 127), Math.round(tmp.y * 127), Math.round(tmp.z * 127));
      }
      this.colors.push(r, green, b);
    }
    for (let i = 0; i < (g.index?.count ?? pos.count); i++)
      this.indices.push(offset + (g.index ? g.index.getX(i) : i));
  }
  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, lit = false) {
    // A distant apartment keeps its bays, panes, stairs and projecting signs.
    // Drop thin pipes, slats and railing pickets under half a metre wide.
    if (this.distant && Number(w < 0.52) + Number(h < 0.52) + Number(d < 0.52) >= 2) return;
    this.append(cube, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z), new T.Color(color), lit);
  }
  // A single outward-facing quad instead of a twelve-triangle box for a light pane.
  window(color: number, x: number, y: number, z: number, yaw: number, w: number, h: number, lit = true) {
    this.append(facade, pose(x, y, z, yaw).scale(new T.Vector3(w, h, 1)), new T.Color(color), lit);
  }
  cable(a: T.Vector3, b: T.Vector3, gauge: number, color = 0x121228, lit = false) {
    const q = new T.Quaternion().setFromUnitVectors(unitY, b.clone().sub(a).normalize());
    this.append(
      cube,
      new T.Matrix4().compose(
        a.clone().lerp(b, 0.5),
        q,
        new T.Vector3(gauge, a.distanceTo(b) + 0.035, gauge),
      ),
      new T.Color(color),
      lit,
    );
  }
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("normal", new T.BufferAttribute(new Int8Array(this.normals), 3, true));
    g.setAttribute("color", new T.BufferAttribute(new Uint16Array(this.colors), 3, true));
    g.setIndex(this.indices);
    return g;
  }
}

export function model(asset: T.Object3D) {
  const batch = new Batch();
  asset.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    batch.append(obj.geometry, obj.matrixWorld, obj.material.color, /^(Lit|Outline)/.test(obj.material.name));
  });
  return batch.finish();
}

/** Cel light for scenery in three flat tones, independent of exposure.
 *
 * With only two, both shaded walls of a building share one value and its corner
 * disappears. Shade also keeps a floor of cool sky light, because these paints
 * are dark already and a plain multiply sends whole blocks to black. A zero
 * normal still marks a lamp or a sign. */
export const SCENERY_LIGHT = /* glsl */ `
  vec3 sceneryLight(vec3 paint, vec3 n) {
    if (dot(n, vec3(-.45,.8,-.4)) >= .22) return paint;
    vec3 shade = paint * vec3(.31,.245,.48);
    shade.b += .08 * max(0., shade.r - shade.b);
    float across = step(abs(n.z), abs(n.x));
    return shade * (1.12 - .34 * across) + vec3(.0085,.0065,.0255) * (1. - .42 * across) * step(-.5, n.y);
  }
`;

/** Light in the street: everything beyond this world X is awake, the rest
 * sleeps. See `startClock.wake`, which has the same meaning. */
export const wake = { value: -1e5 };
/** A wave of light that runs along the street: its world X, or far away. */
export const flash = { value: -1e5 };
/** A warm light on the move, as x, z, reach in metres and strength. The soup that
 * chases the player throws it on the houses before anybody sees the soup. */
export const ember = { value: new T.Vector4(0, 0, 40, 0) };
/** How dark the sky and the far haze are while the street sleeps, 1 when awake. */
export const nightfall = (edge: number) => (edge < -1e4 ? 1 : 0.3 + 0.7 * T.MathUtils.smoothstep(-edge, -300, 100));

/** The karts' own lamps keep the grid lit: centre X and Z, and how far. */
const grid = { value: new T.Vector3(-104, 0, 19) };

const sleepers = new WeakSet<T.Material>();
/** Lets a finished scenery object take part in the waking street. Lamps, signs
 * and windows go nearly out, bare walls and the road keep a third of their light, so
 * the way stays visible. A material with `userData.awake` never sleeps. */
export function letSleep(root: T.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return;
    for (const m of [o.material].flat() as T.Material[]) {
      // Many meshes in many parts of the scene share one paint.
      if (sleepers.has(m) || m instanceof T.ShaderMaterial || m.userData.awake) continue;
      sleepers.add(m);
      const paint = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.onBeforeCompile = (prog, renderer) => {
        paint.call(m, prog, renderer);
        prog.uniforms.wake = wake;
        prog.uniforms.grid = grid;
        prog.uniforms.flash = flash;
        prog.uniforms.ember = ember;
        prog.vertexShader =
          "varying highp vec3 vStreet;\n" +
          prog.vertexShader.replace(
            "#include <fog_vertex>",
            `#include <fog_vertex>
    highp vec4 inStreet = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      inStreet = instanceMatrix * inStreet;
    #endif
    vStreet = (modelMatrix * inStreet).xyz;`,
          );
        prog.fragmentShader =
          "varying highp vec3 vStreet;\nuniform highp float wake;\nuniform highp vec3 grid;\nuniform highp float flash;\nuniform highp vec4 ember;\n" +
          prog.fragmentShader.replace(
            "#include <opaque_fragment>",
            `float glare = smoothstep(.16, .6, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)));
    highp float wave = (vStreet.x - flash) * .1;
    if (abs(wave) < 2.5) outgoingLight = min(vec3(1.), outgoingLight * (1. + (.35 + 1.3 * glare) * exp(-wave * wave)) + .25 * glare * exp(-wave * wave));
    if (ember.w > .01) {
      float warm = max(0., 1. - distance(vStreet.xz, ember.xy) / ember.z) * ember.w;
      outgoingLight = min(vec3(1.), outgoingLight * (1. + warm * vec3(1.5, .55, -.25)) + warm * warm * vec3(.2, .075, .0));
    }
    if (vStreet.x < wake) {
      float lamps = .8 * (1. - smoothstep(.2, 1., distance(vStreet.xz, grid.xy) / grid.z)) * (1. - smoothstep(.6, 3., vStreet.y));
      outgoingLight *= mix(mix(.3, .05, glare), 1., max(lamps, smoothstep(wake - 9., wake, vStreet.x)));
    }
    #include <opaque_fragment>`,
          );
      };
      m.customProgramCacheKey = () => "street|" + key;
    }
  });
}

export function ink() {
  const mat = new T.MeshBasicMaterial({ toneMapped: false, vertexColors: true });
  mat.onBeforeCompile = (prog) => {
    prog.vertexShader =
      SCENERY_LIGHT +
      prog.vertexShader.replace(
        "#include <color_vertex>",
        `
    #include <color_vertex>
    vec3 n = normal;
    #ifdef USE_INSTANCING
      n = mat3(instanceMatrix)*n;
    #endif
    if (dot(n,n) > .01) vColor = sceneryLight(vColor, normalize(n));
  `,
      );
  };
  return mat;
}

/** A 20 m wide, 14 m deep tenement with the storefront along local +Z. */
export function tenement(style: number, distant = false) {
  const block = new Batch(distant);
  const rand = mulberry32(style * 417 + 9),
    stories = 2 + ((style * 7) % 5),
    h = 14 + stories * 5;
  const paint = [0x504354, 0x3a435e, 0x414762, 0x5d495d, 0x463551, 0x34385c][style];
  const ink = 0x1d1933,
    trim = 0x655373;
  block.box(paint, 0, h / 2 - 16, 0, 19.7, h + 32, 14);
  block.box(ink, 0, h - 0.28, 0, 20, 0.55, 14.6);
  block.box(trim, 0, h + 0.12, 0, 20, 0.24, 14.6);
  block.box(ink, 0, 12, 7.2, 19.9, 4.3, 1.25);
  block.box(0x17152d, 0, 10.14, 8, 20, 0.53, 3.1);
  block.box(trim, 0, 10.48, 8, 20, 0.19, 3.1);
  block.box(0x141329, 0, -0.35, 10, 19.8, 0.68, 6.8);
  for (let k = 0; k < 6; k++) block.box(0x514966, 3.26 * (k - 2.5), -0.164, 10.1, 3.23, 0.328, 6.36);
  for (const x of [-9, 9]) {
    block.box(0x1a172e, x, 5, 7.36, 0.9, 10, 1.15);
    block.box(0x69536b, x, h * 0.5, 7.98, 0.32, h, 0.35);
    for (let j = 0; j < h; j += 4) block.box(ink, x, j + 1, 8, 0.48, 0.39, 0.53);
  }
  for (let i = 0; i < stories; i++) {
    const y = 16.6 + i * 5;
    block.box(ink, 0, y - 2, 7, 19.62, 0.38, style % 2 ? 2.39 : 1.2);
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 4.24;
      block.box(ink, x, y, 7, 3.9, 3.36, 0.32);
      const c = rand() > 0.75 ? (style % 2 ? 0xffc08a : 0x78bffe) : 0x202443;
      block.window(c, x, y, 7.227, 0, 3.46, 2.75);
      block.window(0x2c2340, x + 0.62, y, 7.285, 0, 0.13, 2.8, false);
      if (c !== 0x202443) block.box(0x53394f, x, y + 0.86, 7.27, 3.47, 0.12, 0.08);
    }
    if (style % 2) {
      block.box(ink, 0, y - 0.68, 8.06, 19.64, 0.12, 0.15);
      for (let j = -9; j <= 9; j += 1.5) block.box(ink, j, y - 1.19, 8.06, 0.094, 1.15, 0.09);
    }
  }
  // Side alleys carry exposed ductwork and staggered rear service stairs.
  for (const s of [-1, 1]) {
    for (const z of [-5.46, 5.57]) {
      block.box(ink, 9.96 * s, h * 0.5 - 12, z, 0.38, h + 24, 0.42);
      block.box(trim, 10.19 * s, h * 0.5 - 12, z, 0.085, h + 24, 0.23);
    }
    block.box(ink, s * 8.86, h * 0.5 - 12, -7.18, 0.58, h + 24, 0.44);
  }
  for (let j = -3; j < stories; j++) {
    const y = 16.43 + j * 5;
    for (const s of [-1, 1]) {
      block.box(ink, s * 9.9, y - 2, 0, 0.39, 0.33, 12.65);
      for (const z of [-3.04, 0, 3.04]) {
        block.box(ink, s * 9.87, y, z, 0.18, 3.07, 2.78);
        const lit = rand() > 0.77;
        block.window(
          lit ? (rand() > 0.4 ? 0xc99681 : 0x669aca) : 0x2e3358,
          s * 10.054,
          y,
          z,
          s * Math.PI * 0.5,
          2.33,
          2.58,
          lit,
        );
        block.window(ink, s * 10.123, y + 0.35, z, s * Math.PI * 0.5, 2.32, 0.15, false);
      }
    }
    block.box(ink, 0, y - 1.95, -7.62, 17.6, 0.34, 1.44);
    block.box(ink, 0, y - 0.46, -8.22, 17.6, 0.14, 0.1);
    for (let x = -8; x <= 8; x += 2) block.box(ink, x, y - 1.22, -8.22, 0.1, 1.46, 0.11);
    for (let x = -6; x <= 6; x += 4) {
      block.box(ink, x, y, -7.1, 3.6, 3.55, 0.26);
      block.window(rand() > 0.68 ? 0xd59d7e : 0x364164, x, y, -7.295, Math.PI, 3, 2.98);
      block.box(ink, x, y, -7.33, 0.15, 2.98, 0.04);
    }
  }
  // Compressor, fan louvers, drain and breaker panels beside the shopfront.
  for (const s of [-1, 1]) {
    block.box(0x696783, s * 7.51, 7, 7.58, 2.05, 2.4, 1.06);
    for (let j = 0; j < 8; j++) block.box(ink, s * 7.51, 6.25 + 0.22 * j, 8.17, 1.65, 0.113, 0.1);
    block.box(0x242344, s * 7.82, 3.5, 7.69, 0.18, 5, 0.19);
    block.box(0x605775, s * 7.32, 3.54, 7.91, 1.16, 1.88, 0.76);
    block.box(0x391634, s * 7.32, 4, 8.31, 0.75, 0.22, 0.08);
  }
  for (const y of [11, 20]) block.box(trim, -8.62, y, 9.23, 0.44, 0.38, 4.4);
  block.box(ink, -8.62, 15.5, 11.78, 0.78, 11.8, 3.26);
  block.box(0x332346, 2, h + 1, 1, 7, 2, 7);
  return { geometry: block.finish(), height: h };
}

export function highRise(style: number) {
  const b = new Batch(),
    rand = mulberry32(style + 88);
  const height = 56 + style * 11;
  b.box(0x262846, 0, height * 0.5 - 5, 0, 28, height + 10, 28);
  b.box(0x23213a, 0, height + 2, 0, 19, 4, 17);
  b.box(0x342747, 4, height + 5, 0, 0.18, 11, 0.18);
  b.box(0xff3a5e, 4, height + 10.55, 0, 0.47, 0.42, 0.48, true);
  for (let y = 7; y < height - 3; y += 4.38) {
    for (let j = -10; j <= 10; j += 4) {
      for (const s of [-1, 1]) {
        if (rand() < 0.38)
          b.window(rand() > 0.8 ? 0xefa278 : 0x535dad, j, y, s * 14.11, s > 0 ? 0 : Math.PI, 3.34, 1.7);
        if (rand() < 0.35) b.window(0x596cbc, s * 14.11, y, j, s * Math.PI * 0.5, 3.34, 1.7);
      }
    }
  }
  return b.finish();
}

/** Preserve the silhouette and major value shapes beyond the distance
 * where the narrow bottle labels and crate wires resolve in chase view. */
export function streetLod(name: string) {
  if (/^shop[0-5]$/.test(name)) return tenement(Number(name.slice(-1)), true).geometry;
  const b = new Batch();
  if (name === "MilkCrate") {
    b.box(0x172435, 0, 1.48, 0, 3.96, 2.75, 3.96);
    for (const h of [0.31, 2.72, 3.36]) b.box(0x2b7799, 0, h, 0, 4.37, 0.26, 4.37);
    for (let i = -2; i <= 2; i++)
      for (const s of [-1, 1]) {
        b.box(0x2b7799, 1.02 * i, 1.73, 2.05 * s, 0.21, 3.21, 0.24);
        b.box(0x2b7799, 2.05 * s, 1.73, 1.02 * i, 0.24, 3.21, 0.21);
      }
  } else if (name === "Vendor") {
    b.box(0x6a2446, 0, 5.05, 0, 6.42, 9.85, 4.22);
    b.box(0xb71e45, 0, 5.19, 2.07, 6.37, 9.58, 0.53);
    b.window(0x6accef, 0, 7.04, 2.54, 0, 5.46, 4.59);
    b.window(0x0e0e21, 0, 1.66, 2.45, 0, 4.99, 1.08);
    for (let i = 0; i < 3; i++) {
      const y = 4.73 + i * 1.53;
      b.window(0x141129, 0, y + 0.165, 2.9, 0, 5.58, 0.33);
      for (let j = 0; j < 8; j++)
        b.window(
          [0xd2385e, 0x6068b2, 0xff7b38, 0x293358][(i + j) % 4],
          (j - 3.5) * 0.674,
          y + 0.91,
          2.88,
          0,
          0.49,
          0.93,
        );
    }
  } else return null;
  return b.finish();
}
