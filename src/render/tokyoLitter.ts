import type * as T from "three";
import { startClock } from "../game/startClock";
import { curve, edges, forks, gaps, laneHeight, mouthAt, routeLength } from "./course";
import type { Landmark } from "./street/plan";
import { coats, kitten, type Kitten } from "./tokyoKittens";

// Where the giant cat's children live in Midnight Tokyo. All places are read
// from the road, so they follow when a corner moves.

const lap = routeLength();
const mod = (a: number, b: number) => ((a % b) + b) % b;
/** A place beside the main road: metres along the lap, lane, metres up. */
function beside(d: number, lane: number, up = 0) {
  const t = mod(d, lap) / lap,
    p = curve.getPointAt(t),
    f = curve.getTangentAt(t);
  return { x: p.x - f.z * lane, y: laneHeight(t, 0) + up, z: p.z + f.x * lane, ahead: Math.atan2(f.x, f.z) };
}
const wide = (d: number, side: -1 | 1) => edges(mod(d, lap) / lap)[side < 0 ? "left" : "right"];

/** Everybody's name, coat, habit and place. `from` and `to` are the metres of
 * the lap from which one sees them. */
function litter() {
  const list: (Kitten & { from: number; to: number; clear: number })[] = [];
  const add = (k: Kitten, from: number, to: number, clear: number) => list.push({ ...k, from, to, clear });

  // Bun stands before its mother's mouth and says whether you may come in. Its
  // feet are at the far edge of the garden, so one can drive past.
  const way = forks.find((f) => f.gate);
  if (way?.gate) {
    const p = way.point((way.gate.at ?? 42) / way.length);
    let ground = -Infinity,
      least = Infinity;
    for (let d = way.cutIn * lap; d < way.cutIn * lap + 60; d += 1) {
      const q = curve.getPointAt(d / lap),
        far = Math.hypot(q.x - p.x, q.z - p.z);
      if (far < least) [least, ground] = [far, laneHeight(d / lap, 0)];
    }
    add({ name: "Bun", coat: coats.sesame, habit: "guard", x: p.x + 1.9, y: ground, z: p.z, yaw: -Math.PI / 2, size: 0.7, aside: -11 }, 60, 175, 0);
  }

  // Smoke keeps watch over the hill from a water tank.
  const smoke = beside(330, 0);
  add({ name: "Smoke", coat: coats.smoke, habit: "watch", x: -55, y: smoke.y + 9.5, z: -105, yaw: Math.PI / 2, size: 1.1, legs: 16 }, 285, 360, 6);

  // Toffee sleeps on the gate over the high street. The paws hang low, but not
  // as low as a camera.
  const nap = 461,
    toffee = beside(nap, (wide(nap, 1) - wide(nap, -1)) / 2, 10.4);
  add({ name: "Toffee", coat: coats.toffee, habit: "doze", ...toffee, yaw: toffee.ahead + Math.PI, size: 1.25, gate: { half: Math.max(wide(nap, 1), wide(nap, -1)) + 1.8, high: 10.4 } }, 400, 455, 0);

  // Mochi sits in a cup of noodles at the big crossing and has a good time.
  const mochi = beside(1204, -(wide(1204, -1) + 6));
  add({ name: "Mochi", coat: coats.calico, habit: "cup", ...mochi, yaw: mochi.ahead + Math.PI * 0.82, size: 1.15 }, 1150, 1200, 5.5);

  // Tiger bats at whoever comes round the corner of the karaoke street.
  const tiger = beside(1442, -(wide(1442, -1) + 4.4));
  add({ name: "Tiger", coat: coats.ginger, habit: "bat", ...tiger, yaw: tiger.ahead + Math.PI * 0.64, size: 0.85 }, 1405, 1440, 4);

  // Soot waits under the hole in the car park and reaches for everybody who
  // flies over. The hands stay below their wheels.
  const hole = gaps.at(-1);
  if (hole) {
    const soot = beside((hole.start + hole.end) / 2, 0),
      low = Math.min(beside(hole.start, 0).y, beside(hole.end, 0).y);
    add({ name: "Soot", coat: coats.soot, habit: "leap", ...soot, y: low - 15.4, yaw: soot.ahead + Math.PI, size: 1 }, hole.start - 60, hole.end, 0);
  }

  // Lucky is stuck in the lift, does not mind at all, and waves.
  const lift = forks.find((f) => f.trick);
  if (lift) {
    let [x, y, z, n] = [0, 0, 0, 0];
    for (let m = 75; m < Math.min(lift.length, 195); m += 3, n++) {
      const p = lift.point(m / lift.length);
      [x, y, z] = [x + p.x, y + p.y, z + p.z];
    }
    add({ name: "Lucky", coat: coats.mochi, habit: "wave", x: x / n, y: y / n - 2.2, z: z / n, yaw: Math.PI, size: 0.62, cabin: true }, 0, 0, 0);
  }
  return list;
}
const all = litter();
/** Where the city has to leave room for them. */
export const kittenLandmarks: Landmark[] = all
  .filter((k) => k.clear)
  .map(({ x, y, z, from, to, clear, size }) => ({ x, z, clear, half: 3.4 * size, views: [{ from, to, low: y + 1 }] }));

export function kittens(scene: T.Scene) {
  const acts = all.map((k) => kitten(scene, k));
  return (dt: number, time: number) => {
    // After the race nobody has to be stopped any more, and Bun makes room for
    // the supper.
    const open = startClock.over >= 0 ? 1.8 : mouthAt(time).open;
    // Nobody sees what a kitten does two streets away.
    const { x, z } = startClock.kart;
    acts.forEach((act, i) => {
      const seen = Math.hypot(all[i].x - x, all[i].z - z) < 190;
      if (seen || !dt) act(dt, startClock, open);
    });
  };
}
