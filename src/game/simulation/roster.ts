import { DEFAULT_ARCADE_KART_CONFIG as base } from "../arcadeKart";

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
  { id: "tokyo", name: "Midnight Tokyo", tag: "Back alley", width: 24 },
  { id: "roof", name: "Neon Rooftop", tag: "Skybridge", width: 26 },
  { id: "metro", name: "Metro Driftway", tag: "Flood canal", width: 28 },
  { id: "yuzu", name: "Yuzu Breakwater", tag: "Soda docks", width: 26 },
  { id: "onsen", name: "Koi Kiln Springs", tag: "Hot springs", width: 25 },
  { id: "press", name: "Misprint Mile", tag: "Printworks", width: 24 },
  { id: "ice", name: "Syrup Avalanche", tag: "Ice mill", width: 26 },
  { id: "loom", name: "Spindle Riot", tag: "Kite festival", width: 26 },
  { id: "tilt", name: "Riptide Tilt", tag: "Pinball pool", width: 28 },
  { id: "maki", name: "Maki Switch", tag: "Sushi rail", width: 26 },
] as const;
export type Build = { driver: number; kart: number };
export function loadBuild(params: URLSearchParams): Build {
  const index = (id: string, n: number) => {
    const i = Number(params.get(id));
    return Number.isInteger(i) && i >= 0 && i < n ? i : 0;
  };
  return { driver: index("driver", drivers.length), kart: index("kart", chassis.length) };
}
export function tune({ driver, kart }: Build) {
  const d = drivers[driver],
    c = chassis[kart];
  const turnRate = c.turn + d.turn;
  return {
    ...base,
    maxSpeed: c.speed + d.speed,
    boostSpeed: c.speed + d.speed + 14,
    acceleration: c.accel + d.accel,
    turnRate,
    driftTurnBonus: base.driftTurnBonus + (turnRate - base.turnRate) * 0.49,
    mass: c.mass + d.mass,
  };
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
