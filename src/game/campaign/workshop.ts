import type { tune } from "../simulation/roster";

export const parts = [
  { id: "motor", name: "Click-pen motor", effect: "+3% acceleration" },
  { id: "patch", name: "Emery patch", effect: "+2% turn rate" },
  { id: "spring", name: "Watch spring", effect: "+0.05 s clean landing boost" },
] as const;
export const abilities = [
  { id: "splice", name: "Splice", effect: "+0.06 s drift correction" },
  { id: "bellows", name: "Bellows", effect: "+0.08 s resurfacing boost" },
  { id: "catchlight", name: "Catchlight", effect: "+0.08 s clean trick boost" },
] as const;
export type Part = (typeof parts)[number]["id"];
export type Ability = (typeof abilities)[number]["id"];

// The same rates drive both the printed odds and the draw.
const rates = [
  { rarity: "Common", normal: 60, guaranteed: 0, price: 20 },
  { rarity: "Rare", normal: 28, guaranteed: 0, price: 35 },
  { rarity: "Epic", normal: 10, guaranteed: 98, price: 55 },
  { rarity: "Legendary", normal: 2, guaranteed: 2, price: 80 },
] as const;
export type Rarity = (typeof rates)[number]["rarity"];
export interface Paint {
  id: string;
  name: string;
  rarity: Rarity;
  inks: readonly [string, string, string]; // body, suit, rim
  price: number;
  sample: string;
}

function paint(rarity: Rarity, id: string, name: string, inks: Paint["inks"], sample: string): Paint {
  const price = rates.find((r) => r.rarity === rarity)!.price;
  return { id, name, rarity, inks, price, sample };
}

// Tick tapes a field recording to every swatch. Only the ID lives in the save.
export const paints: readonly Paint[] = [
  paint("Common", "tab-rain", "Tab Rain", ["#2094d8", "#ffde94", "#f9ffff"], "Rain on a soda tab. Recorded upside down."),
  paint("Common", "wax-pop", "Wax Pop", ["#f84446", "#461847", "#ffdf50"], "The snap of a fresh courier seal."),
  paint("Common", "tin-hum", "Tin Hum", ["#b2cdde", "#146c68", "#baff65"], "A freight lift humming through a bean can."),
  paint("Common", "tape-hiss", "Tape Hiss", ["#ff9c27", "#231b43", "#ffacc7"], "Five seconds of silence at Tab 13."),
  paint("Rare", "bento-bell", "Bento Bell", ["#ff83ae", "#9b123c", "#fbffd3"], "A delivery bike ringing inside a lunchbox."),
  paint("Rare", "rail-howl", "Rail Howl", ["#2e2255", "#12cfcd", "#fe4572"], "A brake squeal, two platforms under water."),
  paint("Rare", "yuzu-fizz", "Yuzu Fizz", ["#fbea28", "#eb4821", "#5de3ff"], "The cork that took out Dock Four."),
  paint("Rare", "paper-snare", "Paper Snare", ["#e6ffe7", "#3949cf", "#ff4260"], "A stack of rejected licences hitting the floor."),
  paint("Epic", "hot-mic", "Hot Mic", ["#f41384", "#280850", "#bcff29"], "Mica laughing before the red light came on."),
  paint("Epic", "kite-whine", "Kite Whine", ["#8342ef", "#ff9865", "#64fff4"], "A taut silk line played with one antenna."),
  paint("Epic", "koi-gong", "Koi Gong", ["#f65024", "#013f60", "#fffb72"], "A carp headbutting the finish bell."),
  paint("Epic", "ice-crack", "Ice Crack", ["#55f1ff", "#6632ba", "#fff0cb"], "A frozen lake turning over in its sleep."),
  paint("Legendary", "hive-roar", "Hive Roar", ["#ffc224", "#2a102a", "#ff276c"], "Eight thousand feet stomping for the rookie."),
  paint("Legendary", "dead-air", "Dead Air", ["#181831", "#f42247", "#53ffff"], "The breath before a pirate goes live."),
  paint("Legendary", "pin-scream", "Pin Scream", ["#aeff14", "#53099e", "#ff3aa4"], "Tilt's last ball, slowed down a hundred times."),
  paint("Legendary", "first-light", "First Light", ["#fff6cb", "#ff2494", "#4381ff"], "The dawn shift tuning in, one click at a time."),
];
export const paintFor = (id: string | null) => paints.find((p) => p.id === id);

type Rank = 0 | 1 | 2;
type PartRanks = Record<Part, Rank>;
export interface Loadout extends PartRanks {
  ability: Ability | null;
  rank: Rank;
  paint: string | null;
}
export interface ParcelReceipt {
  id: string;
  paint: string;
  duplicate: boolean;
  rivets: 0 | 5;
  pity: number;
}
export interface Workshop {
  rivets: number;
  bench: boolean;
  parts: PartRanks;
  fitted: PartRanks;
  abilities: Record<Ability, Rank>;
  active: Ability | null;
  paints: string[];
  paint: string | null;
  parcels: string[];
  receipts: ParcelReceipt[];
  pity: number;
}
export type WorkshopAction =
  | { type: "buy" | "fit" | "remove"; id: string }
  | { type: "open"; id: string; roll: number };

export function newWorkshop(): Workshop {
  return {
    rivets: 0,
    bench: false,
    parts: { motor: 0, patch: 0, spring: 0 },
    fitted: { motor: 0, patch: 0, spring: 0 },
    abilities: { splice: 0, bellows: 0, catchlight: 0 },
    active: null,
    paints: [],
    paint: null,
    parcels: [],
    receipts: [],
    pity: 0,
  };
}

const isPart = (id: unknown): id is Part => parts.some((p) => p.id === id);
const isAbility = (id: unknown): id is Ability => abilities.some((a) => a.id === id);
const validId = (id: unknown): id is string => typeof id === "string" && id.trim().length > 0;
const validRank = (n: unknown): n is Rank => n === 0 || n === 1 || n === 2;
const validRivets = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;

export function isLoadout(value: unknown): value is Loadout {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const kit = value as Loadout;
  return (
    parts.every(({ id }) => validRank(kit[id])) &&
    (kit.ability === null ? kit.rank === 0 : isAbility(kit.ability) && validRank(kit.rank) && kit.rank > 0) &&
    (kit.paint === null || !!paintFor(kit.paint))
  );
}

// A rewind can use ranks below the current ones after a visit to the shop.
export function ownsLoadout(w: Workshop, kit: unknown): kit is Loadout {
  return (
    isLoadout(kit) &&
    parts.every(({ id }) => kit[id] <= w.parts[id]) &&
    (kit.ability === null || kit.rank <= w.abilities[kit.ability]) &&
    (kit.paint === null || w.paints.includes(kit.paint))
  );
}

function nextPity(pity: number, rarity: Rarity) {
  return rarity === "Epic" || rarity === "Legendary" ? 0 : pity + 1;
}

export function isWorkshop(value: unknown): value is Workshop {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const w = value as Workshop;
  if (
    !validRivets(w.rivets) || typeof w.bench !== "boolean" ||
    !parts.every(({ id }) => validRank(w.parts?.[id]) && (w.fitted?.[id] === 0 || w.fitted?.[id] === w.parts[id])) ||
    !abilities.every(({ id }) => validRank(w.abilities?.[id]) && (w.bench || !w.abilities[id])) ||
    (w.active !== null && (!isAbility(w.active) || !w.abilities[w.active])) ||
    !Array.isArray(w.paints) || w.paints.some((id) => !paintFor(id)) ||
    new Set(w.paints).size !== w.paints.length || (w.paint !== null && !w.paints.includes(w.paint)) ||
    !Array.isArray(w.parcels) || !w.parcels.every(validId) || !Array.isArray(w.receipts)
  ) return false;

  // Recompute the streak. Bought paints can make even a first pull a duplicate.
  const seenIds = new Set(w.parcels);
  if (seenIds.size !== w.parcels.length) return false;
  const pulled = new Set<string>();
  let pity = 0;
  for (const receipt of w.receipts) {
    const item = paintFor(receipt?.paint);
    if (
      !item || !w.paints.includes(item.id) || !validId(receipt.id) || seenIds.has(receipt.id) ||
      typeof receipt.duplicate !== "boolean" || (!receipt.duplicate && pulled.has(item.id)) ||
      receipt.rivets !== (receipt.duplicate ? 5 : 0)
    ) return false;
    pity = nextPity(pity, item.rarity);
    if (pity > 4 || receipt.pity !== pity) return false;
    seenIds.add(receipt.id);
    pulled.add(item.id);
  }
  return pity === w.pity;
}

// The campaign owns event settlement and passes the combined first-finish
// and qualification award. A sealed or opened parcel cannot be granted twice.
export function grant(w: Workshop, rivets: number, parcelId?: string, unlockBench = false): Workshop {
  if (!validRivets(rivets) || !validRivets(w.rivets + rivets)) return w;
  if (parcelId !== undefined &&
    (!validId(parcelId) || w.parcels.includes(parcelId) || w.receipts.some((r) => r.id === parcelId))) return w;
  if (!rivets && !parcelId && (!unlockBench || w.bench)) return w;
  return {
    ...w,
    rivets: w.rivets + rivets,
    parcels: parcelId ? [...w.parcels, parcelId] : w.parcels,
    bench: w.bench || unlockBench,
  };
}

/** Cost of the next rank, or null for locked, unknown and fully owned items. */
export function price(w: Workshop, id: string): number | null {
  if (isPart(id)) return [30, 60, null][w.parts[id]];
  if (isAbility(id)) {
    if (!w.bench || w.abilities[id] === 2) return null;
    if (w.abilities[id] === 1) return 45;
    return abilities.some((a) => w.abilities[a.id] > 0) ? 30 : 0;
  }
  return w.paints.includes(id) ? null : paintFor(id)?.price ?? null;
}

function fit(w: Workshop, id: string, remove: boolean): Workshop {
  if (isPart(id)) {
    const rank = remove ? 0 : w.parts[id];
    if (w.fitted[id] === rank) return w;
    return { ...w, fitted: { ...w.fitted, [id]: rank } };
  }
  if (isAbility(id) && w.abilities[id] && (w.active === id) === remove) {
    return { ...w, active: remove ? null : id };
  }
  if (w.paints.includes(id) && (w.paint === id) === remove) {
    return { ...w, paint: remove ? null : id };
  }
  return w;
}

function purchase(w: Workshop, id: string): Workshop {
  const cost = price(w, id);
  if (cost === null || cost > w.rivets) return w;
  const next = { ...w, rivets: w.rivets - cost };
  if (isPart(id)) next.parts = { ...w.parts, [id]: w.parts[id] + 1 };
  else if (isAbility(id)) next.abilities = { ...w.abilities, [id]: w.abilities[id] + 1 };
  else next.paints = [...w.paints, id];
  return fit(next, id, false);
}

export function odds(w: Workshop) {
  return rates.map(({ rarity, normal, guaranteed }) => {
    const percent = w.pity >= 4 ? guaranteed : normal;
    return { rarity, percent, each: percent / 4 };
  });
}

// A single ticket encodes the percentile in its last two digits and the
// paint within the tier in its hundreds digit. Discard the short final block
// of Uint16 values so every ticket has exactly 163 possible source values.
export function parcelRoll(): number {
  const word = new Uint16Array(1);
  do globalThis.crypto.getRandomValues(word);
  while (word[0] >= 65_200);
  return word[0] % 400;
}

function open(w: Workshop, id: string, roll: number): Workshop {
  if (!w.parcels.includes(id) || !Number.isInteger(roll) || roll < 0 || roll >= 400) return w;
  let band = roll % 100;
  const tier = odds(w).find(({ percent }) => (band -= percent) < 0)!;
  const item = paints.filter((p) => p.rarity === tier.rarity)[Math.floor(roll / 100)];
  const duplicate = w.paints.includes(item.id);
  const pity = nextPity(w.pity, item.rarity);
  const receipt: ParcelReceipt = { id, paint: item.id, duplicate, rivets: duplicate ? 5 : 0, pity };
  if (!validRivets(w.rivets + receipt.rivets)) return w;
  return {
    ...w,
    rivets: w.rivets + receipt.rivets,
    paints: duplicate ? w.paints : [...w.paints, item.id],
    parcels: w.parcels.filter((p) => p !== id),
    receipts: [...w.receipts, receipt],
    pity,
  };
}

// Submit the returned workshop in the same write as the enclosing story.
// Only reveal a paint from that committed receipt. Invalid actions do nothing.
export function transact(w: Workshop, action: WorkshopAction): Workshop {
  switch (action.type) {
    case "buy": return purchase(w, action.id);
    case "fit": return fit(w, action.id, false);
    case "remove": return fit(w, action.id, true);
    case "open": return open(w, action.id, action.roll);
    default: return w;
  }
}

export function loadout(w: Workshop): Loadout {
  return { ...w.fitted, ability: w.active, rank: w.active ? w.abilities[w.active] : 0, paint: w.paint };
}

// Apply once to a fresh roster spec. A clean trick is also a clean landing.
// Use trick OR landing on that event, never both.
export function applyTune(base: ReturnType<typeof tune>, kit?: Loadout | null) {
  const valid = isLoadout(kit) ? kit : null;
  const landing = (valid?.spring ?? 0) * 0.05;
  return {
    ...base,
    acceleration: base.acceleration * (1 + (valid?.motor ?? 0) * 0.03),
    turnRate: base.turnRate * (1 + (valid?.patch ?? 0) * 0.02),
    grace: valid?.ability === "splice" ? valid.rank * 0.06 : 0,
    landing,
    trick: Math.min(0.2, landing + (valid?.ability === "catchlight" ? valid.rank * 0.08 : 0)),
    resurface: valid?.ability === "bellows" ? valid.rank * 0.08 : 0,
  };
}
