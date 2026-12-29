// Turns a layout (JSON with the CourseDef fields) into the module the game loads.
//   node scripts/layout.mjs docs/layouts/tokyo.json
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
const order = ["name", "points", "road", "height", "bank", "verges", "islands", "forks", "start", "chase", "flight", "water", "gaps", "pipe", "kickers", "currents", "movers", "tunnel", "pads", "coins", "hazards", "items", "features", "story"];
/** One key per line would run to thousands of lines, so rows are packed. */
function pack(list, indent) {
  const lines = [""];
  for (const item of list.map((v) => JSON.stringify(v).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", ").replace(/^\{/, "{ ").replace(/\}$/, " }"))) {
    if (lines.at(-1).length + item.length > 96) lines.push("");
    lines[lines.length - 1] += (lines.at(-1) ? " " : "") + item + ",";
  }
  return list.length ? `[\n${lines.map((l) => indent + "  " + l).join("\n")}\n${indent}]` : "[]";
}
function value(v, indent) {
  if (Array.isArray(v)) return pack(v, indent);
  if (v && typeof v === "object")
    return `{\n${Object.entries(v).map(([k, x]) => `${indent}  ${k}: ${value(x, indent + "  ")},`).join("\n")}\n${indent}}`;
  return JSON.stringify(v);
}
for (const file of process.argv.slice(2)) {
  const id = basename(file, ".json"), data = JSON.parse(readFileSync(file, "utf8"));
  const unknown = Object.keys(data).filter((k) => !order.includes(k));
  if (unknown.length) throw new Error(`${id}: unknown fields ${unknown}`);
  const body = order.filter((k) => data[k] !== undefined).map((k) => `  ${k}: ${value(data[k], "  ")},`).join("\n");
  writeFileSync(`src/render/courses/${id}.ts`, `import type { CourseDef } from "./types";\n\nexport const ${id}: CourseDef = {\n${body}\n};\n`);
  console.log(id);
}
