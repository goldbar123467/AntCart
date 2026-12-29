import { Express, branchState } from "./express";
import type { Split } from "./junction";
import type { Fighter } from "./battle";
import { gridLane } from "./grandPrix";
import { raceLine } from "./raceLine";
import { tune, type Build } from "./roster";

type Point = { x: number; z: number };
type Hazard = { distance: number; lane: number; laps?: readonly number[] };
type Opponent = {
  /** Share of its usual pace a rival uses, to stay with the pack. */
  pull?: number;
  speed: number;
  baseSpeed: number;
  surface: { mode: string; boost: number };
};

/** What the road allows at a lap metre. Laps count from 0. */
export interface Terrain {
  /** Paved lanes a kart can hold, already clear of rails. */
  paved(distance: number, lap: number, bound?: boolean): { min: number; max: number };
  islands: readonly { start: number; end: number; lane: number; half: number; laps?: readonly number[] }[];
  forks: readonly Split[];
  /** Lane a mover will be in when a kart gets to it, for those close ahead. */
  trouble?(distance: number, speed: number, lap: number): readonly { lane: number; room: number }[];
}
export function plainRoad(width: number, forks: readonly Split[] = []): Terrain {
  const limits = { min: 1.45 - width * 0.5, max: width * 0.5 - 1.45 };
  return { paved: () => limits, islands: [], forks };
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const positive = (v: number, n: number) => v - n * Math.floor(v / n);
const gap = (v: number, length: number) => v - length * Math.round(v / length);

// A wake belongs to one moving target. Charging on one kart and swerving
// away from another, tapping a bumper, or being shoved cannot earn a boost.
export class Wake {
  charge = 0;
  target = -1;
  cooldown = 0;
  private line = 0;
  private escape = 0;

  reset() {
    this.charge = this.cooldown = this.line = this.escape = 0;
    this.target = -1;
  }

  tick(
    dt: number, who: number, pack: readonly Fighter[], speeds: ArrayLike<number>,
    steer: number, blocked: boolean,
  ): number {
    this.cooldown = Math.max(0, this.cooldown - dt);
    const r = pack[who];
    if (this.cooldown || blocked || r.spin || r.finished || r.service || r.airborne ||
        r.nitro || Math.abs(r.push) > 0.55 || speeds[who] < 14) {
      this.target = -1;
      this.charge = 0;
      return 0;
    }
    let best = -1, distance = 14;
    for (let i = 0; i < pack.length; i++) {
      const leader = pack[i];
      if (i === who || leader.spin || leader.finished || leader.airborne || leader.service ||
          Math.abs(leader.lift - r.lift) > 0.9 || speeds[i] < 12) continue;
      // Unwrapped progress excludes a rival on a different lap.
      const ahead = leader.distance - r.distance;
      if (ahead < 3.6 || ahead > distance) continue;
      const lateral = Math.abs(leader.lane - r.lane);
      if (i === this.target && this.charge === 1) {
        best = i;
        break;
      }
      if (lateral <= 1.32) {
        best = i;
        distance = ahead;
      }
    }
    if (best !== this.target || best === -1) {
      this.target = best;
      this.charge = this.escape = 0;
      if (best === -1) return 0;
    }
    if (this.charge < 1) {
      this.charge = Math.min(1, this.charge + dt / 0.64);
      this.line = r.lane;
      return 0;
    }
    const side = r.lane - pack[best].lane;
    if (Math.abs(side) < 1.32) {
      this.escape = 0;
      return 0;
    }
    this.escape += dt;
    if (this.escape > 0.72) {
      this.target = -1;
      this.charge = 0;
      return 0;
    }
    // Positive steering is left. The route's positive normal points right.
    const sign = Math.sign(side);
    if (Math.abs(side) < 1.85 || (r.lane - this.line) * sign < 1 || steer * sign > -0.17) return 0;
    this.reset();
    this.cooldown = 4.2;
    return 0.54;
  }
}

// Track-space steering presets, not speed modifiers. "Home" resists abandoning
// the starting side. "Entry" controls how early to set up on the outside.
const styles = [
  { name: "Vex", home: 0.42, apex: 2.5, entry: 0.6, agility: 5.1, reach: 7, tow: 1 },
  { name: "Bruiser", home: 0.73, apex: 1.6, entry: 0.2, agility: 4.2, reach: 8, tow: 0.35 },
  { name: "Phantom", home: 0.35, apex: 3.8, entry: 0.3, agility: 6.1, reach: 13, tow: 0.18 },
  { name: "Rebel", home: 0.44, apex: 5.6, entry: 3.8, agility: 5.6, reach: 9, tow: 0.52 },
] as const;

function command(i: number) {
  return {
    ...branchState(), lane: gridLane(i), steer: 0, cruise: 0, limit: Infinity, sling: 0,
    tactic: "grid", target: gridLane(i), lateralSpeed: 0, decision: 0,
    /** What the bend allows, even with a boost. Only streets set it. */
    corner: Infinity,
    /** What the karts in front allow, even with a boost. Only streets set it. */
    hold: Infinity,
    /** On the way out of a bend, where a slide pays its boost. */
    exit: false,
  };
}

/** Two karts side by side, middle to middle, and what they can live with. */
const abreast = 2.75;

export class Racecraft {
  readonly commands;
  passes = 0;
  private elapsed = 0;
  private readonly turns: Float32Array;
  private readonly corners: Float32Array;
  private readonly speeds: Float32Array;
  private readonly wakes: Wake[];
  private readonly profiles;
  private readonly express?: Express;
  /** 1 in a street, 0 on a wide road, and the way a tidy driver takes there. */
  private readonly street: Float32Array;
  private readonly line?: Float32Array;

  constructor(
    entries: readonly Build[], private readonly length: number, private readonly road: Terrain,
    line: readonly Point[], private readonly hazards: readonly Hazard[],
  ) {
    if (road.forks.length) {
      this.express = new Express(road.forks, length);
      this.express.dreamers = entries.flatMap((e, i) => (styles[e.driver].name === "Bruiser" ? [i + 1] : []));
    }
    this.commands = entries.map((_, i) => command(i));
    this.profiles = entries.map(e => ({ ...styles[e.driver], top: tune(e).maxSpeed }));
    this.speeds = new Float32Array(entries.length + 1);
    this.wakes = Array.from({ length: entries.length + 1 }, () => new Wake());
    // Signed heading change over a fixed distance. Use actual course geometry
    // so unbanked turns and sections with decorative banking work correctly.
    const n = line.length;
    this.turns = new Float32Array(n);
    const span = Math.max(1, Math.round(12 * n / length));
    for (let i = 0; i < n; i++) {
      const a = line[positive(i - span, n)], b = line[i], c = line[(i + span) % n];
      const ax = b.x - a.x, az = b.z - a.z, bx = c.x - b.x, bz = c.z - b.z;
      this.turns[i] = clamp(Math.atan2(ax * bz - az * bx, ax * bx + az * bz) * 3.4, -1, 1);
    }
    // Rivals ride on rails and could take a hairpin flat out. Hold them to
    // what a tidy human line would carry, looking a little way ahead.
    this.corners = new Float32Array(n).fill(Infinity);
    const reach = Math.max(1, Math.round(6 * n / length));
    const pace = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = line[positive(i - reach, n)], b = line[i], c = line[(i + reach) % n];
      const ax = b.x - a.x, az = b.z - a.z, bx = c.x - b.x, bz = c.z - b.z;
      const angle = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz));
      const radius = (Math.hypot(ax, az) + Math.hypot(bx, bz)) / 2 / Math.max(angle, 1e-4);
      pace[i] = 1.35 * (radius + 3);
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k <= reach; k++) this.corners[i] = Math.min(this.corners[i], pace[(i + k) % n]);
    // Between houses there is one good way round, and it uses all of the street.
    this.street = new Float32Array(n);
    const room = (i: number) => this.road.paved((i * length) / n, 0);
    for (let i = 0; i < n; i++) {
      const { min, max } = room(i),
        u = clamp((18 - (max - min + 2.9)) / 4, 0, 1);
      this.street[i] = u * u * (3 - 2 * u);
    }
    if (this.street.some(u => u > 0)) {
      const best = raceLine(line, i => {
        const { min, max } = room(i);
        return { min: min + 0.3, max: max - 0.3 };
      });
      this.line = best.lane;
      for (let i = 0; i < n; i++)
        this.corners[i] += ((this.street[i] > 0 ? best.pace[i] * 0.95 : 0) - this.corners[i]) * this.street[i];
    }
  }

  /** The best way round and what it allows, where the road is a street. For
   * scripted drivers. Nothing in the race shows it to the player. */
  guide(distance: number) {
    if (!this.line || this.read(this.street, distance) < 0.5) return undefined;
    return { lane: this.read(this.line, distance), pace: this.read(this.corners, distance) / 0.95 };
  }

  /** Reads one of the tables above at a lap metre, between its samples. */
  private read(table: Float32Array, distance: number) {
    const t = positive(distance, this.length) * table.length / this.length;
    const i = Math.floor(t) % table.length;
    return table[i] + (table[(i + 1) % table.length] - table[i]) * (t - Math.floor(t));
  }

  advance(i: number, distance: number, travel: number, offset = 0) {
    return this.express?.advance(this.commands[i], distance, travel, offset) ?? distance + travel;
  }

  /** What the rivals need to know about gates: the race second, how often one of
   * them misjudges it, and the seed of this race. */
  set gates(g: { clock: number; blunder: number; seed: number; lead?: { start: number; distance: number } | null }) {
    if (this.express) Object.assign(this.express, g);
  }

  get wake() { return this.wakes[0].charge; }

  reset() {
    this.passes = this.elapsed = 0;
    this.speeds.fill(0);
    this.express?.reset();
    this.wakes.forEach(w => w.reset());
    this.commands.forEach((c, i) => Object.assign(c, command(i)));
  }

  private bend(distance: number) {
    const t = positive(distance, this.length) * this.turns.length / this.length;
    const i = Math.floor(t);
    return this.turns[i] + (this.turns[(i + 1) % this.turns.length] - this.turns[i]) * (t - i);
  }

  tick(
    dt: number, pack: readonly Fighter[], rivals: readonly Opponent[],
    playerSpeed: number, playerSteer: number, blocked: boolean,
  ) {
    this.elapsed += dt;
    this.speeds[0] = playerSpeed;
    for (let i = 0; i < rivals.length; i++) this.speeds[i + 1] = rivals[i].speed;
    const bonus = this.wakes[0].tick(dt, 0, pack, this.speeds, playerSteer, blocked);
    if (bonus) this.passes++;
    for (let i = 0; i < rivals.length; i++) {
      const r = rivals[i], me = pack[i + 1], c = this.commands[i], p = this.profiles[i];
      if (me.finished) continue;
      c.lane += c.compensation;
      c.compensation = 0;
      c.hold = Infinity;
      const lap = clamp(Math.floor(me.distance / this.length), 0, 2);
      const d = positive(me.distance, this.length);
      const corner = this.corners[Math.floor(d * this.corners.length / this.length)];
      const street = this.read(this.street, d);
      // Hurrying ends at what the kart can do. Waiting works in bends as well.
      const pull = r.pull ?? 1, base = r.baseSpeed * (1 + lap * 0.035);
      c.cruise = Math.min(p.top, base * pull, corner * Math.min(1, pull));
      const later = this.corners[Math.floor(positive(d + 11, this.length) * this.corners.length / this.length)];
      // On a wide road a bend slows nobody down, and still ends somewhere.
      const bending = Math.abs(this.bend(me.distance));
      c.exit = (corner < 27.5 && later > corner + 2.5) || (bending > 0.22 && Math.abs(this.bend(me.distance + 14)) < bending * 0.6);
      c.corner = street > 0.5 ? corner * 1.1 : Infinity;
      const wake = this.wakes[i + 1];
      const launch = wake.tick(dt, i + 1, pack, this.speeds, c.steer,
        r.surface.mode !== "road" || r.surface.boost > 0 || c.sling > 0);
      c.sling = me.spin ? 0 : Math.max(launch, c.sling - dt);
      if (c.service && this.express) {
        this.express.drive(c, pack, this.speeds, i + 1, dt);
        continue;
      }
      const turn = this.bend(me.distance + 7);
      c.decision -= dt;
      if (c.decision <= 0) {
        this.choose(i, pack, turn, lap);
        c.decision += 0.1;
      }
      if (c.garden) {
        // Back through the grass, to the nearest edge of the road.
        const { min, max } = this.road.paved(me.distance + 3, lap);
        const edge = clamp(c.lane, min, max);
        const way = Math.sign(edge - c.lane);
        // Somebody comes past on the road. Wait at its edge.
        const busy = pack.some((o, j) => j !== i + 1 && !o.finished && !o.service && Math.abs(gap(o.distance - me.distance, this.length)) < 4.5 &&
          (o.lane - me.lane) * way > 0 && Math.abs(o.lane - me.lane) < 2.7);
        if (!busy) c.lane += clamp(edge - c.lane, -4.6 * dt, 4.6 * dt);
        c.target = edge;
        c.lateralSpeed = Math.sign(edge - c.lane) * 4.6;
        c.steer = clamp(-c.lateralSpeed / 7.5, -1, 1);
        c.limit = 12;
        c.garden = Math.abs(edge - c.lane) > 0.05;
        if (!c.garden) c.lateralSpeed = 0;
        continue;
      }
      const rate = me.airborne ? 3.2 : p.agility;
      // Reserve lateral clearance while running side by side. Unlike a line
      // choice (10 Hz), separation must respond on the very next physics tick.
      // Where the road narrows ahead, be inside it before the rail arrives.
      const here = this.road.paved(me.distance, lap, c.approach), soon = this.road.paved(me.distance + 11, lap, c.approach);
      const min = Math.max(here.min, soon.min), max = Math.min(here.max, soon.max);
      let left = min, right = max, blocker = Infinity;
      for (const island of this.road.islands) {
        if (island.laps && !island.laps.includes(lap + 1)) continue;
        const past = gap(d - island.start, this.length);
        if (past < -9 || past > island.end - island.start) continue;
        if (c.lane < island.lane) right = Math.min(right, island.lane - island.half - 1.4);
        else left = Math.max(left, island.lane + island.half + 1.4);
      }
      for (let j = 0; j < pack.length; j++) {
        const other = pack[j];
        if (j === i + 1 || other.finished || other.service || Math.abs(other.lift - me.lift) > 1.3) continue;
        const distance = gap(other.distance - me.distance, this.length);
        if (Math.abs(distance) > 5.1) continue;
        const side = me.lane - other.lane;
        const room = 2.75 - 0.32 * Math.max(0, Math.abs(distance) - 3);
        // Between a kart and the wall it leans on there is no way through.
        // Two who are side by side already keep their sides.
        const open = street > 0 && Math.abs(side) < 0.6;
        const inside = open && other.lane + room > max + 0.4, outside = open && other.lane - room < min - 0.4;
        if (inside !== outside ? outside : side > 0 || (side === 0 && i + 1 > j)) left = Math.max(left, other.lane + room);
        else right = Math.min(right, other.lane - room);
        if (this.speeds[j] >= 6 && (distance > 0.2 || (distance > -0.2 && j < i + 1))) blocker = Math.min(blocker, this.speeds[j]);
      }
      // Squeezed from both sides, by karts or by walls: whoever is behind lifts.
      if (street > 0 && left > right + 0.1) c.hold = Math.min(c.hold, Math.max(7, blocker - 4));
      // On a course with streets the field has to sort itself out before them.
      if (this.line && !me.airborne) this.queue(i, pack, max - min);
      const goal = this.express?.approach(c, pack, i + 1, lap, r.speed, rate, this.commands) ?? c.target;
      let target = left <= right ? clamp(goal, left, right) : (left + right) * 0.5;
      // A kinematic bot can push a parked player down the track indefinitely.
      // Reserve a shoulder while lapping, even if the opposite flank is busy.
      const parked = pack[0];
      if (this.elapsed > 2 && Math.abs(playerSpeed) < 6 && !parked.service && !parked.finished) {
        const d = gap(parked.distance - me.distance, this.length);
        if (d >= -9 && d <= 40) {
          // In a street a kart squeezes past on the side with more room.
          const shoulder = 3.55 - 1.2 * street;
          const middle = parked.lane * 2 > min + max;
          const side = parked.lane + shoulder > max || street > 0.5 && middle ? -1 : parked.lane - shoulder < min || street > 0.5 ? 1
            : Math.sign(c.lane - parked.lane) || Math.sign(gridLane(i)) || 1;
          target = parked.lane + side * Math.max(shoulder, (target - parked.lane) * side);
        }
      }
      const velocity = me.spin ? 0 : clamp((target - c.lane) * 3.1, -rate, rate);
      c.lateralSpeed += (velocity - c.lateralSpeed) * (1 - Math.exp(-11 * dt));
      const lane = clamp(c.lane + c.lateralSpeed * dt, here.min, here.max);
      // Whoever just missed an alley slides off its ramp, and is not moved.
      c.lane = street > 0 ? c.lane + clamp(lane - c.lane, -9 * dt, 9 * dt) : lane;
      c.steer = clamp(-turn * 0.6 - c.lateralSpeed / 7.5, -1, 1);
    }
    return bonus;
  }

  /** Where a street has no room for one more, whoever is behind waits, as at a
   * zip. Without this a field of eight ends up on one patch of road. */
  private queue(i: number, pack: readonly Fighter[], room: number) {
    const id = i + 1, me = pack[id], c = this.commands[i];
    const places = 1 + Math.floor(Math.max(0, room) / abreast);
    let taken = 0, slowest = Infinity;
    for (let j = 0; j < pack.length; j++) {
      const other = pack[j];
      if (j === id || other.finished || other.service || Math.abs(other.lift - me.lift) > 1.3) continue;
      const d = gap(other.distance - me.distance, this.length);
      if (other.spin || this.speeds[j] < 6) {
        // Somebody spins across the way. Lift until there is a gap to go for.
        if (d > 0 && d < 8 && Math.abs(other.lane - me.lane) < 1.9) c.hold = Math.min(c.hold, 9);
        continue;
      }
      if (d < -0.4 || d > 5 || (Math.abs(d) <= 0.4 && j > id)) continue;
      taken++;
      slowest = Math.min(slowest, this.speeds[j]);
      // Right in front of the nose. Fall back to a kart's length.
      if (d < 4.2 && Math.abs(other.lane - me.lane) < 2)
        c.hold = Math.min(c.hold, Math.max(6, this.speeds[j] - (4.2 - d) * 2.2));
    }
    if (taken >= places) c.hold = Math.min(c.hold, Math.max(7, slowest - 3.5));
  }

  private choose(i: number, pack: readonly Fighter[], turn: number, lap: number) {
    const id = i + 1, me = pack[id], p = this.profiles[i], c = this.commands[i];
    const here = me.distance, lane = me.lane, wake = this.wakes[id];
    const { min, max } = this.road.paved(here + 14, lap);
    const islands = this.road.islands.filter(o => (!o.laps || o.laps.includes(lap + 1)) &&
      gap(o.start - here, this.length) < 58 && gap(o.end - here, this.length) > 0);
    const setup = this.bend(here + 31);
    const spread = clamp((here - 8) / 42, 0, 1);
    const line = gridLane(i) * p.home + p.apex * turn - p.entry * setup;
    let goal = gridLane(i) + (line - gridLane(i)) * spread;
    if (this.line) {
      // Everybody has the same best way. A little of their own keeps them apart.
      const street = this.read(this.street, here + 12) * spread;
      goal += (this.read(this.line, here + 9) + gridLane(i) * 0.12 - goal) * street;
    }
    let leader = -1, ahead = 36;
    c.limit = Infinity;
    c.tactic = Math.abs(turn) > 0.3 ? "apex" : "line";
    for (let j = 0; j < pack.length; j++) {
      const other = pack[j];
      if (j === id || other.finished || other.service || Math.abs(other.lift - me.lift) > 1.3) continue;
      const d = gap(other.distance - here, this.length);
      if (d <= 0 || d > ahead || Math.abs(other.lane - lane) > 3.45) continue;
      leader = j;
      ahead = d;
    }
    if (leader >= 0) {
      const other = pack[leader], speed = this.speeds[leader];
      const closing = Math.max(0, this.speeds[id] - speed);
      const room = ahead - closing * 0.85;
      const forming = here < 8 && speed > 0;
      if (!forming && room > 4.8 && ahead < 14 && speed > 12 && !wake.cooldown && wake.charge < 1 &&
          p.tow > 0.25 && !me.airborne && p.reach < ahead + 3) {
        goal += (other.lane - goal) * p.tow;
        c.tactic = "draft";
      } else if (!forming && (room < p.reach || wake.charge === 1)) {
        c.tactic = "pass";
      }
      if (Math.abs(other.lane - lane) < 2.15 && ahead < 5.1 && !forming && speed >= 6) {
        c.limit = speed + Math.max(0, ahead - 3.5) * 1.7;
      }
    }

    const trouble = me.airborne ? [] : this.road.trouble?.(here, this.speeds[id], lap) ?? [];
    // Score both flanks of the kart ahead as well as the normal line. A cost
    // for changing targets avoids swapping pass sides at every decision.
    const rivalLane = leader >= 0 ? pack[leader].lane : lane;
    let best = Infinity, choice = c.target;
    for (let k = 0; k < 8 + 2 * islands.length; k++) {
      const median = k < 8 ? undefined : islands[(k - 8) >> 1];
      const candidate = median ? median.lane + (k % 2 ? -1 : 1) * (median.half + 2.4)
        : k === 0 ? goal : k === 1 ? c.target
        : (k < 4 ? rivalLane : lane) + (k % 2 ? -1 : 1) * (k < 6 ? 3.18 : 5.9);
      const x = clamp(candidate, min, max);
      let cost = Math.abs(x - goal) * 0.65 + Math.abs(x - c.target) * 0.23 + Math.abs(x - lane) * 0.17;
      if (c.tactic === "pass") {
        cost += Math.max(0, 2.95 - Math.abs(x - rivalLane)) * 10;
        if ((lane - rivalLane) * (x - rivalLane) < -1.2) cost += 5;
      }
      for (let j = 0; j < pack.length; j++) {
        const other = pack[j];
        if (j === id || other.finished || other.service || Math.abs(other.lift - me.lift) > 1.3) continue;
        const d = gap(other.distance - here, this.length);
        const closing = this.speeds[id] - this.speeds[j];
        if (d < -7 || d > 36 || Math.abs(d - closing * 0.6) > 5 && Math.abs(d) > 4.5) continue;
        const separation = Math.abs(x - other.lane);
        cost += Math.max(0, 2.68 - separation) * 9;
        if (Math.abs(d) < 4.8 && (lane - other.lane) * (x - other.lane) < 0) cost += 19;
      }
      // Pick a side of a median early and stay on it.
      for (const o of islands) {
        cost += Math.max(0, o.half + 2.1 - Math.abs(x - o.lane)) * 14;
        if ((lane - o.lane) * (x - o.lane) < 0) cost += gap(o.start - here, this.length) < 16 ? 40 : 1.5;
      }
      for (const t of trouble) cost += Math.max(0, t.room - Math.abs(x - t.lane)) * 9;
      if (!me.airborne) for (const h of this.hazards) {
        if (h.laps && !h.laps.includes(lap + 1)) continue;
        const d = gap(h.distance - here, this.length);
        if (d > -2.4 && d < 22) cost += Math.max(0, 2.1 - Math.abs(h.lane - x)) * 5;
      }
      if (cost < best) {
        best = cost;
        choice = x;
      }
    }
    c.target = choice;
  }
}
