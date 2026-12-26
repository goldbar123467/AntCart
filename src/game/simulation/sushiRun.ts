import type { Battle } from "./battle";

// The first two laps follow the chef. When the bell goes on the last lap,
// both belts open and the player chooses which pair of plates to connect.
export const plates = [80, 150, 220] as const;
export const offset = 3.6;
export const radius = 2.35;
export const target = (index: number, lap: number) =>
  lap === 2 ? 0 : (index + lap) % 2 === 0 ? -offset : offset;
export const duration = (double: boolean, lap: number) => double ? (lap === 2 ? 2.45 : 1.64) : 0.64;

function order() {
  return { lap: -1, high: -1, next: 0, mask: 0, hits: 0 };
}

export class Express {
  private readonly orders = Array.from({ length: 8 }, order);
  get local() { return this.orders[0]; }
  d = -1;
  flash = 0;
  aiHits = 0;
  doubles = 0;

  reset() {
    for (const item of this.orders) Object.assign(item, order());
    this.d = -1;
    this.flash = this.aiHits = this.doubles = 0;
  }

  // One payout per axle crossing. Never grant one on a reset, on the
  // wrong deck or for backing up and driving onto the same plate twice.
  tick(dt: number, battle: Battle) {
    this.flash = Math.max(0, this.flash - dt);
    let reward = 0;
    for (let i = 0; i < battle.riders.length; i++) {
      const rider = battle.riders[i];
      const state = this.orders[i];
      if (rider.finished || rider.distance < 0 || rider.distance <= state.high) continue;
      const delta = rider.distance - state.high;
      state.high = rider.distance;
      const lap = Math.floor(rider.distance / battle.length);
      const d = rider.distance - lap * battle.length;
      if (lap !== state.lap) {
        state.lap = lap;
        state.next = state.mask = state.hits = 0;
        if (!i) this.flash = 0;
      }
      if (!i) this.d = d;
      while (state.next < plates.length && d >= plates[state.next]) {
        const lane = target(state.next++, lap) || Math.sign(rider.lane || 1) * offset;
        if (delta > 3 || rider.spin > 0 || rider.airborne || rider.service ||
            Math.abs(lane - rider.lane) > radius) continue;
        const before = state.mask;
        state.mask |= lane < 0 ? 1 : 2;
        state.hits++;
        const pair = before !== 3 && state.mask === 3;
        if (i) {
          ++this.aiHits;
          rider.nitro = Math.max(rider.nitro, duration(pair, lap));
        } else {
          reward = pair ? 2 : 1;
          if (pair) ++this.doubles;
          this.flash = pair ? 1.1 : 0.42;
        }
      }
    }
    return reward;
  }
}
