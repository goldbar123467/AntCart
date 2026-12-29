import type { Fighter } from "./battle";

/** Something that runs down the road behind the player on one lap. */
export interface Chase {
  /** 1 to 3. */
  lap: number;
  /** Where it comes from, in lap metres, where it is gone again, and the spot
   * at which the player sets it off by passing. */
  from: number;
  to: number;
  trigger: number;
}
/** Seconds a kart is carried along by it, and how fast. */
export const soakTime = 2.2;
export const soakPace = 10;
const near = 12,
  far = 60;
const slow = 24,
  quick = 30.5;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The soup that boiled over. It hurries as long as the player is far ahead and
 * hesitates once it is close, so a decent driver always has it at their back and
 * is never caught. Two crashes are enough to change that. It takes everybody it
 * reaches along in the same way, once: it carries a kart for a while, rather
 * than stopping it, and runs on. It never turns anybody. Alleys stay dry. */
export class SoupWave {
  state: "waiting" | "running" | "gone" = "waiting";
  /** Its front as a race distance, and its speed. */
  front = 0;
  speed = 0;
  /** Metres from its front to the player, Infinity while there is none. */
  gap = Infinity;
  /** Seconds each kart still has in it. */
  readonly soaked: number[];
  private readonly met: boolean[];
  constructor(
    readonly chase: Chase,
    private readonly length: number,
    karts: number,
  ) {
    this.soaked = Array.from({ length: karts }, () => 0);
    this.met = Array.from({ length: karts }, () => false);
  }
  reset() {
    this.state = "waiting";
    this.front = this.speed = 0;
    this.gap = Infinity;
    this.soaked.fill(0);
    this.met.fill(false);
  }
  /** How close it feels, 0 to 1. For light, sound and trembling. */
  get dread() {
    return this.state === "running" && this.gap > -8 ? clamp(1 - (this.gap - 6) / 54, 0, 1) : 0;
  }
  tick(dt: number, riders: readonly Fighter[], caught: (i: number) => void) {
    for (let i = 0; i < this.soaked.length; i++) this.soaked[i] = Math.max(0, this.soaked[i] - dt);
    const { lap, from, to, trigger } = this.chase,
      base = (lap - 1) * this.length,
      player = riders[0];
    if (this.state === "waiting" && player.distance >= base + trigger && player.distance < base + to) {
      this.state = "running";
      this.front = base + from;
      this.speed = 8;
    }
    if (this.state !== "running") return;
    this.gap = player.distance - this.front;
    const u = clamp((this.gap - near) / (far - near), 0, 1);
    const pace = this.gap < 0 ? 27 : slow + (quick - slow) * u * u * (3 - 2 * u);
    this.speed += clamp(pace - this.speed, -12 * dt, 16 * dt);
    this.front += this.speed * dt;
    riders.forEach((r, i) => {
      if (this.met[i] || r.finished || r.service || r.airborne || r.lift > 1.2) return;
      // A kart that is a lap behind stands in the same street.
      const d = r.distance - this.front,
        ahead = d - Math.round(d / this.length) * this.length;
      if (ahead > 0.8 || ahead < -5) return;
      this.met[i] = true;
      if (r.shield > 0) {
        r.shield = 0;
        return;
      }
      this.soaked[i] = soakTime;
      // Enough is enough. Nobody shoots at somebody who swims.
      r.grace = Math.max(r.grace, soakTime + 0.5);
      r.spin = r.nitro = 0;
      caught(i);
    });
    if (this.front >= base + to) {
      this.state = "gone";
      this.gap = Infinity;
    }
  }
}
