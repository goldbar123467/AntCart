import { edgeOf, entryOf, mouthOf, splitAt, type Split } from "./junction";

// IDs keep old inventory saves usable while the race uses compact GLB part indices.
export const items = [
  {
    id: "powerup-sugar-cube-boost",
    name: "Fuse No. 13",
    sfx: "turbo",
    color: "#ff942d",
    hint: "Break the limiter for 2.5 seconds.",
  },
  {
    id: "powerup-aphid-launcher",
    name: "Watchdog Volt",
    sfx: "arc",
    color: "#34eaff",
    hint: "Spin out the closest racer ahead.",
  },
  {
    id: "powerup-marble-drop",
    name: "Ink Blot",
    sfx: "spill",
    color: "#baff18",
    hint: "Leave a slick for the next racer behind.",
  },
  {
    id: "powerup-formic-acid-spray",
    name: "Bass Rupture",
    sfx: "pulse",
    color: "#ff387e",
    hint: "Repel rivals and break orbs within 18 m.",
  },
  {
    id: "powerup-leaf-shield",
    name: "Snap Aegis",
    sfx: "shell",
    color: "#4afafa",
    hint: "Absorb one hit or ram a rival.",
  },
  {
    id: "powerup-pheromone-magnet",
    name: "Flux Staple",
    sfx: "flux",
    color: "#bf91ff",
    hint: "Pull coins and boosts. Carry speed on shortcuts.",
  },
] as const;
export const respawnSeconds = 4;
/** Getting back up to speed after a hit, in m/s². Rivals used to do it at 40
 * and the player at 13.5, so the same hit cost the player far more road. */
export const recovery = 27;
export const shotSpeed = 59;
/** Nobody picks on the player for this long after GO. */
export const kindStart = 10;
/** And once the player was hit, nobody aims at them again for this long. */
export const mercy = 9;
/** A rival with a Volt in hand shows itself this long before firing. */
export const lockOn = 0.8;
/** A hop must be this high to clear a shot or a slick. It also needs some
 * rest since the last one, so that bouncing along is no defence. */
export const hopRest = 0.7;
export const hopClears = (mode: "road" | "water" | "air", lift: number) =>
  lift > (mode === "water" ? 0.7 : 0.34);
export type Location = { distance: number; lane: number; lift?: number; service: boolean };
export function fighter(mass: number) {
  return {
    mass,
    distance: 0,
    lane: 0,
    lift: 0,
    deck: 0,
    airborne: false,
    service: false,
    finished: false,
    /** At the top of a timed hop. Shots and slicks pass underneath. */
    hopping: false,
    shield: 0,
    nitro: 0,
    phase: 0,
    spin: 0,
    grace: 0,
    push: 0,
    held: -1,
    delay: 0,
    fired: 0,
    collected: 0,
  };
}
export type Fighter = ReturnType<typeof fighter>;
export type Missile = Location & {
  kind: 1 | 2 | 3;
  life: number;
  owner: number;
  target: number;
  /** One bit for every rider who already hopped over it. */
  cleared?: number;
  /** Where this shot was one step ago, for drawing between steps. */
  was?: { distance: number; lane: number; lift: number; service: boolean };
};
export type Event = {
  type: "fire" | "block" | "hit" | "break" | "rub" | "dodge";
  who: number;
  by: number;
  kind: number;
  at: Location;
};
export const spinAngle = (seconds: number) => (seconds > 0 ? (2 * Math.PI * seconds) / 0.86 : 0);

export class Battle {
  shots: Missile[] = [];
  riders: Fighter[];
  /** Seconds in which rivals keep what would hurt the player to themselves. */
  private calm = kindStart;
  private spared = 0;
  constructor(
    masses: number[],
    readonly length: number,
    readonly event: (e: Event) => void,
    readonly splits: readonly Split[] = [],
  ) {
    this.riders = masses.map(fighter);
  }
  reset() {
    this.shots.length = 0;
    this.calm = kindStart;
    this.spared = 0;
    for (const r of this.riders) Object.assign(r, fighter(r.mass));
  }
  /** The branch under a racer or a shot, and the lap metre it is at. */
  private on(p: Location) {
    const lap = Math.floor(p.distance / this.length) * this.length;
    return { lap, split: splitAt(this.splits, p.distance - lap) };
  }
  gap(a: Location, b: Location) {
    const d = a.distance - b.distance;
    const split = a.service ? this.on(a).split : undefined;
    return (d - Math.round(d / this.length) * this.length) * (split ? split.length / (split.end - split.start) : 1);
  }
  /** The first and last metres of an alley run beside its street. There the two
   * are one place, and this is where on the street somebody in it is. */
  private beside(p: Location): Location | undefined {
    const { lap, split } = this.on(p);
    if (!split?.run) return undefined;
    const { start, end, length, run } = split,
      along = ((p.distance - lap - start) * length) / (end - start);
    if (along > run && along < length - run) return undefined;
    const distance = lap + (along <= run ? start + along : end - (length - along));
    return { distance, lane: p.lane + mouthOf(split), lift: p.lift, service: false };
  }
  near(a: Location, b: Location, r: number): boolean {
    if (a.service !== b.service) {
      const p = this.beside(a.service ? a : b);
      return !!p && this.near(p, a.service ? b : a, r);
    }
    return (
      ((a.lift ?? 0) - (b.lift ?? 0)) ** 2 + (a.lane - b.lane) ** 2 + this.gap(a, b) ** 2 <= r * r
    );
  }
  // A target that just entered the other lane is reachable only through
  // the upcoming junction. Never steer across empty space between decks.
  private pursuit(target: Location, from: Location): number {
    if (target.service === from.service) return this.gap(target, from);
    const { lap, split } = target.service ? this.on(target) : this.on(from);
    if (!split) return Infinity;
    const { start, end, length } = split;
    const scale = length / (end - start);
    if (
      target.service &&
      from.distance < lap + start &&
      target.distance >= lap + start &&
      target.distance <= lap + end
    ) {
      return lap + start - from.distance + (target.distance - lap - start) * scale;
    }
    if (from.service && target.distance >= lap + end) {
      return (lap + end - from.distance) * scale + target.distance - lap - end;
    }
    return Infinity;
  }

  // Distance in the standings is main-road equivalent. Movement and weapon
  // offsets are in metres. Split a crossing step at the exact joint.
  private moveShot(shot: Missile, metres: number, takeCut: boolean) {
    const { lap: base, split } = this.on(shot);
    if (!split) {
      shot.distance += metres;
      return;
    }
    const { start, end, length, side } = split,
      mouth = mouthOf(split);
    const toStart = base + start - shot.distance;
    if (
      !shot.service &&
      takeCut &&
      toStart >= 0 &&
      metres >= toStart &&
      Math.abs(shot.lane - mouth) <= edgeOf(split) &&
      shot.lane * side > entryOf(split)
    ) {
      shot.distance = base + start;
      shot.lane -= mouth;
      shot.service = true;
      metres -= toStart;
    }
    if (!shot.service) {
      shot.distance += metres;
      return;
    }
    const ratio = (end - start) / length;
    const boundary = base + (metres < 0 ? start : end);
    const remaining = (boundary - shot.distance) / ratio;
    if (metres < 0 ? metres < remaining : metres >= remaining) {
      shot.distance = boundary + (metres - remaining);
      shot.lane += mouth;
      shot.service = false;
    } else shot.distance += metres * ratio;
  }
  hit(i: number, by: number, kind: number, sign = 1) {
    const r = this.riders[i];
    if (r.finished || r.grace > 0) return false;
    if (r.shield > 0) {
      r.shield = 0;
      r.grace = 0.85;
      this.event({ type: "block", who: i, by, kind, at: r });
      return false;
    }
    r.spin = 0.86;
    r.grace = 2.2;
    r.nitro = 0;
    r.push = (sign * (kind === 3 || kind === 4 || kind === 6 ? 15 : 5) * 100) / r.mass;
    if (i === 0) this.spared = mercy;
    this.event({ type: "hit", who: i, by, kind, at: r });
    return true;
  }
  /** The closest racer ahead that a shot from here can reach. */
  private aim(from: Fighter) {
    let target = -1,
      closest = Infinity;
    this.riders.forEach((b, i) => {
      const d = this.pursuit(b, from);
      if (!b.finished && b.distance > from.distance && d > 0 && d < closest) {
        target = i;
        closest = d;
      }
    });
    return target;
  }
  /** Seconds until a Volt reaches this rider, or infinity. It counts one that
   * a rival is about to fire, because a shot from ten metres back lands in a
   * third of a second and nobody can react to that. */
  threat(i: number, speed: number) {
    const me = this.riders[i];
    let soonest = Infinity;
    if (me.finished || me.shield > 0) return soonest;
    const closing = Math.max(12, shotSpeed - speed);
    // Whatever lands while the last hit still protects them does nothing.
    const expect = (eta: number) => {
      if (eta > me.grace) soonest = Math.min(soonest, eta);
    };
    for (const s of this.shots) {
      if (s.kind !== 1 || s.target !== i || s.life <= 0) continue;
      const gap = this.pursuit(me, s);
      if (gap >= 0 && gap < 110) expect(gap / closing);
    }
    this.riders.forEach((r, j) => {
      if (j === 0 || j === i || r.held !== 1 || r.delay > lockOn || r.spin > 0 || r.finished) return;
      if (this.aim(r) !== i) return;
      const gap = this.pursuit(me, r) - 1;
      if (gap < 110) expect(Math.max(0, r.delay) + Math.max(0, gap) / closing);
    });
    return soonest;
  }
  fire(who: number, kind: number) {
    const r = this.riders[who];
    if (r.spin > 0 || r.finished || (kind === 2 && r.airborne) || !items[kind]) return false;
    r.fired++;
    this.event({ type: "fire", who, by: who, kind, at: r });
    if (kind === 0) r.nitro = 2.5;
    if (kind === 4) r.shield = 9;
    if (kind === 5) r.phase = 8;
    if (kind === 1 || kind === 2 || kind === 3) {
      let target = -1;
      if (kind === 1) target = this.aim(r);
      const offset = kind === 2 ? -2 : kind === 1 ? 1 : 0;
      const shot: Missile = {
        kind,
        owner: who,
        target,
        life: kind === 2 ? 16 : kind === 3 ? 0.48 : 6,
        distance: r.distance,
        lane: r.lane,
        lift: kind === 2 ? r.deck : r.lift,
        service: r.service,
      };
      if (offset !== 0) this.moveShot(shot, offset, kind === 1 && !!this.riders[target]?.service);
      this.shots.push(shot);
    }
    return true;
  }
  /** Would using what this rival holds trouble the player right now? */
  private unkind(r: Fighter) {
    const player = this.riders[0];
    const gap = this.gap(player, r);
    if (r.held === 1) return this.aim(r) === 0;
    // An ink blot waits on the road for whoever follows, an aegis rams.
    if (r.held === 2) return gap < 0 && gap > -90;
    if (r.held === 3) return Math.abs(gap) < 30;
    return r.held === 4;
  }
  tick(dt: number) {
    this.calm = Math.max(0, this.calm - dt);
    this.spared = Math.max(0, this.spared - dt);
    this.riders.forEach((r, i) => {
      for (const k of ["spin", "nitro", "grace", "shield", "phase"] as const) r[k] = Math.max(0, r[k] - dt);
      r.push *= Math.exp(-4 * dt);
      if (r.finished) return;
      if (i > 0 && r.held >= 0) {
        const rude = this.calm > 0 ? this.unkind(r) : this.spared > 0 && (r.held === 1 || r.held === 3) && this.unkind(r);
        if (rude) r.delay = Math.max(r.delay, lockOn + 0.1);
        if ((r.delay -= dt) <= 0 && this.fire(i, r.held)) r.held = -1;
      }
      for (let j = 0; j < i; j++) {
        const b = this.riders[j];
        if (
          b.finished ||
          !this.near(r, b, 2.32) ||
          Math.abs(r.lane - b.lane) > 1.92 ||
          b.grace > 0 ||
          r.grace > 0
        )
          continue;
        const sign = r.lane >= b.lane ? 1 : -1;
        if (r.shield || b.shield) {
          const owner = r.shield ? i : j,
            other = owner === i ? j : i;
          this.riders[owner].shield = 0;
          this.riders[owner].grace = 0.65;
          this.hit(other, owner, 4, owner === i ? -sign : sign);
        } else if (Math.abs(r.push) + Math.abs(b.push) < 2) {
          r.push = (sign * 4 * b.mass) / r.mass;
          b.push = (-sign * 4 * r.mass) / b.mass;
          this.event({ type: "rub", who: i, by: j, kind: -1, at: r });
        }
      }
    });
    for (const s of this.shots) {
      const was = (s.was ??= { distance: 0, lane: 0, lift: 0, service: false });
      was.distance = s.distance;
      was.lane = s.lane;
      was.lift = s.lift ?? 0;
      was.service = s.service;
      s.life -= dt;
      if (s.kind !== 3) continue;
      const radius = Math.min(18, 48 * (0.48 - s.life));
      for (const p of this.shots) {
        if (p.kind === 1 && p.owner !== s.owner && p.life > 0 && this.near(s, p, radius)) {
          p.life = 0;
          this.event({ type: "break", who: p.owner, by: s.owner, kind: 3, at: p });
        }
      }
      this.riders.forEach((r, i) => {
        if (i !== s.owner && this.near(s, r, radius)) this.hit(i, s.owner, 3, r.lane < s.lane ? -1 : 1);
      });
    }
    for (let j = this.shots.length - 1; j >= 0; j--) {
      const s = this.shots[j];
      if (s.life <= 0) {
        this.shots.splice(j, 1);
        continue;
      }
      if (s.kind === 3) continue;
      if (s.kind === 1) {
        const target = this.riders[s.target];
        let travel = shotSpeed * dt;
        if (target && !target.finished) {
          const gap = this.pursuit(target, s);
          if (gap >= 0 && gap < 110) {
            const same = target.service === s.service;
            const { split } = this.on(target);
            const aim = same ? target.lane : s.service || !split ? 0 : mouthOf(split);
            const lift = same ? target.lift : 0;
            s.lift = (s.lift ?? 0) + (lift - (s.lift ?? 0)) * Math.min(1, dt * 10);
            s.lane += (aim - s.lane) * Math.min(1, dt * (gap < 10 ? 17 : 6));
            travel = Math.min(travel, gap + 0.18);
          }
        }
        this.moveShot(s, travel, !!target?.service && !target.finished && this.pursuit(target, s) < 110);
      }
      const victim = this.riders.findIndex(
        (r, i) =>
          i !== s.owner &&
          !r.finished &&
          !((s.cleared ?? 0) & (1 << i)) &&
          this.near(s, r, s.kind === 1 ? 1.65 : 2.15),
      );
      if (victim >= 0 && this.riders[victim].hopping) {
        // It flies on without a target and may still find somebody ahead.
        s.cleared = (s.cleared ?? 0) | (1 << victim);
        if (s.target === victim) s.target = -1;
        this.event({ type: "dodge", who: victim, by: s.owner, kind: s.kind, at: this.riders[victim] });
      } else if (victim >= 0) {
        this.hit(victim, s.owner, s.kind, s.lane > this.riders[victim].lane ? -1 : 1);
        this.shots.splice(j, 1);
      }
    }
  }
}
