// The numeric rules a layout has to keep. `check(def)` returns a list of plain
// sentences for everything that breaks one, with the lap metre where it does.
// What the numbers mean and where they come from: ../references/numbers.md
import { THREE, divisions, eased, mirror, mod, mouthLane, streets } from "./mirror.mjs";

/** What a wide circuit has to keep to, and what a lap of tight streets does. A
 * layout is made of streets when its leap has no raised landing (`deck: false`).
 * The street numbers come from docs/course-redesign.md and from what the game's
 * karts have been driven through. */
const WIDE = {
  half: [5, 16], width: [13, 28], cosy: [14, 20], fold: 3, ground: 8, storey: 9,
  ramp: [24, 30], air: [80, 150], landing: [50, 75], airHalf: 10, landHalf: 12,
  water: [110, 200], waterHalf: 9, island: [14, 45], islandHalf: [1.2, 3.5], beside: 6,
  verge: [4, 14], vergeLong: [20, 90], mover: 5, mouthHalf: () => 12, mouthReach: 25, mouthLevel: 15,
  mouthFree: 30, branch: 14, saves: 90, airBend: 60, straightBefore: 40, lap: 1550,
};
const STREET = {
  half: [3.8, 12], width: [8, 24], cosy: [8, 12], fold: 2.5, ground: 6, storey: 7,
  ramp: [12, 24], air: [50, 100], landing: [20, 45], airHalf: 5, landHalf: 5,
  water: [60, 180], waterHalf: 4.5, island: [4, 45], islandHalf: [0.6, 5], beside: 3.2,
  verge: [3, 14], vergeLong: [12, 90], mover: 4, mouthHalf: (f) => (f.mouth ?? mouthLane) + 1.5, mouthReach: 6, mouthLevel: 8,
  mouthFree: 12, branch: 9, saves: 100, airBend: 60, straightBefore: 40, lap: 2000,
};
const { clamp } = THREE.MathUtils;
const degree = Math.PI / 180,
  gravity = 12.7;
export const cruise = 28,
  boosted = 42;
const m0 = (v) => v.toFixed(0),
  m1 = (v) => v.toFixed(1);

/** Distance between two flat segments, 0 when they cross. */
function apart([a, b], [c, d]) {
  const side = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return 0;
  const toSegment = (p, s, e) => {
    const x = e[0] - s[0],
      z = e[1] - s[1],
      u = clamp(((p[0] - s[0]) * x + (p[1] - s[1]) * z) / (x * x + z * z || 1), 0, 1);
    return Math.hypot(p[0] - s[0] - x * u, p[1] - s[1] - z * u);
  };
  return Math.min(toSegment(a, c, d), toSegment(b, c, d), toSegment(c, a, b), toSegment(d, a, b));
}

/** Where a kart at a steady speed leaves the ground, for how long and how high.
 * `pop` is the end of the water, where the game caps how fast a kart leaves. */
export function airtime(height, length, speed, pop = -1) {
  const jumps = [],
    dt = 1 / 120;
  let y = height(0),
    before = y,
    rise = 0,
    air = 0,
    from = 0,
    peak = 0;
  for (let d = speed * dt; d < length; d += speed * dt) {
    const ground = height(d);
    let climb = (ground - before) / dt;
    before = ground;
    if (pop > 0 && d >= pop - 21 && d < pop + 1) climb = Math.min(climb, 4.6);
    if (pop > 0 && d > pop - 21 && d < pop) {
      [y, rise, air] = [ground, climb, 0];
      continue;
    }
    if (!air) {
      const falls = climb < rise - gravity * dt - 1e-6 && rise - climb > 0.02;
      if (falls) {
        rise -= gravity * dt;
        y += rise * dt;
      }
      if (falls && y > ground + 0.004) [air, from, peak] = [dt, d, 0];
      else [y, rise] = [ground, climb];
      continue;
    }
    rise -= gravity * dt;
    y += rise * dt;
    air += dt;
    peak = Math.max(peak, y - ground);
    if (y <= ground) {
      if (air > 0.12) jumps.push({ from, to: d, time: air, peak });
      [y, rise, air] = [ground, climb, 0];
    }
  }
  return jumps;
}

/** Joins a complaint that repeats metre after metre into one line. */
function collector() {
  const problems = [],
    running = new Map();
  return {
    problems,
    fail: (text) => problems.push(text),
    span(key, d, text) {
      const old = running.get(key);
      running.set(key, { from: old?.from ?? d, to: d, text });
    },
    flush() {
      for (const { from, to, text } of running.values()) problems.push(`${text} (${m0(from)}-${m0(to)} m)`);
      running.clear();
    },
  };
}

export function check(def) {
  const R = streets(def) ? STREET : WIDE;
  const road = mirror(def),
    { lap } = road,
    { flight, water, gaps = [], kickers = [], currents = [], movers = [], coins = [] } = def;
  const { problems, fail, span, flush } = collector(),
    notes = [];
  const stations = Array.from({ length: divisions }, (_, i) => {
    const d = (i * lap) / divisions,
      p = road.point(d),
      t = road.tangent(d),
      { left, right } = road.edges(d),
      vergeLeft = road.verge(-1, d),
      vergeRight = road.verge(1, d);
    const at = (lane) => [p.x - t.z * lane, p.z + t.x * lane];
    return {
      d,
      p,
      t,
      left,
      right,
      vergeLeft,
      vergeRight,
      curve: road.curvature(d),
      y: road.elevation(d),
      tilt: Math.tan(road.bank(d) * degree),
      across: [at(-left - vergeLeft), at(right + vergeRight)],
    };
  });
  const every = (from, to, step, visit) => {
    for (let d = from; d <= to; d += step) if (visit(d) === false) break;
  };

  // The lap and the grid.
  if (lap < 1150 || lap > R.lap) fail(`the lap is ${m0(lap)} m, aim for 1150-${R.lap}`);
  if (def.points[0][0] !== -93 || def.points[0][1] !== 0) fail("the first point has to be (-93, 0)");
  every(-40, 60, 4, (d) =>
    Math.abs(road.point(d).z) > 1.2 ? (fail(`the start straight bends at ${d}`), false) : true,
  );
  every(-13, 4, 2, (d) => {
    const { left, right } = road.edges(d);
    return Math.min(left, right) < 9.95 ? (fail(`the grid is too narrow at ${d}`), false) : true;
  });
  if (Math.abs(road.elevation(0)) > 0.6 || Math.abs(road.elevation(-13)) > 0.8) fail("the start is not near height 0");

  // Widths, corners that fold over on the inside, distance from the origin.
  let tightest = { radius: Infinity, d: 0 },
    comfortable = 0;
  for (const s of stations) {
    const width = s.left + s.right,
      radius = 1 / Math.max(Math.abs(s.curve), 1e-6),
      inside = s.curve > 0 ? s.right + s.vergeRight : s.left + s.vergeLeft;
    if (width >= R.cosy[0] - 0.1 && width <= R.cosy[1] + 0.1) comfortable++;
    if (Math.min(s.left, s.right) < R.half[0] - 0.05 || Math.max(s.left, s.right) > R.half[1] + 0.05)
      span("half", s.d, `half-width ${m1(s.left)}/${m1(s.right)} is outside ${R.half.join("-")}`);
    if (width < R.width[0] - 0.1 || width > R.width[1] + 0.1)
      span("width", s.d, `paved width ${m1(width)} is outside ${R.width.join("-")}`);
    if (radius < tightest.radius) tightest = { radius, d: s.d };
    if (radius < inside + R.fold)
      span("fold", s.d, `radius ${m1(radius)} is too tight for ${m1(inside)} m of road inside it, keep ${R.fold} m spare`);
    if (Math.hypot(s.p.x, s.p.z) > 420) span("far", s.d, "more than 420 m from the origin");
  }
  flush();

  // Slopes. Steep falls are fine as the face of a jump.
  const slope = (d) => (road.elevation(d + 2) - road.elevation(d)) / 2;
  const shaped = (d) =>
    road.between(d, flight.ramp - 2, flight.end + 2) ||
    road.between(d, water.start - 30, water.end + 33) ||
    gaps.some((g) => road.between(d, g.start - 2, g.end + 2));
  let steepest = { slope: 0, d: 0 };
  every(0, lap, 2, (d) => {
    if (shaped(d)) return;
    const g = slope(d);
    if (Math.abs(g) > Math.abs(steepest.slope)) steepest = { slope: g, d };
    if (g > 0.225) span("up", d, `climbs ${m0(g * 100)}%`);
    if (g < -0.225) {
      let from = d,
        to = d;
      while (to - d < 60 && slope(to) < -0.18) to += 2;
      while (d - from < 60 && slope(from - 2) < -0.18) from -= 2;
      if (to - from > 34) span("down", d, `falls ${m0(g * 100)}% for ${to - from} m, too long for a jump`);
    }
  });
  for (const [from, to] of [
    [water.start - 30, water.start],
    [water.end, water.end + 33],
    [flight.end + 2, flight.merge],
  ])
    every(
      from,
      to - 0.1,
      2,
      (d) =>
        Math.abs(slope(d)) > 0.26 &&
        span("blend" + from, d, `slope ${m0(slope(d) * 100)}% beside the glide or the water`),
    );
  flush();

  // The road against itself.
  const inAir = (s) => s.d > flight.start + 3 && s.d < flight.end - 3,
    close = new Map();
  for (let i = 0; i < divisions; i++)
    for (let j = i + 1; j < divisions; j++) {
      const a = stations[i],
        b = stations[j];
      if (Math.min(b.d - a.d, lap - b.d + a.d) < 44 || Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) > 66) continue;
      const clear = apart(a.across, b.across);
      if (clear >= R.ground || (inAir(a) && inAir(b))) continue;
      const tilt = Math.abs(a.tilt) * Math.max(a.left, a.right) + Math.abs(b.tilt) * Math.max(b.left, b.right),
        height = Math.abs(a.y - b.y) - tilt * (clear < 0.5 ? 1 : 0.5);
      if (height >= R.storey) continue;
      const key = `${Math.round(a.d / 60)}/${Math.round(b.d / 60)}`,
        old = close.get(key);
      if (!old || height - clear < old.height - old.clear) close.set(key, { a: a.d, b: b.d, clear, height });
    }
  for (const c of close.values())
    fail(
      `the road at ${m0(c.a)} and ${m0(c.b)} m is ${m1(c.clear)} m apart with ${m1(c.height)} m of height, give it ${R.ground} m of ground or ${R.storey} m of height`,
    );

  // The glide.
  const rampLength = flight.start - flight.ramp,
    glide = flight.end - flight.start,
    deck = flight.merge - flight.end;
  if (!(flight.ramp < flight.start && flight.start < flight.end && flight.end < flight.merge))
    fail("the glide must not cross the start line");
  if (rampLength < R.ramp[0] - 0.2 || rampLength > R.ramp[1] + 0.2)
    fail(`the launch ramp is ${m0(rampLength)} m, use ${R.ramp.join("-")}`);
  if (glide < R.air[0] || glide > R.air[1]) fail(`the glide is ${m0(glide)} m, use ${R.air.join("-")}`);
  if (deck < R.landing[0] - 0.1 || deck > R.landing[1] + 0.1) fail(`the landing is ${m0(deck)} m, use ${R.landing.join("-")}`);
  every(flight.ramp, flight.end, 3, (d) => {
    const { left, right } = road.edges(d),
      radius = 1 / Math.max(1e-6, Math.abs(road.curvature(d, 6)));
    if (Math.min(left, right) < R.airHalf - 0.05)
      span("glide", d, `glide half-width ${m1(Math.min(left, right))}, needs ${R.airHalf}`);
    if (radius < 58) span("glide bend", d, `the glide bends at ${m0(radius)} m radius, needs 60`);
  });
  every(
    flight.end - 2,
    flight.merge,
    3,
    (d) =>
      road.edges(d).right < R.landHalf - 0.05 &&
      span("deck", d, `right half ${m1(road.edges(d).right)} at the landing, needs ${R.landHalf}`),
  );
  every(
    flight.ramp - 40,
    flight.end,
    4,
    (d) => Math.abs(eased(def.bank, d, lap)) > 0.6 && span("flat ramp", d, "banked before or in the glide"),
  );
  flush();
  const lip = (flight.from - road.ground(flight.ramp)) / rampLength;
  if (lip > 0.36 || lip < 0.05) fail(`the launch ramp climbs ${m0(lip * 100)}%, use 5-36`);

  // The water.
  if (water.end - water.start < R.water[0] || water.end - water.start > R.water[1])
    fail(`the water is ${m0(water.end - water.start)} m, use ${R.water.join("-")}`);
  for (const d of [water.start, water.end])
    if (Math.abs(road.ground(d) - water.level) > 0.35)
      fail(`the road is at ${m1(road.ground(d))} where the water starts at ${water.level} (${m0(d)} m)`);
  every(water.start - 30, water.end + 30, 4, (d) => {
    const { left, right } = road.edges(d);
    if (d >= water.start && d <= water.end && Math.min(left, right) < R.waterHalf - 0.05)
      span("water", d, `water half-width ${m1(Math.min(left, right))}, needs ${R.waterHalf}`);
    if (Math.abs(eased(def.bank, d, lap)) > 0.6) span("water bank", d, "banked within 30 m of the water");
  });
  flush();
  const between = Math.min(mod(water.start - flight.merge, lap), mod(flight.ramp - water.end, lap));
  if (between < 40) fail(`glide and water are only ${m0(between)} m apart, needs 40`);

  // Stretches where nothing else may stand.
  const zones = [
    ["glide", flight.ramp, flight.merge],
    ["water", water.start, water.end],
  ];
  for (const [name, from, to] of zones) if (from > to) fail(`the ${name} must not cross the start line`);
  for (const g of gaps) {
    const length = g.end - g.start;
    if (length < 14 || length > 32) fail(`the gap at ${m0(g.start)} is ${m0(length)} m, use 14-32`);
    if (Math.abs(road.curvature((g.start + g.end) / 2, 8)) > 1 / 90) fail(`the gap at ${m0(g.start)} is on a bend`);
    if ([g.start - 4, g.end + 8].some((d) => Math.abs(road.bank(d)) > 4)) fail(`the gap at ${m0(g.start)} is banked`);
    zones.push([`gap at ${m0(g.start)}`, g.start - 6, g.end + 10]);
  }
  if (def.tunnel) {
    const { start, end } = def.tunnel;
    if (end - start < 115 || end - start > 195) fail(`the train tunnel is ${m0(end - start)} m, use 120-190`);
    every(start, end, 4, (d) =>
      Math.min(road.edges(d).left, road.edges(d).right) < 9.95
        ? (fail(`the tunnel is too narrow at ${m0(d)}`), false)
        : true,
    );
  }

  const branches = road.forks.map((f) => checkBranch(f, { def, road, stations, zones, fail, notes, R }));
  if (branches.length < 1 || branches.length > 3) fail("use one to three branches");
  branches.forEach((a, i) =>
    branches.slice(i + 1).forEach((b) => {
      if (a.entry < b.exit + 20 && b.entry < a.exit + 20) fail(`${a.name} and ${b.name} overlap on the lap`);
      if (a.places.some((p) => b.places.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 10 && Math.abs(p.y - q.y) < 9)))
        fail(`${a.name} and ${b.name} touch`);
    }),
  );
  if (![...def.forks, ...def.verges].some((x) => x.laps)) fail("no shortcut changes between laps");

  // Medians and rough ground.
  for (const s of def.islands) {
    const length = mod(s.end - s.start, lap);
    if (length < R.island[0] - 0.1 || length > R.island[1] + 0.1)
      fail(`the island at ${m0(s.start)} is ${m0(length)} m long, use ${R.island.join("-")}`);
    if (s.half < R.islandHalf[0] || s.half > R.islandHalf[1])
      fail(`the island at ${m0(s.start)} has half ${s.half}, use ${R.islandHalf.join("-")}`);
    every(s.start, s.start + length, 2, (d) => {
      const { left, right } = road.edges(d),
        half = road.islandHalf(s, d),
        room = Math.min(s.lane - half + left, right - s.lane - half);
      return room < R.beside - 0.1 ? (fail(`only ${m1(room)} m beside the island at ${m0(d)}, needs ${R.beside}`), false) : true;
    });
    for (const [name, from, to] of zones)
      if (s.start < to && s.end > from) fail(`the island at ${m0(s.start)} is in the ${name}`);
  }
  for (const v of def.verges) {
    const length = mod(v.end - v.start, lap);
    if (v.width < R.verge[0] - 0.1 || v.width > R.verge[1] + 0.1)
      fail(`the verge at ${m0(v.start)} is ${v.width} m deep, use ${R.verge.join("-")}`);
    if (length < R.vergeLong[0] - 0.1 || length > R.vergeLong[1] + 0.1)
      fail(`the verge at ${m0(v.start)} is ${m0(length)} m long, use ${R.vergeLong.join("-")}`);
    for (const [name, from, to] of zones)
      if (v.start < to && v.end > from) fail(`the verge at ${m0(v.start)} is in the ${name}`);
  }

  // Everything that stands or lies on the road.
  const together = (a, b) => [1, 2, 3].some((l) => road.present(a, l) && road.present(b, l));
  const place = (d, lane, what, margin, piece = {}) => {
    const { left, right } = road.edges(d);
    if (lane < margin - left || lane > right - margin) fail(`${what} at ${m0(d)}, lane ${lane}, is off the road`);
    if (d > flight.start - 2 && d < flight.end + 2) fail(`${what} at ${m0(d)} is in the glide`);
    if (gaps.some((g) => d > g.start - 3 && d < g.end + 3)) fail(`${what} at ${m0(d)} is over a gap`);
    if (d > flight.end && d < flight.merge && lane > -0.5 && lane < 12)
      notes.push(`${what} at ${m0(d)} is under or on the raised landing deck`);
    for (const s of def.islands)
      if (together(s, piece) && road.between(d, s.start - 3, s.end + 3) && Math.abs(lane - s.lane) < s.half + 1.5)
        fail(`${what} at ${m0(d)} touches an island`);
  };
  def.pads.forEach(([d, lane]) => place(d, lane, "the pad", 2.2));
  def.hazards.forEach(([d, lane, laps]) => place(d, lane, "the cone", 1.4, { laps }));
  // Coins teach the way, so a line of them must never lead into trouble.
  for (const [d, lane, up = 0, laps] of coins) {
    const { left, right } = road.edges(d);
    // Coins may also lie on rough ground, for whoever ended up there.
    if (lane < 1.6 - left - road.verge(-1, d) || lane > right + road.verge(1, d) - 1.6)
      fail(`the coin at ${m0(d)}, lane ${lane}, is within 1.6 m of the edge`);
    if (d > flight.ramp && d < flight.merge) fail(`the coin at ${m0(d)} is in the glide`);
    if (up > 3.5) fail(`the coin at ${m0(d)} hangs ${up} m up, out of reach of a jump`);
    const shared = (piece) => together(piece, { laps });
    for (const s of def.islands)
      if (
        shared(s) &&
        road.between(d, s.start - 1.6, s.end + 1.6) &&
        Math.abs(lane - s.lane) < road.islandHalf(s, d) + 1.6
      )
        fail(`the coin at ${m0(d)} is within 1.6 m of an island`);
    for (const m of movers)
      if (shared(m) && Math.abs(d - m.at) < 4 && up < 1.5 && Math.abs(lane - m.lane) < (m.reach ?? 0) + m.radius + 0.95)
        fail(`the coin at ${m0(d)} leads into the ${m.kind} mover`);
  }
  kickers.forEach((k) => place(k.at, k.lane, "the ramp", k.half + 0.4, k));
  movers.forEach((m) =>
    [-(m.reach ?? 0), m.reach ?? 0].forEach((off) =>
      place(m.at, m.lane + off, `the ${m.kind} mover`, m.radius - 0.5, m),
    ),
  );
  // Whatever walks across, one side always stays open.
  for (const m of movers) {
    const { left, right } = road.edges(m.at),
      half = m.radius + 0.95;
    let least = Infinity;
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      const lane = m.lane + u * (m.reach ?? 0);
      least = Math.min(least, Math.max(lane - half + left, right - lane - half));
    }
    if (least < R.mover - 0.1) fail(`the ${m.kind} mover at ${m0(m.at)} leaves only ${m1(least)} m to pass, needs ${R.mover}`);
  }
  for (const c of currents) if (!(c.start < c.end)) fail(`the current at ${m0(c.start)} must not cross the start line`);
  for (const d of def.items) {
    if (d > flight.ramp - 4 && d < flight.merge) fail(`the item row at ${m0(d)} is in the glide`);
    if (def.islands.some((s) => road.between(d, s.start - 4, s.end + 4)))
      fail(`the item row at ${m0(d)} runs into an island`);
    if (gaps.some((g) => d > g.start - 4 && d < g.end + 6)) fail(`the item row at ${m0(d)} is over a gap`);
  }

  // The story.
  for (const onLap of [1, 2, 3]) {
    const beats = def.story.filter((b) => b.lap === onLap);
    if (beats.length < 3 || beats.length > 5) fail(`lap ${onLap} has ${beats.length} captions, use 3-5`);
    beats.forEach((b, i) => {
      if (b.say.length > 42) fail(`caption of ${b.say.length} letters, keep it near 40: ${b.say}`);
      if (i && b.at - beats[i - 1].at < 90)
        fail(`captions at ${m0(beats[i - 1].at)} and ${m0(b.at)} on lap ${onLap} are too close to read`);
    });
  }

  // Jumps made by the road itself.
  const natural = (speed) =>
    airtime(road.elevation, lap, speed, water.end).filter(
      (j) =>
        j.time > 0.3 &&
        !(j.from > flight.ramp - 6 && j.from < flight.end + 6) &&
        !(j.from > water.start - 8 && j.from < water.end + 4),
    );
  const jumps = natural(cruise),
    boostedJumps = natural(boosted);
  for (const j of boostedJumps) {
    const radius = 1 / Math.abs(road.curvature(j.to + 6));
    if (radius < 26) notes.push(`a boosted jump from ${m0(j.from)} lands at ${m0(j.to)} in a ${m0(radius)} m bend`);
  }
  return {
    road,
    stations,
    problems,
    notes,
    tightest,
    steepest,
    comfortable: comfortable / divisions,
    branches,
    jumps,
    boostedJumps,
  };
}

function checkBranch(f, { def, road, stations, zones, fail, notes, R }) {
  const { lap } = road,
    side = f.side < 0 ? "left" : "right",
    main = mod(f.exit - f.entry, lap),
    n = Math.max(24, Math.round(f.length / 2)),
    pace = f.length / n;
  const say = (text) => fail(`${f.name}: ${text}`);
  if (f.entry > f.exit) say("must not cross the start line");
  // A gap may lie beside a branch, the game keeps the two roads apart.
  for (const [name, from, to] of zones)
    if (f.entry < to && f.exit > from && !(R === STREET && name.startsWith("gap") && f.entry < from - 20 && f.exit > to + 20)) say(`overlaps the ${name}`);

  for (const mouth of [f.entry, f.exit]) {
    const around = (reach) => Array.from({ length: Math.round((2 * reach) / 5) + 1 }, (_, i) => mouth - reach + 5 * i);
    const wanted = R.mouthHalf(f),
      narrow = around(R.mouthReach).find((d) => road.edges(d)[side] < wanted - 0.05);
    if (narrow !== undefined)
      say(
        `the ${side} half is only ${m1(road.edges(narrow)[side])} at ${m0(narrow)}, needs ${wanted} for ${R.mouthReach} m round the mouth at ${m0(mouth)}`,
      );
    const uneven = around(R.mouthLevel).find((d) => Math.abs(road.elevation(d) - road.elevation(mouth)) > 0.35);
    if (uneven !== undefined) say(`the road is not level for ${R.mouthLevel} m round the mouth at ${m0(mouth)}`);
    const pieces = [
      ...def.verges.filter((v) => v.side === f.side),
      ...def.islands.filter((s) => Math.sign(s.lane - s.half * f.side) === f.side || Math.abs(s.lane) < 2),
    ];
    for (const v of pieces) {
      const half = mod(v.end - v.start, lap) / 2,
        away = Math.abs(mod(v.start + half - mouth + lap / 2, lap) - lap / 2) - half;
      if (away < R.mouthFree) say(`the verge or island at ${m0(v.start)} is within ${R.mouthFree} m of the mouth at ${m0(mouth)}`);
    }
  }

  if (f.mouth !== undefined) {
    const soon = [4, 8, 12].find((m) => Math.abs(road.curvature(f.entry + m)) > 1 / 30);
    if (soon) notes.push(`${f.name}: the street already bends ${soon} m behind the opening at ${m0(f.entry)}, 12 m straight are easier to steer into`);
  }

  // The branch as a road of its own.
  const places = Array.from({ length: n + 1 }, (_, i) => {
    const p = f.at(i / n);
    return { u: i / n, m: i * pace, x: p.x, z: p.z, y: f.height(i / n) };
  });
  places.forEach((p, i) => {
    const a = places[Math.max(0, i - 1)],
      b = places[Math.min(n, i + 1)],
      length = Math.hypot(b.x - a.x, b.z - a.z);
    p.t = [(b.x - a.x) / length, (b.z - a.z) / length];
  });
  let tightest = { radius: Infinity, m: 0 },
    steepest = 0,
    steep = -Infinity;
  for (let i = 1; i < n; i++) {
    const a = places[i - 1],
      p = places[i],
      b = places[i + 1];
    p.curve = Math.atan2(a.t[0] * b.t[1] - a.t[1] * b.t[0], a.t[0] * b.t[0] + a.t[1] * b.t[1]) / (2 * pace);
    const radius = 1 / Math.max(1e-6, Math.abs(p.curve)),
      slope = (b.y - a.y) / (2 * pace);
    if (radius < tightest.radius) tightest = { radius, m: p.m };
    if (f.gap && b.u > f.gap.start - 0.01 && a.u < f.gap.end + 0.01) continue;
    if (Math.abs(slope) > Math.abs(steepest)) steepest = slope;
    if (slope > 0.225 && i > steep + 8) {
      say(`climbs ${m0(slope * 100)}% at ${m0(p.m)} m`);
      steep = i;
    }
  }
  if (tightest.radius < R.branch - 0.2)
    say(`radius ${m1(tightest.radius)} at ${m0(tightest.m)} of ${m0(f.length)} m, needs ${R.branch}`);
  for (const [u, d] of [
    [0, f.entry],
    [1, f.exit],
  ])
    if (Math.abs(f.height(u) - road.elevation(d)) > 0.3)
      say(`the mouth at ${m0(d)} is ${m1(road.elevation(d))} high, the branch says ${m1(f.height(u))}`);
  const saved = main - f.length;
  // A trick looks like the best way of all and costs a few seconds. It may well
  // be shorter, its bends make it slow, so it is judged by the clock instead.
  // One that catches the late ones in a garden may win more, it costs as much.
  const most = f.gap && R === STREET ? 140 : R.saves;
  if (f.trick ? Math.abs(saved) > 90 : saved > most || saved < -2) say(`saves ${m0(saved)} m, keep it between 0 and ${most}`);
  if (f.gap) {
    const length = (f.gap.end - f.gap.start) * f.length,
      middle = places[Math.round(((f.gap.start + f.gap.end) / 2) * n)];
    if (length > 34 || length < 10) say(`its gap is ${m0(length)} m, use 10-34`);
    if (Math.abs(middle.curve ?? 0) > 1 / 60) say("its gap is on a bend");
  }

  // The branch against the main road. Near a mouth the two lie on each other
  // and have to agree. Further on they need room or height.
  const clashes = new Map(),
    banked = [];
  for (const p of places) {
    const across = [
      [p.x + p.t[1] * f.half, p.z - p.t[0] * f.half],
      [p.x - p.t[1] * f.half, p.z + p.t[0] * f.half],
    ];
    for (const s of stations) {
      if (Math.hypot(s.p.x - p.x, s.p.z - p.z) > 40) continue;
      const clear = apart(across, s.across),
        height = p.y - s.y,
        lapOff = Math.min(Math.abs(s.d - f.entry), Math.abs(s.d - f.exit)),
        branchOff = Math.min(p.m, f.length - p.m);
      if (lapOff < 72 && branchOff < 64) {
        // Round its gap a branch stands over the garden that catches the late ones.
        const garden = f.gap && height > 0.8 && p.m > f.gap.start * f.length - 14 && p.m < f.gap.end * f.length + 8;
        if (clear < 0.3 && !garden && Math.abs(height) > 0.8 && Math.abs(height) < R.storey)
          clashes.set(
            "mouth",
            `${m1(height)} m above the road while still over it, ${m0(p.m)} m along (lap ${m0(s.d)})`,
          );
        if (clear < 0.3 && Math.abs(height) < R.storey && Math.abs(road.bank(s.d)) > 0.8) banked.push(s.d);
        continue;
      }
      const underGlide = s.d > def.flight.start && s.d < def.flight.end && s.y > p.y + 7;
      if (clear < 3 && Math.abs(height) < R.storey && !underGlide)
        clashes.set(
          Math.round(s.d / 40),
          `${m1(clear)} m beside the road at ${m0(s.d)}, ${m1(height)} m of height (${m0(p.m)} m along)`,
        );
    }
  }
  for (const text of clashes.values()) say(text);
  for (const mouth of [f.entry, f.exit]) {
    const here = banked.filter((d) => Math.abs(d - mouth) < 72);
    if (here.length)
      say(
        `the road is banked at ${m0(Math.min(...here))}-${m0(Math.max(...here))} where the decks still touch, keep it flat until they part`,
      );
  }
  const jumps = airtime((m) => f.height(m / f.length), f.length, cruise).filter((j) => j.time > 0.25);
  return {
    name: f.name,
    side: f.side,
    laps: f.laps,
    entry: f.entry,
    exit: f.exit,
    main,
    length: f.length,
    saved,
    tightest,
    steepest,
    jumps,
    gap: !!f.gap,
    places,
  };
}
