import { laneHeight, routeLength } from "../course";
import { findBends, type Quarter } from "./plan";

// Which part of town is this? Houses, floors, kerbs, rails, barriers and arrows
// all ask here, so that a corner looks like itself from the pavement to the
// roof, and like no other.

export type DistrictName = "ramen" | "karaoke" | "pharmacy" | "cats" | "sake" | "capsule" | "pachinko" | "plaza" | "park" | "roof";
export interface District {
  /** The colour of its light. */
  light: number;
  /** Tubes along the rail, left and right. */
  rail: [left: number, right: number];
  kerb: [number, number];
  /** Layer in floors.ts, and whether a dashed line runs down the middle. */
  floor: number;
  dashes?: boolean;
  /** A carpet for whoever starts here. */
  carpet?: boolean;
  /** What the shops sell, most of them, and the tall signs. */
  shops: string[];
  signs: string[];
}
export const districts: Record<DistrictName, District> = {
  ramen: { light: 0xff6a2a, rail: [0xffb648, 0xff4a2a], kerb: [0xc93a34, 0xe6d3b8], floor: 0, shops: ["ramen", "izakaya", "mart", "shutter"], signs: ["ramen", "skewers", "sushi"] },
  karaoke: { light: 0xff3f9f, rail: [0x38efff, 0xff2f8e], kerb: [0xd83f8a, 0x4a2f7d], floor: 1, dashes: true, shops: ["karaoke", "arcade", "ramen", "radio"], signs: ["karaoke", "arcade", "diner"] },
  pharmacy: { light: 0x35f08e, rail: [0x2cf08a, 0xd8ffe9], kerb: [0x149a68, 0xd3e8d8], floor: 2, shops: ["pharmacy", "radio", "mart", "izakaya"], signs: ["pharmacy", "bath"] },
  cats: { light: 0xffb92e, rail: [0xffd23f, 0xffa23a], kerb: [0xd9952a, 0x7a3f34], floor: 3, shops: ["cats", "ramen", "izakaya", "shutter"], signs: ["cats", "coffee"] },
  sake: { light: 0xff3a34, rail: [0xff3a2c, 0xffd9a0], kerb: [0x2f4a86, 0xe2d6c2], floor: 4, shops: ["izakaya", "shutter", "ramen", "cats"], signs: ["izakaya", "skewers", "bath"] },
  capsule: { light: 0x4c8dff, rail: [0x5aa8ff, 0xb8e6ff], kerb: [0x2f5fd0, 0xc4d2ea], floor: 5, dashes: true, shops: ["capsule", "arcade", "laundry", "shutter"], signs: ["capsule", "bath", "sushi"] },
  pachinko: { light: 0xb95cff, rail: [0xb95cff, 0xffd23f], kerb: [0xe0b02c, 0x5b2f96], floor: 6, shops: ["pachinko", "arcade", "karaoke", "mart"], signs: ["pachinko", "shoes", "arcade"] },
  plaza: { light: 0xff5fb0, rail: [0x38ffb0, 0xff3f9f], kerb: [0xd9d6e6, 0x4a4668], floor: 7, dashes: true, shops: ["mart", "karaoke", "pharmacy", "arcade"], signs: ["diner", "karaoke", "pharmacy"] },
  park: { light: 0xa8a0ff, rail: [0xffc23a, 0x8fb8ff], kerb: [0xe0b02c, 0x2f2b48], floor: 8, dashes: true, shops: ["shutter", "mart"], signs: ["diner"] },
  roof: { light: 0xffb070, rail: [0x21eeff, 0xff2461], kerb: [0xc93a34, 0xe6d3b8], floor: 10, carpet: true, shops: ["ramen"], signs: ["ramen"] },
};
/** The floors of the car park, from the street up to the roof. */
export const levels = [0xff3f7a, 0xffb02e, 0x2ce0b8, 0x9a6bff, 0x38b6ff];
/** Bend after bend, in this order, unless a stretch wants its own. */
const turn: DistrictName[] = ["ramen", "karaoke", "pharmacy", "cats", "sake", "capsule", "pachinko"];

export interface Town {
  quarters: Quarter[];
  /** Stretches with districts of their own choice, in lap metres. */
  streets?: { from: number; to: number; names: DistrictName[] }[];
}
const lap = routeLength();
const mod = (d: number) => ((d % lap) + lap) % lap;

/** The district of every bend, and of every metre. */
export function townPlan({ quarters, streets = [] }: Town) {
  const bends = findBends(),
    seen = streets.map(() => 0);
  let next = 0;
  const names = bends.map((b): DistrictName => {
    const k = streets.findIndex((s) => b.from >= s.from && b.from <= s.to);
    return k < 0 ? turn[next++ % turn.length] : streets[k].names[seen[k]++ % streets[k].names.length];
  });
  /** `d` in lap metres. Between two bends the border lies half way. */
  const at = (d: number): DistrictName => {
    const q = quarters.find((q) => mod(d - q.from) <= mod(q.to - q.from));
    if (q) return q.kind === "crossing" ? "plaza" : q.kind;
    let [best, least] = [0, Infinity];
    bends.forEach((b, i) => {
      const away = mod(d - b.from) <= b.to - b.from ? 0 : Math.min(mod(b.from - d), mod(d - b.to));
      if (away < least) [best, least] = [i, away];
    });
    return names[best] ?? "ramen";
  };
  // Six metres from floor to floor, counted up from the lowest one.
  const park = quarters.find((q) => q.kind === "park"),
    ground = park ? laneHeight(mod(park.from) / lap, 0) : 0;
  /** Which floor of the car park this is, 0 the lowest. */
  const level = (d: number) => Math.max(0, Math.min(levels.length - 1, Math.floor((laneHeight(mod(d) / lap, 0) - ground) / 6)));
  /** The light along the rail, left and right. */
  const tubes = (d: number): readonly [number, number] => {
    const name = at(d);
    return name === "park" ? [levels[level(d)], levels[level(d)]] : districts[name].rail;
  };
  return { names, at, level, tubes };
}
