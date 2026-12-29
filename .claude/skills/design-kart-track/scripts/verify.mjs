// Checks the finished files in docs/layouts, then asks the game itself whether
// it sees the same road. Run it after scripts/layout.mjs, and whenever
// src/render/course.ts has changed.
//
//   node .claude/skills/design-kart-track/scripts/verify.mjs [tokyo ...]
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { file, report } from "./report.mjs";
import { author } from "./author.mjs";
import { mirror } from "./mirror.mjs";
const read = (id) => JSON.parse(readFileSync(file(`docs/layouts/${id}.json`), "utf8"));

if (process.argv[2] === "--compare") {
  // The game picks its track once, when course.ts loads, so this runs in its own process.
  const id = process.argv[3],
    ours = mirror(read(id)),
    game = await import("../../../../src/render/course.ts"),
    lap = game.routeLength(),
    worst = { height: 0, bank: 0, width: 0, branch: 0 };
  let at = 0;
  for (let d = 0; d < lap; d += 1.5) {
    const height = Math.abs(game.elevation(d / lap) - ours.elevation(d));
    if (height > worst.height) [worst.height, at] = [height, d];
    worst.bank = Math.max(worst.bank, Math.abs((game.bank(d / lap) * 180) / Math.PI - ours.bank(d)));
    worst.width = Math.max(
      worst.width,
      Math.abs(game.edges(d / lap).left - ours.edges(d).left),
      Math.abs(game.edges(d / lap).right - ours.edges(d).right),
    );
  }
  game.forks.forEach((f, i) => {
    for (let u = 0; u <= 1; u += 0.02) {
      const p = f.point(u),
        q = ours.forks[i].at(u);
      worst.branch = Math.max(worst.branch, Math.hypot(p.x - q.x, p.z - q.z), Math.abs(p.y - ours.forks[i].height(u)));
    }
  });
  // The game snaps glide, gaps and water to its ribbon samples, so heights may
  // differ by a few decimetres at their edges.
  const same =
    Math.abs(lap - ours.lap) < 0.01 &&
    worst.height < 0.7 &&
    worst.bank < 0.1 &&
    worst.width < 0.01 &&
    worst.branch < 0.05;
  console.log(
    `  ${same ? "the game agrees" : "THE GAME SEES ANOTHER ROAD. Export the layout, or update mirror.mjs"}: length off by ${Math.abs(lap - ours.lap).toFixed(3)} m, height ${worst.height.toFixed(2)} at ${at.toFixed(0)}, bank ${worst.bank.toFixed(2)}, width ${worst.width.toFixed(2)}, branches ${worst.branch.toFixed(2)}`,
  );
  process.exit(same ? 0 : 1);
}
const names = process.argv.slice(2);
for (const id of names.length ? names : readdirSync(file("docs/layouts")).map((f) => f.replace(".json", ""))) {
  // Corner names and labels for the plots live in the track file, if there is one.
  const source = new URL(`./tracks/${id}.mjs`, import.meta.url),
    track = existsSync(source) ? (await import(source.href)).default : null;
  const problems = report(id, read(id), { ...track, corners: track ? author(track).corners : [], brief: true });
  const { status, stderr } = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--compare", id], {
    env: { ...process.env, ANTCARTS_TRACK: id },
    stdio: ["ignore", "inherit", "pipe"],
    encoding: "utf8",
  });
  if (status && stderr)
    console.log(
      "  the game could not load this track:\n" +
        stderr
          .split("\n")
          .filter((l) => !/ExperimentalWarning|--trace-warnings/.test(l))
          .slice(0, 6)
          .join("\n"),
    );
  if (problems || status) process.exitCode = 1;
}
