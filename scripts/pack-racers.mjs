// Input is a fresh Meshopt export from the Blender foundry. Keep quantized
// vertex/index data intact, move only the six PNGs into a shared UV atlas.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import assert from "node:assert/strict";
const [sourceDir, encoder, tmp] = process.argv.slice(2);
if (!tmp) throw Error("Supply Meshopt GLB folder, basisu executable and temporary directory");
const dest = "public/assets/karts";
mkdirSync(tmp, { recursive: true });
function compress(file, name) {
  const out = resolve(tmp, name + ".ktx2");
  execFileSync(encoder, [
    "-ktx2",
    "-uastc",
    "-uastc_level",
    "2",
    "-uastc_rdo_l",
    "0.55",
    "-mipmap",
    "-max_threads",
    "4",
    "-file",
    resolve(file),
    "-output_file",
    out,
  ]);
  return readFileSync(out);
}
const align = (n) => (n + 7) & ~7;
for (const name of ["foundry", "roadster"]) {
  const file = join(sourceDir, name + ".glb");
  if (!existsSync(file) && name === "roadster") continue;
  const glb = readFileSync(file);
  const jsonEnd = 20 + glb.readUInt32LE(12);
  const doc = JSON.parse(glb.toString("utf8", 20, jsonEnd));
  const bin = glb.subarray(jsonEnd + 8);
  const count = doc.images.length;
  assert.equal(count, 6);
  assert(doc.images.every((i, j) => i.bufferView === j && i.mimeType === "image/png"));
  const views = doc.bufferViews.slice(count);
  assert(views.every((v) => v.extensions.EXT_meshopt_compression.buffer === 0 && v.buffer === 1));
  const oldSize = Math.min(...views.map((v) => v.extensions.EXT_meshopt_compression.byteOffset));
  const pngs = {};
  for (const item of doc.images) {
    const { byteOffset: start, byteLength: size } = doc.bufferViews[item.bufferView];
    pngs[item.name] = bin.subarray(start, start + size);
  }
  const chunks = [];
  let size = 0;
  if (name === "foundry") {
    const tiles = ["Iris", "Axle", "Vents", "Badge", "Rubber", "Wing"];
    for (const side of [320, 512]) {
      const layers = await Promise.all(
        tiles.map(async (tile, i) => ({
          left: (i % 3) * side,
          top: Math.floor(i / 3) * side,
          input: await sharp(pngs[tile]).resize(side, side).png().toBuffer(),
        })),
      );
      const atlas = "livery-" + (side === 320 ? "mobile" : "desktop");
      const path = join(tmp, atlas + ".png");
      await sharp({ create: { width: 3 * side, height: 2 * side, channels: 4, background: "#000" } })
        .composite(layers)
        .png()
        .toFile(path);
      writeFileSync(join(dest, atlas + ".ktx2"), compress(path, atlas));
    }
    for (const m of doc.materials) if (m.pbrMetallicRoughness) delete m.pbrMetallicRoughness.baseColorTexture;
    doc.bufferViews = views;
    for (const a of doc.accessors) {
      assert(a.bufferView >= count);
      a.bufferView -= count;
    }
    for (const k of ["images", "textures", "samplers"]) delete doc[k];
    doc.asset.extras = { atlases: ["livery-mobile.ktx2", "livery-desktop.ktx2"], tiles };
  } else {
    // Keep the historic standalone model portable.
    doc.extensionsRequired.push("KHR_texture_basisu");
    doc.extensionsUsed.push("KHR_texture_basisu");
    for (const i of doc.images) {
      const path = join(tmp, i.name + ".png");
      writeFileSync(path, pngs[i.name]);
      const k = compress(path, i.name);
      i.mimeType = "image/ktx2";
      Object.assign(doc.bufferViews[i.bufferView], { byteLength: k.length, byteOffset: size });
      size += align(k.length);
      chunks.push(k, Buffer.alloc(align(k.length) - k.length));
    }
    for (const t of doc.textures) {
      t.extensions = { KHR_texture_basisu: { source: t.source } };
      delete t.source;
    }
  }
  for (const v of views) v.extensions.EXT_meshopt_compression.byteOffset += size - oldSize;
  doc.buffers[0].byteLength += size - oldSize;
  const data = Buffer.concat([...chunks, bin.subarray(oldSize)]);
  const json = Buffer.from(JSON.stringify(doc));
  const head = Buffer.alloc(20 + align(json.length) + 8, 32);
  glb.copy(head, 0, 0, 20);
  head.writeUInt32LE(head.length + data.length, 8);
  head.writeUInt32LE(align(json.length), 12);
  json.copy(head, 20);
  head.writeUInt32LE(data.length, head.length - 8);
  head.writeUInt32LE(0x004e4942, head.length - 4);
  writeFileSync(join(dest, name + ".glb"), Buffer.concat([head, data]));
}
