import type { Battle } from "./battle";

export const ballStops = [110, 208, 306] as const;
export const strikeRadius = 3.12;
export const grazeRadius = 6.45;
export const ballRadius = 2.32;
export const prize = (lap: number) => (lap === 2 ? 60 : 30);

function rider() {
  return { high: -40, lap: -1, next: 0, closest: Infinity, struck: false, grazes: 0 };
}

// The cabinet uses one mechanical clock for every racer. A row only
// pays out once the rear axle clears it, so a near miss cannot precede
// a spin on the same ball. The last lap adds a second ball to each row.
export class BankShot {
  readonly rows = ballStops.map((d, i) => ({ d, lane: i === 1 ? -8.3 : 8.3, twin: false, flash: 0 }));
  private riders = Array.from({ length: 8 }, rider);
  lap = 0;
  d = -1;
  grazes = 0;
  hits = 0;
  jackpots = 0;
  total = 0;
  paid = 0;
  aiGrazes = 0;
  aiStrikes = 0;
  cue = 0;
  result = 0;
  next = 0;

  reset() {
    for (const r of this.riders) Object.assign(r, rider());
    this.d = -1;
    this.lap = this.grazes = this.hits = this.jackpots = this.total = this.paid = 0;
    this.aiGrazes = this.aiStrikes = this.cue = this.result = this.next = 0;
    for (const row of this.rows) row.flash = 0;
    this.pose(0, 0, 0);
  }

  // A cam strokes each captive ball towards the lane and back. The cabinet
  // draws from the same clock, so a ball is where the picture says it is.
  laneAt(i: number, time: number, lap: number) {
    const side = (i === 1 ? -1 : 1) * (lap === 1 ? -1 : 1);
    return side * (8.3 + 1.15 * Math.sin(time * (lap === 2 ? 4.2 : 2.85) + i * 2.09));
  }

  private pose(time: number, lap: number, dt: number) {
    for (let i = 0; i < 3; ++i) {
      const row = this.rows[i];
      row.lane = this.laneAt(i, time, lap);
      row.twin = lap === 2;
      row.flash = Math.max(0, row.flash - dt);
    }
  }

  // Return positive counts on a player's scoring edge, -1 on a strike.
  tick(time: number, lap: number, dt: number, battle: Battle) {
    this.pose(time, lap, dt);
    this.cue = Math.max(0, this.cue - dt);
    let earned = 0;
    for (let i = 0; i < battle.riders.length; i++) {
      const state = this.riders[i],
        r = battle.riders[i];
      if (r.finished || r.distance < 0 || r.distance <= state.high) continue;
      const delta = r.distance - state.high;
      state.high = r.distance;
      const turn = Math.floor(r.distance / battle.length);
      const d = r.distance - turn * battle.length;
      if (state.lap !== turn) {
        state.lap = turn;
        state.next = state.grazes = 0;
        state.closest = Infinity;
        state.struck = false;
      }
      const row = this.rows[state.next];
      if (row && d >= row.d - strikeRadius) {
        // Limit collision to a forward traversal of the actual station.
        if (d <= row.d + strikeRadius && !r.service && !r.airborne && delta < 2) {
          const lane = row.twin && row.lane * r.lane < 0 ? -row.lane : row.lane;
          const dx = r.lane - lane,
            dz = d - row.d;
          const gap = Math.sqrt(dx * dx + dz * dz);
          if (gap <= strikeRadius && !state.struck) {
            state.struck = true;
            if (battle.hit(i, -1, 9, dx < 0 ? -1 : 1)) {
              if (i) ++this.aiStrikes;
              else {
                ++this.hits;
                earned = -1;
              }
            }
          }
          if (r.spin <= 0) state.closest = Math.min(state.closest, gap);
        } else if (d > row.d + strikeRadius) {
          if (!state.struck && state.closest <= grazeRadius && r.spin <= 0 && !r.service && !r.airborne) {
            const count = ++state.grazes;
            if (i) {
              ++this.aiGrazes;
              r.nitro = Math.max(r.nitro, count === 3 ? 2.6 : count === 2 ? 1.18 : 0.54);
            } else {
              ++this.total;
              if (count === 3) ++this.jackpots;
              row.flash = 0.52;
              earned = count;
            }
          }
          ++state.next;
          state.closest = Infinity;
          state.struck = false;
        }
      }
      if (!i) {
        this.d = d;
        this.lap = turn;
        this.next = state.next;
        this.grazes = state.grazes;
      }
    }
    if (earned) {
      this.cue = earned === 3 ? 1.65 : 0.75;
      this.result = earned;
    }
    return earned;
  }
}
