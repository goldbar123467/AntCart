type Point = { x: number; z: number };
type Room = (sample: number) => { min: number; max: number };

/** How fast a kart gets round a bend of this radius, sliding. Fitted to
 * arcadeKart.ts: 28 m/s at 17 m, 20 m/s at 11 m. */
export const bendPace = (radius: number) => (2.03 * radius) / (1 + 0.01305 * radius);
const brake = 19,
  pull = 13.5;

/** Slows down in time for what comes, and speeds up only as fast as a kart can.
 * `metres` is the way from each sample to the next. */
export function settle(pace: Float32Array, metres: ArrayLike<number>, closed: boolean) {
  const n = pace.length,
    rounds = closed ? 2 : 1;
  for (let k = rounds * n - 1; k > 0; k--) {
    const i = (k - 1) % n,
      j = k % n;
    if (!closed && j < i) continue;
    pace[i] = Math.min(pace[i], Math.sqrt(pace[j] ** 2 + 2 * brake * metres[i]));
  }
  for (let k = 0; k < rounds * n - 1; k++) {
    const i = k % n,
      j = (k + 1) % n;
    if (!closed && j < i) continue;
    pace[j] = Math.min(pace[j], Math.sqrt(pace[i] ** 2 + 2 * pull * metres[i]));
  }
  return pace;
}

/** Signed bend of the circle through three points, in 1/m. */
function bendThrough(a: Point, b: Point, c: Point) {
  const x1 = c.x - b.x,
    z1 = c.z - b.z,
    x2 = a.x - b.x,
    z2 = a.z - b.z,
    x3 = c.x - a.x,
    z3 = c.z - a.z;
  const lengths = Math.sqrt((x1 * x1 + z1 * z1) * (x2 * x2 + z2 * z2) * (x3 * x3 + z3 * z3));
  return lengths < 1e-9 ? 0 : (2 * (x1 * z2 - z1 * x2)) / lengths;
}

/** The smoothest way round a closed road, as a tidy driver would take it: out,
 * in, out. After the K1999 driver by Rémi Coulom, coarse to fine: a lane is moved
 * until the bend there is the mean of the bends before and behind it. */
export function raceLine(centre: readonly Point[], room: Room) {
  const n = centre.length,
    mod = (i: number) => ((i % n) + n) % n;
  const right: Point[] = centre.map((_, i) => {
    const a = centre[mod(i - 1)],
      b = centre[mod(i + 1)],
      l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: -(b.z - a.z) / l, z: (b.x - a.x) / l };
  });
  const low = new Float32Array(n),
    high = new Float32Array(n),
    lane = new Float32Array(n);
  const at: Point[] = centre.map(({ x, z }) => ({ x, z }));
  const move = (i: number, to: number) => {
    lane[i] = to;
    at[i].x = centre[i].x + right[i].x * to;
    at[i].z = centre[i].z + right[i].z * to;
  };
  for (let i = 0; i < n; i++) {
    const { min, max } = room(i);
    low[i] = Math.min(min, (min + max) / 2);
    high[i] = Math.max(max, (min + max) / 2);
    move(i, Math.min(high[i], Math.max(low[i], 0)));
  }
  /** Puts sample i where the road from `a` to `b` bends by `target`. */
  const bendTo = (a: number, i: number, b: number, target: number) => {
    const old = lane[i],
      dx = at[b].x - at[a].x,
      dz = at[b].z - at[a].z;
    const along = dx * right[i].z - dz * right[i].x;
    if (Math.abs(along) < 1e-6) return;
    // First on the straight line between the two, then a small step to see how
    // much a metre changes the bend.
    const straight = (dz * (centre[i].x - at[a].x) - dx * (centre[i].z - at[a].z)) / along;
    const hold = (v: number) => Math.min(high[i], Math.max(low[i], v));
    if (Math.abs(straight) > 60) return move(i, old);
    move(i, straight);
    const flat = bendThrough(at[a], at[i], at[b]);
    move(i, straight + 0.01);
    const slope = (bendThrough(at[a], at[i], at[b]) - flat) / 0.01;
    move(i, hold(Math.abs(slope) > 1e-9 ? straight + (target - flat) / slope : old));
  };
  const apart = (a: number, b: number) => Math.hypot(at[a].x - at[b].x, at[a].z - at[b].z);
  for (let step = 32; step >= 1; step /= 2) {
    const stops = Array.from({ length: Math.ceil(n / step) }, (_, i) => i * step),
      m = stops.length,
      stop = (k: number) => stops[((k % m) + m) % m];
    for (let round = Math.round(60 * Math.sqrt(step)); round > 0; round--)
      for (let k = 0; k < m; k++) {
        const [aa, a, i, b, bb] = [stop(k - 2), stop(k - 1), stop(k), stop(k + 1), stop(k + 2)];
        const before = apart(a, i),
          after = apart(i, b);
        const target = (after * bendThrough(at[aa], at[a], at[i]) + before * bendThrough(at[i], at[b], at[bb])) / (before + after || 1);
        bendTo(a, i, b, target);
      }
    if (step === 1) break;
    // Everything in between lies on a smooth way from stop to stop.
    for (let k = 0; k < m; k++) {
      const a = stop(k),
        b = k + 1 < m ? stop(k + 1) : n;
      for (let i = a + 1; i < b; i++) {
        const u = (i - a) / (b - a);
        move(i, Math.min(high[i], Math.max(low[i], lane[a] + (lane[mod(b)] - lane[a]) * u * u * (3 - 2 * u))));
      }
    }
  }
  // What it allows, in metres of centre line per second, because that is how
  // progress is counted. The inside of a bend is the shorter way.
  const metres = new Float32Array(n),
    pace = new Float32Array(n),
    stretch = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const j = mod(i + 1);
    metres[i] = apart(i, j);
    stretch[i] = metres[i] / (Math.hypot(centre[j].x - centre[i].x, centre[j].z - centre[i].z) || 1);
  }
  const reach = 2;
  for (let i = 0; i < n; i++) {
    const bend = Math.abs(bendThrough(at[mod(i - reach)], at[i], at[mod(i + reach)]));
    pace[i] = Math.min(60, bendPace(1 / Math.max(bend, 1e-3)));
  }
  settle(pace, metres, true);
  for (let i = 0; i < n; i++) pace[i] /= Math.max(0.5, stretch[i]);
  return { lane, pace };
}
export type RaceLine = ReturnType<typeof raceLine>;

/** What the bends of an open road allow, from end to end. */
export function roadPace(points: readonly Point[]) {
  const n = points.length,
    pace = new Float32Array(n).fill(60),
    metres = new Float32Array(n);
  for (let i = 0; i + 1 < n; i++) metres[i] = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z);
  const reach = 2;
  for (let i = reach; i + reach < n; i++)
    // Half a metre to either side is always there to use.
    pace[i] = Math.min(60, bendPace(1 / Math.max(1e-3, Math.abs(bendThrough(points[i - reach], points[i], points[i + reach]))) + 1));
  return settle(pace, metres, false);
}
