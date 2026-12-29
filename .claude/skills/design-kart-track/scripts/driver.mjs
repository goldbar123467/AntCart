// A simple driver for a layout: one kart, no traffic, a sensible line. It tells
// you which corners ask for something, how long a lap takes and where nothing
// happens. It cannot tell you whether a corner is fun. Drive it for that.
import { THREE, mirror, mod } from "./mirror.mjs";
import { cruise } from "./rules.mjs";
const { clamp } = THREE.MathUtils;
const degree = Math.PI / 180;

// How fast a kart can turn, fitted to src/game/arcadeKart.ts: 20 m radius at
// 28 m/s with grip, 13 m at 20 m/s, about a sixth tighter in a drift.
const yaw = (speed) => 1.865 - 0.01625 * speed,
  slide = 1.17;
const gripSpeed = (curve) => 1.865 / (curve + 0.01625),
  slideSpeed = (curve) => (1.865 * slide) / (curve + 0.01625 * slide);
const brake = 22,
  accelerate = 13.5,
  step = 2,
  /** Metres to stay away from the kerb. Narrow streets have no slow edge. */
  margin = (half) => clamp(half * 0.32, 1.4, 2.3);

/** The smoothest line inside the road. `straight` weighs gentle bends against a
 * short way round. A small quadratic program, solved by ADMM, and set up again a
 * few times around the line it found: the inside of a bend is shorter than the
 * middle of the road, and counting in steps of the middle made the line hug the
 * inside and every corner look tighter than it is. */
export function findLine(road, onLap, straight) {
  const { lap, def } = road,
    n = Math.round(lap / step),
    h = lap / n,
    low = [],
    high = [],
    centre = [];
  for (let i = 0; i < n; i++) {
    const d = i * h,
      p = road.point(d),
      t = road.tangent(d),
      { left, right } = road.edges(d);
    centre.push({ x: p.x, z: p.z, nx: -t.z, nz: t.x });
    low.push(margin(left) - left);
    high.push(right - margin(right));
  }
  // The points in a folded order, 0, n-1, 1, n-2 and so on: a closed lap then
  // only touches near neighbours and the sums stay short.
  const band = 5,
    fold = Array.from({ length: n }, (_, k) => (k % 2 ? n - (k + 1) / 2 : k / 2)),
    place = new Int32Array(n);
  fold.forEach((i, k) => (place[i] = k));
  let C, g, rho;
  const setUp = (lanes, sharp) => {
    const line = lanes.map((l, i) => [centre[i].x + centre[i].nx * l, centre[i].z + centre[i].nz * l]),
      ds = line.map((p, i) => {
        const q = line[(i + 1) % n];
        return Math.max(0.3, Math.hypot(q[0] - p[0], q[1] - p[1]));
      }),
      { curve } = measure({ line, n });
    C = Array.from({ length: n }, () => new Float64Array(band + 1));
    g = new Float64Array(n);
    // One squared sum of points, seen along `see`.
    const add = (terms, weight, see) => {
      let fixed = 0;
      const moves = terms.map(([i, q]) => {
        fixed += q * (centre[i].x * see[0] + centre[i].z * see[1]);
        return [i, q * (centre[i].nx * see[0] + centre[i].nz * see[1])];
      });
      for (const [i, q] of moves) {
        g[i] += weight * q * fixed;
        for (const [j, r] of moves) if (place[j] <= place[i]) C[place[i]][place[i] - place[j]] += weight * q * r;
      }
    };
    for (let i = 0; i < n; i++) {
      const a = mod(i - 1, n),
        b = (i + 1) % n,
        along = [line[b][0] - line[a][0], line[b][1] - line[a][1]],
        size = Math.hypot(...along) || 1,
        across = [-along[1] / size, along[0] / size],
        // `sharp` makes the tightest metre count most, so that a corner is spread
        // over one even arc, the way a good driver takes it.
        care = clamp((Math.abs(curve[i]) * 20) ** sharp, 0.02, 60);
      add(
        [
          [a, 1 / ds[a]],
          [i, -1 / ds[a] - 1 / ds[i]],
          [b, 1 / ds[i]],
        ],
        (4 * straight * care) / (ds[a] + ds[i]),
        across,
      );
      add(
        [
          [i, -1],
          [b, 1],
        ],
        1 / ds[i],
        [1, 0],
      );
      add(
        [
          [i, -1],
          [b, 1],
        ],
        1 / ds[i],
        [0, 1],
      );
    }
    rho = 0;
    for (let k = 0; k < n; k++) rho += (0.05 * C[k][0]) / n;
    // Cholesky, once.
    for (let k = 0; k < n; k++) {
      C[k][0] += rho + 1e-6;
      for (let m = Math.max(0, k - band); m <= k; m++) {
        let s = C[k][k - m];
        for (let q = Math.max(0, k - band); q < m; q++) s -= C[k][k - q] * C[m][m - q];
        C[k][k - m] = m === k ? Math.sqrt(s) : s / C[m][0];
      }
    }
  };
  const solve = (z) => {
    const u = new Float64Array(n),
      x = new Float64Array(n);
    for (let round = 0; round < 300; round++) {
      for (let k = 0; k < n; k++) {
        let s = rho * (z[fold[k]] - u[fold[k]]) - g[fold[k]];
        for (let q = Math.max(0, k - band); q < k; q++) s -= C[k][k - q] * x[q];
        x[k] = s / C[k][0];
      }
      for (let k = n - 1; k >= 0; k--) {
        let s = x[k];
        for (let q = k + 1; q <= Math.min(n - 1, k + band); q++) s -= C[q][q - k] * x[q];
        x[k] = s / C[k][0];
      }
      for (let i = 0; i < n; i++) {
        const now = x[place[i]] + u[i];
        z[i] = clamp(now, low[i], high[i]);
        u[i] = now - z[i];
      }
    }
    return z;
  };
  let lanes = new Array(n).fill(0);
  const settle = () => {
    for (let q = 0; q < 40; q++) {
      setUp(lanes, Math.min(5, q * 0.25));
      // A part of the way at a time, or it swings from side to side.
      const next = solve(lanes.slice()),
        part = q < 4 ? 0.7 : 0.35;
      lanes = lanes.map((l, i) => l + part * (next[i] - l));
    }
  };
  settle();
  // Pass every median on the side the line already leans to.
  const islands = def.islands.filter((s) => road.present(s, onLap));
  for (const s of islands) {
    const middle = Math.round((s.start + mod(s.end - s.start, lap) / 2) / h) % n,
      left = lanes[middle] < s.lane;
    for (let i = 0; i < n; i++) {
      const half = road.islandHalf(s, i * h);
      if (half && left) high[i] = Math.min(high[i], s.lane - half - 1.3);
      else if (half) low[i] = Math.max(low[i], s.lane + half + 1.3);
    }
  }
  if (islands.length) {
    lanes = lanes.map((l, i) => clamp(l, low[i], high[i]));
    settle();
  }
  return {
    lanes,
    h,
    n,
    line: lanes.map((l, i) => [centre[i].x + centre[i].nx * l, centre[i].z + centre[i].nz * l]),
  };
}
export function measure({ line, n }) {
  const raw = [],
    pace = [];
  for (let i = 0; i < n; i++) {
    const a = line[mod(i - 1, n)],
      b = line[i],
      c = line[(i + 1) % n],
      u = [b[0] - a[0], b[1] - a[1]],
      v = [c[0] - b[0], c[1] - b[1]];
    pace.push(Math.hypot(...v));
    raw.push(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) + pace[i]) / 2));
  }
  return { pace, curve: raw.map((k, i) => (raw[mod(i - 1, n)] + 2 * k + raw[(i + 1) % n]) / 4) };
}
/** Lap time along a line. `top` is the speed wanted at each step. */
function timeLap(curve, pace, top) {
  const n = curve.length;
  const speed = curve.map((k, i) => {
    k = Math.abs(k);
    if (k > 1 / 24) return Math.min(top[i], slideSpeed(k));
    const lock = clamp((k * cruise) / yaw(cruise), 0, 1);
    return Math.min(top[i] * (1 - 0.12 * lock ** 3), gripSpeed(k));
  });
  for (let q = 2 * n; q > 0; q--) {
    const i = mod(q - 1, n);
    speed[i] = Math.min(speed[i], Math.sqrt(speed[(i + 1) % n] ** 2 + 2 * brake * pace[i]));
  }
  for (let q = 0; q < 2 * n; q++) {
    const i = q % n,
      j = (i + 1) % n;
    speed[j] = Math.min(speed[j], Math.sqrt(speed[i] ** 2 + 2 * accelerate * pace[i]));
  }
  return { speed, time: pace.reduce((sum, ds, i) => sum + (2 * ds) / (speed[i] + speed[(i + 1) % n]), 0) };
}
function findCorners(curve, pace, speed, h, flight) {
  const runs = [];
  let run;
  curve.forEach((k, i) => {
    if (Math.abs(k) <= 1 / 52) return;
    const side = Math.sign(k);
    if (run && run.side === side && i - run.to <= 4) run.to = i;
    else runs.push((run = { from: i, to: i, side }));
  });
  return runs
    .map(({ from, to, side }) => {
      let peak = from,
        turn = 0,
        length = 0;
      for (let i = from; i <= to; i++) {
        if (Math.abs(curve[i]) > Math.abs(curve[peak])) peak = i;
        turn += (curve[i] * pace[i]) / degree;
        length += pace[i];
      }
      const radius = 1 / Math.abs(curve[peak]),
        asks = radius < 17 ? "brake" : radius < 21.5 ? "drift" : radius < 26 ? "commit" : "flat out";
      return {
        at: peak * h,
        from: from * h,
        to: to * h,
        side: side > 0 ? "R" : "L",
        radius,
        turn,
        length,
        slowest: Math.min(...speed.slice(from, to + 1)),
        asks,
      };
    })
    .filter((c) => Math.abs(c.turn) > 14 && !(c.at > flight.start && c.at < flight.end));
}

export function drive(def, onLap = 1) {
  const road = mirror(def),
    { lap } = road;
  let best;
  for (const straight of [150, 700, 2600]) {
    const line = findLine(road, onLap, straight),
      { curve, pace } = measure(line),
      run = timeLap(
        curve,
        pace,
        curve.map(() => cruise),
      );
    if (!best || run.time < best.time) best = { ...line, curve, pace, ...run };
  }
  const { curve, pace, speed, h, n, lanes } = best,
    corners = findCorners(curve, pace, speed, h, def.flight);

  // Again with pads on the line, a boost after every drift, after the glide and
  // out of the water.
  const top = curve.map(() => cruise);
  const push = (from, metres, to) => {
    for (let q = 0; q * h < metres; q++) top[mod(Math.round(from / h) + q, n)] = to;
  };
  for (const c of corners) if (c.asks !== "flat out" && c.length > 19) push(c.to, 30, 35);
  push(def.flight.end, 26, 35);
  push(def.water.end - 19, 40, 35);
  for (const [d, lane] of def.pads) if (Math.abs(lanes[Math.round(d / h) % n] - lane) < 3.4) push(d, 46, 40);

  // What there is to do, and the longest wait for the next thing.
  const events = [];
  const add = (d, what) => events.push({ d: mod(d, lap), what });
  const here = (list = []) => list.filter((x) => road.present(x, onLap));
  here(def.forks).forEach((f) => add(f.entry - 20, "branch"));
  here(def.islands).forEach((s) => add(s.start - 12, "island"));
  here(def.verges).forEach((v) => add(v.start, "cut"));
  here(def.kickers).forEach((k) => add(k.at, "ramp"));
  (def.coins ?? []).forEach(([d, , , laps]) => (!laps || laps.includes(onLap)) && add(d, "coin"));
  here(def.movers).forEach((m) => add(m.at, m.kind));
  (def.gaps ?? []).forEach((g) => add(g.start, "gap"));
  add(def.flight.start, "launch");
  add(def.flight.start + 0.69 * (def.flight.end - def.flight.start), "deck");
  def.pads.forEach(([d]) => add(d, "pad"));
  def.items.forEach((d) => add(d, "items"));
  def.hazards.forEach(([d, , laps]) => (!laps || laps.includes(onLap)) && add(d, "cone"));
  corners.forEach((c) => c.asks !== "flat out" && add(c.from, `${c.asks} ${c.side}`));
  Object.entries(def.features ?? {}).forEach(([name, list]) => list.forEach((d) => add(d, name)));
  events.sort((a, b) => a.d - b.d);
  let quiet = { metres: 0, from: 0 };
  events.forEach((e, i) => {
    const metres = mod(events[(i + 1) % events.length].d - e.d, lap);
    if (metres > quiet.metres) quiet = { metres, from: e.d };
  });
  return {
    ...best,
    corners,
    events,
    quiet,
    boostedTime: timeLap(curve, pace, top).time,
    choices: events.filter((e) => /branch|island|cut|deck/.test(e.what)).length,
  };
}
