/** Route-relative motion. Distances are metres, time seconds, angles radians. */
export type FlightMode = "road" | "air" | "water";
export type Landing = "none" | "clean" | "hard";

export interface FlightInput {
  mode: FlightMode;
  /** 0 at the mouth of a volume, 1 at the far lip. */
  progress: number;
  length: number;
  /** Absolute baseline, including the ramp arc and any alternate landing deck. */
  floor: number;
  speed: number;
  /** -1 pulls up, +1 dives. */
  pitch: number;
  steer: number;
  updraft?: boolean;
  jump?: boolean;
  drift?: boolean;
  /** Accepted for callers that also track the far deck. Already included in floor. */
  landingHeight?: number;
}

export interface FlightState {
  mode: FlightMode;
  height: number;
  lift: number;
  velocityY: number;
  pitch: number;
  bank: number;
  wing: number;
  prop: number;
  turnScale: number;
  gripScale: number;
  driftScale: number;
  /** Add to horizontal speed once this tick. */
  speedDelta: number;
  /** Add to the normal horizontal speed limit before the next arcade step. */
  speedCapDelta: number;
  /** Touchdown notifications last one simulation tick. */
  landing: Landing;
  landed: boolean;
  boost: number;
  // Internal integrator state. Keep isolated per racer, including AI.
  clock: number;
  clearance: number;
  thermal: number;
  jumping: boolean;
  jumpHeld: boolean;
  updraftHeld: boolean;
  touchedDown: boolean;
}

export function createFlightState(): FlightState {
  return {
    mode: "road", height: 0, lift: 0, velocityY: 0, pitch: 0, bank: 0, wing: 0, prop: 0,
    turnScale: 1, gripScale: 1, driftScale: 1, speedDelta: 0, speedCapDelta: 0,
    landing: "none", landed: false, boost: 0, clock: 0, clearance: 0, thermal: 0,
    jumping: false, jumpHeld: false, updraftHeld: false, touchedDown: false,
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const damp = (value: number, target: number, rate: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-rate * dt));

function actuator(value: number, active: boolean, dt: number, duration: number): number {
  const next = value + (active ? dt : -dt) / duration;
  return next >= 1 - 1e-8 ? 1 : next <= 1e-8 ? 0 : next;
}

function touchdown(s: FlightState, speed: number): void {
  s.landed = true;
  s.touchedDown = true;
  // A wing level with the road carries speed out of the glide. This test uses
  // actual attitude at contact, so a last-frame release cannot fake a flare.
  const clean = Math.abs(s.pitch) < 0.229 && Math.abs(s.bank) < 0.46 && speed > 9;
  s.landing = clean ? "clean" : "hard";
  if (clean) s.boost = 0.62;
  else s.speedDelta -= Math.max(0, speed) * 0.14;
  s.clearance = s.lift = s.velocityY = s.thermal = 0;
}

function glide(s: FlightState, dt: number, input: FlightInput): void {
  const speed = Math.max(0, input.speed);
  const command = clamp(input.pitch, -1, 1);
  s.pitch = damp(s.pitch, -0.398 * command, 6.9, dt);
  s.bank = damp(s.bank, 0.596 * clamp(input.steer, -1, 1), 9.8, dt);

  // Along the flight path, gravity accelerates a dive and opposes a climb.
  // A bounded trim offset lets the arcade speed limiter carry that exchange.
  const previous = s.speedCapDelta;
  const gravity = 9.81;
  const axial = -gravity * Math.sin(s.pitch) - 0.71 * s.bank ** 2 - 0.59 * previous;
  s.speedCapDelta = clamp(previous + dt * axial, -5.7, 5.7);
  s.speedDelta += s.speedCapDelta - previous;

  // The map supplies the large ballistic arc. Integrate only the deviation
  // from it, using speed-squared dynamic pressure, projected lift while banked
  // and a damped restoring force towards a stable arcade trim height.
  if (input.updraft && !s.updraftHeld) {
    s.velocityY += 7.45;
    s.thermal = 3.53;
  }
  s.thermal *= Math.exp(-0.128 * dt);
  const pressure = clamp((speed / 32) ** 2, 0.28, 1.97);
  const trim = pressure * (1.25 + 7.85 * s.pitch) * Math.cos(s.bank);
  const lift = Math.max(0, trim * s.wing) + s.thermal;
  s.velocityY += ((lift - s.clearance) * 17.3 - 7.15 * s.velocityY) * dt;
  s.clearance = Math.max(0, s.clearance + s.velocityY * dt);

  // Flare onto the specific deck chosen by the route. Shortening the approach
  // with speed leaves a comparable amount of time to converge on every ramp.
  const remaining = Math.max(0, 1 - input.progress) * Math.max(input.length, 1);
  const fraction = clamp(remaining / clamp(speed * 0.74, 14, 31), 0, 1);
  s.lift = s.clearance * fraction * fraction * (3 - 2 * fraction);
}

function suspension(s: FlightState, dt: number, input: FlightInput): void {
  const wet = input.mode === "water";
  const floatHeight = wet ? 0.116 + 0.042 * Math.sin(s.clock * 3.73) : 0;
  const lean = wet ? (input.drift ? 0.147 : 0.073) * clamp(input.steer, -1, 1) : 0;
  s.bank = damp(s.bank, lean, wet ? 4.2 : 14, dt);
  if (input.jump && !s.jumpHeld && !s.jumping) {
    s.jumping = true;
    s.velocityY = wet ? 4.68 : 3.97;
  }
  if (s.jumping) {
    s.velocityY -= (wet ? 7.17 : 12.65) * dt;
    s.lift += s.velocityY * dt;
    if (s.lift <= floatHeight && s.velocityY < 0) {
      s.jumping = false;
      s.lift = floatHeight;
      s.velocityY = 0;
    }
  } else if (wet || s.lift > 0) {
    const stiffness = wet ? 40 : 154;
    s.velocityY += (stiffness * (floatHeight - s.lift) - (wet ? 7.5 : 21) * s.velocityY) * dt;
    s.lift = Math.max(0, s.lift + s.velocityY * dt);
    if (!wet && s.lift < 0.0001) s.lift = s.velocityY = 0;
  }
  const pitch = s.jumping ? 0.047 * s.velocityY : wet ? 0.024 * Math.sin(s.clock * 3.73) : 0;
  s.pitch = damp(s.pitch, pitch, wet ? 5.8 : 14, dt);
}

function advance(s: FlightState, dt: number, input: FlightInput): void {
  const air = input.mode === "air";
  const wet = input.mode === "water";
  if (input.mode !== s.mode) {
    if (s.mode === "air" && !s.touchedDown) touchdown(s, input.speed);
    s.mode = input.mode;
    s.clock = 0;
    s.speedCapDelta = 0;
    if (air) {
      s.touchedDown = false;
      s.jumping = false;
      s.clearance = s.lift;
      s.thermal = 0;
      s.velocityY = Math.max(0, s.velocityY);
    }
  }
  s.clock += dt;
  if (air && !s.touchedDown && input.progress >= 1) touchdown(s, input.speed);
  const flying = air && !s.touchedDown;
  s.wing = actuator(s.wing, flying, dt, 0.25);
  s.prop = actuator(s.prop, wet, dt, wet ? 0.1 : 0.15);
  s.turnScale = flying ? 1.23 : wet ? 0.89 : 1;
  s.gripScale = flying ? 1.16 : wet ? 0.56 : 1;
  s.driftScale = flying ? 0 : wet ? 1.46 : 1;
  if (flying) glide(s, dt, input);
  else suspension(s, dt, input);
  s.jumpHeld = !!input.jump;
  s.updraftHeld = flying && !!input.updraft;
  s.height = input.floor + s.lift;
}

/** Deterministic, mutating simulation with no renderer, input device or clock dependencies. */
export function updateFlight(s: FlightState, dt: number, input: FlightInput): void {
  s.landed = false;
  s.landing = "none";
  s.boost = s.speedDelta = 0;
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  const steps = Math.ceil(dt * 120);
  for (let i = 0; i < steps; ++i) advance(s, dt / steps, input);
}
