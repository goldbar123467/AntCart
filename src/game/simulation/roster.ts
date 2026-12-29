import { DEFAULT_ARCADE_KART_CONFIG as base } from "../arcadeKart";
import { loadLoadout, traitsOf, type Loadout } from "../kartParts";

export const drivers = [
  { name: "Vex", role: "All-round", speed: 0, accel: 0, turn: 0, mass: 0 },
  { name: "Bruiser", role: "Soldier", speed: -0.5, accel: -0.4, turn: -0.04, mass: 16 },
  { name: "Phantom", role: "Scout", speed: 1.4, accel: 0.5, turn: -0.05, mass: -7 },
  { name: "Rebel", role: "Fire ant", speed: -0.3, accel: 0.2, turn: 0.13, mass: -2 },
] as const;
export const chassis = [
  { name: "Razor GT", speed: 28, accel: 13.5, turn: 1.72, mass: 95 },
  { name: "Tape Deck 90", speed: 28.8, accel: 12.8, turn: 1.92, mass: 102 },
  { name: "Flint Trike", speed: 31, accel: 15.8, turn: 1.57, mass: 79 },
  { name: "Clip Rail", speed: 26.9, accel: 17.8, turn: 1.78, mass: 112 },
  { name: "Staple Jaw", speed: 30, accel: 11.6, turn: 1.5, mass: 143 },
] as const;
export const circuits = [
  { id: "tokyo", name: "Midnight Tokyo", tag: "Back alley" },
  { id: "roof", name: "Neon Rooftop", tag: "Skybridge" },
  { id: "metro", name: "Metro Driftway", tag: "Flood canal" },
  { id: "yuzu", name: "Yuzu Breakwater", tag: "Soda docks" },
  { id: "onsen", name: "Koi Kiln Springs", tag: "Hot springs" },
  { id: "press", name: "Misprint Mile", tag: "Printworks" },
  { id: "ice", name: "Syrup Avalanche", tag: "Ice mill" },
  { id: "loom", name: "Spindle Riot", tag: "Kite festival" },
  { id: "tilt", name: "Riptide Tilt", tag: "Pinball pool" },
  { id: "maki", name: "Maki Switch", tag: "Sushi rail" },
] as const;
export type Build = {
  driver: number;
  kart: number;
  /** The parts it wears. Without them a build drives as the chassis was made. */
  gear?: Loadout;
};
export function loadBuild(params: URLSearchParams): Build {
  const index = (id: string, n: number) => {
    const i = Number(params.get(id));
    return Number.isInteger(i) && i >= 0 && i < n ? i : 0;
  };
  const build: Build = { driver: index("driver", drivers.length), kart: index("kart", chassis.length) };
  // Parts are what the player owns now and not a part of the entry. Cups, tapes
  // and links copy builds around, and must not carry an old set of parts along.
  return Object.defineProperty(build, "gear", { value: loadLoadout(build.kart), enumerable: false });
}
export function tune({ driver, kart, gear }: Build) {
  const d = drivers[driver],
    c = chassis[kart];
  const part = gear ? traitsOf(kart, gear) : { speed: 0, accel: 0, turn: 0, mass: 0, boost: 0, drift: 0 };
  const turnRate = c.turn + d.turn + part.turn;
  const maxSpeed = c.speed + d.speed + part.speed;
  return {
    ...base,
    maxSpeed,
    boostSpeed: maxSpeed + 14 + part.boost,
    acceleration: c.accel + d.accel + part.accel,
    turnRate,
    driftTurnBonus: base.driftTurnBonus + (turnRate - base.turnRate) * 0.49 + part.drift,
    mass: c.mass + d.mass + part.mass,
  };
}
/** The same numbers as an RPG shows them. `points` runs from 0 to 100 and fills
 * the bar. One point is about the smallest difference a part makes. */
export function traitBars(spec: ReturnType<typeof tune>) {
  const over = spec.boostSpeed - spec.maxSpeed;
  const points = (value: number, from: number, to: number) =>
    Math.min(100, Math.max(0, (100 * (value - from)) / (to - from)));
  return [
    { trait: "speed", name: "Speed", points: points(spec.maxSpeed, 21, 33) },
    { trait: "accel", name: "Accel", points: points(spec.acceleration, 7, 19) },
    { trait: "turn", name: "Handling", points: points(spec.turnRate, 1.16, 2.11) },
    { trait: "drift", name: "Drift", points: points(spec.driftTurnBonus, 0, 0.4) },
    { trait: "boost", name: "Boost", points: points(over, 7, 19) },
    { trait: "mass", name: "Weight", points: points(spec.mass, 0, 162) },
  ] as const;
}
// A rotated walk through coprime roster sizes covers all twenty pairs.
// Starting next to the player guarantees variety even in an eight-kart race.
export function grid(player: Build, rng = Math.random): Build[] {
  const stepD = rng() < 0.5 ? 1 : 3,
    stepK = 1 + Math.floor(rng() * 4);
  const list = Array.from({ length: 7 }, (_, i) => ({
    driver: (player.driver + (i + 1) * stepD) % drivers.length,
    kart: (player.kart + (i + 1) * stepK) % chassis.length,
  }));
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
