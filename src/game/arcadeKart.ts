import type { InputState } from "./types";

export interface ArcadeKartConfig {
  maxSpeed: number;
  boostSpeed: number;
  reverseSpeed: number;
  acceleration: number;
  brake: number;
  friction: number;
  turnRate: number;
  steeringResponse: number;
  lowSpeedTurnFactor: number;
  highSpeedSteerFactor: number;
  driftTurnBonus: number;
  driftBuildSpeed: number;
  driftReleaseSpeed: number;
}

export interface ArcadeKartState {
  speed: number;
  heading: number;
  steer: number;
  drift: number;
}

export interface ArcadeKartStep {
  controls: InputState;
  /** True for the drift button on either keyboard or touch. */
  drifting?: boolean;
  speedLimit: number;
  boostTimer: number;
  /** The speed a boost pulls up to. Pads and fuses reach for the limiter. */
  surge?: number;
  /** How hard a boost shoves, in m/s². `boostShove` when left out. */
  shove?: number;
  finished: boolean;
  /** Stronger acceleration on the way back from a hit, in m/s². */
  recover?: number;
  deltaSeconds: number;
}

// Speed is what a player reads off the road. It may change fast, but never
// within a single step: a boost shoves for a tenth of a second and its end
// blows off over most of a second, where both used to be a jump cut.
export const boostShove = 70;
export const blowOff = 16;
export const boostPull = 35;

export const DEFAULT_ARCADE_KART_CONFIG: ArcadeKartConfig = {
  maxSpeed: 28,
  boostSpeed: 42,
  reverseSpeed: -8,
  acceleration: 13.5,
  brake: 22,
  friction: 5.8,
  turnRate: 1.72,
  steeringResponse: 14,
  lowSpeedTurnFactor: 0.55,
  highSpeedSteerFactor: 0.82,
  driftTurnBonus: 0.18,
  driftBuildSpeed: 12,
  driftReleaseSpeed: 10,
};

export function createArcadeKartState(partial: Partial<ArcadeKartState> = {}): ArcadeKartState {
  return {
    speed: 0,
    heading: 0,
    steer: 0,
    drift: 0,
    ...partial,
  };
}

export function stepArcadeKart(
  state: ArcadeKartState,
  step: ArcadeKartStep,
  config: ArcadeKartConfig = DEFAULT_ARCADE_KART_CONFIG,
): ArcadeKartState {
  const dt = step.deltaSeconds;
  let speed = state.speed;

  if (step.finished) {
    speed = moveToward(speed, 0, config.friction * dt);
  } else if (step.controls.forward) {
    // Only up to the usual pace. The last bit has to be earned as always.
    const back = step.recover && speed < config.maxSpeed * 0.9 ? step.recover : 0;
    speed += Math.max(config.acceleration, back) * dt;
  } else if (step.controls.backward) {
    if (speed > 0.8) {
      speed -= config.brake * dt;
    } else {
      speed -= config.acceleration * 0.75 * dt;
    }
  } else {
    speed = moveToward(speed, 0, config.friction * dt);
  }

  const speedCap = step.boostTimer > 0 ? config.boostSpeed : config.maxSpeed;

  // The brake wins over a boost. It used to do nothing until the boost ran out.
  const braking = !!step.controls.backward && !step.controls.forward && !step.finished;
  if (step.boostTimer > 0 && speed > 0 && !braking) {
    speed = Math.max(speed, Math.min(step.surge ?? boostPull, state.speed + (step.shove ?? boostShove) * dt));
  } else if (speed > step.speedLimit) {
    speed = Math.max(step.speedLimit, speed - config.friction * 1.45 * dt);
  }

  if (speed > speedCap) speed = Math.max(speedCap, Math.min(speed, state.speed - blowOff * dt));
  speed = Math.max(speed, config.reverseSpeed);

  const steerInput = step.controls.steerAxis ?? ((step.controls.left ? 1 : 0) + (step.controls.right ? -1 : 0));
  const steer = lerp(state.steer, steerInput, 1 - Math.exp(-config.steeringResponse * dt));
  const speedRatio = clamp(Math.abs(speed) / speedCap, 0, 1);
  const speedTurnFactor = lerp(config.lowSpeedTurnFactor, 1, clamp(Math.abs(speed) / 10, 0, 1));
  const highSpeedTurnFactor = lerp(1, config.highSpeedSteerFactor, speedRatio);
  // A partial stick sweep should move the tail as soon as it charges.
  // Enter above the thumb's neutral zone; once committed, lighter pressure
  // feathers the same slide without repeatedly dropping and re-entering it.
  const held = !!step.drifting && speed > 12;
  const continuing = state.drift * steer > 0 && Math.abs(state.drift) > 0.08;
  const sliding = held && Math.abs(steer) >= (continuing ? 0.2 : 0.3);
  const targetDrift = sliding
    ? 0.24 * Math.sign(steer) + 0.76 * steer
    : Math.abs(steer) > 0.55 && speedRatio > 0.42 ? steer : 0;
  const correcting = targetDrift * state.drift < 0;
  const driftRate = correcting ? 1.5 * config.driftReleaseSpeed
    : targetDrift === 0 ? config.driftReleaseSpeed : config.driftBuildSpeed;
  const drift = lerp(state.drift, targetDrift, 1 - Math.exp(-driftRate * dt));
  const speedDirection = Math.sign(speed || 1);
  const yawRate = steer
    * config.turnRate
    * speedTurnFactor
    * highSpeedTurnFactor
    * (1 + (steer * drift > 0 ? Math.abs(drift) * config.driftTurnBonus : 0));
  const heading = state.heading + yawRate * speedDirection * dt;

  return {
    speed,
    heading,
    steer,
    drift,
  };
}

// Walls. A wall costs speed and a little space, and nothing else. The nose stays
// where the player points it: the kart slides along with it, however steep it
// drives in, and never comes to a stop as long as the throttle is held.
/** Half the size of a kart as a wall feels it. */
const half = { width: 1.08, length: 1.42 };
/** Slowest slide along a wall, in m/s. */
export const wallCrawl = 8;
/** Room a kart needs between its middle and a wall it drives into at this
 * angle, 0 alongside to a quarter turn head on. */
export const wallBerth = (into: number) =>
  Math.max(half.width, half.width * Math.cos(into) + half.length * Math.sin(into));
const degree = Math.PI / 180;
/** How bad it is to meet a wall at this angle, 0 for a brush to 1 for a crash.
 * Between houses a kart touches a wall now and then, and that is part of the
 * game. So the angle counts, and speed only makes a crash of a slow bump. */
export function wallForce(into: number, speed: number): number {
  const u = clamp((into - 13 * degree) / (37 * degree), 0, 1);
  return u * u * (3 - 2 * u) * clamp((speed * Math.sin(into)) / 9, 0, 1);
}
/** Which way along a wall a kart slides, 1 forwards and -1 backwards. `lean` is
 * the cosine between its nose and the wall, `last` the way it slid a step ago.
 * Straight against a curved wall the nose leans one way and then the other. So
 * it keeps its way until it clearly points the other one, or it would tremble
 * on the spot for ever. */
export function wallWay(lean: number, last: number): number {
  return last && lean * last > -0.5 ? last : lean < 0 ? -1 : 1;
}
/** Speed after one step against a wall. `fresh` is the moment of contact. */
export function wallSlide(speed: number, into: number, fresh: boolean, dt: number): number {
  const along = Math.cos(into),
    out = Math.sin(into);
  const crawl = Math.min(speed, wallCrawl);
  if (fresh) return Math.max(crawl, speed * Math.sqrt(along) * (1 - 0.42 * wallForce(into, speed)));
  // A brush barely slows a kart. Leaning on the wall wears it down to a crawl.
  const least = Math.max(crawl, speed * along ** 2);
  return Math.max(least, speed - (6 + 46 * out) * dt);
}
/** Speed at which it is thrown back from the wall, in m/s. */
export const wallBounce = (out: number) => clamp(0.34 * out, 0, 4.2);

/** Press the throttle while the count shows 1. Later is longer. Holding it from
 * earlier in the count is an ordinary start. */
export const launchWindow = 1;
/** Pushing off from a standstill. A boost at speed shoves twice as hard, which
 * would throw a kart straight into the row in front of it. */
export const launchShove = 30;
/** How well the start was timed, from 0 to 1. Negative if it was not. */
export function launchTiming(pressedAt: number): number {
  return pressedAt > 0 && pressedAt <= launchWindow ? 1 - pressedAt / launchWindow : -1;
}
export function launchBoost(pressedAt: number): number {
  const timing = launchTiming(pressedAt);
  return timing < 0 ? 0 : 0.4 + 0.9 * timing;
}

export function approach(current: number, target: number, up: number, down: number): number {
  return target > current ? Math.min(target, current + up) : Math.max(target, current - down);
}

function moveToward(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) {
    return target;
  }

  return current + Math.sign(target - current) * maxDelta;
}

function lerp(a: number, b: number, alpha: number): number {
  return a + (b - a) * alpha;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
