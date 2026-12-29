import * as T from "three";
import { racerPrint } from "./kartPrint";
import { inkPaint, MAX_JOINTS, MAX_PAINTS, polished, rigidDepth, sheet, style, styleOf, unlit, type RigidPalette } from "./toon";

const outline = new T.Color(0x110c25);

interface Source {
  mesh: T.Mesh;
  joint: number;
  bind: T.Matrix4;
}
/** "Print.Side.Left|Body.Razor" is a print on that paint. Where it is blank it
 * shows the panel, with the light and the finish of the panel. */
function printOf(name: string) {
  if (!name.startsWith("Print.")) return undefined;
  const [kind, on] = name.slice(6).split("|");
  const tile = { Number: sheet.number, Side: sheet.side, "Side.Left": sheet.sideLeft, Small: sheet.small }[kind];
  if (!tile || !on) throw new Error("Unknown print " + name);
  return { tile, on };
}
/** Whether `unwrap` in inkform.py gave the body panels of this model a place on
 * the sheet for spraying. */
function laidOut(part: T.Object3D | null): boolean {
  return !!part && (!!part.userData.sheet || laidOut(part.parent));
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
  normal: Int8Array | Int16Array,
  v: T.Vector3,
) {
  const p = src.attributes.position,
    n = src.attributes.normal;
  const count = p.count;
  // A hard band of light shows every rounded normal, so racers keep 16 bits.
  const one = normal instanceof Int16Array ? 32767 : 127;
  normalMatrix.getNormalMatrix(bind);
  if (
    p instanceof T.InterleavedBufferAttribute &&
    p.normalized &&
    p.array instanceof Int16Array &&
    n instanceof T.InterleavedBufferAttribute &&
    n.normalized &&
    (n.array instanceof Int8Array || n.array instanceof Int16Array)
  ) {
    const xyz = p.array,
      dir = n.array,
      unit = n.array instanceof Int8Array ? 127 : 32767,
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
        Math.max(-1, dir[y] / unit),
        Math.max(-1, dir[y + 1] / unit),
        Math.max(-1, dir[y + 2] / unit),
      ).applyNormalMatrix(normalMatrix);
      normal[i * 3] = Math.round(v.x * one);
      normal[i * 3 + 1] = Math.round(v.y * one);
      normal[i * 3 + 2] = Math.round(v.z * one);
    }
    return;
  }
  // Also accept ordinary Float32 geometry and alternate exporter layouts.
  for (let i = 0; i < count; ++i) {
    v.fromBufferAttribute(p, i).applyMatrix4(bind);
    position.setXYZ(start + i, v.x, v.y, v.z);
    v.fromBufferAttribute(n, i).applyNormalMatrix(normalMatrix);
    const j = (start + i) * 3;
    normal[j] = Math.round(v.x * one);
    normal[j + 1] = Math.round(v.y * one);
    normal[j + 2] = Math.round(v.z * one);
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
  const normal = paints ? new Int16Array(count * 3) : new Int8Array(count * 3);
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
  // Only a model with a line of its own around the outside draws a finer one inside.
  const fine = sources.some(({ mesh }) => (mesh.material as T.Material).name === "Contour.Outer");
  let start = 0,
    cursor = 0;
  for (const { mesh, joint, bind } of sources) {
    const src = mesh.geometry as T.BufferGeometry;
    const attrs = src.attributes;
    const mat = mesh.material as T.MeshStandardMaterial;
    const name = mat.name;
    const outer = name === "Contour.Outer",
      contour = outer || name === "Contour";
    const ink = contour || name === "Outline";
    const print = paints && printOf(name);
    const paint = ink ? outline : mat.color;
    let paintIndex = 0;
    if (paints) {
      const own = outer ? "Contour" : (print?.on ?? name);
      paintIndex = paints.findIndex((p) => p.name === own);
      if (paintIndex < 0) paintIndex = paints.push({ name: own, color: paint }) - 1;
    }
    // Items know three ways to take the light, racers one for each material.
    const mode = paints
      ? outer ? style.outerLine : contour ? (fine && !mesh.userData.lite ? style.innerLine : style.line) : ink ? style.outline : styleOf(print?.on ?? name)
      : contour ? 4 : ink ? 3 : unlit.test(name) ? 2 : polished.test(name) ? 1 : 0;
    // Body panels that inkform.py laid out flat can be sprayed on.
    const flat = name.startsWith("Body") && !!attrs.uv && laidOut(mesh);
    const tile = print ? print.tile : flat ? sheet.spray : name === "Iris" ? sheet.legacy : sheet.none;
    if (tile === sheet.legacy && !attrs.uv) throw new Error("Missing atlas UVs on " + name);
    const n = attrs.position.count;
    if (!n) continue;
    writeShape(src, start, bind, normalMatrix, position, normal, vector);
    writeColors(src, start, n, paint, colors);
    if (words && uv) {
      // Seed the first tuple as bytes then repeat it as one word. This
      // preserves byte order without assuming little-endian storage.
      tags.setXYZW(start, joint, paintIndex, mode, tile);
      words.fill(words[start], start + 1, start + n);
      // A print on card or metal has no place on the sheet, and must not show any.
      if (tile && attrs.uv && (!print || print.on.startsWith("Body"))) {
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

/** One index buffer: [fan] [body] [wings] [simple body, for the sun only]. */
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
    const geometry = merge([...fan, ...sources, ...wings, ...simple], paints);
    geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0.4), 3.4);
    return { geometry, simple: size(simple), hydro, wing };
  }
  const chassis = collect(body, bones, (m) => !isLite(m)),
    simple = collect(body, bones, isLite);
  // The sun sees the simple body. Nobody can tell from the shadow, and it saves
  // the whole detailed model a second trip.
  const near = level(chassis, simple.filter(({ mesh }) => !(mesh.material as T.Material).name.startsWith("Contour")));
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

// Sprayed sheets by racer, so that a kart keeps its picture when it gets new parts.
const sheets = new WeakMap<
  T.Group,
  {
    texture: T.Texture | null;
    hidden: Mark[];
    lay: (texture: T.Texture | null) => void;
    skin: () => Skin;
    print: () => void;
  }
>();
export type Mark = "number" | "decal";
/** Take the start number or the decals off the body, for a picture below them. What
 * the kart is meant to wear stays as it is. */
export function hideMarks(racer: T.Group, marks: readonly Mark[]) {
  const on = sheets.get(racer);
  if (!on) return;
  on.hidden = [...marks];
  on.print();
}
/** What one can touch on a racer in its present pose, as loose triangles in kart
 * space. Ink lines and blank prints are left out. */
export interface Skin {
  count: number;
  /** Nine numbers a triangle. */
  position: Float32Array;
  normal: Float32Array;
  /** Six numbers a triangle, the place on the sheet for spraying. */
  uv: Float32Array;
  /** 1 where the sheet shows. */
  sprayable: Uint8Array;
  /** Corners of the patch that carries the start number, and of the decals. */
  marks: { number: Float32Array; decal: Float32Array };
}
export const skinOf = (racer: T.Group): Skin | undefined => sheets.get(racer)?.skin();
/** Lay a sheet of sprayed paint over a racer's body, or take it off with null. */
export function sprayRacer(racer: T.Group, texture: T.Texture | null) {
  const on = sheets.get(racer);
  if (!on) return;
  on.texture = texture;
  on.lay(texture);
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
  /** Older callers hand the kit's atlas along. Nothing is drawn from it. */
  _atlas?: T.Texture,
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
  const palette: RigidPalette = { matrices, paints, coat: { value: new T.Vector4(1, 1, 1, 0) } };
  const baked = assemble(body, bones, parts, far, tints);
  const inks = new Map<string, T.Vector4>();
  baked.paints.forEach(({ name }, i) => inks.set(name, paints[i]));
  const family = (name: string) => [...inks].find(([key]) => key.startsWith(name + "."))?.[1];
  const skin = family("Body");
  // Only a racer with blank patches pays for a texture lookup.
  const tiles = baked.near.geometry.attributes.jointPaint;
  let prints: ReturnType<typeof racerPrint> | undefined;
  for (let i = 0; i < tiles.count && !prints; i++)
    if (tiles.getW(i) >= sheet.number && tiles.getW(i) < sheet.spray) prints = racerPrint(skin, family("Trim"), family("Rim"));
  palette.print = prints?.palette;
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
        // Open wings lie right before the simple body, so they come along.
        const wings = parts.wing ? input.wing : 0;
        input.geometry.setDrawRange(input.geometry.index!.count - input.simple - wings, input.simple + wings);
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
    prints?.match();
    if (skin) palette.coat.value.set(skin.x, skin.y, skin.z, palette.coat.value.w);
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
      const start = parts.prop ? 0 : set.hydro;
      const end = set.geometry.index!.count - set.simple - (parts.wing ? 0 : set.wing);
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
    palette.coat.value.w = Math.max(0, finish);
  }
  /** Start number, 0 to 99, and the id of a decal in kartPrint.ts. null is blank. */
  function print(number: number | null, decal: string | null) {
    Object.assign(wanted, { number, decal });
    printed();
  }
  const wanted: { number: number | null; decal: string | null } = { number: null, decal: null };
  function printed() {
    const hidden = sheets.get(racer)?.hidden ?? [];
    prints?.set(hidden.includes("number") ? null : wanted.number, hidden.includes("decal") ? null : wanted.decal);
    prints?.match();
  }
  /** A sheet of sprayed paint is up to 2048 square, sRGB with straight alpha, and
   * mixes into the body paint before the light falls on it. A kart without one has
   * no such texture in its shader. The caller keeps the texture and disposes of it.
   * For later strokes set its needsUpdate. Its flipY has to be false: pixel (x, y)
   * of a canvas is uv * size, and that is what a raycast on the racer returns. Use
   * sprayRacer from outside. */
  function spray(texture: T.Texture | null) {
    // Three keeps the uniforms of a program it knows, so another sheet goes into the
    // same slot. Only the first and the last one change the shader.
    if (texture && palette.spray) palette.spray.value = texture;
    else if (texture || palette.spray) {
      palette.spray = texture ? { value: texture } : undefined;
      material.needsUpdate = true;
    }
  }
  function touchable(): Skin {
    const { geometry, simple, hydro, wing } = drawSets[0];
    const { position, normal, uv, jointPaint } = geometry.attributes;
    const index = geometry.index!;
    const corners: number[] = [],
      patches = { number: [] as number[], decal: [] as number[] };
    for (let i = hydro, end = index.count - wing - simple; i < end; i += 3) {
      const a = index.getX(i),
        look = jointPaint.getZ(a),
        tile = jointPaint.getW(a);
      if (tile >= sheet.number && tile < sheet.spray)
        patches[tile === sheet.number ? "number" : "decal"].push(a, index.getX(i + 1), index.getX(i + 2));
      if ((look >= style.outline && look <= style.innerLine) || (tile >= sheet.number && tile < sheet.spray)) continue;
      corners.push(a, index.getX(i + 1), index.getX(i + 2));
    }
    const count = corners.length / 3;
    const out: Skin = {
      count, position: new Float32Array(count * 9), normal: new Float32Array(count * 9),
      uv: new Float32Array(count * 6), sprayable: new Uint8Array(count),
      marks: { number: new Float32Array(patches.number.length * 3), decal: new Float32Array(patches.decal.length * 3) },
    };
    const v = new T.Vector3();
    for (const mark of ["number", "decal"] as const)
      patches[mark].forEach((a, i) => v.fromBufferAttribute(position, a).applyMatrix4(matrices[jointPaint.getX(a)]).toArray(out.marks[mark], i * 3));
    const square = matrices.map((m) => new T.Matrix3().getNormalMatrix(m));
    corners.forEach((a, i) => {
      const joint = jointPaint.getX(a);
      v.fromBufferAttribute(position, a).applyMatrix4(matrices[joint]).toArray(out.position, i * 3);
      v.fromBufferAttribute(normal, a).applyNormalMatrix(square[joint]).toArray(out.normal, i * 3);
      out.uv[i * 2] = uv.getX(a);
      out.uv[i * 2 + 1] = uv.getY(a);
      if (i % 3 === 0) out.sprayable[i / 3] = Number(jointPaint.getW(a) === sheet.spray);
    });
    return out;
  }
  const worn = sheets.get(racer)?.texture ?? null;
  sheets.set(racer, { texture: worn, hidden: sheets.get(racer)?.hidden ?? [], lay: spray, skin: touchable, print: printed });
  spray(worn);
  function dispose() {
    for (const set of drawSets) set.geometry.dispose();
    material.dispose();
    shadow.dispose();
  }
  return { pose, poseFlight, lod, inks, reset, coat, print, spray, matrixOf, dispose };
}
