export type StoreItemKind = "cosmetic" | "powerup";

export interface StoreItem {
  /** Stable unique id, used as the inventory key. */
  id: string;
  /** Display name. */
  name: string;
  /** "cosmetic" (owned permanently once bought) or "powerup" (stocked, consumed on use). */
  kind: StoreItemKind;
  /** Price in Crumb Coins. Always a positive integer. */
  price: number;
  /** Short flavor / effect description. */
  desc: string;
  /** Glyph on the store card. */
  icon: string;
  /** Hex accent from the track palette (used for card trim + icon tint). */
  accent: string;
}

/**
 * The full store inventory. ~16 items split between cosmetics and powerups.
 * Cosmetics are owned permanently; powerups are stocked one-at-a-time per buy.
 */
export const STORE_CATALOG: StoreItem[] = [
  // --- Cosmetics (visual only) ---
  {
    id: "livery-honeydew",
    name: "Acid Mint",
    kind: "cosmetic",
    price: 120,
    desc: "Mint fairings and side pods.",
    icon: "//",
    accent: "#e9ff80",
  },
  {
    id: "wheels-sugar",
    name: "Salt Rims",
    kind: "cosmetic",
    price: 90,
    desc: "Ice-white rims against black slicks.",
    icon: "◎",
    accent: "#f8f4e9",
  },
  {
    id: "wrap-crimson-mandible",
    name: "Crimson Wrap",
    kind: "cosmetic",
    price: 180,
    desc: "Deep red panels and black racing stripes.",
    icon: "///",
    accent: "#c73128",
  },
  {
    id: "antenna-golden-tip",
    name: "Gold Piercing",
    kind: "cosmetic",
    price: 150,
    desc: "Gold tips on both antennae.",
    icon: "×",
    accent: "#f4d150",
  },
  {
    id: "carapace-sky-blue",
    name: "Cobalt Shell",
    kind: "cosmetic",
    price: 160,
    desc: "Electric blue chitin.",
    icon: "⬡",
    accent: "#2d6bbf",
  },
  {
    id: "stripe-pink-aphid",
    name: "Hot Pink",
    kind: "cosmetic",
    price: 110,
    desc: "Magenta pinstripes across the body.",
    icon: "|||",
    accent: "#ff73bb",
  },
  {
    id: "glow-lime-pheromone",
    name: "Lime Ground Kit",
    kind: "cosmetic",
    price: 200,
    desc: "Acid lime underglow.",
    icon: "≋",
    accent: "#e9ff80",
  },
  {
    id: "eyes-cyan-compound",
    name: "Ice Visor",
    kind: "cosmetic",
    price: 140,
    desc: "Bright cyan eyes behind smoked glass.",
    icon: "◈",
    accent: "#5dfdff",
  },

  // --- Powerups (consumables) ---
  {
    id: "powerup-aphid-launcher",
    name: "Lock On",
    kind: "powerup",
    price: 60,
    desc: "Track the nearest rival ahead.",
    icon: "⊕",
    accent: "#ff73bb",
  },
  {
    id: "powerup-pencil-dart",
    name: "Rail Dart",
    kind: "powerup",
    price: 45,
    desc: "Fire straight down your lane.",
    icon: "➤",
    accent: "#f4d150",
  },
  {
    id: "powerup-marble-drop",
    name: "Ball Bearing",
    kind: "powerup",
    price: 40,
    desc: "Roll a steel bearing behind you.",
    icon: "●",
    accent: "#2d6bbf",
  },
  {
    id: "powerup-thumbtack-mine",
    name: "Road Spike",
    kind: "powerup",
    price: 50,
    desc: "Leave a spike in your lane.",
    icon: "▲",
    accent: "#c73128",
  },
  {
    id: "powerup-formic-acid-spray",
    name: "Formic Spray",
    kind: "powerup",
    price: 55,
    desc: "Slow the field for two seconds.",
    icon: "≋",
    accent: "#e9ff80",
  },
  {
    id: "powerup-leaf-shield",
    name: "Leaf Shield",
    kind: "powerup",
    price: 70,
    desc: "Block hazard damage for five seconds.",
    icon: "⬡",
    accent: "#5dfdff",
  },
  {
    id: "powerup-sugar-cube-boost",
    name: "Nitro",
    kind: "powerup",
    price: 65,
    desc: "Push the kart past its limiter for 2.5 seconds.",
    icon: "»",
    accent: "#ffbd3f",
  },
  {
    id: "powerup-pheromone-magnet",
    name: "Magnet",
    kind: "powerup",
    price: 75,
    desc: "Pull in credits within 7 m for four seconds.",
    icon: "∩",
    accent: "#5dfdff",
  },
];

/** Look up a catalog item by id. Returns `undefined` when not found. */
export function getStoreItem(id: string): StoreItem | undefined {
  return STORE_CATALOG.find((item) => item.id === id);
}

/** All cosmetic items in the catalog. */
export function getCosmetics(): StoreItem[] {
  return STORE_CATALOG.filter((item) => item.kind === "cosmetic");
}

/** All powerup items in the catalog. */
export function getPowerups(): StoreItem[] {
  return STORE_CATALOG.filter((item) => item.kind === "powerup");
}
