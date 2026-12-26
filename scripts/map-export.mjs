// Node 22.18+ exports the very same spline and lane data used in the game.
import { mkdir, writeFile } from "node:fs/promises";
process.env.ANTCARTS_TRACK = process.argv[2] ?? "tokyo";
const {
  trackId,
  itemRows,
  jumps,
  flight,
  water,
  highLanding,
  rings,
  upperOffset,
  tunnel,
  laneHeight,
  elevation,
  centerline,
  bank,
  shortcutPoint,
  routeLength,
  curve,
  cutIn,
  cutOut,
  padDistances,
  padLanes,
  hazards,
  width,
  divisions,
} = await import("../src/render/course.ts");
const out = "public/assets/maps";
await mkdir(out, { recursive: true });
const length = routeLength();
const point = (v, t, b) => ({ t, x: v.x, y: v.y, z: v.z, bank: b });
const main = centerline().map((p, i) => point(p, i / divisions, bank(i / divisions)));
const service = Array.from({ length: 97 }, (_, i) => point(shortcutPoint(i / 96), i / 96, 0));
if (trackId !== "tokyo")
  for (const p of main)
    p.camber = (laneHeight(p.t, width / 2) - p.y - (Math.tan(p.bank) * width) / 2) / (width / 2) ** 2;
const pose = (t, lane = 0) => {
  const p = point(curve.getPointAt(t).setY(elevation(t)), t, bank(t));
  const n = curve.getTangentAt(t);
  return {
    ...p,
    x: p.x - lane * n.z,
    y: trackId === "tokyo" ? p.y + lane * Math.tan(p.bank) : laneHeight(t, lane),
    z: p.z + lane * n.x,
    heading: Math.atan2(-n.x, -n.z),
  };
};
const data = {
  name: {
    maki: "Maki Switch",
    tilt: "Riptide Tilt",
    loom: "Spindle Riot",
    ice: "Syrup Avalanche",
    press: "Misprint Mile",
    onsen: "Koi Kiln Springs",
    yuzu: "Yuzu Breakwater",
    tokyo: "Midnight Underpass",
    roof: "Neon Rooftop Overpass",
    metro: "Underground Metro & Drainage Driftway",
  }[trackId],
  width,
  length,
  cutIn,
  cutOut,
  main,
  service,
  checkpoints: Array.from({ length: 12 }, (_, i) => pose(i / 12)),
  pads: padDistances(length).map((d, i) => pose(d / length, padLanes[i])),
  hazards: hazards(length).map((x) => pose(x.distance / length, x.lane)),
};
{
  data.ITEM_ROW = itemRows.map((t, i) => ({
    id: "ITEM_ROW_" + i,
    t,
    pickups: [-9, -6, -3, 0, 3, 6, 9].map((l) => pose(t, l)),
  }));
  data.jumps = jumps.map((i) => ({ ramp: i - 9, takeoff: i, landing: i + 11 }));
  if (trackId === "metro") data.train = { tunnel, speed: 54, interval: 10 };
}
const section = (d) => Math.round((d * divisions) / length);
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
for (let i = section(flight.end); i <= section(highLanding.end); i++)
  main[i].upper = upperOffset((i * length) / divisions);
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
const triggerData = {
  trackId,
  units: "m",
  coordinates: "Three.js XYZ, Y up, distances along main centerline, lane positive right",
  length,
  width,
  surfaces,
  GLIDER_RAMP: [
    {
      ...trigger(
        "GLIDER_RAMP_0",
        flight.ramp,
        flight.start,
        -width / 2,
        width / 2,
        elevation(flight.ramp / length) - 1,
        elevation(flight.start / length) + 4,
      ),
      takeoff: flight.start,
      landing: flight.end,
    },
  ],
  WATER_VOLUME: [
    {
      ...trigger(
        "WATER_VOLUME_0",
        water.start,
        water.end,
        -width / 2,
        width / 2,
        water.surface - 16,
        water.surface,
      ),
      surface: water.surface,
      exitRamp: water.exitRamp,
    },
  ],
  UPDRAFT_RING: rings.map((r, i) => ({
    ...trigger(
      "UPDRAFT_RING_" + i,
      r.distance - 1,
      r.distance + 1,
      r.lane - r.radius,
      r.lane + r.radius,
      r.height - r.radius,
      r.height + r.radius,
    ),
    ...r,
  })),
  ITEM_ROW: data.ITEM_ROW,
};
await mkdir(out + "/" + trackId, { recursive: true });
await writeFile(out + "/" + trackId + "/track_data.json", JSON.stringify(triggerData, null, 2) + "\n");
await writeFile(
  out + "/" + trackId + ".json",
  JSON.stringify(data, (k, v) => (typeof v === "number" ? +v.toFixed(6) : v)),
);
console.log(length, cutIn, cutOut);
