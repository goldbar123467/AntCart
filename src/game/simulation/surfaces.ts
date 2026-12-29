import { createFlightState, updateFlight, type FlightMode } from "./flight";

export interface SurfacePlan {
  flight: { ramp: number; start: number; end: number };
  water: { start: number; end: number; surface: number; exitRamp: number };
  rings: { distance: number; lane: number; height: number; radius: number }[];
  /** `raised: false` is a leap without a second deck above its landing. */
  highLanding: { lane: number; halfWidth: number; end: number; raised?: boolean };
  /** Stretches of missing road, on the main deck or on a branch. The floor
   * already follows the arc across. */
  voids?: { start: number; end: number; service: boolean }[];
  /** Ramps in the road. See `Kicker` in the course types. */
  kickers?: readonly { at: number; lane: number; half: number; up: number; laps?: readonly number[] }[];
}
/** Length of a kicker, and its height at the lip for a given throw. */
export const kickerLength = 5;
export const kickerHeight = (up: number) => 0.16 * up;
/** How far a kicker lifts the road here. */
export function kickerRise(plan: SurfacePlan, d: number, lane: number, lap: number) {
  for (const k of plan.kickers ?? []) {
    const u = (d - k.at) / kickerLength + 1;
    if (u > 0 && u <= 1 && Math.abs(lane - k.lane) < k.half + 0.4 && (!k.laps || k.laps.includes(lap + 1)))
      return kickerHeight(k.up) * u * u;
  }
  return 0;
}
export interface RouteData {
  trackId: string;
  length: number;
  width: number;
  surfaces: SurfacePlan;
  GLIDER_RAMP: { start: number; takeoff: number; landing: number }[];
  UPDRAFT_RING: { distance: number }[];
  WATER_VOLUME: { start: number; end: number }[];
}
export function readSurfaces(data: RouteData, name: string, length: number, width: number) {
  const { flight, water, rings, highLanding } = data.surfaces;
  const launch = data.GLIDER_RAMP[0],
    pool = data.WATER_VOLUME[0];
  if (
    data.trackId !== name ||
    Math.abs(length - data.length) > 0.01 ||
    width !== data.width ||
    !(
      launch?.takeoff === flight.start &&
      launch.start === flight.ramp &&
      launch.landing === flight.end &&
      flight.ramp < flight.start &&
      flight.start < flight.end &&
      flight.end < highLanding.end &&
      water.start === pool?.start &&
      water.end === pool.end &&
      water.start < water.exitRamp &&
      water.exitRamp < water.end &&
      (water.end < flight.ramp || water.start > highLanding.end) &&
      rings.length >= 2 &&
      rings.length === data.UPDRAFT_RING.length &&
      rings.every(
        (r, i) =>
          r.distance === data.UPDRAFT_RING[i].distance &&
          r.distance > flight.start &&
          r.distance < flight.end &&
          r.radius > 0,
      )
    )
  )
    throw new Error("Map and surface triggers do not match for " + name);
  return data.surfaces;
}
export function ease(a: number, b: number, t: number) {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
export function newTraversal() {
  return {
    motion: createFlightState(),
    d: -1,
    progress: 0,
    mode: "road" as FlightMode,
    upper: false,
    decision: false,
    lane: 0,
    lap: 0,
    /** Upward throw of a ramp whose lip was just crossed. */
    kick: 0,
    service: false,
    tookRing: false,
    rings: 0,
    exit: false,
    boost: 0,
    approach: false,
    depth: 0,
    landed: "none",
    landedAt: 0,
    landings: 0,
    clean: 0,
    flights: 0,
    dips: 0,
    exits: 0,
    launch: false,
    splash: false,
    emerge: false,
    airSpeed: 0,
    clearance: 0,
    upperCount: 0,
    hopQueued: false,
    floor: NaN,
    climb: 0,
    /** Seconds off the ground since the road fell away, and on touchdown the
     * whole flight for one step. */
    hang: 0,
    touch: 0,
    /** Speed at which the road is getting away from the wheels. */
    loose: 0,
    /** Vertical speed in the world while off the ground, NaN on it. */
    rise: NaN,
  };
}
export type Traversal = ReturnType<typeof newTraversal>;

// The route selector and live flight director share the same thresholds.
export function highApproach(
  lane: number,
  lift: number,
  rings: number,
  deck: SurfacePlan["highLanding"],
) {
  if (lane < deck.lane - deck.halfWidth) return "right";
  if (lane > deck.lane + deck.halfWidth) return "left";
  if (lift < 2.55 && !(rings > 0 && lift > 1.1)) return "climb";
  return "aligned";
}

// Use along-track intervals and local lanes, not world-space AABBs at overpasses.
// The AABBs enclose curved volumes and would also catch racers on another deck.
export function chooseSurface(
  s: Traversal,
  plan: SurfacePlan,
  d: number,
  lane: number,
  service: boolean,
  forward: boolean,
) {
  const { flight, water, highLanding, rings } = plan;
  const prev = s.d,
    was = s.motion.mode;
  s.d = d;
  s.lane = lane;
  s.service = service;
  s.mode =
    !service && d >= flight.start && d < flight.end
      ? "air"
      : !service && d >= water.start && d < water.end
        ? "water"
        : "road";
  s.kick = 0;
  if (!service && forward && s.motion.lift < 0.4)
    for (const k of plan.kickers ?? [])
      if (prev < k.at && d >= k.at && d - prev < 8 && Math.abs(lane - k.lane) < k.half + 0.4 && (!k.laps || k.laps.includes(s.lap + 1)))
        s.kick = k.up;
  const interval = s.mode === "air" ? flight : water;
  s.progress = s.mode === "road" ? 0 : (d - interval.start) / (interval.end - interval.start);
  s.approach = !service && d >= flight.ramp && d < flight.start;
  s.launch = was !== "air" && s.mode === "air";
  s.splash = was !== "water" && s.mode === "water";
  s.emerge = was === "water" && s.mode !== "water";
  s.exit = s.mode === "water" && forward && prev < water.exitRamp && d >= water.exitRamp;
  if (s.splash) s.dips++;
  if (s.emerge) s.exits++;
  if (s.launch) {
    s.flights++;
    s.rings = 0;
    s.decision = false;
    s.upper = false;
  }
  s.tookRing = false;
  if (s.mode === "air") {
    for (const r of rings) {
      if (
        prev < r.distance &&
        d >= r.distance &&
        Math.hypot(lane - r.lane, s.motion.height + 1 - r.height) < r.radius
      ) {
        s.rings++;
        s.tookRing = true;
      }
    }
    // Reserve the fast deck before the last third of the glide. Ease into
    // the dedicated corridor rather than snapping five metres on contact.
    if (highLanding.raised !== false && !s.decision && s.progress >= 0.69) {
      s.decision = true;
      s.upper = highApproach(lane, s.motion.lift, s.rings, highLanding) === "aligned";
      if (s.upper) s.upperCount++;
    }
  }
  if (d >= highLanding.end || d < flight.start || service) {
    s.upper = false;
    s.decision = false;
  }
}
export function upperHeight(s: Traversal, { flight, highLanding }: SurfacePlan, d: number) {
  if (!s.upper) return 0;
  const len = flight.end - flight.start;
  return (
    5.2 * ease(flight.start + len * 0.69, flight.end, d) * (1 - ease(flight.end + 24, highLanding.end, d))
  );
}
// As the barrier ends, either deck can expose a racing line several lanes
// away in just 5 m. Feed that line back at a bounded lateral speed.
export function mergeRivalLane(previous: number, desired: number, dt: number) {
  const step = dt * 10;
  return previous + Math.max(-step, Math.min(step, desired - previous));
}

export function landingBounds(s: Traversal, { flight, highLanding }: SurfacePlan, min: number, max: number) {
  const d = s.d;
  if (highLanding.raised !== false && d >= flight.start && d < highLanding.end) {
    const w =
      ease(flight.start + 0.69 * (flight.end - flight.start), flight.end - 2, d) *
      (1 - ease(highLanding.end - 5, highLanding.end, d));
    const { lane, halfWidth } = highLanding;
    if (s.upper) {
      min += w * (lane - halfWidth + 1 - min);
      max += w * (lane + halfWidth - 1 - max);
    } else max += w * (lane - halfWidth - 1.25 - max);
  }
  return { min, max };
}

/** Downward pull on a kart in the air, as `updateFlight` applies it to a hop. */
const crestPull = 12.65;
export function moveOnSurface(
  s: Traversal,
  plan: SurfacePlan,
  dt: number,
  base: number,
  speed: number,
  steer: number,
  pitch: number,
  drift: boolean,
) {
  const { flight, water } = plan;
  const h = upperHeight(s, plan, s.d) + (s.service ? 0 : kickerRise(plan, s.d, s.lane, s.lap));
  const section = s.mode === "air" ? flight : water;
  const m = s.motion;
  s.boost = Math.max(0, s.boost - dt);
  // The ramp out of the water climbs at 20 m/s and ends in a flat road. The
  // kart stopped dead against thin air there. Now it pops over the lip.
  if (s.emerge && s.climb > 6) {
    m.jumping = true;
    m.velocityY = Math.max(m.velocityY, Math.min(4.6, s.climb * 0.24));
  }
  // Over a crest the road drops away faster than the kart can fall. From then
  // on it flies freely, so every change of the floor's own vertical speed
  // counts against or for the gap between them.
  const climb = s.floor === s.floor ? (base + h - s.floor) / dt : 0;
  const fallen = s.climb - climb;
  s.climb = climb;
  s.floor = base + h;
  s.touch = 0;
  const sailing = plan.voids?.some((v) => v.service === s.service && s.d > v.start - 1 && s.d < v.end + 1.5);
  if (sailing) s.hang += dt;
  else if (s.mode === "road" && !s.emerge && m.mode === "road") {
    if (!m.jumping) {
      s.rise = NaN;
      // Seams and changes of lane on a bank jolt the floor for a step or two.
      // Wait for a real difference in speed before letting go of the road.
      s.loose = Math.max(0, s.loose + fallen - crestPull * dt);
      const thrown = s.kick > 0 && speed > 7;
      if (thrown || (s.loose > 0.9 && fallen < 8 && speed > 9)) {
        m.jumping = true;
        s.rise = thrown ? s.kick : Math.min(8.5, climb + s.loose);
        s.hang = dt;
        s.loose = 0;
      }
    } else if (s.rise !== s.rise) s.rise = m.velocityY + climb + fallen;
    if (m.jumping) {
      // Fly in world space. The hop below works in heights above the floor.
      m.velocityY = s.rise - climb;
      s.rise -= crestPull * dt;
    }
  } else s.loose = 0;
  // The splash already threw the kart up. Don't count the lip twice.
  if (s.emerge) s.climb = 0;
  updateFlight(m, dt, {
    mode: s.mode,
    progress: s.progress,
    length: section.end - section.start,
    floor: base + h,
    speed,
    steer,
    pitch,
    updraft: s.tookRing,
    jump: s.hopQueued || s.exit,
    drift,
  });
  s.hopQueued = false;
  if (!sailing && m.jumping && s.hang > 0) s.hang += dt;
  else if (!sailing && s.hang > 0) {
    s.touch = s.hang;
    s.hang = 0;
  }
  if (m.landed) {
    s.landed = m.landing;
    s.landedAt = s.d;
    s.landings++;
    if (m.landing === "clean") s.clean++;
    s.boost = Math.max(s.boost, m.boost, s.upper && m.landing === "clean" ? 1.65 : 0);
  }
  if (s.exit) s.boost = Math.max(s.boost, 1.15);
  s.depth = s.mode === "water" ? Math.max(0, water.surface - m.height) : 0;
  s.clearance = m.height - (base + h);
}
