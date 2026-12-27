import * as T from "three";
import { items } from "../game/simulation/battle";
import { dieCuts } from "../ui/hud/battleHud";
import {
  brace,
  clack,
  eager,
  farScale,
  gather,
  gatherSeconds,
  hop,
  prize,
  prizeFlips,
  prizeSeconds,
  ramp,
  overshoot,
  passing,
  shaft,
  shatter,
  shatterSeconds,
  type Pieces,
} from "./boxMotion";
import { layers } from "./drawOrder";

/**
 * Mystery boxes. A box is eight corner pieces around a white core, a "?" that
 * always faces the camera, a pad on the road and a bang printed behind it. All
 * of that, for every box on the circuit and in every state, is one instanced
 * draw. The light shafts are a second one, because they blend.
 *
 * The parts live in one vertex buffer and `part.w` tells the shader which is
 * which. Each instance carries 32 floats, written once per picture for the few
 * boxes near the player.
 */
const stride = 32;
const half = 0.74;
const kinds = { skin: 0, bevel: 1, cut: 2, ink: 3, seam: 3.25, glyph: 4, pad: 5, star: 6, shard: 7 };
const reach = 155;

// Hot colors first. Cyan, orange and green alone are on every kerb and sign.
const hues = [0xff2a7c, 0xff8a14, 0xffd60f, 0x7df01c, 0x14d8ff, 0x9a52ff].map((c) => new T.Color(c));

class Mould {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly part: number[] = [];
  readonly spot: number[] = [];
  tri(points: number[][], normals: number[][], part: number[], spots: number[][]) {
    for (let i = 0; i < 3; i++) {
      this.position.push(...points[i]);
      this.normal.push(...normals[i]);
      this.part.push(...part);
      this.spot.push(...spots[i]);
    }
  }
  geometry(buffer: T.InstancedInterleavedBuffer) {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.normal, 3));
    g.setAttribute("part", new T.Float32BufferAttribute(this.part, 4));
    g.setAttribute("spot", new T.Float32BufferAttribute(this.spot, 2));
    for (let i = 0; i < stride / 4; i++)
      g.setAttribute("i" + i, new T.InterleavedBufferAttribute(buffer, 4, i * 4));
    return g;
  }
}

/** One corner of a cube of half size 1, with its outer edges cut, and its ink. */
function corner(mould: Mould, sx: number, sy: number, sz: number) {
  const sign = [sx, sy, sz],
    c = 1 - 0.2,
    flip = sx * sy * sz < 0;
  const centre = [sx / 2, sy / 2, sz / 2];
  function face(kind: number, points: number[][], n: number[], across?: [number, number]) {
    const world = points.map((p) => p.map((v, i) => v * sign[i]));
    const normal = n.map((v, i) => v * sign[i]);
    for (let i = 1; i < points.length - 1; i++) {
      const order = flip ? [0, i + 1, i] : [0, i, i + 1];
      const at = order.map((k) => world[k]);
      mould.tri(
        at,
        order.map(() => normal),
        [...sign, kind],
        at.map((p) => (across ? [p[across[0]], p[across[1]]] : [0, 0])),
      );
      // The shell is the same surface, pushed away from the piece's middle and
      // seen from inside.
      const back = [order[0], order[2], order[1]].map((k) => world[k]);
      mould.tri(
        back,
        back.map((p) => {
          const d = p.map((v, j) => Math.sign(v - centre[j]));
          const l = Math.hypot(...d);
          return d.map((v) => v / l);
        }),
        [...sign, kind === kinds.cut ? kinds.seam : kinds.ink],
        [[0, 0], [0, 0], [0, 0]],
      );
    }
  }
  const r2 = Math.SQRT1_2,
    r3 = 1 / Math.sqrt(3);
  // Outward faces, counterclockwise for the +++ corner.
  face(kinds.skin, [[1, 0, 0], [1, c, 0], [1, c, c], [1, 0, c]], [1, 0, 0], [2, 1]);
  face(kinds.skin, [[0, 1, 0], [0, 1, c], [c, 1, c], [c, 1, 0]], [0, 1, 0], [0, 2]);
  face(kinds.skin, [[0, 0, 1], [c, 0, 1], [c, c, 1], [0, c, 1]], [0, 0, 1], [0, 1]);
  face(kinds.bevel, [[1, c, 0], [c, 1, 0], [c, 1, c], [1, c, c]], [r2, r2, 0]);
  face(kinds.bevel, [[0, c, 1], [c, c, 1], [c, 1, c], [0, 1, c]], [0, r2, r2]);
  face(kinds.bevel, [[1, 0, c], [1, c, c], [c, c, 1], [c, 0, 1]], [r2, 0, r2]);
  face(kinds.bevel, [[1, c, c], [c, 1, c], [c, c, 1]], [r3, r3, r3]);
  // The cuts, seen only when the box breathes or breaks.
  face(kinds.cut, [[0, 0, 0], [0, 0, 1], [0, c, 1], [0, 1, c], [0, 1, 0]], [-1, 0, 0]);
  face(kinds.cut, [[0, 0, 0], [1, 0, 0], [1, 0, c], [c, 0, 1], [0, 0, 1]], [0, -1, 0]);
  face(kinds.cut, [[0, 0, 0], [0, 1, 0], [c, 1, 0], [1, c, 0], [1, 0, 0]], [0, 0, -1]);
}

function boxMould() {
  const mould = new Mould();
  const up = [0, 1, 0];
  const quad = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const flat = (kind: number, seed: number[] = [0, 0, 0]) => {
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) {
      const at = [quad[a], quad[b], quad[c]];
      mould.tri(at.map(([x, y]) => [x, y, 0]), [up, up, up], [...seed, kind], at);
    }
  };
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) corner(mould, x, y, z);
  flat(kinds.glyph);
  flat(kinds.pad);
  // A comic bang: three shapes of card on top of each other.
  const spikes = 13;
  for (const [layer, scale] of [[0, 1], [1, 0.86], [2, 0.56]]) {
    const rim = Array.from({ length: spikes * 2 }, (_, i) => {
      const a = (i * Math.PI) / spikes;
      const r = scale * (i % 2 ? 0.56 : 0.86 + 0.14 * Math.sin(i * 7.3));
      return [Math.cos(a) * r, Math.sin(a) * r, layer];
    });
    for (let i = 0; i < rim.length; i++)
      mould.tri(
        [[0, 0, layer], rim[i], rim[(i + 1) % rim.length]],
        [up, up, up],
        [0, 0, 0, kinds.star],
        [[layer, 0], [layer, 0], [layer, 0]],
      );
  }
  // Splinters of the shell, both sides.
  for (let i = 0; i < 12; i++) {
    const a = i * 2.399,
      y = 1 - (2 * i + 1) / 12,
      r = Math.sqrt(1 - y * y);
    const dir = [Math.cos(a) * r, y * 0.8 + 0.25, Math.sin(a) * r];
    const at = [[-0.62, -0.42, 0], [0.7, -0.2, 0], [-0.1, 0.72, 0]].map(([px, py]) => [px, py, 0]);
    const edge = [[1, 0], [0, 1], [0, 0]];
    mould.tri(at, [up, up, up], [...dir, kinds.shard], edge);
    mould.tri([at[0], at[2], at[1]], [up, up, up], [...dir, kinds.shard], [edge[0], edge[2], edge[1]]);
  }
  return mould;
}

const cells = 256;
/** "?" and the six die cuts, on one sheet of 4 by 2. */
function sheet() {
  const ink = document.createElement("canvas");
  ink.width = cells * 4;
  ink.height = cells * 2;
  const c = ink.getContext("2d")!;
  c.lineJoin = "round";
  c.save();
  // Drawn rather than typed: it must not depend on when a font arrives.
  c.transform(1, 0, -0.14, 1, 22, 0);
  const hook = new Path2D("M75 91C70 29 186 22 184 84C183 124 131 122 128 164");
  const dot = new Path2D("M128 208L128.1 208");
  const pen = (color: string, width: number, x: number, y: number) => {
    c.save();
    c.translate(x, y);
    c.strokeStyle = color;
    c.lineCap = "butt";
    c.lineWidth = width;
    c.stroke(hook);
    c.lineCap = "round";
    c.lineWidth = width * 1.12;
    c.stroke(dot);
    c.restore();
  };
  for (let i = 10; i >= 0; i -= 2) pen("#120a26", 78, i, i);
  pen("#ffffff", 45, 0, 0);
  c.restore();
  dieCuts.forEach((shape, i) => {
    const color = items[i].color;
    c.save();
    c.translate(((i + 1) % 4) * cells, Math.floor((i + 1) / 4) * cells);
    // A token: ink, a white lip and the item's own color.
    for (const [r, fill] of [[123, "#120a26"], [102, "#ffffff"], [92, color]] as const) {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(128 - r, 128 - r, r * 2, r * 2, r * 0.36);
      c.fill();
    }
    c.translate(128 - 24 * 3.35, 128 - 24 * 3.35);
    c.scale(3.35, 3.35);
    stamp(c, shape, "#120a26", color);
    c.restore();
  });
  const map = new T.CanvasTexture(ink);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** Just enough SVG for the die cuts: filled or stroked paths and ellipses. */
function stamp(c: CanvasRenderingContext2D, markup: string, main: string, ground: string) {
  const paint = (value: string | undefined, otherwise: string) =>
    !value ? otherwise : value === "currentColor" ? main : value === "#17112a" ? ground : value;
  for (const [, tag, rest] of markup.matchAll(/<(path|circle|ellipse)\s([^>]*?)\/>/g)) {
    const a: Record<string, string> = {};
    for (const [, key, value] of rest.matchAll(/([\w-]+)="([^"]*)"/g)) a[key] = value;
    const line = new Path2D(tag === "path" ? a.d : undefined);
    if (tag !== "path") line.ellipse(+a.cx, +a.cy, +(a.r ?? a.rx), +(a.r ?? a.ry), 0, 0, Math.PI * 2);
    const fill = paint(a.fill, main),
      stroke = paint(a.stroke, "none");
    if (fill !== "none") {
      c.fillStyle = fill;
      c.fill(line);
    }
    if (stroke !== "none") {
      c.strokeStyle = stroke;
      c.lineWidth = +(a["stroke-width"] ?? 1);
      c.stroke(line);
    }
  }
}

const shared = /* glsl */ `
  attribute vec4 i0, i2, i3, i4, i5, i7;
  varying vec3 vHue;
  varying float vFog;
  varying vec2 vSpot;
`;
const vertexShader = /* glsl */ `
  ${shared}
  attribute vec4 part, i1, i6;
  attribute vec2 spot;
  varying vec3 vNormal;
  varying vec3 vState;
  flat varying float vKind;
  mat3 turn(vec3 a, float r) {
    float s = sin(r), c = cos(r), k = 1. - c;
    return mat3(
      a.x*a.x*k + c, a.x*a.y*k + a.z*s, a.x*a.z*k - a.y*s,
      a.x*a.y*k - a.z*s, a.y*a.y*k + c, a.y*a.z*k + a.x*s,
      a.x*a.z*k + a.y*s, a.y*a.z*k - a.x*s, a.z*a.z*k + c);
  }
  // Pieces fly up, down and sideways, never into the lens.
  vec3 aside(vec3 way) {
    vec3 v = mat3(viewMatrix) * way;
    v.z = min(v.z, -.25 * v.z);
    return v;
  }
  void main() {
    // i0 place, size      i1 yaw, tilt, squash, gap    i2 travel, drop, tumble, piece
    // i3 hue, flash       i4 pad, charge               i5 slope, heading, star
    // i6 glyph, its size  i7 face, roll, cell, shaft
    float kind = part.w;
    vKind = kind; vSpot = spot; vHue = i3.rgb; vNormal = vec3(0., 1., 0.);
    vState = vec3(i3.w, i4.w, 0.);
    vec4 eye;
    float pull = 0.;
    if (kind < 3.5) {
      vec3 mid = part.xyz * .5;
      vec3 p = position - mid;
      vec3 n = normal;
      float size = max(i0.w, .001);
      eye = viewMatrix * vec4(i0.xyz, 1.);
      // Ink keeps about two pixels at a distance, where it matters most.
      if (kind > 2.5) {
        // While the box is shut the pieces share one outline.
        float open = smoothstep(.045, .09, i1.w + i2.x);
        vec3 grow = normal * 1.732 * max(.08, .0031 * -eye.z) / size / max(.4, i2.w);
        p += mix(max(grow * part.xyz, 0.) * part.xyz, grow, open);
        if (kind > 3.1) p *= step(.001, open);
      }
      if (i2.z != 0.) {
        mat3 roll = turn(normalize(part.yzx + vec3(.35, .1, -.2)), i2.z * (1. + .35 * part.x * part.z));
        p = roll * p; n = roll * n;
      }
      p = mid * (1. + i1.w) + p * i2.w;
      p *= vec3(1. / sqrt(i1.z), i1.z, 1. / sqrt(i1.z)) * size * step(.002, i0.w);
      mat3 pose = turn(vec3(0., 1., 0.), i1.x) * turn(vec3(.7071, 0., .7071), i1.y);
      vec3 way = pose * normalize(part.xyz);
      vNormal = mat3(viewMatrix) * (pose * n);
      vec3 world = i0.xyz + pose * p;
      world.y -= i2.y * (1. + .22 * part.x);
      eye = viewMatrix * vec4(world, 1.);
      eye.xyz += aside(way) * i2.x;
      vState.z = 1. - smoothstep(16., 34., -eye.z);
    } else if (kind < 4.5) {
      eye = viewMatrix * vec4(i6.xyz, 1.);
      vec2 q = position.xy * vec2(i7.x, 1.);
      float s = sin(i7.y), c = cos(i7.y);
      eye.xy += mat2(c, s, -s, c) * q * i6.w;
      vec2 cell = vec2(mod(i7.z, 4.), 1. - floor(i7.z / 4.));
      vSpot = (cell + clamp(spot * .5 + .5, .004, .996)) / vec2(4., 2.);
      // Drawn where it is, but tested as if it lay on the front of the box.
      pull = 2.1 * i0.w;
    } else if (kind < 5.5) {
      float show = step(0., i4.w) * 1.04;
      float s = sin(i5.z), c = cos(i5.z);
      vec2 q = mat2(c, -s, s, c) * (position.xy * vec2(1., -1.)) * show;
      eye = viewMatrix * vec4(i4.xyz + vec3(q.x, dot(q, i5.xy), q.y), 1.);
      vState.z = 1. - smoothstep(22., 50., -eye.z);
    } else if (kind < 6.5) {
      eye = viewMatrix * vec4(i0.xyz, 1.);
      float s = sin(i7.y * 2. + .3), c = cos(i7.y * 2. + .3);
      eye.xy += mat2(c, s, -s, c) * position.xy * i5.w;
      pull = -.9 + .05 * position.z;
    } else {
      float fly = i2.x * 1.5;
      mat3 roll = turn(normalize(part.yzx + .2), i2.z * 1.7 + part.x * 9.);
      vec3 world = i0.xyz + roll * position * .52 * i2.w * step(.001, fly);
      world.y -= i2.y * .7;
      eye = viewMatrix * vec4(world, 1.);
      eye.xyz += aside(part.xyz) * fly;
    }
    vFog = -eye.z;
    gl_Position = projectionMatrix * eye;
    if (pull != 0.) {
      vec4 near = projectionMatrix * (eye + vec4(0., 0., pull, 0.));
      gl_Position.z = near.z / near.w * gl_Position.w;
    }
  }
`;
const fogUniforms = /* glsl */ `
  uniform vec3 fogColor;
  uniform float fogNear, fogFar;
`;
const fragmentShader = /* glsl */ `
  uniform sampler2D sheet;
  ${fogUniforms}
  varying vec3 vHue, vNormal, vState;
  varying float vFog;
  varying highp vec2 vSpot;
  flat varying float vKind;
  const vec3 ink = vec3(.0065, .0036, .0194);
  // Shade like a colorist: yellow falls to orange, cyan to blue, never to gray.
  vec3 deep(vec3 c) { return pow(c, vec3(1.9)) * .60 + vec3(.012, 0., .035); }
  void main() {
    vec3 c = vHue;
    float near = vState.z;
    if (vKind < 1.5) {
      // Upper left light, tied to the view: three clean tones from any side.
      float light = dot(normalize(vNormal), vec3(-.36, .80, .48));
      vec3 tone = light > .70 ? mix(c, vec3(1.), .07) : light > .10 ? c : deep(c);
      vec2 q = abs(vSpot);
      float edge = max(q.x, q.y);
      if (vKind > .5) tone = mix(tone, vec3(1.), light > .10 ? .20 : .02);
      else {
        // A printed panel: dots that grow toward one corner, and a shine.
        vec2 g = mat2(.7071, .7071, -.7071, .7071) * vSpot * 5.6;
        float dots = length(fract(g) - .5) - .70 * smoothstep(-.1, 1.25, (vSpot.x - vSpot.y) * .55);
        float d = vSpot.x + vSpot.y * .62;
        float shine = step(-.98, d) * step(d, -.74);
        vec3 panel = mix(tone, deep(c), step(dots, 0.) * .7);
        panel = mix(panel, vec3(1.), shine * .6);
        panel = mix(panel, mix(tone, vec3(1.), .05), step(.70, edge));
        tone = mix(tone, panel, near);
      }
      c = mix(tone, vec3(1.), vState.x);
    } else if (vKind < 2.5) {
      c = mix(mix(deep(c), c, .4), vec3(1.), vState.x);
    } else if (vKind < 3.5) {
      c = ink;
    } else if (vKind < 4.5) {
      vec4 t = texture2D(sheet, vSpot);
      if (t.a < .5) discard;
      c = t.rgb;
    } else if (vKind < 5.5) {
      vec2 q = abs(vSpot);
      float edge = max(q.x, q.y), least = min(q.x, q.y);
      float full = step(1.5, vState.y);
      // Brackets at the corners while a box is home, a filling clock while not.
      float line = step(.80, edge) * step(edge, .95);
      float turn = fract(atan(vSpot.x, -vSpot.y) / 6.2831853 + 1.);
      float filled = step(turn, vState.y);
      vec3 home = mix(ink, c, line * step(.42, least));
      vec3 gone = mix(ink, mix(deep(c) * .42, c, filled), line);
      gone = mix(gone, mix(ink, c * .62, filled), step(edge, .66));
      c = mix(gone, home, full);
    } else if (vKind < 6.5) {
      c = vSpot.x < .5 ? ink : vSpot.x < 1.5 ? c : vec3(1.);
    } else {
      float rim = min(min(vSpot.x, vSpot.y), 1. - vSpot.x - vSpot.y);
      c = rim < .085 ? ink : mix(c, vec3(1.), max(vState.x, .15));
    }
    // Less than half of the haze: they belong to the race, not to the scenery.
    float haze = smoothstep(fogNear, fogFar, vFog) * .4;
    gl_FragColor = vec4(mix(c, fogColor, haze), 1.);
    #include <colorspace_fragment>
  }
`;
const shaftVertex = /* glsl */ `
  ${shared}
  void main() {
    vHue = i3.rgb;
    vSpot = vec2(uv.x * 2. - 1., uv.y);
    // Upright, and turned toward the camera about its own axis.
    vec3 base = i0.xyz;
    vec3 side = normalize(vec3(cameraPosition.z - base.z, 0., base.x - cameraPosition.x));
    vec3 world = base + side * vSpot.x * .62 * i0.w * step(.004, i7.w);
    world.y += uv.y * 7.5 * min(1., i7.w * 1.6);
    vec4 eye = viewMatrix * vec4(world, 1.);
    vFog = i7.w;
    gl_Position = projectionMatrix * eye;
  }
`;
const shaftFragment = /* glsl */ `
  uniform float clock;
  varying vec3 vHue;
  varying float vFog;
  varying vec2 vSpot;
  void main() {
    float across = abs(vSpot.x);
    // A hard white core in a colored band, cut into rising steps.
    float core = step(across, .26);
    float body = step(across, .8);
    float climb = step(.34, fract(vSpot.y * 5. - across * .25 - clock * 1.6));
    float a = body * (1. - vSpot.y) * (.45 + .4 * climb + .15 * core) * vFog;
    gl_FragColor = vec4(mix(vHue, vec3(1.), core * .35), a);
    #include <colorspace_fragment>
  }
`;

export interface BoxSpot {
  /** Middle of the pickup sphere. */
  position: T.Vector3;
  distance: number;
  lane: number;
}
type Pose = (distance: number, lane: number) => { position: T.Vector3; heading: number };

export function createMysteryBoxes(
  scene: T.Scene,
  spots: BoxSpot[],
  pose: Pose,
  respawn: number,
  reduced: boolean,
) {
  const capacity = spots.length + 1;
  const data = new Float32Array(capacity * stride);
  const buffer = new T.InstancedInterleavedBuffer(data, stride);
  buffer.setUsage(T.DynamicDrawUsage);
  const fog = {
    fogColor: { value: new T.Color() },
    fogNear: { value: 1e5 },
    fogFar: { value: 2e5 },
  };
  const clock = { value: 0 };
  const blocks = new T.Mesh(
    boxMould().geometry(buffer),
    new T.ShaderMaterial({
      uniforms: { sheet: { value: sheet() }, ...fog },
      vertexShader,
      fragmentShader,
      toneMapped: false,
    }),
  );
  blocks.name = "MysteryBoxes";
  // Ahead of the road, so that what they cover is never shaded.
  blocks.renderOrder = layers.racers;
  const plane = new T.PlaneGeometry(1, 1);
  const pane = new T.InstancedBufferGeometry()
    .setIndex(plane.index)
    .setAttribute("position", plane.attributes.position)
    .setAttribute("uv", plane.attributes.uv) as T.InstancedBufferGeometry;
  for (const i of [0, 2, 3, 4, 5, 7])
    pane.setAttribute("i" + i, new T.InterleavedBufferAttribute(buffer, 4, i * 4));
  const shafts = new T.Mesh(
    pane,
    new T.ShaderMaterial({
      uniforms: { clock },
      vertexShader: shaftVertex,
      fragmentShader: shaftFragment,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
  shafts.name = "MysteryBoxShafts";
  for (const mesh of [blocks, shafts]) {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    // Drawn once behind the loading screen, so there must be something to draw.
    mesh.geometry.instanceCount = 1;
    scene.add(mesh);
  }

  const boxes = spots.map(({ position, distance, lane }, i) => {
    const here = pose(distance, lane);
    const ground = here.position.clone(),
      heading = here.heading;
    // The road tilts along and across. Two neighbours give both slopes.
    const forward = pose(distance + 0.8, lane).position.clone().sub(pose(distance - 0.8, lane).position);
    const back = pose(distance, lane + 0.8).position.clone().sub(pose(distance, lane - 0.8).position);
    const n = forward.clone().cross(back).normalize();
    if (n.y < 0) n.negate();
    forward.setY(0).normalize();
    return {
      home: position,
      ground: ground.addScaledVector(n, 0.16),
      slopeX: -n.x / n.y,
      slopeZ: -n.z / n.y,
      heading,
      ahead: new T.Vector2(forward.x, forward.z),
      slot: i % 7,
      takenAt: -Infinity,
      carrier: null as T.Object3D | null,
      from: new T.Vector3(),
      mine: false,
    };
  });
  type Box = (typeof boxes)[number];
  const jump = { lift: 0, squash: 1, turn: 0 };
  const pieces: Pieces = { size: 1, travel: 0, drop: 0, tumble: 0, piece: 1, flash: 0, star: 0 };
  const token = { size: 0, face: 1, flips: 0, done: false, out: 0 };
  const hue = new T.Color(),
    at = new T.Vector3(),
    side = new T.Vector3(),
    look = new T.Vector3();
  let won: Box | null = null,
    prizeKind = 0;
  let count = 0;

  function paint(turns: number) {
    const x = (turns - Math.floor(turns)) * hues.length;
    const i = Math.floor(x);
    // Hold each color, then change quickly: flat inks, not a gradient.
    hue.copy(hues[i % hues.length]).lerp(hues[(i + 1) % hues.length], ramp(0.6, 1, x - i));
  }

  function put(b: Box, time: number, now: number, kart: T.Vector3, distance: number) {
    const p = data,
      o = count * stride;
    const dx = b.home.x - kart.x,
      dz = b.home.z - kart.z;
    const ahead = dx * b.ahead.x + dz * b.ahead.y,
      aside = dx * b.ahead.y - dz * b.ahead.x;
    const age = now - b.takenAt,
      left = respawn - age;
    const wants = reduced ? 0 : eager(ahead, aside),
      duck = reduced ? 0 : brace(ahead, aside);
    // A wreck keeps the color it was hit in.
    const wreck = age >= 0 && age < shatterSeconds;
    paint(b.slot / 7 - (reduced ? 0 : (wreck ? time - age : time) * 0.16));
    let yaw = 0.55 + b.slot * 0.42,
      tilt = 0.2,
      squash = 1,
      lift = 0,
      gap = 0.04,
      glyph = 1,
      roll = 0,
      // Past 1 a box is home.
      charge = 2,
      present = true;
    pieces.size = pieces.piece = 1;
    pieces.travel = pieces.drop = pieces.tumble = pieces.flash = pieces.star = 0;
    at.copy(b.home);
    if (!reduced) {
      hop(time, b.slot, jump);
      yaw += time * 0.55 + (jump.turn * Math.PI) / 2 + wants * wants * 2.6;
      tilt += 0.07 * Math.sin(time * 1.3 + b.slot);
      squash = jump.squash;
      lift = jump.lift;
      roll = 0.1 * Math.sin(time * 2.3 + b.slot * 0.9) + wants * 0.12 * Math.sin(time * 15 + b.slot);
      gap = 0.02 + 0.02 * Math.sin(time * 3.1 + b.slot) + wants * 0.2;
      glyph = 1 + 0.08 * Math.sin(time * 4.6 - b.slot * 0.8) + wants * 0.16;
    }
    const far = farScale(distance) * (wreck ? 1 : passing(distance));
    if (age >= 0 && age < respawn) {
      charge = age / respawn;
      lift = 0;
      squash = 1;
      if (wreck) {
        shatter(age, reduced, pieces);
        // At 35 m/s the spot is behind the camera after 0.2 s. The wreck flies
        // along with whoever hit it and falls behind them.
        if (b.carrier && !reduced) {
          look.copy(b.carrier.position).sub(b.from);
          if (look.lengthSq() < 60 ** 2) at.addScaledVector(look, b.mine ? 0.88 : 0.6);
          at.y += 0.5 * ramp(0, 0.2, age);
        }
        if (!b.mine) pieces.star *= 0.72;
        glyph = b.mine || reduced ? 0 : 1 - ramp(0.02, 0.12, age);
        gap = 0.1;
      } else if (left < gatherSeconds) {
        gather(left, reduced, pieces);
        yaw -= left * 5;
        glyph = 0;
        gap = 0.3 * ramp(0, 0.4, left);
      } else present = false;
    } else if (age >= respawn && age < respawn + 0.7) {
      clack(age - respawn, reduced, pieces);
      const calm = ramp(0.1, 0.7, age - respawn);
      squash = 1 + (squash - 1) * calm;
      lift *= calm;
      glyph *= reduced ? 1 : overshoot((age - respawn) / 0.24, 2.6);
    }
    squash *= 1 - 0.24 * duck;
    gap *= 1 - duck;
    const size = present ? half * far * pieces.size : 0;
    at.y += lift + Math.max(0, far - 1) * half - 0.16 * duck;

    p[o] = at.x;
    p[o + 1] = at.y;
    p[o + 2] = at.z;
    p[o + 3] = size;
    p[o + 4] = yaw;
    p[o + 5] = tilt;
    p[o + 6] = squash;
    p[o + 7] = gap;
    p[o + 8] = pieces.travel;
    p[o + 9] = pieces.drop;
    p[o + 10] = pieces.tumble;
    p[o + 11] = pieces.piece;
    p[o + 12] = hue.r;
    p[o + 13] = hue.g;
    p[o + 14] = hue.b;
    p[o + 15] = pieces.flash;
    p[o + 16] = b.ground.x;
    p[o + 17] = b.ground.y;
    p[o + 18] = b.ground.z;
    p[o + 19] = charge;
    p[o + 20] = b.slopeX;
    p[o + 21] = b.slopeZ;
    p[o + 22] = b.heading;
    p[o + 23] = present ? pieces.star * 1.9 * far : 0;
    p[o + 24] = at.x;
    p[o + 25] = at.y + 0.05 + 0.1 * lift;
    p[o + 26] = at.z;
    p[o + 27] = size * 1.16 * glyph;
    p[o + 28] = 1;
    p[o + 29] = roll;
    p[o + 30] = 0;
    // A finished return also sends up a short shaft: "it is back".
    const signal = age >= 0 && age < respawn ? 0 : reduced ? shaft(distance) : Math.max(shaft(distance), 0.9 * pieces.star);
    p[o + 31] = signal;
    count++;
  }

  // The item jumps out of the box and turns over beside the kart. Call-outs
  // leave to the left of the driving line, so this one goes to the right.
  function putPrize(b: Box, now: number, camera: T.Camera) {
    const age = now - b.takenAt;
    if (!b.carrier || age < 0 || age >= prizeSeconds) return;
    prize(age, token);
    look.copy(b.carrier.position);
    side.setFromMatrixColumn(camera.matrixWorld, 0);
    const o = count * stride;
    data.fill(0, o, o + stride);
    data[o + 6] = 1;
    data[o + 11] = 1;
    data[o + 19] = -1;
    const f = token.out;
    data[o + 24] = look.x + side.x * 1.75 * f;
    data[o + 25] = look.y + 1.1 + side.y * 1.75 * f + 1.25 * f;
    data[o + 26] = look.z + side.z * 1.75 * f;
    data[o + 27] = 0.62 * token.size;
    data[o + 28] = token.face;
    data[o + 29] = token.done ? -0.1 : 0.12;
    const step = token.flips;
    data[o + 30] = step === prizeFlips ? prizeKind + 1 : step % 2 === 0 ? 0 : ((step + prizeKind) % items.length) + 1;
    count++;
  }

  return {
    /** Something drove through box `i` at race time `now`. */
    take(i: number, carrier: T.Object3D, now: number, kind = -1) {
      const b = boxes[i];
      b.takenAt = now;
      b.carrier = carrier;
      b.from.copy(carrier.position);
      b.mine = kind >= 0;
      if (!b.mine) return;
      won = b;
      prizeKind = kind;
    },
    reset() {
      won = null;
      for (const b of boxes) b.takenAt = -Infinity;
    },
    /**
     * `time` runs through the countdown and drives the idle motion. `now` is
     * the race time of this picture. Both stand still in a pause or a hit stop.
     */
    frame(time: number, now: number, kart: T.Vector3, camera: T.Camera) {
      if (scene.fog instanceof T.Fog) {
        fog.fogColor.value.copy(scene.fog.color);
        fog.fogNear.value = scene.fog.near;
        fog.fogFar.value = scene.fog.far;
      }
      clock.value = reduced ? 0 : time % 60;
      count = 0;
      camera.getWorldDirection(look);
      const { x, y, z } = camera.position;
      const lx = look.x,
        lz = look.z;
      for (const b of boxes) {
        const dx = b.home.x - x,
          dy = b.home.y - y,
          dz = b.home.z - z;
        const d = dx * dx + dy * dy + dz * dz;
        if (d > reach * reach) continue;
        // Behind the camera, unless its pieces are still flying alongside.
        if (dx * lx + dz * lz < -3 && now - b.takenAt >= shatterSeconds) continue;
        put(b, time, now, kart, Math.sqrt(d));
      }
      if (won && !reduced && !document.body.classList.contains("no-hud")) putPrize(won, now, camera);
      blocks.visible = shafts.visible = count > 0;
      blocks.geometry.instanceCount = shafts.geometry.instanceCount = count;
      if (!count) return;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, count * stride);
      buffer.needsUpdate = true;
    },
  };
}
