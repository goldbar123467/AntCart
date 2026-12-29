// Builds a layout from its track file, checks it and writes it when it is sound.
//
//   node .claude/skills/design-kart-track/scripts/design.mjs tokyo           look only
//   node .claude/skills/design-kart-track/scripts/design.mjs tokyo --write   write docs/layouts/tokyo.json
//   ... --same     compare with the layout on disk, field by field
//   ... --brief    the short report
// Without a name it does every track in tracks/. Needs `npm ci` and Node 22.18+.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { author } from "./author.mjs";
import { circuits, file, format, report } from "./report.mjs";
const flags = process.argv.slice(2).filter((a) => a.startsWith("--")),
  names = process.argv.slice(2).filter((a) => !a.startsWith("--")),
  source = (id) => new URL(`./tracks/${id}.mjs`, import.meta.url);
for (const id of names.length ? names : circuits.filter((id) => existsSync(source(id)))) {
  const track = (await import(source(id).href)).default,
    { def, warnings, corners } = author(track),
    target = file(`docs/layouts/${id}.json`);
  const problems = report(id, def, { ...track, warnings, corners, brief: flags.includes("--brief") });
  if (flags.includes("--same")) {
    const old = existsSync(target) ? JSON.parse(readFileSync(target, "utf8")) : {},
      changed = [...new Set([...Object.keys(def), ...Object.keys(old)])].filter(
        (k) => JSON.stringify(def[k]) !== JSON.stringify(old[k]),
      );
    console.log(
      changed.length
        ? `  differs from docs/layouts/${id}.json in: ${changed.join(", ")}`
        : `  identical to docs/layouts/${id}.json`,
    );
  }
  if (!flags.includes("--write")) continue;
  if (problems) {
    console.log("  not written, please solve the problems first");
    process.exitCode = 1;
  } else {
    writeFileSync(target, format(def));
    console.log(`  wrote docs/layouts/${id}.json`);
  }
}
