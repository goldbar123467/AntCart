import type { Mover } from "../../render/courses/types";
import type { Battle } from "./battle";

const mod = (v: number, n: number) => v - n * Math.floor(v / n);

/** Where a mover is at a moment, in lap metres, lane and height above the
 * road. It only depends on the clock, so the picture, the collision and the
 * rivals who look ahead all agree. */
export function moverAt(m: Mover, time: number, out = { d: 0, lane: 0, up: 0, turn: 0 }) {
  const u = mod(time / m.period + (m.phase ?? 0), 1);
  const reach = m.reach ?? 0;
  out.d = m.at;
  out.lane = m.lane;
  out.up = 0;
  out.turn = u;
  if (m.kind === "swing") out.lane += reach * Math.sin(u * 2 * Math.PI);
  else if (m.kind === "cross") out.lane += reach * (u < 0.5 ? 4 * u - 1 : 3 - 4 * u);
  else if (m.kind === "roll") {
    out.d += (m.along ?? 0) * u;
    out.lane += reach * Math.sin(u * 4 * Math.PI);
  } else {
    // Hangs, trembles, slams down, stays a moment and is hauled up again.
    out.up = u < 0.5 ? 9 : u < 0.56 ? 9 * (1 - ((u - 0.5) / 0.06) ** 2) : u < 0.74 ? 0 : (9 * (u - 0.74)) / 0.26;
  }
  return out;
}
export const awake = (m: Mover, lap: number) => !m.laps || m.laps.includes(lap + 1);

export class Movers {
  hits = 0;
  private readonly pose = { d: 0, lane: 0, up: 0, turn: 0 };
  constructor(private readonly list: readonly Mover[]) {}
  reset() {
    this.hits = 0;
  }
  tick(time: number, battle: Battle) {
    for (const m of this.list) {
      const p = moverAt(m, time, this.pose);
      if (p.up > 2.4) continue;
      battle.riders.forEach((r, i) => {
        if (r.service || r.finished || r.airborne || r.lift > 1.5 || r.distance < 0) return;
        const lap = Math.floor(r.distance / battle.length);
        if (!awake(m, Math.min(2, lap))) return;
        const gap = r.distance - lap * battle.length - p.d,
          side = r.lane - p.lane;
        if (gap * gap + side * side > (m.radius + 0.95) ** 2) return;
        if (battle.hit(i, -1, 10, side < 0 ? -1 : 1) && !i) this.hits++;
      });
    }
  }
}
