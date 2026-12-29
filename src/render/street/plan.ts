import { mulberry32 } from "../../game/random";
import { curve, edges, flight, forks, gaps, highLanding, laneHeight, routeLength, trackId, upperOffset, verge, water } from "../course";

// Where the houses of a street race stand. This file only plans. It walks along
// both kerbs of every road of the selected layout and hands out building plots,
// so a new layout is a city as soon as it loads. What the houses look like is
// decided elsewhere. All in metres.

/** From the paint to the house fronts: the rail, its lanterns, a kerb stone. */
const PAVEMENT = 2.3;
/** Room to stand at the start, for the gate, the guests and the grid. */
const FORECOURT = { before: 30, after: 42, wide: 9 };
/** No front may come nearer than this to any road, its own included. */
const CLOSE = PAVEMENT - 0.4;
const FLOOR = 4;
const STEP = 1.5;
const DEEP = 13;
const THIN = 0.4;
/** Wings are wider than wheels, and signs stick out. */
const WINGS = 3.7;
/** The arcade: from the front to the wall of the culvert that road.py builds,
 * and from the water to its roof. */
const ARCADE = { deep: 2, high: 6.3 };
/** From the rail to the parapet of the roof deck, and to the columns of the car
 * park. */
const RIM = { roof: 8.5, park: 2.6 };
/** Extra pavement at the big crossing, for everybody who waits there. */
const PLAZA = 3.6;
/** Metres of straight front a corner house has on either side of its corner. */
const CORNER = 5.5;
/** What a kart, the chase camera and a sign above them need. */
const HEADROOM = 8;
/** Below a deck there is half a metre of slab and girders. */
const SLAB = 2.2;

export interface Corner {
  x: number;
  z: number;
  /** Unit vector away from the road. */
  outX: number;
  outZ: number;
  /** Height of the pavement here. */
  street: number;
  /** The corner behind this one, at the back of the house. */
  backX: number;
  backZ: number;
  /** Metres along the road. */
  d: number;
}
/** An ordinary street, the canyon under a leap, or the flooded arcade. On a
 * roof deck and inside a car park nobody builds houses. */
export type Place = "street" | "leap" | "water" | "roof" | "park";
/** A part of the main road with a character of its own, in lap metres. The
 * big crossing has houses like any street, and screens on every one of them. */
export interface Quarter {
  kind: "roof" | "crossing" | "park";
  from: number;
  to: number;
}
/** The rim of a roof deck, or of a floor of the car park: its outer edge, seen
 * like the front of a house. */
export interface Rim {
  place: "roof" | "park";
  side: -1 | 1;
  line: Corner[];
  /** Lowest street around it. */
  foot: number;
}
export interface Lot {
  place: Place;
  /** Corners of the front, in driving direction. Two on a straight, more where
   * a house wraps round a bend. */
  front: Corner[];
  /** Level of the ground floor, and how far down the walls reach. */
  street: number;
  foot: number;
  /** Highest a roof may be, because something passes above. */
  ceiling: number;
  floors: number;
  /** 0 is the main road, 1 to 3 are its branches. */
  deck: number;
  side: -1 | 1;
  /** Degrees the front turns. Positive wraps round the inside of a bend. */
  turn: number;
  /** Length of the front. */
  wide: number;
  /** Metres it stands back from its neighbours' line. Room for things. */
  yard: number;
  /** It stands at the big crossing. */
  crossing: boolean;
  /** The bend it belongs to, or -1. `star` is the one house of a bend that a
   * driver looks at all the way in. */
  bend: number;
  star: boolean;
  /** Metres along its road, at the middle of the front. */
  d: number;
  seed: number;
}
/** A corner of the main road, 25 degrees or more. */
export interface Bend {
  from: number;
  to: number;
  /** Positive turns right. */
  degrees: number;
}
/** What closes the mouth of an alley on the laps on which it is shut. */
export interface Gate {
  /** The laps on which it is open. */
  laps: readonly number[];
  side: -1 | 1;
  /** Along the kerb, from house to house, in driving direction. */
  front: Corner[];
}
/** Something big that the story needs, and that people should see. */
export interface Landmark {
  x: number;
  z: number;
  /** Nobody builds nearer than this. */
  clear: number;
  /** Half the width that should be seen. */
  half: number;
  /** From lap metre `from` to `to` it is seen from height `low` upwards. Houses
   * in between stay lower, and where even a shop would be in the way there is
   * none. */
  views: { from: number; to: number; low: number }[];
}
/** Paving between the rail and whatever stands behind it. */
export interface Paving {
  /** Pairs of points, at the rail and at the wall. */
  edge: { d: number; x: number; z: number; y: number; toX: number; toZ: number }[];
  deck: number;
  place: Place;
}
export interface Tower {
  x: number;
  z: number;
  half: number;
  foot: number;
  top: number;
  seed: number;
}
export interface StreetPlan {
  /** How high something of this half width may be here, for the landmarks. */
  view(x: number, z: number, reach: number): number;
  lots: Lot[];
  gates: Gate[];
  rims: Rim[];
  bends: Bend[];
  paving: Paving[];
  towers: Tower[];
  /** Ground under and between the houses. NaN where a road runs too deep. */
  ground: { x: number; z: number; cell: number; cols: number; rows: number; y: Float32Array };
}

interface Way {
  length: number;
  loop: boolean;
  /** Centre, right-hand unit vector, height and reach of the road at `d`. */
  at(d: number): { x: number; z: number; rx: number; rz: number; y(lane: number): number; left: number; right: number };
  /** Nobody drives here, everybody flies. */
  air(d: number): boolean;
  /** The scenery draws this stretch itself, houses and pavement keep out. */
  bare?(d: number): boolean;
  /** Under a leap the houses stand on a street of their own, this deep. */
  floor(d: number): number;
}
const lap = routeLength();
const mod = (d: number) => ((d % lap) + lap) % lap;
const ease = (u: number) => {
  u = Math.min(1, Math.max(0, u));
  return u * u * (3 - 2 * u);
};

function mainWay(): Way {
  const air = (d: number) => (d > flight.start && d < flight.end) || gaps.some((g) => d > g.start && d < g.end);
  return {
    length: lap,
    loop: true,
    at(d) {
      const t = mod(d) / lap,
        p = curve.getPointAt(t),
        f = curve.getTangentAt(t),
        e = edges(t),
        v = verge(t);
      return { x: p.x, z: p.z, rx: -f.z, rz: f.x, y: (lane) => laneHeight(t, lane), left: e.left + v.left, right: e.right + v.right };
    },
    air: (d) => air(mod(d)),
    floor(d) {
      const hop = [flight, ...gaps].find((g) => mod(d) >= g.start && mod(d) <= g.end);
      // A little below the landing, so that you fly in over the shop signs.
      return hop ? Math.min(laneHeight(mod(hop.start - 0.5) / lap, 0), laneHeight(mod(hop.end + 0.5) / lap, 0)) - 4 : 0;
    },
  };
}
function branchWay(f: (typeof forks)[number]): Way {
  const air = (d: number) => !!f.gap && d > f.gap.start * f.length && d < f.gap.end * f.length;
  return {
    length: f.length,
    loop: false,
    at(d) {
      const u = Math.min(1, Math.max(0, d / f.length));
      const p = f.point(u),
        a = f.point(Math.max(0, u - 0.004)),
        b = f.point(Math.min(1, u + 0.004)),
        n = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      return { x: p.x, z: p.z, rx: -(b.z - a.z) / n, rz: (b.x - a.x) / n, y: () => p.y, left: f.half, right: f.half };
    },
    air,
    bare: (d) => !!f.bare && d >= f.bare[0] && d <= f.bare[1],
    floor: () => (f.gap ? Math.min(f.height(f.gap.start), f.height(f.gap.end)) - 4 : 0),
  };
}

/** Every road as discs, sorted into a grid, to ask who is near a point. */
class Roads {
  private readonly cells = new Map<number, number[]>();
  private readonly disc: number[] = [];
  private static readonly CELL = 12;
  readonly box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  constructor(ways: Way[]) {
    ways.forEach((way, k) => {
      const n = Math.ceil(way.length / 1.8);
      for (let i = 0; i <= n; i++) {
        const d = (i * way.length) / n,
          s = way.at(d),
          shift = (s.right - s.left) / 2,
          half = (s.right + s.left) / 2;
        this.add(s.x + s.rx * shift, s.z + s.rz * shift, half, s.y(shift), way.air(d), way.air(d) ? way.floor(d) : Math.min(s.y(-s.left), s.y(s.right)));
        // Whoever glides in high lands on a deck of its own.
        if (highLanding.raised && !k && d > flight.end && d < highLanding.end) this.add(s.x + s.rx * highLanding.lane, s.z + s.rz * highLanding.lane, highLanding.halfWidth + 1, s.y(highLanding.lane) + upperOffset(d), false);
      }
    });
  }
  /** `edge` is the lower side of a banked road, or the street under a leap. */
  private add(x: number, z: number, half: number, y: number, air: boolean, edge = y) {
    const id = this.disc.length;
    this.disc.push(x, z, half, y, air ? 1 : 0, edge);
    // It signs in everywhere it reaches, so that a question looks at few cells.
    const { CELL } = Roads;
    for (let i = Math.floor((x - half) / CELL); i <= Math.floor((x + half) / CELL); i++)
      for (let j = Math.floor((z - half) / CELL); j <= Math.floor((z + half) / CELL); j++) {
        const cell = this.cells.get(i * 4096 + j);
        if (cell) cell.push(id);
        else this.cells.set(i * 4096 + j, [id]);
      }
    this.box.x0 = Math.min(this.box.x0, x);
    this.box.x1 = Math.max(this.box.x1, x);
    this.box.z0 = Math.min(this.box.z0, z);
    this.box.z1 = Math.max(this.box.z1, z);
  }
  /** Calls back with the free metres to the edge of every road near a point.
   * The same piece of road may come more than once. */
  near(x: number, z: number, reach: number, each: (gap: number, y: number, air: boolean, edge: number) => void) {
    const { CELL } = Roads,
      { disc } = this;
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++)
      for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) {
        const cell = this.cells.get(i * 4096 + j);
        if (!cell) continue;
        for (const id of cell) {
          const [dx, dz, far] = [x - disc[id], z - disc[id + 1], reach + disc[id + 2]];
          if (dx * dx + dz * dz < far * far) each(Math.sqrt(dx * dx + dz * dz) - disc[id + 2], disc[id + 3], disc[id + 4] === 1, disc[id + 5]);
        }
      }
  }
  /** What may stand at a point whose street lies at height `y`: nothing, or
   * walls between `low` and `high`. `below` asks for a floor, which does not
   * mind who flies over it. */
  room(x: number, z: number, y: number, close: number, below = false) {
    let [free, low, high] = [true, -Infinity, Infinity];
    this.near(x, z, close, (_, road, air) => {
      if (air) high = Math.min(high, below ? Infinity : road - 6);
      else if (road - y > 5.5) high = Math.min(high, road - SLAB);
      else if (road - y < -5.5) low = Math.max(low, road + HEADROOM);
      else free = false;
    });
    return { free: free && high - y > 5 && low < y - 0.2, low, high };
  }
}

/** Ground that is built on already, metre by metre. */
class Built {
  private readonly cells = new Set<number>();
  private key = (x: number, z: number) => Math.round(x) * 8192 + Math.round(z);
  /** Every square metre of a house, `u` along its front and `back` behind it,
   * leaving out the walls it shares with its neighbours. */
  private *inside(front: Corner[], back: number) {
    for (let i = 1; i < front.length; i++) {
      const [p, q] = [front[i - 1], front[i]],
        wide = Math.hypot(q.x - p.x, q.z - p.z),
        [from, to] = [i > 1 ? 0 : 1.2, wide - (i < front.length - 1 ? 0 : 1.2)];
      for (let at = from; at <= to + 0.01; at += 0.6) {
        const u = at / wide,
          mix = (a: number, b: number, c: number, d: number) => (a + (b - a) * u) * (1 - back) + (c + (d - c) * u) * back;
        yield this.key(mix(p.x, q.x, p.backX, q.backX), mix(p.z, q.z, p.backZ, q.backZ));
      }
    }
  }
  /** Shorten a house until it stands on free ground, then claim the ground. */
  claim(front: Corner[]) {
    const far = Math.max(...front.map((p) => Math.hypot(p.backX - p.x, p.backZ - p.z))),
      steps = Math.ceil(far / 0.6);
    let n = 1;
    while (n <= steps && ![...this.inside(front, n / steps)].some((k) => this.cells.has(k))) n++;
    const share = steps ? Math.max((n - 1) / steps, Math.min(1, THIN / far)) : 0;
    for (const p of front) [p.backX, p.backZ] = [p.x + (p.backX - p.x) * share, p.z + (p.backZ - p.z) * share];
    for (let k = 0; k <= steps; k++) for (const key of this.inside(front, k / Math.max(1, steps))) this.cells.add(key);
  }
}

/** On a hill streets lie above each other. Whatever stands there has to reach
 * down to the lowest one around it, or it hangs in the air for those below. */
function bedrock(roads: Roads, x: number, z: number, otherwise: number) {
  let least = Infinity;
  roads.near(x, z, 42, (_, y, air) => {
    if (!air) least = Math.min(least, y);
  });
  return Math.min(least, otherwise) - 3;
}

interface Spot extends Corner {
  place: Place;
  free: boolean;
  low: number;
  high: number;
  /** Length of the kerb line so far. */
  s: number;
}

const within = (d: number, q: { from: number; to: number }) => mod(d - q.from) <= mod(q.to - q.from);

/** Walk one kerb and note where a house may stand. */
function walk(way: Way, side: -1 | 1, roads: Roads, main: boolean, quarters: Quarter[] = []): Spot[] {
  const n = Math.ceil(way.length / STEP),
    spots: Spot[] = [];
  for (let i = 0; i <= n; i++) {
    const d = (i * way.length) / n,
      r = way.at(d);
    let setback = PAVEMENT;
    if (main) {
      const past = d > lap / 2 ? d - lap : d;
      const { before, after, wide } = FORECOURT;
      setback += (wide - PAVEMENT) * ease((past + before) / 14) * ease((after - past) / 14);
    }
    const quarter = main ? quarters.find((q) => q.kind !== "crossing" && within(d, q)) : undefined;
    const place: Place = way.air(d) ? "leap" : main && mod(d) > water.start && mod(d) < water.end ? "water" : quarter && quarter.kind !== "crossing" ? quarter.kind : "street";
    const kerb = side < 0 ? -r.left : r.right;
    if (place === "leap") setback = WINGS;
    const cross = main && place === "street" && quarters.find((q) => q.kind === "crossing" && within(d, q));
    if (cross) setback += PLAZA * ease(Math.min(mod(d - cross.from), mod(cross.to - d)) / 14);
    if ((place === "roof" || place === "park") && quarter) {
      // As wide as there is room for, and narrow where the deck begins and ends.
      const ends = Math.min(mod(d - quarter.from), mod(quarter.to - d));
      setback = PAVEMENT + (RIM[place] - PAVEMENT) * ease(ends / 12);
      const free = (out: number) => roads.room(r.x + r.rx * (kerb + side * out), r.z + r.rz * (kerb + side * out), r.y(kerb), 1.1).free;
      while (setback > 1.4 && !free(setback)) setback -= 0.6;
    }
    const lane = kerb + side * setback;
    const [x, z, y] = [r.x + r.rx * lane, r.z + r.rz * lane, place === "leap" ? way.floor(d) : r.y(kerb)];
    const spot: Spot = { place, x, z, outX: r.rx * side, outZ: r.rz * side, street: y, backX: x, backZ: z, d, free: false, low: -Infinity, high: Infinity, s: 0 };
    const last = spots[spots.length - 1];
    // Inside a very tight bend the kerb line can run backwards. Stand still.
    if (last) {
      const forward = r.rz * (x - last.x) - r.rx * (z - last.z);
      spot.s = last.s + (forward < 0.05 ? 0 : Math.hypot(x - last.x, z - last.z));
      if (forward < 0.05) [spot.x, spot.z] = [last.x, last.z];
    }
    Object.assign(spot, roads.room(spot.x, spot.z, y, CLOSE));
    if (place === "roof" || place === "park" || way.bare?.(d)) spot.free = false;
    if (place === "water") spot.high = Math.min(spot.high, water.surface + ARCADE.high);
    // The gate stands on the line.
    if (main && place === "street" && trackId === "tokyo" && Math.min(d, lap - d) < 5) spot.free = false;
    spots.push(spot);
  }
  return spots;
}

const between = (a: Spot, b: Spot, u: number): Spot => {
  const mix = (p: number, q: number) => p + (q - p) * u;
  const [ox, oz] = [mix(a.outX, b.outX), mix(a.outZ, b.outZ)],
    n = Math.hypot(ox, oz) || 1;
  return {
    place: a.place, x: mix(a.x, b.x), z: mix(a.z, b.z), outX: ox / n, outZ: oz / n, street: mix(a.street, b.street), backX: 0, backZ: 0, d: mix(a.d, b.d),
    free: true, low: Math.max(a.low, b.low), high: Math.min(a.high, b.high), s: mix(a.s, b.s),
  };
};
/** The kerb line at length `s`. */
function along(spots: Spot[], s: number) {
  let i = 1;
  while (i < spots.length - 1 && spots[i].s < s) i++;
  const [a, b] = [spots[i - 1], spots[i]];
  return between(a, b, b.s > a.s ? Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s))) : 0);
}
/** Degrees that a stretch of the kerb turns. Positive bends round the house. */
function turning(a: Corner, b: Corner, side: number) {
  const by = Math.atan2(a.outX * b.outZ - a.outZ * b.outX, a.outX * b.outX + a.outZ * b.outZ);
  return (by * side * 180) / Math.PI;
}

function plots(spots: Spot[], side: -1 | 1, deck: number, roads: Roads, built: Built, random: () => number): Lot[] {
  const [from, to] = [spots[0].s, spots[spots.length - 1].s];
  if (to - from < 3) return [];
  // Corner houses first: one front that wraps round the whole inside of a bend.
  const cuts = [from];
  let i = 1;
  while (i < spots.length) {
    const bend = turning(spots[i - 1], spots[i], side) / Math.max(0.2, spots[i].s - spots[i - 1].s);
    if (bend < 2.2) {
      i++;
      continue;
    }
    let j = i;
    while (j < spots.length && turning(spots[j - 1], spots[j], side) / Math.max(0.2, spots[j].s - spots[j - 1].s) > 1.6) j++;
    const a = Math.max(from, spots[i - 1].s - CORNER),
      b = Math.min(to, spots[j - 1].s + CORNER);
    if (turning(spots[i - 1], spots[j - 1], side) > 28 && b - a < 34) {
      if (a - cuts[cuts.length - 1] > 4) cuts.push(a);
      if (b - cuts[cuts.length - 1] > 4) cuts.push(b);
    }
    i = Math.max(j, i + 1);
  }
  if (to - cuts[cuts.length - 1] < 4 && cuts.length > 1) cuts.pop();
  cuts.push(to);

  const lots: Lot[] = [];
  for (let c = 0; c + 1 < cuts.length; c++) {
    const [a, b] = [along(spots, cuts[c]), along(spots, cuts[c + 1])],
      whole = cuts[c + 1] - cuts[c];
    const corner = turning(a, b, side) > 28 && whole < 38;
    const n = corner ? 1 : Math.max(1, Math.round(whole / (8.5 + random() * 4)));
    // Neighbours are never equally wide.
    const shares = Array.from({ length: n }, () => 0.6 + random() * 0.95),
      sum = shares.reduce((p, q) => p + q, 0);
    let s = cuts[c];
    for (const share of shares) {
      const end = s + (whole * share) / sum;
      // Now and then a slit is left between two houses, just wide enough for
      // a drainpipe and a cat.
      const slit = !corner && end - s > 7 && random() < 0.3 ? 0.8 + random() * 0.8 : 0;
      const lot = house(spots, s + slit, end, side, deck, roads, built, random, lots[lots.length - 1]?.floors ?? 0);
      if (lot) lots.push(lot);
      s = end;
    }
  }
  return lots;
}

/** A plain house has a straight front. It stands back far enough to stay off
 * the pavement where the kerb curves, or further if it likes. */
function straight(spots: Spot[], s0: number, s1: number, yard: number, roads: Roads): Spot[] | null {
  const [p, q] = [along(spots, s0), along(spots, s1)],
    n = Math.hypot(q.x - p.x, q.z - p.z);
  if (n < 2) return null;
  let [ox, oz] = [(q.z - p.z) / n, (p.x - q.x) / n];
  if (ox * p.outX + oz * p.outZ < 0) [ox, oz] = [-ox, -oz];
  let back = 0;
  for (let k = 1; k < 8; k++) {
    const m = along(spots, s0 + ((s1 - s0) * k) / 8);
    back = Math.max(back, (m.x - p.x) * ox + (m.z - p.z) * oz);
  }
  back += yard;
  const front = [p, q].map((c) => ({ ...c, x: c.x + ox * back, z: c.z + oz * back, outX: ox, outZ: oz }));
  if (back > 0.05)
    for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      const r = roads.room(front[0].x + (front[1].x - front[0].x) * u, front[0].z + (front[1].z - front[0].z) * u, p.street, CLOSE);
      if (!r.free) return null;
    }
  return front;
}

function house(spots: Spot[], s0: number, s1: number, side: -1 | 1, deck: number, roads: Roads, built: Built, random: () => number, before: number): Lot | null {
  const bent = turning(along(spots, s0), along(spots, s1), side);
  const yard = s1 - s0 > 5 && random() < 0.42 ? 0.5 + random() * 1.7 : 0;
  let front = Math.abs(bent) < 30 ? (straight(spots, s0, s1, yard, roads) ?? straight(spots, s0, s1, 0, roads)) : null;
  const plain = !!front;
  if (!front) {
    // Corner houses follow the kerb. Add corners until no part of the front
    // cuts more than a hand into the pavement, or stands back a whole step.
    const bow = (front = [along(spots, s0)]);
    const split = (a: number, b: number, level: number) => {
      const [p, q, m] = [along(spots, a), along(spots, b), along(spots, (a + b) / 2)];
      const sag = (m.x - (p.x + q.x) / 2) * m.outX + (m.z - (p.z + q.z) / 2) * m.outZ;
      if (level < 4 && b - a > 2.4 && (sag > 0.22 || sag < -0.6)) {
        split(a, (a + b) / 2, level + 1);
        split((a + b) / 2, b, level + 1);
      } else bow.push(q);
    };
    split(s0, s1, 0);
  }
  const street = Math.max(...front.map((p) => p.street));
  let [low, high] = [-Infinity, Infinity];
  for (let s = s0; s <= s1 + 0.01; s += Math.max(0.5, (s1 - s0) / 6)) {
    const p = along(spots, s);
    [low, high] = [Math.max(low, p.low), Math.min(high, p.high)];
  }
  // A corner house stands on the corner of its block, so the walls at its two
  // ends meet behind it. Any other house reaches straight back.
  const [p, q] = [front[0], front[front.length - 1]],
    turn = turning(p, q, side);
  const cross = p.outX * q.outZ - p.outZ * q.outX,
    meet = Math.abs(cross) > 0.3 ? ((q.x - p.x) * q.outZ - (q.z - p.z) * q.outX) / cross : 0;
  const { place } = front[0],
    deep = place === "water" ? ARCADE.deep : DEEP;
  const block = !plain && turn > 30 && meet > 1.5 && meet < deep * 1.6;
  front.forEach((c, i) => {
    let most = deep;
    if (block) [c.backX, c.backZ] = [p.x + p.outX * meet, p.z + p.outZ * meet];
    else {
      // Walls that lean towards each other must not cross behind the front.
      for (const o of [front[i - 1], front[i + 1]]) {
        if (!o) continue;
        const angle = (turning(o.d < c.d ? o : c, o.d < c.d ? c : o, side) * Math.PI) / 180;
        if (angle > 0.02) most = Math.min(most, (0.86 * Math.hypot(c.x - o.x, c.z - o.z)) / angle);
      }
      [c.backX, c.backZ] = [c.x + c.outX * most, c.z + c.outZ * most];
    }
    const [dx, dz] = [c.backX - c.x, c.backZ - c.z],
      far = Math.hypot(dx, dz);
    // Even a house squeezed in between two roads has a front and a back.
    let depth = THIN;
    for (let to = 1.2; to <= far; to += 1.2) {
      const r = roads.room(c.x + (dx / far) * to, c.z + (dz / far) * to, street, PAVEMENT + 1);
      if (!r.free || r.high < street + 9 || r.low > street - 1) break;
      depth = to;
      [low, high] = [Math.max(low, r.low), Math.min(high, r.high)];
    }
    if (far) [c.backX, c.backZ] = [c.x + (dx / far) * depth, c.z + (dz / far) * depth];
  });
  if (high - street < 5) return null;
  built.claim(front);
  // A skyline, not a wall: neighbours differ by two floors or more, and now
  // and then one of them is a tower.
  let floors = 4 + Math.floor(random() ** 1.2 * 7);
  if (Math.abs(floors - before) < 2) floors = before > 6 ? before - 2 - Math.floor(random() * 2) : before + 2 + Math.floor(random() * 3);
  if (random() < 0.08 && before < 11) floors = 12 + Math.floor(random() * 5);
  // A canyon has to be deeper than the leap is high.
  if (place === "leap") floors += 4;
  return {
    place,
    front,
    street,
    // Straight above another street it stops: that one leads under the house.
    foot: low > -Infinity ? low : bedrock(roads, front[0].x, front[0].z, Math.min(...front.map((p) => p.street)) - 4),
    ceiling: high,
    floors: Math.max(1, Math.min(floors, Math.floor((high - street - 1) / FLOOR))),
    deck,
    side,
    turn,
    wide: s1 - s0,
    yard: plain ? yard : 0,
    crossing: false,
    bend: -1,
    star: false,
    d: along(spots, (s0 + s1) / 2).d,
    seed: Math.floor(random() * 1e6),
  };
}

/** Where houses would stand along the main road if a branch were not there. */
function findGates(ways: Way[]): Gate[] {
  const all = new Roads(ways),
    gates: Gate[] = [];
  forks.forEach((f, k) => {
    if (!f.laps || f.laps.length > 2) return;
    const [now, without] = [all, new Roads(ways.filter((_, i) => i !== k + 1))].map((roads) => walk(ways[0], f.side, roads, true));
    const near = (d: number) => mod(d - f.cutIn * lap + 12) < (f.cutOut - f.cutIn) * lap + 24;
    let from = -1;
    for (let i = 0; i <= now.length; i++) {
      const shut = i < now.length && near(now[i].d) && !now[i].free && without[i].free;
      if (shut && from < 0) from = i;
      if (shut || from < 0) continue;
      // Up to the houses on either side.
      const line = without.slice(Math.max(0, from - 1), Math.min(now.length, i + 1));
      from = -1;
      if (line[line.length - 1].s - line[0].s > 3) gates.push({ laps: f.laps, side: f.side, front: line.filter((_, j) => j % 3 === 0 || j === line.length - 1) });
    }
  });
  return gates;
}

/** How high a house may be at a point without hiding a landmark. */
function views(landmarks: Landmark[]) {
  const eyes = landmarks.flatMap((m) =>
    m.views.flatMap(({ from, to, low }) => {
      const span = mod(to - from),
        n = Math.max(1, Math.ceil(span / 9));
      return Array.from({ length: n + 1 }, (_, i) => {
        const t = mod(from + (span * i) / n) / lap,
          p = curve.getPointAt(t),
          far = Math.hypot(m.x - p.x, m.z - p.z);
        return { x: p.x, z: p.z, y: laneHeight(t, 0) + 3.6, ux: (m.x - p.x) / far, uz: (m.z - p.z) / far, far, low, half: m.half };
      });
    }),
  );
  /** NaN where nobody may build at all. `reach` is half the width of a house. */
  return (x: number, z: number, reach: number) => {
    if (landmarks.some((m) => Math.hypot(x - m.x, z - m.z) < m.clear + reach)) return NaN;
    let top = Infinity;
    for (const e of eyes) {
      const u = ((x - e.x) * e.ux + (z - e.z) * e.uz) / e.far,
        off = Math.abs((x - e.x) * e.uz - (z - e.z) * e.ux);
      if (u > 0.02 && u < 1 && off < e.half * u + reach) top = Math.min(top, e.y + (e.low - e.y) * u - 0.5);
    }
    return top;
  };
}

/** A railway on a bridge, along X, high above every street. */
export interface Railway {
  z: number;
  /** Height of the rails. */
  y: number;
  /** From here to there in X nothing stands between it and the start. */
  seen: [from: number, to: number];
}
export interface Wishes {
  railway?: Railway;
  landmarks?: Landmark[];
  quarters?: Quarter[];
  seed?: number;
}
/** Plan the city round the selected layout, and round its landmarks. */
export function planStreet({ landmarks = [], quarters = [], railway, seed = 13 }: Wishes = {}): StreetPlan {
  const random = mulberry32(seed);
  const ways = [mainWay(), ...forks.map(branchWay)],
    roads = new Roads(ways);
  const built = new Built();
  const lots: Lot[] = [],
    rims: Rim[] = [],
    paving: Paving[] = [];
  ways.forEach((way, deck) => {
    for (const side of [-1, 1] as const) {
      const spots = walk(way, side, roads, deck === 0, quarters);
      let rim: Spot[] = [];
      const edge = () => {
        if (rim.length > 2) {
          // Never down into a street that runs below, its own next turn included.
          const low = Math.max(...rim.map((p) => roads.room(p.x, p.z, p.street, 2.5, true).low));
          rims.push({ place: rim[0].place as Rim["place"], side, line: rim, foot: low > -Infinity ? low : bedrock(roads, rim[0].x, rim[0].z, rim[0].street - 4) });
        }
        rim = [];
      };
      for (const p of spots) {
        // In pieces of twelve metres, so that each can have its own things.
        if (rim.length && (rim[0].place !== p.place || p.s - rim[0].s > 12)) {
          const last = rim[rim.length - 1];
          edge();
          if (last.place === p.place) rim.push(last);
        }
        if (landmarks.some((m) => Math.hypot(p.x - m.x, p.z - m.z) < m.clear)) edge();
        else if (p.place === "roof" || p.place === "park") rim.push(p);
      }
      edge();
      let run: Spot[] = [];
      const close = () => {
        if (run.length > 1) lots.push(...plots(run, side, deck, roads, built, random));
        run = [];
      };
      for (const p of spots) {
        if (!p.free || (run.length && run[run.length - 1].place !== p.place)) close();
        if (p.free) run.push(p);
      }
      close();

      // Paving reaches as far out as nothing is in its way.
      let strip: Paving["edge"] = [];
      const lay = () => {
        if (strip.length > 1) paving.push({ edge: strip, deck, place: laid });
        strip = [];
      };
      let laid: Place = "street";
      for (const p of spots) {
        const r = way.at(p.d);
        if (p.place !== laid || way.bare?.(p.d)) lay();
        if (way.bare?.(p.d)) continue;
        laid = p.place;
        if (p.place === "leap") {
          // The street far below, from its middle to the houses.
          if (roads.room(r.x, r.z, p.street, 1, true).free) strip.push({ d: p.d, x: r.x, z: r.z, y: p.street, toX: p.x, toZ: p.z });
          else lay();
          continue;
        }
        const kerb = side < 0 ? -r.left : r.right,
          setback = Math.hypot(p.x - r.x - r.rx * kerb, p.z - r.z - r.rz * kerb);
        let out = 0;
        if (roads.room(r.x + r.rx * (kerb + side * 1.1), r.z + r.rz * (kerb + side * 1.1), p.street, 1).free)
          for (out = 1.1; out < setback; out += 0.6) if (!roads.room(r.x + r.rx * (kerb + side * (out + 0.6)), r.z + r.rz * (kerb + side * (out + 0.6)), p.street, 0.9).free) break;
        if (out < 1.2) {
          lay();
          continue;
        }
        out = Math.min(out, setback) + (p.free ? 0.25 : 0);
        const [a, b] = [kerb + side * 0.9, kerb + side * out];
        strip.push({ d: p.d, x: r.x + r.rx * a, z: r.z + r.rz * a, y: p.street + 0.12, toX: r.x + r.rx * b, toZ: r.z + r.rz * b });
      }
      lay();
    }
  });
  const sight = views(landmarks);
  const limit = (x: number, z: number, reach: number) => {
    const top = sight(x, z, reach);
    if (!railway) return top;
    if (Math.abs(z - railway.z) < 5 + reach) return Math.min(top, railway.y - 3);
    const between = z * Math.sign(railway.z) > 0 && Math.abs(z) < Math.abs(railway.z) && x > railway.seen[0] && x < railway.seen[1];
    return between ? Math.min(top, railway.y - 6) : top;
  };
  for (let i = lots.length - 1; i >= 0; i--) {
    const lot = lots[i],
      [a, b] = [lot.front[0], lot.front[lot.front.length - 1]];
    // Ask at both ends of the front and of the back, and in the middle.
    const spots = [[a.x, a.z], [b.x, b.z], [a.backX, a.backZ], [b.backX, b.backZ], [(a.x + b.x + a.backX + b.backX) / 4, (a.z + b.z + a.backZ + b.backZ) / 4]];
    const top = spots.reduce((least, [x, z]) => Math.min(least, limit(x, z, 1.5)), lot.ceiling);
    if (!(top - lot.street > FLOOR + 1.8)) {
      lots.splice(i, 1);
      continue;
    }
    lot.ceiling = top;
    lot.floors = Math.min(lot.floors, Math.floor((top - lot.street - 1) / FLOOR));
  }
  const ground = levelGround(roads);
  const bends = findBends();
  castStars(lots, bends);
  for (const lot of lots) {
    lot.crossing = !lot.deck && quarters.some((q) => q.kind === "crossing" && within(lot.d, q));
    // Tall enough to carry a screen or two.
    if (lot.crossing) lot.floors = Math.max(lot.floors, Math.min(8 + (lot.seed % 5), Math.floor((lot.ceiling - lot.street - 1) / FLOOR)));
  }
  const roofs = quarters.filter((q) => q.kind === "roof");
  // From the deck you look out over the city, so there it begins lower down.
  const open = (x: number, z: number) =>
    roofs.some((q) => {
      for (let d = 0; d <= mod(q.to - q.from); d += 15) {
        const p = curve.getPointAt(mod(q.from + d) / lap);
        if (Math.hypot(p.x - x, p.z - z) < 75) return true;
      }
      return false;
    });
  return { lots, view: limit, gates: findGates(ways), rims, bends, paving, towers: raiseTowers(roads, random, limit, open), ground };
}

/** The corners of the main road, measured like shape.mjs does it. */
export function findBends(): Bend[] {
  const step = 1.5,
    n = Math.round(lap / step),
    turn = Array.from({ length: n }, (_, i) => {
      // Averaged over nine metres, so that a wobble is no corner.
      const [a, b] = [curve.getTangentAt(mod(i * step - 4.5) / lap), curve.getTangentAt(mod(i * step + 4.5) / lap)];
      return Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / 9;
    });
  const bends: Bend[] = [];
  for (let i = 0; i < n; ) {
    const way = Math.sign(turn[i]);
    let [j, sum] = [i, 0];
    while (j < n && Math.sign(turn[j]) === way && Math.abs(turn[j]) > 1 / 120) sum += turn[j++] * step;
    const degrees = (sum * 180) / Math.PI;
    if (Math.abs(degrees) >= 25) bends.push({ from: i * step, to: j * step, degrees });
    i = Math.max(j, i + 1);
  }
  return bends;
}
/** Tell every house near a bend which one it is, and pick the one house that
 * stands right ahead of a driver on the way in. */
function castStars(lots: Lot[], bends: Bend[]) {
  for (const lot of lots) {
    if (lot.deck) continue;
    let least = 16;
    bends.forEach((b, i) => {
      const away = lot.d >= b.from && lot.d <= b.to ? 0 : Math.min(mod(b.from - lot.d), mod(lot.d - b.to));
      if (away < least) [least, lot.bend] = [away, i];
    });
  }
  bends.forEach((b, i) => {
    const t = mod(b.from - 6) / lap,
      p = curve.getPointAt(t),
      f = curve.getTangentAt(t);
    let [best, most]: [Lot | null, number] = [null, 0.8];
    for (const lot of lots) {
      if (lot.star || lot.bend !== i || lot.side !== (b.degrees > 0 ? -1 : 1)) continue;
      const [a, z] = [lot.front[0], lot.front[lot.front.length - 1]],
        [dx, dz] = [(a.x + z.x) / 2 - p.x, (a.z + z.z) / 2 - p.z];
      const ahead = (dx * f.x + dz * f.z) / (Math.hypot(dx, dz) || 1);
      if (ahead > most) [best, most] = [lot, ahead];
    }
    if (best) best.star = true;
  });
}

/** A coarse floor for the whole city: the height of the lowest road nearby. */
function levelGround(roads: Roads): StreetPlan["ground"] {
  const cell = 7,
    { x0, x1, z0, z1 } = roads.box,
    x = x0 - 70,
    z = z0 - 70;
  const cols = Math.ceil((x1 + 70 - x) / cell) + 1,
    rows = Math.ceil((z1 + 70 - z) / cell) + 1;
  const y = new Float32Array(cols * rows).fill(NaN);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      let [least, level, lowest] = [Infinity, 0, Infinity];
      for (const reach of [12, 40, 110]) {
        roads.near(x + i * cell, z + j * cell, reach, (gap, _, __, road) => {
          if (gap < 10) lowest = Math.min(lowest, road);
          if (gap < least) [least, level] = [gap, road];
        });
        if (least < Infinity) break;
      }
      // Under water, and beneath a bridge, the lower road decides.
      const at = lowest < Infinity ? lowest : level;
      y[j * cols + i] = at < water.surface - 1 ? NaN : at - 1.3;
    }
  return { x, z, cell, cols, rows, y };
}

/** Taller blocks behind the street, so that the sky stays a strip. */
function raiseTowers(roads: Roads, random: () => number, limit: ReturnType<typeof views>, open: (x: number, z: number) => boolean): Tower[] {
  const towers: Tower[] = [],
    { x0, x1, z0, z1 } = roads.box;
  for (let x = x0 - 60; x < x1 + 60; x += 21)
    for (let z = z0 - 60; z < z1 + 60; z += 21) {
      const [px, pz, half] = [x + random() * 7, z + random() * 7, 7.5 + random() * 3];
      let [gap, street, high] = [Infinity, 0, Infinity];
      roads.near(px, pz, 75, (g, y, air) => {
        // A leap passes over the roofs. Everything else needs its space.
        if (air) {
          if (g < half * 1.42 + 7) high = Math.min(high, y - 7);
        } else if (g < gap) [gap, street] = [g, y];
      });
      if (gap < half * 1.42 + PAVEMENT + DEEP * 0.62 || gap > 74) continue;
      const top = Math.min(high, street + (open(px, pz) ? -16 + random() ** 1.5 * 58 : 26 + random() ** 1.6 * 48), limit(px, pz, half * 1.42) - 4);
      const foot = bedrock(roads, px, pz, street);
      if (!(top > foot + 10)) continue;
      towers.push({ x: px, z: pz, half, foot, top, seed: Math.floor(random() * 1e6) });
    }
  return towers;
}
export const floorHeight = FLOOR;
