// Node 22.18+ exports the very same spline and lane data used in the game.
//   node scripts/map-export.mjs tokyo
import { mkdir, writeFile } from "node:fs/promises";
process.env.ANTCARTS_TRACK = process.argv[2] ?? "tokyo";
const route = await import("../src/render/course.ts");
const { trackId, flight, water, highLanding, rings, laneHeight, elevation, bank, curve, divisions, width, edges, verge } = route;
const out = "public/assets/maps";
const length = route.routeLength();
const point = (v, t, b) => ({ t, x: v.x, y: v.y, z: v.z, bank: b });
const section = (d) => Math.round((d * divisions) / length);
/** Position in ribbon samples, not rounded. */
const sample = (d) => (d * divisions) / length;
const main = route.centerline().map((p, i) => {
  const t = i / divisions,
    e = edges(t),
    v = verge(t);
  const row = point(p, t, bank(t));
  // What bends the road up at its edges beyond a flat bank, per square metre.
  row.camber = (laneHeight(t, 10) - p.y - Math.tan(row.bank) * 10) / 100;
  return Object.assign(row, { l: e.left, r: e.right, vl: v.left, vr: v.right, k: route.curvature(t) });
});
const pose = (t, lane = 0) => {
  const p = point(curve.getPointAt(t).setY(elevation(t)), t, bank(t));
  const n = curve.getTangentAt(t);
  return { ...p, x: p.x - lane * n.z, y: laneHeight(t, lane), z: p.z + lane * n.x, heading: Math.atan2(-n.x, -n.z) };
};
const data = {
  name: route.courseName,
  width,
  length,
  main,
  forks: route.forks.map((f) => ({
    name: f.name,
    side: f.side,
    cutIn: f.cutIn,
    cutOut: f.cutOut,
    length: f.length,
    half: f.half,
    alley: f.mouth !== undefined,
    laps: f.laps ?? [1, 2, 3],
    points: Array.from({ length: 97 }, (_, i) => point(f.point(i / 96), i / 96, 0)),
    bare: f.bare ? f.bare.map((metres) => (metres / f.length) * 96) : null,
    gap: f.gap ? { start: f.gap.start * 96, end: f.gap.end * 96 } : null,
  })),
  islands: route.islands.map((o) => ({ ...o, start: sample(o.start), end: sample(o.end), laps: o.laps ?? [1, 2, 3] })),
  verges: route.verges.map((v) => ({ ...v, laps: v.laps ?? [1, 2, 3] })),
  checkpoints: Array.from({ length: 12 }, (_, i) => pose(i / 12)),
  pads: route.pads.map((p) => pose(p.distance / length, p.lane)),
  hazards: route.cones.map((c) => pose(c.distance / length, c.lane)),
  ITEM_ROW: route.itemRows.map((t, i) => ({
    id: "ITEM_ROW_" + i,
    t,
    pickups: route.itemLanes(t).map((l) => pose(t, l)),
  })),
  jumps: route.gaps.map((g) => ({ ramp: section(g.start) - 8, takeoff: section(g.start), landing: section(g.end) })),
  features: route.features,
  // `at` in ribbon samples. The ramp fills the five metres before it.
  kickers: route.kickers.map((k) => ({ ...k, at: sample(k.at), length: 5, height: 0.16 * k.up, laps: k.laps ?? [1, 2, 3] })),
  currents: route.currents.map((c) => ({ ...c, start: sample(c.start), end: sample(c.end), laps: c.laps ?? [1, 2, 3] })),
};
if (route.tunnel[1]) data.train = { tunnel: route.tunnel, speed: 54, interval: 10 };
// Where the road falls away faster than a kart at full pace can follow it.
const slope = (i) => (main[(i + 1) % divisions].y - main[(i + divisions) % divisions].y) / (length / divisions);
data.drops = main.flatMap((p, i) => {
  const throwing = (j) => (slope(j) - slope(j - 1)) / (length / divisions) < -12.65 / 28 ** 2;
  const d = (i / divisions) * length;
  const special = (d > flight.ramp - 4 && d < highLanding.end) || (d > water.start - 30 && d < water.end + 4) ||
    route.gaps.some((g) => d > g.start - 4 && d < g.end + 4);
  return !special && throwing(i) && !throwing(i - 1) ? [i] : [];
});
const surfaces = { flight, water, highLanding, rings };
data.surfaces = surfaces;
data.sections = {};
for (const [category, definition] of Object.entries(surfaces)) {
  if (category === "rings") continue;
  data.sections[category] = Object.fromEntries(
    Object.entries(definition)
      .filter(([k]) => ["ramp", "start", "end", "exitRamp"].includes(k))
      .map(([k, d]) => [k, section(d)]),
  );
}
if (highLanding.raised)
  for (let i = section(flight.end); i <= section(highLanding.end); i++) main[i].upper = route.upperOffset((i * length) / divisions);
function trigger(id, a, b, left, right, low, high) {
  const mid = (a + b) * 0.5,
    center = pose(mid / length, (left + right) * 0.5);
  const stroke = [];
  for (let i = 0; i <= Math.max(1, b - a); i++) {
    const d = a + ((b - a) * i) / Math.floor(Math.max(1, b - a));
    for (const x of [left, right]) stroke.push(pose(d / length, x));
  }
  const bound = (fn) => ["x", "z"].map((axis) => fn(...stroke.map((p) => p[axis])));
  const [x0, z0] = bound(Math.min),
    [x1, z1] = bound(Math.max);
  return {
    id,
    start: a,
    end: b,
    distance: mid,
    lane: (left + right) * 0.5,
    transform: {
      position: [center.x, (low + high) * 0.5, center.z],
      rotation: [0, center.heading, 0],
      size: [right - left, high - low, b - a],
    },
    bounds: { min: [x0, low, z0], max: [x1, high, z1] },
  };
}
/** Reach of the road over an interval, so a trigger spans it everywhere. */
function span(a, b) {
  let left = 0,
    right = 0;
  for (let d = a; d <= b; d += 2) {
    const e = edges(d / length);
    left = Math.max(left, e.left);
    right = Math.max(right, e.right);
  }
  return [-left, right];
}
const triggerData = {
  trackId,
  units: "m",
  coordinates: "Three.js XYZ, Y up, distances along main centerline, lane positive right",
  length,
  width,
  surfaces,
  GLIDER_RAMP: [
    {
      ...trigger("GLIDER_RAMP_0", flight.ramp, flight.start, ...span(flight.ramp, flight.start), elevation(flight.ramp / length) - 1, elevation(flight.start / length) + 4),
      takeoff: flight.start,
      landing: flight.end,
    },
  ],
  WATER_VOLUME: [
    {
      ...trigger("WATER_VOLUME_0", water.start, water.end, ...span(water.start, water.end), water.surface - 16, water.surface),
      surface: water.surface,
      exitRamp: water.exitRamp,
    },
  ],
  UPDRAFT_RING: rings.map((r, i) => ({
    ...trigger("UPDRAFT_RING_" + i, r.distance - 1, r.distance + 1, r.lane - r.radius, r.lane + r.radius, r.height - r.radius, r.height + r.radius),
    ...r,
  })),
  ITEM_ROW: data.ITEM_ROW,
};
await mkdir(out + "/" + trackId, { recursive: true });
await writeFile(out + "/" + trackId + "/track_data.json", JSON.stringify(triggerData, null, 2) + "\n");
await writeFile(out + "/" + trackId + ".json", JSON.stringify(data, (k, v) => (typeof v === "number" ? +v.toFixed(6) : v)));
console.log(trackId, length.toFixed(1), "m,", data.forks.length, "branches,", data.drops.length, "crests");
