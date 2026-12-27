export const laps = 3;
export const raceLimit = 215;
export const courses = [
  { id: "rookie", name: "Rookie", track: "tokyo", seed: 1, pace: 0, ease: 0.15, chase: 32, spread: 24 },
  { id: "pro", name: "Pro", track: "tokyo", seed: 1, pace: 1.5, ease: 0.09, chase: 16, spread: 18 },
  { id: "elite", name: "Elite", track: "tokyo", seed: 1, pace: 3.2, ease: 0.04, chase: 6, spread: 13 },
] as const;
export const rivals = ["Mica", "Jet", "Rin", "Ash", "Toro", "Zero", "Rook"];
export const gridDistance = -17;
export const startOffset = (i: number) => (i < 4 ? -5 : -11);
export const gridLane = (i: number) => [-7.5, -2.5, 2.5, 7.5, -3.55, 0, 3.55][i];

export interface Competitor {
  distance: number;
  finish: number | null;
}
export function order(a: Competitor, b: Competitor): number {
  if (a.finish !== null || b.finish !== null) return (a.finish ?? Infinity) - (b.finish ?? Infinity);
  return b.distance - a.distance;
}

// The nearest point wraps to zero at the stripe, but race distance must not.
// Negative progress stays negative if the kart backs across the start line.
export function unwrap(previous: number, fraction: number, length: number): number {
  return (fraction + Math.round(previous / length - fraction)) * length;
}

export function place(player: Competitor, bots: Competitor[]) {
  return 1 + bots.reduce((count, b) => count + Number(order(b, player) < 0), 0);
}

/** Holding on for the second stage has to beat two early releases. */
export const miniBoost = 0.45;
export const fullBoost = 1.16;
/** Charge rate on a straight road. At full rate, weaving down a straight beat
 * every clean line by a fifth of a lap. */
export const straightCharge = 0.2;
export class Drift {
  constructor(private readonly extraGrace = 0) {}
  charge = 0;
  holding = false;
  grace = 0;
  private direction = 0;
  private opposite = 0;
  /** `bend` is 1 where the road turns the way the kart slides, 0 on a straight. */
  tick(dt: number, hold: boolean, steer: number, speed: number, bend = 1) {
    let bonus = 0;
    if (!hold && this.holding && this.charge >= 0.46 && speed > 10) bonus = this.charge >= 1 ? fullBoost : miniBoost;
    this.holding = hold;
    if (!hold || speed < 9 || this.charge === 0) {
      this.charge = this.grace = this.direction = this.opposite = 0;
    }
    if (!hold || speed < 9) return bonus;

    const sign = Math.sign(steer);
    const entering = !this.direction || sign !== this.direction;
    if (speed > 12 && Math.abs(steer) >= (entering ? 0.3 : 0.2)) {
      if (this.direction && this.direction !== sign) {
        // A short countersteer saves the slide. A sustained direction change
        // starts a new one, so left-right taps can't charge a straight-line turbo.
        this.opposite += dt;
        this.grace -= dt;
        if (this.charge >= 0.18 && this.opposite < 0.15 + this.extraGrace && this.grace > 0) return 0;
        this.charge = 0;
      }
      this.direction = sign;
      this.opposite = 0;
      this.charge = Math.min(1, this.charge + dt * 0.94 * (straightCharge + (1 - straightCharge) * bend));
      this.grace = 0.24 + this.extraGrace;
    } else if ((this.grace -= dt) <= 0) {
      this.charge = this.direction = this.opposite = 0;
    }
    return bonus;
  }
}

export interface Best {
  time: number;
  place: number;
}
export function recordFor(id: string, result?: Best): Best | null {
  const key = "antcarts:gp1:" + id;
  try {
    let old: Best | null = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      !old ||
      !(
        old.time > 0 &&
        old.time <= raceLimit &&
        Number.isInteger(old.place) &&
        old.place >= 1 &&
        old.place <= 8
      )
    )
      old = null;
    if (!result) return old;
    const best = {
      time: Math.min(old?.time ?? Infinity, result.time),
      place: Math.min(old?.place ?? 8, result.place),
    };
    localStorage.setItem(key, JSON.stringify(best));
    return best;
  } catch {
    return result ?? null;
  }
}

export type Shot = {
  kind: "aphid" | "dart" | "marble" | "mine";
  distance: number;
  lane: number;
  life: number;
};
export function stepShot(
  shot: Shot,
  dt: number,
  length: number,
  bots: (Competitor & { laneOffset: number })[],
) {
  const homing = shot.kind === "aphid";
  const offset = (d: number) => d - Math.round(d / length) * length;
  const speed = homing ? 65 : shot.kind === "dart" ? 92 : shot.kind === "marble" ? -8 : 0;
  shot.distance += dt * speed;
  shot.life -= dt;
  if (homing) {
    const next = bots
      .filter((b) => b.finish === null && offset(b.distance - shot.distance) > -2)
      .sort((a, b) => offset(a.distance - shot.distance) - offset(b.distance - shot.distance))[0];
    if (next) shot.lane += (next.laneOffset - shot.lane) * (1 - Math.exp(-10 * dt));
  }
  return bots.findIndex(
    (b) =>
      b.finish === null &&
      Math.abs(offset(b.distance - shot.distance)) < 2.2 &&
      Math.abs(b.laneOffset - shot.lane) < 1.6,
  );
}
