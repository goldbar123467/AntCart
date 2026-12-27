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
    speed = Math.max(speed, Math.min(step.surge ?? boostPull, state.speed + boostShove * dt));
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

/** Share of the painted edge strip under the wheels. Drag used to start 5.5 m
 * from the centre, in the middle of a clean lane with nothing to see there. */
export function shoulder(lateral: number, halfWidth: number): number {
  return clamp((Math.abs(lateral) - (halfWidth - 2.6)) / 1.4, 0, 1);
}

/** How hard the kart met a wall, from 0 for a brush to 1 for driving into it.
 * `out` is the speed straight at the wall in m/s. */
export function wallForce(out: number): number {
  return clamp((out - 2.4) / 8, 0, 1);
}

/** Share of speed left after a wall. A brush used to cost as much as a crash. */
export function wallKeep(force: number, narrow: boolean): number {
  return narrow ? 0.8 - 0.36 * force : 0.93 - 0.33 * force;
}

/** Press the throttle while the count shows 1. Later is longer. Holding it from
 * earlier in the count is an ordinary start. */
export const launchWindow = 0.82;
export function launchBoost(pressedAt: number): number {
  if (!(pressedAt > 0) || pressedAt > launchWindow) return 0;
  return 0.15 + 0.35 * (1 - pressedAt / launchWindow);
}

/** How rivals keep a race together. All distances are in metres. */
export interface Pack {
  /** Share of its speed that a rival far in front gives up. */
  ease: number;
  /** Distance behind the player at which the quickest rival stops catching up. */
  chase: number;
  /** Extra distance for each slower rival, so that they arrive one by one. */
  spread: number;
}
/** The speed a rival aims for. `gap` is how far it is ahead of the player, `rank`
 * is 0 for the quickest and `pace` is how fast the player has been driving lately.
 * A driver who drifts well laps a third faster than any rival cruises, and used to
 * race alone from the first lap. Rivals now follow, at most 7% quicker than the
 * player drives, and stop catching up well short: only a mistake lets one past. */
export function packSpeed(cruise: number, gap: number, rank: number, pack: Pack, pace: number): number {
  if (gap > 0) return cruise * (1 - pack.ease * clamp((gap - 35) / 165, 0, 1));
  const far = clamp((-gap - pack.chase - rank * pack.spread) / 30, 0, 1);
  return cruise + Math.max(0, pace * 1.07 - cruise) * far;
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
