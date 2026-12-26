// Bake a checked GLB from the selected Tab 13 Blender meshes. Preserve socket
// extras across Meshopt's leaf recentering. This kit has no sampled textures.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Box3 } from "three";

if (!process.argv[2]) throw Error("Supply Blender export broadcast.glb");
const source = resolve(process.argv[2]);
const folder = resolve("public/assets/story");
const dest = resolve(folder, "broadcast.glb");
assert.notEqual(source, dest);
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder": MeshoptEncoder,
  "meshopt.decoder": MeshoptDecoder,
});
const doc = await io.read(source);
await doc.transform(
  dedup(), prune(), weld(), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 15 }),
);
const packed = await io.writeBinary(doc);
const raw = await readFile(source);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const parse = async bytes => (await loader.parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), ""
)).scene;
const [before, after] = await Promise.all([parse(raw), parse(packed)]);
const required = [
  "Badge13", "BentCrown", "Bracket", "Deck", "Lid", "Motor",
  "Patch", "Punch", "Spool", "Spring", "Tray",
];
assert.deepEqual(after.children.map(n => n.name).sort(), required);
for (const name of required) {
  const sourceNode = before.getObjectByName(name);
  const output = after.getObjectByName(name);
  const a = new Box3().setFromObject(sourceNode, true);
  const b = new Box3().setFromObject(output, true);
  assert.ok(a.min.distanceTo(b.min) < 0.00025 && a.max.distanceTo(b.max) < 0.00025, name);
  assert.deepEqual(output.userData.socket, sourceNode.userData.socket, name);
  assert.deepEqual(output.userData.socket, name === "Lid" ? [0, 0.187, -0.42] : [0, 0, 0], name);
  let outline = false;
  output.traverse(n => { if (n.material?.name === "Outline") outline = true; });
  assert.ok(outline, "Lost inverted ink hull on " + name);
}
await mkdir(folder, { recursive: true });
await writeFile(dest, packed);
console.log(`${required.length} sockets and ink shells checked, ${raw.length} => ${packed.length} B`);
