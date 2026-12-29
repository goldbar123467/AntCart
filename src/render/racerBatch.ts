import * as T from "three";
import { inkPaint, MAX_JOINTS, MAX_PAINTS, polished, rigidDepth, unlit, type RigidPalette } from "./toon";

const tiles = ["Iris", "Axle", "Vents", "Badge", "Rubber", "Wing"] as const;
const outline = new T.Color(0x110c25);

interface Source {
  mesh: T.Mesh;
  joint: number;
  bind: T.Matrix4;
}
interface Painted {
  name: string;
  color: T.Color;
}

/** Flatten immutable child transforms. The nearest animated ancestor owns a vertex. */
function collect(root: T.Object3D, bones: T.Object3D[], accept?: (m: T.Mesh) => boolean): Source[] {
  root.updateMatrixWorld(true);
  const result: Source[] = [];
  root.traverse((part) => {
    if (!(part instanceof T.Mesh) || (accept && !accept(part))) return;
    let joint = -1;
    for (let n: T.Object3D | null = part; n && joint < 0; n = n.parent) joint = bones.indexOf(n);
    const bind = new T.Matrix4();
    if (joint >= 0) bind.copy(bones[joint].matrixWorld).invert();
    bind.multiply(part.matrixWorld);
    result.push({ mesh: part, joint: Math.max(joint, 0), bind });
  });
  return result;
}

function indexCount(m: T.Mesh): number {
  return m.geometry.index?.count ?? m.geometry.attributes.position.count;
}

// Meshopt supplies signed, normalized, interleaved positions and normals.
// Decode the layout once per primitive, not six times per vertex. Preserve
// Three's negative-end clamp, matrix order and half-float conversion.
function writeShape(
  src: T.BufferGeometry,
  start: number,
  bind: T.Matrix4,
  normalMatrix: T.Matrix3,
  position: T.Float16BufferAttribute,
  normal: Int8Array,
  v: T.Vector3,
) {
  const p = src.attributes.position,
    n = src.attributes.normal;
  const count = p.count;
  normalMatrix.getNormalMatrix(bind);
  if (
    p instanceof T.InterleavedBufferAttribute &&
    p.normalized &&
    p.array instanceof Int16Array &&
    n instanceof T.InterleavedBufferAttribute &&
    n.normalized &&
    n.array instanceof Int8Array
  ) {
    const xyz = p.array,
      dir = n.array,
      dp = p.data.stride,
      dn = n.data.stride;
    let x = p.offset,
      y = n.offset;
    for (let i = start, end = start + count; i < end; i++, x += dp, y += dn) {
      v.set(
        Math.max(-1, xyz[x] / 32767),
        Math.max(-1, xyz[x + 1] / 32767),
        Math.max(-1, xyz[x + 2] / 32767),
      ).applyMatrix4(bind);
      position.setXYZ(i, v.x, v.y, v.z);
      v.set(
        Math.max(-1, dir[y] / 127),
        Math.max(-1, dir[y + 1] / 127),
        Math.max(-1, dir[y + 2] / 127),
      ).applyNormalMatrix(normalMatrix);
      normal[i * 3] = Math.round(v.x * 127);
      normal[i * 3 + 1] = Math.round(v.y * 127);
      normal[i * 3 + 2] = Math.round(v.z * 127);
    }
    return;
  }
  // Also accept ordinary Float32 geometry and alternate exporter layouts.
  for (let i = 0; i < count; ++i) {
    v.fromBufferAttribute(p, i).applyMatrix4(bind);
    position.setXYZ(start + i, v.x, v.y, v.z);
    v.fromBufferAttribute(n, i).applyNormalMatrix(normalMatrix);
    const j = (start + i) * 3;
    normal[j] = Math.round(v.x * 127);
    normal[j + 1] = Math.round(v.y * 127);
    normal[j + 2] = Math.round(v.z * 127);
  }
}

function writeColors(
  src: T.BufferGeometry,
  start: number,
  count: number,
  paint: T.Color,
  colors: Uint8Array | Uint16Array,
) {
  const attr = src.attributes.color,
    end = (start + count) * 3;
  const racer = colors instanceof Uint8Array;
  if (!attr) {
    if (racer) colors.fill(255, start * 3, end);
    else {
      const r = Math.round(paint.r * 65535),
        g = Math.round(paint.g * 65535),
        b = Math.round(paint.b * 65535);
      for (let i = start * 3; i < end; i += 3) {
        colors[i] = r;
        colors[i + 1] = g;
        colors[i + 2] = b;
      }
    }
    return;
  }
  if (racer && attr instanceof T.BufferAttribute && attr.normalized && attr.array instanceof Uint8Array) {
    const rgba = attr.array;
    for (let j = start * 3, k = 0; j < end; j += 3, k += attr.itemSize) {
      colors[j] = rgba[k];
      colors[j + 1] = rgba[k + 1];
      colors[j + 2] = rgba[k + 2];
    }
    return;
  }
  for (let i = 0; i < count; ++i) {
    const j = (start + i) * 3;
    colors[j] = Math.round(racer ? attr.getX(i) * 255 : attr.getX(i) * paint.r * 65535);
    colors[j + 1] = Math.round(racer ? attr.getY(i) * 255 : attr.getY(i) * paint.g * 65535);
    colors[j + 2] = Math.round(racer ? attr.getZ(i) * 255 : attr.getZ(i) * paint.b * 65535);
  }
}

function merge(sources: Source[], paints?: Painted[]): T.BufferGeometry {
  const count = sources.reduce((total, part) => total + part.mesh.geometry.attributes.position.count, 0);
  const elements = sources.reduce((total, part) => total + indexCount(part.mesh), 0);
  const geometry = new T.BufferGeometry();
  // Local joint positions fit in a few metres. Binary16 vertex storage keeps
  // sub-millimetre precision near the torso and leaves world matrices highp.
  const position = new T.Float16BufferAttribute(count * 3, 3);
  const normal = new Int8Array(count * 3);
  const uv = paints ? new T.BufferAttribute(new Uint16Array(count * 2), 2, true) : null;
  // Keep near-black ink distinct on static items. Racers carry their dark
  // paint in full-precision uniforms and only need bytes for secondary tint.
  const colors = paints ? new Uint8Array(count * 3) : new Uint16Array(count * 3);
  const tupleSize = paints ? 4 : 1;
  const tags = new T.BufferAttribute(new Uint8Array(count * tupleSize), tupleSize);
  const words = paints ? new Uint32Array(tags.array.buffer) : null;
  const indices = count < 65536 ? new Uint16Array(elements) : new Uint32Array(elements);
  const vector = new T.Vector3();
  const normalMatrix = new T.Matrix3();
  let start = 0,
    cursor = 0;
  for (const { mesh, joint, bind } of sources) {
    const src = mesh.geometry as T.BufferGeometry;
    const attrs = src.attributes;
    const mat = mesh.material as T.MeshStandardMaterial;
    const name = mat.name;
    const contour = name === "Contour";
    const ink = contour || name === "Outline";
    const paint = ink ? outline : mat.color;
    let paintIndex = 0;
    if (paints) {
      paintIndex = paints.findIndex((p) => p.name === name);
      if (paintIndex < 0) paintIndex = paints.push({ name, color: paint }) - 1;
    }
    const mode = contour ? 4 : ink ? 3 : unlit.test(name) ? 2 : polished.test(name) ? 1 : 0;
    const tile = tiles.findIndex((t) => t === name) + 1;
    if (tile && !attrs.uv) throw new Error("Missing atlas UVs on " + name);
    const n = attrs.position.count;
    if (!n) continue;
    writeShape(src, start, bind, normalMatrix, position, normal, vector);
    writeColors(src, start, n, paint, colors);
    if (words && uv) {
      // Seed the first tuple as bytes then repeat it as one word. This
      // preserves byte order without assuming little-endian storage.
      tags.setXYZW(start, joint, paintIndex, mode, tile);
      words.fill(words[start], start + 1, start + n);
      if (tile) {
        const tex = attrs.uv;
        if (
          tex instanceof T.BufferAttribute &&
          !(tex instanceof T.Float16BufferAttribute) &&
          tex.itemSize === 2 &&
          tex.normalized &&
          tex.array instanceof Uint16Array
        )
          uv.array.set(tex.array, start * 2);
        else for (let i = 0; i < n; ++i) uv.setXY(start + i, tex.getX(i), tex.getY(i));
      }
    } else tags.array.fill(mode, start, start + n);
    const first = cursor;
    if (src.index) {
      const data = src.index.array;
      for (let i = 0; i < data.length; ++i) indices[cursor++] = start + data[i];
    } else {
      for (let i = 0; i < n; ++i) indices[cursor++] = start + i;
    }
    // A wheel is drawn once and mirrored for the other side, which would turn
    // its skin inside out.
    if (bind.determinant() < 0)
      for (let i = first; i < cursor; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    start += n;
  }
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", new T.BufferAttribute(normal, 3, true));
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3, true));
  if (uv) {
    geometry.setAttribute("uv", uv);
    geometry.setAttribute("jointPaint", tags);
    // Animated meshes receive a conservative joint-aware bound in assemble.
  } else {
    geometry.setAttribute("styleMask", tags);
    geometry.computeBoundingSphere();
  }
  return geometry;
}

/** Static item draw, suitable for InstancedMesh. Emit in local kit coordinates. */
export function mergeItem(model: T.Object3D, filter?: (part: T.Mesh) => boolean): T.BufferGeometry {
  return merge(collect(model, [], filter));
}

export interface FoldableParts {
  fan: T.Group;
  wings: { inner: T.Object3D; outer: T.Group }[];
  wing: boolean;
  prop: boolean;
}

/** One index buffer: [simple body, for the sun only] [fan] [body] [wings]. */
interface DrawSet {
  geometry: T.BufferGeometry;
  simple: number;
  hydro: number;
  wing: number;
}

interface Assembly {
  near: DrawSet;
  far?: DrawSet;
  paints: Painted[];
}

const identity = new T.Matrix4();
const isLite = (m: T.Mesh) => !!m.userData.lite;

function assemble(
  body: T.Object3D,
  bones: T.Object3D[],
  parts: FoldableParts,
  far: boolean,
  tints: Record<string, string>,
): Assembly {
  const paints: Painted[] = [];
  const fan = collect(parts.fan, bones);
  const wings = parts.wings.flatMap((wing) => collect(wing.inner, bones));
  const size = (list: Source[]) => list.reduce((sum, p) => sum + indexCount(p.mesh), 0);
  const hydro = size(fan),
    wing = size(wings);
  function level(sources: Source[], simple: Source[]): DrawSet {
    // One contiguous draw range covers any of body, body+wing, fan+body or all three.
    const geometry = merge([...simple, ...fan, ...sources, ...wings], paints);
    geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0.4), 3.4);
    return { geometry, simple: size(simple), hydro, wing };
  }
  const chassis = collect(body, bones, (m) => !isLite(m)),
    simple = collect(body, bones, isLite);
  // The sun sees the simple body. Nobody can tell from the shadow, and it saves
  // the whole detailed model a second trip.
  const near = level(chassis, simple.filter(({ mesh }) => (mesh.material as T.Material).name !== "Contour"));
  const distant = far ? level(simple, []) : undefined;
  if (paints.length > MAX_PAINTS) throw new Error("Racer paint palette exceeds uniform budget");
  for (const paint of paints) if (paint.name in tints) paint.color = new T.Color(tints[paint.name]);
  // Only discard cloned primitive leaves. Keep authored frames, socket
  // markers and all moving joints for wearables and other attachments.
  // Geometry and materials belong to the original kit and stay untouched.
  for (const primitives of [chassis, simple, wings, fan]) {
    for (const { mesh } of primitives) {
      if (!mesh.children.length && !mesh.userData.name && !mesh.userData.socket && !bones.includes(mesh))
        mesh.removeFromParent();
    }
  }
  return { near, far: distant, paints };
}

export function batchRacer(
  kit: T.Group,
  racer: T.Group,
  body: T.Object3D,
  /** Rivals also get the simple body as a level of its own. */
  far: boolean,
  actor: T.Object3D[],
  parts: FoldableParts,
  key: string,
  /** Colours for paints that end in .Kit, which take after the chassis. */
  tints: Record<string, string> = {},
  atlas: T.Texture = kit.userData.racerAtlas,
) {
  const bones = [body, ...actor, parts.fan, ...parts.wings.flatMap((w) => [w.inner, w.outer])];
  if (bones.length > MAX_JOINTS) throw new Error("Racer hinge count exceeds uniform budget");
  // A joint may hang on a mount or on a drawn shape. Whatever lies between it and
  // the next joint above never moves, so it is folded into one matrix.
  const between: (T.Matrix4 | undefined)[] = [];
  const parents = bones.map((b, i) => {
    let above = b.parent;
    const fixed = new T.Matrix4();
    while (above && !bones.includes(above)) {
      above.updateMatrix();
      fixed.premultiply(above.matrix);
      above = above.parent;
    }
    if (!above) return -1;
    if (!fixed.equals(identity)) between[i] = fixed;
    return bones.indexOf(above);
  });
  const matrices = Array.from({ length: MAX_JOINTS }, () => new T.Matrix4());
  const paints = Array.from({ length: MAX_PAINTS }, () => new T.Vector4(1, 1, 1, 0));
  const palette: RigidPalette = { matrices, paints, atlas };
  const baked = assemble(body, bones, parts, far, tints);
  // Only a racer with printed tiles pays for a texture lookup.
  if (!baked.paints.some(({ name }) => tiles.some((t) => t === name))) palette.atlas = undefined;
  const material = inkPaint(0xffffff, true, palette);
  material.vertexColors = true;
  const shadow = rigidDepth(palette);
  const drawSets: DrawSet[] = [];
  function draw(input: DrawSet) {
    drawSets.push(input);
    const mesh = new T.Mesh(input.geometry, material);
    mesh.name = key;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.customDepthMaterial = shadow;
    if (input.simple) {
      const { drawRange } = input.geometry;
      let start = 0,
        count = 0;
      mesh.onBeforeShadow = () => {
        ({ start, count } = drawRange);
        // Open wings and the propeller cast their own shadow. Then the sun gets
        // the whole of it.
        if (!parts.wing && !parts.prop) input.geometry.setDrawRange(0, input.simple);
      };
      mesh.onAfterShadow = () => input.geometry.setDrawRange(start, count);
    }
    return mesh;
  }
  const lod = baked.far ? new T.LOD() : undefined;
  if (lod && baked.far) {
    lod.addLevel(draw(baked.near), 0);
    lod.addLevel(draw(baked.far), kit.userData.mobile ? 11 : 14, 0.1);
    racer.add(lod);
  } else {
    racer.add(draw(baked.near));
  }

  const inks = new Map<string, T.Vector4>();
  baked.paints.forEach(({ name }, i) => inks.set(name, paints[i]));
  const defaults = baked.paints;
  function reset() {
    defaults.forEach(({ color }, i) => paints[i].set(color.r, color.g, color.b, 0));
  }
  const fanIndex = actor.length + 1;
  function move(first: number, end: number) {
    for (let i = first; i < end; ++i) {
      const bone = bones[i],
        parent = parents[i];
      bone.updateMatrix();
      if (parent < 0) matrices[i].copy(bone.matrix);
      else {
        matrices[i].copy(matrices[parent]);
        if (between[i]) matrices[i].multiply(between[i]!);
        matrices[i].multiply(bone.matrix);
      }
    }
  }
  function pose() {
    move(1, fanIndex);
  }
  let range = -1;
  function poseFlight() {
    if (parts.prop) move(fanIndex, fanIndex + 1);
    if (parts.wing) move(fanIndex + 1, bones.length);
    const state = Number(parts.prop) + Number(parts.wing) * 2;
    if (state === range) return;
    range = state;
    for (const set of drawSets) {
      // The folded chassis has no extended wingtips. Avoid drawing a near
      // opponent whose enlarged flight bound grazes the rear of the camera.
      set.geometry.boundingSphere!.radius = parts.wing ? 3.4 : 2.15;
      const start = set.simple + (parts.prop ? 0 : set.hydro);
      const end = set.geometry.index!.count - (parts.wing ? 0 : set.wing);
      set.geometry.setDrawRange(start, end - start);
    }
  }
  reset();
  move(0, bones.length);
  poseFlight();
  /** The live transform of a joint, in kart space. */
  const matrixOf = (bone: T.Object3D) => matrices[bones.indexOf(bone)];
  /** Finish 0 is enamel. The others are listed in kartParts.ts and drawn in toon.ts. */
  function coat(finish: number) {
    for (const [name, ink] of inks) if (name.startsWith("Body")) ink.w = finish;
  }
  function dispose() {
    for (const set of drawSets) set.geometry.dispose();
    material.dispose();
    shadow.dispose();
  }
  return { pose, poseFlight, lod, inks, reset, coat, matrixOf, dispose };
}
