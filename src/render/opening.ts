import { CatmullRomCurve3, Vector3 } from "three";
import type { TrackId } from "./courses/index.ts";

/** A look around before the count. A few short camera moves that tell what
 * tonight is about. Whoever plays the camera asks `openingAt` once per picture
 * and may stop at any moment. */
type Point = readonly [x: number, y: number, z: number];
export interface Shot {
  seconds: number;
  /** Where the camera flies and what it looks at, both as smooth curves. */
  eye: readonly Point[];
  aim: readonly Point[];
  /** Vertical angle in degrees, and the one for an upright phone. */
  fov: number;
  tall: number;
}

export const openings: Partial<Record<TrackId, readonly Shot[]>> = {
  // Last Order: somebody is hungry, dinner has to travel, and you will carry it.
  tokyo: [
    // The giant lucky cat, fast asleep. We come close enough to feel small.
    {
      seconds: 1.8,
      eye: [[25, 44, -80], [33, 49, -89], [38, 53, -100]],
      aim: [[47, 48, -141], [47, 52, -141], [47, 55, -141]],
      fov: 46,
      tall: 64,
    },
    // Low over the soup, off the end of the spoon and high over the start
    // straight. The road folds over itself, and there is the grid.
    {
      seconds: 2.6,
      eye: [[66, 7, 136], [42, 6, 122], [20, 9, 94], [14, 17, 58], [16, 25, 32], [22, 30, 17], [27, 31, 11]],
      aim: [[28, 2, 116], [16, 6, 92], [13, 9, 56], [6, 10, 22], [-20, 7, 6], [-58, 3, 2], [-90, 2, 0]],
      fov: 60,
      tall: 76,
    },
    // Along the faces on the grid, round the last kart and in behind you.
    {
      seconds: 2,
      eye: [[-90.5, 1.7, -8.6], [-91, 1.6, -1], [-93, 1.9, 7], [-103, 3, 10.4], [-113.5, 4, 6], [-117.1, 4.3, 0]],
      aim: [[-99.5, 1.1, -7.2], [-100, 1.1, 0.4], [-101, 1.1, 5], [-108, 1.2, 1.4], [-108, 1.5, 0], [-98, 1.4, 0]],
      fov: 52,
      tall: 68,
    },
  ],
};
export const openingSeconds = (shots: readonly Shot[]) => shots.reduce((sum, s) => sum + s.seconds, 0);

const curves = new Map<readonly Point[], CatmullRomCurve3>();
function along(points: readonly Point[], u: number, out: Vector3) {
  let curve = curves.get(points);
  if (!curve) curves.set(points, (curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, "centripetal")));
  return curve.getPoint(u, out);
}
/** Places `eye` and `aim` for a moment of the opening. Returns the shot and how
 * far it is, from 0 to 1, or null once the opening is over. */
export function openingAt(shots: readonly Shot[], seconds: number, eye: Vector3, aim: Vector3) {
  let left = Math.max(0, seconds);
  for (const [index, shot] of shots.entries()) {
    if (left >= shot.seconds) {
      left -= shot.seconds;
      continue;
    }
    // Sets off gently and never quite stops, so that each cut lands in motion.
    const t = left / shot.seconds,
      u = 0.35 * t + 0.65 * t * t * (3 - 2 * t);
    along(shot.eye, u, eye);
    along(shot.aim, u, aim);
    return { shot, index, u };
  }
  return null;
}
