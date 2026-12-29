// Where the bytes of a road mesh go, largest channel first.
//   node .claude/skills/build-kart-map/scripts/glb-size.mjs public/assets/maps/tokyo.glb [rows]
import { readFileSync } from "node:fs";
const LIMIT = 350 * 1024;
const files = process.argv.slice(2).filter((a) => a.endsWith(".glb"));
const rows = Number(process.argv.at(-1)) || 0;
if (!files.length) throw new Error("Name a .glb file");
for (const file of files) {
  const data = readFileSync(file),
    json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)));
  const counted = new Set();
  const bytes = (accessor) => {
    const view = json.accessors[accessor].bufferView;
    if (view === undefined || counted.has(view)) return 0;
    counted.add(view);
    const { byteLength, extensions } = json.bufferViews[view];
    return extensions?.EXT_meshopt_compression?.byteLength ?? byteLength;
  };
  const table = json.meshes.map((mesh) => {
    const [p] = mesh.primitives;
    return {
      name: mesh.name,
      triangles: json.accessors[p.indices].count / 3,
      kb: Object.values(p.attributes).reduce((sum, a) => sum + bytes(a), 0) / 1024,
    };
  });
  const sum = (list) => list.reduce((n, m) => n + m.triangles, 0);
  const solid = table.filter((m) => m.name.startsWith("Collision"));
  const over = data.length > LIMIT ? "  OVER THE 350 KB LIMIT" : "";
  console.log(`${file}: ${Math.round(data.length / 1024)} KB, ${sum(table) - sum(solid)} triangles drawn, ${sum(solid)} for collision${over}`);
  for (const m of table.sort((a, b) => b.kb - a.kb).slice(0, rows)) console.log(`  ${m.name.padEnd(24)} ${String(m.triangles).padStart(6)} triangles ${m.kb.toFixed(1).padStart(6)} KB`);
}
