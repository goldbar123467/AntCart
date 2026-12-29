// What a kart wears, and what that does to it. The owner wants this to feel like
// a role-playing game: any part fits any kart, and speed, acceleration, handling
// and weight move as you swap. `tune` in roster.ts adds the traits up, so the
// garage bars and the race always agree. Finish, number, decal and underglow are
// looks only.
//
// A loadout belongs to a chassis, so every kart keeps its own style. `null`
// means the part the chassis was built with. The shapes live in parts.glb as
// `Nose_fish`, `Wheels_button` and so on. The save is separate from the older
// inventory, which keeps working untouched.

import sockets from "../render/kartSockets.json";

export const slots = ["nose", "wheels", "engine", "exhaust", "tail", "topper"] as const;
export type Slot = (typeof slots)[number];
export const finishes = ["gloss", "matte", "metal", "pearl", "chrome", "glow"] as const;
export type Finish = (typeof finishes)[number];
export const chassisIds = ["razor", "tape", "flint", "clip", "jaw"] as const;

/** What docs/kart-parts.md says about each. Base parts come with the kart. */
export const partRarities = ["base", "common", "rare", "epic", "legendary", "exclusive"] as const;
export type PartRarity = (typeof partRarities)[number];

export interface KartPart {
  slot: Slot;
  id: string;
  rarity: PartRarity;
  name: string;
  /** What humans called it before the ants found it. */
  was: string;
  /** Tick hands it over. Extremely courteous about terrible things. */
  line: string;
  /** What it changes. Every part gives and takes, only base parts are neutral. */
  traits?: Traits;
}
/** In the units of roster.ts, on top of driver and chassis. */
export interface Traits {
  /** Top speed, m/s. */
  speed?: number;
  /** m/s². */
  accel?: number;
  /** How tight it turns, rad/s. */
  turn?: number;
  /** Who pushes whom. */
  mass?: number;
  /** How far above top speed a full boost reaches, m/s. */
  boost?: number;
  /** How much tighter a slide turns than steering alone. 0.18 on a stock Razor. */
  drift?: number;
}
export const traitNames = ["speed", "accel", "turn", "drift", "boost", "mass"] as const satisfies (keyof Traits)[];
/** The one list. The takeout boxes hand out these ids, so an id never changes.
 * Within a slot: base first, then by rarity. A new part needs its model
 * `Slot_id` in parts.glb and a row here, and shows up everywhere by itself. */
export const kartParts: readonly KartPart[] = [
  {
    slot: "nose", id: "guard", rarity: "base", name: "Close Shave", was: "The comb of a safety razor",
    line: "Do mind your fingers. And, if convenient, everybody else's.",
  },
  {
    slot: "nose", id: "peg", rarity: "common", name: "Peg Leg", was: "Two wooden clothes pegs",
    line: "Borrowed from a washing line. The trousers are still at large.",
    traits: { turn: 0.02, accel: -0.12 },
  },
  {
    slot: "nose", id: "teeth", rarity: "rare", name: "Bite Me", was: "Chattering teeth from a joke shop",
    line: "They do not bite, they negotiate. Please keep your ankles in.",
    traits: { turn: 0.03, boost: 0.24, accel: -0.24 },
  },
  {
    slot: "nose", id: "fish", rarity: "epic", name: "Soy Racer", was: "A soy sauce fish from a bento",
    line: "He gave everything for a bento. Kindly do not squeeze him.",
    traits: { turn: 0.04, drift: 0.025, accel: -0.36 },
  },
  {
    slot: "wheels", id: "blade", rarity: "base", name: "Double Edge", was: "Razor blades and hair ties",
    line: "Terribly sharp, I'm afraid. The road has been very brave about it.",
  },
  {
    slot: "wheels", id: "button", rarity: "common", name: "Loose Button", was: "Coat buttons, sewn on with red thread",
    line: "Somebody's best coat is open this winter. Do wave if you see them.",
    traits: { drift: 0.03, speed: -0.06 },
  },
  {
    slot: "wheels", id: "cap", rarity: "rare", name: "Last Orders", was: "Bottle caps from a beer hall",
    line: "The bar politely asked everybody to leave. These left first.",
    traits: { turn: 0.035, accel: 0.12, speed: -0.12 },
  },
  {
    slot: "wheels", id: "dice", rarity: "rare", name: "Dice With Death", was: "Two pairs of rounded dice",
    line: "Perfectly fair dice, I assure you. The house simply always wins.",
    traits: { boost: 0.84, drift: 0.016, turn: -0.015 },
  },
  {
    slot: "wheels", id: "doughnut", rarity: "epic", name: "Doughnut Touch Me", was: "Doughnuts, one of them bitten",
    line: "Somebody had a bite. HR would like a quiet word with them.",
    traits: { drift: 0.05, accel: 0.24, speed: -0.12 },
  },
  {
    slot: "wheels", id: "coin", rarity: "legendary", name: "Lucky Five", was: "Five yen coins with a hole",
    line: "Worth more than my flat. So is the pothole outside it.",
    traits: { speed: 0.24, boost: 0.6, mass: 5, turn: -0.02 },
  },
  {
    slot: "engine", id: "motor", rarity: "base", name: "Buzz Cut", was: "The copper motor of a hair clipper",
    line: "It still hums at necks. Please keep yours inside the vehicle.",
  },
  {
    slot: "engine", id: "lighter", rarity: "rare", name: "Hot Wheel", was: "A see-through lighter, half full",
    line: "Perfectly safe, the label said. We have since lost the label.",
    traits: { speed: 0.24, boost: 0.4, accel: -0.36 },
  },
  {
    slot: "engine", id: "espresso", rarity: "rare", name: "Third Coffee", was: "A stovetop espresso pot",
    line: "It has not slept since Tuesday. Overtime is voluntary, naturally.",
    traits: { accel: 0.6, turn: -0.015 },
  },
  {
    slot: "engine", id: "musicbox", rarity: "epic", name: "Lullaby", was: "The works of a music box",
    line: "It plays while you overtake. Crying is permitted, thank you.",
    traits: { accel: 0.72, drift: 0.02, speed: -0.12 },
  },
  {
    slot: "exhaust", id: "foam", rarity: "base", name: "Foam Party", was: "Nozzles of two shaving foam cans",
    line: "The driver behind you would like to say thank you for the shave.",
  },
  {
    slot: "exhaust", id: "pens", rarity: "common", name: "Four Colours", was: "The barrels of a four colour pen",
    line: "Blue for parking fines, red for the ones you ignored. How thoughtful.",
    traits: { accel: 0.3, speed: -0.06 },
  },
  {
    slot: "exhaust", id: "megaphone", rarity: "rare", name: "Hot Take", was: "A pair of megaphones",
    line: "Everybody is entitled to your opinion. I have turned it up for you.",
    traits: { boost: 0.84, accel: -0.18 },
  },
  {
    slot: "exhaust", id: "horn", rarity: "epic", name: "Birthday Boy", was: "Paper party blowers",
    line: "There was going to be a party. The landlord sends his regrets.",
    traits: { boost: 1.1, accel: 0.36, turn: -0.02 },
  },
  {
    slot: "exhaust", id: "whoopee", rarity: "legendary", name: "Whoopee", was: "A whoopee cushion, still full",
    line: "I do beg your pardon. That was the exhaust. It was not the exhaust.",
    traits: { boost: 1, accel: 0.48, speed: -0.12 },
  },
  {
    slot: "tail", id: "blade", rarity: "base", name: "Sharp End", was: "A razor blade, both edges taped",
    line: "Both edges taped, for safety. The tape is also rather sharp.",
  },
  {
    slot: "tail", id: "comb", rarity: "common", name: "Bad Hair Day", was: "A pocket comb with one tooth missing",
    line: "One tooth is missing. We respectfully did not ask.",
    traits: { speed: 0.12, turn: -0.01 },
  },
  {
    slot: "tail", id: "fan", rarity: "rare", name: "Matsuri", was: "A paper fan from a summer festival",
    line: "It cools whoever is behind you. One likes to be hospitable.",
    traits: { drift: 0.045, turn: 0.015, mass: -4, speed: -0.09 },
  },
  {
    slot: "tail", id: "receipt", rarity: "epic", name: "Receipt", was: "A very long till receipt",
    line: "One chewing gum, two metres of receipt. Kindly keep it for your records.",
    traits: { speed: 0.2, drift: 0.03, turn: -0.02 },
  },
  {
    slot: "topper", id: "flag", rarity: "base", name: "Lunch Flag", was: "The flag from a children's menu",
    line: "Under fives eat free. Over fives may be overtaken.",
  },
  {
    slot: "topper", id: "onigiri", rarity: "common", name: "Spare Lunch", was: "A rice ball on a cocktail stick",
    line: "Your lunch break is four seconds. I did ask them for five.",
    traits: { mass: 3, accel: -0.06 },
  },
  {
    slot: "topper", id: "cone", rarity: "common", name: "Traffic Cone", was: "A traffic cone, briefly unattended",
    line: "The roadworks were delayed by nine years. Nobody will miss it.",
    traits: { mass: 4, speed: -0.04 },
  },
  {
    slot: "topper", id: "bell", rarity: "rare", name: "Cat Alarm", was: "The bell from a cat's collar",
    line: "Now the cat knows where you are. Fairness is everything.",
    traits: { accel: 0.12, drift: 0.01, speed: -0.04 },
  },
  {
    slot: "topper", id: "duck", rarity: "rare", name: "Rubber Duck", was: "A rubber duck from a hotel bath",
    line: "He listens to all my problems. He has asked for a transfer.",
    traits: { drift: 0.016, turn: 0.006, accel: -0.1 },
  },
  {
    slot: "topper", id: "protest", rarity: "epic", name: "Tiny Protest", was: "A placard on an ice lolly stick",
    line: "Management has heard your demands. Management sends one crumb.",
    traits: { accel: 0.18, boost: 0.3, speed: -0.05 },
  },
];
export const partOf = (slot: Slot, id: string | null) => kartParts.find((p) => p.slot === slot && p.id === id);

/** The parts bench and the boxes come later. Until then everybody has everything. */
export const isUnlocked = (_part: KartPart): boolean => true;

interface Bolts {
  slots: Partial<Record<Slot, unknown>>;
  stock: Partial<Record<Slot, string | null>>;
}
const bolts = (kart: number) => (sockets as unknown as Record<string, Bolts>)[chassisIds[kart] ?? "razor"];
/** Which slots a chassis can change today. Wheels fit all of them. */
export const slotsOf = (kart: number): readonly Slot[] =>
  slots.filter((slot) => slot === "wheels" || !!bolts(kart).slots[slot]);
/** What the chassis was built with: a part, or null for nothing or moulded in. */
export const stockOf = (kart: number, slot: Slot): string | null => bolts(kart).stock[slot] ?? null;
/** What a slot holds once "as built" is looked up. */
export const fittedIn = (kart: number, slot: Slot, wear: Loadout): string | null => wear[slot] ?? stockOf(kart, slot);

/** The sum of all parts this chassis can really carry. */
export function traitsOf(kart: number, wear: Loadout): Required<Traits> {
  const sum = { speed: 0, accel: 0, turn: 0, mass: 0, boost: 0, drift: 0 };
  for (const slot of slotsOf(kart)) {
    const traits = partOf(slot, fittedIn(kart, slot, wear))?.traits;
    for (const key of traitNames) sum[key] += traits?.[key] ?? 0;
  }
  return sum;
}

export interface Loadout {
  nose: string | null;
  wheels: string | null;
  engine: string | null;
  exhaust: string | null;
  tail: string | null;
  topper: string | null;
  finish: Finish;
  /** 0 to 99, or null for a clean body. */
  number: number | null;
  decal: string | null;
  /** Colour of the light under the kart. */
  glow: string | null;
  /** A picture sprayed on the body, by its id. The spray room is not open yet. */
  design: string | null;
}
export const stockLoadout = (): Loadout => ({
  nose: null, wheels: null, engine: null, exhaust: null, tail: null, topper: null,
  finish: "gloss", number: 7, decal: null, glow: null, design: null,
});

const KEY = "antcarts:rides";
export const RIDES_STORAGE_KEY = KEY;
const colour = /^#[0-9a-f]{6}$/i;

/** Anything unknown, from a newer version or a broken save, falls back to stock. */
export function cleanLoadout(raw: unknown): Loadout {
  const out = stockLoadout();
  if (!raw || typeof raw !== "object") return out;
  const from = raw as Record<string, unknown>;
  for (const slot of slots) if (kartParts.some((p) => p.slot === slot && p.id === from[slot])) out[slot] = from[slot] as string;
  if (finishes.includes(from.finish as Finish)) out.finish = from.finish as Finish;
  if (from.number === null) out.number = null;
  else if (typeof from.number === "number" && Number.isInteger(from.number) && from.number >= 0 && from.number < 100) out.number = from.number;
  if (typeof from.decal === "string" && from.decal.length < 24) out.decal = from.decal;
  if (typeof from.design === "string" && from.design.length < 64) out.design = from.design;
  if (typeof from.glow === "string" && colour.test(from.glow)) out.glow = from.glow;
  return out;
}

function readAll(): Record<string, unknown> {
  try {
    const all = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? "{}");
    return all && typeof all === "object" && !Array.isArray(all) ? all : {};
  } catch {
    return {};
  }
}
export function loadLoadout(kart: number): Loadout {
  return cleanLoadout(readAll()[chassisIds[kart]]);
}
export function saveLoadout(kart: number, loadout: Loadout): void {
  const all = readAll();
  const id = chassisIds[kart],
    old = all[id];
  // A newer version may have written keys this one does not know. Leave them.
  all[id] = { ...(old && typeof old === "object" ? old : {}), ...cleanLoadout(loadout) };
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked. The look lasts for this visit.
  }
}
export const sameLoadout = (a: Loadout, b: Loadout) => JSON.stringify(cleanLoadout(a)) === JSON.stringify(cleanLoadout(b));

/** Rivals dress up too. The same rival always turns up in the same clothes. */
export function rivalLoadout(seed: number): Loadout {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  const roll = (n: number) => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0;
    return ((s ^ (s >>> 13)) >>> 0) % n;
  };
  const out = stockLoadout();
  for (const slot of slots) {
    const pool = kartParts.filter((p) => p.slot === slot);
    if (pool.length && roll(5)) out[slot] = pool[roll(pool.length)].id;
  }
  out.number = 1 + roll(98);
  return out;
}
