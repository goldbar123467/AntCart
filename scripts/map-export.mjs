// Node 22.18+ exports the very same spline and lane data used in the game.
import { mkdir, writeFile } from "node:fs/promises";
import {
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
} from "../src/render/course.ts";
const out = "public/assets/maps";
await mkdir(out, { recursive: true });
const length = routeLength();
const point = (v, t, b) => ({ t, x: v.x, y: v.y, z: v.z, bank: b });
const main = centerline().map((p, i) => point(p, i / divisions, bank(i / divisions)));
const service = Array.from({ length: 97 }, (_, i) => point(shortcutPoint(i / 96), i / 96, 0));
const pose = (t, lane = 0) => {
  const p = main[Math.round(t * divisions) % divisions];
  const n = curve.getTangentAt(t);
  return {
    ...p,
    x: p.x - lane * n.z,
    y: p.y + lane * Math.tan(p.bank),
    z: p.z + lane * n.x,
    heading: Math.atan2(-n.x, -n.z),
  };
};
const data = {
  name: "Midnight Underpass",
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
await writeFile(
  out + "/tokyo.json",
  JSON.stringify(data, (k, v) => (typeof v === "number" ? +v.toFixed(6) : v)),
);
console.log(length, cutIn, cutOut);
