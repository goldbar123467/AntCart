import { townPlan, type Town } from "./street/district";

/** Midnight Tokyo's parts of town, in lap metres. */
export const town: Town = {
  quarters: [
    // The roof deck with the kitchen, up to the lip of the first jump.
    { kind: "roof", from: 1872, to: 98 },
    { kind: "crossing", from: 1140, to: 1232 },
    { kind: "park", from: 1650, to: 1860 },
  ],
  // Karaoke Street sings all the way, with a game of pachinko in between.
  streets: [{ from: 1330, to: 1535, names: ["karaoke", "pachinko", "karaoke"] }],
};
export const tokyoTown = townPlan(town);
