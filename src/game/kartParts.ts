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
  /** What it changes, in the units of roster.ts. Every part gives and takes. */
  traits?: Traits;
}
export interface Traits {
  speed?: number;
  accel?: number;
  turn?: number;
  mass?: number;
  boost?: number;
  drift?: number;
}
export const kartParts: readonly KartPart[] = [
  { slot: "nose", id: "guard", rarity: "base", name: "Close Shave", was: "The comb of a safety razor" },
  { slot: "nose", id: "fish", rarity: "epic", name: "Soy Racer", was: "A soy sauce fish from a bento" },
  { slot: "nose", id: "peg", rarity: "common", name: "Peg Leg", was: "Two wooden clothes pegs" },
  { slot: "wheels", id: "blade", rarity: "base", name: "Double Edge", was: "Razor blades and hair ties" },
  { slot: "wheels", id: "button", rarity: "common", name: "Loose Button", was: "Coat buttons, sewn on with red thread" },
  { slot: "wheels", id: "cap", rarity: "rare", name: "Last Orders", was: "Bottle caps from a beer hall" },
  { slot: "wheels", id: "coin", rarity: "legendary", name: "Lucky Five", was: "Five yen coins with a hole" },
  { slot: "engine", id: "motor", rarity: "base", name: "Buzz Cut", was: "The copper motor of a hair clipper" },
  { slot: "engine", id: "lighter", rarity: "rare", name: "Hot Wheel", was: "A see-through lighter, half full" },
  { slot: "engine", id: "musicbox", rarity: "epic", name: "Lullaby", was: "The works of a music box" },
  { slot: "exhaust", id: "foam", rarity: "base", name: "Foam Party", was: "Nozzles of two shaving foam cans" },
  { slot: "exhaust", id: "horn", rarity: "epic", name: "Birthday Boy", was: "Paper party blowers" },
  { slot: "exhaust", id: "pens", rarity: "common", name: "Four Colours", was: "The barrels of a four colour pen" },
  { slot: "tail", id: "blade", rarity: "base", name: "Sharp End", was: "A razor blade, both edges taped" },
  { slot: "tail", id: "comb", rarity: "common", name: "Bad Hair Day", was: "A pocket comb with one tooth missing" },
  { slot: "tail", id: "fan", rarity: "rare", name: "Matsuri", was: "A paper fan from a summer festival" },
  { slot: "topper", id: "flag", rarity: "base", name: "Lunch Flag", was: "The flag from a children's menu" },
  { slot: "topper", id: "bell", rarity: "rare", name: "Cat Alarm", was: "The bell from a cat's collar" },
  { slot: "topper", id: "onigiri", rarity: "common", name: "Spare Lunch", was: "A rice ball on a cocktail stick" },
];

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
}
export const stockLoadout = (): Loadout => ({
  nose: null, wheels: null, engine: null, exhaust: null, tail: null, topper: null,
  finish: "gloss", number: 7, decal: null, glow: null,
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
  all[chassisIds[kart]] = cleanLoadout(loadout);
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
