import { items } from "../simulation/battle";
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

  ...items.map((item, i) => ({
    id: item.id,
    name: item.name,
    kind: "powerup" as const,
    price: [65, 60, 40, 55, 70, 75][i],
    desc: item.hint,
    icon: ["»", "⊕", "●", "≋", "⬡", "∩"][i],
    accent: item.color,
  })),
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
