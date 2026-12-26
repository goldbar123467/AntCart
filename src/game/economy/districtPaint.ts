import { courses, recordFor } from "../simulation/grandPrix";
import { loadInventory, ownCosmetic } from "./inventory";

// Race rewards live outside the purchase catalog. Buying or using an item
// never substitutes for a recorded finish. IDs survive class and kit changes.
export const districtPaint = [
  { track: "tokyo", id: "trophy-sushi", name: "Wasabi Rush", inks: ["#bbff18", "#ff4056", "#fff8e0"] },
  { track: "roof", id: "trophy-stereo", name: "Mixtape 99", inks: ["#9142ff", "#ffce15", "#ff258b"] },
  { track: "metro", id: "trophy-transfer", name: "Last Transfer", inks: ["#00f4d2", "#ff680b", "#c4efff"] },
  { track: "yuzu", id: "trophy-soda", name: "Six Ton Fizz", inks: ["#ff9120", "#276aff", "#fffde7"] },
  { track: "onsen", id: "trophy-koi", name: "Koi Flash", inks: ["#ff4929", "#2739b7", "#fff2cc"] },
  { track: "press", id: "trophy-proof", name: "Proof Zero", inks: ["#08d9fb", "#ff2368", "#ffdf1b"] },
  { track: "ice", id: "trophy-spoon", name: "Spoon Strike", inks: ["#fff8de", "#d80c49", "#18cbee"] },
  { track: "loom", id: "trophy-silk", name: "Mutiny Silk", inks: ["#2631ab", "#ffc52e", "#ff4328"] },
  { track: "tilt", id: "trophy-shark", name: "Pool Shark", inks: ["#42f6cf", "#123a8e", "#ff621f"] },
  { track: "maki", id: "bento-burn", name: "Bento Burn", inks: ["#ff4f39", "#183084", "#c4fc36"] },
] as const;

export function awardFinishPaint(track: string) {
  const prize = districtPaint.find((item) => item.track === track);
  if (!prize || loadInventory().ownedCosmetics.includes(prize.id)) return;
  if (!courses.some((c) => recordFor([c.id, track, c.seed].join("-")) !== null)) return;
  ownCosmetic(prize.id);
  // A private or full storage area must never display a false unlock.
  return loadInventory().ownedCosmetics.includes(prize.id) ? prize.name : undefined;
}

export function restoreFinishPaint() {
  for (const item of districtPaint) awardFinishPaint(item.track);
}
