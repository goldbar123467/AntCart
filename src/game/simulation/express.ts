import type { Fighter } from "./battle";
import { edgeOf, lets, mouthOf, open, splitAt, type Split } from "./junction";

const mod = (d: number, length: number) => d - Math.floor(d / length) * length;
const clamp = (v: number, limit: number) => Math.min(limit, Math.max(-limit, v));

export function branchState() {
  return {
    service: false, approach: false, cuts: 0, lastCut: -2, clear: true, compensation: 0,
    /** Through the gate of this branch, came too late for it, and on the rough
     * ground in front of it, on the way back to the road. */
    passed: false, thrown: false, garden: false,
    /** Going for a gate that will be shut, or for the long way round. */
    fool: false, fooled: 0,
  };
}
/** How early a kart meets a gate with its nose. */
export const nose = 1.42;

type Command = ReturnType<typeof branchState> & {
  lane: number; target: number; lateralSpeed: number; steer: number; decision: number;
  tactic: string; limit: number; cruise: number;
};

/** Sends rivals down the branches. Keep race progress unwrapped and main-route
 * equivalent. Only the portion of a physics step inside a branch uses its
 * alternate distance scale. */
export class Express {
  private readonly reserved: Uint8Array;
  /** Race seconds, for gates that open and shut. */
  clock = 0;
  /** Share of the tries at a gate that end in front of it, about. */
  blunder = 0.25;
  seed = 0;
  /** The player, while in a branch. Whoever is close behind wants the same. */
  lead: { start: number; distance: number } | null = null;
  /** Drivers who sometimes believe that every alley is a short cut. */
  dreamers: readonly number[] = [];
  constructor(private readonly forks: readonly Split[], private readonly lapLength: number) {
    this.reserved = new Uint8Array(3 * forks.length);
  }

  reset() { this.reserved.fill(0); }

  /** The same dice for the same race, whatever else happens in it. */
  private chance(turn: number, id: number) {
    const v = Math.sin((turn + 1) * 127.1 + id * 311.7 + (this.seed % 997) * 7.13) * 43758.5453;
    return v - Math.floor(v);
  }

  /** The branch beside or ahead of a lap metre, and its running number over
   * the whole race. Nobody takes two in a row. */
  private next(d: number, lap: number) {
    let i = this.forks.findIndex(f => f.end + 18 > d);
    if (i < 0) i = this.forks.length - 1;
    return { fork: this.forks[i], turn: lap * this.forks.length + i };
  }
  private under(d: number) {
    const fork = splitAt(this.forks, d)!;
    return { fork, scale: (fork.end - fork.start) / fork.length };
  }

  approach(
    c: Command, pack: readonly Fighter[], id: number, lap: number,
    speed: number, agility: number, plans: readonly Command[],
  ): number {
    const self = pack[id], d = mod(self.distance, this.lapLength);
    const { fork, turn } = this.next(d, lap);
    const { side } = fork, mouth = mouthOf(fork), alley = fork.mouth !== undefined;
    // Everything below thinks in metres towards the branch's own side.
    const across = (lane: number) => lane * side;
    const keepOff = (limit: number) => side * Math.min(limit, across(c.target));
    const ahead = fork.start - d;
    // Keep the main-line side of the merge open for a driver about to rejoin.
    const merge = fork.end - d;
    const aside = Math.abs(mouth) - (alley ? 2.75 : 3);
    if (merge > -6 && merge < 30 && across(c.target) > aside) {
      const scale = (fork.end - fork.start) / fork.length;
      for (const other of pack) {
        if (!other.service || other.finished) continue;
        const left = (fork.end - mod(other.distance, this.lapLength)) / scale;
        if (Math.abs(left - merge) < 12) return side * aside;
      }
    }
    if (ahead <= 0 || ahead > (alley ? 46 : 84) || !open(fork, lap)) return c.target;
    // In a street everybody may drive past an alley on any lane. Only a lane of
    // a wide road has to be left free by those who stay.
    const past = () => (alley || ahead >= 35 ? c.target : keepOff(3.35));
    // Commit from the near side only. Rotate opportunities through the pack
    // rather than letting one fast starter take every cut.
    const reachable = Math.abs(mouth - self.lane) < (ahead / Math.max(18, speed) - 0.45) * agility;
    const willing = c.approach || this.tempted(c, fork, turn, id, ahead, speed);
    const room = this.follows(fork, self.distance, lap) ? 4 : 2;
    if (!c.approach && willing && this.reserved[turn] < room && (turn - c.lastCut > 1 || room > 2) && ahead > (alley ? 16 : 38) &&
        !self.spin && !self.airborne && across(self.lane) > (alley ? -4 : -0.5) && reachable) {
      // Two cars heading into the same narrowing side by side can shut
      // both out. The driver closest to it gets first choice in each cluster.
      for (let j = 1; j < pack.length; ++j) {
        const other = pack[j], plan = plans[j - 1];
        if (j === id || other.finished || other.service || Math.abs(other.distance - self.distance) > 13) continue;
        if (plan.approach || (!other.spin && turn - plan.lastCut > 1 && across(other.lane) > across(self.lane) + 0.5))
          return past();
      }
      c.approach = true;
      this.reserved[turn]++;
    }
    if (!c.approach) return past();
    c.clear = !self.spin && (c.fool || !fork.gate || this.inTime(fork, ahead, speed));
    c.tactic = "fork";
    // Give the driver already in the mouth right of way. On a blocked entry
    // continue along the main route, without sliding through another vehicle.
    if (ahead < 14) {
      const scale = (fork.end - fork.start) / fork.length;
      for (let j = 0; j < pack.length; j++) {
        const other = pack[j];
        if (j === id || other.finished) continue;
        const gap = mod(other.distance, this.lapLength) - fork.start;
        if (Math.abs(gap) > (other.service ? 5 * scale : 5)) continue;
        const offset = other.service ? other.lane : other.lane - mouth;
        if (Math.abs(offset) < 2.5 && (gap > -ahead || (gap === -ahead && j < id))) c.clear = false;
      }
    }
    return mouth;
  }

  /** Would a kart at this speed find the gate open? With a little to spare. */
  private inTime(fork: Split, ahead: number, speed: number) {
    const arrival = this.clock + (ahead + fork.gate!.at - nose) / Math.max(12, speed);
    return lets(fork, arrival - 0.15) && lets(fork, arrival + 0.12);
  }
  private follows(fork: Split, distance: number, lap: number) {
    const { lead } = this;
    return !!lead && Math.abs(lead.start - (lap * this.lapLength + fork.start)) < 1 && lead.distance - distance < 75;
  }
  /** Good drivers read a gate and know which way is long. Some forget. */
  private tempted(c: Command, fork: Split, turn: number, id: number, ahead: number, speed: number) {
    const dice = this.chance(turn, id);
    if (fork.trick) return c.fool = this.dreamers.includes(id) && !c.fooled && dice < 0.28;
    if (!fork.gate) return true;
    // Far more drivers come at a bad moment than at a good one, and most of
    // those see it.
    c.fool = !this.inTime(fork, ahead, speed) && dice < this.blunder * 0.36;
    return c.fool || this.inTime(fork, ahead, speed);
  }

  advance(c: Command, distance: number, travel: number, offset: number): number {
    const d = mod(distance, this.lapLength), lap = Math.floor(distance / this.lapLength);
    if (!c.service) {
      const { fork, turn } = this.next(d, lap);
      const { start, end } = fork, mouth = mouthOf(fork);
      if (d >= start || d + travel < start) {
        if (turn === c.lastCut && d >= end && d < end + 18) this.blendPush(c, offset, d - end + travel);
        return distance + travel;
      }
      const committed = c.approach;
      c.approach = false;
      if (!committed || !c.clear || Math.abs(c.lane + offset - mouth) > 0.26) return distance + travel;
      c.service = true;
      c.passed = false;
      c.fooled += Number(c.fool);
      c.lastCut = turn;
      c.cuts++;
      c.lane -= mouth;
      c.target = c.lateralSpeed = 0;
      c.tactic = "express";
      const toGate = start - d;
      return distance + toGate + (travel - toGate) * ((end - start) / fork.length);
    }
    const { fork, scale } = this.under(d), { end } = fork;
    if (fork.gate && !c.passed && (d - fork.start) / scale + travel >= fork.gate.at - nose) {
      if (!lets(fork, this.clock)) {
        // Too late. Down to whatever ground lies in front of it.
        c.service = false;
        c.thrown = c.garden = true;
        c.compensation = c.lateralSpeed = 0;
        c.lane = c.target = fork.gate.lane;
        c.tactic = "garden";
        return lap * this.lapLength + fork.gate.distance;
      }
      c.passed = true;
    }
    const toExit = (end - d) / scale;
    if (travel < toExit) {
      this.blendPush(c, offset, toExit - travel);
      return distance + travel * scale;
    }
    c.service = false;
    c.lane += mouthOf(fork);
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
    const { fork, scale } = this.under(d), { end } = fork;
    const mouth = mouthOf(fork), edge = edgeOf(fork);
    const remaining = (end - d) / scale;
    c.limit = me.phase > 0 ? Infinity : 24;
    if (fork.pace) {
      const u = Math.min(1, Math.max(0, (d - fork.start) / (end - fork.start)));
      c.limit = Math.min(c.limit, fork.pace[Math.round(u * (fork.pace.length - 1))]);
    }
    c.tactic = remaining < 28 ? "merge" : "express";
    let target = 0;
    for (let j = 0; j < pack.length; j++) {
      const other = pack[j];
      if (j === id || other.finished) continue;
      const theirs = mod(other.distance, this.lapLength);
      if (other.service) {
        const gap = (theirs - d) / scale;
        if (gap < -3.5 || gap > 18) continue;
        const away = Math.abs(other.lane) > 0.55 ? -Math.sign(other.lane)
          : Math.sign(me.lane - other.lane) || (id > j ? 1 : -1);
        if (remaining > 30 && Math.abs(me.lane - other.lane) < 2.6) {
          target = clamp(other.lane + away * 2.8, edge - 0.54);
        }
        if (gap > 0 && gap < 7 && (remaining < 30 || Math.abs(me.lane - other.lane) < 2.1)) {
          c.limit = Math.min(c.limit, Math.max(6, speeds[j] + (gap - 4.2) * 2));
        }
      } else if (remaining < 28 && Math.abs(other.lane - mouth) < 2.6) {
        // Project the main-line driver to our expected arrival time. Ease off
        // before the merge if they would occupy the same patch of asphalt.
        const time = remaining / Math.max(1, speeds[id]);
        const arrival = theirs + speeds[j] * time - end;
        if (Math.abs(arrival) < 4.6 && speeds[j] > 4) {
          const clearIn = (end + 5 - theirs) / speeds[j];
          c.limit = Math.min(c.limit, Math.max(8, remaining / Math.max(0.05, clearIn)));
        }
      }
    }
    // Taper back to the centre before rejoining, especially at Metro's steep
    // change of tangent. Preserve the external push spring independently.
    c.target = target;
    c.lateralSpeed = me.spin && remaining > 30 ? 0 : clamp((target - c.lane) * 5, 4.8);
    c.lane = clamp(c.lane + dt * c.lateralSpeed, edge - 0.29);
    c.steer = -c.lateralSpeed / 7;
  }
}
