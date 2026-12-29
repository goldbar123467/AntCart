// Finds a drivable line for a side way. You say where it roughly leaves, where
// it roughly comes back and which corners it takes, and this shifts all of that
// a little until it is round enough, keeps off the main road and really saves
// some metres.
//
//   node fit.mjs tokyo-b1 "Serving Hatch" [reach in metres, 14] [least metres saved, 8]
//
// Prints an entry, an exit and corners to paste into the track file.
import { author, tightest, trail } from "./author.mjs";
import { branchPath, deckOf, mirror } from "./mirror.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
process.env.NOFIT = "1";
const [id, name, reach = 14, least = 8] = process.argv.slice(2);
const store = new URL(`./tracks/${id}.fit.json`, import.meta.url);
if (!name) {
  // All of them, side by side.
  const { forks } = author((await import(new URL(`./tracks/${id}.mjs`, import.meta.url).href)).default).def;
  const runs = forks.map((f) => new Promise((done) => execFile(process.execPath, [process.argv[1], id, f.name, "12", "10"], (_, out, err) => done(out + err))));
  const found = {};
  for (const out of await Promise.all(runs)) {
    console.log(out.split("\n").filter((l) => l.includes(": cost")).join("\n") || out);
    const line = out.split("\n").find((l) => l.startsWith("FIT "));
    if (line) Object.assign(found, JSON.parse(line.slice(4)));
  }
  writeFileSync(store, JSON.stringify(found, null, 1));
  process.exit();
}
const track = (await import(new URL(`./tracks/${id}.mjs`, import.meta.url).href)).default;
let poly;
const drawn = author({ ...track, build(p) {
  const d = track.build(p);
  poly = d.forks.find((f) => f.name === name).poly;
  return { ...d, forks: d.forks.filter((f) => f.name === name) };
} }).def;
const halfDeck = deckOf(drawn.forks[0]);
const road = mirror(drawn), { curve, lap } = road, fork = drawn.forks[0], side = fork.side < 0 ? "left" : "right";
const stations = Array.from({ length: Math.round(lap / 3) }, (_, i) => {
  const d = i * 3, p = road.point(d), t = road.tangent(d), e = road.edges(d);
  return { d, x: p.x, z: p.z, tx: t.x, tz: t.z, left: e.left, right: e.right, y: road.elevation(d) };
});
const bends = (d) => Math.max(...[-10, -5, 0, 5, 10].map((o) => Math.abs(road.curvature(d + o))));
function judge(f, corners) {
  f.via = trail({ ...f, poly: corners }, curve, lap, 8, 1);
  if (f.via.some((v) => !v.every(Number.isFinite))) return { cost: 1e9 };
  const path = branchPath(f, curve, lap), length = path.getLength(), radius = tightest(path), saved = f.exit - f.entry - length;
  let cost = Math.max(0, 10.5 - radius) * 40 + Math.max(0, least - saved) * 6 + Math.max(0, saved - 85) * 6 + 60 * (bends(f.entry) + bends(f.exit));
  let touch = Infinity;
  const n = Math.ceil(length / 4);
  for (let i = 0; i <= n; i++) {
    const p = path.getPointAt(i / n), m = (i / n) * length, y = fork.rise ? road.forks[0].height(i / n) : 0;
    for (const [, x, z, r] of track.props ?? []) cost += Math.max(0, r + halfDeck + 1 - Math.hypot(p.x - x, p.z - z)) * 8;
    for (const s of stations) {
      const dx = p.x - s.x, dz = p.z - s.z, away = Math.hypot(dx, dz);
      if (away > 26 || Math.abs(y - s.y) >= 7.2) continue;
      if (y - s.y > 2.5 && Math.min(m, length - m) > 14) { const lane0 = dz * s.tx - dx * s.tz; cost += Math.max(0, 0.6 - (away - (lane0 < 0 ? s.left : s.right) - halfDeck)) * 3; }
      const near = Math.min(Math.abs(s.d - f.entry), Math.abs(s.d - f.exit)) < 72 && Math.min(m, length - m) < 64;
      const lane = dz * s.tx - dx * s.tz, clear = away - (lane < 0 ? s.left : s.right) - halfDeck;
      const wanted = Math.min(3.4, Math.max(0, (Math.min(m, length - m) - 20) * 0.2));
      if (clear < wanted) cost += (wanted - clear) * (near ? 0.6 : 4);
      if (!near) touch = Math.min(touch, clear);
    }
  }
  return { cost, radius, saved, length, touch };
}
let best = { f: { ...fork }, corners: poly.map((c) => [...c]) };
Object.assign(best, judge(best.f, best.corners));
let state = 7;
const random = () => ((state = (state * 16807) % 2147483647) / 2147483647) * 2 - 1;
const first = best;
let winner = best;
for (let i = 0; i < 12000; i++) {
  if (i % 3000 === 0) best = first;
  const size = reach * (1 - (i % 3000) / 3000) * (0.4 + 0.2 * Math.floor(i / 3000)) + 0.4, f = { ...best.f }, corners = best.corners.map((c) => [...c]);
  if (random() > 0) f.entry = Math.min(first.f.entry + +reach, Math.max(first.f.entry - reach, f.entry + random() * size));
  if (random() > 0) f.exit = Math.min(first.f.exit + +reach, Math.max(first.f.exit - reach, f.exit + random() * size));
  for (const c of corners) {
    if (random() > 0.2) continue;
    for (let k = 0; k < c.length - 1; k++) if (typeof c[k] === "number") c[k] += random() * size;
    c[c.length - 1] = Math.min(34, Math.max(9.5, c.at(-1) + random() * 5));
    if (typeof c[0] === "string") c[1] = Math.max(10, c[1]);
  }
  const r = judge(f, corners);
  if (r.cost < best.cost) best = { f, corners, ...r };
  if (best.cost < winner.cost) winner = best;
}
best = winner;
const r1 = (v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v);
console.log(`${name}: cost ${first.cost.toFixed(0)} to ${best.cost.toFixed(1)}, radius ${best.radius.toFixed(1)}, saves ${best.saved.toFixed(0)} of ${(best.f.exit - best.f.entry).toFixed(0)} m, room ${best.touch.toFixed(1)}`);
console.log(`  entry ${r1(best.f.entry)} (${r1(best.f.entry - first.f.entry)}), exit ${r1(best.f.exit)} (${r1(best.f.exit - first.f.exit)}), poly ${JSON.stringify(best.corners.map((c) => c.map(r1)))}`);
console.log("FIT " + JSON.stringify({ [name]: { entry: r1(best.f.entry), exit: r1(best.f.exit), poly: best.corners.map((c) => c.map(r1)) } }));
