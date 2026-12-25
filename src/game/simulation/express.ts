import type { Fighter } from "./battle";
import { forkCenter as mouth } from "./junction";

/** Distances along the lap and physical centreline length, in metres. */
export type Fork = { start: number; end: number; length: number };
const mod = (d: number, length: number) => d - Math.floor(d / length) * length;
const clamp = (v: number, limit: number) => Math.min(limit, Math.max(-limit, v));

export function branchState() {
  return { service: false, approach: false, cuts: 0, lastCut: -2, clear: true, compensation: 0 };
}

type Command = ReturnType<typeof branchState> & {
  lane: number; target: number; lateralSpeed: number; steer: number; decision: number;
  tactic: string; limit: number; cruise: number;
};

/** Keep race progress unwrapped and main-route equivalent. Only the portion
 * of a physics step inside the split uses the alternate distance scale. */
export class Express {
  private readonly scale: number;
  private readonly reserved = new Uint8Array(3);
  constructor(private readonly fork: Fork, private readonly lapLength: number) {
    this.scale = (fork.end - fork.start) / fork.length;
  }

  reset() { this.reserved.fill(0); }

  approach(
    c: Command, pack: readonly Fighter[], id: number, lap: number,
    speed: number, agility: number, plans: readonly Command[],
  ): number {
    const self = pack[id], d = mod(self.distance, this.lapLength);
    const ahead = this.fork.start - d;
    // Keep the main-line side of the merge open for a driver about to rejoin.
    const merge = this.fork.end - d;
    if (merge > -6 && merge < 30 && c.target < -4.6) {
      for (const other of pack) {
        if (!other.service || other.finished) continue;
        const left = (this.fork.end - mod(other.distance, this.lapLength)) / this.scale;
        if (Math.abs(left - merge) < 12) return -4.6;
      }
    }
    if (ahead <= 0 || ahead > 84) return c.target;
    // Commit from the left side only. Rotate opportunities through the pack
    // rather than letting one fast starter take the cut on every lap.
    const reachable = Math.abs(mouth - self.lane) < (ahead / Math.max(18, speed) - 0.45) * agility;
    if (!c.approach && this.reserved[lap] < 2 && lap - c.lastCut > 1 && ahead > 38 &&
        !self.spin && !self.airborne && self.lane < 0.5 && reachable) {
      // Two cars heading into the same narrowing side by side can shut
      // both out. The leftmost driver gets first choice in each cluster.
      for (let j = 1; j < pack.length; ++j) {
        const other = pack[j], plan = plans[j - 1];
        if (j === id || other.finished || other.service || Math.abs(other.distance - self.distance) > 13) continue;
        if (plan.approach || (!other.spin && lap - plan.lastCut > 1 && other.lane < self.lane - 0.5))
          return ahead < 35 ? Math.max(-3.35, c.target) : c.target;
      }
      c.approach = true;
      this.reserved[lap]++;
    }
    if (!c.approach) return ahead < 35 ? Math.max(-3.35, c.target) : c.target;
    c.clear = !self.spin;
    c.tactic = "fork";
    // Give the driver already in the mouth right of way. On a blocked entry
    // continue along the main route, without sliding through another vehicle.
    if (ahead < 14) {
      for (let j = 0; j < pack.length; j++) {
        const other = pack[j];
        if (j === id || other.finished) continue;
        const gap = mod(other.distance, this.lapLength) - this.fork.start;
        if (Math.abs(gap) > (other.service ? 5 * this.scale : 5)) continue;
        const offset = other.service ? other.lane : other.lane - mouth;
        if (Math.abs(offset) < 2.5 && (gap > -ahead || (gap === -ahead && j < id))) c.clear = false;
      }
    }
    return mouth;
  }

  advance(c: Command, distance: number, travel: number, offset: number): number {
    const d = mod(distance, this.lapLength), { start, end } = this.fork;
    if (!c.service) {
      if (d >= start || d + travel < start) {
        if (Math.floor(distance / this.lapLength) === c.lastCut && d >= end && d < end + 18) {
          this.blendPush(c, offset, d - end + travel);
        }
        return distance + travel;
      }
      const committed = c.approach;
      c.approach = false;
      if (!committed || !c.clear || Math.abs(c.lane + offset - mouth) > 0.26) return distance + travel;
      c.service = true;
      c.lastCut = Math.floor(distance / this.lapLength);
      c.cuts++;
      c.lane -= mouth;
      c.target = c.lateralSpeed = 0;
      c.tactic = "express";
      const toGate = start - d;
      return distance + toGate + (travel - toGate) * this.scale;
    }
    const toExit = (end - d) / this.scale;
    if (travel < toExit) {
      this.blendPush(c, offset, toExit - travel);
      return distance + travel * this.scale;
    }
    c.service = false;
    c.lane += mouth;
    c.target = c.lane;
    c.decision = c.lateralSpeed = 0;
    c.tactic = "merge";
    this.blendPush(c, offset, travel - toExit);
    return distance + (end - d) + travel - toExit;
  }

  // The lateral axes rotate sharply at the merge. Fade the physical push
  // component at this one point, and let the remaining impulse reappear as
  // it decays. The steering controller keeps its own uncompensated lane.
  private blendPush(c: Command, offset: number, metres: number) {
    c.compensation = offset * Math.max(0, 1 - metres / 18);
    c.lane -= c.compensation;
  }

  drive(
    c: Command, pack: readonly Fighter[], speeds: ArrayLike<number>, id: number, dt: number,
  ) {
    const me = pack[id], d = mod(me.distance, this.lapLength);
    const remaining = (this.fork.end - d) / this.scale;
    c.limit = me.phase > 0 ? Infinity : 24;
    c.tactic = remaining < 28 ? "merge" : "express";
    let target = 0;
    for (let j = 0; j < pack.length; j++) {
      const other = pack[j];
      if (j === id || other.finished) continue;
      const theirs = mod(other.distance, this.lapLength);
      if (other.service) {
        const gap = (theirs - d) / this.scale;
        if (gap < -3.5 || gap > 18) continue;
        const side = Math.abs(other.lane) > 0.55 ? -Math.sign(other.lane)
          : Math.sign(me.lane - other.lane) || (id > j ? 1 : -1);
        if (remaining > 30 && Math.abs(me.lane - other.lane) < 2.6) {
          target = clamp(other.lane + side * 2.8, 2.55);
        }
        if (gap > 0 && gap < 7 && (remaining < 30 || Math.abs(me.lane - other.lane) < 2.1)) {
          c.limit = Math.min(c.limit, Math.max(6, speeds[j] + (gap - 4.2) * 2));
        }
      } else if (remaining < 28 && Math.abs(other.lane - mouth) < 2.6) {
        // Project the main-line driver to our expected arrival time. Ease off
        // before the merge if they would occupy the same patch of asphalt.
        const time = remaining / Math.max(1, speeds[id]);
        const arrival = theirs + speeds[j] * time - this.fork.end;
        if (Math.abs(arrival) < 4.6 && speeds[j] > 4) {
          const clearIn = (this.fork.end + 5 - theirs) / speeds[j];
          c.limit = Math.min(c.limit, Math.max(8, remaining / Math.max(0.05, clearIn)));
        }
      }
    }
    // Taper back to the centre before rejoining, especially at Metro's steep
    // change of tangent. Preserve the external push spring independently.
    c.target = target;
    c.lateralSpeed = me.spin && remaining > 30 ? 0 : clamp((target - c.lane) * 5, 4.8);
    c.lane = clamp(c.lane + dt * c.lateralSpeed, 2.8);
    c.steer = -c.lateralSpeed / 7;
  }
}
