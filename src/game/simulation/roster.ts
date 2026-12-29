import { DEFAULT_ARCADE_KART_CONFIG as base } from "../arcadeKart";
import { kartsOut, loadLoadout, traitsOf, type Loadout } from "../kartParts";

/** `line` is what Tick says about them in the garage. */
export const drivers = [
  { name: "Vex", role: "All-round", speed: 0, accel: 0, turn: 0, mass: 0,
    line: "The eyes at the back are closed. One does not stare at those behind." },
  { name: "Bruiser", role: "Soldier", speed: -0.5, accel: -0.4, turn: -0.04, mass: 16,
    line: "The eyes at the back are false. The disappointment in them is real." },
  { name: "Phantom", role: "Scout", speed: 1.4, accel: 0.5, turn: -0.05, mass: -7,
    line: "Always early, and very reasonably priced. We do not discuss returns." },
  { name: "Rebel", role: "Fire ant", speed: -0.3, accel: 0.2, turn: 0.13, mass: -2,
    line: "That is a washing-up brush. It was for a protest. Do mind the wet end." },
] as const;
/** In the order of chassisIds in kartParts.ts. `tag` is the word in the
 * garage and `line` what Tick says. A new kart needs a row here, its id at the end
 * of that list, its sockets in kartSockets.json, a GLB in karts.ts and an icon in
 * stamps.ts. Everything else counts for itself. */
export const chassis = [
  { name: "Razor GT", tag: "Balanced",
    speed: 28, accel: 13.5, turn: 1.72, mass: 95,
    line: "One careful owner. We hope." },
  { name: "Tape Deck 90", tag: "Drift",
    speed: 28.8, accel: 12.8, turn: 1.92, mass: 102,
    line: "It only plays break-up songs. Bring a handkerchief, or a friend." },
  { name: "Flint Trike", tag: "Speed",
    speed: 31, accel: 15.8, turn: 1.57, mass: 79,
    line: "Banned in four tunnels. We have written to all of them." },
  { name: "Clip Rail", tag: "Launch",
    speed: 26.9, accel: 17.8, turn: 1.78, mass: 112,
    line: "Stolen from work. So was the driver's youth. Only one of them was reported." },
  { name: "Staple Jaw", tag: "Weight",
    speed: 30, accel: 11.6, turn: 1.5, mass: 143,
    line: "HR has been informed. HR has asked not to be involved." },
  // Nothing is faster on a straight. Everything pushes it about.
  { name: "Rug Pull", tag: "Volatile",
    speed: 31.4, accel: 9.8, turn: 1.52, mass: 62,
    line: "Worth a flat in 2021, worth a kart now. The landlord has asked for neither." },
  // Gets away like toast, needs a moment to think about bends.
  { name: "Smart Toaster", tag: "Launch",
    speed: 29.6, accel: 14.4, turn: 1.6, mass: 88,
    line: "Needs an update before it brakes. Toast is included in the premium plan." },
  // Shoves everybody aside. It has been told to stay where it is.
  { name: "Wheel Clamp", tag: "Unstoppable",
    speed: 29.6, accel: 11, turn: 1.47, mass: 158,
    line: "The fine is still unpaid. It moves anyway. We are all very proud." },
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
    { trait: "speed", name: "Speed", points: points(spec.maxSpeed, 22, 34) },
    { trait: "accel", name: "Accel", points: points(spec.acceleration, 7, 19) },
    { trait: "turn", name: "Handling", points: points(spec.turnRate, 1.16, 2.11) },
    { trait: "drift", name: "Drift", points: points(spec.driftTurnBonus, 0, 0.4) },
    { trait: "boost", name: "Boost", points: points(over, 7, 19) },
    { trait: "mass", name: "Weight", points: points(spec.mass, 0, 162) },
  ] as const;
}
/** Cups and stories remember how many karts there were when they began, because
 * the same seed has to bring the same rivals back. Saves without it have five. */
const firstRoster = 5;
export const rosterOf = (karts: unknown): number =>
  Number.isInteger(karts) && (karts as number) >= firstRoster && (karts as number) <= chassis.length ? (karts as number) : firstRoster;

/** Seven rivals. No two racers on a grid share both driver and kart, and as many
 * karts turn up as there is room for. */
export function grid(player: Build, rng = Math.random, karts = kartsOut()): Build[] {
  const stepD = rng() < 0.5 ? 1 : 3;
  const seats: number[] = [];
  if (karts === firstRoster) {
    // Walking on by a fixed step reaches all twenty pairs, since four drivers and
    // five karts have no common divisor. Old seeds depend on this order.
    const stepK = 1 + Math.floor(rng() * 4);
    for (let i = 1; i <= 7; i++) seats.push((player.kart + i * stepK) % karts);
  } else {
    // Everybody else's kart once, in any order. If that leaves seats free, some
    // come again, and by then the driver has moved on.
    const others = Array.from({ length: karts }, (_, kart) => kart).filter((kart) => kart !== player.kart);
    shuffle(others, rng);
    for (let i = 0; i < 7; i++) seats.push(others[i % others.length]);
  }
  return shuffle(seats.map((kart, i) => ({ driver: (player.driver + (i + 1) * stepD) % drivers.length, kart })), rng);
}
function shuffle<X>(list: X[], rng: () => number): X[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
