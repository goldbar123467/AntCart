// Tells you where a lap distance lies in the world. Handy for placing scenery.
//
//   node .claude/skills/design-kart-track/scripts/where.mjs tokyo 0 308 562 "Cat Flap@0.5"
import { readFileSync } from "node:fs";
import { file } from "./report.mjs";
import { mirror } from "./mirror.mjs";
const [id, ...questions] = process.argv.slice(2);
if (!id) throw new Error("name a track first, then lap metres or Branch@0..1");
const road = mirror(JSON.parse(readFileSync(file(`docs/layouts/${id}.json`), "utf8")));
for (const q of questions) {
  const [name, share] = q.split("@");
  if (share !== undefined) {
    const fork = road.forks.find((f) => f.name.toLowerCase().startsWith(name.toLowerCase()));
    if (!fork) throw new Error(`${id} has no branch called ${name}, only ${road.forks.map((f) => f.name).join(", ")}`);
    const p = fork.at(+share);
    console.log(
      `${fork.name} at ${share}: x ${p.x.toFixed(0)}, z ${p.z.toFixed(0)}, y ${fork.height(+share).toFixed(1)}, ${(share * fork.length).toFixed(0)} m along`,
    );
    continue;
  }
  const d = +q,
    p = road.point(d),
    t = road.tangent(d),
    { left, right } = road.edges(d);
  console.log(
    `${d} m: x ${p.x.toFixed(0)}, z ${p.z.toFixed(0)}, y ${road.elevation(d).toFixed(1)}, heading ${((Math.atan2(t.z, t.x) * 180) / Math.PI).toFixed(0)} degrees (0 = +X, 90 = +Z), road ${left.toFixed(1)} left and ${right.toFixed(1)} right, bank ${road.bank(d).toFixed(1)}`,
  );
}
