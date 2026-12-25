// Node 22.18+ exports the very same spline and lane data used in the game.
import { mkdir, writeFile } from "node:fs/promises";
process.env.ANTCARTS_TRACK = process.argv[2] ?? "tokyo";
const {
  trackId,
  itemRows,
  jumps,
  pipeAt,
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
  const p =
    trackId === "tokyo"
      ? main[Math.round(t * divisions) % divisions]
      : point(curve.getPointAt(t).setY(elevation(t)), t, bank(t));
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
if (trackId !== "tokyo") {
  data.ITEM_ROW = itemRows.map((t, i) => ({
    id: "ITEM_ROW_" + i,
    t,
    pickups: [-9, -6, -3, 0, 3, 6, 9].map((l) => pose(t, l)),
  }));
  data.jumps = jumps.map((i) => ({ ramp: i - 9, takeoff: i, landing: i + 11 }));
  if (trackId === "metro") data.train = { tunnel, speed: 54, interval: 10 };
}
await writeFile(
  out + "/" + trackId + ".json",
  JSON.stringify(data, (k, v) => (typeof v === "number" ? +v.toFixed(6) : v)),
);
console.log(length, cutIn, cutOut);
