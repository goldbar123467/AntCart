import { fullBoost, miniBoost } from "./grandPrix";

/** Where each of the seven rivals likes to be, in metres from the player: some to
 * chase, one or two beside, some who chase. A race is a pack, not a parade. */
export const packSlots = [26, 12, 5, -5, -11, -24, -44];
/** Rookies mostly chase the player, on Elite the player mostly chases them. */
export const slotShift: Record<string, number> = { rookie: -13, pro: -2, elite: 6 };
/** The last metres of a race are nobody's gift. */
export const earned = 240;

/** What a rival does about being too far ahead or behind. Nobody drives faster
 * than the kart could: `pull` only decides how much of its pace a rival uses, and
 * the rest comes from boosts, as it does for the player. A boost is earned at the
 * exit of a bend or on a pad. */
export class Crew {
  /** Seconds of boost each rival has left. */
  readonly turbo: number[];
  private readonly rest: number[];
  private readonly shift: number;
  /** Which place each rival has in this race. */
  private readonly places: number[];
  /** `speeds` are the rivals' own. The quicker ones tend to get the places in
   * front, but the dice of the race have a word too, or every one of them would
   * end the same way. */
  constructor(
    private readonly count: number,
    level: string,
    private readonly ease: number,
    speeds: ArrayLike<number> = [],
    seed = 0,
  ) {
    const mood = (i: number) => {
      const v = Math.sin((seed % 9973) * 12.9898 + i * 78.233) * 43758.5453;
      return (v - Math.floor(v)) * 2.6;
    };
    const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => (speeds[b] ?? 0) + mood(b) - (speeds[a] ?? 0) - mood(a));
    this.places = order.map((_, i) => order.indexOf(i));
    this.shift = slotShift[level] ?? slotShift.pro;
    this.turbo = Array.from({ length: count }, () => 0);
    this.rest = Array.from({ length: count }, () => 0);
    this.reset();
  }
  reset() {
    this.turbo.fill(0);
    for (let i = 0; i < this.count; i++) this.rest[i] = 1 + i * 0.3;
  }
  slot(i: number) {
    return (packSlots[this.places[i]] ?? -20) + this.shift;
  }
  /** Factor on a rival's usual pace. `gap` is how far it is ahead of the player
   * and `left` what the player still has to drive, in metres. */
  pull(i: number, gap: number, left: number) {
    const missing = this.slot(i) - gap,
      k = left < earned ? 0.35 : 1;
    if (missing < 0) return 1 + k * Math.max(-this.ease, (missing / 40) * this.ease);
    // The first forty metres gently, and all it has when it lost touch.
    return 1 + k * (0.14 * Math.min(1, missing / 40) + 0.12 * Math.min(1, Math.max(0, missing - 40) / 60));
  }
  /** `chance` is true at the exit of a bend, `free` when a boost makes sense at
   * all. Returns whether one begins now. */
  tick(dt: number, i: number, gap: number, left: number, time: number, chance: boolean, free: boolean) {
    this.turbo[i] = Math.max(0, this.turbo[i] - dt);
    if (time < 4) return false;
    this.rest[i] -= dt;
    const missing = this.slot(i) - gap;
    if (!chance || !free || this.rest[i] > 0 || missing < 4 || left < earned / 3) return false;
    // What a player gets for a short and for a long slide.
    this.turbo[i] = missing > 15 ? fullBoost : miniBoost;
    // Who lost touch slides through every bend. Who is close picks some.
    this.rest[i] = this.turbo[i] + (missing > 40 ? 0.35 : 1.1);
    return true;
  }
  /** A pad helps everybody who still wants to get somewhere. */
  pad(i: number, gap: number) {
    if (this.turbo[i] > 0.6 || this.slot(i) - gap < -6) return false;
    this.turbo[i] = 1.15;
    return true;
  }
}
