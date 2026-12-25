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
export type Missile = Location & { kind: 1 | 2 | 3; life: number; owner: number; target: number };
export type Event = {
  type: "fire" | "block" | "hit" | "break";
  who: number;
  by: number;
  kind: number;
  at: Location;
};
export const spinAngle = (seconds: number) => (seconds > 0 ? (2 * Math.PI * seconds) / 0.86 : 0);

export class Battle {
  shots: Missile[] = [];
  riders: Fighter[];
  constructor(
    masses: number[],
    readonly length: number,
    readonly event: (e: Event) => void,
    readonly split: { start: number; end: number; length: number } = { start: 0, end: 0, length: 1 },
  ) {
    this.riders = masses.map(fighter);
  }
  reset() {
    this.shots.length = 0;
    for (const r of this.riders) Object.assign(r, fighter(r.mass));
  }
  gap(a: Location, b: Location) {
    const d = a.distance - b.distance;
    return (
      (d - Math.round(d / this.length) * this.length) *
      (a.service ? this.split.length / (this.split.end - this.split.start) : 1)
    );
  }
  near(a: Location, b: Location, r: number) {
    return (
      a.service === b.service &&
      ((a.lift ?? 0) - (b.lift ?? 0)) ** 2 + (a.lane - b.lane) ** 2 + this.gap(a, b) ** 2 <= r * r
    );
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
    this.event({ type: "hit", who: i, by, kind, at: r });
    return true;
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
      let target = -1,
        closest = Infinity;
      this.riders.forEach((b, i) => {
        const d = b.distance - r.distance;
        if (!b.finished && r.service === b.service && d > 0 && d < closest) {
          target = i;
          closest = d;
        }
      });
      const offset = kind === 2 ? -2 : kind === 1 ? 1 : 0;
      this.shots.push({
        kind,
        owner: who,
        target,
        life: kind === 2 ? 16 : kind === 3 ? 0.48 : 6,
        distance: r.distance + offset,
        lane: r.lane,
        lift: kind === 2 ? r.deck : r.lift,
        service: r.service,
      });
    }
    return true;
  }
  tick(dt: number) {
    this.riders.forEach((r, i) => {
      for (const k of ["spin", "nitro", "grace", "shield", "phase"] as const) r[k] = Math.max(0, r[k] - dt);
      r.push *= Math.exp(-4 * dt);
      if (r.finished) return;
      if (i > 0 && r.held >= 0 && (r.delay -= dt) <= 0 && this.fire(i, r.held)) r.held = -1;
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
        }
      }
    });
    for (const s of this.shots) {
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
        let travel = 59 * dt;
        if (target && !target.finished && target.service === s.service) {
          const gap = this.gap(target, s);
          if (gap >= 0 && gap < 110) {
            s.lift = (s.lift ?? 0) + (target.lift - (s.lift ?? 0)) * Math.min(1, dt * 10);
            s.lane += (target.lane - s.lane) * Math.min(1, dt * (gap < 10 ? 17 : 6));
            travel = Math.min(travel, gap + 0.18);
          }
        }
        if (s.service) {
          s.distance += (travel * (this.split.end - this.split.start)) / this.split.length;
          if (s.distance % this.length >= this.split.end) {
            s.service = false;
            s.lane -= 7.6;
          }
        } else s.distance += travel;
      }
      const victim = this.riders.findIndex(
        (r, i) => i !== s.owner && !r.finished && this.near(s, r, s.kind === 1 ? 1.65 : 2.15),
      );
      if (victim >= 0) {
        this.hit(victim, s.owner, s.kind, s.lane > this.riders[victim].lane ? -1 : 1);
        this.shots.splice(j, 1);
      }
    }
  }
}
