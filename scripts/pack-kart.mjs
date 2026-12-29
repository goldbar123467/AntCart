// Packs a kart model for the web: node scripts/pack-kart.mjs in.glb out.glb
//
// Blender writes every attribute on every corner, and glTF Transform gives each of
// the hundreds of little shapes in a kart file its own buffers. A third of the old
// files was JSON about those buffers. This keeps what src/render/racerBatch.ts
// reads and nothing else:
//
// - colours only on contours, where red is the weight of the line. Everywhere else
//   they were plain white.
// - texture coordinates only on prints, on eyes and on body panels that inkform.py
//   laid out for spraying.
// - corners that became equal by that are one corner again.
// - normals rounded to 12 bits on an octahedron. glTF Transform's `meshopt --level
//   high` silently caps them at 8, whatever --quantize-normal says, and a hard band
//   of light shows it. Contours take no light, 8 bits do for them.
// - one compressed stream for each kind of attribute instead of one per shape.
//
// It also takes a file that was compressed before, and then keeps its grid.
// The result is ordinary EXT_meshopt_compression, so GLTFLoader reads it as before.
import { readFile, writeFile } from "node:fs/promises";
import { NodeIO, PropertyType } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, quantize, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const [from, to, ...flags] = process.argv.slice(2);
const bits = (name, otherwise) => Number(flags.find((f) => f.startsWith(name + "="))?.split("=")[1] ?? otherwise);
const FLOAT = 5126;
const isLine = (shape) => /^(Contour|Outline)/.test(shape.getMaterial()?.getName() ?? "");
const NORMAL_BITS = bits("normal", 12);
const POSITION_BITS = bits("position", 16);
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder }).readBinary(new Uint8Array(await readFile(from)));
const root = doc.getRoot();

// ------------------------------------------------------------ what nobody reads

/** Did inkform.py lay the body panels of this model out for spraying? */
const laidOut = (node) => !!node && (!!node.getExtras().sheet || laidOut(node.getParentNode()));
const sprayed = new Set(root.listNodes().filter((n) => n.getMesh() && laidOut(n)).map((n) => n.getMesh()));
const constant = (accessor, value) => accessor.getArray().every((v) => Math.abs((accessor.getNormalized() ? v / (2 ** (accessor.getComponentSize() * 8) - 1) : v) - value) < 0.002);
for (const mesh of root.listMeshes())
  for (const shape of mesh.listPrimitives()) {
    const paint = shape.getMaterial();
    const name = paint?.getName() ?? "";
    const color = shape.getAttribute("COLOR_0");
    if (color && constant(color, 1)) shape.setAttribute("COLOR_0", null);
    const drawn = /^Print\.|^Iris(\.|$)/.test(name) || (/^Body/.test(name) && sprayed.has(mesh)) || !!paint?.getBaseColorTexture();
    if (!drawn) for (const key of shape.listSemantics()) if (key.startsWith("TEXCOORD")) shape.setAttribute(key, null);
  }

// ----------------------------------------------------------------------- numbers

/** A direction on an octahedron, rounded, and back. Equal corners become equal. */
function roundNormal(x, y, z, steps) {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let u = x / sum,
    v = y / sum;
  if (z < 0) [u, v] = [(1 - Math.abs(v)) * (u >= 0 ? 1 : -1), (1 - Math.abs(u)) * (v >= 0 ? 1 : -1)];
  u = Math.round(u * steps) / steps;
  v = Math.round(v * steps) / steps;
  let w = 1 - Math.abs(u) - Math.abs(v);
  if (w < 0) [u, v] = [(1 - Math.abs(v)) * (u >= 0 ? 1 : -1), (1 - Math.abs(u)) * (v >= 0 ? 1 : -1)];
  const size = Math.hypot(u, v, w);
  return [u / size, v / size, w / size];
}
// Never merge materials: a paint is its name, and two paints may share a colour.
await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH] }));
const raw = root.listMeshes()[0].listPrimitives()[0].getAttribute("POSITION").getComponentType() === FLOAT;
if (raw) await doc.transform(quantize({ pattern: /^(POSITION|TEXCOORD_\d|COLOR_\d)$/, quantizePosition: POSITION_BITS, quantizeTexcoord: 14, quantizeColor: 8 }));
for (const mesh of root.listMeshes())
  for (const shape of mesh.listPrimitives()) {
    const normal = shape.getAttribute("NORMAL")?.clone();
    if (normal) {
      const list = new Float32Array(normal.getCount() * 3),
        steps = 2 ** ((isLine(shape) ? 8 : NORMAL_BITS) - 1) - 1;
      for (let i = 0; i < normal.getCount(); i++) list.set(normal.getElement(i, []), i * 3);
      normal.setNormalized(false);
      for (let i = 0; i < list.length; i += 3) list.set(roundNormal(list[i], list[i + 1], list[i + 2], steps), i);
      shape.setAttribute("NORMAL", normal.setArray(list));
    }
    // Only red is read, see RIG_POSITION in toon.ts.
    const color = shape.getAttribute("COLOR_0")?.clone();
    if (color && /^Contour/.test(shape.getMaterial()?.getName() ?? "")) {
      const list = color.getArray(),
        size = color.getElementSize();
      for (let i = 0; i < list.length; i++) if (i % size) list[i] = 255;
      shape.setAttribute("COLOR_0", color.setArray(list));
    }
  }
await doc.transform(weld(), prune({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH], keepAttributes: true, keepLeaves: true, keepExtras: true }));

// ----------------------------------------------------------------------- writing

const streams = new Map();
/** Append to the stream of this kind and return [stream, byte offset]. */
function put(kind, stride, array, extra) {
  let s = streams.get(kind);
  if (!s) streams.set(kind, (s = { stride, chunks: [], length: 0, ...extra }));
  // Indices of two and four bytes never share a stream, so all offsets are aligned.
  const at = s.length;
  s.chunks.push(array);
  s.length += array.byteLength;
  return [s, at];
}
const accessors = [];
const pending = [];
function describe(stream, byteOffset, rest) {
  pending.push([accessors.length, stream]);
  return accessors.push({ bufferView: 0, ...(byteOffset ? { byteOffset } : {}), ...rest }) - 1;
}
const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
function pad(accessor, wide) {
  // Attributes start on four bytes, so three shorts travel as four.
  const from = accessor.getArray(),
    size = accessor.getElementSize(),
    n = accessor.getCount();
  const out = new from.constructor(n * wide);
  for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) out[i * wide + k] = from[i * size + k];
  return out;
}

function pack(shape) {
  const order = shape.getIndices().getArray();
  // Drop triangles that lost their area on the grid, then sort for the encoder.
  const kept = [];
  for (let i = 0; i < order.length; i += 3) {
    const [a, b, c] = order.subarray(i, i + 3);
    if (a !== b && b !== c && c !== a) kept.push(a, b, c);
  }
  let indices = new Uint32Array(kept);
  const [remap, unique] = MeshoptEncoder.reorderMesh(indices, true, true);
  const attributes = {};
  for (const key of shape.listSemantics()) {
    const accessor = shape.getAttribute(key);
    const n = accessor.getCount();
    const size = accessor.getElementSize();
    const src = accessor.getArray();
    const moved = new src.constructor(unique * size);
    for (let i = 0; i < n; i++) if (remap[i] !== 0xffffffff) moved.set(src.subarray(i * size, i * size + size), remap[i] * size);
    const type = accessor.getType();
    if (key === "NORMAL") {
      const four = new Float32Array(unique * 4);
      for (let i = 0; i < unique; i++) four.set(moved.subarray(i * 3, i * 3 + 3), i * 4);
      const fine = isLine(shape) ? 8 : NORMAL_BITS,
        stride = fine > 8 ? 8 : 4;
      const [stream, at] = put("normal" + stride, stride, MeshoptEncoder.encodeFilterOct(four, unique, stride, fine), { filter: "OCTAHEDRAL" });
      attributes[key] = describe(stream, at, { componentType: stride === 8 ? 5122 : 5120, normalized: true, count: unique, type });
      continue;
    }
    const component = accessor.getComponentType();
    const per = accessor.getComponentSize();
    const wide = Math.ceil((size * per) / 4) * 4 / per;
    const holder = accessor.clone().setArray(moved);
    const [stream, at] = put(key + component + type, wide * per, bytes(pad(holder, wide)), {});
    const rest = { componentType: component, ...(accessor.getNormalized() ? { normalized: true } : {}), count: unique, type };
    if (key === "POSITION") Object.assign(rest, { max: holder.getMax([]), min: holder.getMin([]) });
    attributes[key] = describe(stream, at, rest);
  }
  const short = unique < 65536;
  const array = short ? new Uint16Array(indices) : indices;
  const [stream, at] = put("index" + (short ? 2 : 4), short ? 2 : 4, bytes(array), { mode: "TRIANGLES" });
  return {
    attributes,
    indices: describe(stream, at, { componentType: short ? 5123 : 5125, count: array.length, type: "SCALAR" }),
    ...(shape.getMaterial() ? { material: root.listMaterials().indexOf(shape.getMaterial()) } : {}),
  };
}
const meshes = root.listMeshes().map((mesh) => ({
  primitives: mesh.listPrimitives().filter((p) => p.getIndices().getCount()).map(pack),
  ...(Object.keys(mesh.getExtras()).length ? { extras: mesh.getExtras() } : {}),
}));

const short = (list) => list.map((v) => +v.toPrecision(8));
const nodeList = root.listNodes();
const nodes = nodeList.map((node) => {
  const out = { name: node.getName() };
  const mesh = node.getMesh(),
    children = node.listChildren();
  if (mesh) out.mesh = root.listMeshes().indexOf(mesh);
  if (children.length) out.children = children.map((c) => nodeList.indexOf(c));
  const [t, r, s] = [node.getTranslation(), node.getRotation(), node.getScale()];
  if (t.some((v) => v)) out.translation = short(t);
  if (r.some((v, i) => v !== (i === 3 ? 1 : 0))) out.rotation = short(r);
  if (s.some((v) => v !== 1)) out.scale = short(s);
  if (Object.keys(node.getExtras()).length) out.extras = node.getExtras();
  return out;
});
if (root.listTextures().length || root.listSkins().length || root.listAnimations().length) throw new Error("Only plain painted models are packed here");
const materials = root.listMaterials().map((m) => {
  const out = { name: m.getName(), pbrMetallicRoughness: { baseColorFactor: short(m.getBaseColorFactor()), metallicFactor: +m.getMetallicFactor().toFixed(3), roughnessFactor: +m.getRoughnessFactor().toFixed(3) } };
  if (m.getDoubleSided()) out.doubleSided = true;
  if (m.getEmissiveFactor().some((v) => v)) out.emissiveFactor = short(m.getEmissiveFactor());
  if (m.getAlphaMode() !== "OPAQUE") Object.assign(out, { alphaMode: m.getAlphaMode(), ...(m.getAlphaMode() === "MASK" ? { alphaCutoff: m.getAlphaCutoff() } : {}) });
  for (const extension of m.listExtensions()) throw new Error(`Material ${m.getName()} uses ${extension.extensionName}, which would be lost`);
  if (Object.keys(m.getExtras()).length) out.extras = m.getExtras();
  return out;
});

const views = [],
  body = [];
let size = 0,
  open = 0;
for (const stream of streams.values()) {
  const raw = Buffer.concat(stream.chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength)));
  const count = raw.length / stream.stride;
  const mode = stream.mode ?? "ATTRIBUTES";
  const packed = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(raw), count, stream.stride, mode);
  stream.view = views.length;
  views.push({
    buffer: 1, byteOffset: open, byteLength: raw.length,
    ...(mode === "ATTRIBUTES" ? { byteStride: stream.stride, target: 34962 } : { target: 34963 }),
    extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: size, byteLength: packed.length, byteStride: stream.stride, count, mode, ...(stream.filter ? { filter: stream.filter } : {}) } },
  });
  const tail = (4 - (packed.length % 4)) % 4;
  body.push(Buffer.from(packed), Buffer.alloc(tail));
  size += packed.length + tail;
  open += Math.ceil(raw.length / 4) * 4;
}
for (const [i, stream] of pending) accessors[i].bufferView = stream.view;
if (accessors.some((a) => a.componentType === FLOAT)) throw new Error("An attribute was left at full size");
const scene = root.getDefaultScene() ?? root.listScenes()[0];
const used = ["EXT_meshopt_compression", "KHR_mesh_quantization"];
const json = {
  asset: { version: "2.0", generator: "scripts/pack-kart.mjs" },
  extensionsUsed: used, extensionsRequired: used,
  scene: 0, scenes: [{ name: scene.getName(), nodes: scene.listChildren().map((n) => nodeList.indexOf(n)) }],
  nodes, meshes, materials, accessors, bufferViews: views,
  // The second buffer is never sent. It only says how much room the streams need.
  buffers: [{ byteLength: size }, { byteLength: open, extensions: { EXT_meshopt_compression: { fallback: true } } }],
};
let text = Buffer.from(JSON.stringify(json));
text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(20);
head.writeUInt32LE(0x46546c67, 0);
head.writeUInt32LE(2, 4);
head.writeUInt32LE(28 + text.length + size, 8);
head.writeUInt32LE(text.length, 12);
head.writeUInt32LE(0x4e4f534a, 16);
const chunk = Buffer.alloc(8);
chunk.writeUInt32LE(size, 0);
chunk.writeUInt32LE(0x004e4942, 4);
await writeFile(to, Buffer.concat([head, text, chunk, ...body]));
console.log(`${to.split("/").pop()} ${((28 + text.length + size) / 1000).toFixed(0)} kB, ${(text.length / 1000).toFixed(0)} of it JSON`);
