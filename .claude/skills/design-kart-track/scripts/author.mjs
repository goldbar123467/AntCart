// Draws a circuit from corners instead of raw spline points.
//
// A track file (see tracks/) gives a list of corners [name, x, z, radius] and a
// `build` function. The corners are joined by straights and arcs, softened so
// steering has time to build up, and turned into evenly spaced spline points.
// `build` is then told where every corner starts, peaks and ends in lap metres,
// so widths, heights, jumps and captions stay attached to their corner when you
// move it.
import { THREE, branchPath, deckOf, makeCurve, mirror, mod, mouthPoint } from "./mirror.mjs";
const { lerp, clamp } = THREE.MathUtils;
const degree = Math.PI / 180;
const to = (digits) => (v) => Math.round(v * 10 ** digits) / 10 ** digits;
const metre = to(1),
  centi = to(2),
  share = to(4);

// ---- helpers for track files ----

/** Part of a circle or a spiral. Angles in degrees: 0 points to +X, 90 to +Z.
 * A rising angle turns right. In `build` the whole loop answers to its name,
 * and p.name.at(0.5) is the lap distance halfway round. */
export function loop(name, x, z, radiusFrom, radiusTo, angleFrom, angleTo) {
  const n = Math.max(6, Math.round(Math.abs(angleTo - angleFrom) / 6));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (angleFrom + ((angleTo - angleFrom) * i) / n) * degree,
      r = lerp(radiusFrom, radiusTo, i / n);
    return [name + (i + 1), x + r * Math.cos(a), z + r * Math.sin(a), 0];
  });
}
/** Road keys that keep a branch mouth wide enough. `rest` is the other side. */
export function mouth(d, side, rest, { wide = 12.1, reach = 27 } = {}) {
  const [left, right] = side < 0 ? [wide, rest] : [rest, wide];
  return [
    [d - reach, left, right],
    [d + reach, left, right],
  ];
}
/** Height keys that keep the road level round a branch mouth. */
export const level = (d, y, before = 16, after = 17) => [
  [d - before, y],
  [d + after, y],
];
/** Bank keys that hold the road flat from a to b. */
export const flat = (a, b = a) => [
  [a, 0],
  [b, 0],
];

// ---- from corners to a smooth line ----

const turnBetween = (ax, az, bx, bz) => Math.atan2(ax * bz - az * bx, ax * bx + az * bz);

/** One corner between two neighbours: its angle, and how much of each straight
 * the arc uses up. */
function bend(before, [name, x, z, radius = 0], after) {
  const ax = x - before[1],
    az = z - before[2],
    bx = after[1] - x,
    bz = after[2] - z,
    a = Math.hypot(ax, az),
    b = Math.hypot(bx, bz),
    turn = turnBetween(ax, az, bx, bz);
  return {
    name,
    x,
    z,
    radius,
    turn,
    next: b,
    cut: radius * Math.tan(Math.abs(turn) / 2),
    u: [ax / a, az / a],
    v: [bx / b, bz / b],
  };
}
function arc({ x, z, radius, turn, cut, u }, steps) {
  const start = [x - u[0] * cut, z - u[1] * cut],
    side = Math.sign(turn),
    centre = [start[0] - u[1] * side * radius, start[1] + u[0] * side * radius],
    from = Math.atan2(start[1] - centre[1], start[0] - centre[0]);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + (turn * i) / steps;
    return [centre[0] + radius * Math.cos(a), centre[1] + radius * Math.sin(a)];
  });
}

/** The closed line through all corners, a point every half metre. */
function trace(corners, warnings) {
  const n = corners.length,
    bends = corners.map((c, i) => bend(corners[mod(i - 1, n)], c, corners[(i + 1) % n])),
    line = [],
    marks = [];
  bends.forEach((b, i) => {
    const next = bends[(i + 1) % n];
    if (b.cut + next.cut > b.next + 0.6)
      warnings.push(
        `corners ${b.name} and ${next.name} need ${(b.cut + next.cut).toFixed(1)} m but are ${b.next.toFixed(1)} m apart`,
      );
    const from = line.length;
    if (b.cut > 0.01) line.push(...arc(b, Math.max(2, Math.ceil((Math.abs(b.turn) * b.radius) / 0.5))));
    else line.push([b.x, b.z]);
    marks.push({ name: b.name, from, to: line.length - 1, turn: b.turn / degree, radius: b.radius });
    const a = [b.x + b.v[0] * b.cut, b.z + b.v[1] * b.cut],
      c = [next.x - next.u[0] * next.cut, next.z - next.u[1] * next.cut],
      steps = Math.floor(Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.5);
    for (let k = 1; k < steps; k++) line.push([lerp(a[0], c[0], k / steps), lerp(a[1], c[1], k / steps)]);
  });
  return { line, marks };
}

/** Running length along a line. `closed` adds the way back to the start. */
function lengths(line, closed) {
  const sum = [0];
  for (let i = 1; i < line.length + (closed ? 1 : 0); i++) {
    const a = line[i - 1],
      b = line[i % line.length];
    sum.push(sum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return sum;
}

/** Spline points for the whole lap. Close together in tight bends, up to
 * `loose` metres apart on straights, always changing gradually. */
export function shape(corners, { soften = 4.5, loose = 34, tight = 9 } = {}) {
  const warnings = [],
    { line, marks } = trace(corners, warnings),
    sum = lengths(line, true),
    total = sum.at(-1),
    n = Math.round(total);
  // One point per metre.
  const even = [];
  for (let i = 0, j = 0; i < n; i++) {
    const d = (i * total) / n;
    while (sum[j + 1] < d) j++;
    const u = (d - sum[j]) / (sum[j + 1] - sum[j] || 1),
      next = line[(j + 1) % line.length];
    even.push([lerp(line[j][0], next[0], u), lerp(line[j][1], next[1], u)]);
  }
  // Blur the line a little, so that no arc starts from one metre to the next.
  const reach = Math.ceil(soften * 3),
    weights = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * soften * soften))),
    weight = weights.reduce((a, b) => a + b, 0);
  const soft = even.map((_, i) => {
    let x = 0,
      z = 0;
    weights.forEach((w, j) => {
      const p = even[mod(i + j - reach, n)];
      x += p[0] * w;
      z += p[1] * w;
    });
    return [x / weight, z / weight];
  });
  // The lap starts at (-93, 0).
  let start = 0,
    miss = Infinity;
  soft.forEach(([x, z], i) => {
    const off = Math.hypot(x + 93, z);
    if (off < miss) [miss, start] = [off, i];
  });
  if (miss > 1.5) warnings.push(`the line misses the start point (-93, 0) by ${miss.toFixed(1)} m`);
  const at = (i) => soft[mod(i + start, n)];
  const spacing = soft.map((_, i) => {
    const [a, b, c] = [at(i - 4), at(i), at(i + 4)],
      bending = Math.abs(turnBetween(b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1])) / 4;
    return clamp(0.66 / Math.max(bending, 1e-4), tight, loose);
  });
  for (let k = 0; k < 2 * n; k++) spacing[k % n] = Math.min(spacing[k % n], spacing[mod(k - 1, n)] + 0.38);
  for (let k = 0; k < 2 * n; k++) spacing[mod(-k, n)] = Math.min(spacing[mod(-k, n)], spacing[mod(1 - k, n)] + 0.38);
  let filled = 0;
  const fill = spacing.map((s) => (filled += 1 / s)),
    count = Math.round(filled),
    points = [];
  for (let i = 0, j = 0; i < count; i++) {
    while (fill[j] < (i * filled) / count) j++;
    points.push(at(i ? j : 0).map(centi));
  }
  points[0] = [-93, 0];
  const share = (i) => mod((sum[i] / total) * n - start, n) / n;
  return { points, warnings, line, marks: marks.map((m) => ({ ...m, middle: (m.from + m.to) >> 1, share })) };
}

// ---- branches ----

export function tightest(path) {
  const length = path.getLength(),
    n = Math.max(24, Math.round(length / 2)),
    heading = Array.from({ length: n + 1 }, (_, i) => {
      const a = path.getPointAt(Math.max(0, i - 1) / n),
        b = path.getPointAt(Math.min(n, i + 1) / n);
      return [b.x - a.x, b.z - a.z];
    });
  let least = Infinity;
  for (let i = 1; i < n; i++) {
    const turn = Math.abs(turnBetween(...heading[i - 1], ...heading[i + 1]));
    least = Math.min(least, (2 * length) / n / Math.max(1e-6, turn));
  }
  return least;
}

/** Via points for a branch from its own corners. A corner is one of
 *   [x, z, radius]            a place on the map
 *   ["in", metres, radius]    that far straight on from the entry
 *   ["out", metres, radius]   that far back from the exit
 *   ["in@x", 60, radius]      where the entry line reaches x = 60, also @z, "out@x", "out@z" */
export function trail(fork, curve, lap, pace, open) {
  const mouthAt = (d, along) => mouthPoint(curve, lap, d, fork, along);
  const place = (key, value) => {
    const [end, axis] = key.split("@"),
      d = end === "in" ? fork.entry : fork.exit;
    if (!axis) return mouthAt(d, end === "in" ? value : -value);
    const a = mouthAt(d, 0),
      b = mouthAt(d, 1),
      i = axis === "x" ? 0 : 1,
      along = (value - a[i]) / (b[i] - a[i]);
    if ((end === "in" ? along : -along) < 8)
      fork.behind = `${fork.name}: ${key} ${value} lies behind the mouth at ${a.map(Math.round)}`;
    return [a[0] + (b[0] - a[0]) * along, a[1] + (b[1] - a[1]) * along];
  };
  const run = fork.run ?? 10;
  const corners = [
    ["", ...mouthAt(fork.entry, 0), 0],
    ["", ...mouthAt(fork.entry, run), 0],
    ...fork.poly.map((c) => {
      const radius = c[2] * open;
      return typeof c[0] === "string" ? ["", ...place(c[0], c[1]), radius] : ["", c[0], c[1], radius];
    }),
    ["", ...mouthAt(fork.exit, -run), 0],
    ["", ...mouthAt(fork.exit, 0), 0],
  ];
  const line = corners.flatMap((c, i) => {
    if (!i || i === corners.length - 1) return [[c[1], c[2]]];
    const b = bend(corners[i - 1], c, corners[i + 1]);
    if (b.radius < 0.1 || Math.abs(b.turn) < 0.02) return [[b.x, b.z]];
    return arc(b, Math.ceil(Math.abs(b.turn) * b.radius));
  });
  const sum = lengths(line, false),
    total = sum.at(-1);
  const at = (d) => {
    let j = 1;
    while (j < sum.length - 1 && sum[j] < d) j++;
    const u = clamp((d - sum[j - 1]) / (sum[j] - sum[j - 1] || 1), 0, 1);
    return [lerp(line[j - 1][0], line[j][0], u), lerp(line[j - 1][1], line[j][1], u)];
  };
  const soft = (d) => {
    let x = 0,
      z = 0,
      weight = 0;
    for (let k = -6; k <= 6; k++) {
      const w = Math.exp(-(k * k) / 10),
        p = at(clamp(d + k, 0, total));
      x += p[0] * w;
      z += p[1] * w;
      weight += w;
    }
    return [x / weight, z / weight];
  };
  const n = Math.max(1, Math.round((total - 2 * run) / pace));
  return Array.from({ length: n - 1 }, (_, i) => soft(run + ((total - 2 * run) * (i + 1)) / n).map(centi));
}
/** Opens the corners a little at a time until a kart can drive them. */
function drivableTrail(fork, curve, lap) {
  const alley = fork.mouth !== undefined;
  let best = -1,
    via;
  for (let open = 1; open < 1.42; open += 0.04)
    for (const pace of alley ? [8, 7, 9, 6, 11] : [11, 9.5, 12.5, 8.5, 14]) {
      const points = trail(fork, curve, lap, pace, open),
        radius = tightest(branchPath({ ...fork, via: points }, curve, lap));
      if (radius > best + 0.15) [best, via] = [radius, points];
      if (radius > (alley ? 9.6 : 14.2)) return via;
    }
  return via;
}
/** While a branch still lies over the main road it has to follow its surface.
 * Replaces the author's heights there and keeps the rest. */
function settle(fork, def, curve, lap) {
  const road = mirror({ ...def, forks: [] }),
    path = branchPath(fork, curve, lap),
    length = path.getLength(),
    n = Math.ceil(length / 2);
  const surface = (i, mouthAt) => {
    const p = path.getPointAt(i / n);
    let near = Infinity,
      d = mouthAt;
    for (let q = mouthAt - 60; q < mouthAt + 60; q += 1.5) {
      const c = road.point(q),
        away = Math.hypot(c.x - p.x, c.z - p.z);
      if (away < near) [near, d] = [away, q];
    }
    const edge = road.edges(d)[fork.side < 0 ? "left" : "right"] + (fork.gap ? 0 : road.verge(fork.side, d)); // whoever jumps, jumps over the garden
    return near < edge + deckOf(fork) + 0.6 ? road.elevation(d) : null;
  };
  const head = [],
    tail = [];
  for (let i = 0, y; i < n / 2 && (y = surface(i, fork.entry)) !== null; i += 2) head.push([i / n, y]);
  for (let i = n, y; i > n / 2 && (y = surface(i, fork.exit)) !== null; i -= 2) tail.unshift([i / n, y]);
  const thin = (list) => list.filter((_, i) => i === list.length - 1 || i % 2 === 0),
    low = (head.at(-1)?.[0] ?? 0) + 3 / length,
    high = (tail[0]?.[0] ?? 1) - 3 / length;
  return [...thin(head), ...fork.rise.filter(([u]) => u > low && u < high), ...thin(tail)].map(([u, y]) => [
    share(u),
    centi(y),
  ]);
}
function finishFork(source, def, curve, lap, warnings) {
  const { poly, asWritten, ...fork } = {
    ...source,
    entry: metre(mod(source.entry, lap)),
    exit: metre(mod(source.exit, lap)),
  };
  if (poly) {
    const drawing = { ...fork, poly };
    fork.via = drivableTrail(drawing, curve, lap);
    if (drawing.behind) warnings.push(drawing.behind);
  }
  // Heights, gap and pads may be functions of the finished length, in metres.
  const length = branchPath(fork, curve, lap).getLength();
  // A gap may be given in metres along the branch. The game wants shares.
  if (fork.gap?.end > 1) fork.gap = { ...fork.gap, start: share(fork.gap.start / length), end: share(fork.gap.end / length) };
  if (typeof fork.rise === "function") fork.rise = fork.rise(length).map(([m, y]) => [share(m / length), y]);
  if (!asWritten) fork.rise = settle(fork, def, curve, lap);
  if (typeof fork.gap === "function") {
    const g = fork.gap(length);
    fork.gap = { start: share(g.start / length), end: share(g.end / length), arc: g.arc };
  }
  if (typeof fork.pads === "function") fork.pads = fork.pads(length).map(([m, lane]) => [share(m / length), lane]);
  for (const key of ["gap", "pads", "laps"]) if (!fork[key]) delete fork[key];
  return fork;
}

// ---- the whole course ----

/** Turns a track file into a finished layout with exactly the CourseDef fields
 * of src/render/courses/types.ts. */
export function author({ name, path, build, options }) {
  const { points, warnings, line, marks } = shape(path, options),
    curve = makeCurve(points),
    lap = curve.getLength(),
    n = Math.round(lap),
    metres = Array.from({ length: n }, (_, i) => curve.getPointAt(i / n));
  // Find every corner again on the finished curve.
  const find = (i, share) => {
    const [x, z] = line[i],
      guess = Math.round(share(i) * n);
    let best = 0,
      least = Infinity;
    for (let k = -45; k <= 45; k++) {
      const p = metres[mod(guess + k, n)],
        away = Math.hypot(p.x - x, p.z - z) + Math.abs(k) * 0.01;
      if (away < least) [least, best] = [away, mod(guess + k, n)];
    }
    return (best / n) * lap;
  };
  const p = { L: lap };
  for (const m of marks)
    p[m.name] = {
      in: find(m.from, m.share),
      mid: find(m.middle, m.share),
      out: find(m.to, m.share),
      turn: m.turn,
      radius: m.radius,
    };
  // The pieces of a loop also answer to its bare name.
  for (const { name: piece, turn } of marks) {
    const whole = piece.match(/^(.*?)(\d+)$/)?.[1];
    if (!whole || (p[whole] && !p[whole].loop)) continue;
    const g = (p[whole] ??= { loop: true, in: p[piece].in, turn: 0 });
    g.out = p[piece].out;
    g.turn += turn;
    g.mid = (g.in + g.out) / 2;
    g.at = (u) => g.in + u * (g.out - g.in);
  }
  const def = finish({ name, points, ...build(p) }, curve, lap, warnings);
  const corners = Object.entries(p).filter(
    ([k, v]) => k !== "L" && !(/\d$/.test(k) && p[k.replace(/\d+$/, "")]?.loop) && v,
  );
  return {
    def,
    warnings,
    corners: corners.map(([key, c]) => ({ name: key, in: c.in, mid: c.mid, out: c.out, turn: c.turn })),
  };
}

function finish(def, curve, lap, warnings) {
  const on = (d) => metre(mod(d, lap)),
    byDistance = (a, b) => a[0] - b[0];
  /** Sorts a list of keys and drops any that landed on the same spot. */
  const keys = (list) =>
    list
      .map(([d, ...v]) => [on(d), ...v.map(centi)])
      .sort(byDistance)
      .filter((k, i, all) => !i || k[0] > all[i - 1][0] + 0.05);
  for (const field of ["road", "height", "bank", "pipe"]) if (def[field]) def[field] = keys(def[field]);
  const pieces = [
    ...def.verges,
    ...def.islands,
    def.flight,
    def.water,
    def.tunnel,
    ...(def.gaps ?? []),
    ...(def.kickers ?? []),
    ...(def.currents ?? []),
    ...(def.movers ?? []),
  ];
  for (const piece of pieces)
    for (const key of ["ramp", "start", "end", "merge", "at"]) if (piece && key in piece) piece[key] = on(piece[key]);
  def.pads = def.pads.map(([d, lane]) => [on(d), lane]).sort(byDistance);
  def.hazards = def.hazards.map(([d, ...rest]) => [on(d), ...rest]).sort(byDistance);
  if (def.coins) def.coins = def.coins.map(([d, lane, ...rest]) => [on(d), centi(lane), ...rest]).sort(byDistance);
  def.items = def.items.map(on).sort((a, b) => a - b);
  for (const key in def.features) def.features[key] = def.features[key].map(metre);
  def.story = def.story
    .map(({ lap: onLap, at, say }) => ({ lap: onLap, at: on(at), say }))
    .sort((a, b) => a.lap - b.lap || a.at - b.at);
  def.forks = def.forks.map((f) => finishFork(f, def, curve, lap, warnings)).sort((a, b) => a.entry - b.entry);
  return def;
}
/** Corners from a walk: go so many metres, then turn so many degrees, right is
 * positive. Handy for streets, where the turn and the gap to the next one decide
 * whether a corner asks for anything (90 degrees and 14-20 m of gap do). */
export function walk(x, z, heading, steps) {
  return steps.map(([name, metres, turn, radius = 9]) => {
    x += metres * Math.cos(heading * degree);
    z += metres * Math.sin(heading * degree);
    heading += turn;
    return [name, x, z, radius];
  });
}
