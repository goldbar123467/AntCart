// Prints what the checks found and leaves the numbers for plot.py.
import { streets } from "./mirror.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { boosted, check, cruise } from "./rules.mjs";
import { drive } from "./driver.mjs";
import { shape } from "./shape.mjs";
/** The repository, wherever this skill is run from. */
export const root = new URL("../../../../", import.meta.url);
export const file = (path) => fileURLToPath(new URL(path, root));
/** Ignored by git. Plots and their data go here. */
export const outDir = "test-results/track-design";
export const circuits = ["tokyo", "roof", "metro", "yuzu", "onsen", "press", "ice", "loom", "tilt", "maki"];
const m0 = (v) => v.toFixed(0),
  m1 = (v) => v.toFixed(1);

/** Returns the number of problems. `extra` carries what only an author's track
 * file knows: corner names, plot labels and rough set pieces. */
export function report(id, def, { warnings = [], corners = [], labels = {}, props = [], brief = false } = {}) {
  const c = check(def),
    first = drive(def, 1),
    last = drive(def, 3),
    { lap } = c.road;
  const asking = first.corners.filter((q) => q.asks === "drift" || q.asks === "brake").length,
    problems = [...warnings, ...c.problems];
  console.log(`\n== ${id}, ${def.name}: ${m0(lap)} m`);
  console.log(
    `  model lap ${m1(first.time)} s clean, ${m1(first.boostedTime)} s with boosts, lap 3 ${m1(last.time)} s clean`,
  );
  console.log(
    `  ${first.corners.length} corners, ${asking} ask for a drift or the brake. Tightest radius ${m1(c.tightest.radius)} m at ${m0(c.tightest.d)}. ${m0(c.comfortable * 100)}% of the lap is ${streets(def) ? "8-12" : "14-20"} m wide.`,
  );
  console.log(
    `  longest wait for something to do: ${m1(first.quiet.metres / cruise)} s from ${m0(first.quiet.from)} m. ${first.choices} choices on lap 1.`,
  );
  const q = shape(def);
  console.log(
    `  shape: ${q.corners.length} bends of 25 degrees or more (${q.corners.join(" ")}), ${q.uturns} hairpins, ${(q.turning * 100).toFixed(0)}% change side, ${(q.bending * 100).toFixed(0)}% bends, longest straight ${q.longest.toFixed(0)} m from ${q.from.toFixed(0)}, width ${q.width.map(m0).join("-")}, height ${q.height.map(m0).join(" to ")}`,
  );
  problems.forEach((p) => console.log("  PROBLEM " + p));
  if (!problems.length) console.log("  every rule is kept");
  if (!brief) {
    c.notes.forEach((n) => console.log("  note: " + n));
    if (corners.length)
      console.log(
        "  corners you drew, in/peak/out: " +
          corners.map((q) => `${q.name} ${m0(q.in)}/${m0(q.mid)}/${m0(q.out)}`).join(", "),
      );
    console.log(
      "  corners as driven: " +
        first.corners
          .map(
            (q) =>
              `${q.side} at ${m0(q.at)} (${m0(q.radius)} m, ${m0(Math.abs(q.turn))} degrees, ${q.asks}, ${m0(q.slowest)} m/s)`,
          )
          .join(", "),
    );
    for (const b of c.branches) {
      const jumps = b.jumps.map((j) => `${m1(j.time)} s at ${m0(j.from)}`).join(", ") || "none";
      console.log(
        `  branch ${b.name}, ${b.side < 0 ? "left" : "right"} ${m0(b.entry)}-${m0(b.exit)}, laps ${b.laps ?? "1,2,3"}: ${m0(b.length)} m instead of ${m0(b.main)}, saves ${m0(b.saved)}. Radius ${m1(b.tightest.radius)}, steepest ${m0(b.steepest * 100)}%, jumps ${jumps}${b.gap ? ", a gap" : ""}`,
      );
    }
    const list = (jumps) =>
      jumps.map((j) => `${m0(j.from)}-${m0(j.to)} (${m1(j.time)} s, ${m1(j.peak)} m up)`).join(", ") || "none";
    console.log(`  natural jumps at ${cruise} m/s: ${list(c.jumps)}`);
    console.log(`  natural jumps at ${boosted} m/s: ${list(c.boostedJumps)}`);
  }
  mkdirSync(file(outDir), { recursive: true });
  writeFileSync(
    file(`${outDir}/${id}.json`),
    JSON.stringify({
      id,
      def,
      lap,
      corners,
      labels,
      props,
      asking,
      problems: problems.length,
      time: first.time,
      driven: first.corners.length,
      line: first.line,
      speed: Array.from(first.speed),
      pace: first.h,
      stations: c.stations.map((s) => ({
        d: s.d,
        x: s.p.x,
        z: s.p.z,
        nx: -s.t.z,
        nz: s.t.x,
        left: s.left,
        right: s.right,
        vergeLeft: s.vergeLeft,
        vergeRight: s.vergeRight,
        y: s.y,
      })),
      branches: c.branches.map((b) => ({
        name: b.name,
        laps: b.laps,
        entry: b.entry,
        exit: b.exit,
        places: b.places.map((p) => [p.x, p.z, p.y]),
      })),
    }),
  );
  return problems.length;
}

const fields = [
  "name",
  "points",
  "road",
  "height",
  "bank",
  "verges",
  "islands",
  "forks",
  "flight",
  "water",
  "gaps",
  "pipe",
  "kickers",
  "currents",
  "movers",
  "tunnel",
  "pads",
  "coins",
  "hazards",
  "items",
  "features",
  "story",
];
/** Layout JSON with short rows packed, so a change shows up as a small diff. */
export function format(def) {
  const inline = (v) => {
    if (Array.isArray(v)) return `[${v.map(inline).join(", ")}]`;
    if (v && typeof v === "object")
      return `{${Object.entries(v)
        .map(([k, x]) => `"${k}": ${inline(x)}`)
        .join(", ")}}`;
    return JSON.stringify(v);
  };
  const packed = (list) => {
    const rows = ["   "];
    list.forEach((v, i) => {
      const text = ` ${inline(v)}${i < list.length - 1 ? "," : ""}`;
      if (rows.at(-1).length + text.length > 108) rows.push("   ");
      rows[rows.length - 1] += text;
    });
    return `[\n${rows.join("\n")}\n  ]`;
  };
  const value = (v) => {
    if (!Array.isArray(v)) return inline(v);
    if (!v.length) return "[]";
    const objects = typeof v[0] === "object" && !Array.isArray(v[0]);
    return objects ? `[\n${v.map((x) => "    " + inline(x)).join(",\n")}\n  ]` : packed(v);
  };
  const unknown = Object.keys(def).filter((k) => !fields.includes(k));
  if (unknown.length) throw new Error(`unknown layout fields: ${unknown}`);
  return `{\n${fields
    .filter((k) => def[k] !== undefined)
    .map((k) => `  "${k}": ${value(def[k])}`)
    .join(",\n")}\n}\n`;
}
