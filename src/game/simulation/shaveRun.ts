import type { Battle } from "./battle";

export const iceStart = 45;
export const iceEnd = 365;
export const surgeLife = 1.85;
export const surgeSpeed = 55;

// Cutting the glazed S-bend twice sends the shavings down the main line.
// Distances are unwrapped so a lapped racer cannot be hit across the stripe.
export class ShaveRun {
  lap = 0;
  d = 0;
  scoops = 0;
  launches = 0;
  hits = 0;
  shattered = 0;
  private highWater = 0;
  private crossed = 0;
  /** `lag` is how far the drawn picture trails the last step, in seconds. */
  readonly wave = { lane: 0, distance: 0, life: 0, width: 0, lag: 0 };

  reset(lap = 0) {
    this.lap = lap;
    this.d = this.scoops = this.highWater = this.crossed = this.wave.life = 0;
    if (!lap) this.launches = this.hits = this.shattered = 0;
  }

  get glazed() {
    return this.d >= iceStart && this.d <= iceEnd;
  }

  // Called every fixed step. A release must be a real charged drift event,
  // moving forward on fresh ice. Reverse, spin and held input give no credit.
  carve(lap: number, distance: number, length: number, lane: number, charged: boolean) {
    if (lap !== this.lap) this.reset(lap);
    this.d = distance - lap * length;
    if (this.d <= this.highWater) return 0;
    this.highWater = this.d;
    if (!this.glazed || !charged || this.scoops === 2) return 0;
    if (++this.scoops === 1) return 1;
    this.launches++;
    this.wave.width = lap === 2 ? 7.5 : 4.4;
    this.wave.lane = Math.max(this.wave.width - 12, Math.min(12 - this.wave.width, lane));
    this.wave.distance = distance + 2.4;
    this.wave.life = surgeLife;
    return 2;
  }

  advance(dt: number, battle: Battle) {
    const w = this.wave;
    if (w.life <= 0) return;
    const prev = w.distance;
    w.distance += Math.min(w.life, dt) * surgeSpeed;
    w.life = Math.max(0, w.life - dt);
    for (let i = 1; i < battle.riders.length; i++) {
      const r = battle.riders[i];
      if (
        this.crossed & (1 << i) ||
        r.service ||
        r.airborne ||
        r.finished ||
        r.distance < prev - 1.7 ||
        r.distance > w.distance + 1.7 ||
        Math.abs(r.lane - w.lane) > w.width + 0.75
      )
        continue;
      // Aegis must absorb the entire crest even if the next step overlaps.
      this.crossed |= 1 << i;
      if (battle.hit(i, 0, 8, r.lane < w.lane ? -1 : 1)) this.hits++;
    }
    for (let i = battle.shots.length - 1; i >= 0; i--) {
      const s = battle.shots[i];
      if (
        !s.owner ||
        s.kind !== 1 ||
        s.service ||
        s.distance < prev - 1.25 ||
        s.distance > w.distance + 1.25 ||
        Math.abs(s.lane - w.lane) > w.width
      )
        continue;
      battle.shots.splice(i, 1);
      battle.event({ type: "break", who: s.owner, by: 0, kind: 8, at: s });
      this.shattered++;
    }
  }
}
