import { createFlightState, updateFlight, type FlightMode } from "./flight";

export interface SurfacePlan {
  flight: { ramp: number; start: number; end: number };
  water: { start: number; end: number; surface: number; exitRamp: number };
  rings: { distance: number; lane: number; height: number; radius: number }[];
  highLanding: { lane: number; halfWidth: number; end: number };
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
  s.mode =
    !service && d >= flight.start && d < flight.end
      ? "air"
      : !service && d >= water.start && d < water.end
        ? "water"
        : "road";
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
    if (!s.decision && s.progress >= 0.69) {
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

export function landingBounds(s: Traversal, { flight, highLanding }: SurfacePlan, edge: number) {
  const d = s.d;
  let min = -edge,
    max = edge;
  if (d >= flight.start && d < highLanding.end) {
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
  const h = upperHeight(s, plan, s.d);
  const section = s.mode === "air" ? flight : water;
  const m = s.motion;
  s.boost = Math.max(0, s.boost - dt);
  // The ramp out of the water climbs at 20 m/s and ends in a flat road. The
  // kart stopped dead against thin air there. Now it pops over the lip.
  if (s.emerge && s.climb > 6) {
    m.jumping = true;
    m.velocityY = Math.max(m.velocityY, Math.min(4.6, s.climb * 0.24));
  }
  s.climb = s.floor === s.floor ? (base + h - s.floor) / dt : 0;
  s.floor = base + h;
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
