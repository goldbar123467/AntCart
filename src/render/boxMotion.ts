/**
 * The timing of a mystery box, without any rendering. Everything is a function
 * of a time or a distance, so a pause or a hit stop holds the picture still and
 * a 240 Hz display sees the same motion as a 60 Hz one.
 *
 * Results are written into a caller's object: a row must cost no garbage.
 */
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** 0 at `a`, 1 at `b`, level at both ends. Works in either direction. */
export function ramp(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
/** Runs past 1 and comes back. https://easings.net/#easeOutBack */
export function overshoot(x: number, amount = 1.7) {
  const t = clamp01(x) - 1;
  return 1 + (amount + 1) * t * t * t + amount * t * t;
}

/** Seconds from the first piece leaving the pad until the box can be taken. */
export const gatherSeconds = 0.7;
export const shatterSeconds = 0.62;
/** The prize that jumps out for the player: one flip per face, then a rest. */
export const prizeSeconds = 0.95;
const landed = 0.42;

export type Hop = { lift: number; squash: number; turn: number };
export const hopPeriod = 1.7;
const crouch = 0.13,
  leap = 0.4,
  height = 0.5;

/**
 * One jump per period with a crouch before it and a landing after it. Give the
 * neighbours in a row a later `slot` and the row ripples.
 */
export function hop(time: number, slot: number, out: Hop) {
  const at = time - slot * 0.115;
  const beat = Math.floor(at / hopPeriod);
  const s = at - beat * hopPeriod;
  out.lift = 0;
  out.turn = beat;
  if (s < crouch) out.squash = 1 - 0.2 * Math.sin((Math.PI / 2) * (s / crouch));
  else if (s < crouch + leap) {
    const f = (s - crouch) / leap;
    out.lift = height * 4 * f * (1 - f);
    // Long on the way up, round at the top, long again coming down.
    out.squash = 0.8 + 0.36 * ramp(0, 0.2, f) - 0.16 * Math.sin(Math.PI * f);
    out.turn = beat + ramp(0, 1, f);
  } else {
    // It meets the pad stretched and rings out around its own size.
    const t = s - crouch - leap;
    out.turn = beat + 1;
    out.squash = 1 + Math.exp(-8.5 * t) * (0.16 * Math.cos(21 * t) - 0.2 * Math.sin(21 * t));
    // The next crouch starts from rest.
    out.squash = 1 + (out.squash - 1) * (1 - ramp(0.8, 1.1, t));
  }
  return out;
}

/** Far boxes are drawn larger. It shrinks slower than perspective enlarges. */
export const farScale = (metres: number) => 1 + 0.5 * ramp(16, 80, metres);
/** One that is missed must not swing across the lens as a wall of paint. */
export const passing = (metres: number) => ramp(3.6, 7.6, metres);
/** The pieces of a broken box fly along with whoever hit it. The nearer they are
 * to the camera the smaller they get, so that a rival who drives past does not
 * carry them through the lens. */
export const wreckage = (metres: number) => ramp(2.4, 9, metres);
/** The light shaft is a signal for a distance. Up close it would only cover the road. */
export const shaft = (metres: number) => ramp(20, 46, metres) * (1 - ramp(120, 150, metres));

/** How much a box looks forward to it, from 0 to 1. `ahead` and `aside` in metres. */
export function eager(ahead: number, aside: number) {
  if (ahead < -2) return 0;
  return ramp(34, 7, ahead) * (1 - 0.65 * ramp(2, 7, Math.abs(aside)));
}
/** The ant on a box winks at whoever comes close, and now and then at nobody. */
export function winks(time: number, slot: number, wants: number) {
  const u = time * 0.31 + slot * 0.37;
  return wants > 0.55 || u - Math.floor(u) < 0.07;
}
/** The duck just before contact, only for a box that is about to be taken. */
export function brace(ahead: number, aside: number) {
  if (ahead < -2) return 0;
  return ramp(8.5, 2.6, ahead) * (1 - ramp(1.5, 2.6, Math.abs(aside)));
}

export type Pieces = {
  /** Size of the whole box. */
  size: number;
  /** Metres each piece is away from home, and its fall. */
  travel: number;
  drop: number;
  tumble: number;
  /** Size of a single piece. */
  piece: number;
  /** 1 paints everything white. */
  flash: number;
  /** Size of the printed bang behind it. */
  star: number;
};

/** The hit: two frames of white, then the pieces fly. */
export function shatter(age: number, reduced: boolean, out: Pieces) {
  const t = Math.max(0, age);
  out.drop = out.travel = out.tumble = out.star = 0;
  out.piece = 1;
  if (reduced) {
    out.size = 1 - ramp(0, 0.16, t);
    out.flash = 0;
    return out;
  }
  const flown = Math.max(0, t - 0.035);
  out.size = 1 + 0.26 * ramp(0, 0.035, t);
  out.travel = 3.5 * (1 - Math.exp(-7.5 * flown));
  out.drop = 6.4 * flown * flown - 2.6 * flown;
  out.tumble = 11 * (1 - Math.exp(-2.4 * flown));
  // Small enough, soon enough, to see the next corner between them.
  out.piece = 1 - 0.36 * ramp(0.035, 0.12, t) - 0.64 * ramp(0.2, 0.52, t);
  out.flash = 1 - ramp(0.05, 0.15, t);
  out.star = overshoot(t / 0.1, 2.2) * (1 - ramp(0.13, 0.27, t));
  return out;
}

/** The return: the same pieces rise off the pad and lock at exactly 0 left. */
export function gather(left: number, reduced: boolean, out: Pieces) {
  const k = clamp01(1 - left / gatherSeconds);
  out.star = out.drop = out.travel = out.tumble = 0;
  out.size = out.piece = 1;
  out.flash = 0;
  if (reduced) {
    out.size = ramp(0.55, 1, k);
    return out;
  }
  const away = 1 - k * k * k;
  out.travel = 1.55 * away;
  out.drop = 0.75 * (1 - ramp(0, 0.75, k));
  out.tumble = -4.2 * away;
  out.piece = 0.62 * overshoot(k / 0.45) + 0.38 * ramp(0.6, 1, k);
  out.flash = ramp(0.8, 1, k);
  return out;
}

/** The clack once it is whole again. 1 for the squash and size at rest. */
export function clack(since: number, reduced: boolean, out: Pieces) {
  out.travel = out.drop = out.tumble = 0;
  out.piece = 1;
  if (reduced || since > 0.7) {
    out.size = 1;
    out.flash = out.star = 0;
    return out;
  }
  out.size = 1 + 0.3 * Math.exp(-7 * since) * Math.sin(24 * since);
  out.flash = 1 - ramp(0.02, 0.18, since);
  out.star = 0.62 * overshoot(since / 0.1) * (1 - ramp(0.12, 0.26, since));
  return out;
}

export type Prize = {
  /** Size, 0 when there is nothing to show. */
  size: number;
  /** Width of the turning face, 0 when it is edge-on. */
  face: number;
  /** Half turns made. The last one shows the item. */
  flips: number;
  done: boolean;
  /** 0 at the box, 1 beside the kart. */
  out: number;
};
export const prizeFlips = 6;

/** Up out of the box, six quick half turns, a stop on the item, then gone. */
export function prize(age: number, out: Prize) {
  const spin = clamp01(age / landed);
  // Turns quickly at first and slows into the last face.
  const turned = prizeFlips * (1 - (1 - spin) ** 2.1);
  out.flips = Math.min(prizeFlips, Math.floor(turned + 0.5));
  out.face = spin >= 1 ? 1 : Math.max(0.06, Math.abs(Math.cos(Math.PI * turned)));
  out.done = spin >= 1;
  out.out = overshoot(age / 0.34, 1.1);
  const stamp = age - landed;
  out.size =
    age < 0 || age >= prizeSeconds
      ? 0
      : (0.45 + 0.55 * ramp(0, 0.2, age)) *
        (stamp > 0 ? 1 + 0.42 * Math.exp(-9 * stamp) * Math.cos(16 * stamp) : 1) *
        (1 - ramp(prizeSeconds - 0.13, prizeSeconds, age));
  return out;
}
