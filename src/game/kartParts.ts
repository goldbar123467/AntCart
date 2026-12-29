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

import { mulberry32 } from "./random";
import sockets from "../render/kartSockets.json";

export const slots = ["nose", "wheels", "engine", "exhaust", "tail", "topper"] as const;
export type Slot = (typeof slots)[number];
export const finishes = ["gloss", "matte", "metal", "pearl", "chrome", "glow"] as const;
export type Finish = (typeof finishes)[number];
/** The order is in saves, links, tapes and cups. New karts go to the end. */
export const chassisIds = ["razor", "tape", "flint", "clip", "jaw", "rugpull", "toaster", "clamp"] as const;
/** Still on the bench: these karts and their own parts are not in the garage, on
 * the grid or on rivals. Only the last ones of the list above can wait here. Take
 * the id out when the kart is finished, and it is for sale everywhere. A link
 * with its number drives it before that. */
export const unfinished: readonly string[] = [];
/** How many karts the garage and the grid have today. */
export const kartsOut = (): number => chassisIds.filter((id) => !unfinished.includes(id)).length;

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
    slot: "nose", id: "dial", rarity: "base", name: "Mixed Signals", was: "The tuning dial of a radio",
    line: "It is between two stations. We have all been there, and I do hope you are feeling better.",
  },
  {
    slot: "nose", id: "bull", rarity: "base", name: "Bull Run", was: "The bull from a broker's desk",
    line: "He only ever went up, we were told. Please don't mention it to him.",
  },
  {
    slot: "nose", id: "fangs", rarity: "base", name: "Exit Interview", was: "A staple remover",
    line: "It gets everything out of you. We do thank you for your honesty.",
  },
  {
    slot: "nose", id: "book", rarity: "base", name: "Strike Team", was: "An open book of matches",
    line: "One is missing and one has been to a wedding. The others are, I am afraid, very keen.",
  },
  {
    slot: "nose", id: "plane", rarity: "base", name: "Two Weeks' Notice", was: "A letter of resignation, folded",
    line: "It was accepted at some speed. Do mind the point.",
  },
  {
    slot: "nose", id: "tray", rarity: "base", name: "Crumb Policy", was: "The crumb tray of a toaster",
    line: "We value your crumbs. We share them with four hundred partners.",
  },
  {
    slot: "nose", id: "barrier", rarity: "base", name: "Raise the Bar", was: "The barrier of a car park",
    line: "It was closed at the time. We do apologise, and we have kept it.",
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
    slot: "nose", id: "mousetrap", rarity: "rare", name: "Free Cheese", was: "A mousetrap, already set",
    line: "The cheese is free. The second mouse was very polite about the first.",
    traits: { boost: 0.48, turn: -0.02 },
  },
  {
    slot: "nose", id: "fish", rarity: "epic", name: "Soy Racer", was: "A soy sauce fish from a bento",
    line: "He gave everything for a bento. Kindly do not squeeze him.",
    traits: { turn: 0.04, drift: 0.025, accel: -0.36 },
  },
  {
    slot: "nose", id: "zipper", rarity: "epic", name: "Zipper Lip", was: "The zip of a winter jacket",
    line: "It promised not to say a word. In a boost it tells everybody.",
    traits: { speed: 0.08, turn: 0.02, accel: -0.42 },
  },
  {
    slot: "wheels", id: "blade", rarity: "base", name: "Double Edge", was: "Razor blades and hair ties",
    line: "Terribly sharp, I'm afraid. The road has been very brave about it.",
  },
  {
    slot: "wheels", id: "reel", rarity: "base", name: "Side B", was: "Four reels of recording tape",
    line: "Two hours of apologies, wound tightly. Kindly drive over them as often as you need.",
  },
  {
    slot: "wheels", id: "case", rarity: "base", name: "Hot Air", was: "Case fans, held on with cable ties",
    line: "They moved a great deal of air. So did the gentleman who sold them.",
  },
  {
    slot: "wheels", id: "stamp", rarity: "base", name: "Denied", was: "Rubber stamps",
    line: "Your request was read with great interest. Please see the road.",
  },
  {
    slot: "wheels", id: "striker", rarity: "base", name: "Striking Distance", was: "The striking strip of a matchbox",
    line: "Please do not brake near curtains. Or do. It is your evening.",
  },
  {
    slot: "wheels", id: "clock", rarity: "base", name: "Five to Five", was: "Office clocks and rubber bands",
    line: "It has been five to five since March. We admire your patience.",
  },
  {
    slot: "wheels", id: "egg", rarity: "base", name: "Full English", was: "Bacon and a fried egg",
    line: "Breakfast is served at seventy. Kindly keep your elbows off the road.",
  },
  {
    slot: "wheels", id: "sign", rarity: "base", name: "No Stopping", was: "Four road signs and a double yellow line",
    line: "We have followed the instructions to the letter. Do let them know.",
  },
  {
    slot: "wheels", id: "button", rarity: "common", name: "Loose Button", was: "Coat buttons, sewn on with red thread",
    line: "Somebody's best coat is open this winter. Do wave if you see them.",
    traits: { drift: 0.03, speed: -0.06 },
  },
  {
    slot: "wheels", id: "cap", rarity: "rare", name: "Last Orders", was: "Bottle caps from a beer hall",
    line: "The bar politely asked everybody to leave. These left first.",
    traits: { turn: 0.035, accel: 0.12, speed: -0.08 },
  },
  {
    slot: "wheels", id: "dice", rarity: "rare", name: "Dice With Death", was: "Two pairs of rounded dice",
    line: "Perfectly fair dice, I assure you. The house simply always wins.",
    traits: { boost: 0.56, drift: 0.016, turn: -0.015 },
  },
  {
    slot: "wheels", id: "debt", rarity: "rare", name: "Rolling Debt", was: "Casino chips, borrowed",
    line: "You may pay it back at any time. The interest has already overtaken you.",
    traits: { boost: 0.42, mass: 6, accel: -0.36 },
  },
  {
    slot: "wheels", id: "doughnut", rarity: "epic", name: "Doughnut Touch Me", was: "Doughnuts, one of them bitten",
    line: "Somebody had a bite. HR would like a quiet word with them.",
    traits: { drift: 0.05, accel: 0.24, speed: -0.09 },
  },
  {
    slot: "wheels", id: "vinyl", rarity: "epic", name: "Vinyl Crime", was: "Scratched records",
    line: "They skip a beat in every bend. The previous owner sends love, and a solicitor.",
    traits: { drift: 0.045, boost: 0.3, turn: -0.02 },
  },
  {
    slot: "wheels", id: "coin", rarity: "legendary", name: "Lucky Five", was: "Five yen coins with a hole",
    line: "Worth more than my flat. So is the pothole outside it.",
    traits: { speed: 0.16, boost: 0.42, mass: 5, turn: -0.02 },
  },
  {
    slot: "engine", id: "motor", rarity: "base", name: "Buzz Cut", was: "The copper motor of a hair clipper",
    line: "It still hums at necks. Please keep yours inside the vehicle.",
  },
  {
    slot: "engine", id: "walkman", rarity: "base", name: "Personal Space", was: "A pocket player with headphones",
    line: "It is wearing its own headphones. It heard you perfectly well, thank you.",
  },
  {
    slot: "engine", id: "heater", rarity: "base", name: "Space Heater", was: "An electric heater",
    line: "The same warmth as the card, at a tenth of the price. We do apologise.",
  },
  {
    slot: "engine", id: "shredder", rarity: "base", name: "Paper Trail", was: "An office shredder",
    line: "It runs on evidence. We have never once been short of fuel.",
  },
  {
    slot: "engine", id: "cracker", rarity: "base", name: "Short Fuse", was: "Firecrackers left from New Year",
    line: "It has asked for a moment to calm down. I would give it the moment.",
  },
  {
    slot: "engine", id: "ball", rarity: "base", name: "Stress Ball", was: "Eleven years of rubber bands",
    line: "Perfectly calm. Please do not touch it, look at it or ask how it is.",
  },
  {
    slot: "engine", id: "router", rarity: "base", name: "Buffering", was: "A home router with four antennas",
    line: "It would go faster, but it is thinking about it. Please do not unplug the kart.",
  },
  {
    slot: "engine", id: "meter", rarity: "base", name: "Time Expired", was: "A parking meter",
    line: "It ran out at four o'clock. It has been running ever since.",
  },
  {
    slot: "engine", id: "lighter", rarity: "rare", name: "Hot Wheel", was: "A see-through lighter, half full",
    line: "Perfectly safe, the label said. We have since lost the label.",
    traits: { speed: 0.16, boost: 0.24, accel: -0.3 },
  },
  {
    slot: "engine", id: "espresso", rarity: "rare", name: "Third Coffee", was: "A stovetop espresso pot",
    line: "It has not slept since Tuesday. Overtime is voluntary, naturally.",
    traits: { accel: 0.6, turn: -0.015 },
  },
  {
    slot: "engine", id: "panic", rarity: "rare", name: "Panic Button", was: "The big red button from the wall",
    line: "It presses itself. We find that this saves everybody a great deal of time.",
    traits: { accel: 0.48, drift: -0.02 },
  },
  {
    slot: "engine", id: "musicbox", rarity: "epic", name: "Lullaby", was: "The works of a music box",
    line: "It plays while you overtake. Crying is permitted, thank you.",
    traits: { accel: 0.72, drift: 0.02, speed: -0.09 },
  },
  {
    slot: "engine", id: "noodle", rarity: "legendary", name: "Noodle Reactor", was: "Instant noodles, three minutes",
    line: "Ready in three minutes. The evacuation takes four. Do help yourself to a fork.",
    traits: { accel: 0.54, boost: 0.7, speed: -0.04 },
  },
  {
    slot: "exhaust", id: "foam", rarity: "base", name: "Foam Party", was: "Nozzles of two shaving foam cans",
    line: "The driver behind you would like to say thank you for the shave.",
  },
  {
    slot: "exhaust", id: "speaker", rarity: "base", name: "Neighbourhood Watch", was: "Two loudspeakers",
    line: "The neighbours have written again. Such beautiful handwriting, for a threat.",
  },
  {
    slot: "exhaust", id: "plug", rarity: "base", name: "Unplugged", was: "Power plugs, lightly melted",
    line: "Fully certified. The fire brigade was very complimentary.",
  },
  {
    slot: "exhaust", id: "punch", rarity: "base", name: "Team Building", was: "A hole punch",
    line: "Attendance is voluntary. We did notice who was missing.",
  },
  {
    slot: "exhaust", id: "sparkler", rarity: "base", name: "Party Trick", was: "Two sparklers",
    line: "They light up when you do. The fire brigade sends its regards, and an invoice.",
  },
  {
    slot: "exhaust", id: "extinguisher", rarity: "base", name: "In Case of Overtime", was: "A fire extinguisher",
    line: "For small fires, and for large meetings.",
  },
  {
    slot: "exhaust", id: "kettle", rarity: "base", name: "Terms of Steam", was: "A whistling kettle",
    line: "By listening to the whistle you agree to everything. How kind of you.",
  },
  {
    slot: "exhaust", id: "potato", rarity: "base", name: "Small Potatoes", was: "A car exhaust with a potato in it",
    line: "Somebody put a potato up it. We have left the potato a ticket.",
  },
  {
    slot: "exhaust", id: "pens", rarity: "common", name: "Four Colours", was: "The barrels of a four colour pen",
    line: "Blue for parking fines, red for the ones you ignored. How thoughtful.",
    traits: { accel: 0.3, speed: -0.06 },
  },
  {
    slot: "exhaust", id: "dryer", rarity: "common", name: "Split Ends", was: "A hair dryer from a hotel",
    line: "It was screwed to the wall. We took that as a suggestion.",
    traits: { speed: 0.06, accel: -0.36 },
  },
  {
    slot: "exhaust", id: "megaphone", rarity: "rare", name: "Hot Take", was: "A megaphone, stuck on loud",
    line: "Everybody is entitled to your opinion. I have turned it up for you.",
    traits: { boost: 0.56, accel: -0.18 },
  },
  {
    slot: "exhaust", id: "horn", rarity: "epic", name: "Birthday Boy", was: "Paper party blowers",
    line: "There was going to be a party. The landlord sends his regrets.",
    traits: { boost: 0.72, accel: 0.3, turn: -0.02 },
  },
  {
    slot: "exhaust", id: "trombone", rarity: "epic", name: "Sad Trombone", was: "A trombone, slightly out of tune",
    line: "It plays for whoever you just overtook. They did so nearly manage it.",
    traits: { boost: 0.9, turn: -0.03 },
  },
  {
    slot: "exhaust", id: "whoopee", rarity: "legendary", name: "Whoopee", was: "A whoopee cushion, still full",
    line: "I do beg your pardon. That was the exhaust. It was not the exhaust.",
    traits: { boost: 0.72, accel: 0.42, speed: -0.08 },
  },
  {
    slot: "tail", id: "blade", rarity: "base", name: "Sharp End", was: "A razor blade, both edges taped",
    line: "Both edges taped, for safety. The tape is also rather sharp.",
  },
  {
    slot: "tail", id: "deck", rarity: "base", name: "Unfinished Business", was: "A cassette compartment",
    line: "The door opens when you boost. Please do not read the photograph. It is still very recent.",
  },
  {
    slot: "tail", id: "crash", rarity: "base", name: "Line Go Down", was: "The chart from the last slide",
    line: "Kindly regard it as a discount. Everybody else had to.",
  },
  {
    slot: "tail", id: "binder", rarity: "base", name: "Attachment Issues", was: "A very large binder clip",
    line: "As discussed. Several times. With warm regards.",
  },
  {
    slot: "tail", id: "flame", rarity: "base", name: "Fake It", was: "A flame cut from paper",
    line: "It is only paper. Do be kind and look frightened.",
  },
  {
    slot: "tail", id: "exit", rarity: "base", name: "Fire Exit", was: "An emergency exit sign",
    line: "It was lit the whole time. Nobody liked to be the first.",
  },
  {
    slot: "tail", id: "signal", rarity: "base", name: "One Bar", was: "The sign for a good connection",
    line: "Excellent reception, provided you stay exactly where you are.",
  },
  {
    slot: "tail", id: "tow", rarity: "base", name: "Towing the Line", was: "The light bar of a tow truck",
    line: "It came to collect us. It really was most kind of them to bring lights.",
  },
  {
    slot: "tail", id: "comb", rarity: "common", name: "Bad Hair Day", was: "A pocket comb with one tooth missing",
    line: "One tooth is missing. We respectfully did not ask.",
    traits: { speed: 0.08, turn: -0.01 },
  },
  {
    slot: "tail", id: "fan", rarity: "rare", name: "Matsuri", was: "A paper fan from a summer festival",
    line: "It cools whoever is behind you. One likes to be hospitable.",
    traits: { drift: 0.045, turn: 0.015, mass: -4, speed: -0.09 },
  },
  {
    slot: "tail", id: "unpaid", rarity: "rare", name: "Unpaid", was: "A stack of bills on a spike",
    line: "Final, very final and truly final. The next reminder comes with flowers.",
    traits: { drift: 0.04, mass: 3, speed: -0.04 },
  },
  {
    slot: "tail", id: "receipt", rarity: "epic", name: "Receipt", was: "A very long till receipt",
    line: "One chewing gum, two metres of receipt. Kindly keep it for your records.",
    traits: { speed: 0.12, drift: 0.03, turn: -0.02 },
  },
  {
    slot: "tail", id: "umbrella", rarity: "legendary", name: "Umbrella Policy", was: "An umbrella with a broken rib",
    line: "It covers everything except rain, wind and umbrellas. Kindly sign here.",
    traits: { turn: 0.05, drift: 0.04, boost: -0.4 },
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
    slot: "topper", id: "wetfloor", rarity: "common", name: "Wet Floor", was: "A warning sign from a stairwell",
    line: "It was put up right after the fall. We do like to be thorough.",
    traits: { turn: 0.008, speed: -0.02 },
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
    traits: { accel: 0.18, boost: 0.18, speed: -0.04 },
  },
  {
    slot: "topper", id: "disco", rarity: "epic", name: "Disco Ball", was: "A mirror ball from a closed club",
    line: "The club is luxury flats now. The ball would not sign the lease.",
    traits: { drift: 0.02, boost: 0.3, accel: -0.12 },
  },
];
export const partOf = (slot: Slot, id: string | null) => kartParts.find((p) => p.slot === slot && p.id === id);

/** False for the parts of a kart that is still on the bench. */
export const isOut = ({ slot, id }: KartPart): boolean =>
  !chassisIds.some((kart, i) => unfinished.includes(kart) && stockOf(i, slot) === id);
/** The boxes come later. Until then everybody has everything there is. */
export const isUnlocked = (part: KartPart): boolean => isOut(part);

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

/** Every rival has a passion, and it goes with their team colour. The lists are
 * tastes and not uniforms: see `rivalLoadout`. Unknown ids are skipped. */
interface Passion extends Record<Slot, readonly string[]> {
  color: number;
  finish: Finish;
  decal: string;
}
const passions: readonly Passion[] = [
  // Green has lost everything on the market, twice.
  { color: 0x32d774, finish: "metal", decal: "stripes", nose: ["bull"], wheels: ["case", "coin", "debt"], engine: ["heater"], exhaust: ["plug", "megaphone"], tail: ["crash", "receipt", "unpaid"], topper: ["protest", "flag"] },
  // Yellow never stops eating.
  { color: 0xffc522, finish: "gloss", decal: "noodles", nose: ["fish", "mousetrap"], wheels: ["doughnut", "cap"], engine: ["espresso", "noodle"], exhaust: ["foam", "whoopee"], tail: ["fan", "receipt"], topper: ["onigiri", "flag"] },
  // Blue lives at the office.
  { color: 0x297cff, finish: "matte", decal: "tape", nose: ["fangs", "plane"], wheels: ["stamp", "clock"], engine: ["shredder", "ball", "panic"], exhaust: ["punch", "extinguisher", "pens"], tail: ["binder", "exit"], topper: ["cone", "protest", "wetfloor"] },
  // Violet still makes mixtapes.
  { color: 0xad4aff, finish: "gloss", decal: "bolt", nose: ["dial", "zipper"], wheels: ["reel", "button", "vinyl"], engine: ["walkman", "musicbox"], exhaust: ["speaker", "megaphone", "trombone"], tail: ["deck"], topper: ["bell", "disco"] },
  // Cyan took everything out of the hotel bathroom.
  { color: 0x00e5ff, finish: "pearl", decal: "moon", nose: ["guard", "peg"], wheels: ["blade", "button"], engine: ["motor"], exhaust: ["foam", "dryer"], tail: ["comb", "blade", "umbrella"], topper: ["duck"] },
  // Orange has been told about matches.
  { color: 0xff7821, finish: "gloss", decal: "flames", nose: ["book"], wheels: ["striker"], engine: ["cracker", "lighter", "panic"], exhaust: ["sparkler"], tail: ["flame"], topper: ["cone", "flag"] },
  // Pink was on the way to a party.
  { color: 0xff54a1, finish: "pearl", decal: "checker", nose: ["teeth", "fish", "zipper"], wheels: ["dice", "doughnut"], engine: ["musicbox", "ball"], exhaust: ["horn", "whoopee"], tail: ["fan"], topper: ["bell", "duck", "disco"] },
];
const apart = (a: number, b: number) =>
  [16, 8, 0].reduce((sum, at) => sum + (((a >> at) & 255) - ((b >> at) & 255)) ** 2, 0);

/** Rivals dress up too. The same rival in the same kart always turns up in the same
 * clothes: mostly what they love, here and there a part the kart came with, and
 * now and then something nobody can explain. */
export function rivalLoadout(color: number, kart = 0): Loadout {
  const random = mulberry32((color + Math.imul(kart + 1, 0x9e3779b1)) >>> 0);
  const roll = (n: number) => Math.floor(random() * n);
  const love = passions.reduce((a, b) => (apart(color, b.color) < apart(color, a.color) ? b : a));
  const out = stockLoadout();
  for (const slot of slots) {
    const shop = kartParts.filter((p) => p.slot === slot && isOut(p));
    const loved = shop.filter((p) => love[slot].includes(p.id));
    const mood = roll(20);
    const pool = mood < 14 && loved.length ? loved : mood < 17 ? [] : shop;
    if (pool.length) out[slot] = pool[roll(pool.length)].id;
  }
  // Chrome would mirror the team colour away.
  out.finish = roll(3) ? love.finish : (["gloss", "matte", "metal"] as const)[roll(3)];
  out.decal = roll(5) < 3 ? love.decal : null;
  out.number = 1 + roll(98);
  return out;
}
